const fs = require('fs');
const path = require('path');
const multer = require('multer');

const MAX_FILES = 12;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const VERCEL_UPLOAD_DIR = path.join('/tmp', 'uploads', 'cars');

function getUploadDir() {
  if (process.env.VERCEL) {
    return VERCEL_UPLOAD_DIR;
  }
  return path.join(__dirname, '..', '..', 'uploads', 'cars');
}

function ensureUploadDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    try {
      const dir = getUploadDir();
      ensureUploadDir(dir);
      cb(null, dir);
    } catch (err) {
      cb(err);
    }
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

module.exports = { uploadCarImages, imageUrlsFromFiles, getUploadDir };