import { Router } from 'express';
import { listParametros, getParametro, createParametro, updateParametro, seedParametros } from '../controllers/parametroController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, listParametros);
router.get('/:clave', protect, getParametro);
router.post('/', protect, authorize('admin'), createParametro);
router.put('/:clave', protect, authorize('admin'), updateParametro);
router.post('/seed', protect, authorize('admin'), seedParametros);

export default router;
