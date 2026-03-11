import { Router } from 'express';
import {
  createPersonero,
  getPersoneros,
  getByDni,
  validateDni,
  lookupDni,
  getPersonero,
  updatePersonero,
  getPersoneroStats,
} from '../controllers/personeroController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Public routes (registration)
router.post('/', createPersonero);
router.post('/validate-dni', validateDni);
router.post('/lookup-dni', lookupDni);

// Protected routes
router.get('/', protect, getPersoneros);
router.get('/stats/summary', protect, getPersoneroStats);
router.get('/by-dni/:dni', protect, getByDni);
router.get('/:id', protect, getPersonero);
router.put('/:id', protect, updatePersonero);

export default router;
