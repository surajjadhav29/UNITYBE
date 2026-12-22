const { TERMINAL_LEAD_STATUSES, LEAD_STATUSES, LEAD_SOURCES, LEAD_PRIORITIES } = require('../constants/leadEnums');

function validateStatusTransition(nextStatus, lead, patch = {}) {
  if (!LEAD_STATUSES.includes(nextStatus)) {
    return 'Invalid status.';
  }
  if (nextStatus === 'Lost') {
    const reason = patch.lostReason ?? lead.lostReason;
    if (!reason) return 'Select a lost reason before marking Lost.';
  }
  if (nextStatus === 'On Hold') {
    const reason = String(patch.onHoldReason ?? lead.onHoldReason ?? '').trim();
    if (!reason) return 'Add a reason before putting the lead on hold.';
  }
  if (nextStatus === 'Won') {
    const bookingId = patch.booking ?? patch.bookingId ?? lead.booking;
    if (!bookingId) return 'Complete a booking/sale before marking Won.';
  }
  return null;
}

function pickLeadFields(body) {
  const fields = {};
  const map = {
    customerName: 'customerName',
    mobile: 'mobile',
    alternateContact: 'alternateContact',
    whatsapp: 'whatsapp',
    email: 'email',
    city: 'city',
    source: 'source',
    preferredCar: 'preferredCar',
    budget: 'budget',
    budgetMin: 'budgetMin',
    budgetMax: 'budgetMax',
    preferredYear: 'preferredYear',
    fuelType: 'fuelType',
    transmission: 'transmission',
    purchaseTimeline: 'purchaseTimeline',
    priority: 'priority',
    status: 'status',
    lostReason: 'lostReason',
    lostNotes: 'lostNotes',
    onHoldReason: 'onHoldReason',
    remarks: 'remarks',
  };

  for (const [key, schemaKey] of Object.entries(map)) {
    if (body[key] !== undefined) fields[schemaKey] = body[key];
  }

  if (body.assignedStaffId !== undefined || body.assignedTo !== undefined) {
    const raw = body.assignedStaffId ?? body.assignedTo;
    fields.assignedTo = raw === null || raw === '' ? null : raw;
  }
  if (body.interestedVehicleId !== undefined) {
    const raw = body.interestedVehicleId;
    fields.interestedVehicle = raw === null || raw === '' ? null : raw;
  }
  if (body.bookingId !== undefined) {
    fields.booking = body.bookingId === null || body.bookingId === '' ? null : body.bookingId;
  }

  if (fields.source && !LEAD_SOURCES.includes(fields.source)) {
    return { error: 'Invalid lead source.' };
  }
  if (fields.priority && !LEAD_PRIORITIES.includes(fields.priority)) {
    return { error: 'Invalid priority.' };
  }

  return { fields };
}

module.exports = { validateStatusTransition, pickLeadFields, TERMINAL_LEAD_STATUSES };