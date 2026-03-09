import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { getSuggestedUsers, searchUsers } from '../../utils/api';
import { Avatar, Chip, Spinner, Empty, Button } from '../ui';
import './discover.css';

const INTEREST_FILTERS = ['Tech', 'Music', 'Art', 'Sports', 'Travel', 'Food', 'Gaming', 'Fashion'];

export default function DiscoverPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ college: '', city: '', interests: [] });
  const [showFilters, setShowFilters] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchUsers();
    }, query ? 350 : 0);
    return () => clearTimeout(debounce);
  }, [query, filters]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      let res;
      if (query || filters.college || filters.city || filters.interests.length) {
        res = await searchUsers({
          q: query,
          college: filters.college,
          city: filters.city,
          interests: filters.interests.join(','),
        });
        setUsers(res.data.users);
      } else {
        res = await getSuggestedUsers();
        setUsers(res.data.users);
      }
    } catch (err) {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleInterest = (i) => {
    setFilters(f => ({
      ...f,
      interests: f.interests.includes(i) ? f.interests.filter(x => x !== i) : [...f.interests, i],
    }));
  };

  const clearFilters = () => setFilters({ college: '', city: '', interests: [] });
  const hasFilters = filters.college || filters.city || filters.interests.length > 0;

  return (
    <div className="discover-page">
      <div className="page-header">
        <h1 className="page-header__title">Discover</h1>
        <button
          className={`filter-btn${showFilters || hasFilters ? ' active' : ''}`}
          onClick={() => setShowFilters(v => !v)}
        >
          <SlidersHorizontal size={18} />
          {hasFilters && <span className="filter-btn__dot" />}
        </button>
      </div>

      {/* Search bar */}
      <div className="search-bar-wrap">
        <div className="search-bar">
          <Search size={18} className="search-bar__icon" />
          <input
            className="search-bar__input"
            placeholder="Search by name or username…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button className="search-bar__clear" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="filters-panel animate-fade-in">
          <div className="filters-row">
            <input
              className="filter-input"
              placeholder="College / University"
              value={filters.college}
              onChange={e => setFilters(f => ({ ...f, college: e.target.value }))}
            />
            <input
              className="filter-input"
              placeholder="City"
              value={filters.city}
              onChange={e => setFilters(f => ({ ...f, city: e.target.value }))}
            />
          </div>
          <div className="filters-chips">
            {INTEREST_FILTERS.map(i => (
              <Chip
                key={i}
                active={filters.interests.includes(i)}
                onClick={() => toggleInterest(i)}
                clickable
              >
                {i}
              </Chip>
            ))}
          </div>
          {hasFilters && (
            <button className="filter-clear" onClick={clearFilters}>Clear filters</button>
          )}
        </div>
      )}

      {/* Users list */}
      <div className="discover-list">
        {loading ? (
          <div className="discover-loading">
            {[...Array(6)].map((_, i) => (
              <UserCardSkeleton key={i} />
            ))}
          </div>
        ) : users.length === 0 ? (
          <Empty
            icon="🔍"
            title="No one found"
            description="Try different filters or search terms"
          />
        ) : (
          users.map((u, i) => (
            <UserCard
              key={u._id}
              user={u}
              style={{ animationDelay: `${i * 40}ms` }}
              onClick={() => navigate(`/u/${u.username}`)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function UserCard({ user, onClick, style }) {
  return (
    <div className="user-card animate-fade-in" style={style} onClick={onClick}>
      <Avatar src={user.avatar_url} name={user.name} size={52} />
      <div className="user-card__info">
        <div className="user-card__top">
          <span className="user-card__name">{user.name}</span>
          {user.is_private && <span className="user-card__private">🔒</span>}
        </div>
        <span className="user-card__username">@{user.username}</span>
        {user.bio && <p className="user-card__bio">{user.bio}</p>}
        <div className="user-card__meta">
          {user.college && <span className="user-card__meta-item">🎓 {user.college}</span>}
          {user.city && <span className="user-card__meta-item">📍 {user.city}</span>}
        </div>
        {user.interests?.length > 0 && (
          <div className="user-card__chips">
            {user.interests.slice(0, 4).map(interest => (
              <Chip key={interest}>{interest}</Chip>
            ))}
          </div>
        )}
      </div>
      <div className="user-card__followers">
        <span className="user-card__count">{user.followers_count || 0}</span>
        <span className="user-card__count-label">followers</span>
      </div>
    </div>
  );
}

function UserCardSkeleton() {
  return (
    <div className="user-card user-card--skeleton">
      <div className="skeleton" style={{ width: 52, height: 52, borderRadius: '50%', flexShrink: 0 }} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="skeleton" style={{ height: 16, width: '60%' }} />
        <div className="skeleton" style={{ height: 12, width: '40%' }} />
        <div className="skeleton" style={{ height: 12, width: '80%' }} />
      </div>
    </div>
  );
}
