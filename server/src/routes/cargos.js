import { Router } from 'express';
import { listCargos, createCargo, updateCargo, deleteCargo, seedCargos } from '../controllers/cargoController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, listCargos);
router.post('/', protect, authorize('admin'), createCargo);
router.put('/:id', protect, authorize('admin'), updateCargo);
router.delete('/:id', protect, authorize('admin'), deleteCargo);
router.post('/seed', protect, authorize('admin'), seedCargos);

export default router;
