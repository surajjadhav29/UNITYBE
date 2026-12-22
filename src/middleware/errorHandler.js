function errorHandler(err, req, res, _next) {
  if (err?.name === 'MulterError') {
    res.status(400).json({ ok: false, message: err.message });
    return;
  }
  if (err?.message === 'Only image files are allowed.') {
    res.status(400).json({ ok: false, message: err.message });
    return;
  }
  if (err?.name === 'ValidationError') {
    res.status(400).json({ ok: false, message: err.message });
    return;
  }
  if (err?.code === 11000) {
    res.status(409).json({ ok: false, message: 'Duplicate value.' });
    return;
  }

  console.error('[error]', err);
  const status = err.statusCode ?? 500;
  res.status(status).json({
    ok: false,
    message: status === 500 ? 'Internal server error.' : err.message,
  });
}

module.exports = { errorHandler };