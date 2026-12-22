const mongoose = require('mongoose');

const leadCounterSchema = new mongoose.Schema({
  _id: { type: String, default: 'lead' },
  seq: { type: Number, default: 0 },
});

const LeadCounter = mongoose.model('LeadCounter', leadCounterSchema);

async function nextLeadNumber() {
  const doc = await LeadCounter.findByIdAndUpdate(
    'lead',
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  return `LEAD-${String(doc.seq).padStart(4, '0')}`;
}

module.exports = { LeadCounter, nextLeadNumber };