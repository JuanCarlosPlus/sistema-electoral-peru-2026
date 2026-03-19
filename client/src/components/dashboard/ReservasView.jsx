/**
 * ReservasView — Lista de personeros en estado "reserva"
 * Tomás (focus group): "Si hubiera tenido una lista de reservas ya capacitadas..."
 * Muestra reservas con su local asignado, estado de confirmacion y botón de promover.
 */
import { useState, useEffect } from 'react';
import { personeroAPI, assignmentAPI } from '../../utils/api';
import { formatNumber } from '../../utils/coverage';

const CONF = {
  pendiente:   { label: 'Sin confirmar', color: '#64748b', bg: '#f1f5f9' },
  confirmado:  { label: 'Confirmado',    color: '#16a34a', bg: '#dcfce7' },
  no_responde: { label: 'No responde',   color: '#d97706', bg: '#fef3c7' },
  cancelado:   { label: 'Cancelado',     color: '#dc2626', bg: '#fee2e2' },
};

function PromoverModal({ personero, onClose, onDone }) {
  const [mesa, setMesa]     = useState('');
  const [motivo, setMotivo] = useState('Promovido desde lista de reservas');
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  const promover = async () => {
    if (!mesa.trim()) return setError('Ingresa el numero de mesa');
    if (!motivo.trim() || motivo.trim().length < 5) return setError('El motivo debe tener al menos 5 caracteres');
    setLoading(true);
    setError('');
    try {
      await assignmentAPI.forzar(personero._id, mesa.trim(), motivo);
      onDone();
    } catch (e) {
      setError(e.response?.data?.error || 'Error al promover');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={mS.overlay} onClick={onClose}>
      <div style={mS.box} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>
          Promover reserva a mesa activa
        </h3>
        <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: '#64748b' }}>
          <strong>{personero.apellidoPaterno}, {personero.nombres}</strong> — DNI {personero.dni}
        </p>
        <div style={{ marginBottom: '0.75rem' }}>
          <label style={mS.label}>Numero de mesa a asignar</label>
          <input value={mesa} onChange={e => setMesa(e.target.value)}
            placeholder="Ej: 00123456" style={mS.input} />
        </div>
        <div style={{ marginBottom: '0.75rem' }}>
          <label style={mS.label}>Motivo de la asignacion forzada</label>
          <input value={motivo} onChange={e => setMotivo(e.target.value)} style={mS.input} />
        </div>
        {error && <div style={mS.error}>{error}</div>}
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={mS.btnCancel}>Cancelar</button>
          <button onClick={promover} disabled={loading} style={mS.btnSave}>
            {loading ? 'Procesando...' : 'Promover a mesa'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ReservasView() {
  const [reservas, setReservas]     = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [confFilter, setConfFilter] = useState('');
  const [promover, setPromover]     = useState(null);

  const load = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 25, status: 'reserva' };
      if (search)     params.search      = search;
      if (confFilter) params.confirmacion = confFilter;
      const res = await personeroAPI.list(params);
      setReservas(res.data.personeros);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div>
      <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '10px',
        padding: '0.75rem 1rem', marginBottom: '1rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
        <span style={{ fontSize: '1.1rem' }}>⚡</span>
        <div style={{ fontSize: '0.85rem', color: '#92400e' }}>
          <strong>Lista de Reservas</strong> — Personeros sin mesa asignada pero disponibles.
          Usa el boton "Promover" para asignarlos a una mesa especifica cuando ocurra una baja de ultimo minuto.
        </div>
      </div>

      <div style={s.filters}>
        <form onSubmit={e => { e.preventDefault(); load(1); }} style={s.searchForm}>
          <input type="text" placeholder="Buscar DNI o nombre..." value={search}
            onChange={e => setSearch(e.target.value)} style={s.input} />
          <button type="submit" style={s.btnBlue}>Buscar</button>
        </form>
        <select value={confFilter}
          onChange={e => { setConfFilter(e.target.value); setTimeout(() => load(1), 0); }} style={s.select}>
          <option value="">Toda confirmacion</option>
          <option value="confirmado">Confirmados</option>
          <option value="no_responde">No responde</option>
          <option value="cancelado">Cancelados</option>
          <option value="pendiente">Sin confirmar</option>
        </select>
      </div>

      <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '0.5rem' }}>
        {formatNumber(pagination.total)} personeros en reserva
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Cargando...</div>
      ) : reservas.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b', background: '#fff',
          borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          Sin reservas registradas
        </div>
      ) : (
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead>
              <tr>
                {['DNI','Apellidos y Nombres','Region','Local asignado','Confirmacion','Contacto',''].map(h => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reservas.map(p => {
                const c = CONF[p.confirmacionReal] || CONF.pendiente;
                return (
                  <tr key={p._id}>
                    <td style={s.td}><code>{p.dni}</code></td>
                    <td style={s.td}>
                      <strong>{p.apellidoPaterno} {p.apellidoMaterno}</strong>, {p.nombres}
                      {p.notas && <div style={{ fontSize: '0.71rem', color: '#64748b', marginTop: 2 }}>📝 {p.notas}</div>}
                    </td>
                    <td style={s.td}>{p.region}</td>
                    <td style={s.td}>
                      <code style={{ fontSize: '0.78rem' }}>{p.assignedLocalId || '—'}</code>
                    </td>
                    <td style={s.td}>
                      <span style={{ padding: '0.2rem 0.55rem', borderRadius: '10px', fontSize: '0.71rem',
                        fontWeight: 600, background: c.bg, color: c.color }}>{c.label}</span>
                    </td>
                    <td style={s.td}>
                      {p.telefono && <div style={{ fontSize: '0.8rem' }}>📱 {p.telefono}</div>}
                    </td>
                    <td style={s.td}>
                      <button onClick={() => setPromover(p)} style={s.btnGreen}>
                        Promover a mesa
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.pages > 1 && (
        <div style={s.pagination}>
          <button onClick={() => load(pagination.page - 1)} disabled={pagination.page <= 1} style={s.pageBtn}>
            ← Anterior
          </button>
          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
            {pagination.page} / {pagination.pages}
          </span>
          <button onClick={() => load(pagination.page + 1)} disabled={pagination.page >= pagination.pages} style={s.pageBtn}>
            Siguiente →
          </button>
        </div>
      )}

      {promover && (
        <PromoverModal personero={promover} onClose={() => setPromover(null)}
          onDone={() => { setPromover(null); load(pagination.page); }} />
      )}
    </div>
  );
}

const s = {
  filters:   { display: 'flex', gap: '0.6rem', marginBottom: '0.75rem', flexWrap: 'wrap' },
  searchForm:{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: 240 },
  input:     { flex: 1, padding: '0.55rem 0.75rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.87rem' },
  select:    { padding: '0.55rem 0.75rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.85rem' },
  btnBlue:   { padding: '0.55rem 1rem', background: '#2563eb', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' },
  btnGreen:  { padding: '0.3rem 0.65rem', background: '#dcfce7', border: '1px solid #86efac',
    color: '#166534', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' },
  tableWrap: { background: '#fff', borderRadius: '12px', overflow: 'auto',
    border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  table:     { width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' },
  th:        { textAlign: 'left', padding: '0.65rem 0.7rem', borderBottom: '2px solid #e2e8f0',
    color: '#64748b', fontWeight: 600, background: '#f8fafc', whiteSpace: 'nowrap' },
  td:        { padding: '0.55rem 0.7rem', borderBottom: '1px solid #f1f5f9', color: '#334155', verticalAlign: 'top' },
  pagination:{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem',
    marginTop: '1rem', padding: '0.75rem' },
  pageBtn:   { padding: '0.45rem 0.9rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '6px', cursor: 'pointer', fontSize: '0.83rem' },
};

const mS = {
  overlay:  { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 500,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' },
  box:      { background: '#fff', borderRadius: '14px', padding: '1.5rem', width: '100%',
    maxWidth: 500, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
  label:    { display: 'block', fontSize: '0.77rem', fontWeight: 600, color: '#64748b',
    marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.05em' },
  input:    { width: '100%', padding: '0.6rem', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', fontSize: '0.9rem', boxSizing: 'border-box' },
  error:    { background: '#fee2e2', color: '#dc2626', padding: '0.5rem 0.75rem',
    borderRadius: '6px', fontSize: '0.85rem', marginBottom: '0.75rem' },
  btnCancel:{ padding: '0.5rem 1.1rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '8px', cursor: 'pointer', fontSize: '0.88rem' },
  btnSave:  { padding: '0.5rem 1.3rem', background: '#16a34a', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem' },
};
