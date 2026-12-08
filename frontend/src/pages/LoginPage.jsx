import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d][\d\s-]{7,15}$/;

function evaluatePassword(password) {
  const hasMinLength = password.length >= 8;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [hasMinLength, hasLetterAndNumber, hasSpecial].filter(Boolean).length;
  const label = !password ? '' : score === 3 ? 'Strong' : score === 2 ? 'Good' : 'Weak';
  return { hasMinLength, hasLetterAndNumber, hasSpecial, score, label };
}

function EyeIcon({ visible }) {
  return visible ? (
    <svg aria-hidden="true" fill="none" height="17" viewBox="0 0 24 24" width="17">
      <path d="M3 3L21 21" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <path d="M10.6 10.7A2 2 0 0013.3 13.4M9.9 5.1A10.7 10.7 0 0112 4.9c6.3 0 10 7.1 10 7.1a18.2 18.2 0 01-4 4.8M6.6 6.6C3.9 8.5 2 12 2 12s3.7 7.1 10 7.1c1.7 0 3.2-.4 4.5-1.1" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  ) : (
    <svg aria-hidden="true" fill="none" height="17" viewBox="0 0 24 24" width="17">
      <path d="M2 12S5.7 4.9 12 4.9 22 12 22 12s-3.7 7.1-10 7.1S2 12 2 12z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export default function LoginPage() {
  const { token, role, login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('tab') === 'register' ? 'register' : 'login';

  const nameInputRef = useRef(null);
  const emailInputRef = useRef(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [hubs, setHubs] = useState([]);
  const [hubsError, setHubsError] = useState('');

  const passwordCheck = useMemo(() => evaluatePassword(password), [password]);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  useEffect(() => {
    let active = true;
    apiRequest('/hubs')
      .then((result) => {
        if (!active) return;
        setHubs(result.hubs || []);
      })
      .catch((requestError) => {
        if (active) setHubsError(requestError.message);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setError('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    const targetRef = mode === 'register' ? nameInputRef : emailInputRef;
    const frame = requestAnimationFrame(() => targetRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [mode]);

  if (token) return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;

  function switchMode(nextMode) {
    setSearchParams({ tab: nextMode });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Full name must be at least 2 characters.');
        return;
      }
      if (phone.trim().length > 0 && !PHONE_PATTERN.test(phone.trim())) {
        setError('Please enter a valid phone number (8–16 digits).');
        return;
      }
      if (!passwordCheck.hasMinLength || !passwordCheck.hasLetterAndNumber) {
        setError('Password must be at least 8 characters and include both letters and numbers.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const session =
        mode === 'register'
          ? await register({
              name: name.trim(),
              email: normalizedEmail,
              phone: phone.trim(),
              password,
            })
          : await login(normalizedEmail, password);
      navigate(session.role === 'agent' ? '/agent' : '/my-parcels');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-intro">
        <span className="eyebrow">REGIONAL COURIER PLATFORM</span>
        <h1>Precision dispatch, <em>effortless tracking.</em></h1>
        <p>Book pickups from live regional hubs, calculate transparent pricing instantly, and follow every delivery milestone in real time.</p>

        <div className="auth-highlights">
          <div>
            <strong>Instant quotes</strong>
            <span>Live ₹50 + ₹20/kg pricing</span>
          </div>
          <div>
            <strong>Express priority</strong>
            <span>1.5× speed across hubs</span>
          </div>
          <div>
            <strong>Live milestones</strong>
            <span>Booked through delivered</span>
          </div>
        </div>

        <div className="network-card" aria-label="Live hub network status">
          <div className="network-card-header">
            <span className="eyebrow">LIVE HUB NETWORK</span>
            {hubs.length > 0 && (
              <span className="cache-badge">
                {hubs.filter((hub) => hub.isOperational).length} of {hubs.length} online
              </span>
            )}
          </div>
          {hubsError ? (
            <p className="network-error">{hubsError}</p>
          ) : hubs.length === 0 ? (
            <p className="network-loading">Checking hub availability…</p>
          ) : (
            <ul className="network-hub-list">
              {hubs.map((hub) => (
                <li key={hub._id}>
                  <span className={`hub-dot ${hub.isOperational ? 'is-online' : 'is-offline'}`} aria-hidden="true" />
                  <div>
                    <strong>{hub.city}</strong>
                    <span>{hub.name}</span>
                  </div>
                  <em className={hub.isOperational ? 'is-online' : 'is-offline'}>
                    {hub.isOperational ? 'Operational' : 'Offline'}
                  </em>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="form-panel auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button
            aria-selected={mode === 'login'}
            className={`auth-tab${mode === 'login' ? ' is-active' : ''}`}
            onClick={() => switchMode('login')}
            role="tab"
            type="button"
          >
            Sign in
          </button>
          <button
            aria-selected={mode === 'register'}
            className={`auth-tab${mode === 'register' ? ' is-active' : ''}`}
            onClick={() => switchMode('register')}
            role="tab"
            type="button"
          >
            Create account
          </button>
        </div>

        <h2>{mode === 'login' ? 'Sign in to SwiftParcel' : 'Create your account'}</h2>
        <p className="muted">
          {mode === 'login'
            ? 'Access your bookings, live parcel status, or agent tools.'
            : 'Register as a customer to book and track your shipments.'}
        </p>

        <form className="stack-form" noValidate onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label>
                Full name
                <input
                  autoComplete="name"
                  minLength={2}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Aarav Patel"
                  ref={nameInputRef}
                  required
                  type="text"
                  value={name}
                />
              </label>
              <label>
                Phone number <span className="label-optional">(optional)</span>
                <input
                  autoComplete="tel"
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+91 9876543210"
                  type="tel"
                  value={phone}
                />
              </label>
            </>
          )}

          <label>
            Email address
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              ref={emailInputRef}
              required
              type="email"
              value={email}
            />
          </label>

          <label>
            Password
            <div className="password-field">
              <input
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="password-toggle"
                onClick={() => setShowPassword((current) => !current)}
                type="button"
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>
          </label>

          {mode === 'register' && (
            <>
              <div className="password-rules" aria-live="polite">
                <div className="password-strength-row">
                  <span>Password strength</span>
                  <strong className={`strength-${passwordCheck.label.toLowerCase() || 'none'}`}>
                    {passwordCheck.label || 'Not set'}
                  </strong>
                </div>
                <div className="strength-bars" aria-hidden="true">
                  <span className={passwordCheck.score >= 1 ? `active level-${passwordCheck.score}` : ''} />
                  <span className={passwordCheck.score >= 2 ? `active level-${passwordCheck.score}` : ''} />
                  <span className={passwordCheck.score >= 3 ? `active level-${passwordCheck.score}` : ''} />
                </div>
                <ul className="checklist">
                  <li className={passwordCheck.hasMinLength ? 'is-met' : ''}>At least 8 characters</li>
                  <li className={passwordCheck.hasLetterAndNumber ? 'is-met' : ''}>Contains letters &amp; numbers</li>
                  <li className={passwordCheck.hasSpecial ? 'is-met' : ''}>Includes a symbol (recommended)</li>
                </ul>
              </div>

              <label>
                Confirm password
                <div className="password-field">
                  <input
                    autoComplete="new-password"
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your password"
                    required
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                  />
                  <button
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword((current) => !current)}
                    type="button"
                  >
                    <EyeIcon visible={showConfirmPassword} />
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <span className={`match-hint ${passwordsMatch ? 'is-match' : 'is-mismatch'}`}>
                    {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
                  </span>
                )}
              </label>
            </>
          )}

          {error && <p className="form-error form-error-box" role="alert">{error}</p>}

          <button className="button button-primary button-wide" disabled={loading} type="submit">
            {loading
              ? (mode === 'register' ? 'Creating account…' : 'Signing in…')
              : (mode === 'register' ? 'Create account' : 'Sign in')}
          </button>

          <p className="auth-switch-prompt">
            {mode === 'login' ? (
              <>
                New to SwiftParcel?{' '}
                <button className="text-link-button" onClick={() => switchMode('register')} type="button">
                  Create a free account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button className="text-link-button" onClick={() => switchMode('login')} type="button">
                  Sign in instead
                </button>
              </>
            )}
          </p>
        </form>
      </section>
    </main>
  );
}
