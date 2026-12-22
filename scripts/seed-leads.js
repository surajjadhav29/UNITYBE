/**
 * Seed sample leads for CRM demo.
 * Usage: npm run seed:leads
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User } = require('../src/models/User');
const { Lead } = require('../src/models/Lead');
const { nextLeadNumber } = require('../src/models/LeadCounter');
const {
  LEAD_SOURCES,
  LEAD_STATUSES,
  LOST_REASONS,
} = require('../src/constants/leadEnums');

const SEED_ROWS = [
  {
    customerName: 'Rahul Sharma',
    mobile: '9876543210',
    city: 'Pune',
    source: 'CarWale',
    preferredCar: 'Hyundai Creta SX',
    budget: 950000,
    priority: 'Hot',
    status: 'New',
  },
  {
    customerName: 'Priya Deshmukh',
    mobile: '9822012345',
    city: 'Mumbai',
    source: 'Website',
    preferredCar: 'Honda City VX',
    budget: 820000,
    priority: 'Warm',
    status: 'Contacted',
  },
  {
    customerName: 'Amit Patel',
    mobile: '9123456780',
    city: 'Ahmedabad',
    source: 'OLX',
    preferredCar: 'Maruti Swift VXI',
    budget: 650000,
    priority: 'Warm',
    status: 'Qualified',
  },
  {
    customerName: 'Sneha Reddy',
    mobile: '9988776655',
    city: 'Hyderabad',
    source: 'Instagram',
    preferredCar: 'Kia Seltos HTX',
    budget: 1200000,
    priority: 'Hot',
    status: 'Visit/Test Drive Scheduled',
  },
  {
    customerName: 'Vikram Singh',
    mobile: '9811122233',
    city: 'Delhi',
    source: 'Phone Call',
    preferredCar: 'Mahindra XUV700 AX5',
    budget: 1850000,
    priority: 'Hot',
    status: 'Test Drive Completed',
  },
  {
    customerName: 'Anjali Kulkarni',
    mobile: '9765432109',
    city: 'Nagpur',
    source: 'Walk-in',
    preferredCar: 'Tata Nexon XZ+',
    budget: 980000,
    priority: 'Warm',
    status: 'Negotiation',
  },
  {
    customerName: 'Rohan Mehta',
    mobile: '9654321098',
    city: 'Surat',
    source: 'Cars24',
    preferredCar: 'Toyota Innova Crysta',
    budget: 2100000,
    priority: 'Warm',
    status: 'Booking',
  },
  {
    customerName: 'Kavita Iyer',
    mobile: '9543210987',
    city: 'Bengaluru',
    source: 'Referral',
    preferredCar: 'Hyundai i20 Sportz',
    budget: 720000,
    priority: 'Hot',
    status: 'Won',
    booking: true,
  },
  {
    customerName: 'Deepak Gupta',
    mobile: '9432109876',
    city: 'Lucknow',
    source: 'Facebook',
    preferredCar: 'Renault Kiger RXZ',
    budget: 780000,
    priority: 'Cold',
    status: 'Lost',
    lostReason: 'Purchased elsewhere',
    lostNotes: 'Bought from competitor showroom.',
  },
  {
    customerName: 'Meera Nair',
    mobile: '9321098765',
    city: 'Kochi',
    source: 'WhatsApp',
    preferredCar: 'Maruti Ertiga VXI',
    budget: 1100000,
    priority: 'Cold',
    status: 'On Hold',
    onHoldReason: 'Customer travelling for 3 weeks',
  },
  {
    customerName: 'Suresh Yadav',
    mobile: '9210987654',
    city: 'Jaipur',
    source: 'CarWale',
    preferredCar: 'Ford EcoSport Titanium',
    budget: 850000,
    priority: 'Warm',
    status: 'Contacted',
  },
  {
    customerName: 'Pooja Agarwal',
    mobile: '9109876543',
    city: 'Kolkata',
    source: 'Website',
    preferredCar: 'Volkswagen Virtus GT',
    budget: 1400000,
    priority: 'Hot',
    status: 'New',
  },
  {
    customerName: 'Arjun Malhotra',
    mobile: '9098765432',
    city: 'Chandigarh',
    source: 'OLX',
    preferredCar: 'Skoda Slavia Style',
    budget: 1350000,
    priority: 'Warm',
    status: 'Qualified',
  },
  {
    customerName: 'Divya Joshi',
    mobile: '9087654321',
    city: 'Indore',
    source: 'Phone Call',
    preferredCar: 'Honda Amaze VX',
    budget: 760000,
    priority: 'Cold',
    status: 'Lost',
    lostReason: 'Price or budget issue',
  },
  {
    customerName: 'Karan Bhatt',
    mobile: '9076543210',
    city: 'Vadodara',
    source: 'Walk-in',
    preferredCar: 'Toyota Glanza V',
    budget: 690000,
    priority: 'Warm',
    status: 'Negotiation',
  },
  {
    customerName: 'Neha Kapoor',
    mobile: '9065432109',
    city: 'Gurgaon',
    source: 'Instagram',
    preferredCar: 'Jeep Compass Limited',
    budget: 2200000,
    priority: 'Hot',
    status: 'Visit/Test Drive Scheduled',
  },
  {
    customerName: 'Sanjay Rao',
    mobile: '9054321098',
    city: 'Chennai',
    source: 'Other',
    preferredCar: 'MG Hector Plus',
    budget: 1650000,
    priority: 'Warm',
    status: 'Contacted',
  },
  {
    customerName: 'Ishita Verma',
    mobile: '9043210987',
    city: 'Bhopal',
    source: 'Cars24',
    preferredCar: 'Nissan Magnite XV',
    budget: 890000,
    priority: 'Warm',
    status: 'New',
  },
];

async function main() {
  await connectDB();

  const admin = await User.findOne({ role: 'admin', status: 'active' });
  if (!admin) {
    console.error('[seed] No admin user — run npm run seed:admin first.');
    process.exit(1);
  }

  const team = await User.find({
    status: 'active',
    role: { $in: ['manager', 'salesperson'] },
  });
  const assignees = team.length ? team : [admin];

  const existing = await Lead.countDocuments();
  if (existing >= 10) {
    console.log(`[seed] ${existing} leads already in DB — skipping (delete leads first to re-seed).`);
    await disconnectDB();
    return;
  }

  const now = new Date();
  let created = 0;
  const statusCounts = {};

  for (let i = 0; i < SEED_ROWS.length; i++) {
    const row = SEED_ROWS[i];
    if (!LEAD_SOURCES.includes(row.source)) row.source = 'Other';
    if (!LEAD_STATUSES.includes(row.status)) row.status = 'New';

    const assignee = assignees[i % assignees.length];
    const leadNumber = await nextLeadNumber();
    const daysAgo = 18 - i;
    const createdAt = new Date(now);
    createdAt.setDate(createdAt.getDate() - daysAgo);

    const nextFollow =
      row.status !== 'Won' && row.status !== 'Lost'
        ? new Date(now.getTime() + (i % 5 === 0 ? -86400000 : (i % 3) * 86400000))
        : undefined;

    const followUps = [];
    if (nextFollow && row.status !== 'On Hold') {
      followUps.push({
        scheduledAt: nextFollow,
        type: i % 2 ? 'Call' : 'WhatsApp',
        assignedTo: assignee._id,
        notes: 'Seed reminder — call customer',
        status: 'Pending',
        createdBy: admin._id,
        createdAt,
        updatedAt: now,
      });
    }

    const activities = [
      {
        actor: admin._id,
        type: 'lead_created',
        title: 'Lead created',
        detail: 'Seeded demo lead',
        createdAt,
      },
      {
        actor: assignee._id,
        type: 'contact',
        title: 'Call logged',
        detail: `Discussed ${row.preferredCar}. Budget around ₹${(row.budget / 100000).toFixed(1)}L.`,
        createdAt: new Date(createdAt.getTime() + 3600000),
      },
    ];

    if (row.status !== 'New') {
      activities.push({
        actor: assignee._id,
        type: 'status_change',
        title: 'Status updated',
        detail: `New → ${row.status}`,
        createdAt: new Date(createdAt.getTime() + 7200000),
      });
    }

    const doc = {
      leadNumber,
      customerName: row.customerName,
      mobile: row.mobile,
      mobileNormalized: row.mobile,
      whatsapp: row.mobile,
      city: row.city,
      source: row.source,
      preferredCar: row.preferredCar,
      budget: row.budget,
      fuelType: 'Petrol',
      transmission: 'Manual',
      purchaseTimeline: 'Within 30 days',
      priority: row.priority,
      assignedTo: assignee._id,
      status: row.status,
      lostReason: row.lostReason,
      lostNotes: row.lostNotes ?? '',
      onHoldReason: row.onHoldReason ?? '',
      remarks: `Interested in ${row.preferredCar}.`,
      createdBy: admin._id,
      lastContactAt: new Date(createdAt.getTime() + 3600000),
      nextFollowUpAt: nextFollow,
      followUps,
      activities,
      createdAt,
      updatedAt: now,
    };

    if (row.status === 'Won') {
      doc.booking = new mongoose.Types.ObjectId();
    }

    await Lead.create(doc);
    created += 1;
    statusCounts[row.status] = (statusCounts[row.status] || 0) + 1;
  }

  console.log(`[seed] Created ${created} leads.`);
  console.log('[seed] By status:', statusCounts);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('[seed] Failed', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});