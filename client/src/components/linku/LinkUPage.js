import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import {
  Heart, Plus, X, ImageIcon, Trash2, Send,
  ChevronUp, ChevronDown, Sparkles, MessageCircle,
} from 'lucide-react';
import { getExplorePosts, getFeedPosts, createPost, likePost, deletePost } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui';
import './linku.css';

export default function LinkUPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('explore');
  const [showCreate, setShowCreate] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();
  const touchStartY = useRef(null);
  const isAnimating = useRef(false);

  const loadPosts = useCallback(async (tab, pageNum, append) => {
    try {
      if (!append) setLoading(true);
      const res = tab === 'feed' ? await getFeedPosts(pageNum) : await getExplorePosts(pageNum);
      // Seed _liked from the server's likes array
      const seeded = (res.data.posts || []).map(p => ({
        ...p,
        _liked: Array.isArray(p.likes) && p.likes.some(id =>
          id?.toString() === (window.__myId || '')
        ),
      }));
      setPosts(prev => append ? [...prev, ...seeded] : seeded);
      setHasMore(incoming.length >= 20);
    } catch {
      if (!append) setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentIndex(0);
    setPage(1);
    loadPosts(activeTab, 1, false);
  }, [activeTab, loadPosts]);

  const goTo = useCallback((dir) => {
    if (isAnimating.current) return;
    const next = currentIndex + dir;
    if (next < 0 || next >= posts.length) return;
    isAnimating.current = true;
    setCurrentIndex(next);
    setTimeout(() => { isAnimating.current = false; }, 420);
    if (next >= posts.length - 2 && hasMore) {
      const np = page + 1;
      setPage(np);
      loadPosts(activeTab, np, true);
    }
  }, [currentIndex, posts.length, hasMore, page, activeTab, loadPosts]);

  useEffect(() => {
    const h = (e) => {
      if (e.key === 'ArrowDown') goTo(1);
      if (e.key === 'ArrowUp') goTo(-1);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [goTo]);

  const handleLike = async (postId) => {
    setPosts(prev => prev.map(p => p._id === postId
      ? { ...p, _liked: !p._liked, likes_count: (p.likes_count || 0) + (p._liked ? -1 : 1) }
      : p
    ));
    try {
      const res = await likePost(postId);
      setPosts(prev => prev.map(p => p._id === postId
        ? { ...p, _liked: res.data.liked, likes_count: res.data.likes_count }
        : p
      ));
    } catch { loadPosts(activeTab, 1, false); }
  };

  const handleDelete = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(postId);
      const idx = posts.findIndex(p => p._id === postId);
      setPosts(prev => prev.filter(p => p._id !== postId));
      setCurrentIndex(prev => Math.max(0, prev > idx ? prev - 1 : prev));
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
  };

  const handlePostCreated = (post) => {
    setPosts(prev => [{ ...post, _liked: false }, ...prev]);
    setCurrentIndex(0);
    setShowCreate(false);
    toast.success('Posted! ✨');
  };

  return (
    <div
      className="lk-page"
      onTouchStart={e => { touchStartY.current = e.touches[0].clientY; }}
      onTouchEnd={e => {
        if (touchStartY.current === null) return;
        const delta = touchStartY.current - e.changedTouches[0].clientY;
        if (Math.abs(delta) > 60) goTo(delta > 0 ? 1 : -1);
        touchStartY.current = null;
      }}
    >
      {/* Top bar */}
      <div className="lk-topbar">
        <div className="lk-logo"><Sparkles size={16} /> LinkU</div>
        <div className="lk-tabs">
          <button className={`lk-tab${activeTab === 'explore' ? ' on' : ''}`} onClick={() => setActiveTab('explore')}>Explore</button>
          <button className={`lk-tab${activeTab === 'feed' ? ' on' : ''}`} onClick={() => setActiveTab('feed')}>Following</button>
        </div>
        <button className="lk-post-btn" onClick={() => setShowCreate(true)}><Plus size={20} /></button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="lk-loading"><div className="lk-spinner" /><p>Loading…</p></div>
      ) : posts.length === 0 ? (
        <div className="lk-empty">
          <div className="lk-empty-icon">✦</div>
          <h3>{activeTab === 'feed' ? 'No posts from people you follow' : 'No posts yet'}</h3>
          <p>{activeTab === 'feed' ? 'Follow people on Discover to see their posts here.' : 'Be the first to share something!'}</p>
          <button className="lk-cta" onClick={() => setShowCreate(true)}><Plus size={15} /> Create Post</button>
        </div>
      ) : (
        <div className="lk-stack">
          {posts.map((post, i) => {
            const offset = i - currentIndex;
            if (Math.abs(offset) > 2) return null;
            return (
              <PostCard
                key={post._id}
                post={post}
                offset={offset}
                isActive={offset === 0}
                myId={user?._id}
                onLike={() => handleLike(post._id)}
                onDelete={() => handleDelete(post._id)}
                onUser={() => navigate(`/u/${post.user_id?.username}`)}
                onMessage={() => navigate(`/messages/${post.user_id?._id}`)}
              />
            );
          })}

          {/* Nav */}
          <div className="lk-nav">
            <button className="lk-nav-btn" onClick={() => goTo(-1)} disabled={currentIndex === 0}><ChevronUp size={16} /></button>
            <span className="lk-nav-dots">
              {posts.slice(Math.max(0, currentIndex - 2), currentIndex + 3).map((_, i) => {
                const realIdx = Math.max(0, currentIndex - 2) + i;
                return <span key={realIdx} className={`lk-dot${realIdx === currentIndex ? ' on' : ''}`} />;
              })}
            </span>
            <button className="lk-nav-btn" onClick={() => goTo(1)} disabled={currentIndex >= posts.length - 1}><ChevronDown size={16} /></button>
          </div>
        </div>
      )}

      {showCreate && <CreateSheet onClose={() => setShowCreate(false)} onDone={handlePostCreated} />}
    </div>
  );
}

function PostCard({ post, offset, isActive, myId, onLike, onDelete, onUser, onMessage }) {
  const videoRef = useRef(null);
  const [showHeart, setShowHeart] = useState(false);
  const tapTimer = useRef(null);
  const media = post.media?.[0];
  const isOwn = post.user_id?._id?.toString() === myId?.toString() || post.user_id?.toString() === myId?.toString();

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) { v.play().catch(() => {}); } else { v.pause(); v.currentTime = 0; }
  }, [isActive]);

  const handleTap = () => {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      if (!post._liked) { onLike(); }
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 700);
    } else {
      tapTimer.current = setTimeout(() => { tapTimer.current = null; }, 260);
    }
  };

  return (
    <div
      className="lk-card"
      style={{
        transform: `translateY(${offset * 100}%)`,
        opacity: Math.abs(offset) > 1 ? 0 : 1,
        pointerEvents: offset === 0 ? 'auto' : 'none',
      }}
      onClick={handleTap}
    >
      {/* Media */}
      {media?.type === 'video' ? (
        <video ref={videoRef} src={media.url} className="lk-media" loop playsInline muted />
      ) : media?.type === 'image' ? (
        <img src={media.url} alt="" className="lk-media" draggable={false} />
      ) : (
        <div className="lk-textbg">
          <p>{post.caption}</p>
        </div>
      )}

      <div className="lk-grad-top" />
      <div className="lk-grad-bot" />

      {showHeart && <div className="lk-heart-pop">❤️</div>}

      {/* Info bottom-left */}
      <div className="lk-info" onClick={e => e.stopPropagation()}>
        <div className="lk-user" onClick={onUser}>
          <Avatar src={post.user_id?.avatar_url} name={post.user_id?.name} size={36} />
          <div>
            <b className="lk-uname">{post.user_id?.name}</b>
            <span className="lk-handle">@{post.user_id?.username}</span>
          </div>
        </div>
        {post.caption && media && <p className="lk-caption">{post.caption}</p>}
        <span className="lk-time">{post.created_at ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true }) : ''}</span>
      </div>

      {/* Actions right */}
      <div className="lk-actions" onClick={e => e.stopPropagation()}>
        <button className={`lk-act${post._liked ? ' liked' : ''}`} onClick={onLike}>
          <Heart size={26} fill={post._liked ? 'currentColor' : 'none'} strokeWidth={1.8} />
          <span>{post.likes_count || 0}</span>
        </button>
        {!isOwn && (
          <button className="lk-act" onClick={onMessage}>
            <MessageCircle size={24} strokeWidth={1.8} />
            <span>Chat</span>
          </button>
        )}
        {isOwn && (
          <button className="lk-act lk-act--del" onClick={onDelete}>
            <Trash2 size={22} strokeWidth={1.8} />
          </button>
        )}
      </div>
    </div>
  );
}

function CreateSheet({ onClose, onDone }) {
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const pick = (e) => {
    const picked = Array.from(e.target.files || []).slice(0, 4);
    setFiles(picked);
    setPreviews(picked.map(f => ({ url: URL.createObjectURL(f), type: f.type.startsWith('video') ? 'video' : 'image' })));
  };

  const submit = async () => {
    if (!caption.trim() && files.length === 0) { toast.error('Add something first'); return; }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('caption', caption.trim());
      files.forEach(f => fd.append('media', f));
      const res = await createPost(fd);
      onDone(res.data.post);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Post failed');
      setLoading(false);
    }
  };

  return (
    <div className="cs-overlay" onClick={onClose}>
      <div className="cs-sheet animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="cs-handle" />
        <div className="cs-head">
          <span className="cs-title">New Post</span>
          <button className="cs-close" onClick={onClose}><X size={20} /></button>
        </div>

        {previews.length > 0 && (
          <div className="cs-previews">
            {previews.map((p, i) => (
              <div key={i} className="cs-prev">
                {p.type === 'video'
                  ? <video src={p.url} className="cs-prev-media" />
                  : <img src={p.url} alt="" className="cs-prev-media" />}
                <button className="cs-prev-rm" onClick={() => {
                  setFiles(f => f.filter((_, j) => j !== i));
                  setPreviews(v => v.filter((_, j) => j !== i));
                }}><X size={12} /></button>
              </div>
            ))}
          </div>
        )}

        <textarea
          className="cs-text"
          placeholder="What's on your mind? ✨"
          value={caption}
          onChange={e => setCaption(e.target.value)}
          maxLength={500}
          rows={4}
          autoFocus
        />
        <span className="cs-count">{caption.length}/500</span>

        <div className="cs-bar">
          <button className="cs-media" onClick={() => fileRef.current?.click()}>
            <ImageIcon size={18} />
            {previews.length > 0 ? `${previews.length} selected` : 'Photo / Video'}
          </button>
          <input ref={fileRef} type="file" accept="image/*,video/*" multiple style={{ display: 'none' }} onChange={pick} />
          <button className="cs-post" onClick={submit} disabled={loading}>
            {loading
              ? <span className="cs-spin" />
              : <><Send size={15} /> Post</>}
          </button>
        </div>
      </div>
    </div>
  );
}
