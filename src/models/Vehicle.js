import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Vehicle = sequelize.define('Vehicle', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },        // display name e.g. "Toyota Innova"
  model: { type: DataTypes.STRING },                          // e.g. "Innova Crysta 2.4 GX"
  registrationNumber: { type: DataTypes.STRING },             // e.g. "KA-01-AB-1234"
  categoryId: { type: DataTypes.INTEGER, allowNull: false },
  seats: { type: DataTypes.INTEGER, defaultValue: 4 },
  luggage: { type: DataTypes.INTEGER, defaultValue: 2 },
  fuelType: { type: DataTypes.ENUM('Petrol','Diesel','CNG','Electric','Hybrid'), defaultValue: 'Diesel' },
  transmission: { type: DataTypes.ENUM('Manual','Automatic'), defaultValue: 'Manual' },
  ac: { type: DataTypes.BOOLEAN, defaultValue: true },        // AC / non-AC
  pricePerKm: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  airportPrice: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  localRentalPrice: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  driverAllowance: { type: DataTypes.DECIMAL(10, 2), defaultValue: 300 },
  images: { type: DataTypes.JSONB, defaultValue: [] },        // photo URLs
  documents: { type: DataTypes.JSONB, defaultValue: [] },     // [{ type, url }] RC, insurance, permit...
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});
