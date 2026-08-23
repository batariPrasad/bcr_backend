// Central fare engine. Every trip type routes through calculateFare().
const GST_RATE = 0.05;          // 5% GST on cab services
const NIGHT_START = 22;         // 10 PM
const NIGHT_END = 6;            // 6 AM
const NIGHT_CHARGE = 250;
const STATE_TAX_OUTSTATION = 500;

const LOCAL_PACKAGES = {
  '8hr80km':  { hours: 8,  km: 80,  base: 1800 },
  '12hr120km':{ hours: 12, km: 120, base: 2600 },
  '24hr':     { hours: 24, km: 240, base: 4500 },
};

function isNight(pickupTime) {
  const hour = parseInt(String(pickupTime).split(':')[0], 10);
  return hour >= NIGHT_START || hour < NIGHT_END;
}

/**
 * @param {object} p
 * @param {'one_way'|'round_trip'|'local'|'airport'|'outstation'} p.tripType
 * @param {object} p.vehicle  Sequelize Vehicle instance/plain
 * @param {number} p.distanceKm  one-way distance from Distance Matrix
 * @param {string} p.pickupTime  'HH:mm'
 * @param {string} [p.localPackage]  key of LOCAL_PACKAGES
 * @param {object} [p.extras]  { toll, parking }
 * @param {object|null} [p.coupon]  validated coupon
 */
export function calculateFare(p) {
  const { tripType, vehicle, distanceKm = 0, pickupTime = '10:00', localPackage, extras = {}, coupon = null } = p;
  const perKm = Number(vehicle.pricePerKm) || 0;
  const driverAllowance = Number(vehicle.driverAllowance) || 0;
  const lines = {};

  if (tripType === 'airport') {
    const fixed = Number(vehicle.airportPrice) || 0;
    if (fixed > 0) {
      lines.airportFixed = fixed;                 // use the admin-set fixed fare
    } else {
      // No fixed airport price for this car -> fall back to distance pricing.
      const km = distanceKm > 0 ? distanceKm : 35; // default airport ~35 km from city
      lines.distanceFare = Math.round(km * perKm);
      lines.driverAllowance = driverAllowance;
    }
  } else if (tripType === 'local') {
    const pkg = LOCAL_PACKAGES[localPackage] || LOCAL_PACKAGES['8hr80km'];
    lines.packageBase = pkg.base;
  } else {
    // one_way / round_trip / outstation are distance based
    const billableKm = tripType === 'round_trip' ? distanceKm * 2 : distanceKm;
    lines.distanceFare = Math.round(billableKm * perKm);
    lines.driverAllowance = driverAllowance;
    if (tripType === 'outstation' || tripType === 'round_trip') {
      lines.stateTax = STATE_TAX_OUTSTATION;
    }
  }

  if (isNight(pickupTime)) lines.nightCharge = NIGHT_CHARGE;
  if (extras.toll) lines.toll = Number(extras.toll);
  if (extras.parking) lines.parking = Number(extras.parking);

  const subtotal = Object.values(lines).reduce((a, b) => a + Number(b || 0), 0);

  // Coupon
  let discount = 0;
  if (coupon) {
    if (coupon.discountType === 'percent') {
      discount = (subtotal * Number(coupon.discountValue)) / 100;
      if (Number(coupon.maxDiscount) > 0) discount = Math.min(discount, Number(coupon.maxDiscount));
    } else {
      discount = Number(coupon.discountValue);
    }
    discount = Math.min(discount, subtotal);
  }
  discount = Math.round(discount);

  const taxable = subtotal - discount;
  const gst = Math.round(taxable * GST_RATE);
  const total = Math.round(taxable + gst);

  return {
    lines,
    subtotal: Math.round(subtotal),
    discount,
    couponCode: coupon?.code || null,
    gst,
    gstRate: GST_RATE,
    total,
    advance: Math.round(total * 0.5),
    balanceIfAdvance: total - Math.round(total * 0.5),
  };
}

export { LOCAL_PACKAGES };
