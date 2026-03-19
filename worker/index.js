/**
 * WhatsApp Worker — Sistema Electoral Peru 2026
 * ─────────────────────────────────────────────
 * Corre en tu laptop. Hace 3 cosas:
 *   1. Cada 30s lee la cola del VPS y envia mensajes de WhatsApp
 *   2. Verifica si el numero tiene WhatsApp antes de enviar
 *   3. Escucha respuestas y actualiza confirmacionReal en la BD automaticamente
 *
 * Uso:
 *   cd worker
 *   npm install
 *   cp .env.example .env   (editar con tus datos)
 *   npm start
 */

require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode  = require('qrcode-terminal');
const axios   = require('axios');

// ─── Configuracion ────────────────────────────────────────────────────────────

const VPS_URL      = (process.env.VPS_URL || 'http://192.64.87.241').replace(/\/$/, '');
const WORKER_TOKEN = process.env.WORKER_SECRET || '';
const POLL_MS      = parseInt(process.env.POLL_INTERVAL_MS || '30000', 10);
const DELAY_MSG_MS = parseInt(process.env.DELAY_MSG_MS     || '3000',  10); // pausa entre mensajes

if (!WORKER_TOKEN) {
  console.error('❌  WORKER_SECRET no configurado en .env');
  process.exit(1);
}

const headers = { 'x-worker-token': WORKER_TOKEN };

// ─── Cliente WhatsApp ─────────────────────────────────────────────────────────

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: './session' }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
});

// ─── Eventos del cliente ──────────────────────────────────────────────────────

client.on('qr', qr => {
  console.clear();
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║   SISTEMA ELECTORAL PERU 2026 — WhatsApp Worker  ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log('║  Escanea el QR con el chip dedicado:             ║');
  console.log('╚══════════════════════════════════════════════════╝\n');
  qrcode.generate(qr, { small: true });
  console.log('\n(El QR expira en 60 segundos. Si vence, se genera uno nuevo.)\n');
});

client.on('loading_screen', (percent) => {
  process.stdout.write(`\r⏳ Cargando WhatsApp Web... ${percent}%   `);
});

client.on('authenticated', () => {
  console.log('\n✅ Autenticado! Sesion guardada en ./session');
});

client.on('auth_failure', () => {
  console.error('\n❌ Fallo de autenticacion. Borra la carpeta ./session y vuelve a intentar.');
  process.exit(1);
});

client.on('ready', () => {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║  ✅  WhatsApp conectado y listo!                  ║');
  console.log(`║  🔗  VPS: ${VPS_URL.padEnd(39)}║`);
  console.log(`║  ⏱   Polling cada ${String(POLL_MS / 1000).padEnd(3)}segundos                    ║`);
  console.log('╚══════════════════════════════════════════════════╝\n');
  iniciarWorker();
});

client.on('disconnected', reason => {
  console.warn(`\n⚠️  WhatsApp desconectado: ${reason}. Reiniciando...`);
  setTimeout(() => client.initialize(), 5000);
});

// ─── Listener de respuestas ───────────────────────────────────────────────────

client.on('message', async msg => {
  if (msg.fromMe) return;  // ignorar mensajes propios

  const de = msg.from.replace('@c.us', '');
  const texto = msg.body?.trim();
  if (!texto) return;

  try {
    const { data } = await axios.post(
      `${VPS_URL}/api/v1/invitaciones/whatsapp-reply`,
      { telefono: msg.from, body: texto, messageId: msg.id._serialized },
      { headers }
    );

    const { accion, invitacion } = data;
    const nombre = invitacion?.nombre || de;

    const EMOJIS = { confirmado: '✅', cancelado: '❌', nota: '📝', desconocido: '❓' };
    console.log(`\n📨 Respuesta de ${nombre} (+${de}): "${texto}" → ${EMOJIS[accion] || '❓'} ${accion}`);

    // Respuesta automatica de cortesia
    if (accion === 'confirmado') {
      await client.sendMessage(msg.from,
        `✅ *¡Confirmado, ${invitacion?.nombre?.split(' ')[0] || 'estimado(a)'}!*\n` +
        `Tu participacion como personero ha sido registrada. Gracias por tu compromiso con la democracia! 🗳️\n\n` +
        `Recuerda registrarte en el sistema: ${VPS_URL}/registro`
      );
    } else if (accion === 'cancelado') {
      await client.sendMessage(msg.from,
        `Entendido, gracias por avisarnos. Quedamos en contacto por si cambian las circunstancias.`
      );
    }
  } catch (err) {
    console.error(`Error procesando respuesta de ${de}:`, err.message);
  }
});

// ─── Worker principal ─────────────────────────────────────────────────────────

function iniciarWorker() {
  procesarCola();                        // primera corrida inmediata
  setInterval(procesarCola, POLL_MS);    // luego cada N segundos
}

async function procesarCola() {
  try {
    const { data } = await axios.get(`${VPS_URL}/api/v1/invitaciones/cola`, { headers });
    const cola = data.data || [];

    if (cola.length === 0) {
      process.stdout.write(`\r🟢 ${new Date().toLocaleTimeString('es-PE')} — Cola vacia. Esperando...   `);
      return;
    }

    console.log(`\n📬 ${cola.length} invitacion(es) pendiente(s) en la cola`);

    for (const inv of cola) {
      await enviarInvitacion(inv);
      await sleep(DELAY_MSG_MS);
    }
  } catch (err) {
    const msg = err.response?.status === 401
      ? 'Token WORKER_SECRET incorrecto'
      : err.message;
    console.error(`\n❌ Error consultando cola: ${msg}`);
  }
}

async function enviarInvitacion(inv) {
  const numero = normalizarTelefono(inv.telefono);
  const nombre = [inv.nombres, inv.apellidos].filter(Boolean).join(' ') || 'Estimado(a)';

  try {
    // Verificar que el numero tenga WhatsApp
    const esValido = await client.isRegisteredUser(numero);

    if (!esValido) {
      console.log(`  ⚠️  ${nombre} (${inv.telefono}) — no tiene WhatsApp`);
      await axios.patch(`${VPS_URL}/api/v1/invitaciones/${inv._id}/error`,
        { motivo: 'no_tiene_whatsapp' }, { headers });
      return;
    }

    // Formatear mensaje con estilo WhatsApp (negrita con asteriscos)
    const mensaje = formatearMensaje(inv);

    const msg = await client.sendMessage(numero, mensaje);

    await axios.patch(`${VPS_URL}/api/v1/invitaciones/${inv._id}/enviado`,
      { whatsappMessageId: msg.id._serialized, tieneWhatsapp: true }, { headers });

    console.log(`  ✅ Enviado a ${nombre} (${inv.telefono})`);

  } catch (err) {
    console.error(`  ❌ Error enviando a ${nombre}: ${err.message}`);
    // No marcamos error para que lo reintente en la proxima vuelta (hasta max 3 intentos)
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizarTelefono(tel) {
  // "+51 999 123 456" | "999123456" | "51999123456" → "51999123456@c.us"
  let clean = tel.replace(/[\s\-\+\(\)]/g, '');
  if (clean.length === 9) clean = '51' + clean;   // Peru: 9 digitos → agregar 51
  if (!clean.startsWith('51')) clean = '51' + clean;
  return clean + '@c.us';
}

function formatearMensaje(inv) {
  // Usa mensajeEnviado del servidor como base, pero lo embellece para WhatsApp
  const base = inv.mensajeEnviado || '';

  // Si ya tiene el mensaje bien formateado, usarlo directamente
  // Agregar instrucciones de respuesta al final
  return base +
    '\n\n─────────────────\n' +
    'Responde a este mensaje:\n' +
    '*1* → ✅ Confirmo mi participacion\n' +
    '*2* → ❌ No podre asistir';
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ─── Inicio ───────────────────────────────────────────────────────────────────

console.log('🚀 Iniciando WhatsApp Worker — Sistema Electoral Peru 2026...\n');
client.initialize();
