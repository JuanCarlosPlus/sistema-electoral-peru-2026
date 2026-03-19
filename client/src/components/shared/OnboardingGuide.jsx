/**
 * OnboardingGuide — Guia de inicio para nuevos coordinadores
 * Kevin (focus group): "Que haya un tutorial corto dentro del sistema.
 * Algo que me diga 'estas aqui, haz esto primero'. No se por donde empezar."
 * Se muestra la primera vez y puede reabrirse desde el sidebar.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PASOS = [
  {
    icon: '📊',
    titulo: 'Revisa el mapa de cobertura',
    descripcion: 'Lo primero es saber cuantas mesas tienes y cuales estan en rojo (sin personero). Ve al Dashboard o al Mapa de Cobertura.',
    ruta: '/dashboard/mapa',
    boton: 'Ir al Mapa',
    color: '#2563eb',
  },
  {
    icon: '✉️',
    titulo: 'Invita a tus personeros por SMS',
    descripcion: 'Registra el DNI de cada personero que quieres invitar. El sistema les enviara un SMS con sus credenciales de acceso automaticamente generadas.',
    ruta: '/dashboard/invitaciones',
    boton: 'Ir a Invitaciones',
    color: '#7c3aed',
  },
  {
    icon: '👥',
    titulo: 'Registra a quienes no tienen smartphone',
    descripcion: 'Algunos personeros no pueden registrarse solos. Usa el Registro Asistido para ingresarlos tu mismo con sus datos.',
    ruta: '/dashboard/registro-asistido',
    boton: 'Registro Asistido',
    color: '#0891b2',
  },
  {
    icon: '✅',
    titulo: 'Confirma quien realmente va',
    descripcion: 'En la lista de Personeros puedes marcar quien confirmo en serio, quien no responde y quien cancelo. Esto te da la imagen real, no solo "dice que va".',
    ruta: '/dashboard/personeros',
    boton: 'Ver Personeros',
    color: '#16a34a',
  },
  {
    icon: '⚡',
    titulo: 'Ten reservas listas',
    descripcion: 'Siempre habra bajas de ultimo minuto. En la Lista de Reservas tienes personeros disponibles que puedes promover a una mesa especifica cuando alguien cancele.',
    ruta: '/dashboard/reservas',
    boton: 'Ver Reservas',
    color: '#d97706',
  },
  {
    icon: '🖨️',
    titulo: 'Imprime tu lista antes del dia',
    descripcion: 'El papel no falla. En la seccion de Personeros puedes exportar la lista completa de tu local en PDF para tenerla impresa el dia de la eleccion.',
    ruta: '/dashboard/personeros',
    boton: 'Ver Personeros',
    color: '#dc2626',
  },
];

const LS_KEY = 'onboarding_dismissed_v1';

export function useOnboarding() {
  const [show, setShow] = useState(() => {
    try { return !localStorage.getItem(LS_KEY); } catch { return false; }
  });

  const dismiss = () => {
    try { localStorage.setItem(LS_KEY, '1'); } catch {}
    setShow(false);
  };

  const reopen = () => setShow(true);

  return { show, dismiss, reopen };
}

export default function OnboardingGuide({ onClose }) {
  const [paso, setPaso] = useState(0);
  const navigate = useNavigate();

  const ir = (ruta) => {
    onClose();
    navigate(ruta);
  };

  const total = PASOS.length;
  const actual = PASOS[paso];

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.box} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={s.header}>
          <div>
            <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.6)',
              textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.2rem' }}>
              Guia de inicio — Paso {paso + 1} de {total}
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>
              Sistema de Gestion de Personeros 2026
            </div>
          </div>
          <button onClick={onClose} style={s.closeBtn}>✕</button>
        </div>

        {/* Barra de progreso */}
        <div style={s.progressBar}>
          {PASOS.map((_, i) => (
            <div key={i} onClick={() => setPaso(i)}
              style={{ ...s.progressDot,
                background: i === paso ? '#fff' : (i < paso ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.2)'),
                cursor: 'pointer' }} />
          ))}
        </div>

        {/* Contenido del paso */}
        <div style={s.content}>
          <div style={{ fontSize: '3.5rem', marginBottom: '0.75rem', textAlign: 'center' }}>
            {actual.icon}
          </div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1e293b',
            margin: '0 0 0.6rem', textAlign: 'center' }}>
            {actual.titulo}
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6,
            textAlign: 'center', margin: '0 0 1.25rem' }}>
            {actual.descripcion}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button onClick={() => ir(actual.ruta)}
              style={{ ...s.btnIr, background: actual.color }}>
              {actual.boton} →
            </button>
          </div>
        </div>

        {/* Navegacion */}
        <div style={s.footer}>
          <button onClick={() => setPaso(p => Math.max(0, p - 1))}
            disabled={paso === 0} style={s.navBtn}>
            ← Anterior
          </button>
          <button onClick={onClose} style={s.btnSkip}>
            Entendido, cerrar guia
          </button>
          {paso < total - 1
            ? <button onClick={() => setPaso(p => p + 1)} style={s.navBtnPrimary}>
                Siguiente →
              </button>
            : <button onClick={onClose} style={{ ...s.navBtnPrimary, background: '#16a34a' }}>
                Comenzar
              </button>}
        </div>
      </div>
    </div>
  );
}

const s = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(15,36,64,0.75)', zIndex: 600,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' },
  box: { background: '#fff', borderRadius: '18px', width: '100%', maxWidth: 520,
    overflow: 'hidden', boxShadow: '0 25px 80px rgba(0,0,0,0.35)' },
  header: { background: 'linear-gradient(135deg, #1e3a5f, #2563eb)', color: '#fff',
    padding: '1.25rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  closeBtn: { background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff',
    borderRadius: '6px', padding: '0.3rem 0.6rem', cursor: 'pointer', fontSize: '0.85rem' },
  progressBar: { display: 'flex', gap: '0.35rem', padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #1e3a5f, #2563eb)' },
  progressDot: { height: 6, flex: 1, borderRadius: 3, transition: 'background 0.3s' },
  content: { padding: '2rem 2.5rem 1.5rem' },
  footer: { padding: '1rem 1.5rem', borderTop: '1px solid #e2e8f0',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' },
  navBtn: { padding: '0.45rem 0.9rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem' },
  navBtnPrimary: { padding: '0.45rem 1rem', background: '#2563eb', color: '#fff',
    border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' },
  btnSkip: { padding: '0.45rem 0.9rem', background: 'transparent', border: 'none',
    color: '#94a3b8', cursor: 'pointer', fontSize: '0.82rem' },
  btnIr:  { padding: '0.6rem 1.3rem', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.92rem' },
};
