const mongoose = require('mongoose');

const connectionSchema = new mongoose.Schema({
  follower_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  followee_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'blocked'],
    default: 'pending',
  },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

connectionSchema.index({ follower_id: 1, followee_id: 1 }, { unique: true });
connectionSchema.index({ followee_id: 1, status: 1 });
connectionSchema.index({ follower_id: 1, status: 1 });

module.exports = mongoose.model('Connection', connectionSchema);
