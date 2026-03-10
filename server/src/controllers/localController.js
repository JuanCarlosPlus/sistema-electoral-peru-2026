import Local from '../models/Local.js';

// GET /api/v1/locales
export async function getLocales(req, res, next) {
  try {
    const { page = 1, limit = 50, ubigeo, search } = req.query;

    const filter = {};
    if (ubigeo) filter.ubigeo = ubigeo;
    if (search) {
      filter.$or = [
        { nombreLocal: new RegExp(search, 'i') },
        { direccion: new RegExp(search, 'i') },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [locales, total] = await Promise.all([
      Local.find(filter)
        .sort('nombreLocal')
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Local.countDocuments(filter),
    ]);

    res.json({
      locales,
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

// GET /api/v1/locales/by-district/:ubigeo
export async function getLocalesByDistrict(req, res, next) {
  try {
    const locales = await Local.find({ ubigeo: req.params.ubigeo })
      .sort('nombreLocal')
      .lean();

    res.json(locales);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/locales/:id
export async function getLocal(req, res, next) {
  try {
    const local = await Local.findById(req.params.id).lean();
    if (!local) {
      return res.status(404).json({ error: 'Local not found' });
    }
    res.json(local);
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/locales/by-keys/:ubigeo/:idLocal
export async function getLocalByKeys(req, res, next) {
  try {
    const local = await Local.findOne({
      ubigeo: req.params.ubigeo,
      idLocal: req.params.idLocal,
    }).lean();

    if (!local) {
      return res.status(404).json({ error: 'Local not found' });
    }
    res.json(local);
  } catch (error) {
    next(error);
  }
}
