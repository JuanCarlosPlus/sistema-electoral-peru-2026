import ParametroSistema from '../models/ParametroSistema.js';

const PARAMETROS_DEFAULT = [
  {
    clave: 'URL_SISTEMA',
    valor: 'http://192.64.87.241',
    descripcion: 'URL base del sistema (se usa en el enlace del SMS)',
    tipo: 'texto',
  },
  {
    clave: 'SMS_INVITACION',
    valor: 'Hola {nombre}, te invitamos a ser personero de Renovacion Popular. Registrate en: {url}/registro?dni={dni} - Tu usuario: {usuario} / Clave: {password} - Elecciones 2026',
    descripcion: 'Plantilla del SMS. Variables: {nombre}, {dni}, {telefono}, {usuario}, {password}, {url}',
    tipo: 'texto',
  },
  {
    clave: 'NOMBRE_PARTIDO',
    valor: 'Renovaci\u00f3n Popular',
    descripcion: 'Nombre del partido pol\u00edtico',
    tipo: 'texto',
  },
  {
    clave: 'SUFIJO_PASSWORD',
    valor: '2026',
    descripcion: 'Sufijo para generar password (ej: jperez2026)',
    tipo: 'texto',
  },
  {
    clave: 'MAX_INVITACIONES',
    valor: '50',
    descripcion: 'M\u00e1ximo de invitaciones por usuario',
    tipo: 'numero',
  },
];

// GET /api/v1/parametros
export async function listParametros(req, res, next) {
  try {
    const parametros = await ParametroSistema.find().sort({ clave: 1 });
    res.json({ data: parametros });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/parametros/:clave
export async function getParametro(req, res, next) {
  try {
    const parametro = await ParametroSistema.findOne({ clave: req.params.clave });
    if (!parametro) return res.status(404).json({ error: 'Parámetro no encontrado' });
    res.json({ data: parametro });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/parametros
export async function createParametro(req, res, next) {
  try {
    const { clave, valor, descripcion, tipo } = req.body;
    if (!clave || !valor) {
      return res.status(400).json({ error: 'Clave y valor son requeridos' });
    }
    const parametro = await ParametroSistema.create({ clave, valor, descripcion, tipo });
    res.status(201).json({ data: parametro });
  } catch (error) {
    next(error);
  }
}

// PUT /api/v1/parametros/:clave
export async function updateParametro(req, res, next) {
  try {
    const { valor, descripcion, tipo } = req.body;
    const updateData = {};
    if (valor !== undefined) updateData.valor = valor;
    if (descripcion !== undefined) updateData.descripcion = descripcion;
    if (tipo !== undefined) updateData.tipo = tipo;

    const parametro = await ParametroSistema.findOneAndUpdate(
      { clave: req.params.clave },
      updateData,
      { new: true, runValidators: true }
    );
    if (!parametro) return res.status(404).json({ error: 'Parámetro no encontrado' });
    res.json({ data: parametro });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/parametros/seed
export async function seedParametros(req, res, next) {
  try {
    const created = [];
    for (const p of PARAMETROS_DEFAULT) {
      const exists = await ParametroSistema.findOne({ clave: p.clave });
      if (!exists) {
        const param = await ParametroSistema.create(p);
        created.push(param);
      }
    }
    res.json({ message: `${created.length} parámetros creados`, data: created });
  } catch (error) {
    next(error);
  }
}
