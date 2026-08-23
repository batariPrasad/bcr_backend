import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Booking = sequelize.define('Booking', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bookingCode: { type: DataTypes.STRING, unique: true }, // BCR-XXXXXX
  tripType: { type: DataTypes.ENUM('one_way','round_trip','local','airport','outstation'), allowNull: false },
  vehicleId: { type: DataTypes.INTEGER, allowNull: false },
  customerId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: true }, // customer login account
  driverId: { type: DataTypes.INTEGER, allowNull: true },
  pickupLocation: { type: DataTypes.STRING, allowNull: false },
  dropLocation: { type: DataTypes.STRING },
  pickupDate: { type: DataTypes.DATEONLY, allowNull: false },
  pickupTime: { type: DataTypes.STRING, allowNull: false },
  returnDate: { type: DataTypes.DATEONLY, allowNull: true },
  distanceKm: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  durationText: { type: DataTypes.STRING },
  fareBreakdown: { type: DataTypes.JSONB, defaultValue: {} },
  couponCode: { type: DataTypes.STRING, allowNull: true },
  totalAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  advanceAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  balanceAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  status: { type: DataTypes.ENUM('pending','confirmed','driver_assigned','started','completed','cancelled'), defaultValue: 'pending' },
  paymentStatus: { type: DataTypes.ENUM('pending','advance_paid','paid','refunded'), defaultValue: 'pending' },
  startOtp: { type: DataTypes.STRING },   // shown to customer, entered by driver to START
  endOtp: { type: DataTypes.STRING },     // shown to customer, entered by driver to END
  specialInstructions: { type: DataTypes.TEXT },
});
