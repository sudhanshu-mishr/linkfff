const router = require('express').Router();
const Message = require('../models/Message');
const Connection = require('../models/Connection');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

// Helper: check if two users can chat (not blocked, and if private, connected)
async function canChat(userIdA, userIdB) {
  const blocked = await Connection.findOne({
    $or: [
      { follower_id: userIdA, followee_id: userIdB, status: 'blocked' },
      { follower_id: userIdB, followee_id: userIdA, status: 'blocked' },
    ],
  });
  return !blocked;
}

// GET /api/messages/conversations — list recent conversations
router.get('/conversations', auth, async (req, res) => {
  try {
    const userId = req.user._id;

    // Aggregate: get distinct conversation partners with last message
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [{ sender_id: userId }, { receiver_id: userId }],
          $and: [
            { $or: [{ sender_id: { $ne: userId } }, { deleted_by_sender: false }] },
            { $or: [{ receiver_id: { $ne: userId } }, { deleted_by_receiver: false }] },
          ],
        },
      },
      { $sort: { created_at: -1 } },
      {
        $group: {
          _id: {
            $cond: [
              { $lt: ['$sender_id', '$receiver_id'] },
              { a: '$sender_id', b: '$receiver_id' },
              { a: '$receiver_id', b: '$sender_id' },
            ],
          },
          last_message: { $first: '$$ROOT' },
          unread_count: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$receiver_id', userId] }, { $eq: ['$read_at', null] }] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $replaceRoot: { newRoot: { $mergeObjects: ['$last_message', { unread_count: '$unread_count' }] } } },
      { $sort: { created_at: -1 } },
      { $limit: 50 },
    ]);

    // Populate partner info
    const populated = await Promise.all(
      conversations.map(async (msg) => {
        const partnerId = msg.sender_id.equals ? 
          (msg.sender_id.equals(userId) ? msg.receiver_id : msg.sender_id) :
          (msg.sender_id.toString() === userId.toString() ? msg.receiver_id : msg.sender_id);
        const partner = await User.findById(partnerId).select('name username avatar_url');
        return { ...msg, partner };
      })
    );

    res.json({ conversations: populated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get conversations' });
  }
});

// GET /api/messages/:userId — get messages with a user
router.get('/:userId', auth, async (req, res) => {
  try {
    if (!(await canChat(req.user._id, req.params.userId)))
      return res.status(403).json({ error: 'Cannot message this user' });

    const { before, limit = 50 } = req.query;
    const query = {
      $or: [
        { sender_id: req.user._id, receiver_id: req.params.userId, deleted_by_sender: false },
        { sender_id: req.params.userId, receiver_id: req.user._id, deleted_by_receiver: false },
      ],
    };
    if (before) query.created_at = { $lt: new Date(before) };

    const messages = await Message.find(query)
      .sort({ created_at: -1 })
      .limit(Number(limit));

    // Mark received messages as read
    await Message.updateMany(
      { sender_id: req.params.userId, receiver_id: req.user._id, read_at: null },
      { read_at: new Date() }
    );

    res.json({ messages: messages.reverse() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get messages' });
  }
});

// POST /api/messages/:userId — send a message
router.post('/:userId', auth, async (req, res) => {
  try {
    if (!(await canChat(req.user._id, req.params.userId)))
      return res.status(403).json({ error: 'Cannot message this user' });

    const { text, sticker_id } = req.body;
    if (!text && !sticker_id)
      return res.status(400).json({ error: 'Message must have text or sticker' });

    const message = await Message.create({
      sender_id: req.user._id,
      receiver_id: req.params.userId,
      text: text || '',
      sticker_id: sticker_id || null,
    });

    // Broadcast via WebSocket if receiver is online
    const { sendToUser } = require('../utils/websocket');
    sendToUser(req.params.userId, { type: 'new_message', message });

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: 'Send failed' });
  }
});

// POST /api/messages/:messageId/react
router.post('/:messageId/react', auth, async (req, res) => {
  try {
    const { emoji } = req.body;
    if (!emoji) return res.status(400).json({ error: 'Emoji required' });

    const message = await Message.findById(req.params.messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    // Toggle reaction
    const existingIdx = message.emoji_reactions.findIndex(
      r => r.user_id.toString() === req.user._id.toString() && r.emoji === emoji
    );

    if (existingIdx >= 0) {
      message.emoji_reactions.splice(existingIdx, 1);
    } else {
      message.emoji_reactions.push({ user_id: req.user._id, emoji });
    }

    await message.save();
    res.json({ message });
  } catch (err) {
    res.status(500).json({ error: 'React failed' });
  }
});

module.exports = router;
