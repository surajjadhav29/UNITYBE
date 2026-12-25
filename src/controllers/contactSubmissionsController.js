const { ContactSubmission, toPublicContactSubmission } = require('../models/ContactSubmission');
const { parsePagination, paginationMeta } = require('../utils/pagination');

async function listContactSubmissions(req, res) {
  const { page, limit, skip } = parsePagination(req.query);

  const [total, rows] = await Promise.all([
    ContactSubmission.countDocuments({}),
    ContactSubmission.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  res.json({
    ok: true,
    submissions: rows.map(toPublicContactSubmission),
    pagination: paginationMeta(page, limit, total),
  });
}

module.exports = { listContactSubmissions };