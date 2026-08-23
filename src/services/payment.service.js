import Razorpay from 'razorpay';
import crypto from 'crypto';
import { env } from '../config/env.js';

const rzp = (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET)
  ? new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET })
  : null;

export async function createOrder(amount, receipt) {
  if (!rzp) {
    // Mock order so the flow works before keys are added
    return { id: 'order_mock_' + Date.now(), amount: amount * 100, currency: 'INR', mocked: true };
  }
  return rzp.orders.create({ amount: Math.round(amount * 100), currency: 'INR', receipt });
}

export function verifySignature({ orderId, paymentId, signature }) {
  if (!rzp) return true; // mock mode
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}
