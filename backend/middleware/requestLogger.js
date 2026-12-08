module.exports = function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  const requestPath = req.originalUrl.split('?')[0];
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.method}] [${requestPath}] [${res.statusCode}] [${ms.toFixed(2)} ms]`);
  });
  next();
};
