const express = require('express');
const {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/usersController');
const { authenticate } = require('../middleware/auth');
const { requireAnyModule, requireModule } = require('../middleware/moduleAccess');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.use(authenticate);

router.get('/', requireAnyModule('users', 'team'), asyncHandler(listUsers));
router.get('/:id', requireAnyModule('users', 'team'), asyncHandler(getUser));
router.post('/', requireModule('users'), asyncHandler(createUser));
router.put('/:id', requireModule('users'), asyncHandler(updateUser));
router.delete('/:id', requireModule('users'), asyncHandler(deleteUser));

module.exports = router;