const router = require('express').Router();

const STICKERS = [
  { id: 'wave', emoji: '👋', label: 'Wave', category: 'greetings' },
  { id: 'heart', emoji: '❤️', label: 'Heart', category: 'love' },
  { id: 'fire', emoji: '🔥', label: 'Fire', category: 'reactions' },
  { id: 'laugh', emoji: '😂', label: 'LOL', category: 'reactions' },
  { id: 'hug', emoji: '🤗', label: 'Hug', category: 'feelings' },
  { id: 'cool', emoji: '😎', label: 'Cool', category: 'reactions' },
  { id: 'clap', emoji: '👏', label: 'Clap', category: 'reactions' },
  { id: 'thumbsup', emoji: '👍', label: 'Thumbs Up', category: 'reactions' },
  { id: 'star', emoji: '⭐', label: 'Star', category: 'reactions' },
  { id: 'party', emoji: '🎉', label: 'Party', category: 'celebrations' },
  { id: 'rainbow', emoji: '🌈', label: 'Rainbow', category: 'nature' },
  { id: 'rocket', emoji: '🚀', label: 'Rocket', category: 'misc' },
  { id: 'ghost', emoji: '👻', label: 'Ghost', category: 'fun' },
  { id: 'alien', emoji: '👽', label: 'Alien', category: 'fun' },
  { id: 'sunglasses', emoji: '🕶️', label: 'Sunglasses', category: 'fashion' },
  { id: 'coffee', emoji: '☕', label: 'Coffee', category: 'food' },
  { id: 'pizza', emoji: '🍕', label: 'Pizza', category: 'food' },
  { id: 'music', emoji: '🎵', label: 'Music', category: 'arts' },
  { id: 'camera', emoji: '📸', label: 'Camera', category: 'arts' },
  { id: 'crown', emoji: '👑', label: 'Crown', category: 'royalty' },
];

// GET /api/stickers
router.get('/', (req, res) => {
  res.json({ stickers: STICKERS });
});

module.exports = router;
module.exports.STICKERS = STICKERS;
