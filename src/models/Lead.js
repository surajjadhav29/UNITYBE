const mongoose = require('mongoose');
const {
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_PRIORITIES,
  LOST_REASONS,
  FUEL_TYPES,
  TRANSMISSIONS,
  PURCHASE_TIMELINES,
  FOLLOW_UP_TYPES,
  FOLLOW_UP_STATUSES,
  ACTIVITY_TYPES,
} = require('../constants/leadEnums');

const followUpSubSchema = new mongoose.Schema(
  {
    scheduledAt: { type: Date, required: true },
    type: { type: String, enum: FOLLOW_UP_TYPES, default: 'Call' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    notes: { type: String, default: '', maxlength: 2000 },
    status: { type: String, enum: FOLLOW_UP_STATUSES, default: 'Pending' },
    outcome: { type: String, default: '', maxlength: 2000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

const activitySubSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ACTIVITY_TYPES, required: true },
  title: { type: String, required: true, maxlength: 200 },
  detail: { type: String, default: '', maxlength: 5000 },
  meta: { type: Map, of: String, default: undefined },
  createdAt: { type: Date, default: Date.now },
});

const leadSchema = new mongoose.Schema(
  {
    leadNumber: { type: String, required: true, unique: true, trim: true },
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    mobile: { type: String, required: true, trim: true },
    mobileNormalized: { type: String, required: true },
    alternateContact: { type: String, default: '', trim: true, maxlength: 40 },
    whatsapp: { type: String, default: '', trim: true, maxlength: 20 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    city: { type: String, default: '', trim: true, maxlength: 120 },
    source: { type: String, enum: LEAD_SOURCES, required: true },
    preferredCar: { type: String, default: '', trim: true, maxlength: 120 },
    budget: { type: Number, min: 0 },
    budgetMin: { type: Number, min: 0 },
    budgetMax: { type: Number, min: 0 },
    preferredYear: { type: String, default: '', maxlength: 40 },
    fuelType: { type: String, enum: FUEL_TYPES },
    transmission: { type: String, enum: TRANSMISSIONS },
    purchaseTimeline: { type: String, enum: PURCHASE_TIMELINES },
    priority: { type: String, enum: LEAD_PRIORITIES, default: 'Warm' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: LEAD_STATUSES, default: 'New' },
    lostReason: { type: String, enum: LOST_REASONS },
    lostNotes: { type: String, default: '', maxlength: 2000 },
    onHoldReason: { type: String, default: '', maxlength: 500 },
    remarks: { type: String, default: '', maxlength: 5000 },
    interestedVehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', default: null },
    booking: { type: mongoose.Schema.Types.ObjectId, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lastContactAt: { type: Date },
    nextFollowUpAt: { type: Date },
    followUps: { type: [followUpSubSchema], default: [] },
    activities: { type: [activitySubSchema], default: [] },
  },
  { timestamps: true },
);

leadSchema.index({ status: 1, updatedAt: -1 });
leadSchema.index({ assignedTo: 1, status: 1, updatedAt: -1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ mobileNormalized: 1 });
leadSchema.index({ nextFollowUpAt: 1 });
leadSchema.index({ customerName: 'text', leadNumber: 'text', mobile: 'text' });

function refId(field) {
  if (!field) return null;
  if (typeof field === 'object' && field._id) return field._id.toString();
  return field.toString();
}

function assignedPublic(doc) {
  if (!doc.assignedTo) return null;
  if (typeof doc.assignedTo === 'object' && doc.assignedTo._id) {
    return {
      id: doc.assignedTo._id.toString(),
      name: doc.assignedTo.name,
    };
  }
  return { id: doc.assignedTo.toString() };
}

function toPublicFollowUp(fu) {
  return {
    id: fu._id.toString(),
    scheduledAt: fu.scheduledAt.toISOString(),
    type: fu.type,
    assignedStaffId: refId(fu.assignedTo),
    notes: fu.notes || undefined,
    status: fu.status,
    outcome: fu.outcome || undefined,
    createdById: refId(fu.createdBy) || undefined,
    createdAt: fu.createdAt.toISOString(),
    updatedAt: fu.updatedAt.toISOString(),
  };
}

function toPublicActivity(act) {
  const meta = act.meta instanceof Map ? Object.fromEntries(act.meta) : act.meta;
  return {
    id: act._id.toString(),
    actorId: refId(act.actor),
    type: act.type,
    title: act.title,
    detail: act.detail || undefined,
    meta: meta && Object.keys(meta).length ? meta : undefined,
    createdAt: (act.createdAt || new Date()).toISOString(),
  };
}

function toPublicLead(doc, options = {}) {
  const { includeFollowUps = false, includeActivities = false, slim = false } = options;
  const assigned = assignedPublic(doc);
  const base = {
    id: doc._id.toString(),
    leadNumber: doc.leadNumber,
    customerName: doc.customerName,
    mobile: doc.mobile,
    alternateContact: doc.alternateContact || undefined,
    whatsapp: doc.whatsapp || undefined,
    email: doc.email || undefined,
    city: doc.city || undefined,
    source: doc.source,
    preferredCar: doc.preferredCar || undefined,
    budget: doc.budget,
    budgetMin: doc.budgetMin,
    budgetMax: doc.budgetMax,
    preferredYear: doc.preferredYear || undefined,
    fuelType: doc.fuelType || undefined,
    transmission: doc.transmission || undefined,
    purchaseTimeline: doc.purchaseTimeline || undefined,
    priority: doc.priority,
    assignedStaffId: assigned?.id ?? null,
    assignedStaff: assigned || undefined,
    status: doc.status,
    lostReason: doc.lostReason || undefined,
    lostNotes: doc.lostNotes || undefined,
    onHoldReason: doc.onHoldReason || undefined,
    remarks: doc.remarks || undefined,
    interestedVehicleId: refId(doc.interestedVehicle),
    bookingId: refId(doc.booking),
    createdById: refId(doc.createdBy),
    lastContactAt: doc.lastContactAt ? doc.lastContactAt.toISOString() : undefined,
    nextFollowUpAt: doc.nextFollowUpAt ? doc.nextFollowUpAt.toISOString() : undefined,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };

  if (slim) {
    return {
      id: base.id,
      leadNumber: base.leadNumber,
      customerName: base.customerName,
      mobile: base.mobile,
      source: base.source,
      status: base.status,
      priority: base.priority,
      assignedStaffId: base.assignedStaffId,
      budget: base.budget,
      preferredCar: base.preferredCar,
      lastContactAt: base.lastContactAt,
      nextFollowUpAt: base.nextFollowUpAt,
      createdAt: base.createdAt,
      updatedAt: base.updatedAt,
    };
  }

  if (includeFollowUps) {
    base.followUps = (doc.followUps || [])
      .slice()
      .sort((a, b) => b.scheduledAt - a.scheduledAt)
      .map(toPublicFollowUp);
  }
  if (includeActivities) {
    base.activities = (doc.activities || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(toPublicActivity);
  }
  return base;
}

const Lead = mongoose.model('Lead', leadSchema);

module.exports = { Lead, toPublicLead, toPublicFollowUp, toPublicActivity };