const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'cars');
const MAX_FILES = 12;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename(_req, file, cb) {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safe}`);
  },
});

function imageFilter(_req, file, cb) {
  if (!file.mimetype.startsWith('image/')) {
    cb(new Error('Only image files are allowed.'));
    return;
  }
  cb(null, true);
}

const uploadCarImages = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES },
});

function imageUrlsFromFiles(files) {
  if (!files?.length) return [];
  return files.map((f) => `/uploads/cars/${f.filename}`);
}

module.exports = { uploadCarImages, imageUrlsFromFiles, UPLOAD_DIR };