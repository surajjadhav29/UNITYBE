const mongoose = require('mongoose');
const { Car, toPublicCar } = require('../models/Car');
const { buildCarFilter } = require('../utils/carFilters');
const { parsePagination, paginationMeta } = require('../utils/pagination');

async function listPublicCars(req, res) {
  const filter = buildCarFilter(req.query, { role: 'public' }, { publicOnly: true });
  const { page, limit, skip } = parsePagination(req.query);

  const [total, cars] = await Promise.all([
    Car.countDocuments(filter),
    Car.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
  ]);

  res.set('Cache-Control', 'no-store, max-age=0');
  res.json({
    ok: true,
    cars: cars.map(toPublicCar),
    pagination: paginationMeta(page, limit, total),
  });
}

async function getPublicCar(req, res) {
  const rawId = String(req.params.id || '').trim();
  let car = await Car.findOne({ websiteSlug: rawId, showOnWebsite: true });
  if (!car && mongoose.Types.ObjectId.isValid(rawId)) {
    car = await Car.findOne({ _id: rawId, showOnWebsite: true });
  }
  if (!car) {
    res.status(404).json({ ok: false, message: 'Car not found.' });
    return;
  }
  res.set('Cache-Control', 'no-store, max-age=0');
  res.json({ ok: true, car: toPublicCar(car) });
}

module.exports = { listPublicCars, getPublicCar };