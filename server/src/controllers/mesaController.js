import Mesa from '../models/Mesa.js';

// GET /api/v1/mesas
export async function getMesas(req, res, next) {
  try {
    const {
      page = 1, limit = 50, ubigeo, idLocal, status, search,
    } = req.query;

    const filter = {};
    if (ubigeo) filter.ubigeo = ubigeo;
    if (idLocal) filter.idLocal = idLocal;
    if (status !== undefined) filter.status = parseInt(status);
    if (search) {
      filter.$or = [
        { mesa: new RegExp(search, 'i') },
        { nombreLocal: new RegExp(search, 'i') },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [mesas, total] = await Promise.all([
      Mesa.find(filter)
        .populate('personeroId', 'dni nombres apellidoPaterno telefono')
        .sort('mesa')
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Mesa.countDocuments(filter),
    ]);

    res.json({
      mesas,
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

// GET /api/v1/mesas/:mesa
export async function getMesa(req, res, next) {
  try {
    const mesa = await Mesa.findOne({ mesa: req.params.mesa })
      .populate('personeroId', 'dni nombres apellidoPaterno apellidoMaterno telefono correo')
      .lean();

    if (!mesa) {
      return res.status(404).json({ error: 'Mesa not found' });
    }
    res.json(mesa);
  } catch (error) {
    next(error);
  }
}

// PATCH /api/v1/mesas/:mesa/status
export async function updateMesaStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (![0, 1, 2].includes(status)) {
      return res.status(400).json({ error: 'Status must be 0, 1, or 2' });
    }

    const mesa = await Mesa.findOneAndUpdate(
      { mesa: req.params.mesa },
      { status },
      { new: true }
    );

    if (!mesa) {
      return res.status(404).json({ error: 'Mesa not found' });
    }
    res.json(mesa);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/mesas/stats/summary
export async function getMesaStats(req, res, next) {
  try {
    const stats = await Mesa.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          electores: { $sum: '$electores' },
        },
      },
    ]);

    const result = {
      total: 0,
      totalElectores: 0,
      vacias: 0,
      asignadas: 0,
      confirmadas: 0,
    };

    stats.forEach((s) => {
      result.total += s.count;
      result.totalElectores += s.electores;
      if (s._id === 0) result.vacias = s.count;
      else if (s._id === 1) result.asignadas = s.count;
      else if (s._id === 2) result.confirmadas = s.count;
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
}
