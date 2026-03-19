import { Router } from 'express';
import {
  createPersonero,
  registroAsistido,
  getPersoneros,
  getByDni,
  validateDni,
  getPersonero,
  updatePersonero,
  updateConfirmacion,
  exportByLocal,
  getPersoneroStats,
} from '../controllers/personeroController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

// Rutas públicas (registro web)
router.post('/', createPersonero);
router.post('/validate-dni', validateDni);

// Registro asistido (coordinador registra por alguien sin smartphone)
router.post('/registro-asistido', protect, authorize('admin', 'supervisor'), registroAsistido);

// Rutas protegidas - orden importa: rutas específicas antes de /:id
router.get('/stats/summary', protect, getPersoneroStats);
router.get('/export-local', protect, exportByLocal);
router.get('/by-dni/:dni', protect, getByDni);
router.get('/', protect, getPersoneros);
router.get('/:id', protect, getPersonero);
router.put('/:id/confirmacion', protect, updateConfirmacion);
router.put('/:id', protect, updatePersonero);

export default router;
