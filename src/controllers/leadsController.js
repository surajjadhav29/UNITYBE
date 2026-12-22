const mongoose = require('mongoose');
const { Lead, toPublicLead } = require('../models/Lead');
const { nextLeadNumber } = require('../models/LeadCounter');
const { User } = require('../models/User');
const { DEFAULT_LIST_LIMIT, FOLLOW_UP_TYPES } = require('../constants/leadEnums');
const { parsePagination, paginationMeta } = require('../utils/pagination');
const { normalizeMobile, isValidIndianMobile } = require('../utils/leadMobile');
const { buildLeadListQuery } = require('../utils/leadFilters');
const { leadsToCsv, parseCsvRows } = require('../utils/leadCsv');
const { pickLeadFields, validateStatusTransition } = require('../utils/leadValidation');
const {
  listScopeFilter,
  canViewLead,
  canBulkAssign,
  canDeleteLeads,
} = require('../utils/leadAccess');

const populateLeadList = [
  { path: 'assignedTo', select: 'name role' },
  { path: 'createdBy', select: 'name' },
];

function staffNameFromLead(doc) {
  if (doc.assignedTo && typeof doc.assignedTo === 'object') return doc.assignedTo.name ?? 'Unassigned';
  return 'Unassigned';
}

async function findLeadForActor(id, actor) {
  if (!mongoose.isValidObjectId(id)) return null;
  const lead = await Lead.findById(id).populate([
    { path: 'assignedTo', select: 'name role' },
    { path: 'createdBy', select: 'name' },
    { path: 'interestedVehicle', select: 'make model year' },
  ]);
  if (!lead) return null;
  if (!canViewLead(actor, lead)) return 'forbidden';
  return lead;
}

function pushActivity(lead, actorId, payload) {
  lead.activities.unshift({
    actor: actorId,
    type: payload.type,
    title: payload.title,
    detail: payload.detail ?? '',
    meta: payload.meta,
    createdAt: new Date(),
  });
}

async function listLeads(req, res) {
  const scope = await listScopeFilter(req.auth.user);
  const filters = buildLeadListQuery(req.query, req.auth.user._id.toString());
  const mongoQuery = Object.keys(scope).length
    ? Object.keys(filters).length
      ? { $and: [scope, filters] }
      : scope
    : filters;

  const { page, limit, skip } = parsePagination(req.query);
  const effectiveLimit = Math.min(
    100,
    Math.max(1, Number.parseInt(String(req.query.limit ?? DEFAULT_LIST_LIMIT), 10) || DEFAULT_LIST_LIMIT),
  );
  const skipAdj = (page - 1) * effectiveLimit;

  const sort = String(req.query.sort ?? '-updatedAt');
  const sortObj = {};
  if (sort.startsWith('-')) sortObj[sort.slice(1)] = -1;
  else sortObj[sort] = 1;
  if (!sortObj.updatedAt) sortObj.updatedAt = -1;
  sortObj.createdAt = -1;

  const [total, docs] = await Promise.all([
    Lead.countDocuments(mongoQuery),
    Lead.find(mongoQuery).sort(sortObj).skip(skipAdj).limit(effectiveLimit).populate(populateLeadList),
  ]);

  res.json({
    ok: true,
    leads: docs.map((d) => toPublicLead(d, { slim: req.query.slim === '1' })),
    pagination: paginationMeta(page, effectiveLimit, total),
  });
}

async function getLeadMeta(req, res) {
  const {
    LEAD_SOURCES,
    LEAD_STATUSES,
    LEAD_PRIORITIES,
    LOST_REASONS,
    FUEL_TYPES,
    TRANSMISSIONS,
    PURCHASE_TIMELINES,
  } = require('../constants/leadEnums');
  res.json({
    ok: true,
    sources: LEAD_SOURCES,
    statuses: LEAD_STATUSES,
    priorities: LEAD_PRIORITIES,
    lostReasons: LOST_REASONS,
    fuelTypes: FUEL_TYPES,
    transmissions: TRANSMISSIONS,
    purchaseTimelines: PURCHASE_TIMELINES,
  });
}

async function getLead(req, res) {
  const lead = await findLeadForActor(req.params.id, req.auth.user);
  if (lead === 'forbidden') {
    res.status(403).json({ ok: false, message: 'You do not have permission to view this lead.' });
    return;
  }
  if (!lead) {
    res.status(404).json({ ok: false, message: 'Lead not found.' });
    return;
  }

  const include = String(req.query.include ?? '').split(',').map((s) => s.trim());
  res.json({
    ok: true,
    lead: toPublicLead(lead, {
      includeFollowUps: include.includes('followUps'),
      includeActivities: include.includes('activities'),
    }),
  });
}

async function createLead(req, res) {
  const picked = pickLeadFields(req.body);
  if (picked.error) {
    res.status(400).json({ ok: false, message: picked.error });
    return;
  }

  const customerName = String(picked.fields.customerName ?? req.body.customerName ?? '').trim();
  const mobile = normalizeMobile(req.body.mobile);
  if (!customerName) {
    res.status(400).json({ ok: false, message: 'Customer name is required.' });
    return;
  }
  if (!isValidIndianMobile(mobile)) {
    res.status(400).json({ ok: false, message: 'Enter a valid 10-digit mobile number.' });
    return;
  }

  const duplicate = await Lead.findOne({ mobileNormalized: mobile });
  if (duplicate) {
    res.status(409).json({
      ok: false,
      message: `Mobile already used on lead ${duplicate.leadNumber}.`,
    });
    return;
  }

  const status = picked.fields.status ?? 'New';
  const statusErr = validateStatusTransition(status, {}, picked.fields);
  if (statusErr) {
    res.status(400).json({ ok: false, message: statusErr });
    return;
  }

  const leadNumber = await nextLeadNumber();
  const actor = req.auth.user;

  const lead = new Lead({
    ...picked.fields,
    customerName,
    mobile,
    mobileNormalized: mobile,
    leadNumber,
    createdBy: actor._id,
    assignedTo: picked.fields.assignedTo ?? (actor.role === 'salesperson' ? actor._id : null),
    status,
    priority: picked.fields.priority ?? 'Warm',
    source: picked.fields.source ?? 'Website',
  });

  pushActivity(lead, actor._id, {
    type: 'lead_created',
    title: 'Lead created',
    detail: duplicate ? undefined : undefined,
  });

  await lead.save();
  await lead.populate(populateLeadList);

  res.status(201).json({ ok: true, lead: toPublicLead(lead) });
}

async function patchLead(req, res) {
  const lead = await findLeadForActor(req.params.id, req.auth.user);
  if (lead === 'forbidden') {
    res.status(403).json({ ok: false, message: 'You do not have permission to edit this lead.' });
    return;
  }
  if (!lead) {
    res.status(404).json({ ok: false, message: 'Lead not found.' });
    return;
  }

  const picked = pickLeadFields(req.body);
  if (picked.error) {
    res.status(400).json({ ok: false, message: picked.error });
    return;
  }

  if (picked.fields.mobile !== undefined) {
    const mobile = normalizeMobile(picked.fields.mobile);
    if (!isValidIndianMobile(mobile)) {
      res.status(400).json({ ok: false, message: 'Enter a valid 10-digit mobile number.' });
      return;
    }
    const dup = await Lead.findOne({
      mobileNormalized: mobile,
      _id: { $ne: lead._id },
    });
    if (dup) {
      res.status(409).json({ ok: false, message: `Mobile already used on lead ${dup.leadNumber}.` });
      return;
    }
    lead.mobile = mobile;
    lead.mobileNormalized = mobile;
    delete picked.fields.mobile;
  }

  const nextStatus = picked.fields.status ?? lead.status;
  const statusErr = validateStatusTransition(nextStatus, lead, picked.fields);
  if (statusErr) {
    res.status(400).json({ ok: false, message: statusErr });
    return;
  }

  const actor = req.auth.user;
  const prevStatus = lead.status;
  const prevPriority = lead.priority;
  const prevAssignee = lead.assignedTo?.toString() ?? null;

  Object.assign(lead, picked.fields);

  if (picked.fields.status && picked.fields.status !== prevStatus) {
    pushActivity(lead, actor._id, {
      type: 'status_change',
      title: 'Status updated',
      detail: `${prevStatus} → ${picked.fields.status}`,
      meta: { from: prevStatus, to: picked.fields.status },
    });
  }
  if (picked.fields.priority && picked.fields.priority !== prevPriority) {
    pushActivity(lead, actor._id, {
      type: 'lead_updated',
      title: 'Priority updated',
      detail: `${prevPriority} → ${picked.fields.priority}`,
    });
  }
  if (
    picked.fields.assignedTo !== undefined &&
    (lead.assignedTo?.toString() ?? null) !== prevAssignee
  ) {
    pushActivity(lead, actor._id, {
      type: 'assignment',
      title: 'Lead reassigned',
      detail: `${prevAssignee ?? 'Unassigned'} → ${lead.assignedTo?.toString() ?? 'Unassigned'}`,
    });
  }

  await lead.save();
  await lead.populate(populateLeadList);
  res.json({ ok: true, lead: toPublicLead(lead) });
}

async function updateKanbanStage(req, res) {
  req.body = { ...req.body, status: req.body.status ?? req.body.stage };
  return patchLead(req, res);
}

async function deleteLead(req, res) {
  if (!canDeleteLeads(req.auth.user)) {
    res.status(403).json({ ok: false, message: 'Only admins can delete leads.' });
    return;
  }
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    res.status(404).json({ ok: false, message: 'Lead not found.' });
    return;
  }
  await lead.deleteOne();
  res.json({ ok: true, message: 'Lead deleted.' });
}

async function bulkDeleteLeads(req, res) {
  if (!canDeleteLeads(req.auth.user)) {
    res.status(403).json({ ok: false, message: 'Only admins can delete leads.' });
    return;
  }
  const leadIds = Array.isArray(req.body.leadIds) ? req.body.leadIds : [];
  if (!leadIds.length) {
    res.status(400).json({ ok: false, message: 'No leads selected.' });
    return;
  }
  const result = await Lead.deleteMany({ _id: { $in: leadIds } });
  res.json({ ok: true, deleted: result.deletedCount });
}

async function bulkAssignLeads(req, res) {
  if (!canBulkAssign(req.auth.user)) {
    res.status(403).json({ ok: false, message: 'Only admins or managers can bulk assign.' });
    return;
  }
  const leadIds = Array.isArray(req.body.leadIds) ? req.body.leadIds : [];
  const staffRaw = req.body.assignedStaffId ?? req.body.assignedTo;
  const assignedTo =
    staffRaw === null || staffRaw === '' || staffRaw === undefined ? null : staffRaw;

  if (!leadIds.length) {
    res.status(400).json({ ok: false, message: 'No leads selected.' });
    return;
  }
  if (assignedTo && !mongoose.isValidObjectId(assignedTo)) {
    res.status(400).json({ ok: false, message: 'Invalid assignee.' });
    return;
  }

  const actor = req.auth.user;
  const leads = await Lead.find({ _id: { $in: leadIds } });
  const now = new Date();

  for (const lead of leads) {
    const prev = lead.assignedTo?.toString() ?? null;
    if (prev === (assignedTo?.toString() ?? null)) continue;
    lead.assignedTo = assignedTo;
    lead.updatedAt = now;
    pushActivity(lead, actor._id, {
      type: 'assignment',
      title: 'Bulk reassignment',
      detail: `${prev ?? 'Unassigned'} → ${assignedTo?.toString() ?? 'Unassigned'}`,
    });
    await lead.save();
  }

  res.json({ ok: true, message: `${leadIds.length} lead(s) updated.`, count: leadIds.length });
}

async function bulkStatusLeads(req, res) {
  if (!canBulkAssign(req.auth.user)) {
    res.status(403).json({ ok: false, message: 'Only admins or managers can bulk update status.' });
    return;
  }
  const leadIds = Array.isArray(req.body.leadIds) ? req.body.leadIds : [];
  const status = req.body.status;
  if (!leadIds.length || !status) {
    res.status(400).json({ ok: false, message: 'leadIds and status are required.' });
    return;
  }

  const lostReason = req.body.lostReason;
  const onHoldReason = req.body.onHoldReason;
  const actor = req.auth.user;
  const errors = [];
  let updated = 0;

  for (const id of leadIds) {
    const lead = await Lead.findById(id);
    if (!lead) {
      errors.push({ leadId: id, message: 'Not found.' });
      continue;
    }
    const patch = { status, lostReason, onHoldReason };
    const err = validateStatusTransition(status, lead, patch);
    if (err) {
      errors.push({ leadId: id, message: err });
      continue;
    }
    const prev = lead.status;
    lead.status = status;
    if (lostReason) lead.lostReason = lostReason;
    if (onHoldReason) lead.onHoldReason = onHoldReason;
    pushActivity(lead, actor._id, {
      type: 'status_change',
      title: 'Bulk status update',
      detail: `${prev} → ${status}`,
    });
    await lead.save();
    updated += 1;
  }

  res.json({ ok: true, updated, errors });
}

async function exportLeadsCsv(req, res) {
  const scope = await listScopeFilter(req.auth.user);
  const filters = buildLeadListQuery(req.query, req.auth.user._id.toString());
  const mongoQuery = Object.keys(scope).length
    ? Object.keys(filters).length
      ? { $and: [scope, filters] }
      : scope
    : filters;

  const docs = await Lead.find(mongoQuery).sort({ updatedAt: -1 }).populate(populateLeadList).limit(5000);
  const publicLeads = docs.map((d) => toPublicLead(d));
  const csv = leadsToCsv(publicLeads, (id) => {
    const doc = docs.find((x) => x._id.toString() === id);
    return doc ? staffNameFromLead(doc) : 'Unassigned';
  });

  const filename = `unity-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
}

async function importLeadsCsv(req, res) {
  const raw = req.file?.buffer ? req.file.buffer.toString('utf8') : String(req.body.csv ?? '');
  if (!raw.trim()) {
    res.status(400).json({ ok: false, message: 'CSV file or csv body is required.' });
    return;
  }

  const parsed = parseCsvRows(raw);
  if (parsed.error) {
    res.status(400).json({ ok: false, message: parsed.error, errors: parsed.errors ?? [] });
    return;
  }

  const actor = req.auth.user;
  const rowErrors = [...(parsed.errors ?? [])];
  const imported = [];
  const skipped = [];

  for (const row of parsed.rows) {
    const existing = await Lead.findOne({ mobileNormalized: row.mobile });
    if (existing) {
      rowErrors.push({
        row: row.row,
        message: `Duplicate mobile on ${existing.leadNumber}.`,
      });
      skipped.push(row.row);
      continue;
    }

    const leadNumber = await nextLeadNumber();
    const lead = new Lead({
      leadNumber,
      customerName: row.customerName,
      mobile: row.mobile,
      mobileNormalized: row.mobile,
      source: row.source || 'Other',
      city: row.city ?? '',
      budget: row.budget,
      preferredCar: row.preferredCar ?? '',
      status: 'New',
      priority: 'Warm',
      assignedTo: actor.role === 'admin' ? null : actor._id,
      createdBy: actor._id,
    });

    pushActivity(lead, actor._id, { type: 'lead_created', title: 'Lead imported' });
    try {
      await lead.save();
      imported.push({ row: row.row, leadNumber: lead.leadNumber, id: lead._id.toString() });
    } catch (e) {
      rowErrors.push({ row: row.row, message: e.message || 'Save failed.' });
    }
  }

  res.status(201).json({
    ok: true,
    imported: imported.length,
    skipped: skipped.length,
    leads: imported,
    errors: rowErrors,
  });
}

async function logContact(req, res) {
  const lead = await findLeadForActor(req.params.id, req.auth.user);
  if (lead === 'forbidden') {
    res.status(403).json({ ok: false, message: 'You do not have permission.' });
    return;
  }
  if (!lead) {
    res.status(404).json({ ok: false, message: 'Lead not found.' });
    return;
  }

  const contactType = FOLLOW_UP_TYPES.includes(req.body.contactType) ? req.body.contactType : 'Call';
  const clientResponse = String(req.body.clientResponse ?? '').trim();
  if (!clientResponse) {
    res.status(400).json({ ok: false, message: 'Customer feedback / discussion is required.' });
    return;
  }

  const actor = req.auth.user;
  const outcome = req.body.outcome;
  let nextStatus = req.body.newStatus;
  let stopFollowUps = false;

  if (outcome === 'purchased') {
    nextStatus = 'Won';
    stopFollowUps = true;
  } else if (outcome === 'do_not_call') {
    nextStatus = 'Lost';
    stopFollowUps = true;
  }

  if (nextStatus === 'Lost' && !(req.body.lostReason || lead.lostReason)) {
    res.status(400).json({ ok: false, message: 'Lost reason is required.' });
    return;
  }

  if (nextStatus === 'Won') {
    const err = validateStatusTransition('Won', lead, {});
    if (err) {
      res.status(400).json({ ok: false, message: err });
      return;
    }
  }

  const now = new Date();

  if (req.body.completeScheduledFollowUpId && mongoose.isValidObjectId(req.body.completeScheduledFollowUpId)) {
    const fu = lead.followUps.id(req.body.completeScheduledFollowUpId);
    if (fu) {
      fu.status = 'Completed';
      fu.outcome = clientResponse;
      fu.updatedAt = now;
      pushActivity(lead, actor._id, {
        type: 'follow_up',
        title: 'Scheduled follow-up completed',
        detail: clientResponse,
      });
    }
  }

  pushActivity(lead, actor._id, {
    type: 'contact',
    title: `${contactType} logged`,
    detail: clientResponse,
    meta: { contactType },
  });

  if (req.body.assignStaffId !== undefined || req.body.assignedStaffId !== undefined) {
    const raw = req.body.assignStaffId ?? req.body.assignedStaffId;
    lead.assignedTo = raw === null || raw === '' ? null : raw;
  }

  if (req.body.priority) lead.priority = req.body.priority;
  if (req.body.budget !== undefined) lead.budget = Number(req.body.budget);

  if (stopFollowUps) {
    lead.followUps.forEach((f) => {
      if (f.status === 'Pending') {
        f.status = 'Cancelled';
        f.updatedAt = now;
      }
    });
    lead.nextFollowUpAt = undefined;
    pushActivity(lead, actor._id, {
      type: 'follow_up',
      title: 'Follow-ups stopped',
      detail: 'No further call reminders for this lead.',
    });
  } else if (req.body.nextFollowUpAt) {
    const scheduledAt = new Date(req.body.nextFollowUpAt);
    const owner = lead.assignedTo ?? actor._id;
    lead.followUps.unshift({
      scheduledAt,
      type: req.body.nextFollowUpType ?? contactType,
      assignedTo: owner,
      notes: `Reminder after ${contactType.toLowerCase()}: ${clientResponse.slice(0, 120)}`,
      status: 'Pending',
      createdBy: actor._id,
    });
    lead.nextFollowUpAt = scheduledAt;
    pushActivity(lead, actor._id, {
      type: 'follow_up',
      title: 'Next follow-up set',
      detail: `${req.body.nextFollowUpType ?? contactType} on ${scheduledAt.toISOString()}`,
    });
  }

  if (nextStatus) {
    const prev = lead.status;
    lead.status = nextStatus;
    if (nextStatus === 'Lost') lead.lostReason = req.body.lostReason ?? lead.lostReason ?? 'Other';
    if (nextStatus !== prev) {
      pushActivity(lead, actor._id, {
        type: 'status_change',
        title: 'Status updated',
        detail: `${prev} → ${nextStatus}`,
      });
    }
  } else if (lead.status === 'New') {
    lead.status = 'Contacted';
    pushActivity(lead, actor._id, {
      type: 'status_change',
      title: 'Status updated',
      detail: 'New → Contacted',
    });
  }

  lead.lastContactAt = now;
  if (lead.remarks) lead.remarks = `${lead.remarks}\n—\n${clientResponse}`;
  else lead.remarks = clientResponse;

  await lead.save();
  res.json({ ok: true, lead: toPublicLead(lead, { includeFollowUps: true, includeActivities: true }) });
}

async function scheduleFollowUp(req, res) {
  const lead = await findLeadForActor(req.params.id, req.auth.user);
  if (lead === 'forbidden') {
    res.status(403).json({ ok: false, message: 'You do not have permission.' });
    return;
  }
  if (!lead) {
    res.status(404).json({ ok: false, message: 'Lead not found.' });
    return;
  }

  const scheduledAt = new Date(req.body.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) {
    res.status(400).json({ ok: false, message: 'scheduledAt is required.' });
    return;
  }

  const type = FOLLOW_UP_TYPES.includes(req.body.type) ? req.body.type : 'Call';
  const assignedRaw = req.body.assignedStaffId ?? req.body.assignedTo ?? lead.assignedTo ?? req.auth.user._id;

  lead.followUps.unshift({
    scheduledAt,
    type,
    assignedTo: assignedRaw,
    notes: String(req.body.notes ?? '').trim(),
    status: 'Pending',
    createdBy: req.auth.user._id,
  });
  lead.nextFollowUpAt = scheduledAt;

  pushActivity(lead, req.auth.user._id, {
    type: 'follow_up',
    title: 'Follow-up scheduled',
    detail: `${type} at ${scheduledAt.toISOString()}`,
  });

  await lead.save();
  res.status(201).json({ ok: true, lead: toPublicLead(lead, { includeFollowUps: true }) });
}

async function patchFollowUp(req, res) {
  const lead = await findLeadForActor(req.params.id, req.auth.user);
  if (lead === 'forbidden' || !lead) {
    res.status(lead === 'forbidden' ? 403 : 404).json({
      ok: false,
      message: lead === 'forbidden' ? 'Forbidden.' : 'Lead not found.',
    });
    return;
  }

  const fu = lead.followUps.id(req.params.followUpId);
  if (!fu) {
    res.status(404).json({ ok: false, message: 'Follow-up not found.' });
    return;
  }

  if (req.body.status === 'Completed') {
    fu.status = 'Completed';
    fu.outcome = String(req.body.outcome ?? '').trim();
    lead.lastContactAt = new Date();
    pushActivity(lead, req.auth.user._id, {
      type: 'follow_up',
      title: 'Follow-up completed',
      detail: fu.outcome,
    });
  } else if (req.body.status === 'Cancelled') {
    fu.status = 'Cancelled';
  }

  await lead.save();
  res.json({ ok: true, followUp: {
    id: fu._id.toString(),
    status: fu.status,
    outcome: fu.outcome,
  } });
}

async function listActivities(req, res) {
  const lead = await findLeadForActor(req.params.id, req.auth.user);
  if (lead === 'forbidden' || !lead) {
    res.status(lead === 'forbidden' ? 403 : 404).json({
      ok: false,
      message: lead === 'forbidden' ? 'Forbidden.' : 'Lead not found.',
    });
    return;
  }
  res.json({
    ok: true,
    activities: (lead.activities || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((a) => ({
        id: a._id.toString(),
        actorId: a.actor.toString(),
        type: a.type,
        title: a.title,
        detail: a.detail,
        createdAt: a.createdAt,
      })),
  });
}

module.exports = {
  listLeads,
  getLeadMeta,
  getLead,
  createLead,
  patchLead,
  updateKanbanStage,
  deleteLead,
  bulkDeleteLeads,
  bulkAssignLeads,
  bulkStatusLeads,
  exportLeadsCsv,
  importLeadsCsv,
  logContact,
  scheduleFollowUp,
  patchFollowUp,
  listActivities,
};