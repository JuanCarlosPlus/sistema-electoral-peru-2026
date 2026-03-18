import Personero from '../models/Personero.js';

// POST /api/v1/personeros  (public registration)
export async function createPersonero(req, res, next) {
  try {
    const {
      dni, nombres, apellidoPaterno, apellidoMaterno,
      telefono, correo, region, provincia, distrito, ubigeo,
      grupoVotacion, referente, afiliado, experiencia,
    } = req.body;

    // Check if already registered
    const existing = await Personero.findOne({ dni });
    if (existing) {
      return res.status(400).json({ error: 'DNI already registered', personero: existing });
    }

    const personero = await Personero.create({
      dni,
      nombres,
      apellidoPaterno,
      apellidoMaterno,
      telefono,
      correo,
      region,
      provincia,
      distrito,
      ubigeo,
      grupoVotacion,
      referente,
      afiliado: afiliado || false,
      experiencia: experiencia || false,
      source: 'registration',
    });

    res.status(201).json(personero);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros
export async function getPersoneros(req, res, next) {
  try {
    const {
      page = 1, limit = 50, status, region, search,
    } = req.query;

    const filter = {};
    if (status) filter.assignmentStatus = status;
    if (region) filter.region = new RegExp(region, 'i');
    if (search) {
      filter.$or = [
        { dni: new RegExp(search, 'i') },
        { nombres: new RegExp(search, 'i') },
        { apellidoPaterno: new RegExp(search, 'i') },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [personeros, total] = await Promise.all([
      Personero.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Personero.countDocuments(filter),
    ]);

    res.json({
      personeros,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros/by-dni/:dni
export async function getByDni(req, res, next) {
  try {
    const personero = await Personero.findOne({ dni: req.params.dni }).lean();
    if (!personero) {
      return res.status(404).json({ error: 'Personero not found' });
    }
    res.json(personero);
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/personeros/validate-dni
export async function validateDni(req, res, next) {
  try {
    const { dni } = req.body;
    if (!dni || dni.length !== 8) {
      return res.status(400).json({ error: 'DNI must be 8 digits' });
    }

    const existing = await Personero.findOne({ dni }).lean();
    res.json({
      exists: !!existing,
      personero: existing || null,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros/:id
export async function getPersonero(req, res, next) {
  try {
    const personero = await Personero.findById(req.params.id).lean();
    if (!personero) {
      return res.status(404).json({ error: 'Personero not found' });
    }
    res.json(personero);
  } catch (error) {
    next(error);
  }
}

// PUT /api/v1/personeros/:id
export async function updatePersonero(req, res, next) {
  try {
    const personero = await Personero.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!personero) {
      return res.status(404).json({ error: 'Personero not found' });
    }
    res.json(personero);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/personeros/stats/summary
export async function getPersoneroStats(req, res, next) {
  try {
    const stats = await Personero.aggregate([
      {
        $group: {
          _id: '$assignmentStatus',
          count: { $sum: 1 },
        },
      },
    ]);

    const result = {
      total: 0,
      pendiente: 0,
      asignado: 0,
      reserva: 0,
      confirmado: 0,
    };

    stats.forEach((s) => {
      result[s._id] = s.count;
      result.total += s.count;
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
}
