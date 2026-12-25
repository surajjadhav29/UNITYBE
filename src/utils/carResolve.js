const mongoose = require('mongoose');
const { Car } = require('../models/Car');

/**
 * Resolve a car from route `:id` — MongoDB ObjectId or `websiteSlug` (public URL id).
 */
async function findCarByRouteId(idParam) {
  const rawId = String(idParam ?? '').trim();
  if (!rawId) return null;

  if (mongoose.Types.ObjectId.isValid(rawId)) {
    const byObjectId = await Car.findById(rawId);
    if (byObjectId) return byObjectId;
  }

  return Car.findOne({ websiteSlug: rawId });
}

module.exports = { findCarByRouteId };