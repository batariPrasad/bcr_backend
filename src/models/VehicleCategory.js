import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const VehicleCategory = sequelize.define('VehicleCategory', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false, unique: true }, // Hatchback, Sedan, SUV...
  sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
});
