import {
  autoAssignAll,
  manualAssign,
  forzarAsignacion,
  confirmMesa,
  unassignMesa,
} from '../services/assignmentService.js';
import Assignment from '../models/Assignment.js';

// POST /api/v1/assignments/auto-assign
export async function autoAssign(req, res, next) {
  try {
    const stats = await autoAssignAll(req.user.id);
    res.json({ message: 'Auto-asignación completada', stats });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/assignments/assign
export async function assign(req, res, next) {
  try {
    const { personeroId, mesa } = req.body;
    if (!personeroId || !mesa) {
      return res.status(400).json({ error: 'personeroId y mesa son requeridos' });
    }
    const result = await manualAssign(personeroId, mesa, req.user.id);
    res.json({ message: 'Asignación exitosa', ...result });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/assignments/forzar
// Asignación forzada por coordinador: sin restricciones geográficas,
// puede desplazar al personero actual a reserva. Requiere motivo.
export async function forzar(req, res, next) {
  try {
    const { personeroId, mesa, motivo } = req.body;
    if (!personeroId || !mesa) {
      return res.status(400).json({ error: 'personeroId y mesa son requeridos' });
    }
    if (!motivo || motivo.trim().length < 5) {
      return res.status(400).json({ error: 'Se requiere un motivo válido para la asignación forzada' });
    }
    const result = await forzarAsignacion(personeroId, mesa, req.user.id, motivo);
    res.json({ message: 'Asignación forzada exitosa', ...result });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/assignments/confirm/:mesa
export async function confirm(req, res, next) {
  try {
    const result = await confirmMesa(req.params.mesa, req.user.id);
    res.json({ message: 'Mesa confirmada', ...result });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/assignments/unassign/:mesa
export async function unassign(req, res, next) {
  try {
    const result = await unassignMesa(req.params.mesa, req.user.id);
    res.json({ message: 'Mesa desasignada', ...result });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/assignments/log
export async function getAssignmentLog(req, res, next) {
  try {
    const { page = 1, limit = 50, action } = req.query;
    const filter = {};
    if (action) filter.action = action;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      Assignment.find(filter)
        .populate('personeroId', 'dni nombres apellidoPaterno')
        .populate('performedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Assignment.countDocuments(filter),
    ]);

    res.json({
      logs,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    next(error);
  }
}
