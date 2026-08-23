import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Coupon = sequelize.define('Coupon', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING, allowNull: false, unique: true },
  discountType: { type: DataTypes.ENUM('percent', 'flat'), defaultValue: 'percent' },
  discountValue: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  minBookingAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  maxDiscount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 }, // 0 = no cap
  expiryDate: { type: DataTypes.DATEONLY, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});
