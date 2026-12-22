const express = require('express');
const { listPublicCars } = require('../controllers/publicCarsController');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.get('/cars', asyncHandler(listPublicCars));

module.exports = router;