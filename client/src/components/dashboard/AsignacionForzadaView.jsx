/**
 * AsignacionForzadaView — El coordinador asigna manualmente sin restricciones
 * Carmen (focus group): "El algoritmo puede sugerir, pero yo decido."
 * Edilberto: "Hay personeros que viajan de otra ciudad."
 */
import { useState } from 'react';
import { personeroAPI, assignmentAPI } from '../../utils/api';

export default function AsignacionForzadaView() {
  const [dniBusqueda, setDniBusqueda] = useState('');
  const [personero, setPersonero]     = useState(null);
  const [buscando, setBuscando]       = useState(false);
  const [mesa, setMesa]               = useState('');
  const [motivo, setMotivo]           = useState('');
  const [loading, setLoading]         = useState(false);
  const [resultado, setResultado]     = useState(null);
  const [error, setError]             = useState('');

  const buscarPersonero = async () => {
    if (!/^\d{8}$/.test(dniBusqueda)) return setError('DNI debe tener 8 digitos');
    setBuscando(true);
    setError('');
    setPersonero(null);
    setResultado(null);
    try {
      const res = await personeroAPI.getByDni(dniBusqueda);
      setPersonero(res.data);
    } catch (e) {
      setError(e.response?.status === 404
        ? 'Personero no encontrado con ese DNI'
        : 'Error al buscar personero');
    } finally {
      setBuscando(false);
    }
  };

  const forzarAsignacion = async () => {
    if (!personero) return;
    if (!mesa.trim()) return setError('Ingresa el numero de mesa');
    if (!motivo.trim() || motivo.length < 5) return setError('El motivo debe tener al menos 5 caracteres');
    setLoading(true);
    setError('');
    try {
      const res = await assignmentAPI.forzar(personero._id, mesa.trim(), motivo);
      setResultado(res.data);
      setMesa('');
      setMotivo('');
    } catch (e) {
      setError(e.response?.data?.error || 'Error al procesar la asignacion');
    } finally {
      setLoading(false);
    }
  };

  const CONF_LABELS = {
    pendiente: 'Sin confirmar', confirmado: 'Confirmado',
    no_responde: 'No responde', cancelado: 'Cancelado',
  };
  const STATUS_LABELS = {
    pendiente: 'Pendiente', asignado: 'Asignado',
    reserva: 'En reserva', confirmado: 'Confirmado',
  };

  return (
    <div style={{ maxWidth: 700 }}>
      <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '10px',
        padding: '0.75rem 1rem', marginBottom: '1.25rem' }}>
        <div style={{ fontSize: '0.85rem', color: '#92400e' }}>
          <strong>Asignacion Forzada</strong> — Usa esta herramienta para sobreescribir el algoritmo.
          Puedes asignar un personero a cualquier mesa, incluyendo foraneos o personeros de otro local.
          Se registra en el historial con motivo obligatorio para trazabilidad.
        </div>
      </div>

      {/* Buscar personero */}
      <div style={s.card}>
        <h3 style={s.cardTitle}>1. Buscar personero por DNI</h3>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input type="text" maxLength={8} value={dniBusqueda}
            onChange={e => { setDniBusqueda(e.target.value.replace(/\D/g, '')); setPersonero(null); }}
            placeholder="DNI del personero" style={{ flex: 1, ...s.input }} />
          <button onClick={buscarPersonero} disabled={buscando} style={s.btnBlue}>
            {buscando ? 'Buscando...' : 'Buscar'}
          </button>
        </div>

        {personero && (
          <div style={{ marginTop: '0.75rem', background: '#f8fafc', borderRadius: '8px',
            padding: '0.75rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b', marginBottom: '0.25rem' }}>
              {personero.apellidoPaterno} {personero.apellidoMaterno}, {personero.nombres}
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.8rem', color: '#64748b' }}>
              <span>DNI: <strong>{personero.dni}</strong></span>
              <span>Region: <strong>{personero.region}</strong></span>
              <span>Estado: <strong style={{ color: personero.assignmentStatus === 'reserva' ? '#7c3aed' : '#334155' }}>
                {STATUS_LABELS[personero.assignmentStatus] || personero.assignmentStatus}
              </strong></span>
              <span>Confirmacion: <strong>{CONF_LABELS[personero.confirmacionReal] || '-'}</strong></span>
              {personero.assignedMesas?.length > 0 && (
                <span>Mesa actual: <code>{personero.assignedMesas.join(', ')}</code></span>
              )}
              {personero.esForaneo && <span style={{ color: '#7c3aed' }}>Personero foraneo</span>}
            </div>
            {personero.notas && (
              <div style={{ marginTop: '0.4rem', fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic' }}>
                Notas: {personero.notas}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Asignar mesa */}
      {personero && (
        <div style={s.card}>
          <h3 style={s.cardTitle}>2. Asignar a mesa especifica</h3>
          <div style={{ marginBottom: '0.75rem' }}>
            <label style={s.label}>Numero de mesa</label>
            <input type="text" value={mesa} onChange={e => setMesa(e.target.value)}
              placeholder="Ej: 00156789" style={s.input} />
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
              Si la mesa esta ocupada, el personero actual pasara automaticamente a reserva.
            </div>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={s.label}>Motivo de la asignacion forzada *</label>
            <textarea value={motivo} onChange={e => setMotivo(e.target.value)} rows={2}
              placeholder="Ej: Personero foraneo designado por coordinacion regional, personero de confianza para local critico..."
              style={{ ...s.input, resize: 'vertical' }} />
          </div>

          {error && (
            <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.5rem 0.75rem',
              borderRadius: '6px', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
              {error}
            </div>
          )}

          <button onClick={forzarAsignacion} disabled={loading || !mesa || !motivo}
            style={{ ...s.btnOrange, opacity: (loading || !mesa || !motivo) ? 0.6 : 1 }}>
            {loading ? 'Procesando...' : 'Confirmar asignacion forzada'}
          </button>
        </div>
      )}

      {/* Resultado */}
      {resultado && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', borderRadius: '10px',
          padding: '1rem', marginTop: '1rem' }}>
          <div style={{ fontWeight: 700, color: '#15803d', marginBottom: '0.25rem' }}>
            Asignacion forzada completada
          </div>
          <div style={{ fontSize: '0.85rem', color: '#166534' }}>
            Personero DNI <strong>{resultado.personero}</strong> asignado a mesa <strong>{resultado.mesa}</strong>
          </div>
          <button onClick={() => { setResultado(null); setPersonero(null); setDniBusqueda(''); }}
            style={{ marginTop: '0.5rem', padding: '0.35rem 0.8rem', background: '#16a34a',
              color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.83rem' }}>
            Nueva asignacion
          </button>
        </div>
      )}

      {!personero && error && (
        <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.5rem 0.75rem',
          borderRadius: '6px', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}
    </div>
  );
}

const s = {
  card:      { background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0',
    padding: '1.25rem', marginBottom: '1rem' },
  cardTitle: { margin: '0 0 0.85rem', fontSize: '0.95rem', fontWeight: 700, color: '#1e293b' },
  label:     { display: 'block', fontSize: '0.77rem', fontWeight: 600, color: '#64748b',
    marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.04em' },
  input:     { width: '100%', padding: '0.55rem 0.75rem', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', fontSize: '0.9rem', boxSizing: 'border-box' },
  btnBlue:   { padding: '0.55rem 1.1rem', background: '#2563eb', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem', whiteSpace: 'nowrap' },
  btnOrange: { padding: '0.6rem 1.4rem', background: '#d97706', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.92rem' },
};
