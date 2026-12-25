const express = require('express');
const { listPublicCars, getPublicCar } = require('../controllers/publicCarsController');
const { submitPublicContact } = require('../controllers/publicContactController');
const { submitPublicSellLead } = require('../controllers/publicLeadsController');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.get('/cars', asyncHandler(listPublicCars));
router.get('/cars/:id', asyncHandler(getPublicCar));
router.post('/contact', asyncHandler(submitPublicContact));
router.post('/sell-lead', asyncHandler(submitPublicSellLead));

module.exports = router;