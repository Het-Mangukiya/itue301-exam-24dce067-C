import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const FILTERS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest('/parcels/my', { token });
      setParcels(result.parcels);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setError('Unable to load your parcels. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    if (role !== 'agent') {
      loadParcels();
    }
  }, [loadParcels, role]);

  const visibleParcels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return parcels.filter((parcel) => {
      const matchesStatus = statusFilter === 'all' || parcel.status === statusFilter;
      if (!matchesStatus) return false;
      if (!query) return true;
      return (
        parcel.trackingId.toLowerCase().includes(query) ||
        parcel.destinationCity.toLowerCase().includes(query) ||
        (parcel.originHubId?.city || '').toLowerCase().includes(query)
      );
    });
  }, [parcels, statusFilter, searchQuery]);

  const summary = useMemo(() => ({
    total: parcels.length,
    active: parcels.filter((p) => ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)).length,
    delivered: parcels.filter((p) => p.status === 'delivered').length,
    spend: parcels.filter((p) => p.status !== 'cancelled').reduce((sum, p) => sum + (p.charge || 0), 0),
  }), [parcels]);

  if (role === 'agent') return <Navigate to="/agent" replace />;

  async function cancelParcel(trackingId) {
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel) return;

    setActionError('');
    setActionNotice('');
    setCancellingId(trackingId);
    try {
      const result = await apiRequest(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token });
      setParcels((current) => current.map((item) => (item._id === result.parcel._id ? result.parcel : item)));
      setActionNotice(`Parcel ${trackingId} has been cancelled.`);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setActionError(requestError.message);
      }
    } finally {
      setCancellingId('');
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR SHIPMENTS</span>
          <h1>My parcels</h1>
        </div>
        <div className="heading-actions">
          <input
            aria-label="Search shipments"
            className="search-input"
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search tracking ID or city…"
            type="search"
            value={searchQuery}
          />
          <label className="filter-control">
            Filter by status
            <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
              {FILTERS.map((filter) => (
                <option key={filter} value={filter}>{filter === 'all' ? 'All' : filter}</option>
              ))}
            </select>
          </label>
          <button className="button button-quiet" disabled={loading} onClick={loadParcels} type="button">
            Refresh
          </button>
        </div>
      </div>

      {!loading && !error && parcels.length > 0 && (
        <section aria-label="Shipment summary" className="stats-strip">
          <div className="stat-card"><span>Total shipments</span><strong>{summary.total}</strong></div>
          <div className="stat-card"><span>In progress</span><strong>{summary.active}</strong></div>
          <div className="stat-card"><span>Delivered</span><strong>{summary.delivered}</strong></div>
          <div className="stat-card"><span>Active &amp; completed spend</span><strong>₹{summary.spend}</strong></div>
        </section>
      )}

      {actionError && <p className="form-error form-error-box action-banner" role="alert">{actionError}</p>}
      {actionNotice && <p className="success-message action-banner" role="status">{actionNotice}</p>}

      {loading && <p className="notice">Loading your parcels…</p>}
      {!loading && error && (
        <div className="error-panel" role="alert">
          <p className="form-error">{error}</p>
          <button className="button button-quiet" onClick={loadParcels} type="button">Retry</button>
        </div>
      )}

      {!loading && !error && parcels.length === 0 && (
        <section className="empty-state">
          <span className="empty-icon">↗</span>
          <h2>No parcels here yet</h2>
          <p>Book a shipment to start tracking its journey across our hubs.</p>
          <Link className="button button-primary empty-cta" to="/book">Book a parcel</Link>
        </section>
      )}

      {!loading && !error && parcels.length > 0 && visibleParcels.length === 0 && (
        <section className="empty-state">
          <span className="empty-icon">⌕</span>
          <h2>No matching parcels</h2>
          <p>Try clearing the search query or selecting All in the status filter.</p>
          <button
            className="button button-quiet empty-cta"
            onClick={() => {
              setStatusFilter('all');
              setSearchQuery('');
            }}
            type="button"
          >
            Reset filters
          </button>
        </section>
      )}

      {!loading && !error && visibleParcels.length > 0 && (
        <section aria-label="Your parcels" className="parcel-grid">
          {visibleParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              cancelling={cancellingId === parcel.trackingId}
              charge={parcel.charge}
              createdAt={parcel.createdAt}
              destinationCity={parcel.destinationCity}
              onCancel={cancelParcel}
              originHub={parcel.originHubId}
              serviceType={parcel.serviceType}
              status={parcel.status}
              trackingId={parcel.trackingId}
              weightKg={parcel.weightKg}
            />
          ))}
        </section>
      )}
    </main>
  );
}
