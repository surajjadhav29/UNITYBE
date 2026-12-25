const express = require('express');
const { listContactSubmissions } = require('../controllers/contactSubmissionsController');
const { authenticate } = require('../middleware/auth');
const { requireModule } = require('../middleware/moduleAccess');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.use(authenticate);
router.use(requireModule('contact_us'));
router.get('/', asyncHandler(listContactSubmissions));

module.exports = router;