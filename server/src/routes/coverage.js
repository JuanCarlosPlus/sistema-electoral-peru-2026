import { Router } from 'express';
import {
  national,
  departments,
  department,
  province,
  district,
  local,
} from '../controllers/coverageController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/national', protect, national);
router.get('/departments', protect, departments);
router.get('/department/:code', protect, department);
router.get('/province/:code', protect, province);
router.get('/district/:ubigeo', protect, district);
router.get('/local/:ubigeo/:idLocal', protect, local);

export default router;
