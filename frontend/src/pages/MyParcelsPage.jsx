import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const FILTERS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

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
    loadParcels();
  }, [loadParcels]);

  const visibleParcels = useMemo(
    () => parcels.filter((parcel) => statusFilter === 'all' || parcel.status === statusFilter),
    [parcels, statusFilter],
  );

  async function cancelParcel(trackingId) {
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel) return;
    try {
      const result = await apiRequest(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token });
      setParcels((current) => current.map((item) => item._id === result.parcel._id ? result.parcel : item));
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setError(requestError.message);
      }
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><span className="eyebrow">YOUR SHIPMENTS</span><h1>My parcels</h1></div>
        <label className="filter-control">Filter by status
          <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
            {FILTERS.map((filter) => <option key={filter} value={filter}>{filter === 'all' ? 'All statuses' : filter}</option>)}
          </select>
        </label>
      </div>
      {loading && <p className="notice">Loading your parcels…</p>}
      {!loading && error && <p className="form-error notice" role="alert">{error}</p>}
      {!loading && !error && visibleParcels.length === 0 && (
        <section className="empty-state"><span className="empty-icon">↗</span><h2>No parcels here yet</h2><p>Book a shipment to see its journey here.</p></section>
      )}
      {!loading && !error && visibleParcels.length > 0 && (
        <section aria-label="Your parcels" className="parcel-grid">
          {visibleParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              charge={parcel.charge}
              destinationCity={parcel.destinationCity}
              onCancel={cancelParcel}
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
