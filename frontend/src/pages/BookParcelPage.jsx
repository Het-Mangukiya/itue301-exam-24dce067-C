import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [trackingId, setTrackingId] = useState('');

  const estimate = useMemo(
    () => Math.round((50 + 20 * (Number(weightKg) || 0)) * (serviceType === 'express' ? 1.5 : 1)),
    [weightKg, serviceType],
  );

  useEffect(() => {
    let active = true;
    apiRequest('/hubs')
      .then(({ hubs: result }) => {
        if (!active) return;
        const operational = result.filter((hub) => hub.isOperational);
        setHubs(operational);
        setOriginHubId(operational[0]?._id || '');
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingHubs(false);
      });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setTrackingId('');
    setSubmitting(true);
    try {
      const result = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });
      setTrackingId(result.parcel.trackingId);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><span className="eyebrow">NEW SHIPMENT</span><h1>Book a parcel</h1></div>
        <p>Tell us where it's going. We'll take it from here.</p>
      </div>
      <section className="form-panel booking-panel">
        <form className="stack-form" onSubmit={handleSubmit}>
          <label>Origin hub
            <select disabled={loadingHubs || hubs.length === 0} onChange={(event) => setOriginHubId(event.target.value)} required value={originHubId}>
              {loadingHubs && <option value="">Loading hubs…</option>}
              {!loadingHubs && hubs.length === 0 && <option value="">No operational hubs</option>}
              {hubs.map((hub) => <option key={hub._id} value={hub._id}>{hub.name} · {hub.city}</option>)}
            </select>
          </label>
          <label>Destination city<input onChange={(event) => setDestinationCity(event.target.value)} placeholder="e.g. Rajkot" required value={destinationCity} /></label>
          <div className="form-row">
            <label>Weight (kg)<input max="30" min="0.1" onChange={(event) => setWeightKg(event.target.value)} required step="0.1" type="number" value={weightKg} /></label>
            <label>Service type
              <select onChange={(event) => setServiceType(event.target.value)} value={serviceType}>
                <option value="standard">Standard</option>
                <option value="express">Express</option>
              </select>
            </label>
          </div>
          <div className="estimate-box"><span>Estimated charge</span><strong>₹{estimate}</strong></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {trackingId && <p className="success-message" role="status">Parcel booked! Tracking ID: <strong>{trackingId}</strong></p>}
          <button className="button button-primary button-wide" disabled={submitting || loadingHubs || hubs.length === 0} type="submit">
            {submitting ? 'Booking…' : 'Book parcel'}
          </button>
        </form>
      </section>
    </main>
  );
}
