import { Router } from 'express';
import { loginDirectivo, listDirectivos, createDirectivo, getDirectivo, updateDirectivo, deleteDirectivo } from '../controllers/directivoController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.post('/login', loginDirectivo);
router.get('/', protect, listDirectivos);
router.post('/', protect, createDirectivo);
router.get('/:id', protect, getDirectivo);
router.put('/:id', protect, authorize('admin'), updateDirectivo);
router.delete('/:id', protect, authorize('admin'), deleteDirectivo);

export default router;
