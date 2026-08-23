import bcrypt from 'bcryptjs';
import { connectDB, sequelize } from '../config/database.js';
import { VehicleCategory, Vehicle, Coupon, User, Driver } from '../models/index.js';

const categories = ['Hatchback','Sedan','SUV','Innova','Innova Crysta','Tempo Traveller','Force Urbania'];
const vehicles = [
  { name: 'Maruti Swift', cat: 'Hatchback', seats: 4, luggage: 2, pricePerKm: 11, airportPrice: 999, localRentalPrice: 1800 },
  { name: 'Honda Amaze', cat: 'Sedan', seats: 4, luggage: 3, pricePerKm: 13, airportPrice: 1199, localRentalPrice: 2200 },
  { name: 'Maruti Ertiga', cat: 'SUV', seats: 6, luggage: 4, pricePerKm: 16, airportPrice: 1499, localRentalPrice: 2800 },
  { name: 'Toyota Innova', cat: 'Innova', seats: 7, luggage: 4, pricePerKm: 18, airportPrice: 1799, localRentalPrice: 3200 },
  { name: 'Innova Crysta', cat: 'Innova Crysta', seats: 7, luggage: 5, pricePerKm: 21, airportPrice: 1999, localRentalPrice: 3800 },
  { name: 'Tempo Traveller 12', cat: 'Tempo Traveller', seats: 12, luggage: 8, pricePerKm: 26, airportPrice: 2999, localRentalPrice: 5500 },
  { name: 'Force Urbania', cat: 'Force Urbania', seats: 13, luggage: 9, pricePerKm: 30, airportPrice: 3499, localRentalPrice: 6500 },
];


const DEFAULT_IMG = 'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=600&q=80';
const IMAGES = {"Maruti Swift": "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=600&q=80", "Honda Amaze": "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80", "Maruti Ertiga": "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=600&q=80", "Toyota Innova": "https://images.unsplash.com/photo-1600661653561-629509216228?w=600&q=80", "Innova Crysta": "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600&q=80", "Tempo Traveller 12": "https://images.unsplash.com/photo-1464219789935-c2d9d9aba644?w=600&q=80", "Force Urbania": "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=600&q=80"};

(async () => {
  await connectDB();
  await sequelize.sync({ force: true });
  const catMap = {};
  for (const [i, name] of categories.entries()) {
    const c = await VehicleCategory.create({ name, sortOrder: i });
    catMap[name] = c.id;
  }
  for (const v of vehicles) {
    await Vehicle.create({
      name: v.name, model: v.name, registrationNumber: 'KA-01-XX-0000',
      categoryId: catMap[v.cat], seats: v.seats, luggage: v.luggage,
      fuelType: 'Diesel', transmission: 'Manual', ac: true,
      pricePerKm: v.pricePerKm, airportPrice: v.airportPrice, localRentalPrice: v.localRentalPrice,
      driverAllowance: 300, images: [IMAGES[v.name] || DEFAULT_IMG], documents: [],
    });
  }
  await Coupon.bulkCreate([
    { code: 'FIRST10', discountType: 'percent', discountValue: 10, minBookingAmount: 1000, maxDiscount: 500 },
    { code: 'FLAT200', discountType: 'flat', discountValue: 200, minBookingAmount: 1500 },
  ]);
  await User.create({ name: 'Admin', email: 'admin@bcr.com', passwordHash: await bcrypt.hash('admin123', 10), role: 'admin' });

  // Demo customer
  await User.create({ name: 'Prasad', email: 'customer@bcr.com', phone: '9800000000', role: 'customer', passwordHash: await bcrypt.hash('customer123', 10) });

  // Demo driver + profile, assigned to the first vehicle
  const firstVehicle = await Vehicle.findOne();
  const driverUser = await User.create({ name: 'Ravi Kumar', email: 'driver@bcr.com', phone: '9800000001', role: 'driver', passwordHash: await bcrypt.hash('driver123', 10) });
  await Driver.create({ userId: driverUser.id, name: 'Ravi Kumar', phone: '9800000001', licenseNumber: 'KA0120250001', vehicleId: firstVehicle ? firstVehicle.id : null, status: 'available' });
  console.log('✓ Seeded.\n  Admin:    admin@bcr.com / admin123\n  Customer: customer@bcr.com / customer123\n  Driver:   driver@bcr.com / driver123');
  process.exit(0);
})();
