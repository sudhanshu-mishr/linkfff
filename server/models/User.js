const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const customLinkSchema = new mongoose.Schema({
  label: { type: String, required: true, maxlength: 50 },
  url: { type: String, required: true, maxlength: 500 },
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  username: {
    type: String, required: true, unique: true,
    trim: true, lowercase: true,
    match: [/^[a-z0-9_\.]{3,30}$/, 'Username must be 3-30 chars: letters, numbers, _ or .'],
  },
  email: {
    type: String, required: true, unique: true,
    trim: true, lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
  },
  password_hash: { type: String, required: true },
  avatar_url: { type: String, default: '' },
  bio: { type: String, maxlength: 300, default: '' },
  links: {
    instagram: { type: String, default: '' },
    snapchat: { type: String, default: '' },
    x: { type: String, default: '' },
    youtube: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    tiktok: { type: String, default: '' },
    github: { type: String, default: '' },
    website: { type: String, default: '' },
    custom_links: [customLinkSchema],
  },
  is_private: { type: Boolean, default: false },
  college: { type: String, default: '', maxlength: 100 },
  city: { type: String, default: '', maxlength: 100 },
  interests: [{ type: String, maxlength: 50 }],
  followers_count: { type: Number, default: 0 },
  following_count: { type: Number, default: 0 },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password_hash')) return next();
  this.password_hash = await bcrypt.hash(this.password_hash, 12);
  next();
});

userSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password_hash);
};

userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password_hash;
  delete obj.email;
  return obj;
};

userSchema.methods.toPrivateJSON = function () {
  const obj = this.toObject();
  delete obj.password_hash;
  return obj;
};

userSchema.index({ username: 'text', name: 'text', college: 'text', city: 'text' });

module.exports = mongoose.model('User', userSchema);
