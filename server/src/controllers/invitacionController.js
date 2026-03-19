import Invitacion from '../models/Invitacion.js';
import ParametroSistema from '../models/ParametroSistema.js';
import Personero from '../models/Personero.js';

// Verifica token del worker (x-worker-token header)
function workerAuth(req, res) {
  const token = req.headers['x-worker-token'];
  if (!token || token !== process.env.WORKER_SECRET) {
    res.status(401).json({ error: 'Token de worker invalido' });
    return false;
  }
  return true;
}

// Normaliza telefono a formato E.164 sin + para comparar
// Ej: "+51 999 123 456" | "999123456" | "51999123456@c.us" → "51999123456"
function normalizarTel(tel) {
  return (tel || '').replace('@c.us', '').replace(/[\s\-\+\(\)]/g, '').replace(/^0+/, '');
}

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

// ─── WORKER ENDPOINTS ────────────────────────────────────────────────────────

// GET /api/v1/invitaciones/cola
// Devuelve hasta 20 invitaciones pendientes para que el worker las envie
export async function getCola(req, res, next) {
  if (!workerAuth(req, res)) return;
  try {
    const cola = await Invitacion.find({ estado: 'pendiente', intentos: { $lt: 3 } })
      .sort({ createdAt: 1 })
      .limit(20)
      .select('_id dni telefono nombres apellidos mensajeEnviado usuario password');
    res.json({ data: cola, total: cola.length });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/v1/invitaciones/:id/enviado
// El worker llama esto despues de enviar el mensaje con exito
export async function marcarEnviado(req, res, next) {
  if (!workerAuth(req, res)) return;
  try {
    const { whatsappMessageId, tieneWhatsapp = true } = req.body;
    const inv = await Invitacion.findByIdAndUpdate(
      req.params.id,
      {
        estado: 'enviado',
        whatsappMessageId,
        whatsappEnviadoAt: new Date(),
        tieneWhatsapp,
        $inc: { intentos: 1 },
      },
      { new: true }
    );
    if (!inv) return res.status(404).json({ error: 'Invitacion no encontrada' });
    res.json({ data: inv });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/v1/invitaciones/:id/error
// El worker llama esto si el numero no tiene WhatsApp o falla el envio
export async function marcarError(req, res, next) {
  if (!workerAuth(req, res)) return;
  try {
    const { motivo } = req.body;
    const inv = await Invitacion.findByIdAndUpdate(
      req.params.id,
      {
        estado: 'error',
        tieneWhatsapp: motivo === 'no_tiene_whatsapp' ? false : null,
        $inc: { intentos: 1 },
      },
      { new: true }
    );
    if (!inv) return res.status(404).json({ error: 'Invitacion no encontrada' });
    res.json({ data: inv });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/invitaciones/whatsapp-reply
// El worker envia aqui cada respuesta que llega de un personero
export async function procesarRespuesta(req, res, next) {
  if (!workerAuth(req, res)) return;
  try {
    const { telefono, body, messageId } = req.body;
    if (!telefono || !body) {
      return res.status(400).json({ error: 'telefono y body son requeridos' });
    }

    const telNorm = normalizarTel(telefono);

    // Buscar la invitacion por telefono (normalizado)
    const todas = await Invitacion.find({ estado: { $in: ['enviado', 'registrado'] } })
      .select('_id dni telefono nombres apellidos');
    const inv = todas.find(i => normalizarTel(i.telefono) === telNorm);

    if (!inv) {
      return res.json({ accion: 'desconocido', mensaje: 'Numero no encontrado en invitaciones' });
    }

    // Interpretar la respuesta
    const texto = body.trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');  // quitar tildes
    let accion = 'nota';
    if (/^(1|si|sí|confirmo|voy|confirmado|ahi voy|ahi estoy|cuenta conmigo|ok|dale|listo)/.test(texto)) {
      accion = 'confirmado';
    } else if (/^(2|no|no puedo|cancelo|cancelado|no voy|imposible|no me es posible)/.test(texto)) {
      accion = 'cancelado';
    }

    // Guardar respuesta en la invitacion
    await Invitacion.findByIdAndUpdate(inv._id, {
      respuesta: body,
      respuestaAt: new Date(),
      accionRespuesta: accion,
      whatsappMessageId: messageId || inv.whatsappMessageId,
    });

    // Actualizar confirmacionReal en el Personero si existe
    let personeroActualizado = null;
    const personero = await Personero.findOne({ dni: inv.dni });
    if (personero && accion !== 'nota') {
      personero.confirmacionReal = accion;
      personero.fechaConfirmacion = new Date();
      if (!personero.notas) personero.notas = '';
      personero.notas = `[WhatsApp ${new Date().toLocaleDateString('es-PE')}]: "${body}"\n` + personero.notas;
      await personero.save();
      personeroActualizado = { id: personero._id, nombre: `${personero.nombres} ${personero.apellidoPaterno}` };
    }

    console.log(`[WhatsApp Reply] ${inv.nombres} ${inv.apellidos}: "${body}" → ${accion}`);

    res.json({
      accion,
      invitacion: { id: inv._id, dni: inv.dni, nombre: `${inv.nombres} ${inv.apellidos}` },
      personeroActualizado,
    });
  } catch (error) {
    next(error);
  }
}

// ─── FIN WORKER ENDPOINTS ────────────────────────────────────────────────────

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
