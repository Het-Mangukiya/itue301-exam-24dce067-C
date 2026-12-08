const STATUS_COLORS = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const statusColor = STATUS_COLORS[status] || 'grey';

  return (
    <article className="parcel-card">
      <div className="parcel-card-heading">
        <div>
          <span className="eyebrow">TRACKING ID</span>
          <h3>{trackingId}</h3>
        </div>
        <span className={`status-pill status-${statusColor}`}>{status}</span>
      </div>
      <div className="parcel-details">
        <p><span>Destination</span><strong>{destinationCity}</strong></p>
        <p><span>Weight</span><strong>{weightKg} kg</strong></p>
        <p><span>Service</span><strong>{serviceType}</strong></p>
        <p><span>Charge</span><strong>₹{charge}</strong></p>
      </div>
      <div className="parcel-card-footer">
        {serviceType === 'express' ? <span className="express-tag">EXPRESS</span> : <span />}
        {status === 'booked' && (
          <button className="button button-danger" onClick={() => onCancel?.(trackingId)} type="button">
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
