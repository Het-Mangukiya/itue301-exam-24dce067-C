import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const FILTERS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
const STATUS_COLORS = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

function getNextStatus(status) {
  const index = STATUS_FLOW.indexOf(status);
  return index >= 0 && index < STATUS_FLOW.length - 1 ? STATUS_FLOW[index + 1] : null;
}

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [hubCacheHeader, setHubCacheHeader] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [updatingParcelId, setUpdatingParcelId] = useState('');
  const [togglingHubId, setTogglingHubId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [parcelsResult, hubsResult] = await Promise.all([
        apiRequest('/parcels', { token }),
        apiRequest('/hubs'),
      ]);
      setParcels(parcelsResult.parcels || []);
      setHubs(hubsResult.hubs || []);
      setHubCacheHeader(hubsResult.cacheStatus || '');
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setError(requestError.message || 'Unable to load agent operations.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredParcels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return parcels.filter((parcel) => {
      const matchesStatus = statusFilter === 'all' || parcel.status === statusFilter;
      if (!matchesStatus) return false;
      if (!query) return true;
      return (
        parcel.trackingId.toLowerCase().includes(query) ||
        parcel.destinationCity.toLowerCase().includes(query) ||
        (parcel.customerId?.name || '').toLowerCase().includes(query) ||
        (parcel.customerId?.email || '').toLowerCase().includes(query)
      );
    });
  }, [parcels, statusFilter, searchQuery]);

  const metrics = useMemo(() => ({
    total: parcels.length,
    booked: parcels.filter((p) => p.status === 'booked').length,
    inTransit: parcels.filter((p) => p.status === 'in-transit').length,
    outForDelivery: parcels.filter((p) => p.status === 'out-for-delivery').length,
    delivered: parcels.filter((p) => p.status === 'delivered').length,
    onlineHubs: hubs.filter((h) => h.isOperational).length,
  }), [parcels, hubs]);

  async function handleAdvanceStatus(parcel) {
    const nextStatus = getNextStatus(parcel.status);
    if (!nextStatus) return;

    setActionError('');
    setActionNotice('');
    setUpdatingParcelId(parcel._id);
    try {
      const result = await apiRequest(`/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status: nextStatus }),
      });
      setParcels((current) => current.map((item) => (item._id === result.parcel._id ? result.parcel : item)));
      setActionNotice(`Updated ${parcel.trackingId} to "${nextStatus}".`);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setActionError(requestError.message);
      }
    } finally {
      setUpdatingParcelId('');
    }
  }

  async function handleToggleHub(hub) {
    setActionError('');
    setActionNotice('');
    setTogglingHubId(hub._id);
    try {
      const result = await apiRequest(`/hubs/${hub._id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isOperational: !hub.isOperational }),
      });
      setHubs((current) => current.map((item) => (item._id === result.hub._id ? result.hub : item)));
      setActionNotice(
        `${result.hub.name} is now ${result.hub.isOperational ? 'operational' : 'offline'} (hub cache invalidated).`,
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setActionError(requestError.message);
      }
    } finally {
      setTogglingHubId('');
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <span className="eyebrow">OPERATIONS</span>
          <h1>Agent panel</h1>
        </div>
        <div className="heading-actions">
          <button className="button button-quiet" disabled={loading} onClick={loadDashboard} type="button">
            Refresh data
          </button>
        </div>
      </div>

      {!loading && !error && (
        <section aria-label="Operations summary" className="stats-strip">
          <div className="stat-card"><span>Total parcels</span><strong>{metrics.total}</strong></div>
          <div className="stat-card"><span>Booked</span><strong>{metrics.booked}</strong></div>
          <div className="stat-card"><span>In transit</span><strong>{metrics.inTransit}</strong></div>
          <div className="stat-card"><span>Out for delivery</span><strong>{metrics.outForDelivery}</strong></div>
          <div className="stat-card"><span>Delivered</span><strong>{metrics.delivered}</strong></div>
          <div className="stat-card"><span>Online hubs</span><strong>{metrics.onlineHubs}/{hubs.length}</strong></div>
        </section>
      )}

      {actionError && <p className="form-error form-error-box action-banner" role="alert">{actionError}</p>}
      {actionNotice && <p className="success-message action-banner" role="status">{actionNotice}</p>}

      {loading && <p className="notice">Loading agent operations…</p>}
      {!loading && error && (
        <div className="error-panel" role="alert">
          <p className="form-error">{error}</p>
          <button className="button button-quiet" onClick={loadDashboard} type="button">Retry</button>
        </div>
      )}

      {!loading && !error && (
        <div className="agent-sections">
          <section aria-labelledby="status-updates-heading" className="agent-section">
            <div className="section-toolbar">
              <div>
                <h2 id="status-updates-heading">Status updates</h2>
                <p className="muted-inline">Advance active shipments step-by-step along the delivery pipeline.</p>
              </div>
              <div className="toolbar-controls">
                <input
                  aria-label="Search parcels"
                  className="search-input"
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search tracking ID, city, customer…"
                  type="search"
                  value={searchQuery}
                />
                <select
                  aria-label="Filter parcels by status"
                  className="compact-select"
                  onChange={(event) => setStatusFilter(event.target.value)}
                  value={statusFilter}
                >
                  {FILTERS.map((filter) => (
                    <option key={filter} value={filter}>{filter === 'all' ? 'All' : filter}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredParcels.length === 0 ? (
              <section className="empty-state agent-placeholder">
                <span className="empty-icon">✳</span>
                <h3>No matching shipments</h3>
                <p>Adjust your search query or status filter to view parcels.</p>
              </section>
            ) : (
              <div className="parcel-grid">
                {filteredParcels.map((parcel) => {
                  const nextStatus = getNextStatus(parcel.status);
                  const statusColor = STATUS_COLORS[parcel.status] || 'grey';
                  const stepIndex = STATUS_FLOW.indexOf(parcel.status);
                  return (
                    <article className="parcel-card" key={parcel._id}>
                      <div className="parcel-card-heading">
                        <div>
                          <span className="eyebrow">TRACKING ID</span>
                          <h3>{parcel.trackingId}</h3>
                        </div>
                        <span className={`status-pill status-${statusColor}`}>{parcel.status}</span>
                      </div>

                      {parcel.status !== 'cancelled' ? (
                        <div aria-label="Delivery progress" className="journey-track">
                          {STATUS_FLOW.map((step, index) => (
                            <span
                              className={`journey-step${stepIndex >= index ? ' is-complete' : ''}${stepIndex === index ? ' is-current' : ''}`}
                              key={step}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="journey-cancelled">Shipment cancelled</div>
                      )}

                      <div className="parcel-details">
                        <p><span>Customer</span><strong>{parcel.customerId?.name || 'Customer'}</strong></p>
                        <p><span>Destination</span><strong>{parcel.destinationCity}</strong></p>
                        <p><span>Origin hub</span><strong>{parcel.originHubId?.city || '—'}</strong></p>
                        <p><span>Weight / Fee</span><strong>{parcel.weightKg} kg · ₹{parcel.charge}</strong></p>
                      </div>

                      <div className="parcel-card-footer">
                        {parcel.serviceType === 'express' ? <span className="express-tag">EXPRESS</span> : <span />}
                        {nextStatus ? (
                          <button
                            className="button button-primary button-sm"
                            disabled={updatingParcelId === parcel._id}
                            onClick={() => handleAdvanceStatus(parcel)}
                            type="button"
                          >
                            {updatingParcelId === parcel._id ? 'Updating…' : `Mark ${nextStatus}`}
                          </button>
                        ) : (
                          <span className="terminal-label">{parcel.status === 'delivered' ? 'Completed' : 'Closed'}</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="hub-ops-heading" className="agent-section">
            <div className="section-toolbar">
              <div>
                <h2 id="hub-ops-heading">Hub operations</h2>
                <p className="muted-inline">
                  Toggle hub availability. Updates invalidate the cached hub list automatically.
                  {hubCacheHeader && <span className="cache-badge">Last GET: X-Cache {hubCacheHeader}</span>}
                </p>
              </div>
            </div>
            <div className="hub-list">
              {hubs.map((hub) => (
                <article className="hub-row" key={hub._id}>
                  <div>
                    <h3>{hub.name}</h3>
                    <p>{hub.city} · Pincode {hub.pincode}</p>
                  </div>
                  <div className="hub-row-actions">
                    <span className={`status-pill ${hub.isOperational ? 'status-green' : 'status-grey'}`}>
                      {hub.isOperational ? 'Operational' : 'Offline'}
                    </span>
                    <button
                      className="button button-quiet button-sm"
                      disabled={togglingHubId === hub._id}
                      onClick={() => handleToggleHub(hub)}
                      type="button"
                    >
                      {togglingHubId === hub._id
                        ? 'Saving…'
                        : hub.isOperational
                          ? 'Set offline'
                          : 'Set operational'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
