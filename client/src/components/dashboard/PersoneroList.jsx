import { useState, useEffect } from 'react';
import { personeroAPI } from '../../utils/api';
import { PERSONERO_STATUS, formatNumber } from '../../utils/coverage';
import PersoneroModal from './PersoneroModal';

export default function PersoneroList() {
  const [personeros, setPersoneros] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);

  const loadPersoneros = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await personeroAPI.list(params);
      setPersoneros(res.data.personeros);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPersoneros(); }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadPersoneros(1);
  };

  return (
    <div>
      {showModal && (
        <PersoneroModal
          onClose={() => setShowModal(false)}
          onSuccess={() => { setShowModal(false); loadPersoneros(1); }}
        />
      )}

      {/* Filters */}
      <div style={styles.filters}>
        <form onSubmit={handleSearch} style={styles.searchForm}>
          <input
            type="text"
            placeholder="Buscar por DNI o nombre..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={styles.searchInput}
          />
          <button type="submit" style={styles.searchBtn}>🔍 Buscar</button>
        </form>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setTimeout(() => loadPersoneros(1), 0); }}
          style={styles.select}
        >
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendiente</option>
          <option value="asignado">Asignado</option>
          <option value="reserva">Reserva</option>
          <option value="confirmado">Confirmado</option>
        </select>
        <button onClick={() => setShowModal(true)} style={styles.addBtn}>+ Nuevo Personero</button>
      </div>

      {/* Total */}
      <div style={styles.totalBar}>
        Total: <strong>{formatNumber(pagination.total)}</strong> personeros
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Cargando...</div>
      ) : (
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>DNI</th>
                <th style={styles.th}>Nombre</th>
                <th style={styles.th}>Región</th>
                <th style={styles.th}>Grupo Votación</th>
                <th style={styles.th}>Estado</th>
                <th style={styles.th}>Contacto</th>
              </tr>
            </thead>
            <tbody>
              {personeros.map(p => {
                const status = PERSONERO_STATUS[p.assignmentStatus] || PERSONERO_STATUS.pendiente;
                return (
                  <tr key={p._id}>
                    <td style={styles.td}><code>{p.dni}</code></td>
                    <td style={styles.td}>
                      <strong>{p.apellidoPaterno} {p.apellidoMaterno}</strong>, {p.nombres}
                    </td>
                    <td style={styles.td}>{p.region}</td>
                    <td style={styles.td}><code>{p.grupoVotacion}</code></td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.statusBadge,
                        background: `${status.color}20`,
                        color: status.color,
                      }}>
                        {status.label}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {p.telefono && <span>📱 {p.telefono}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div style={styles.pagination}>
          <button
            onClick={() => loadPersoneros(pagination.page - 1)}
            disabled={pagination.page <= 1}
            style={styles.pageBtn}
          >
            ← Anterior
          </button>
          <span style={styles.pageInfo}>
            Página {pagination.page} de {pagination.pages}
          </span>
          <button
            onClick={() => loadPersoneros(pagination.page + 1)}
            disabled={pagination.page >= pagination.pages}
            style={styles.pageBtn}
          >
            Siguiente →
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  filters: {
    display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap',
  },
  searchForm: {
    display: 'flex', gap: '0.5rem', flex: 1, minWidth: '250px',
  },
  searchInput: {
    flex: 1, padding: '0.6rem 0.8rem', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', fontSize: '0.9rem',
  },
  searchBtn: {
    padding: '0.6rem 1rem', background: '#2563eb', color: '#fff',
    border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem',
  },
  select: {
    padding: '0.6rem 0.8rem', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', fontSize: '0.9rem', minWidth: '160px',
  },
  addBtn: {
    padding: '0.6rem 1rem', background: '#16a34a', color: '#fff',
    border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600,
    fontSize: '0.85rem', whiteSpace: 'nowrap',
  },
  totalBar: {
    fontSize: '0.85rem', color: '#64748b', marginBottom: '0.75rem',
  },
  tableWrap: {
    background: '#fff', borderRadius: '12px', overflow: 'auto',
    border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' },
  th: {
    textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #e2e8f0',
    color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap', background: '#f8fafc',
  },
  td: { padding: '0.65rem 0.75rem', borderBottom: '1px solid #f1f5f9', color: '#334155' },
  statusBadge: {
    padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600,
  },
  pagination: {
    display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem',
    marginTop: '1rem', padding: '1rem',
  },
  pageBtn: {
    padding: '0.5rem 1rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem',
  },
  pageInfo: { fontSize: '0.85rem', color: '#64748b' },
};
