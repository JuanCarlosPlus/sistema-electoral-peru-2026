import { useState, useEffect } from 'react';
import { parametroAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

export default function ParametrosView() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [parametros, setParametros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editClave, setEditClave] = useState(null);
  const [editValor, setEditValor] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ clave: '', valor: '', descripcion: '', tipo: 'texto' });

  const fetchParametros = async () => {
    try {
      setLoading(true);
      const { data } = await parametroAPI.list();
      setParametros(data.data);
    } catch {
      setError('Error al cargar parámetros');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchParametros(); }, []);

  const handleSeed = async () => {
    try {
      const { data } = await parametroAPI.seed();
      setSuccess(data.message);
      fetchParametros();
    } catch {
      setError('Error al crear parámetros por defecto');
    }
  };

  const handleSaveEdit = async (clave) => {
    try {
      await parametroAPI.update(clave, { valor: editValor });
      setEditClave(null);
      setSuccess('Parámetro actualizado');
      fetchParametros();
    } catch {
      setError('Error al actualizar parámetro');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await parametroAPI.create(form);
      setShowForm(false);
      setForm({ clave: '', valor: '', descripcion: '', tipo: 'texto' });
      setSuccess('Parámetro creado');
      fetchParametros();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al crear parámetro');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>⚙️ Parámetros del Sistema</h2>
        {isAdmin && (
          <div style={styles.actions}>
            <button style={styles.seedBtn} onClick={handleSeed}>Crear Parámetros por Defecto</button>
            <button style={styles.addBtn} onClick={() => setShowForm(true)}>+ Nuevo Parámetro</button>
          </div>
        )}
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.success}>{success}</div>}

      {showForm && isAdmin && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitle}>Nuevo Parámetro</h3>
          <form onSubmit={handleCreate} style={styles.form}>
            <div style={styles.row}>
              <div style={styles.field}>
                <label style={styles.label}>Clave</label>
                <input style={styles.input} value={form.clave} onChange={e => setForm({ ...form, clave: e.target.value })} required placeholder="mi_parametro" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Tipo</label>
                <select style={styles.input} value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}>
                  <option value="texto">Texto</option>
                  <option value="numero">Número</option>
                  <option value="boolean">Boolean</option>
                </select>
              </div>
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Descripción</label>
              <input style={styles.input} value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} placeholder="Descripción del parámetro" />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Valor</label>
              <textarea style={{ ...styles.input, minHeight: '80px', resize: 'vertical' }} value={form.valor} onChange={e => setForm({ ...form, valor: e.target.value })} required />
            </div>
            <div style={styles.formActions}>
              <button type="submit" style={styles.saveBtn}>Crear</button>
              <button type="button" style={styles.cancelBtn} onClick={() => setShowForm(false)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p style={styles.loading}>Cargando...</p>
      ) : (
        <div style={styles.cardsGrid}>
          {parametros.map((p) => (
            <div key={p._id} style={styles.paramCard}>
              <div style={styles.paramHeader}>
                <span style={styles.paramClave}>{p.clave}</span>
                <span style={styles.paramTipo}>{p.tipo}</span>
              </div>
              {p.descripcion && <p style={styles.paramDesc}>{p.descripcion}</p>}
              {editClave === p.clave ? (
                <div style={{ marginTop: '0.5rem' }}>
                  <textarea
                    style={{ ...styles.input, minHeight: '80px', resize: 'vertical', width: '100%' }}
                    value={editValor}
                    onChange={e => setEditValor(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <button style={styles.saveBtn} onClick={() => handleSaveEdit(p.clave)}>Guardar</button>
                    <button style={styles.cancelBtn} onClick={() => setEditClave(null)}>Cancelar</button>
                  </div>
                </div>
              ) : (
                <div style={styles.paramValorWrap}>
                  <div style={styles.paramValor}>{p.valor}</div>
                  {isAdmin && (
                    <button style={styles.editBtn} onClick={() => { setEditClave(p.clave); setEditValor(p.valor); }}>Editar</button>
                  )}
                </div>
              )}
            </div>
          ))}
          {parametros.length === 0 && (
            <p style={{ textAlign: 'center', color: '#94a3b8', gridColumn: '1/-1' }}>
              No hay parámetros. Use "Crear Parámetros por Defecto".
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { padding: '1.5rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' },
  title: { margin: 0, fontSize: '1.4rem', color: '#1e293b' },
  actions: { display: 'flex', gap: '0.75rem' },
  seedBtn: { padding: '0.5rem 1rem', background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 },
  addBtn: { padding: '0.5rem 1rem', background: '#1e40af', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 },
  error: { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' },
  success: { background: '#f0fdf4', color: '#16a34a', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' },
  formCard: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.25rem', marginBottom: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  formTitle: { margin: '0 0 1rem', fontSize: '1.05rem', color: '#334155' },
  form: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  row: { display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
  field: { flex: 1, minWidth: '200px' },
  label: { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.3rem' },
  input: { width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' },
  formActions: { display: 'flex', gap: '0.75rem' },
  saveBtn: { padding: '0.45rem 1rem', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 500, fontSize: '0.82rem' },
  cancelBtn: { padding: '0.45rem 1rem', background: '#94a3b8', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 500, fontSize: '0.82rem' },
  loading: { textAlign: 'center', color: '#94a3b8', padding: '2rem' },
  cardsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '1rem' },
  paramCard: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  paramHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' },
  paramClave: { fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 600, color: '#1e40af', background: '#eff6ff', padding: '0.15rem 0.5rem', borderRadius: '4px' },
  paramTipo: { fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' },
  paramDesc: { fontSize: '0.8rem', color: '#64748b', margin: '0 0 0.5rem' },
  paramValorWrap: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' },
  paramValor: { fontSize: '0.85rem', color: '#334155', lineHeight: 1.5, background: '#f8fafc', padding: '0.5rem', borderRadius: '6px', flex: 1, wordBreak: 'break-word' },
  editBtn: { padding: '0.3rem 0.6rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '0.75rem', whiteSpace: 'nowrap', flexShrink: 0 },
};
