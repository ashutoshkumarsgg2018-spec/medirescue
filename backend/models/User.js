const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const USER_ROLES = ['patient', 'driver', 'dispatcher', 'admin'];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, trim: true, maxlength: 20 },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: USER_ROLES, default: 'patient', required: true },
  isActive: { type: Boolean, default: true },
  // Increment this to invalidate all existing JWTs for this account.
  tokenVersion: { type: Number, default: 0, select: false }
}, { timestamps: true });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  try {
    this.password = await bcrypt.hash(this.password, 12);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone || null,
    role: this.role,
    isActive: this.isActive,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('User', userSchema);
module.exports.USER_ROLES = USER_ROLES;
