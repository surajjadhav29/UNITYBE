const { Car, FUEL_TYPES, TRANSMISSIONS, CAR_STATUSES, toPublicCar } = require('../models/Car');
const { buildCarFilter, salespersonCanViewCar, parseOptionalBoolean } = require('../utils/carFilters');
const { parsePagination, paginationMeta } = require('../utils/pagination');
const { imageUrlsFromFiles } = require('../middleware/uploadCarImages');

function parseCarFields(body, { requireAll = false } = {}) {
  const make = body.make != null ? String(body.make).trim() : '';
  const model = body.model != null ? String(body.model).trim() : '';
  const year = body.year != null ? Number(body.year) : NaN;
  const price = body.price != null ? Number(body.price) : NaN;
  const mileage = body.mileage != null ? Number(body.mileage) : NaN;
  const fuelType = body.fuelType != null ? String(body.fuelType).trim().toLowerCase() : '';
  const transmission =
    body.transmission != null ? String(body.transmission).trim().toLowerCase() : '';
  const color = body.color != null ? String(body.color).trim() : '';
  const description = body.description != null ? String(body.description) : '';
  const status = body.status != null ? String(body.status).trim().toLowerCase() : 'available';
  const showOnWebsite = parseOptionalBoolean(body.showOnWebsite);

  if (requireAll) {
    if (!make || !model || Number.isNaN(year) || Number.isNaN(price) || Number.isNaN(mileage)) {
      return { error: 'make, model, year, price, and mileage are required.' };
    }
    if (!fuelType || !FUEL_TYPES.includes(fuelType)) {
      return { error: `fuelType must be one of: ${FUEL_TYPES.join(', ')}.` };
    }
    if (!transmission || !TRANSMISSIONS.includes(transmission)) {
      return { error: `transmission must be one of: ${TRANSMISSIONS.join(', ')}.` };
    }
    if (!color) return { error: 'color is required.' };
  }

  if (body.status != null && !CAR_STATUSES.includes(status)) {
    return { error: `status must be one of: ${CAR_STATUSES.join(', ')}.` };
  }

  const patch = {};
  if (body.make != null) patch.make = make;
  if (body.model != null) patch.model = model;
  if (body.year != null) patch.year = year;
  if (body.price != null) patch.price = price;
  if (body.mileage != null) patch.mileage = mileage;
  if (body.fuelType != null) patch.fuelType = fuelType;
  if (body.transmission != null) patch.transmission = transmission;
  if (body.color != null) patch.color = color;
  if (body.description != null) patch.description = description;
  if (body.status != null) patch.status = status;
  if (showOnWebsite !== undefined) patch.showOnWebsite = showOnWebsite;

  return { patch };
}

async function listCars(req, res) {
  const filter = buildCarFilter(req.query, req.auth.user);
  const { page, limit, skip } = parsePagination(req.query);

  const [total, cars] = await Promise.all([
    Car.countDocuments(filter),
    Car.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name email'),
  ]);

  res.json({
    ok: true,
    cars: cars.map(toPublicCar),
    pagination: paginationMeta(page, limit, total),
  });
}

async function getCar(req, res) {
  const car = await Car.findById(req.params.id).populate('createdBy', 'name email');
  if (!car) {
    res.status(404).json({ ok: false, message: 'Car not found.' });
    return;
  }
  if (!salespersonCanViewCar(req.auth.user, car)) {
    res.status(403).json({ ok: false, message: 'You do not have permission to view this car.' });
    return;
  }
  res.json({ ok: true, car: toPublicCar(car) });
}

async function createCar(req, res) {
  const parsed = parseCarFields(req.body, { requireAll: true });
  if (parsed.error) {
    res.status(400).json({ ok: false, message: parsed.error });
    return;
  }

  const images = imageUrlsFromFiles(req.files);
  const car = await Car.create({
    ...parsed.patch,
    images,
    createdBy: req.auth.user._id,
  });
  await car.populate('createdBy', 'name email');

  res.status(201).json({ ok: true, car: toPublicCar(car) });
}

async function updateCar(req, res) {
  const car = await Car.findById(req.params.id);
  if (!car) {
    res.status(404).json({ ok: false, message: 'Car not found.' });
    return;
  }

  const parsed = parseCarFields(req.body, { requireAll: false });
  if (parsed.error) {
    res.status(400).json({ ok: false, message: parsed.error });
    return;
  }

  Object.assign(car, parsed.patch);

  const newImages = imageUrlsFromFiles(req.files);
  if (newImages.length) {
    car.images = [...car.images, ...newImages];
  }

  if (req.body.images != null && typeof req.body.images === 'string') {
    try {
      const parsedImages = JSON.parse(req.body.images);
      if (Array.isArray(parsedImages)) {
        car.images = parsedImages.map(String);
      }
    } catch {
      /* keep merged images */
    }
  }

  await car.save();
  await car.populate('createdBy', 'name email');
  res.json({ ok: true, car: toPublicCar(car) });
}

async function deleteCar(req, res) {
  const car = await Car.findById(req.params.id);
  if (!car) {
    res.status(404).json({ ok: false, message: 'Car not found.' });
    return;
  }
  await car.deleteOne();
  res.json({ ok: true, message: 'Car deleted.' });
}

async function toggleWebsite(req, res) {
  const car = await Car.findById(req.params.id);
  if (!car) {
    res.status(404).json({ ok: false, message: 'Car not found.' });
    return;
  }
  car.showOnWebsite = !car.showOnWebsite;
  await car.save();
  await car.populate('createdBy', 'name email');
  res.json({
    ok: true,
    car: toPublicCar(car),
    message: car.showOnWebsite ? 'Car is now visible on the website.' : 'Car hidden from website.',
  });
}

module.exports = {
  listCars,
  getCar,
  createCar,
  updateCar,
  deleteCar,
  toggleWebsite,
};