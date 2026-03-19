import { useState, useEffect, useRef } from 'react';
import { personeroAPI } from '../../utils/api';
import { PERSONERO_STATUS, formatNumber } from '../../utils/coverage';

const CONFIRMACION = {
  pendiente:   { label: 'Sin confirmar', color: '#64748b', bg: '#f1f5f9' },
  confirmado:  { label: 'Confirmado',    color: '#16a34a', bg: '#dcfce7' },
  no_responde: { label: 'No responde',   color: '#d97706', bg: '#fef3c7' },
  cancelado:   { label: 'Cancelado',     color: '#dc2626', bg: '#fee2e2' },
};

function ConfirmBadge({ value }) {
  const c = CONFIRMACION[value] || CONFIRMACION.pendiente;
  return (
    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '10px', fontSize: '0.71rem',
      fontWeight: 600, background: c.bg, color: c.color, whiteSpace: 'nowrap' }}>
      {c.label}
    </span>
  );
}

function EditModal({ personero, onClose, onSaved }) {
  const [conf, setConf]     = useState(personero.confirmacionReal || 'pendiente');
  const [notas, setNotas]   = useState(personero.notas || '');
  const [loading, setLoading] = useState(false);

  const save = async () => {
    setLoading(true);
    try {
      await personeroAPI.updateConfirmacion(personero._id, { confirmacionReal: conf, notas });
      onSaved();
    } catch (e) {
      alert(e.response?.data?.error || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={mS.overlay} onClick={onClose}>
      <div style={mS.box} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', color: '#1e293b' }}>
          Estado — {personero.apellidoPaterno}, {personero.nombres}
        </h3>
        <div style={{ marginBottom: '0.75rem' }}>
          <label style={mS.label}>Confirmacion real del coordinador</label>
          <select value={conf} onChange={e => setConf(e.target.value)} style={mS.select}>
            <option value="pendiente">Sin confirmar (pendiente)</option>
            <option value="confirmado">Confirmado — va seguro</option>
            <option value="no_responde">No responde — en riesgo de baja</option>
            <option value="cancelado">Cancelado — necesita reemplazo urgente</option>
          </select>
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <label style={mS.label}>Notas del coordinador</label>
          <textarea value={notas} onChange={e => setNotas(e.target.value)} rows={3}
            placeholder="Ej: Solo disponible AM, historial de conflictos en local X..."
            style={mS.textarea} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={mS.btnCancel}>Cancelar</button>
          <button onClick={save} disabled={loading} style={mS.btnSave}>
            {loading ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PrintView({ localId, ubigeo, onClose }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    personeroAPI.exportByLocal(ubigeo, localId)
      .then(r => setData(r.data))
      .catch(() => alert('Error al cargar datos'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={mS.overlay}>
      <div style={{ ...mS.box, maxWidth: 400, textAlign: 'center', padding: '2rem' }}>
        Cargando lista...
      </div>
    </div>
  );

  const fecha = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div style={mS.overlay}>
      <div style={{ ...mS.box, maxWidth: 960, maxHeight: '92vh', overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, color: '#1e293b' }}>Lista Personeros — Local {localId}</h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => window.print()} style={{ ...mS.btnSave, background: '#16a34a' }}>
              Imprimir / PDF
            </button>
            <button onClick={onClose} style={mS.btnCancel}>Cerrar</button>
          </div>
        </div>

        <div id="print-area" style={{ fontFamily: 'Arial,sans-serif', fontSize: '12px' }}>
          <div style={{ textAlign: 'center', marginBottom: '0.6rem' }}>
            <h2 style={{ margin: 0, fontSize: '13px', textTransform: 'uppercase' }}>
              Renovacion Popular — Elecciones Generales 2026
            </h2>
            <p style={{ margin: '2px 0', color: '#64748b', fontSize: '11px' }}>
              Local: <strong>{localId}</strong> &nbsp;|&nbsp; Ubigeo: {ubigeo} &nbsp;|&nbsp; {fecha}
            </p>
          </div>

          {data?.resumen && (
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.6rem',
              background: '#f8fafc', padding: '0.4rem 0.7rem', borderRadius: '6px',
              fontSize: '11px', flexWrap: 'wrap', border: '1px solid #e2e8f0' }}>
              <span>Total: <strong>{data.resumen.total}</strong></span>
              <span style={{ color: '#16a34a' }}>Confirmados: <strong>{data.resumen.confirmados}</strong></span>
              <span style={{ color: '#64748b' }}>Sin confirmar: <strong>{data.resumen.pendientes}</strong></span>
              <span style={{ color: '#d97706' }}>No responde: <strong>{data.resumen.no_responde}</strong></span>
              <span style={{ color: '#dc2626' }}>Cancelados: <strong>{data.resumen.cancelados}</strong></span>
              <span style={{ color: '#7c3aed' }}>Reservas: <strong>{data.resumen.reservas}</strong></span>
            </div>
          )}

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
            <thead>
              <tr style={{ background: '#1e3a5f', color: '#fff' }}>
                {['#','DNI','Apellidos y Nombres','Mesa(s)','Celular','Confirmacion','Notas'].map(h => (
                  <th key={h} style={{ padding: '5px 7px', textAlign: 'left', fontWeight: 600,
                    borderBottom: '1px solid #3b5998' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.personeros?.map((p, i) => (
                <tr key={p._id} style={{ background: i % 2 === 0 ? '#fff' : '#f8fafc' }}>
                  <td style={ptd}>{i + 1}</td>
                  <td style={ptd}><strong>{p.dni}</strong></td>
                  <td style={ptd}>
                    {p.apellidoPaterno} {p.apellidoMaterno}, {p.nombres}
                    {p.esForaneo && <span style={{ color: '#7c3aed' }}> [foraneo]</span>}
                    {p.registradoAsistido && <span style={{ color: '#0891b2' }}> [asistido]</span>}
                  </td>
                  <td style={ptd}>
                    {p.assignmentStatus === 'reserva'
                      ? <strong style={{ color: '#7c3aed' }}>RESERVA</strong>
                      : (p.assignedMesas?.join(', ') || '-')}
                  </td>
                  <td style={ptd}>{p.telefono || '-'}</td>
                  <td style={{ ...ptd, color: CONFIRMACION[p.confirmacionReal]?.color }}>
                    {CONFIRMACION[p.confirmacionReal]?.label || '-'}
                  </td>
                  <td style={{ ...ptd, fontSize: '10px', color: '#64748b' }}>{p.notas || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p style={{ fontSize: '10px', color: '#94a3b8', textAlign: 'right', marginTop: '0.4rem' }}>
            Generado: {new Date().toLocaleString('es-PE')}
          </p>
        </div>
      </div>
    </div>
  );
}

const ptd = { padding: '4px 7px', borderBottom: '1px solid #e2e8f0', verticalAlign: 'top' };

export default function PersoneroList() {
  const [personeros, setPersoneros]     = useState([]);
  const [pagination, setPagination]     = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confFilter, setConfFilter]     = useState('');
  const [editTarget, setEditTarget]     = useState(null);
  const [printTarget, setPrintTarget]   = useState(null);
  const [stats, setStats]               = useState(null);

  const load = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (search)       params.search      = search;
      if (statusFilter) params.status      = statusFilter;
      if (confFilter)   params.confirmacion = confFilter;
      const [res, st] = await Promise.all([
        personeroAPI.list(params),
        page === 1 ? personeroAPI.stats() : Promise.resolve(null),
      ]);
      setPersoneros(res.data.personeros);
      setPagination(res.data.pagination);
      if (st) setStats(st.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div>
      {stats && (
        <div style={s.chips}>
          <Chip label="Total"      value={stats.total}     color="#334155" />
          <Chip label="Asignados"  value={stats.asignado}  color="#2563eb" />
          <Chip label="Confirmados" value={stats.confirmado} color="#16a34a" />
          <Chip label="Reservas"   value={stats.reserva}   color="#7c3aed" />
          <Chip label="Conf. real" value={stats.confirmacion?.confirmado || 0} color="#059669" />
          <Chip label="No responde" value={stats.confirmacion?.no_responde || 0} color="#d97706" />
          <Chip label="Cancelados" value={stats.confirmacion?.cancelado || 0} color="#dc2626" />
        </div>
      )}

      <div style={s.filters}>
        <form onSubmit={e => { e.preventDefault(); load(1); }} style={s.searchForm}>
          <input type="text" placeholder="Buscar DNI o nombre..." value={search}
            onChange={e => setSearch(e.target.value)} style={s.input} />
          <button type="submit" style={s.btnBlue}>Buscar</button>
        </form>
        <select value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setTimeout(() => load(1), 0); }} style={s.select}>
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendiente</option>
          <option value="asignado">Asignado</option>
          <option value="reserva">Reserva</option>
          <option value="confirmado">Confirmado</option>
        </select>
        <select value={confFilter}
          onChange={e => { setConfFilter(e.target.value); setTimeout(() => load(1), 0); }} style={s.select}>
          <option value="">Toda confirmacion</option>
          <option value="confirmado">Confirmados</option>
          <option value="no_responde">No responde</option>
          <option value="cancelado">Cancelados</option>
          <option value="pendiente">Sin confirmar</option>
        </select>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
          {formatNumber(pagination.total)} personeros
        </span>
        <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
          Usa el filtro por localId para imprimir lista PDF por local
        </span>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Cargando...</div>
      ) : (
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead>
              <tr>
                {['DNI','Apellidos y Nombres','Region','Mesa','Estado asig.','Confirmacion real','Contacto',''].map(h => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {personeros.map(p => {
                const st = PERSONERO_STATUS[p.assignmentStatus] || PERSONERO_STATUS.pendiente;
                return (
                  <tr key={p._id}
                    style={{ background: p.confirmacionReal === 'cancelado' ? '#fff5f5' : 'transparent' }}>
                    <td style={s.td}>
                      <code style={{ fontSize: '0.82rem' }}>{p.dni}</code>
                      {p.registradoAsistido && <span style={s.tagBlue}>asistido</span>}
                      {p.esForaneo          && <span style={s.tagPurple}>foraneo</span>}
                    </td>
                    <td style={s.td}>
                      <strong>{p.apellidoPaterno} {p.apellidoMaterno}</strong>, {p.nombres}
                      {p.notas && (
                        <div style={{ fontSize: '0.71rem', color: '#64748b', marginTop: 2 }}>
                          📝 {p.notas}
                        </div>
                      )}
                    </td>
                    <td style={s.td}>{p.region}</td>
                    <td style={s.td}>
                      {p.assignmentStatus === 'reserva'
                        ? <span style={{ color: '#7c3aed', fontWeight: 700, fontSize: '0.72rem' }}>RESERVA</span>
                        : <code style={{ fontSize: '0.78rem' }}>{p.assignedMesas?.[0] || '-'}</code>}
                    </td>
                    <td style={s.td}>
                      <span style={{ padding: '0.2rem 0.55rem', borderRadius: '10px', fontSize: '0.71rem',
                        fontWeight: 600, background: `${st.color}20`, color: st.color }}>
                        {st.label}
                      </span>
                    </td>
                    <td style={s.td}><ConfirmBadge value={p.confirmacionReal} /></td>
                    <td style={s.td}>
                      {p.telefono && <div style={{ fontSize: '0.8rem' }}>📱 {p.telefono}</div>}
                      {p.correo   && <div style={{ fontSize: '0.71rem', color: '#64748b' }}>✉ {p.correo}</div>}
                    </td>
                    <td style={s.td}>
                      <button onClick={() => setEditTarget(p)} style={s.btnEdit}>
                        ✏️ Estado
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

      {editTarget && (
        <EditModal personero={editTarget} onClose={() => setEditTarget(null)}
          onSaved={() => { setEditTarget(null); load(pagination.page); }} />
      )}
      {printTarget && (
        <PrintView localId={printTarget.localId} ubigeo={printTarget.ubigeo}
          onClose={() => setPrintTarget(null)} />
      )}
    </div>
  );
}

function Chip({ label, value, color }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px',
      padding: '0.35rem 0.7rem', textAlign: 'center', minWidth: 72 }}>
      <div style={{ fontSize: '1.05rem', fontWeight: 700, color }}>{formatNumber(value)}</div>
      <div style={{ fontSize: '0.62rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
    </div>
  );
}

const s = {
  chips:     { display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' },
  filters:   { display: 'flex', gap: '0.6rem', marginBottom: '0.75rem', flexWrap: 'wrap' },
  searchForm:{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: 240 },
  input:     { flex: 1, padding: '0.55rem 0.75rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.87rem' },
  select:    { padding: '0.55rem 0.75rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.85rem' },
  btnBlue:   { padding: '0.55rem 1rem', background: '#2563eb', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' },
  btnEdit:   { padding: '0.28rem 0.55rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '6px', cursor: 'pointer', fontSize: '0.73rem', whiteSpace: 'nowrap' },
  tableWrap: { background: '#fff', borderRadius: '12px', overflow: 'auto',
    border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  table:     { width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' },
  th:        { textAlign: 'left', padding: '0.65rem 0.7rem', borderBottom: '2px solid #e2e8f0',
    color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap', background: '#f8fafc' },
  td:        { padding: '0.55rem 0.7rem', borderBottom: '1px solid #f1f5f9', color: '#334155', verticalAlign: 'top' },
  tagBlue:   { marginLeft: 4, fontSize: '0.63rem', background: '#dbeafe', color: '#1d4ed8',
    borderRadius: 4, padding: '1px 5px' },
  tagPurple: { marginLeft: 4, fontSize: '0.63rem', background: '#ede9fe', color: '#7c3aed',
    borderRadius: 4, padding: '1px 5px' },
  pagination:{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem',
    marginTop: '1rem', padding: '0.75rem' },
  pageBtn:   { padding: '0.45rem 0.9rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '6px', cursor: 'pointer', fontSize: '0.83rem' },
};

const mS = {
  overlay:  { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 500,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' },
  box:      { background: '#fff', borderRadius: '14px', padding: '1.5rem', width: '100%',
    maxWidth: 560, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
  label:    { display: 'block', fontSize: '0.77rem', fontWeight: 600, color: '#64748b',
    marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.05em' },
  select:   { width: '100%', padding: '0.6rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.9rem' },
  textarea: { width: '100%', padding: '0.6rem', border: '1.5px solid #e2e8f0', borderRadius: '8px',
    fontSize: '0.85rem', resize: 'vertical', boxSizing: 'border-box' },
  btnCancel:{ padding: '0.5rem 1.1rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '8px', cursor: 'pointer', fontSize: '0.88rem' },
  btnSave:  { padding: '0.5rem 1.3rem', background: '#2563eb', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem' },
};
