const express = require('express');
const authRoutes = require('./authRoutes');
const healthRoutes = require('./healthRoutes');
const usersRoutes = require('./usersRoutes');
const carsRoutes = require('./carsRoutes');
const publicCarsRoutes = require('./publicCarsRoutes');
const rolesRoutes = require('./rolesRoutes');
const leadsRoutes = require('./leadsRoutes');
const contactSubmissionsRoutes = require('./contactSubmissionsRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/cars', carsRoutes);
router.use('/roles', rolesRoutes);
router.use('/leads', leadsRoutes);
router.use('/contact-submissions', contactSubmissionsRoutes);
router.use('/public', publicCarsRoutes);

module.exports = router;