const router = require('express').Router();
const Connection = require('../models/Connection');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

// POST /api/connections/follow/:userId
router.post('/follow/:userId', auth, async (req, res) => {
  try {
    const targetId = req.params.userId;
    if (targetId === req.user._id.toString())
      return res.status(400).json({ error: "Can't follow yourself" });

    const target = await User.findById(targetId);
    if (!target) return res.status(404).json({ error: 'User not found' });

    const existing = await Connection.findOne({
      follower_id: req.user._id,
      followee_id: targetId,
    });
    if (existing) return res.status(409).json({ error: 'Already following or pending' });

    // Check if blocked
    const blocked = await Connection.findOne({
      $or: [
        { follower_id: req.user._id, followee_id: targetId, status: 'blocked' },
        { follower_id: targetId, followee_id: req.user._id, status: 'blocked' },
      ],
    });
    if (blocked) return res.status(403).json({ error: 'Cannot follow this user' });

    const status = target.is_private ? 'pending' : 'accepted';
    const conn = await Connection.create({
      follower_id: req.user._id,
      followee_id: targetId,
      status,
    });

    if (status === 'accepted') {
      await User.findByIdAndUpdate(req.user._id, { $inc: { following_count: 1 } });
      await User.findByIdAndUpdate(targetId, { $inc: { followers_count: 1 } });
    }

    res.status(201).json({ connection: conn });
  } catch (err) {
    res.status(500).json({ error: 'Follow failed' });
  }
});

// DELETE /api/connections/unfollow/:userId
router.delete('/unfollow/:userId', auth, async (req, res) => {
  try {
    const conn = await Connection.findOneAndDelete({
      follower_id: req.user._id,
      followee_id: req.params.userId,
      status: { $in: ['pending', 'accepted'] },
    });

    if (conn?.status === 'accepted') {
      await User.findByIdAndUpdate(req.user._id, { $inc: { following_count: -1 } });
      await User.findByIdAndUpdate(req.params.userId, { $inc: { followers_count: -1 } });
    }

    res.json({ message: 'Unfollowed' });
  } catch (err) {
    res.status(500).json({ error: 'Unfollow failed' });
  }
});

// PATCH /api/connections/accept/:userId — accept a follow request
router.patch('/accept/:userId', auth, async (req, res) => {
  try {
    const conn = await Connection.findOneAndUpdate(
      { follower_id: req.params.userId, followee_id: req.user._id, status: 'pending' },
      { status: 'accepted' },
      { new: true }
    );
    if (!conn) return res.status(404).json({ error: 'Request not found' });

    await User.findByIdAndUpdate(req.params.userId, { $inc: { following_count: 1 } });
    await User.findByIdAndUpdate(req.user._id, { $inc: { followers_count: 1 } });

    res.json({ connection: conn });
  } catch (err) {
    res.status(500).json({ error: 'Accept failed' });
  }
});

// DELETE /api/connections/reject/:userId
router.delete('/reject/:userId', auth, async (req, res) => {
  try {
    await Connection.findOneAndDelete({
      follower_id: req.params.userId,
      followee_id: req.user._id,
      status: 'pending',
    });
    res.json({ message: 'Request rejected' });
  } catch (err) {
    res.status(500).json({ error: 'Reject failed' });
  }
});

// POST /api/connections/block/:userId
router.post('/block/:userId', auth, async (req, res) => {
  try {
    // Remove any existing connection in both directions
    await Connection.deleteMany({
      $or: [
        { follower_id: req.user._id, followee_id: req.params.userId },
        { follower_id: req.params.userId, followee_id: req.user._id },
      ],
    });

    await Connection.create({
      follower_id: req.user._id,
      followee_id: req.params.userId,
      status: 'blocked',
    });
    res.json({ message: 'User blocked' });
  } catch (err) {
    res.status(500).json({ error: 'Block failed' });
  }
});

// DELETE /api/connections/unblock/:userId
router.delete('/unblock/:userId', auth, async (req, res) => {
  try {
    await Connection.findOneAndDelete({
      follower_id: req.user._id,
      followee_id: req.params.userId,
      status: 'blocked',
    });
    res.json({ message: 'User unblocked' });
  } catch (err) {
    res.status(500).json({ error: 'Unblock failed' });
  }
});

// GET /api/connections/followers — my followers
router.get('/followers', auth, async (req, res) => {
  try {
    const conns = await Connection.find({
      followee_id: req.user._id,
      status: 'accepted',
    }).populate('follower_id', 'name username avatar_url bio');
    res.json({ followers: conns.map(c => c.follower_id) });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

// GET /api/connections/following — who I follow
router.get('/following', auth, async (req, res) => {
  try {
    const conns = await Connection.find({
      follower_id: req.user._id,
      status: 'accepted',
    }).populate('followee_id', 'name username avatar_url bio');
    res.json({ following: conns.map(c => c.followee_id) });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

// GET /api/connections/pending — pending requests I received
router.get('/pending', auth, async (req, res) => {
  try {
    const conns = await Connection.find({
      followee_id: req.user._id,
      status: 'pending',
    }).populate('follower_id', 'name username avatar_url bio');
    res.json({ requests: conns.map(c => ({ ...c.toObject(), user: c.follower_id })) });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

module.exports = router;
