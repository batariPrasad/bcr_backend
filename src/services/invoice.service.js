import PDFDocument from 'pdfkit';

const BRAND = '#f59e0b';
const INK = '#1a1a1a';
const GRAY = '#666666';

const LABELS = {
  distanceFare: 'Distance Fare', driverAllowance: 'Driver Allowance', stateTax: 'State Tax',
  nightCharge: 'Night Charge', toll: 'Toll', parking: 'Parking',
  airportFixed: 'Airport Fixed Fare', packageBase: 'Package Base Fare',
};

// Streams a PDF invoice to the Express response.
export function streamInvoice(res, booking) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${booking.bookingCode}.pdf"`);
  doc.pipe(res);

  const fare = booking.fareBreakdown || {};
  const v = booking.vehicle || {};
  const c = booking.customer || {};

  // Header
  doc.fontSize(22).fillColor(BRAND).font('Helvetica-Bold').text('Bangalore Car Rentals', 50, 50);
  doc.fontSize(9).fillColor(GRAY).font('Helvetica')
     .text('MG Road, Bengaluru 560001  •  +91 98000 00000  •  hello@bangalorerentals.in', 50, 78);
  doc.fontSize(16).fillColor(INK).font('Helvetica-Bold').text('TAX INVOICE', 400, 50, { align: 'right' });
  doc.fontSize(10).fillColor(GRAY).font('Helvetica')
     .text(booking.bookingCode, 400, 74, { align: 'right' })
     .text(new Date(booking.createdAt || Date.now()).toLocaleString('en-IN'), 400, 88, { align: 'right' });

  doc.moveTo(50, 110).lineTo(545, 110).strokeColor(BRAND).lineWidth(2).stroke();

  // Customer + trip
  let y = 130;
  doc.fontSize(11).fillColor(INK).font('Helvetica-Bold').text('Billed To', 50, y);
  doc.font('Helvetica').fillColor(GRAY).fontSize(10)
     .text(c.name || '-', 50, y + 16)
     .text(c.phone || '-', 50, y + 30)
     .text(c.email || '', 50, y + 44);

  doc.fontSize(11).fillColor(INK).font('Helvetica-Bold').text('Trip Details', 320, y);
  doc.font('Helvetica').fillColor(GRAY).fontSize(10)
     .text(`Vehicle: ${v.name || '-'}`, 320, y + 16)
     .text(`Type: ${String(booking.tripType || '').replace('_', ' ')}`, 320, y + 30)
     .text(`Pickup: ${booking.pickupLocation || '-'}`, 320, y + 44)
     .text(`Drop: ${booking.dropLocation || '-'}`, 320, y + 58)
     .text(`Date: ${booking.pickupDate} ${booking.pickupTime}`, 320, y + 72)
     .text(booking.distanceKm ? `Distance: ${booking.distanceKm} km` : '', 320, y + 86);

  // Fare table
  y = 260;
  doc.fontSize(11).fillColor(INK).font('Helvetica-Bold').text('Fare Breakdown', 50, y);
  y += 22;
  doc.moveTo(50, y).lineTo(545, y).strokeColor('#dddddd').lineWidth(1).stroke();
  y += 10;

  const line = (label, amount, opts = {}) => {
    doc.fontSize(10).font(opts.bold ? 'Helvetica-Bold' : 'Helvetica')
       .fillColor(opts.color || INK)
       .text(label, 50, y)
       .text(`Rs ${Number(amount).toLocaleString('en-IN')}`, 400, y, { align: 'right', width: 145 });
    y += 20;
  };

  Object.entries(fare.lines || {}).forEach(([k, val]) => line(LABELS[k] || k, val));
  doc.moveTo(50, y).lineTo(545, y).strokeColor('#eeeeee').stroke(); y += 10;
  line('Subtotal', fare.subtotal || 0);
  if (fare.discount > 0) line(`Discount (${fare.couponCode || ''})`, -fare.discount, { color: '#16a34a' });
  line(`GST (${(fare.gstRate || 0.05) * 100}%)`, fare.gst || 0);
  doc.moveTo(50, y).lineTo(545, y).strokeColor(BRAND).lineWidth(1.5).stroke(); y += 12;
  line('TOTAL', fare.total || booking.totalAmount || 0, { bold: true });

  // Payment status
  y += 14;
  doc.fontSize(10).fillColor(GRAY).font('Helvetica')
     .text(`Advance Paid: Rs ${Number(booking.advanceAmount || 0).toLocaleString('en-IN')}`, 50, y)
     .text(`Balance Due: Rs ${Number(booking.balanceAmount || 0).toLocaleString('en-IN')}`, 50, y + 14)
     .text(`Booking Status: ${booking.status}`, 50, y + 28)
     .text(`Payment Status: ${String(booking.paymentStatus || '').replace('_', ' ')}`, 50, y + 42);

  // Footer
  doc.fontSize(8).fillColor(GRAY)
     .text('This is a computer-generated invoice and does not require a signature.', 50, 760, { align: 'center', width: 495 });

  doc.end();
}
