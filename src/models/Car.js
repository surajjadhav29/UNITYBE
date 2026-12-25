const mongoose = require('mongoose');

const FUEL_TYPES = ['petrol', 'diesel', 'cng', 'electric', 'hybrid'];
const TRANSMISSIONS = ['manual', 'automatic'];
const CAR_STATUSES = ['available', 'sold', 'reserved'];

const carSchema = new mongoose.Schema(
  {
    make: { type: String, required: true, trim: true, maxlength: 80 },
    model: { type: String, required: true, trim: true, maxlength: 80 },
    year: { type: Number, required: true, min: 1980, max: new Date().getFullYear() + 1 },
    price: { type: Number, required: true, min: 0 },
    mileage: { type: Number, required: true, min: 0 },
    fuelType: { type: String, required: true, enum: FUEL_TYPES },
    transmission: { type: String, required: true, enum: TRANSMISSIONS },
    color: { type: String, required: true, trim: true, maxlength: 40 },
    description: { type: String, default: '', maxlength: 5000 },
    images: { type: [String], default: [] },
    websiteSlug: { type: String, trim: true, maxlength: 120, unique: true, sparse: true },
    showOnWebsite: { type: Boolean, default: false },
    status: { type: String, enum: CAR_STATUSES, default: 'available' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

carSchema.index({ status: 1, showOnWebsite: 1 });
carSchema.index({ make: 1, model: 1 });
carSchema.index({ price: 1 });

/** Ordered URL list; legacy single `image` field on old documents becomes a one-element array. */
function normalizeCarImages(doc) {
  const fromArray = Array.isArray(doc.images)
    ? doc.images.map((url) => String(url).trim()).filter(Boolean)
    : [];
  if (fromArray.length) return fromArray;
  if (doc.image != null && String(doc.image).trim()) {
    return [String(doc.image).trim()];
  }
  return [];
}

function toPublicCar(doc) {
  const createdBy =
    doc.createdBy && typeof doc.createdBy === 'object' && doc.createdBy._id
      ? {
          id: doc.createdBy._id.toString(),
          name: doc.createdBy.name,
          email: doc.createdBy.email,
        }
      : doc.createdBy
        ? { id: doc.createdBy.toString() }
        : undefined;

  return {
    id: doc.websiteSlug || doc._id.toString(),
    make: doc.make,
    model: doc.model,
    year: doc.year,
    price: doc.price,
    mileage: doc.mileage,
    fuelType: doc.fuelType,
    transmission: doc.transmission,
    color: doc.color,
    description: doc.description,
    images: normalizeCarImages(doc),
    showOnWebsite: doc.showOnWebsite,
    status: doc.status,
    createdBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

carSchema.statics.toPublicCar = toPublicCar;

const Car = mongoose.model('Car', carSchema);

module.exports = {
  Car,
  FUEL_TYPES,
  TRANSMISSIONS,
  CAR_STATUSES,
  toPublicCar,
  normalizeCarImages,
};