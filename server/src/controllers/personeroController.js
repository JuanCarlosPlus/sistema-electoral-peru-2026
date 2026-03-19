import Personero from '../models/Personero.js';
import Invitacion from '../models/Invitacion.js';

// POST /api/v1/personeros  (registro público)
export async function createPersonero(req, res, next) {
  try {
    const {
      dni, nombres, apellidoPaterno, apellidoMaterno,
      telefono, correo, region, provincia, distrito, ubigeo,
      grupoVotacion, referente, afiliado, experiencia,
    } = req.body;

    if (!dni || !/^\d{8}$/.test(dni)) {
      return res.status(400).json({ error: 'El DNI debe tener exactamente 8 dígitos numéricos' });
    }

    const existing = await Personero.findOne({ dni });
    if (existing) {
      return res.status(400).json({ error: 'DNI ya registrado', personero: existing });
    }

    const personero = await Personero.create({
      dni, nombres, apellidoPaterno, apellidoMaterno,
      telefono, correo, region, provincia, distrito, ubigeo,
      grupoVotacion, referente,
      afiliado: !!afiliado,
      experiencia: !!experiencia,
      source: 'registration',
    });

    // Marcar pre-registro si existía invitación
    await Invitacion.findOneAndUpdate({ dni }, { seRegistro: true, fechaRegistro: new Date() });

    res.status(201).json(personero);
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/personeros/registro-asistido  (coordinador registra por alguien sin smartphone)
export async function registroAsistido(req, res, next) {
  try {
    const {
      dni, nombres, apellidoPaterno, apellidoMaterno,
      telefono, correo, region, provincia, distrito, ubigeo,
      grupoVotacion, referente, afiliado, experiencia, esForaneo,
    } = req.body;

    if (!dni || !/^\d{8}$/.test(dni)) {
      return res.status(400).json({ error: 'El DNI debe tener exactamente 8 dígitos numéricos' });
    }
    if (!nombres || !apellidoPaterno) {
      return res.status(400).json({ error: 'Nombres y apellido paterno son requeridos' });
    }

    const existing = await Personero.findOne({ dni });
    if (existing) {
      return res.status(400).json({ error: 'DNI ya registrado', personero: existing });
    }

    const coordinadorNombre = req.user?.name || req.user?.email || 'Coordinador';

    const personero = await Personero.create({
      dni, nombres, apellidoPaterno, apellidoMaterno,
      telefono, correo, region, provincia, distrito, ubigeo,
      grupoVotacion, referente,
      afiliado: !!afiliado,
      experiencia: !!experiencia,
      esForaneo: !!esForaneo,
      registradoAsistido: true,
      registradoPor: coordinadorNombre,
      source: 'asistido',
    });

    await Invitacion.findOneAndUpdate({ dni }, { seRegistro: true, fechaRegistro: new Date() });

    res.status(201).json(personero);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros
export async function getPersoneros(req, res, next) {
  try {
    const { page = 1, limit = 50, status, region, search, confirmacion, localId } = req.query;

    const filter = { active: true };
    if (status) filter.assignmentStatus = status;
    if (region) filter.region = new RegExp(region, 'i');
    if (confirmacion) filter.confirmacionReal = confirmacion;
    if (localId) filter.assignedLocalId = localId;
    if (search) {
      filter.$or = [
        { dni: new RegExp(search, 'i') },
        { nombres: new RegExp(search, 'i') },
        { apellidoPaterno: new RegExp(search, 'i') },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [personeros, total] = await Promise.all([
      Personero.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Personero.countDocuments(filter),
    ]);

    res.json({
      personeros,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros/by-dni/:dni
export async function getByDni(req, res, next) {
  try {
    const personero = await Personero.findOne({ dni: req.params.dni }).lean();
    if (!personero) return res.status(404).json({ error: 'Personero not found' });
    res.json(personero);
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/personeros/validate-dni
export async function validateDni(req, res, next) {
  try {
    const { dni } = req.body;
    if (!dni || !/^\d{8}$/.test(dni)) {
      return res.status(400).json({ valid: false, error: 'El DNI debe tener exactamente 8 dígitos numéricos' });
    }
    const existing = await Personero.findOne({ dni }).lean();
    res.json({ valid: true, exists: !!existing, personero: existing || null });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros/:id
export async function getPersonero(req, res, next) {
  try {
    const personero = await Personero.findById(req.params.id).lean();
    if (!personero) return res.status(404).json({ error: 'Personero not found' });
    res.json(personero);
  } catch (error) {
    next(error);
  }
}

// PUT /api/v1/personeros/:id
export async function updatePersonero(req, res, next) {
  try {
    const personero = await Personero.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!personero) return res.status(404).json({ error: 'Personero not found' });
    res.json(personero);
  } catch (error) {
    next(error);
  }
}

// PUT /api/v1/personeros/:id/confirmacion — actualizar estado de confirmacion real + notas
export async function updateConfirmacion(req, res, next) {
  try {
    const { confirmacionReal, notas } = req.body;
    const update = {};

    if (confirmacionReal) {
      const validos = ['pendiente', 'confirmado', 'no_responde', 'cancelado'];
      if (!validos.includes(confirmacionReal)) {
        return res.status(400).json({ error: 'Estado de confirmacion inválido' });
      }
      update.confirmacionReal = confirmacionReal;
      if (confirmacionReal === 'confirmado') update.fechaConfirmacion = new Date();
      if (confirmacionReal === 'cancelado') update.fechaConfirmacion = null;
    }
    if (notas !== undefined) update.notas = notas;

    const personero = await Personero.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!personero) return res.status(404).json({ error: 'Personero not found' });
    res.json(personero);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros/export-local?ubigeo=xxx&localId=xxx
// Datos para imprimir lista por local (PDF o papel)
export async function exportByLocal(req, res, next) {
  try {
    const { ubigeo, localId } = req.query;
    if (!ubigeo || !localId) {
      return res.status(400).json({ error: 'ubigeo y localId son requeridos' });
    }

    const personeros = await Personero.find({ assignedLocalId: localId, active: true })
      .sort({ apellidoPaterno: 1, apellidoMaterno: 1, nombres: 1 })
      .lean();

    const resumen = {
      total: personeros.length,
      confirmados:  personeros.filter(p => p.confirmacionReal === 'confirmado').length,
      pendientes:   personeros.filter(p => p.confirmacionReal === 'pendiente').length,
      no_responde:  personeros.filter(p => p.confirmacionReal === 'no_responde').length,
      cancelados:   personeros.filter(p => p.confirmacionReal === 'cancelado').length,
      reservas:     personeros.filter(p => p.assignmentStatus === 'reserva').length,
      asignados:    personeros.filter(p => p.assignmentStatus === 'asignado').length,
    };

    res.json({ personeros, resumen, localId, ubigeo, generadoEn: new Date() });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros/stats/summary
export async function getPersoneroStats(req, res, next) {
  try {
    const [byStatus, byConfirmacion] = await Promise.all([
      Personero.aggregate([
        { $match: { active: true } },
        { $group: { _id: '$assignmentStatus', count: { $sum: 1 } } },
      ]),
      Personero.aggregate([
        { $match: { active: true } },
        { $group: { _id: '$confirmacionReal', count: { $sum: 1 } } },
      ]),
    ]);

    const result = { total: 0, pendiente: 0, asignado: 0, reserva: 0, confirmado: 0 };
    byStatus.forEach(s => { result[s._id] = s.count; result.total += s.count; });

    const confirmacion = { pendiente: 0, confirmado: 0, no_responde: 0, cancelado: 0 };
    byConfirmacion.forEach(s => { if (s._id) confirmacion[s._id] = s.count; });

    res.json({ ...result, confirmacion });
  } catch (error) {
    next(error);
  }
}
