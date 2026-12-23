const express = require('express');
const { listPublicCars, getPublicCar } = require('../controllers/publicCarsController');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.get('/cars', asyncHandler(listPublicCars));
router.get('/cars/:id', asyncHandler(getPublicCar));

module.exports = router;