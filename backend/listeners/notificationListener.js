const parcelEvents = require('../events/parcelEvents');

function timestamp() {
  return new Date().toISOString();
}

parcelEvents.on('parcel-booked', async (notification = {}) => {
  try {
    const details = notification && typeof notification === 'object' ? notification : {};
    const { trackingId, destinationCity, email } = details;
    console.log(`[NOTIFY] start ${timestamp()} trackingId=${trackingId} destination=${destinationCity} email=${email}`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(`[NOTIFY] done ${timestamp()} trackingId=${trackingId}`);
  } catch (error) {
    console.error(`[NOTIFY] failed ${timestamp()} trackingId=${notification?.trackingId || 'unknown'}:`, error.message);
  }
});
