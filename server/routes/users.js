const router = require('express').Router();
const User = require('../models/User');
const Connection = require('../models/Connection');
const Report = require('../models/Report');
const { auth, optionalAuth } = require('../middleware/auth');

// GET /api/users/search?q=&college=&city=&interests=
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const { q, college, city, interests, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (q) {
      filter.$or = [
        { username: { $regex: q, $options: 'i' } },
        { name: { $regex: q, $options: 'i' } },
      ];
    }
    if (college) filter.college = { $regex: college, $options: 'i' };
    if (city) filter.city = { $regex: city, $options: 'i' };
    if (interests) {
      const arr = interests.split(',').map(s => s.trim());
      filter.interests = { $in: arr.map(i => new RegExp(i, 'i')) };
    }

    // Exclude current user from results
    if (req.user) filter._id = { $ne: req.user._id };

    const users = await User.find(filter)
      .select('name username avatar_url bio interests college city is_private followers_count')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ followers_count: -1 });

    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// GET /api/users/suggested
router.get('/suggested', auth, async (req, res) => {
  try {
    // Get users not already followed
    const following = await Connection.find({
      follower_id: req.user._id,
      status: { $in: ['pending', 'accepted'] },
    }).select('followee_id');

    const excludeIds = [req.user._id, ...following.map(f => f.followee_id)];

    const users = await User.find({ _id: { $nin: excludeIds } })
      .select('name username avatar_url bio interests college city is_private followers_count')
      .limit(20)
      .sort({ created_at: -1 });

    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get suggestions' });
  }
});

// GET /api/users/:username — view a profile
router.get('/:username', optionalAuth, async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const isSelf = req.user && req.user._id.equals(user._id);

    // Check if blocked
    if (!isSelf && req.user) {
      const block = await Connection.findOne({
        $or: [
          { follower_id: req.user._id, followee_id: user._id, status: 'blocked' },
          { follower_id: user._id, followee_id: req.user._id, status: 'blocked' },
        ],
      });
      if (block) return res.status(403).json({ error: 'Blocked' });
    }

    let connectionStatus = null;
    let isConnected = false;

    if (req.user && !isSelf) {
      const conn = await Connection.findOne({
        follower_id: req.user._id,
        followee_id: user._id,
      });
      connectionStatus = conn?.status || null;
      isConnected = conn?.status === 'accepted';
    }

    if (isSelf) {
      return res.json({ user: user.toPrivateJSON(), connectionStatus: 'self', isConnected: true });
    }

    // Private profile: hide links if not connected
    const profile = user.toPublicJSON();
    if (user.is_private && !isConnected) {
      profile.links = null;
      profile.isPrivateHidden = true;
    }

    res.json({ user: profile, connectionStatus, isConnected });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// GET /api/users/:username/linkinbio — public link page
router.get('/:username/linkinbio', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('name username avatar_url bio links is_private');
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.is_private) return res.status(403).json({ error: 'This profile is private' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch link page' });
  }
});

// PATCH /api/users/me — update my profile
router.patch('/me', auth, async (req, res) => {
  try {
    const allowed = ['name', 'bio', 'avatar_url', 'is_private', 'college', 'city', 'interests'];
    const updates = {};
    allowed.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true, runValidators: true,
    });
    res.json({ user: user.toPrivateJSON() });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Update failed' });
  }
});

// PATCH /api/users/me/links
router.patch('/me/links', auth, async (req, res) => {
  try {
    const { instagram, snapchat, x, youtube, linkedin, tiktok, github, website, custom_links } = req.body;
    const linkUpdates = {};
    const fields = { instagram, snapchat, x, youtube, linkedin, tiktok, github, website };
    Object.entries(fields).forEach(([k, v]) => {
      if (v !== undefined) linkUpdates[`links.${k}`] = v;
    });
    if (custom_links !== undefined) linkUpdates['links.custom_links'] = custom_links;

    const user = await User.findByIdAndUpdate(req.user._id, linkUpdates, { new: true });
    res.json({ user: user.toPrivateJSON() });
  } catch (err) {
    res.status(400).json({ error: 'Failed to update links' });
  }
});

// POST /api/users/:id/report
router.post('/:id/report', auth, async (req, res) => {
  try {
    const { reason, description } = req.body;
    if (!reason) return res.status(400).json({ error: 'Reason required' });

    await Report.create({
      reporter_id: req.user._id,
      reported_user_id: req.params.id,
      reason,
      description,
    });
    res.json({ message: 'Report submitted' });
  } catch (err) {
    res.status(500).json({ error: 'Report failed' });
  }
});

module.exports = router;
