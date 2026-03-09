import { NavLink } from 'react-router-dom';
import { Home, MessageCircle, User, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Avatar } from '../ui';
import './layout.css';

export default function AppLayout({ children }) {
  const { user } = useAuth();
  const { dark, toggle } = useTheme();

  return (
    <div className="app-layout">
      <div className="app-content">{children}</div>
      <nav className="bottom-nav">
        <NavLink to="/discover" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          {({ isActive }) => (<>
            <div className={`nav-item__icon${isActive ? ' active' : ''}`}><Home size={20} strokeWidth={isActive ? 2.2 : 1.8} /></div>
            <span>Discover</span>
          </>)}
        </NavLink>

        <NavLink to="/linku" className={({ isActive }) => `nav-item nav-item--linku${isActive ? ' active' : ''}`}>
          {({ isActive }) => (<>
            <div className={`nav-item__icon nav-item__icon--linku${isActive ? ' active' : ''}`}><Sparkles size={20} strokeWidth={isActive ? 2.2 : 1.8} /></div>
            <span>LinkU</span>
          </>)}
        </NavLink>

        <NavLink to="/messages" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          {({ isActive }) => (<>
            <div className={`nav-item__icon${isActive ? ' active' : ''}`}><MessageCircle size={20} strokeWidth={isActive ? 2.2 : 1.8} /></div>
            <span>Chat</span>
          </>)}
        </NavLink>

        <NavLink to="/profile/me" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          {({ isActive }) => (<>
            <div className={`nav-item__icon${isActive ? ' active' : ''}`} style={{ borderRadius: user ? '50%' : undefined }}>
              {user ? <Avatar src={user.avatar_url} name={user.name} size={26} /> : <User size={20} strokeWidth={1.8} />}
            </div>
            <span>Profile</span>
          </>)}
        </NavLink>

        {/* Dark mode toggle */}
        <div className="nav-theme-toggle">
          <button className={`theme-pill${dark ? ' theme-pill--dark' : ''}`} onClick={toggle} aria-label="Toggle theme">
            <div className="theme-pill__track" />
            <div className="theme-pill__knob">{dark ? '🌙' : '☀️'}</div>
          </button>
          <span>{dark ? 'Dark' : 'Light'}</span>
        </div>
      </nav>
    </div>
  );
}
