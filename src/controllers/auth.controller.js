import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Driver } from '../models/index.js';
import { env } from '../config/env.js';
import { asyncH } from '../middleware/error.js';

const sign = (user) =>
  jwt.sign({ id: user.id, role: user.role, name: user.name }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES });

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });

// Customer self-signup (role is always 'customer')
export const signup = asyncH(async (req, res) => {
  const { name, email, phone, password } = req.body;
  const exists = await User.findOne({ where: { email } });
  if (exists) return res.status(409).json({ success: false, message: 'Email already registered' });
  const user = await User.create({
    name, email, phone, role: 'customer',
    passwordHash: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ success: true, token: sign(user), user: publicUser(user) });
});

// Unified login for any role
export const login = asyncH(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ where: { email } });
  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  res.json({ success: true, token: sign(user), user: publicUser(user) });
});

// Current user (from token)
export const me = asyncH(async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'Not found' });
  let driverProfile = null;
  if (user.role === 'driver') driverProfile = await Driver.findOne({ where: { userId: user.id } });
  res.json({ success: true, user: publicUser(user), driverProfile });
});
