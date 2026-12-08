import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, customer, logout } = useAuth();
  const { pathname, search } = useLocation();
  const activeTab = new URLSearchParams(search).get('tab') === 'register' ? 'register' : 'login';
  const homePath = !token ? '/?tab=login' : role === 'agent' ? '/agent' : '/my-parcels';

  const initials = (customer?.name || 'SP')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <header className="topbar">
      <Link className="brand" to={homePath}>
        <span className="brand-mark" aria-hidden="true">
          <svg fill="none" height="18" viewBox="0 0 24 24" width="18">
            <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.9" />
            <path d="M12 22V12M12 12L20 6.5M12 12L4 6.5" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.9" />
          </svg>
        </span>
        Swift<span>Parcel</span>
      </Link>

      <nav aria-label="Main navigation">
        {token ? (
          <>
            <div className="nav-links">
              {role === 'agent' ? (
                <Link className={pathname === '/agent' ? 'nav-link-active' : undefined} to="/agent">
                  Agent panel
                </Link>
              ) : (
                <>
                  <Link className={pathname === '/book' ? 'nav-link-active' : undefined} to="/book">
                    Book parcel
                  </Link>
                  <Link className={pathname === '/my-parcels' ? 'nav-link-active' : undefined} to="/my-parcels">
                    My parcels
                  </Link>
                </>
              )}
            </div>
            <div className="nav-account">
              <span className="nav-user">
                <span className="avatar-badge" aria-hidden="true">{initials}</span>
                <span className="nav-user-name">{customer?.name}</span>
                {role && <span className="role-chip">{role}</span>}
              </span>
              <button className="button button-quiet button-sm" onClick={logout} type="button">
                Sign out
              </button>
            </div>
          </>
        ) : (
          <div className="nav-auth-actions">
            <Link
              className={pathname === '/' && activeTab === 'login' ? 'nav-link-active' : undefined}
              to="/?tab=login"
            >
              Sign in
            </Link>
            <Link
              className={`button button-sm ${pathname === '/' && activeTab === 'register' ? 'button-primary' : 'button-quiet'}`}
              to="/?tab=register"
            >
              Create account
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
}
