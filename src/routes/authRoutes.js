const express = require('express');
const { login, register, me } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { requireModule } = require('../middleware/moduleAccess');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.post('/login', asyncHandler(login));
router.post('/register', authenticate, requireModule('users'), asyncHandler(register));
router.get('/me', authenticate, asyncHandler(me));

module.exports = router;