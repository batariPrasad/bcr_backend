import { Booking, Vehicle, Customer, Driver } from '../models/index.js';
import { asyncH } from '../middleware/error.js';

// Resolve the Driver row for the logged-in driver user
async function driverForUser(userId) {
  return Driver.findOne({ where: { userId } });
}

// GET /api/driver/trips -> bookings assigned to this driver
export const myTrips = asyncH(async (req, res) => {
  const driver = await driverForUser(req.user.id);
  if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });
  const trips = await Booking.findAll({
    where: { driverId: driver.id },
    include: [{ model: Vehicle, as: 'vehicle' }, { model: Customer, as: 'customer' }],
    order: [['pickupDate', 'DESC']],
  });
  res.json({ success: true, data: trips, driver });
});

// POST /api/driver/trips/:code/start  { otp } -> verify start OTP, begin trip
export const startTrip = asyncH(async (req, res) => {
  const driver = await driverForUser(req.user.id);
  const booking = await Booking.findOne({ where: { bookingCode: req.params.code, driverId: driver?.id } });
  if (!booking) return res.status(404).json({ success: false, message: 'Trip not found' });
  if (booking.status !== 'driver_assigned' && booking.status !== 'confirmed')
    return res.status(400).json({ success: false, message: `Cannot start a trip that is ${booking.status}` });
  if (String(req.body.otp) !== String(booking.startOtp))
    return res.status(400).json({ success: false, message: 'Invalid start OTP' });
  booking.status = 'started';
  await booking.save();
  res.json({ success: true, data: booking });
});

// POST /api/driver/trips/:code/end  { otp } -> verify end OTP, complete trip
export const endTrip = asyncH(async (req, res) => {
  const driver = await driverForUser(req.user.id);
  const booking = await Booking.findOne({ where: { bookingCode: req.params.code, driverId: driver?.id } });
  if (!booking) return res.status(404).json({ success: false, message: 'Trip not found' });
  if (booking.status !== 'started')
    return res.status(400).json({ success: false, message: 'Trip has not started yet' });
  if (String(req.body.otp) !== String(booking.endOtp))
    return res.status(400).json({ success: false, message: 'Invalid end OTP' });
  booking.status = 'completed';
  // For cash bookings, mark paid on completion
  if (booking.paymentStatus === 'pending') booking.paymentStatus = 'paid';
  await booking.save();
  if (driver) { driver.status = 'available'; await driver.save(); }
  res.json({ success: true, data: booking });
});
