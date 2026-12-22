const multer = require('multer');

const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const ok =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (!ok) {
      cb(new Error('Only CSV files are allowed.'));
      return;
    }
    cb(null, true);
  },
});

module.exports = { uploadCsv };