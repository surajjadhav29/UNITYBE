const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 60,
    },
  /** CRM module keys, e.g. `leads`, `users`, `stock_vehicle` — full access per module */
    permissions: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true },
);

function toPublicRole(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    permissions: doc.permissions,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

roleSchema.statics.toPublicRole = toPublicRole;

const Role = mongoose.model('Role', roleSchema);

module.exports = { Role, toPublicRole };