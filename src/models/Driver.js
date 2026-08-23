import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Driver = sequelize.define('Driver', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: true },      // login account (role='driver')
  name: { type: DataTypes.STRING, allowNull: false },
  phone: { type: DataTypes.STRING, allowNull: false },
  licenseNumber: { type: DataTypes.STRING },
  vehicleId: { type: DataTypes.INTEGER, allowNull: true },   // currently assigned vehicle
  status: { type: DataTypes.ENUM('available', 'on_trip', 'inactive'), defaultValue: 'available' },
});
