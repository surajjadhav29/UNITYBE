/**
 * TypeScript shapes for the Leads module (UNITYFE alignment).
 * Runtime model: `src/models/Lead.js` (Mongoose).
 */

export type LeadSource =
  | 'OLX'
  | 'Cars24'
  | 'CarWale'
  | 'Website'
  | 'Phone Call'
  | 'Walk-in'
  | 'WhatsApp'
  | 'Facebook'
  | 'Instagram'
  | 'Referral'
  | 'Other';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Visit/Test Drive Scheduled'
  | 'Test Drive Completed'
  | 'Negotiation'
  | 'Booking'
  | 'Won'
  | 'Lost'
  | 'On Hold';

export type LeadPriority = 'Hot' | 'Warm' | 'Cold';

export type FollowUpType = 'Call' | 'WhatsApp' | 'Visit' | 'Email' | 'Other';
export type FollowUpStatus = 'Pending' | 'Completed' | 'Cancelled';

export interface LeadFollowUpEmbed {
  id: string;
  scheduledAt: string;
  type: FollowUpType;
  assignedStaffId: string;
  notes?: string;
  status: FollowUpStatus;
  outcome?: string;
  createdById?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivityEmbed {
  id: string;
  actorId: string;
  type: string;
  title: string;
  detail?: string;
  meta?: Record<string, string>;
  createdAt: string;
}

export interface LeadRecord {
  id: string;
  leadNumber: string;
  customerName: string;
  mobile: string;
  alternateContact?: string;
  whatsapp?: string;
  email?: string;
  city?: string;
  source: LeadSource;
  preferredCar?: string;
  budget?: number;
  budgetMin?: number;
  budgetMax?: number;
  preferredYear?: string;
  fuelType?: string;
  transmission?: string;
  purchaseTimeline?: string;
  priority: LeadPriority;
  assignedStaffId: string | null;
  status: LeadStatus;
  lostReason?: string;
  lostNotes?: string;
  onHoldReason?: string;
  remarks?: string;
  interestedVehicleId?: string | null;
  bookingId?: string | null;
  createdById: string;
  lastContactAt?: string;
  nextFollowUpAt?: string;
  createdAt: string;
  updatedAt: string;
  followUps?: LeadFollowUpEmbed[];
  activities?: LeadActivityEmbed[];
}