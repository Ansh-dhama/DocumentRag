import React, { useState, useEffect, useRef, useCallback } from 'react';
import { login, googleLogin, register } from '../api/auth';
import { Lock, User, Mail, Eye, EyeOff, CheckCircle, AlertCircle, X } from 'lucide-react';
import type { StoredUser } from '../types';

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '502273493360-jtvrvn80ts86lgudcgghb3g01qf0v46s.apps.googleusercontent.com';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
            }
          ) => void;
        };
      };
    };
  }
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: StoredUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [gsiUnavailable, setGsiUnavailable] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  const handleGoogleCredential = useCallback(
    async (idToken?: string) => {
      if (!idToken) {
        setError('Google sign-in did not return a credential.');
        return;
      }
      setError(null);
      setSuccessMsg(null);
      setLoading(true);
      try {
        const response = await googleLogin(idToken);
        const token = response?.data?.token;
        if (token) {
          localStorage.setItem('token', token);
          const userData: StoredUser = {
            username: response.data.username || 'Google User',
            email: response.data.email || '',
          };
          localStorage.setItem('user', JSON.stringify(userData));
          onAuthSuccess(userData);
          onClose();
        } else {
          setError(response?.message || 'Google login failed. No token received.');
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Google authentication failed.');
      } finally {
        setLoading(false);
      }
    },
    [onAuthSuccess, onClose]
  );

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSuccessMsg(null);
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setGsiUnavailable(false);

    const renderGoogleButton = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !googleButtonRef.current) return false;
      googleButtonRef.current.innerHTML = '';
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          void handleGoogleCredential(res.credential);
        },
      });
      gsi.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        width: 356,
        text: 'continue_with',
      });
      return true;
    };

    if (renderGoogleButton()) return;
    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts++;
      if (renderGoogleButton()) {
        window.clearInterval(interval);
      } else if (attempts >= 25) {
        window.clearInterval(interval);
        setGsiUnavailable(true);
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [isOpen, handleGoogleCredential]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!trimmedUsername || !password) {
      setError('Username and password are required.');
      return;
    }

    if (isLoginMode && trimmedUsername.includes('@')) {
      setError('Sign in expects your username, not your email address.');
      return;
    }

    setLoading(true);
    try {
      if (isLoginMode) {
        const response = await login({ username: trimmedUsername, password });
        const token = response?.data?.token;
        if (token) {
          localStorage.setItem('token', token);
          const userData: StoredUser = {
            username: response.data.username || trimmedUsername,
            email: response.data.email || '',
          };
          localStorage.setItem('user', JSON.stringify(userData));
          setPassword('');
          onAuthSuccess(userData);
          onClose();
        } else {
          setError(response?.message || 'Invalid login response. No token received.');
        }
      } else {
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
          setError('Please enter a valid email address.');
          setLoading(false);
          return;
        }
        await register({
          username: trimmedUsername,
          email: trimmedEmail,
          password,
        });
        setSuccessMsg('Account created. Sign in with your username and password.');
        setIsLoginMode(true);
        setPassword('');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="modal-card" style={{ maxWidth: 416, padding: 26 }}>
        <div className="modal-header" style={{ marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div className="brand-mark">YD</div>
            <h3 id="auth-title">{isLoginMode ? 'Sign in to YourDoc' : 'Create an account'}</h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginBottom: 18 }}>
          {isLoginMode
            ? 'Access your uploaded documents, search index, and chat history.'
            : 'Register a workspace account to upload and query documents.'}
        </p>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="alert alert-success">
            <CheckCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div>
            <label className="field-label" htmlFor="auth-username">
              Username{' '}
              {isLoginMode && (
                <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>(not email)</span>
              )}
            </label>
            <div className="input-search-wrap">
              <User size={15} className="input-search-icon" />
              <input
                id="auth-username"
                type="text"
                required
                autoComplete="username"
                className="input-field with-icon"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="anshdhama"
              />
            </div>
          </div>

          {!isLoginMode && (
            <div>
              <label className="field-label" htmlFor="auth-email">
                Email
              </label>
              <div className="input-search-wrap">
                <Mail size={15} className="input-search-icon" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  className="input-field with-icon"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="name@example.com"
                />
              </div>
            </div>
          )}

          <div>
            <label className="field-label" htmlFor="auth-password">
              Password
            </label>
            <div className="input-search-wrap">
              <Lock size={15} className="input-search-icon" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={isLoginMode ? 'current-password' : 'new-password'}
                className="input-field with-icon"
                style={{ paddingRight: 36 }}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter password"
              />
              <button
                type="button"
                className="btn-icon"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 26,
                  height: 26,
                }}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', padding: '9px 14px', marginTop: 4 }}
          >
            {loading ? 'Please wait...' : isLoginMode ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 12px' }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-faint)' }}>OR</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        <div ref={googleButtonRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 40 }} />
        {gsiUnavailable && (
          <p style={{ fontSize: 11.5, color: 'var(--ink-muted)', textAlign: 'center', marginTop: 6 }}>
            Google Sign-In unavailable in this network environment.
          </p>
        )}

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
          {isLoginMode ? (
            <span>
              No account yet?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsLoginMode(false);
                  setError(null);
                  setSuccessMsg(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Create one
              </button>
            </span>
          ) : (
            <span>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsLoginMode(true);
                  setError(null);
                  setSuccessMsg(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Sign in
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
