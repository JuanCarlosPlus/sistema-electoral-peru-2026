import { useState } from 'react';
import { personeroAPI } from '../../utils/api';

export default function PersoneroModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({
    dni: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '',
    telefono: '', correo: '', region: '', provincia: '', distrito: '',
    direccion: '', fechaNacimiento: '', ubigeo: '',
    grupoVotacion: '', referente: '', afiliado: false, experiencia: false,
  });
  const [dniStatus, setDniStatus] = useState(null);
  const [dniLocked, setDniLocked] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const updateField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const checkDni = async () => {
    if (form.dni.length !== 8) return;
    setDniStatus('checking');
    try {
      const [validateRes, lookupRes] = await Promise.all([
        personeroAPI.validateDni(form.dni),
        personeroAPI.lookupDni(form.dni).catch(() => null),
      ]);
      if (validateRes.data.exists) { setDniStatus('exists'); return; }
      setDniStatus('available');
      if (lookupRes?.data?.found) {
        const d = lookupRes.data.data;
        setForm(prev => ({
          ...prev,
          nombres: d.nombres || prev.nombres,
          apellidoPaterno: d.apellidoPaterno || prev.apellidoPaterno,
          apellidoMaterno: d.apellidoMaterno || prev.apellidoMaterno,
          region: d.departamento || prev.region,
          provincia: d.provincia || prev.provincia,
          distrito: d.distrito || prev.distrito,
          direccion: d.direccion || prev.direccion,
          ubigeo: d.ubigeo || prev.ubigeo,
          fechaNacimiento: d.fechaNacimiento || prev.fechaNacimiento,
        }));
        setDniLocked(true);
      }
    } catch { setDniStatus(null); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (dniStatus === 'exists') return;
    setSubmitStatus('sending');
    setErrorMsg('');
    try {
      await personeroAPI.create(form);
      onSuccess?.();
    } catch (err) {
      setSubmitStatus('error');
      setErrorMsg(err.response?.data?.error || 'Error al registrar');
    }
  };

  const lockedStyle = dniLocked ? { ...s.input, background: '#f1f5f9', color: '#475569' } : s.input;

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        <div style={s.header}>
          <h2 style={s.title}>Nuevo Personero</h2>
          <button onClick={onClose} style={s.closeBtn}>X</button>
        </div>

        <form onSubmit={handleSubmit} style={s.form}>
          {errorMsg && <div style={s.error}>{errorMsg}</div>}

          <div style={s.field}>
            <label style={s.label}>DNI *</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input type="text" maxLength={8} value={form.dni} style={s.input} placeholder="12345678" required
                onChange={e => { updateField('dni', e.target.value.replace(/\D/g, '')); setDniStatus(null); setDniLocked(false); }}
                onBlur={checkDni} />
              {dniStatus === 'checking' && <span style={s.dniMsg}>Consultando...</span>}
              {dniStatus === 'available' && <span style={{ ...s.dniMsg, color: '#16a34a' }}>Disponible</span>}
              {dniStatus === 'exists' && <span style={{ ...s.dniMsg, color: '#dc2626' }}>Ya registrado</span>}
            </div>
          </div>

          <div style={s.row}>
            <div style={s.field}>
              <label style={s.label}>Nombres *</label>
              <input type="text" value={form.nombres} disabled={dniLocked} style={lockedStyle} required
                onChange={e => updateField('nombres', e.target.value)} />
            </div>
          </div>

          <div style={s.row}>
            <div style={s.field}>
              <label style={s.label}>Ap. Paterno *</label>
              <input type="text" value={form.apellidoPaterno} disabled={dniLocked} style={lockedStyle} required
                onChange={e => updateField('apellidoPaterno', e.target.value)} />
            </div>
            <div style={s.field}>
              <label style={s.label}>Ap. Materno</label>
              <input type="text" value={form.apellidoMaterno} disabled={dniLocked} style={lockedStyle}
                onChange={e => updateField('apellidoMaterno', e.target.value)} />
            </div>
          </div>

          <div style={s.row}>
            <div style={s.field}>
              <label style={s.label}>Celular *</label>
              <input type="tel" value={form.telefono} onChange={e => updateField('telefono', e.target.value)} style={s.input} required />
            </div>
            <div style={s.field}>
              <label style={s.label}>Correo</label>
              <input type="email" value={form.correo} onChange={e => updateField('correo', e.target.value)} style={s.input} />
            </div>
          </div>

          <div style={s.row}>
            <div style={s.field}>
              <label style={s.label}>Region *</label>
              <input type="text" value={form.region} disabled={dniLocked} style={lockedStyle} required
                onChange={e => updateField('region', e.target.value)} />
            </div>
            <div style={s.field}>
              <label style={s.label}>Provincia</label>
              <input type="text" value={form.provincia} disabled={dniLocked} style={lockedStyle}
                onChange={e => updateField('provincia', e.target.value)} />
            </div>
            <div style={s.field}>
              <label style={s.label}>Distrito</label>
              <input type="text" value={form.distrito} disabled={dniLocked} style={lockedStyle}
                onChange={e => updateField('distrito', e.target.value)} />
            </div>
          </div>

          <div style={s.field}>
            <label style={s.label}>Grupo Votacion (Mesa) *</label>
            <input type="text" maxLength={6} value={form.grupoVotacion} style={s.input} placeholder="000123" required
              onChange={e => updateField('grupoVotacion', e.target.value.replace(/\D/g, ''))} />
          </div>

          <div style={s.field}>
            <label style={s.label}>Referente</label>
            <input type="text" value={form.referente} onChange={e => updateField('referente', e.target.value)} style={s.input} />
          </div>

          <div style={s.row}>
            <label style={s.checkbox}>
              <input type="checkbox" checked={form.afiliado} onChange={e => updateField('afiliado', e.target.checked)} />
              Afiliado
            </label>
            <label style={s.checkbox}>
              <input type="checkbox" checked={form.experiencia} onChange={e => updateField('experiencia', e.target.checked)} />
              Experiencia previa
            </label>
          </div>

          <button type="submit" disabled={submitStatus === 'sending' || dniStatus === 'exists'}
            style={{ ...s.btn, opacity: submitStatus === 'sending' ? 0.7 : 1 }}>
            {submitStatus === 'sending' ? 'Registrando...' : 'Registrar Personero'}
          </button>
        </form>
      </div>
    </div>
  );
}

const s = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex',
    alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem',
  },
  modal: {
    background: '#fff', borderRadius: '12px', padding: '1.5rem', width: '100%',
    maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
  title: { margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#1e293b' },
  closeBtn: {
    background: '#f1f5f9', border: 'none', borderRadius: '6px', padding: '0.4rem 0.7rem',
    cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#64748b',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  row: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  field: { display: 'flex', flexDirection: 'column', gap: '0.2rem', flex: 1, minWidth: '140px' },
  label: { fontSize: '0.75rem', fontWeight: 600, color: '#334155' },
  input: { padding: '0.5rem 0.6rem', border: '1.5px solid #e2e8f0', borderRadius: '6px', fontSize: '0.85rem', outline: 'none' },
  checkbox: { display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#475569', cursor: 'pointer' },
  btn: {
    padding: '0.7rem', background: '#c62828', color: '#fff',
    border: 'none', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer',
  },
  error: { background: '#fee2e2', color: '#dc2626', padding: '0.6rem', borderRadius: '6px', fontSize: '0.85rem' },
  dniMsg: { fontSize: '0.75rem', whiteSpace: 'nowrap' },
};
