import { useState } from 'react';

const STATUS_COLORS = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

const JOURNEY_STEPS = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHub,
  createdAt,
  cancelling = false,
}) {
  const [copied, setCopied] = useState(false);
  const statusColor = STATUS_COLORS[status] || 'grey';
  const stepIndex = JOURNEY_STEPS.indexOf(status);
  const originLabel = originHub?.name ? `${originHub.name} · ${originHub.city}` : null;
  const bookedDate = createdAt
    ? new Date(createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  function handleCopy() {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(trackingId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }).catch(() => {});
  }

  return (
    <article className="parcel-card">
      <div className="parcel-card-heading">
        <div>
          <span className="eyebrow">TRACKING ID</span>
          <div className="tracking-row">
            <h3>{trackingId}</h3>
            <button
              aria-label={`Copy tracking ID ${trackingId}`}
              className="copy-chip"
              onClick={handleCopy}
              title="Copy tracking ID"
              type="button"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
        <span className={`status-pill status-${statusColor}`}>{status}</span>
      </div>

      {status !== 'cancelled' ? (
        <div aria-label="Delivery progress" className="journey-track">
          {JOURNEY_STEPS.map((step, index) => (
            <span
              className={`journey-step${stepIndex >= index ? ' is-complete' : ''}${stepIndex === index ? ' is-current' : ''}`}
              key={step}
              title={step}
            />
          ))}
        </div>
      ) : (
        <div className="journey-cancelled">Shipment cancelled</div>
      )}

      <div className="parcel-details">
        <p><span>Destination</span><strong>{destinationCity}</strong></p>
        <p><span>Weight</span><strong>{weightKg} kg</strong></p>
        <p><span>Service</span><strong>{serviceType}</strong></p>
        <p><span>Charge</span><strong>₹{charge}</strong></p>
        {originLabel && <p className="detail-span"><span>Origin hub</span><strong>{originLabel}</strong></p>}
        {bookedDate && <p className="detail-span"><span>Booked on</span><strong>{bookedDate}</strong></p>}
      </div>

      <div className="parcel-card-footer">
        {serviceType === 'express' ? <span className="express-tag">EXPRESS</span> : <span />}
        {status === 'booked' && (
          <button
            className="button button-danger"
            disabled={cancelling}
            onClick={() => onCancel?.(trackingId)}
            type="button"
          >
            {cancelling ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}
