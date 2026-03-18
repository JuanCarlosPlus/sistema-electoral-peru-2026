import { Router } from 'express';
import { listInvitaciones, createInvitacion, statsInvitaciones, checkPreRegistro, marcarRegistrado } from '../controllers/invitacionController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, listInvitaciones);
router.post('/', protect, createInvitacion);
router.get('/stats', protect, statsInvitaciones);
router.get('/check/:dni', checkPreRegistro);           // p\u00fablico - usado en registro
router.put('/marcar-registrado/:dni', marcarRegistrado); // p\u00fablico - al completar registro

export default router;
