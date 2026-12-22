async function getHealth(_req, res) {
  res.json({ ok: true, service: 'unitybe' });
}

module.exports = { getHealth };