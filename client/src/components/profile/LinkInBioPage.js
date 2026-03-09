import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getLinkInBio } from '../../utils/api';
import { ExternalLink, Globe } from 'lucide-react';
import './linkinbio.css';

const LINK_META = {
  instagram: { emoji: '📸', label: 'Instagram', bg: 'linear-gradient(45deg,#405DE6,#5851DB,#833AB4,#C13584,#E1306C,#FD1D1D)', color: '#fff' },
  x: { emoji: '🐦', label: 'X (Twitter)', bg: '#000', color: '#fff' },
  youtube: { emoji: '▶️', label: 'YouTube', bg: '#FF0000', color: '#fff' },
  linkedin: { emoji: '💼', label: 'LinkedIn', bg: '#0A66C2', color: '#fff' },
  snapchat: { emoji: '👻', label: 'Snapchat', bg: '#FFFC00', color: '#000' },
  tiktok: { emoji: '🎵', label: 'TikTok', bg: '#000', color: '#fff' },
  github: { emoji: '💻', label: 'GitHub', bg: '#24292E', color: '#fff' },
  website: { emoji: '🌐', label: 'Website', bg: 'var(--primary)', color: '#fff' },
};

export default function LinkInBioPage() {
  const { username } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLinkInBio(username)
      .then(res => setData(res.data.user))
      .catch(err => setError(err.response?.data?.error || 'Not found'))
      .finally(() => setLoading(false));
  }, [username]);

  if (loading) return (
    <div className="lib-page lib-loading">
      <div className="lib-spinner" />
    </div>
  );

  if (error) return (
    <div className="lib-page lib-error">
      <div className="lib-error__icon">🔒</div>
      <h2>{error}</h2>
    </div>
  );

  if (!data) return null;

  const links = data.links || {};
  const hasLinks = Object.entries(links).some(([k, v]) => k !== 'custom_links' ? !!v : v?.length > 0);

  return (
    <div className="lib-page">
      <div className="lib-bg" />
      <div className="lib-container">
        {/* Avatar */}
        <div className="lib-avatar-wrap animate-fade-in">
          {data.avatar_url ? (
            <img src={data.avatar_url} alt={data.name} className="lib-avatar" />
          ) : (
            <div className="lib-avatar lib-avatar--initials">
              {data.name?.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Name & bio */}
        <div className="lib-identity animate-fade-in" style={{ animationDelay: '60ms' }}>
          <h1 className="lib-name">{data.name}</h1>
          <p className="lib-username">@{data.username}</p>
          {data.bio && <p className="lib-bio">{data.bio}</p>}
        </div>

        {/* Links */}
        {!hasLinks ? (
          <p className="lib-no-links">No links added yet</p>
        ) : (
          <div className="lib-links animate-slide-up" style={{ animationDelay: '120ms' }}>
            {Object.entries(LINK_META).map(([key, meta]) => {
              const val = links[key];
              if (!val) return null;
              const url = val.startsWith('http') ? val : `https://${val}`;
              return (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="lib-link-btn"
                  style={{ background: meta.bg, color: meta.color }}
                >
                  <span className="lib-link-btn__emoji">{meta.emoji}</span>
                  <span className="lib-link-btn__label">{meta.label}</span>
                  <ExternalLink size={16} className="lib-link-btn__ext" />
                </a>
              );
            })}

            {links.custom_links?.map((cl, i) => (
              <a
                key={i}
                href={cl.url.startsWith('http') ? cl.url : `https://${cl.url}`}
                target="_blank"
                rel="noreferrer"
                className="lib-link-btn"
                style={{ background: 'var(--primary)', color: '#fff' }}
              >
                <span className="lib-link-btn__emoji">🔗</span>
                <span className="lib-link-btn__label">{cl.label}</span>
                <ExternalLink size={16} className="lib-link-btn__ext" />
              </a>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="lib-footer animate-fade-in" style={{ animationDelay: '200ms' }}>
          <a href="/" className="lib-footer__brand">
            ✦ Identity Link
          </a>
        </div>
      </div>
    </div>
  );
}
