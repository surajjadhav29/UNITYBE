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

  res.json({
    ok: true,
    cars: cars.map(toPublicCar),
    pagination: paginationMeta(page, limit, total),
  });
}

module.exports = { listPublicCars };