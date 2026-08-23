import { Router } from 'express';
import multer from 'multer';
import * as vehicle from '../controllers/vehicle.controller.js';
import * as search from '../controllers/search.controller.js';
import * as booking from '../controllers/booking.controller.js';
import * as admin from '../controllers/admin.controller.js';
import * as auth from '../controllers/auth.controller.js';
import * as driver from '../controllers/driver.controller.js';
// import { placesAutocomplete } from '../services/maps.service.js';
import { placesAutocomplete, reverseGeocode } from '../services/maps.service.js';
import { asyncH } from '../middleware/error.js';
import { validate } from '../middleware/validate.js';
import { authRequired, roleRequired, authOptional } from '../middleware/auth.js';
import { searchSchema, quoteSchema, bookingSchema, vehicleSchema, couponSchema, loginSchema, signupSchema } from '../validators/schemas.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
const r = Router();

// ---- Auth (all roles) ----
r.post('/auth/signup', validate(signupSchema), auth.signup);
r.post('/auth/login', validate(loginSchema), auth.login);
r.get('/auth/me', authRequired, auth.me);
// keep old admin login path working
r.post('/admin/login', validate(loginSchema), auth.login);

// ---- Public ----
r.get('/vehicles', vehicle.listVehicles);
r.get('/vehicles/:id', vehicle.getVehicle);
r.post('/search', validate(searchSchema), search.searchVehicles);
r.post('/quote', validate(quoteSchema), search.quoteFare);
r.get('/places/autocomplete', asyncH(async (req, res) =>
  res.json({ success: true, data: await placesAutocomplete(req.query.q || '') })));

r.get(
  '/places/reverse-geocode',
  asyncH(async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid latitude or longitude',
      });
    }

    const data = await reverseGeocode(lat, lng);

    res.json({
      success: true,
      data,
    });
  })
);

// ---- Booking: login required to book (login gate) ----
r.post('/bookings', authRequired, validate(bookingSchema), booking.createBooking);
r.post('/bookings/:code/verify', authOptional, booking.verifyBooking);
r.get('/bookings/:code', booking.getBooking);
r.get('/bookings/:code/invoice', booking.downloadInvoice);

// ---- Customer dashboard ----
r.get('/my/bookings', authRequired, booking.myBookings);

// ---- Driver ----
const driverGuard = [authRequired, roleRequired('driver')];
r.get('/driver/trips', driverGuard, driver.myTrips);
r.post('/driver/trips/:code/start', driverGuard, driver.startTrip);
r.post('/driver/trips/:code/end', driverGuard, driver.endTrip);

// ---- Admin (protected) ----
const guard = [authRequired, roleRequired('admin', 'staff')];
r.get('/admin/stats', guard, admin.dashboardStats);
r.get('/admin/reports', guard, admin.reports);
r.get('/admin/bookings', guard, booking.listBookings);
r.patch('/admin/bookings/:id', guard, booking.updateBookingStatus);

r.get('/admin/vehicles', guard, vehicle.adminListVehicles);
r.post('/admin/vehicles', guard, validate(vehicleSchema), vehicle.createVehicle);
r.patch('/admin/vehicles/:id', guard, vehicle.updateVehicle);
r.patch('/admin/vehicles/:id/toggle', guard, vehicle.toggleVehicle);
r.delete('/admin/vehicles/:id', guard, vehicle.deleteVehicle);
r.post('/admin/upload', guard, upload.single('file'), vehicle.uploadFile);

r.get('/admin/coupons', guard, admin.coupons.list);
r.post('/admin/coupons', guard, validate(couponSchema), admin.coupons.create);
r.patch('/admin/coupons/:id', guard, admin.coupons.update);
r.delete('/admin/coupons/:id', guard, admin.coupons.remove);

// Driver management
r.get('/admin/drivers', guard, admin.listDrivers);
r.post('/admin/drivers', guard, admin.onboardDriver);
r.patch('/admin/drivers/:id/assign', guard, admin.assignDriverVehicle);
r.patch('/admin/drivers/:id', guard, admin.drivers.update);
r.delete('/admin/drivers/:id', guard, admin.drivers.remove);

r.get('/admin/customers', guard, admin.customers.list);

export default r;
