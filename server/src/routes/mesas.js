import { Router } from 'express';
import {
  getMesas,
  getMesa,
  updateMesaStatus,
  getMesaStats,
} from '../controllers/mesaController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, getMesas);
router.get('/stats/summary', protect, getMesaStats);
router.get('/:mesa', protect, getMesa);
router.patch('/:mesa/status', protect, updateMesaStatus);

export default router;
