import { Vehicle, VehicleCategory } from '../models/index.js';
import { asyncH } from '../middleware/error.js';
import { uploadImage } from '../services/cloudinary.service.js';

export const listVehicles = asyncH(async (req, res) => {
  const { category, page = 1, limit = 20, sort = 'pricePerKm' } = req.query;
  const where = { isActive: true };
  const include = [{ model: VehicleCategory, as: 'category' }];
  if (category) include[0].where = { name: category };
  const offset = (page - 1) * limit;
  const { rows, count } = await Vehicle.findAndCountAll({
    where, include, offset, limit: +limit, order: [[sort, 'ASC']],
  });
  res.json({ success: true, data: rows, meta: { total: count, page: +page, limit: +limit } });
});

export const getVehicle = asyncH(async (req, res) => {
  const v = await Vehicle.findByPk(req.params.id, { include: [{ model: VehicleCategory, as: 'category' }] });
  if (!v) return res.status(404).json({ success: false, message: 'Vehicle not found' });
  res.json({ success: true, data: v });
});

// Admin — full listing (includes inactive) for management
export const adminListVehicles = asyncH(async (req, res) => {
  const rows = await Vehicle.findAll({ include: [{ model: VehicleCategory, as: 'category' }], order: [['id', 'DESC']] });
  res.json({ success: true, data: rows });
});

export const createVehicle = asyncH(async (req, res) => {
  const v = await Vehicle.create(req.body);
  res.status(201).json({ success: true, data: v });
});
export const updateVehicle = asyncH(async (req, res) => {
  const v = await Vehicle.findByPk(req.params.id);
  if (!v) return res.status(404).json({ success: false, message: 'Not found' });
  await v.update(req.body);
  res.json({ success: true, data: v });
});
export const deleteVehicle = asyncH(async (req, res) => {
  await Vehicle.destroy({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Deleted' });
});
export const toggleVehicle = asyncH(async (req, res) => {
  const v = await Vehicle.findByPk(req.params.id);
  if (!v) return res.status(404).json({ success: false, message: 'Not found' });
  v.isActive = !v.isActive;
  await v.save();
  res.json({ success: true, data: v });
});

// Upload one file (image or document). Returns { url }.
export const uploadFile = asyncH(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file' });
  const result = await uploadImage(req.file.buffer);
  res.json({ success: true, data: result });
});
