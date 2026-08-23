import { Booking, Vehicle, Customer, Payment } from '../models/index.js';
import { getDistance } from '../services/maps.service.js';
import { calculateFare } from '../services/pricing.service.js';
import { validateCoupon } from '../repositories/coupon.repo.js';
import { createOrder, verifySignature } from '../services/payment.service.js';
import { sendBookingConfirmation } from '../services/notification.service.js';
import { streamInvoice } from '../services/invoice.service.js';
import { asyncH } from '../middleware/error.js';

const code = () => 'BCR-' + Math.random().toString(36).slice(2, 8).toUpperCase();
const otp = () => String(Math.floor(1000 + Math.random() * 9000)); // 4-digit

// POST /api/bookings  -> creates booking (pending) + razorpay order
export const createBooking = asyncH(async (req, res) => {
  const b = req.body;
  const vehicle = await Vehicle.findByPk(b.vehicleId);
  if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });

  let distance = { distanceKm: 0, durationText: '' };
  if (['one_way','round_trip','outstation'].includes(b.tripType) && b.dropLocation) {
    distance = await getDistance(b.pickupLocation, b.dropLocation);
  }
  const prelim = calculateFare({ tripType: b.tripType, vehicle, distanceKm: distance.distanceKm, pickupTime: b.pickupTime, localPackage: b.localPackage });
  const coupon = b.couponCode ? await validateCoupon(b.couponCode, prelim.subtotal) : null;
  const fare = calculateFare({ tripType: b.tripType, vehicle, distanceKm: distance.distanceKm, pickupTime: b.pickupTime, localPackage: b.localPackage, coupon });

  const [customer] = await Customer.findOrCreate({
    where: { phone: b.customer.phone },
    defaults: b.customer,
  });

  const paymentOption = b.paymentOption === 'advance' ? 'advance' : 'full';
  const payable = paymentOption === 'advance' ? fare.advance : fare.total;

  const booking = await Booking.create({
    bookingCode: code(),
    userId: req.user?.id || null,
    startOtp: otp(),
    endOtp: otp(),
    tripType: b.tripType,
    vehicleId: vehicle.id,
    customerId: customer.id,
    pickupLocation: b.pickupLocation,
    dropLocation: b.dropLocation || null,
    pickupDate: b.pickupDate,
    pickupTime: b.pickupTime,
    returnDate: b.returnDate || null,
    distanceKm: distance.distanceKm,
    durationText: distance.durationText,
    fareBreakdown: fare,
    couponCode: fare.couponCode,
    totalAmount: fare.total,
    advanceAmount: paymentOption === 'advance' ? fare.advance : 0,
    balanceAmount: paymentOption === 'advance' ? fare.balanceIfAdvance : 0,
    specialInstructions: b.specialInstructions || null,
  });

  let order = null;
  if (b.method !== 'cash') {
    order = await createOrder(payable, booking.bookingCode);
    await Payment.create({
      bookingId: booking.id, method: 'razorpay', paymentOption,
      amount: payable, razorpayOrderId: order.id, status: 'created',
    });
  } else {
    await Payment.create({ bookingId: booking.id, method: 'cash', paymentOption, amount: payable, status: 'created' });
  }
  res.status(201).json({ success: true, data: { booking, order, payable, paymentOption } });
});

// POST /api/bookings/:code/verify -> confirm after razorpay success (or cash)
export const verifyBooking = asyncH(async (req, res) => {
  const booking = await Booking.findOne({ where: { bookingCode: req.params.code }, include: [{ model: Customer, as: 'customer' }] });
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, cash } = req.body;
  const payment = await Payment.findOne({ where: { bookingId: booking.id }, order: [['id', 'DESC']] });

  if (cash) {
    booking.status = 'confirmed';
    booking.paymentStatus = 'pending';
  } else {
    const ok = verifySignature({ orderId: razorpayOrderId, paymentId: razorpayPaymentId, signature: razorpaySignature });
    if (!ok) return res.status(400).json({ success: false, message: 'Payment verification failed' });
    payment.razorpayPaymentId = razorpayPaymentId;
    payment.status = 'success';
    await payment.save();
    booking.status = 'confirmed';
    booking.paymentStatus = payment.paymentOption === 'advance' ? 'advance_paid' : 'paid';
  }
  await booking.save();
  await sendBookingConfirmation(booking, booking.customer);
  res.json({ success: true, data: booking });
});

// GET /api/bookings/:code
export const getBooking = asyncH(async (req, res) => {
  const booking = await Booking.findOne({
    where: { bookingCode: req.params.code },
    include: [{ model: Vehicle, as: 'vehicle' }, { model: Customer, as: 'customer' }, { model: Payment, as: 'payments' }],
  });
  if (!booking) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: booking });
});

// Admin list with filters/pagination
export const listBookings = asyncH(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const where = {};
  if (status) where.status = status;
  const { rows, count } = await Booking.findAndCountAll({
    where, include: [{ model: Vehicle, as: 'vehicle' }, { model: Customer, as: 'customer' }],
    offset: (page - 1) * limit, limit: +limit, order: [['createdAt', 'DESC']],
  });
  res.json({ success: true, data: rows, meta: { total: count, page: +page, limit: +limit } });
});

export const updateBookingStatus = asyncH(async (req, res) => {
  const booking = await Booking.findByPk(req.params.id);
  if (!booking) return res.status(404).json({ success: false, message: 'Not found' });
  const { status, driverId, paymentStatus } = req.body;
  if (driverId !== undefined) {
    booking.driverId = driverId;
    if (driverId && booking.status === 'confirmed') booking.status = 'driver_assigned';
    // mark the driver on_trip
    if (driverId) {
      const { Driver } = await import('../models/index.js');
      const d = await Driver.findByPk(driverId);
      if (d) { d.status = 'on_trip'; await d.save(); }
    }
  }
  if (status) booking.status = status;
  if (paymentStatus) booking.paymentStatus = paymentStatus;
  await booking.save();
  res.json({ success: true, data: booking });
});

// GET /api/bookings/:code/invoice -> streams a PDF
export const downloadInvoice = asyncH(async (req, res) => {
  const booking = await Booking.findOne({
    where: { bookingCode: req.params.code },
    include: [{ model: Vehicle, as: 'vehicle' }, { model: Customer, as: 'customer' }],
  });
  if (!booking) return res.status(404).json({ success: false, message: 'Not found' });
  streamInvoice(res, booking.toJSON());
});

// GET /api/my/bookings -> bookings for the logged-in customer
export const myBookings = asyncH(async (req, res) => {
  const rows = await Booking.findAll({
    where: { userId: req.user.id },
    include: [{ model: Vehicle, as: 'vehicle' }],
    order: [['createdAt', 'DESC']],
  });
  res.json({ success: true, data: rows });
});
