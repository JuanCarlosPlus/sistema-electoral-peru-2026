import Invitacion from '../models/Invitacion.js';
import ParametroSistema from '../models/ParametroSistema.js';

// Genera usuario: primera letra nombre + apellido paterno, min\u00fasculas, sin tildes
function generarUsuario(nombres, apellidos) {
  const normalize = (s) =>
    (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const partsNombre = normalize(nombres).split(/\s+/);
  const partsApellido = normalize(apellidos).split(/\s+/);
  const inicial = partsNombre[0]?.[0] || 'u';
  const apellido = partsApellido[0] || 'user';
  return (inicial + apellido).replace(/[^a-z0-9]/g, '');
}

// Genera password: usuario + sufijo configurable
async function generarPassword(usuario) {
  const paramSufijo = await ParametroSistema.findOne({ clave: 'SUFIJO_PASSWORD' });
  const sufijo = paramSufijo?.valor || '2026';
  return usuario + sufijo;
}

// Asegura usuario \u00fanico agregando n\u00famero si ya existe
async function asegurarUsuarioUnico(baseUsuario) {
  let usuario = baseUsuario;
  let counter = 1;
  while (await Invitacion.findOne({ usuario })) {
    usuario = baseUsuario + counter;
    counter++;
  }
  return usuario;
}

// GET /api/v1/invitaciones
export async function listInvitaciones(req, res, next) {
  try {
    const { page = 1, limit = 50, estado, invitadoPor } = req.query;
    const filter = {};
    if (estado) filter.estado = estado;
    if (invitadoPor) filter.invitadoPor = invitadoPor;

    const total = await Invitacion.countDocuments(filter);
    const invitaciones = await Invitacion.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ data: invitaciones, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/invitaciones
export async function createInvitacion(req, res, next) {
  try {
    const { dni, telefono, nombres, apellidos, invitadoPor } = req.body;

    if (!dni || !telefono || !invitadoPor) {
      return res.status(400).json({ error: 'DNI, tel\u00e9fono e invitadoPor son requeridos' });
    }

    // Verificar que no exista ya una invitaci\u00f3n para este DNI
    const existente = await Invitacion.findOne({ dni });
    if (existente) {
      return res.status(409).json({ error: 'Ya existe una invitaci\u00f3n para este DNI', data: existente });
    }

    // Auto-generar usuario y password
    const baseUsuario = generarUsuario(nombres, apellidos);
    const usuario = await asegurarUsuarioUnico(baseUsuario);
    const password = await generarPassword(usuario);

    // Obtener par\u00e1metros del sistema
    const [paramSms, paramUrl] = await Promise.all([
      ParametroSistema.findOne({ clave: 'SMS_INVITACION' }),
      ParametroSistema.findOne({ clave: 'URL_SISTEMA' }),
    ]);

    const urlSistema = paramUrl?.valor || 'http://192.64.87.241';
    const plantillaSms = paramSms?.valor ||
      'Hola {nombre}, te invitamos a ser personero. Registrate en: {url}/registro?dni={dni} Tu usuario: {usuario} / Clave: {password}';

    // Reemplazar variables en el texto del SMS
    const nombreCompleto = [nombres, apellidos].filter(Boolean).join(' ');
    const mensajeEnviado = plantillaSms
      .replace(/\{nombre\}/g, nombreCompleto || 'Estimado(a)')
      .replace(/\{dni\}/g, dni)
      .replace(/\{telefono\}/g, telefono)
      .replace(/\{usuario\}/g, usuario)
      .replace(/\{password\}/g, password)
      .replace(/\{url\}/g, urlSistema);

    const invitacion = await Invitacion.create({
      dni, telefono, nombres, apellidos, usuario, password,
      invitadoPor, mensajeEnviado, estado: 'pendiente',
    });

    // TODO: Integrar env\u00edo real de SMS (Twilio, SNS, etc.)

    res.status(201).json({ data: invitacion });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/invitaciones/check/:dni  \u2014 verifica si hay pre-registro
export async function checkPreRegistro(req, res, next) {
  try {
    const invitacion = await Invitacion.findOne({ dni: req.params.dni });
    if (!invitacion) {
      return res.json({ preRegistrado: false });
    }
    res.json({
      preRegistrado: true,
      usuario: invitacion.usuario,
      nombres: invitacion.nombres,
      apellidos: invitacion.apellidos,
      seRegistro: invitacion.seRegistro,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/v1/invitaciones/marcar-registrado/:dni
export async function marcarRegistrado(req, res, next) {
  try {
    const invitacion = await Invitacion.findOneAndUpdate(
      { dni: req.params.dni },
      { seRegistro: true, fechaRegistro: new Date(), estado: 'registrado' },
      { new: true }
    );
    if (!invitacion) {
      return res.status(404).json({ error: 'Invitaci\u00f3n no encontrada' });
    }
    res.json({ data: invitacion });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/invitaciones/stats
export async function statsInvitaciones(req, res, next) {
  try {
    const [total, pendientes, enviadas, registradas, errores] = await Promise.all([
      Invitacion.countDocuments(),
      Invitacion.countDocuments({ estado: 'pendiente' }),
      Invitacion.countDocuments({ estado: 'enviado' }),
      Invitacion.countDocuments({ estado: 'registrado' }),
      Invitacion.countDocuments({ estado: 'error' }),
    ]);

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const hoyCount = await Invitacion.countDocuments({ createdAt: { $gte: hoy } });

    res.json({
      data: { total, pendientes, enviadas, registradas, errores, hoy: hoyCount },
    });
  } catch (error) {
    next(error);
  }
}
