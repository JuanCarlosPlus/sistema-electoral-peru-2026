import { Router } from 'express';
import {
  listInvitaciones, createInvitacion, statsInvitaciones,
  checkPreRegistro, marcarRegistrado,
  getCola, marcarEnviado, marcarError, procesarRespuesta,
} from '../controllers/invitacionController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Dashboard (requieren login JWT)
router.get('/',      protect, listInvitaciones);
router.post('/',     protect, createInvitacion);
router.get('/stats', protect, statsInvitaciones);

// Publicos - flujo de registro
router.get('/check/:dni',             checkPreRegistro);
router.put('/marcar-registrado/:dni', marcarRegistrado);

// Worker WhatsApp (autenticados con x-worker-token, no JWT)
router.get('/cola',            getCola);
router.patch('/:id/enviado',   marcarEnviado);
router.patch('/:id/error',     marcarError);
router.post('/whatsapp-reply', procesarRespuesta);

export default router;
