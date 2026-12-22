const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const ROLES = ['admin', 'manager', 'salesperson'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: { type: String, trim: true, default: '' },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, required: true, enum: ROLES },
    assignedRole: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', default: null },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true },
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

function assignedRolePublic(doc) {
  if (!doc.assignedRole) return null;
  if (typeof doc.assignedRole === 'object' && doc.assignedRole._id) {
    return {
      id: doc.assignedRole._id.toString(),
      name: doc.assignedRole.name,
      permissions: doc.assignedRole.permissions ?? [],
    };
  }
  return { id: doc.assignedRole.toString() };
}

function toPublicProfile(doc) {
  const assignedRole = assignedRolePublic(doc);
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    role: doc.role,
    roleId: assignedRole?.id ?? null,
    assignedRole,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

userSchema.statics.toPublicProfile = toPublicProfile;

const User = mongoose.model('User', userSchema);

module.exports = { User, ROLES };