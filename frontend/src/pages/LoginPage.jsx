import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await login(email, password);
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
        <span className="eyebrow">COURIER, WITHOUT THE GUESSWORK</span>
        <h1>Your parcel's journey, <em>in your hands.</em></h1>
        <p>Book a pickup, follow every update, and know exactly when your delivery is on its way.</p>
        <div className="route-decoration" aria-hidden="true"><span>●</span><i /><span>●</span></div>
      </section>
      <section className="form-panel">
        <span className="eyebrow">WELCOME BACK</span>
        <h2>Sign in</h2>
        <p className="muted">Use your SwiftParcel customer account.</p>
        <form className="stack-form" onSubmit={handleSubmit}>
          <label>Email address<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
          <label>Password<input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-wide" disabled={loading} type="submit">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
