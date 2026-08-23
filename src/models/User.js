import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

// One account table for every human that logs in: customers, drivers, admins.
export const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  phone: { type: DataTypes.STRING },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('customer','driver','admin','staff'), defaultValue: 'customer' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});
