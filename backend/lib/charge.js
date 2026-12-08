module.exports = (weightKg, serviceType) => Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
