import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, customer, logout } = useAuth();

  return (
    <header className="topbar">
      <Link className="brand" to={token ? '/my-parcels' : '/'}>Swift<span>Parcel</span></Link>
      <nav aria-label="Main navigation">
        {token ? (
          <>
            {role === 'agent' ? (
              <Link to="/agent">Agent panel</Link>
            ) : (
              <>
                <Link to="/book">Book a parcel</Link>
                <Link to="/my-parcels">My parcels</Link>
              </>
            )}
            <span className="nav-user">{customer?.name}</span>
            <button className="button button-quiet" onClick={logout} type="button">Sign out</button>
          </>
        ) : (
          <Link to="/">Sign in</Link>
        )}
      </nav>
    </header>
  );
}
