const { Lead } = require('../models/Lead');
const { nextLeadNumber } = require('../models/LeadCounter');
const { normalizeMobile, isValidIndianMobile } = require('../utils/leadMobile');
const { getWebsiteLeadActor } = require('../utils/websiteLeadActor');
const { FUEL_TYPES, TRANSMISSIONS } = require('../constants/leadEnums');

function pushActivity(lead, actorId, payload) {
  lead.activities.unshift({
    actor: actorId,
    type: payload.type,
    title: payload.title,
    detail: payload.detail ?? '',
    createdAt: new Date(),
  });
}

function mapFuelType(raw) {
  if (!raw) return undefined;
  const value = String(raw).trim();
  const lower = value.toLowerCase();
  if (lower === 'petrol') return 'Petrol';
  if (lower === 'diesel') return 'Diesel';
  if (lower === 'cng') return 'CNG';
  if (lower === 'electric') return 'Electric';
  if (FUEL_TYPES.includes(value)) return value;
  return undefined;
}

function mapTransmission(raw) {
  if (!raw) return undefined;
  const value = String(raw).trim();
  const lower = value.toLowerCase();
  if (lower === 'manual') return 'Manual';
  if (lower === 'automatic') return 'Automatic';
  if (TRANSMISSIONS.includes(value)) return value;
  return undefined;
}

async function upsertWebsiteLead({
  customerName,
  mobile,
  email,
  city,
  preferredCar,
  preferredYear,
  fuelType,
  remarks,
  enquiryKind,
}) {
  const actor = await getWebsiteLeadActor();
  const normalizedMobile = normalizeMobile(mobile);

  if (!customerName || customerName.length < 2) {
    return { error: 'Name is required.', status: 400 };
  }
  if (!isValidIndianMobile(normalizedMobile)) {
    return { error: 'A valid 10-digit mobile number is required.', status: 400 };
  }

  const activityTitle =
    enquiryKind === 'sell' ? 'Sell-car form submitted' : 'Contact form submitted';
  const activityDetail = [remarks, email ? `Email: ${email}` : ''].filter(Boolean).join('\n');

  const duplicate = await Lead.findOne({ mobileNormalized: normalizedMobile });
  if (duplicate) {
    pushActivity(duplicate, actor._id, {
      type: 'note',
      title: activityTitle,
      detail: activityDetail.slice(0, 5000),
    });
    if (email && !duplicate.email) duplicate.email = email;
    if (city && !duplicate.city) duplicate.city = city;
    await duplicate.save();
    return { lead: duplicate, created: false };
  }

  const leadNumber = await nextLeadNumber();
  const lead = new Lead({
    leadNumber,
    customerName,
    mobile: normalizedMobile,
    mobileNormalized: normalizedMobile,
    email: email ?? '',
    city: city ?? '',
    source: 'Website',
    preferredCar: preferredCar ?? '',
    preferredYear: preferredYear ?? '',
    fuelType: fuelType ?? undefined,
    remarks: remarks ?? '',
    status: 'New',
    priority: enquiryKind === 'sell' ? 'Hot' : 'Warm',
    createdBy: actor._id,
    assignedTo: null,
  });

  pushActivity(lead, actor._id, {
    type: 'lead_created',
    title: activityTitle,
    detail: activityDetail.slice(0, 5000),
  });

  await lead.save();
  return { lead, created: true };
}

async function submitPublicSellLead(req, res) {
  const customerName = String(req.body.name ?? req.body.customerName ?? '').trim();
  const mobile = req.body.phone ?? req.body.mobile;
  const brand = String(req.body.brand ?? '').trim();
  const year = String(req.body.year ?? '').trim();
  const km = String(req.body.km ?? req.body.kilometres ?? '').trim();
  const fuel = String(req.body.fuel ?? req.body.fuelType ?? '').trim();
  const area = String(req.body.area ?? req.body.city ?? '').trim();

  const preferredCar = [brand, year ? `(${year})` : ''].filter(Boolean).join(' ').trim();
  const remarks = [
    'Sell-your-car enquiry from public website.',
    km ? `Kilometres: ${km}` : '',
    fuel ? `Fuel: ${fuel}` : '',
    area ? `Area: ${area}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await upsertWebsiteLead({
    customerName,
    mobile,
    city: area,
    preferredCar,
    preferredYear: year,
    fuelType: mapFuelType(fuel),
    remarks,
    enquiryKind: 'sell',
  });

  if (result.error) {
    res.status(result.status).json({ ok: false, message: result.error });
    return;
  }

  res.status(result.created ? 201 : 200).json({
    ok: true,
    message: 'Thanks — our team will call you shortly.',
    leadNumber: result.lead.leadNumber,
  });
}

async function submitPublicContactLead(req, res) {
  const customerName = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const mobile = req.body.phone ?? req.body.mobile;
  const message = String(req.body.message ?? '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ ok: false, message: 'A valid email is required.' });
    return;
  }
  if (!message || message.length < 5) {
    res.status(400).json({ ok: false, message: 'Message is required.' });
    return;
  }

  const normalizedMobile = normalizeMobile(mobile);
  if (!isValidIndianMobile(normalizedMobile)) {
    res.status(400).json({
      ok: false,
      message: 'Enter a valid 10-digit mobile number so we can reach you.',
    });
    return;
  }

  const result = await upsertWebsiteLead({
    customerName,
    mobile: normalizedMobile,
    email,
    remarks: message,
    enquiryKind: 'contact',
  });

  if (result.error) {
    res.status(result.status).json({ ok: false, message: result.error });
    return;
  }

  res.status(result.created ? 201 : 200).json({
    ok: true,
    message: 'Thank you — we received your message.',
    leadNumber: result.lead.leadNumber,
  });
}

module.exports = { submitPublicSellLead, submitPublicContactLead, upsertWebsiteLead };