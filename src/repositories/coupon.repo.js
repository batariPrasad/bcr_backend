import { Coupon } from '../models/index.js';

export async function validateCoupon(code, amount) {
  if (!code) return null;
  const coupon = await Coupon.findOne({ where: { code: code.toUpperCase(), isActive: true } });
  if (!coupon) throw Object.assign(new Error('Invalid coupon code'), { status: 400 });
  if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date())
    throw Object.assign(new Error('Coupon expired'), { status: 400 });
  if (Number(coupon.minBookingAmount) > amount)
    throw Object.assign(new Error(`Minimum booking ₹${coupon.minBookingAmount} required`), { status: 400 });
  return coupon;
}
