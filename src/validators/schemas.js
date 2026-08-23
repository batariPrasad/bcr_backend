import { z } from 'zod';

export const searchSchema = z.object({
  tripType: z.enum(['one_way','round_trip','local','airport','outstation']),
  pickupLocation: z.string().min(2),
  dropLocation: z.string().optional().default(''),
  pickupDate: z.string(),
  pickupTime: z.string(),
  returnDate: z.string().optional(),
  localPackage: z.string().optional(),
});

export const quoteSchema = searchSchema.extend({
  vehicleId: z.number().int(),
  couponCode: z.string().optional(),
});

export const bookingSchema = quoteSchema.extend({
  customer: z.object({
    name: z.string().min(2),
    phone: z.string().min(8),
    email: z.string().email().optional().or(z.literal('')),
    address: z.string().optional(),
  }),
  specialInstructions: z.string().optional(),
});

export const vehicleSchema = z.object({
  name: z.string().min(2),
  model: z.string().optional(),
  registrationNumber: z.string().optional(),
  categoryId: z.number().int(),
  seats: z.number().int().optional(),
  luggage: z.number().int().optional(),
  fuelType: z.enum(['Petrol','Diesel','CNG','Electric','Hybrid']).optional(),
  transmission: z.enum(['Manual','Automatic']).optional(),
  ac: z.boolean().optional(),
  pricePerKm: z.number().optional(),
  airportPrice: z.number().optional(),
  localRentalPrice: z.number().optional(),
  driverAllowance: z.number().optional(),
  images: z.array(z.string()).optional(),
  documents: z.array(z.object({ type: z.string(), url: z.string() })).optional(),
  isActive: z.boolean().optional(),
});

export const couponSchema = z.object({
  code: z.string().min(2),
  discountType: z.enum(['percent','flat']),
  discountValue: z.number(),
  minBookingAmount: z.number().optional(),
  maxDiscount: z.number().optional(),
  expiryDate: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(4) });

export const signupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(4),
});
