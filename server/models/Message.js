const mongoose = require('mongoose');

const emojiReactionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  emoji: { type: String, required: true },
}, { _id: false });

const messageSchema = new mongoose.Schema({
  sender_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, maxlength: 2000, default: '' },
  sticker_id: { type: String, default: null },
  emoji_reactions: [emojiReactionSchema],
  read_at: { type: Date, default: null },
  deleted_by_sender: { type: Boolean, default: false },
  deleted_by_receiver: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

messageSchema.index({ sender_id: 1, receiver_id: 1, created_at: -1 });
messageSchema.index({ receiver_id: 1, read_at: 1 });

module.exports = mongoose.model('Message', messageSchema);
