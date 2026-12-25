const { ContactSubmission, toPublicContactSubmission } = require('../models/ContactSubmission');
const { upsertWebsiteLead } = require('./publicLeadsController');

const { isValidIndianMobile } = require('../utils/leadMobile');

function normalizePhone(raw) {
  if (raw == null) return '';
  return String(raw).replace(/\D/g, '').slice(-10);
}

async function submitPublicContact(req, res) {
  const name = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const phone = normalizePhone(req.body.phone);
  const message = String(req.body.message ?? '').trim();

  if (!name || name.length < 2) {
    res.status(400).json({ ok: false, message: 'Name is required.' });
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ ok: false, message: 'A valid email is required.' });
    return;
  }
  if (!message || message.length < 5) {
    res.status(400).json({ ok: false, message: 'Message is required (at least 5 characters).' });
    return;
  }

  if (!isValidIndianMobile(phone)) {
    res.status(400).json({
      ok: false,
      message: 'Enter a valid 10-digit mobile number so we can reach you.',
    });
    return;
  }

  const doc = await ContactSubmission.create({
    name,
    email,
    phone,
    message,
  });

  let leadNumber;
  try {
    const leadResult = await upsertWebsiteLead({
      customerName: name,
      mobile: phone,
      email,
      remarks: message,
      enquiryKind: 'contact',
    });
    if (!leadResult.error) leadNumber = leadResult.lead.leadNumber;
  } catch (err) {
    console.warn('[publicContact] lead sync failed:', err.message);
  }

  res.status(201).json({
    ok: true,
    message: 'Thank you — we received your message.',
    submission: toPublicContactSubmission(doc),
    leadNumber,
  });
}

module.exports = { submitPublicContact };