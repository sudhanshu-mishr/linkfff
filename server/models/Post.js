const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  caption: { type: String, maxlength: 500, default: '' },
  media: [{
    url: { type: String, required: true },
    type: { type: String, enum: ['image', 'video'], required: true },
    thumbnail_url: { type: String, default: '' },
  }],
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  likes_count: { type: Number, default: 0 },
  comments_count: { type: Number, default: 0 },
  is_deleted: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

postSchema.index({ user_id: 1, created_at: -1 });
postSchema.index({ created_at: -1 });

module.exports = mongoose.model('Post', postSchema);
