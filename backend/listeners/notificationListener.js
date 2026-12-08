const parcelEvents = require('../events/parcelEvents');
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId}`);
    await new Promise(resolve => setTimeout(resolve, 2000));
    // Simulated provider: no message is sent to an external service.
    if (!destinationCity || !email) throw new Error('Missing notification details');
    console.log(`[NOTIFY] done ${new Date().toISOString()} ${trackingId}`);
  } catch (error) { console.error(`[NOTIFY] error ${trackingId}: ${error.message}`); }
});
