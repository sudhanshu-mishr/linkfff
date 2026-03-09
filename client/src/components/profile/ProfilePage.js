import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Instagram, Twitter, Youtube, Linkedin, Link2, Lock, Globe,
  Edit3, MessageCircle, UserPlus, UserCheck, UserX, MoreVertical,
  Camera, ExternalLink, Share2, ChevronLeft, Heart, Trash2,
} from 'lucide-react';
import {
  getProfile, followUser, unfollowUser, blockUser, reportUser,
  updateProfile, updateLinks, getUserPosts, likePost, deletePost,
} from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Button, Toggle, Input, Modal, Badge, Chip, Empty } from '../ui';
import './profile.css';

const LINK_ICONS = {
  instagram: { icon: <Instagram size={18} />, label: 'Instagram', color: '#E1306C' },
  x: { icon: <Twitter size={18} />, label: 'X (Twitter)', color: '#000' },
  youtube: { icon: <Youtube size={18} />, label: 'YouTube', color: '#FF0000' },
  linkedin: { icon: <Linkedin size={18} />, label: 'LinkedIn', color: '#0A66C2' },
  snapchat: { icon: '👻', label: 'Snapchat', color: '#FFFC00', textColor: '#000' },
  tiktok: { icon: '🎵', label: 'TikTok', color: '#000' },
  github: { icon: <Link2 size={18} />, label: 'GitHub', color: '#24292E' },
  website: { icon: <Globe size={18} />, label: 'Website', color: '#6C63FF' },
};

export default function ProfilePage() {
  const { username } = useParams();
  const { user: me, setUser } = useAuth();
  const navigate = useNavigate();

  // isSelf: route is /profile/me OR username matches logged-in user
  const isSelf = !username || username === 'me' || username === me?.username;
  const targetUsername = isSelf ? me?.username : username;

  const [profile, setProfile] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showLinksModal, setShowLinksModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  useEffect(() => {
    if (!targetUsername) return;
    setLoading(true);
    setProfile(null);
    getProfile(targetUsername)
      .then(res => {
        setProfile(res.data.user);
        setConnectionStatus(res.data.connectionStatus);
        // load posts
        const uid = res.data.user._id;
        getUserPosts(uid).then(r => setPosts(r.data.posts)).catch(() => {});
      })
      .catch(err => {
        toast.error(err.response?.data?.error || 'Profile not found');
      })
      .finally(() => setLoading(false));
  }, [targetUsername]);

  const handleFollow = async () => {
    try {
      if (connectionStatus === 'accepted' || connectionStatus === 'pending') {
        await unfollowUser(profile._id);
        setConnectionStatus(null);
        setProfile(p => ({ ...p, followers_count: Math.max(0, (p.followers_count || 0) - 1) }));
        toast.success('Unfollowed');
      } else {
        const res = await followUser(profile._id);
        setConnectionStatus(res.data.connection.status);
        if (res.data.connection.status === 'accepted') {
          setProfile(p => ({ ...p, followers_count: (p.followers_count || 0) + 1 }));
        }
        toast.success(profile.is_private ? 'Follow request sent!' : 'Now following! 🎉');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const handleLikePost = async (postId) => {
    try {
      const res = await likePost(postId);
      setPosts(prev => prev.map(p =>
        p._id === postId
          ? { ...p, likes_count: res.data.likes_count, liked: res.data.liked }
          : p
      ));
    } catch (_) {}
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(postId);
      setPosts(prev => prev.filter(p => p._id !== postId));
      toast.success('Post deleted');
    } catch (_) { toast.error('Failed'); }
  };

  if (loading) return <ProfileSkeleton />;
  if (!profile) return (
    <div className="profile-page">
      <div className="page-header">
        <button className="page-header__back" onClick={() => navigate(-1)}>
          <ChevronLeft size={20} />
        </button>
      </div>
      <Empty icon="🔍" title="Profile not found" description="This user doesn't exist or was removed." />
    </div>
  );

  return (
    <div className="profile-page">
      {/* Back header for other users */}
      {!isSelf && (
        <div className="page-header">
          <button className="page-header__back" onClick={() => navigate(-1)}>
            <ChevronLeft size={20} />
          </button>
          <span className="page-header__title">@{profile.username}</span>
          <button className="more-btn" onClick={() => setShowMoreMenu(v => !v)}>
            <MoreVertical size={20} />
          </button>
        </div>
      )}
      {isSelf && (
        <div className="page-header">
          <span className="page-header__title">My Profile</span>
        </div>
      )}

      {/* Profile header */}
      <div className="profile-header">
        <div className="profile-header__bg" />
        <div className="profile-header__content">
          <div className="profile-avatar-wrap">
            <Avatar src={profile.avatar_url} name={profile.name} size={88} />
            {isSelf && (
              <button className="profile-avatar__edit" onClick={() => setShowEditModal(true)}>
                <Camera size={14} />
              </button>
            )}
          </div>

          <div className="profile-info">
            <div className="profile-name-row">
              <h1 className="profile-name">{profile.name}</h1>
              {profile.is_private
                ? <Badge variant="default"><Lock size={10} /> Private</Badge>
                : <Badge variant="success"><Globe size={10} /> Public</Badge>}
            </div>
            <span className="profile-username">@{profile.username}</span>
            {profile.bio && <p className="profile-bio">{profile.bio}</p>}
            <div className="profile-meta">
              {profile.college && <span>🎓 {profile.college}</span>}
              {profile.city && <span>📍 {profile.city}</span>}
            </div>
            {profile.interests?.length > 0 && (
              <div className="profile-interests">
                {profile.interests.map(i => <Chip key={i}>{i}</Chip>)}
              </div>
            )}
            <div className="profile-stats">
              <div className="profile-stat profile-stat--link" onClick={() => isSelf && navigate('/connections/followers')}>
                <span className="profile-stat__num">{profile.followers_count || 0}</span>
                <span className="profile-stat__label">Followers</span>
              </div>
              <div className="profile-stat profile-stat--link" onClick={() => isSelf && navigate('/connections/following')}>
                <span className="profile-stat__num">{profile.following_count || 0}</span>
                <span className="profile-stat__label">Following</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat__num">{posts.length}</span>
                <span className="profile-stat__label">Posts</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          {isSelf ? (
            <div className="profile-actions">
              <Button variant="outline" size="sm" icon={<Edit3 size={14} />} onClick={() => setShowEditModal(true)}>
                Edit Profile
              </Button>
              <Button variant="ghost" size="sm" icon={<Link2 size={14} />} onClick={() => setShowLinksModal(true)}>
                My Links
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate('/connections/followers')}>
                Connections
              </Button>
            </div>
          ) : (
            <div className="profile-actions">
              <Button
                variant={connectionStatus === 'accepted' || connectionStatus === 'pending' ? 'outline' : 'primary'}
                size="sm"
                icon={
                  connectionStatus === 'accepted' ? <UserCheck size={14} /> :
                  connectionStatus === 'pending' ? <UserX size={14} /> :
                  <UserPlus size={14} />
                }
                onClick={handleFollow}
              >
                {connectionStatus === 'accepted' ? 'Following' :
                 connectionStatus === 'pending' ? 'Requested' : 'Follow'}
              </Button>
              {(!profile.is_private || connectionStatus === 'accepted') && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<MessageCircle size={14} />}
                  onClick={() => navigate(`/messages/${profile._id}`)}
                >
                  Message
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Links section */}
      {profile.isPrivateHidden ? (
        <div className="private-notice">
          <Lock size={32} />
          <h3>This profile is private</h3>
          <p>Follow this account to see their links and posts</p>
          <Button variant="primary" size="md" icon={<UserPlus size={16} />} onClick={handleFollow}>
            {connectionStatus === 'pending' ? 'Request Sent' : 'Follow'}
          </Button>
        </div>
      ) : (
        <>
          <LinksSection links={profile.links} isSelf={isSelf} onEdit={() => setShowLinksModal(true)} username={profile.username} />
          <PostsGrid posts={posts} myId={me?._id} isSelf={isSelf} onLike={handleLikePost} onDelete={handleDeletePost} />
        </>
      )}

      {/* Modals */}
      {isSelf && (
        <>
          <EditProfileModal
            open={showEditModal}
            onClose={() => setShowEditModal(false)}
            user={profile}
            onSave={(updated) => {
              setProfile(updated);
              setUser(updated);
              setShowEditModal(false);
              toast.success('Profile updated!');
            }}
          />
          <EditLinksModal
            open={showLinksModal}
            onClose={() => setShowLinksModal(false)}
            links={profile.links}
            onSave={(updated) => {
              setProfile(p => ({ ...p, links: updated.links }));
              setUser(updated);
              setShowLinksModal(false);
              toast.success('Links updated!');
            }}
          />
        </>
      )}

      {/* More menu */}
      {showMoreMenu && !isSelf && (
        <>
          <div className="more-menu-backdrop" onClick={() => setShowMoreMenu(false)} />
          <div className="more-menu animate-scale-in">
            <button onClick={async () => {
              setShowMoreMenu(false);
              if (window.confirm('Block this user? They won\'t be able to see your profile.')) {
                await blockUser(profile._id);
                toast.success('User blocked');
                navigate(-1);
              }
            }}>🚫 Block user</button>
            <button onClick={async () => {
              setShowMoreMenu(false);
              const reason = prompt('Reason: spam, harassment, fake_account, inappropriate_content, other');
              if (reason) {
                await reportUser(profile._id, { reason });
                toast.success('Report submitted. Thank you.');
              }
            }}>⚠️ Report user</button>
            <button onClick={() => setShowMoreMenu(false)}>Cancel</button>
          </div>
        </>
      )}
    </div>
  );
}

function PostsGrid({ posts, myId, isSelf, onLike, onDelete }) {
  if (posts.length === 0) return (
    <div className="posts-empty">
      <p>{isSelf ? 'No posts yet. Share something on LinkU!' : 'No posts yet.'}</p>
    </div>
  );

  return (
    <div className="posts-section">
      <h2 className="posts-section__title">Posts</h2>
      <div className="posts-grid">
        {posts.map(post => {
          const media = post.media?.[0];
          const isLiked = post.liked || post.likes?.some(id => id?.toString() === myId?.toString());
          const isOwn = post.user_id?._id?.toString() === myId?.toString() ||
                        post.user_id?.toString() === myId?.toString();
          return (
            <div key={post._id} className="post-thumb">
              {media ? (
                media.type === 'video'
                  ? <video src={media.url} className="post-thumb__media" />
                  : <img src={media.url} alt="" className="post-thumb__media" />
              ) : (
                <div className="post-thumb__text">{post.caption}</div>
              )}
              <div className="post-thumb__overlay">
                <button
                  className={`post-thumb__like${isLiked ? ' liked' : ''}`}
                  onClick={() => onLike(post._id)}
                >
                  <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
                  <span>{post.likes_count || 0}</span>
                </button>
                {isOwn && (
                  <button className="post-thumb__delete" onClick={() => onDelete(post._id)}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LinksSection({ links, isSelf, onEdit, username }) {
  if (!links) return null;
  const hasAnyLink = Object.entries(links || {}).some(([k, v]) =>
    k === 'custom_links' ? v?.length > 0 : !!v
  );
  if (!hasAnyLink && !isSelf) return null;

  return (
    <div className="links-section">
      <div className="links-section__header">
        <h2 className="links-section__title">Links</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {isSelf && (
            <button className="links-edit-btn" onClick={onEdit}>
              <Edit3 size={14} /> Edit
            </button>
          )}
          <a href={`/link/${username}`} target="_blank" rel="noreferrer" className="links-bio-btn">
            <Share2 size={14} /> Link page
          </a>
        </div>
      </div>

      {!hasAnyLink ? (
        <div className="links-empty">
          <p>No links added yet</p>
          {isSelf && <Button variant="secondary" size="sm" onClick={onEdit}>Add your links</Button>}
        </div>
      ) : (
        <div className="links-grid">
          {Object.entries(LINK_ICONS).map(([key, meta]) => {
            const val = links[key];
            if (!val) return null;
            const url = val.startsWith('http') ? val : `https://${val}`;
            return (
              <a key={key} href={url} target="_blank" rel="noreferrer" className="link-btn"
                style={{ '--link-color': meta.color }}>
                <span className="link-btn__icon">{meta.icon}</span>
                <span className="link-btn__label">{meta.label}</span>
                <ExternalLink size={12} className="link-btn__ext" />
              </a>
            );
          })}
          {links.custom_links?.map((cl, i) => (
            <a key={i} href={cl.url.startsWith('http') ? cl.url : `https://${cl.url}`}
              target="_blank" rel="noreferrer" className="link-btn"
              style={{ '--link-color': 'var(--primary)' }}>
              <span className="link-btn__icon"><Link2 size={18} /></span>
              <span className="link-btn__label">{cl.label}</span>
              <ExternalLink size={12} className="link-btn__ext" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function EditProfileModal({ open, onClose, user, onSave }) {
  const [form, setForm] = useState({
    name: user.name || '',
    bio: user.bio || '',
    college: user.college || '',
    city: user.city || '',
    interests: user.interests?.join(', ') || '',
    is_private: user.is_private || false,
    avatar_url: user.avatar_url || '',
  });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setLoading(true);
    try {
      const res = await updateProfile({
        ...form,
        interests: form.interests.split(',').map(s => s.trim()).filter(Boolean),
      });
      onSave(res.data.user);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Profile"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={loading} onClick={save}>Save</Button>
        </>
      }>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Input label="Display Name" value={form.name} onChange={set('name')} placeholder="Your name" />
        <Input label="Avatar URL" value={form.avatar_url} onChange={set('avatar_url')} placeholder="https://..." hint="Paste a direct image link" />
        <div className="field">
          <label className="field__label">Bio</label>
          <textarea className="field__input" rows={3} value={form.bio} onChange={set('bio')} placeholder="Tell people about yourself…" maxLength={300} />
          <span className="field__hint">{form.bio.length}/300</span>
        </div>
        <Input label="College / University" value={form.college} onChange={set('college')} placeholder="e.g. MIT" />
        <Input label="City" value={form.city} onChange={set('city')} placeholder="e.g. New York" />
        <Input label="Interests (comma-separated)" value={form.interests} onChange={set('interests')} placeholder="Music, Travel, Tech" />
        <div className="field">
          <label className="field__label">Privacy</label>
          <Toggle
            checked={form.is_private}
            onChange={v => setForm(f => ({ ...f, is_private: v }))}
            label={form.is_private ? '🔒 Private — followers need approval' : '🌍 Public — anyone can follow'}
          />
        </div>
      </div>
    </Modal>
  );
}

function EditLinksModal({ open, onClose, links, onSave }) {
  const [form, setForm] = useState({ ...links, custom_links: links?.custom_links || [] });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setLoading(true);
    try {
      const res = await updateLinks(form);
      onSave(res.data.user);
    } catch (err) {
      toast.error('Failed to update links');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="My Links"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={loading} onClick={save}>Save</Button>
        </>
      }>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {Object.entries(LINK_ICONS).map(([key, meta]) => (
          <Input key={key} label={meta.label} value={form[key] || ''} onChange={set(key)}
            placeholder={`Your ${meta.label} URL or username`} />
        ))}
        <div className="field">
          <label className="field__label">Custom Links</label>
          {form.custom_links.map((cl, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input className="field__input" placeholder="Label" value={cl.label}
                onChange={e => {
                  const arr = [...form.custom_links];
                  arr[i] = { ...arr[i], label: e.target.value };
                  setForm(f => ({ ...f, custom_links: arr }));
                }} style={{ flex: 1 }} />
              <input className="field__input" placeholder="URL" value={cl.url}
                onChange={e => {
                  const arr = [...form.custom_links];
                  arr[i] = { ...arr[i], url: e.target.value };
                  setForm(f => ({ ...f, custom_links: arr }));
                }} style={{ flex: 2 }} />
              <button onClick={() => setForm(f => ({ ...f, custom_links: f.custom_links.filter((_, j) => j !== i) }))}
                style={{ background: 'none', border: 'none', color: 'var(--error)', cursor: 'pointer', fontSize: 20, padding: '0 4px' }}>×</button>
            </div>
          ))}
          <Button variant="ghost" size="sm"
            onClick={() => setForm(f => ({ ...f, custom_links: [...f.custom_links, { label: '', url: '' }] }))}>
            + Add custom link
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function ProfileSkeleton() {
  return (
    <div className="profile-page">
      <div className="page-header">
        <div className="skeleton" style={{ height: 22, width: 120 }} />
      </div>
      <div className="profile-header">
        <div className="profile-header__bg" />
        <div className="profile-header__content">
          <div className="skeleton" style={{ width: 88, height: 88, borderRadius: '50%' }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
            <div className="skeleton" style={{ height: 24, width: '55%' }} />
            <div className="skeleton" style={{ height: 14, width: '35%' }} />
            <div className="skeleton" style={{ height: 14, width: '80%' }} />
            <div style={{ display: 'flex', gap: 16, marginTop: 4 }}>
              <div className="skeleton" style={{ height: 40, width: 60 }} />
              <div className="skeleton" style={{ height: 40, width: 60 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
