import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Booking, Vehicle, Customer, Coupon, Driver, Payment, sequelize } from '../models/index.js';
import { env } from '../config/env.js';
import { asyncH } from '../middleware/error.js';
import { fn, col } from 'sequelize';

export const login = asyncH(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES });
  res.json({ success: true, token, user: { id: user.id, name: user.name, role: user.role } });
});

export const dashboardStats = asyncH(async (req, res) => {
  const [totalBookings, confirmed, vehicles, customers] = await Promise.all([
    Booking.count(), Booking.count({ where: { status: 'confirmed' } }),
    Vehicle.count(), Customer.count(),
  ]);
  const revenue = await Payment.sum('amount', { where: { status: 'success' } }) || 0;
  res.json({ success: true, data: { totalBookings, confirmed, vehicles, customers, revenue } });
});

// Generic CRUD factories for coupons, drivers, customers
const crud = (Model) => ({
  list: asyncH(async (req, res) => res.json({ success: true, data: await Model.findAll({ order: [['id', 'DESC']] }) })),
  create: asyncH(async (req, res) => res.status(201).json({ success: true, data: await Model.create(req.body) })),
  update: asyncH(async (req, res) => {
    const row = await Model.findByPk(req.params.id);
    if (!row) return res.status(404).json({ success: false, message: 'Not found' });
    await row.update(req.body); res.json({ success: true, data: row });
  }),
  remove: asyncH(async (req, res) => { await Model.destroy({ where: { id: req.params.id } }); res.json({ success: true }); }),
});

// Driver onboarding: creates a login account (role=driver) + driver profile
export const onboardDriver = asyncH(async (req, res) => {
  const { name, phone, email, password, licenseNumber, vehicleId } = req.body;
  const exists = await User.findOne({ where: { email } });
  if (exists) return res.status(409).json({ success: false, message: 'Email already in use' });
  const account = await User.create({
    name, email, phone, role: 'driver',
    passwordHash: await bcrypt.hash(password || 'driver123', 10),
  });
  const driver = await Driver.create({
    userId: account.id, name, phone, licenseNumber,
    vehicleId: vehicleId || null, status: 'available',
  });
  res.status(201).json({ success: true, data: { driver, loginEmail: email } });
});

export const listDrivers = asyncH(async (req, res) => {
  const rows = await Driver.findAll({ include: [{ model: Vehicle, as: 'vehicle' }], order: [['id', 'DESC']] });
  res.json({ success: true, data: rows });
});

export const assignDriverVehicle = asyncH(async (req, res) => {
  const driver = await Driver.findByPk(req.params.id);
  if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
  driver.vehicleId = req.body.vehicleId || null;
  await driver.save();
  res.json({ success: true, data: driver });
});

export const coupons = crud(Coupon);
export const drivers = crud(Driver);
export const customers = crud(Customer);

export const reports = asyncH(async (req, res) => {
  const monthlyRevenue = await Payment.findAll({
    attributes: [[fn('to_char', col('created_at'), 'YYYY-MM'), 'month'], [fn('sum', col('amount')), 'total']],
    where: { status: 'success' },
    group: [fn('to_char', col('created_at'), 'YYYY-MM')],
    order: [[fn('to_char', col('created_at'), 'YYYY-MM'), 'ASC']],
    raw: true,
  });
  res.json({ success: true, data: { monthlyRevenue } });
});
