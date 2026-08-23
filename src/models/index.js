import { sequelize } from '../config/database.js';
import { VehicleCategory } from './VehicleCategory.js';
import { Vehicle } from './Vehicle.js';
import { Coupon } from './Coupon.js';
import { Customer } from './Customer.js';
import { Driver } from './Driver.js';
import { Booking } from './Booking.js';
import { Payment } from './Payment.js';
import { User } from './User.js';

// Associations
VehicleCategory.hasMany(Vehicle, { foreignKey: 'categoryId', as: 'vehicles' });
Vehicle.belongsTo(VehicleCategory, { foreignKey: 'categoryId', as: 'category' });

Vehicle.hasMany(Booking, { foreignKey: 'vehicleId' });
Booking.belongsTo(Vehicle, { foreignKey: 'vehicleId', as: 'vehicle' });

Customer.hasMany(Booking, { foreignKey: 'customerId' });
Booking.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

Driver.hasMany(Booking, { foreignKey: 'driverId' });
Booking.belongsTo(Driver, { foreignKey: 'driverId', as: 'driver' });

// Auth account links
User.hasOne(Driver, { foreignKey: 'userId', as: 'driverProfile' });
Driver.belongsTo(User, { foreignKey: 'userId', as: 'account' });

User.hasMany(Booking, { foreignKey: 'userId', as: 'bookings' });
Booking.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Vehicle.hasMany(Driver, { foreignKey: 'vehicleId' });
Driver.belongsTo(Vehicle, { foreignKey: 'vehicleId', as: 'vehicle' });

Booking.hasMany(Payment, { foreignKey: 'bookingId', as: 'payments' });
Payment.belongsTo(Booking, { foreignKey: 'bookingId', as: 'booking' });

export { sequelize, VehicleCategory, Vehicle, Coupon, Customer, Driver, Booking, Payment, User };
