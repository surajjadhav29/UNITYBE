const { LEAD_SOURCES } = require('../constants/leadEnums');
const { normalizeMobile, isValidIndianMobile } = require('./leadMobile');

function escapeCsvCell(cell) {
  return `"${String(cell ?? '').replace(/"/g, '""')}"`;
}

function leadsToCsv(leads, getStaffName) {
  const headers = [
    'Lead ID',
    'Customer',
    'Mobile',
    'Source',
    'Status',
    'Priority',
    'Staff',
    'Budget',
    'Preferred Car',
    'Last Contact',
    'Next Follow-up',
    'Created',
  ];
  const rows = leads.map((l) =>
    [
      l.leadNumber || l.id,
      l.customerName,
      l.mobile,
      l.source,
      l.status,
      l.priority,
      getStaffName(l.assignedStaffId),
      l.budget ?? '',
      l.preferredCar ?? '',
      l.lastContactAt ?? '',
      l.nextFollowUpAt ?? '',
      l.createdAt,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

function parseCsvRows(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { error: 'CSV must include a header row and at least one data row.' };

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/"/g, ''));
  const idx = (names) => headers.findIndex((h) => names.some((n) => h.includes(n)));

  const nameI = idx(['name', 'customer']);
  const mobileI = idx(['mobile', 'phone']);
  const sourceI = idx(['source']);
  const cityI = idx(['city', 'location']);
  const budgetI = idx(['budget']);
  const carI = idx(['car', 'model', 'preferred']);

  if (nameI < 0 || mobileI < 0) {
    return {
      error:
        'Could not read CSV. Need columns: customer name, mobile (optional: source, city, budget, preferredCar).',
    };
  }

  const parsed = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    const lineNo = i + 1;
    const cols =
      lines[i].match(/("([^"]|"")*"|[^,]*)/g)?.map((c) =>
        c.replace(/^"|"$/g, '').replace(/""/g, '"').trim(),
      ) ?? [];

    const customerName = cols[nameI]?.trim();
    const mobile = normalizeMobile(cols[mobileI]);

    if (!customerName) {
      errors.push({ row: lineNo, message: 'Missing customer name.' });
      continue;
    }
    if (!isValidIndianMobile(mobile)) {
      errors.push({ row: lineNo, message: 'Invalid mobile (need 10-digit Indian number).' });
      continue;
    }

    let source = (cols[sourceI]?.trim() || 'Other');
    if (!LEAD_SOURCES.includes(source)) source = 'Other';

    const budgetRaw = cols[budgetI]?.replace(/\D/g, '');
    const budget = budgetRaw ? Number(budgetRaw) : undefined;

    parsed.push({
      row: lineNo,
      customerName,
      mobile,
      source,
      city: cols[cityI]?.trim() || undefined,
      budget: Number.isFinite(budget) ? budget : undefined,
      preferredCar: cols[carI]?.trim() || undefined,
    });
  }

  return { rows: parsed, errors };
}

module.exports = { leadsToCsv, parseCsvRows };