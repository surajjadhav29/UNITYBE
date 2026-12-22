const express = require('express');
const {
  listRoles,
  getRole,
  createRole,
  updateRole,
  deleteRole,
} = require('../controllers/rolesController');
const { authenticate } = require('../middleware/auth');
const { requireModule } = require('../middleware/moduleAccess');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.use(authenticate, requireModule('users'));

router.get('/', asyncHandler(listRoles));
router.get('/:id', asyncHandler(getRole));
router.post('/', asyncHandler(createRole));
router.put('/:id', asyncHandler(updateRole));
router.delete('/:id', asyncHandler(deleteRole));

module.exports = router;