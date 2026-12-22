/** Aligned with UNITYFE `crm.types` / `constants.ts` */

const LEAD_SOURCES = [
  'OLX',
  'Cars24',
  'CarWale',
  'Website',
  'Phone Call',
  'Walk-in',
  'WhatsApp',
  'Facebook',
  'Instagram',
  'Referral',
  'Other',
];

const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Visit/Test Drive Scheduled',
  'Test Drive Completed',
  'Negotiation',
  'Booking',
  'Won',
  'Lost',
  'On Hold',
];

const TERMINAL_LEAD_STATUSES = ['Won', 'Lost'];

const LEAD_PRIORITIES = ['Hot', 'Warm', 'Cold'];

const LOST_REASONS = [
  'Purchased elsewhere',
  'Price or budget issue',
  'No response after agreed attempts',
  'Not interested',
  'Purchase postponed or cancelled',
  'Vehicle requirement unavailable',
  'Other',
];

const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];

const TRANSMISSIONS = ['Manual', 'Automatic'];

const PURCHASE_TIMELINES = [
  'Immediately',
  'Within 7 days',
  'Within 30 days',
  'Later',
  'Undecided',
];

const FOLLOW_UP_TYPES = ['Call', 'WhatsApp', 'Visit', 'Email', 'Other'];

const FOLLOW_UP_STATUSES = ['Pending', 'Completed', 'Cancelled'];

const ACTIVITY_TYPES = [
  'lead_created',
  'lead_updated',
  'contact',
  'note',
  'status_change',
  'assignment',
  'follow_up',
  'lost_reason',
  'appointment',
  'booking',
];

const DEFAULT_LIST_LIMIT = 30;

module.exports = {
  LEAD_SOURCES,
  LEAD_STATUSES,
  TERMINAL_LEAD_STATUSES,
  LEAD_PRIORITIES,
  LOST_REASONS,
  FUEL_TYPES,
  TRANSMISSIONS,
  PURCHASE_TIMELINES,
  FOLLOW_UP_TYPES,
  FOLLOW_UP_STATUSES,
  ACTIVITY_TYPES,
  DEFAULT_LIST_LIMIT,
};