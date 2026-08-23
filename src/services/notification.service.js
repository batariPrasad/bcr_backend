// Email + SMS/WhatsApp ready architecture. Swap console for nodemailer / Twilio later.
export async function sendBookingConfirmation(booking, customer) {
  console.log(`[EMAIL→${customer.email}] Booking ${booking.bookingCode} confirmed. Total ₹${booking.totalAmount}`);
  // TODO: nodemailer transport
  return { sent: true };
}
export async function sendSMS(phone, text) {
  console.log(`[SMS→${phone}] ${text}`);
  return { sent: true };
}
export async function sendWhatsApp(phone, text) {
  console.log(`[WA→${phone}] ${text}`);
  return { sent: true };
}
