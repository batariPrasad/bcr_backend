import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bookingId: { type: DataTypes.INTEGER, allowNull: false },
  method: { type: DataTypes.ENUM('razorpay','cash'), defaultValue: 'razorpay' },
  paymentOption: { type: DataTypes.ENUM('full','advance'), defaultValue: 'full' },
  amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  razorpayOrderId: { type: DataTypes.STRING },
  razorpayPaymentId: { type: DataTypes.STRING },
  status: { type: DataTypes.ENUM('created','success','failed'), defaultValue: 'created' },
});
