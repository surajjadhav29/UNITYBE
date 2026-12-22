const express = require('express');
const {
  listLeads,
  getLeadMeta,
  getLead,
  createLead,
  patchLead,
  updateKanbanStage,
  deleteLead,
  bulkDeleteLeads,
  bulkAssignLeads,
  bulkStatusLeads,
  exportLeadsCsv,
  importLeadsCsv,
  logContact,
  scheduleFollowUp,
  patchFollowUp,
  listActivities,
} = require('../controllers/leadsController');
const { authenticate } = require('../middleware/auth');
const { requireModule } = require('../middleware/moduleAccess');
const { asyncHandler } = require('../utils/asyncHandler');
const { uploadCsv } = require('../middleware/uploadCsv');

const router = express.Router();

router.use(authenticate);
router.use(requireModule('leads'));

router.get('/meta', asyncHandler(getLeadMeta));
router.get('/export', asyncHandler(exportLeadsCsv));
router.post('/import', uploadCsv.single('file'), asyncHandler(importLeadsCsv));
router.post('/bulk-assign', asyncHandler(bulkAssignLeads));
router.post('/bulk-status', asyncHandler(bulkStatusLeads));
router.delete('/bulk', asyncHandler(bulkDeleteLeads));

router.get('/', asyncHandler(listLeads));
router.post('/', asyncHandler(createLead));

router.get('/:id/activities', asyncHandler(listActivities));
router.post('/:id/contact-log', asyncHandler(logContact));
router.post('/:id/follow-ups', asyncHandler(scheduleFollowUp));
router.patch('/:id/follow-ups/:followUpId', asyncHandler(patchFollowUp));
router.patch('/:id/status', asyncHandler(updateKanbanStage));
router.patch('/:id/stage', asyncHandler(updateKanbanStage));

router.get('/:id', asyncHandler(getLead));
router.patch('/:id', asyncHandler(patchLead));
router.delete('/:id', asyncHandler(deleteLead));

module.exports = router;