/**
 * TypeScript shapes for the Car inventory module (documentation / FE alignment).
 * Runtime model: `src/models/Car.js` (Mongoose).
 */

export type CarFuelType = 'petrol' | 'diesel' | 'cng' | 'electric' | 'hybrid';
export type CarTransmission = 'manual' | 'automatic';
export type CarStatus = 'available' | 'sold' | 'reserved';

export interface CarCreatedByRef {
  id: string;
  name?: string;
  email?: string;
}

export interface CarRecord {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  fuelType: CarFuelType;
  transmission: CarTransmission;
  color: string;
  description: string;
  /** Ordered photo URLs; legacy documents may only have a single `image` field in Mongo. */
  images: string[];
  showOnWebsite: boolean;
  status: CarStatus;
  createdBy?: CarCreatedByRef;
  createdAt: string;
  updatedAt: string;
}

export interface CarListPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}