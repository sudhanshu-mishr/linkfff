import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Mail, Lock, AtSign, Sparkles } from 'lucide-react';
import { register, login } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../ui';
import './auth.css';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', username: '', emailOrUsername: '', email: '', password: '',
  });
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (mode === 'register') {
      if (!form.name.trim()) e.name = 'Name required';
      if (!form.username.trim()) e.username = 'Username required';
      if (!/^[a-z0-9_\.]{3,30}$/.test(form.username))
        e.username = '3-30 chars: letters, numbers, _ or .';
      if (!form.email.trim()) e.email = 'Email required';
      if (form.password.length < 8) e.password = 'Min 8 characters';
    } else {
      if (!form.emailOrUsername.trim()) e.emailOrUsername = 'Required';
      if (!form.password) e.password = 'Required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      let res;
      if (mode === 'register') {
        res = await register({ name: form.name, username: form.username, email: form.email, password: form.password });
      } else {
        res = await login({ emailOrUsername: form.emailOrUsername, password: form.password });
      }
      localStorage.setItem('token', res.data.token);
      setUser(res.data.user);
      toast.success(mode === 'register' ? 'Welcome to Identity Link! 🎉' : 'Welcome back! 👋');
      navigate('/discover');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-container">
        {/* Logo */}
        <div className="auth-logo animate-fade-in">
          <div className="auth-logo__icon">
            <Sparkles size={28} />
          </div>
          <h1 className="auth-logo__name">Identity Link</h1>
          <p className="auth-logo__tagline">
            {mode === 'login'
              ? 'Good to see you again ✨'
              : 'Your links. Your people. Your story.'}
          </p>
        </div>

        {/* Card */}
        <div className="auth-card animate-slide-up card">
          {/* Tab switcher */}
          <div className="auth-tabs">
            <button
              className={`auth-tab${mode === 'login' ? ' active' : ''}`}
              onClick={() => { setMode('login'); setErrors({}); }}
            >
              Sign In
            </button>
            <button
              className={`auth-tab${mode === 'register' ? ' active' : ''}`}
              onClick={() => { setMode('register'); setErrors({}); }}
            >
              Create Account
            </button>
          </div>

          <div className="auth-form">
            {mode === 'register' && (
              <>
                <Input
                  label="Full Name"
                  placeholder="Alex Johnson"
                  value={form.name}
                  onChange={set('name')}
                  error={errors.name}
                  icon={<User size={16} />}
                  autoComplete="name"
                />
                <Input
                  label="Username"
                  placeholder="alexj"
                  value={form.username}
                  onChange={(e) => set('username')({ target: { value: e.target.value.toLowerCase() } })}
                  error={errors.username}
                  icon={<AtSign size={16} />}
                  autoComplete="username"
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="alex@example.com"
                  value={form.email}
                  onChange={set('email')}
                  error={errors.email}
                  icon={<Mail size={16} />}
                  autoComplete="email"
                />
              </>
            )}

            {mode === 'login' && (
              <Input
                label="Email or Username"
                placeholder="alex@example.com"
                value={form.emailOrUsername}
                onChange={set('emailOrUsername')}
                error={errors.emailOrUsername}
                icon={<Mail size={16} />}
                autoComplete="username"
              />
            )}

            <Input
              label="Password"
              type="password"
              placeholder={mode === 'register' ? 'Min 8 characters' : '••••••••'}
              value={form.password}
              onChange={set('password')}
              error={errors.password}
              icon={<Lock size={16} />}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              onClick={handleSubmit}
            >
              {mode === 'register' ? 'Create Account' : 'Sign In'}
            </Button>
          </div>
        </div>

        <p className="auth-footer">
          {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button
            className="auth-footer__link"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErrors({}); }}
          >
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
