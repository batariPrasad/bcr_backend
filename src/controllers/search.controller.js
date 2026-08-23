import { Vehicle, VehicleCategory } from '../models/index.js';
import { getDistance } from '../services/maps.service.js';
import { calculateFare } from '../services/pricing.service.js';
import { validateCoupon } from '../repositories/coupon.repo.js';
import { asyncH } from '../middleware/error.js';

// POST /api/search  -> vehicles + a fare estimate for each
export const searchVehicles = asyncH(async (req, res) => {
  const { tripType, pickupLocation, dropLocation, pickupTime = '10:00', localPackage } = req.body;
  let distance = { distanceKm: 0, durationText: '' };
  if (['one_way','round_trip','outstation'].includes(tripType) && dropLocation) {
    distance = await getDistance(pickupLocation, dropLocation);
  }
  const vehicles = await Vehicle.findAll({
    where: { isActive: true }, include: [{ model: VehicleCategory, as: 'category' }],
    order: [['pricePerKm', 'ASC']],
  });
  const data = vehicles.map(v => ({
    ...v.toJSON(),
    estimate: calculateFare({ tripType, vehicle: v, distanceKm: distance.distanceKm, pickupTime, localPackage }),
  }));
  res.json({ success: true, distance, data });
});

// POST /api/quote -> full fare for one vehicle, coupon applied
export const quoteFare = asyncH(async (req, res) => {
  const { tripType, vehicleId, pickupLocation, dropLocation, pickupTime = '10:00', localPackage, couponCode } = req.body;
  const vehicle = await Vehicle.findByPk(vehicleId);
  if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });
  let distance = { distanceKm: 0, durationText: '' };
  if (['one_way','round_trip','outstation'].includes(tripType) && dropLocation) {
    distance = await getDistance(pickupLocation, dropLocation);
  }
  const preliminary = calculateFare({ tripType, vehicle, distanceKm: distance.distanceKm, pickupTime, localPackage });
  const coupon = couponCode ? await validateCoupon(couponCode, preliminary.subtotal) : null;
  const fare = calculateFare({ tripType, vehicle, distanceKm: distance.distanceKm, pickupTime, localPackage, coupon });
  res.json({ success: true, distance, fare, vehicle });
});
