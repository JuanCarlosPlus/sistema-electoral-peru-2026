import { Router } from 'express';
import {
  getLocales,
  getLocalesByDistrict,
  getLocal,
  getLocalByKeys,
} from '../controllers/localController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, getLocales);
router.get('/by-district/:ubigeo', protect, getLocalesByDistrict);
router.get('/by-keys/:ubigeo/:idLocal', protect, getLocalByKeys);
router.get('/:id', protect, getLocal);

export default router;
