const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const Post = require('../models/Post');
const Connection = require('../models/Connection');
const { auth } = require('../middleware/auth');

// ── Storage: save to /uploads folder ──────────────────────────────────────────
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Only images and videos are allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// Helper: build public URL for uploaded file
const fileUrl = (req, filename) =>
  `${req.protocol}://${req.get('host')}/uploads/${filename}`;

// POST /api/posts — create post with media
router.post('/', auth, upload.array('media', 5), async (req, res) => {
  try {
    const { caption } = req.body;
    const files = req.files || [];

    if (files.length === 0 && !caption?.trim())
      return res.status(400).json({ error: 'Post needs media or a caption' });

    const media = files.map(f => ({
      url: fileUrl(req, f.filename),
      type: f.mimetype.startsWith('video') ? 'video' : 'image',
    }));

    const post = await Post.create({
      user_id: req.user._id,
      caption: caption || '',
      media,
    });

    const populated = await post.populate('user_id', 'name username avatar_url');
    res.status(201).json({ post: populated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to create post' });
  }
});

// GET /api/posts/feed — posts from people I follow + my own
router.get('/feed', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const following = await Connection.find({
      follower_id: req.user._id,
      status: 'accepted',
    }).select('followee_id');

    const userIds = [req.user._id, ...following.map(f => f.followee_id)];

    const posts = await Post.find({ user_id: { $in: userIds }, is_deleted: false })
      .populate('user_id', 'name username avatar_url is_private')
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ posts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load feed' });
  }
});

// GET /api/posts/explore — all public posts
router.get('/explore', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    // Get blocked users to exclude
    const blocked = await Connection.find({
      $or: [
        { follower_id: req.user._id, status: 'blocked' },
        { followee_id: req.user._id, status: 'blocked' },
      ],
    });
    const blockedIds = blocked.map(b =>
      b.follower_id.toString() === req.user._id.toString() ? b.followee_id : b.follower_id
    );

    const posts = await Post.find({ is_deleted: false, user_id: { $nin: blockedIds } })
      .populate('user_id', 'name username avatar_url is_private')
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    // Filter out private profiles unless connected
    const following = await Connection.find({
      follower_id: req.user._id, status: 'accepted',
    }).select('followee_id');
    const followingIds = new Set(following.map(f => f.followee_id.toString()));

    const filtered = posts.filter(p => {
      if (!p.user_id?.is_private) return true;
      return followingIds.has(p.user_id._id.toString()) ||
             p.user_id._id.toString() === req.user._id.toString();
    });

    res.json({ posts: filtered });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load explore' });
  }
});

// GET /api/posts/user/:userId
router.get('/user/:userId', auth, async (req, res) => {
  try {
    const posts = await Post.find({ user_id: req.params.userId, is_deleted: false })
      .populate('user_id', 'name username avatar_url')
      .sort({ created_at: -1 })
      .limit(50);
    res.json({ posts });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

// POST /api/posts/:id/like
router.post('/:id/like', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const idx = post.likes.indexOf(req.user._id);
    if (idx >= 0) {
      post.likes.splice(idx, 1);
      post.likes_count = Math.max(0, post.likes_count - 1);
    } else {
      post.likes.push(req.user._id);
      post.likes_count += 1;
    }
    await post.save();
    res.json({ liked: idx < 0, likes_count: post.likes_count });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

// DELETE /api/posts/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    post.is_deleted = true;
    await post.save();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

module.exports = router;
