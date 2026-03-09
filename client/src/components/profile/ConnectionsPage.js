import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, UserPlus, UserCheck, UserX, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getFollowers, getFollowing, getPendingRequests,
  followUser, unfollowUser, acceptFollow, rejectFollow,
} from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Spinner, Empty } from '../ui';
import './connections.css';

export default function ConnectionsPage() {
  const { tab = 'followers' } = useParams();
  const [activeTab, setActiveTab] = useState(tab);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followingIds, setFollowingIds] = useState(new Set());
  const { user: me } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    Promise.all([getFollowers(), getFollowing(), getPendingRequests()])
      .then(([fRes, fwRes, pRes]) => {
        setFollowers(fRes.data.followers || []);
        setFollowing(fwRes.data.following || []);
        setPending(pRes.data.requests || []);
        setFollowingIds(new Set((fwRes.data.following || []).map(u => u._id)));
      })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const handleFollow = async (userId) => {
    try {
      if (followingIds.has(userId)) {
        await unfollowUser(userId);
        setFollowingIds(s => { const n = new Set(s); n.delete(userId); return n; });
        toast.success('Unfollowed');
      } else {
        await followUser(userId);
        setFollowingIds(s => new Set([...s, userId]));
        toast.success('Following!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const handleAccept = async (userId) => {
    try {
      await acceptFollow(userId);
      const req = pending.find(r => r.user?._id === userId || r.follower_id === userId);
      if (req) {
        setFollowers(f => [...f, req.user || req]);
        setPending(p => p.filter(r => (r.user?._id || r.follower_id) !== userId));
      }
      toast.success('Request accepted!');
    } catch { toast.error('Failed'); }
  };

  const handleReject = async (userId) => {
    try {
      await rejectFollow(userId);
      setPending(p => p.filter(r => (r.user?._id || r.follower_id) !== userId));
      toast.success('Request declined');
    } catch { toast.error('Failed'); }
  };

  const tabs = [
    { key: 'followers', label: 'Followers', count: followers.length },
    { key: 'following', label: 'Following', count: following.length },
    { key: 'pending', label: 'Requests', count: pending.length, accent: true },
  ];

  const renderList = () => {
    if (loading) return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <Spinner size={32} />
      </div>
    );

    if (activeTab === 'followers') {
      if (!followers.length) return <Empty icon="👥" title="No followers yet" description="Share your profile to get followers!" />;
      return followers.map(u => (
        <UserRow
          key={u._id}
          user={u}
          isMe={u._id === me?._id}
          isFollowing={followingIds.has(u._id)}
          onFollow={() => handleFollow(u._id)}
          onClick={() => navigate(`/u/${u.username}`)}
        />
      ));
    }

    if (activeTab === 'following') {
      if (!following.length) return <Empty icon="🔭" title="Not following anyone yet" description="Discover people to follow!" action={<button className="btn btn--primary btn--md" onClick={() => navigate('/discover')}>Discover People</button>} />;
      return following.map(u => (
        <UserRow
          key={u._id}
          user={u}
          isMe={u._id === me?._id}
          isFollowing={true}
          onFollow={() => handleFollow(u._id)}
          onClick={() => navigate(`/u/${u.username}`)}
        />
      ));
    }

    if (activeTab === 'pending') {
      if (!pending.length) return <Empty icon="✅" title="No pending requests" description="You're all caught up!" />;
      return pending.map(req => {
        const u = req.user || req;
        return (
          <PendingRow
            key={u._id}
            user={u}
            onAccept={() => handleAccept(u._id)}
            onReject={() => handleReject(u._id)}
            onClick={() => navigate(`/u/${u.username}`)}
          />
        );
      });
    }
  };

  return (
    <div className="conn-page">
      <div className="page-header">
        <button className="page-header__back" onClick={() => navigate('/profile/me')}>
          <ChevronLeft size={20} />
        </button>
        <span className="page-header__title">Connections</span>
      </div>

      {/* Tabs */}
      <div className="conn-tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            className={`conn-tab${activeTab === t.key ? ' on' : ''}${t.accent ? ' accent' : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
            {t.count > 0 && (
              <span className={`conn-tab-badge${t.accent ? ' accent' : ''}`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="conn-list">
        {renderList()}
      </div>
    </div>
  );
}

function UserRow({ user, isMe, isFollowing, onFollow, onClick }) {
  return (
    <div className="conn-row">
      <div className="conn-row-left" onClick={onClick}>
        <Avatar src={user.avatar_url} name={user.name} size={48} />
        <div className="conn-row-info">
          <span className="conn-row-name">{user.name}</span>
          <span className="conn-row-handle">@{user.username}</span>
          {user.bio && <span className="conn-row-bio">{user.bio}</span>}
        </div>
      </div>
      {!isMe && (
        <button
          className={`conn-follow-btn${isFollowing ? ' following' : ''}`}
          onClick={onFollow}
        >
          {isFollowing ? (
            <><UserCheck size={14} /> Following</>
          ) : (
            <><UserPlus size={14} /> Follow</>
          )}
        </button>
      )}
    </div>
  );
}

function PendingRow({ user, onAccept, onReject, onClick }) {
  return (
    <div className="conn-row conn-row--pending">
      <div className="conn-row-left" onClick={onClick}>
        <Avatar src={user.avatar_url} name={user.name} size={48} />
        <div className="conn-row-info">
          <span className="conn-row-name">{user.name}</span>
          <span className="conn-row-handle">@{user.username}</span>
          {user.bio && <span className="conn-row-bio">{user.bio}</span>}
        </div>
      </div>
      <div className="conn-pending-btns">
        <button className="conn-accept-btn" onClick={onAccept}>
          <Check size={16} />
        </button>
        <button className="conn-reject-btn" onClick={onReject}>
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
