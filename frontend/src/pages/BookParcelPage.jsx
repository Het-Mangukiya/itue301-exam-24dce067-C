import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

const POPULAR_CITIES = ['Ahmedabad', 'Surat', 'Rajkot', 'Vadodara', 'Mumbai', 'Pune'];

export default function BookParcelPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const parsedWeight = Number(weightKg);
  const safeWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
  const baseSubtotal = 50 + 20 * safeWeight;
  const estimate = Math.round(baseSubtotal * (serviceType === 'express' ? 1.5 : 1));

  const operationalHubs = useMemo(() => hubs.filter((hub) => hub.isOperational), [hubs]);
  const selectedHub = useMemo(() => hubs.find((hub) => hub._id === originHubId), [hubs, originHubId]);

  useEffect(() => {
    let active = true;
    apiRequest('/hubs')
      .then(({ hubs: result }) => {
        if (!active) return;
        setHubs(result);
        const firstOperational = result.find((hub) => hub.isOperational);
        setOriginHubId(firstOperational?._id || '');
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingHubs(false);
      });
    return () => { active = false; };
  }, []);

  if (role === 'agent') return <Navigate to="/agent" replace />;

  function handleCopyTracking() {
    if (!bookedParcel || !navigator.clipboard) return;
    navigator.clipboard.writeText(bookedParcel.trackingId).then(() => {
      setCopiedTracking(true);
      setTimeout(() => setCopiedTracking(false), 1600);
    }).catch(() => {});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBookedParcel(null);

    if (!originHubId) {
      setError('Please select an operational origin hub.');
      return;
    }
    if (destinationCity.trim().length < 2) {
      setError('Please enter a valid destination city (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
      setError('Weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: JSON.stringify({
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType,
        }),
      });
      setBookedParcel(result.parcel);
      setDestinationCity('');
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
      } else {
        setError(requestError.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <span className="eyebrow">NEW SHIPMENT</span>
          <h1>Book a parcel</h1>
        </div>
        <p>Choose an operational dispatch hub, set weight and speed, and get an instant confirmed tracking ID.</p>
      </div>

      <div className="booking-grid">
        <section className="form-panel">
          <form className="stack-form" noValidate onSubmit={handleSubmit}>
            <label>
              Origin hub
              <select
                disabled={loadingHubs || operationalHubs.length === 0}
                onChange={(event) => setOriginHubId(event.target.value)}
                required
                value={originHubId}
              >
                {loadingHubs && <option value="">Loading hubs…</option>}
                {!loadingHubs && operationalHubs.length === 0 && <option value="">No operational hubs available</option>}
                {hubs.map((hub) => (
                  <option disabled={!hub.isOperational} key={hub._id} value={hub._id}>
                    {hub.name} · {hub.city} ({hub.pincode}){hub.isOperational ? '' : ' — Offline'}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Destination city
              <input
                onChange={(event) => setDestinationCity(event.target.value)}
                placeholder="e.g. Rajkot"
                required
                type="text"
                value={destinationCity}
              />
            </label>
            <div aria-label="Suggested destination cities" className="city-chips">
              {POPULAR_CITIES.map((city) => (
                <button
                  className={`city-chip${destinationCity.trim().toLowerCase() === city.toLowerCase() ? ' is-selected' : ''}`}
                  key={city}
                  onClick={() => setDestinationCity(city)}
                  type="button"
                >
                  {city}
                </button>
              ))}
            </div>

            <div className="form-row">
              <label>
                Weight (kg)
                <input
                  max="30"
                  min="0.1"
                  onChange={(event) => setWeightKg(event.target.value)}
                  required
                  step="0.1"
                  type="number"
                  value={weightKg}
                />
              </label>
              <label>
                Service type
                <select onChange={(event) => setServiceType(event.target.value)} value={serviceType}>
                  <option value="standard">Standard (1.0×)</option>
                  <option value="express">Express (1.5× priority)</option>
                </select>
              </label>
            </div>

            <div className="weight-slider-wrap">
              <input
                aria-label="Adjust package weight slider"
                className="weight-slider"
                max="30"
                min="0.1"
                onChange={(event) => setWeightKg(event.target.value)}
                step="0.1"
                type="range"
                value={Math.min(30, Math.max(0.1, safeWeight || 0.1))}
              />
              <div className="weight-scale">
                <span>0.1 kg</span>
                <span>15 kg</span>
                <span>30 kg max</span>
              </div>
            </div>

            {error && <p className="form-error form-error-box" role="alert">{error}</p>}

            {bookedParcel && (
              <div className="success-message booking-success" role="status">
                <div>
                  <span className="eyebrow">DISPATCH CONFIRMED</span>
                  <p className="booked-id-line">
                    Tracking ID: <strong>{bookedParcel.trackingId}</strong>
                    <button className="copy-chip" onClick={handleCopyTracking} type="button">
                      {copiedTracking ? 'Copied' : 'Copy'}
                    </button>
                  </p>
                  <span>Confirmed server charge: ₹{bookedParcel.charge} · {bookedParcel.serviceType}</span>
                </div>
                <Link className="button button-primary button-sm" to="/my-parcels">Track shipment</Link>
              </div>
            )}

            <button
              className="button button-primary button-wide"
              disabled={submitting || loadingHubs || operationalHubs.length === 0}
              type="submit"
            >
              {submitting ? 'Booking shipment…' : `Confirm & book parcel · ₹${estimate}`}
            </button>
          </form>
        </section>

        <aside aria-label="Fare summary" className="summary-card">
          <span className="eyebrow">FARE SUMMARY</span>
          <h2>Quote breakdown</h2>

          <div className="summary-route">
            <div>
              <span>From</span>
              <strong>{selectedHub ? `${selectedHub.city} (${selectedHub.pincode})` : 'Select hub'}</strong>
            </div>
            <span className="route-arrow" aria-hidden="true">→</span>
            <div>
              <span>To</span>
              <strong>{destinationCity.trim() || 'Destination city'}</strong>
            </div>
          </div>

          <dl className="summary-rows">
            <div>
              <dt>Base handling fee</dt>
              <dd>₹50</dd>
            </div>
            <div>
              <dt>Weight charge ({safeWeight} kg × ₹20)</dt>
              <dd>₹{Math.round(20 * safeWeight)}</dd>
            </div>
            <div>
              <dt>Service speed</dt>
              <dd>{serviceType === 'express' ? 'Express (× 1.5)' : 'Standard (× 1.0)'}</dd>
            </div>
          </dl>

          <div className="estimate-box">
            <span>Estimated charge:</span>
            <strong>₹{estimate}</strong>
          </div>
          <p className="summary-footnote">Final charge is verified server-side at booking confirmation.</p>
        </aside>
      </div>
    </main>
  );
}
