const express = require('express');
const {
  listCars,
  getCar,
  createCar,
  updateCar,
  deleteCar,
  toggleWebsite,
  uploadCarImagesOnly,
} = require('../controllers/carsController');
const { authenticate } = require('../middleware/auth');
const { requireModule } = require('../middleware/moduleAccess');
const { asyncHandler } = require('../utils/asyncHandler');
const { uploadCarImages } = require('../middleware/uploadCarImages');

const router = express.Router();

router.use(authenticate);

router.get('/', requireModule('stock_vehicle'), asyncHandler(listCars));
router.post(
  '/upload-images',
  requireModule('stock_vehicle'),
  uploadCarImages.array('images', 12),
  asyncHandler(uploadCarImagesOnly),
);
router.post(
  '/',
  requireModule('stock_vehicle'),
  uploadCarImages.array('images', 12),
  asyncHandler(createCar),
);
router.patch('/:id/toggle-website', requireModule('stock_vehicle'), asyncHandler(toggleWebsite));
router.get('/:id', requireModule('stock_vehicle'), asyncHandler(getCar));
router.put(
  '/:id',
  requireModule('stock_vehicle'),
  uploadCarImages.array('images', 12),
  asyncHandler(updateCar),
);
router.delete('/:id', requireModule('stock_vehicle'), asyncHandler(deleteCar));

module.exports = router;