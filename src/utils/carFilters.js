const { CAR_STATUSES } = require('../models/Car');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseOptionalBoolean(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (value === true || value === 'true' || value === '1') return true;
  if (value === false || value === 'false' || value === '0') return false;
  return undefined;
}

function applyCommonFilters(filter, query) {
  if (query.make) {
    filter.make = new RegExp(`^${escapeRegex(String(query.make).trim())}$`, 'i');
  }

  if (query.model != null && String(query.model).trim()) {
    filter.model = new RegExp(escapeRegex(String(query.model).trim()), 'i');
  }

  if (query.fuelType != null && String(query.fuelType).trim()) {
    filter.fuelType = String(query.fuelType).trim().toLowerCase();
  }

  if (query.transmission != null && String(query.transmission).trim()) {
    filter.transmission = String(query.transmission).trim().toLowerCase();
  }

  if (query.q != null && String(query.q).trim()) {
    const q = escapeRegex(String(query.q).trim());
    filter.$or = [
      { make: new RegExp(q, 'i') },
      { model: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') },
      { color: new RegExp(q, 'i') },
    ];
  }

  const showOnWebsite = parseOptionalBoolean(query.showOnWebsite);
  if (showOnWebsite !== undefined) {
    filter.showOnWebsite = showOnWebsite;
  }

  const minPrice =
    query.minPrice != null && query.minPrice !== '' ? Number(query.minPrice) : undefined;
  const maxPrice =
    query.maxPrice != null && query.maxPrice !== '' ? Number(query.maxPrice) : undefined;
  if (minPrice != null && !Number.isNaN(minPrice)) {
    filter.price = { ...(filter.price ?? {}), $gte: minPrice };
  }
  if (maxPrice != null && !Number.isNaN(maxPrice)) {
    filter.price = { ...(filter.price ?? {}), $lte: maxPrice };
  }

  return filter;
}

/**
 * @param {Record<string, unknown>} query
 * @param {{ role: string }} actor
 * @param {{ publicOnly?: boolean }} options
 */
function buildCarFilter(query, actor, options = {}) {
  const filter = {};

  if (options.publicOnly) {
    filter.showOnWebsite = true;
    return applyCommonFilters(filter, query);
  }

  if (actor.role === 'salesperson') {
    filter.status = 'available';
  } else if (query.status && CAR_STATUSES.includes(String(query.status))) {
    filter.status = String(query.status);
  }

  return applyCommonFilters(filter, query);
}

function salespersonCanViewCar(actor, car) {
  if (actor.role !== 'salesperson') return true;
  return car.status === 'available';
}

module.exports = { buildCarFilter, salespersonCanViewCar, parseOptionalBoolean };