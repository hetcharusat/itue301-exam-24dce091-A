module.exports = function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType = 'standard', originHubId } = req.body;
  if (typeof destinationCity !== 'string' || !destinationCity.trim() || destinationCity.trim().length > 100 ||
      typeof weightKg !== 'number' || !Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 30 ||
      !['standard','express'].includes(serviceType) || typeof originHubId !== 'string' || !/^[a-f\d]{24}$/i.test(originHubId)) {
    return res.status(400).json({ success: false, message: 'Choose a valid hub, destination, weight (0.1-30 kg) and service type.' });
  }
  next();
};
