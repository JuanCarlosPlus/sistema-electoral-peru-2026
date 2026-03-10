import { Router } from 'express';
import {
  autoAssign,
  assign,
  confirm,
  unassign,
  getAssignmentLog,
} from '../controllers/assignmentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.post('/auto-assign', protect, authorize('admin'), autoAssign);
router.post('/assign', protect, assign);
router.post('/confirm/:mesa', protect, confirm);
router.post('/unassign/:mesa', protect, authorize('admin'), unassign);
router.get('/log', protect, getAssignmentLog);

export default router;
