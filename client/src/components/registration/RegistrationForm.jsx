import { useState } from 'react';
import { personeroAPI } from '../../utils/api';

export default function RegistrationForm() {
  const [form, setForm] = useState({
    dni: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '',
    telefono: '', correo: '', region: '', provincia: '', distrito: '',
    grupoVotacion: '', referente: '', afiliado: false, experiencia: false,
  });
  const [dniStatus, setDniStatus] = useState(null); // null, 'checking', 'available', 'exists'
  const [submitStatus, setSubmitStatus] = useState(null); // null, 'sending', 'success', 'error'
  const [errorMsg, setErrorMsg] = useState('');

  const updateField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const checkDni = async () => {
    if (form.dni.length !== 8) return;
    setDniStatus('checking');
    try {
      const res = await personeroAPI.validateDni(form.dni);
      setDniStatus(res.data.exists ? 'exists' : 'available');
    } catch {
      setDniStatus(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (dniStatus === 'exists') return;
    setSubmitStatus('sending');
    setErrorMsg('');
    try {
      await personeroAPI.create(form);
      setSubmitStatus('success');
    } catch (err) {
      setSubmitStatus('error');
      setErrorMsg(err.response?.data?.error || 'Error al registrar');
    }
  };

  if (submitStatus === 'success') {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
            <h2 style={{ color: '#16a34a', margin: '0 0 0.5rem' }}>¡Registro Exitoso!</h2>
            <p style={{ color: '#64748b' }}>Tu registro como personero ha sido recibido. Te contactaremos pronto.</p>
            <button
              onClick={() => { setSubmitStatus(null); setForm({ dni: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '', telefono: '', correo: '', region: '', provincia: '', distrito: '', grupoVotacion: '', referente: '', afiliado: false, experiencia: false }); setDniStatus(null); }}
              style={styles.btn}
            >
              Registrar otro personero
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>🗳️ Registro de Personero</h1>
          <p style={styles.subtitle}>Elecciones Generales 2026</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {errorMsg && <div style={styles.error}>{errorMsg}</div>}

          {/* DNI */}
          <div style={styles.field}>
            <label style={styles.label}>DNI *</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                maxLength={8}
                value={form.dni}
                onChange={e => { updateField('dni', e.target.value.replace(/\D/g, '')); setDniStatus(null); }}
                onBlur={checkDni}
                style={styles.input}
                placeholder="12345678"
                required
              />
              {dniStatus === 'checking' && <span style={styles.dniMsg}>⏳</span>}
              {dniStatus === 'available' && <span style={{ ...styles.dniMsg, color: '#16a34a' }}>✅ Disponible</span>}
              {dniStatus === 'exists' && <span style={{ ...styles.dniMsg, color: '#dc2626' }}>❌ Ya registrado</span>}
            </div>
          </div>

          {/* Names */}
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Nombres *</label>
              <input type="text" value={form.nombres} onChange={e => updateField('nombres', e.target.value)} style={styles.input} required />
            </div>
          </div>
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Apellido Paterno *</label>
              <input type="text" value={form.apellidoPaterno} onChange={e => updateField('apellidoPaterno', e.target.value)} style={styles.input} required />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Apellido Materno</label>
              <input type="text" value={form.apellidoMaterno} onChange={e => updateField('apellidoMaterno', e.target.value)} style={styles.input} />
            </div>
          </div>

          {/* Contact */}
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Celular *</label>
              <input type="tel" value={form.telefono} onChange={e => updateField('telefono', e.target.value)} style={styles.input} required />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Correo</label>
              <input type="email" value={form.correo} onChange={e => updateField('correo', e.target.value)} style={styles.input} />
            </div>
          </div>

          {/* Location */}
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Región *</label>
              <input type="text" value={form.region} onChange={e => updateField('region', e.target.value)} style={styles.input} required />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Provincia</label>
              <input type="text" value={form.provincia} onChange={e => updateField('provincia', e.target.value)} style={styles.input} />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Distrito</label>
              <input type="text" value={form.distrito} onChange={e => updateField('distrito', e.target.value)} style={styles.input} />
            </div>
          </div>

          {/* Voting group */}
          <div style={styles.field}>
            <label style={styles.label}>Grupo de Votación (Nro. Mesa) *</label>
            <input
              type="text"
              maxLength={6}
              value={form.grupoVotacion}
              onChange={e => updateField('grupoVotacion', e.target.value.replace(/\D/g, ''))}
              style={styles.input}
              placeholder="000123"
              required
            />
          </div>

          {/* Extra */}
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Referente</label>
              <input type="text" value={form.referente} onChange={e => updateField('referente', e.target.value)} style={styles.input} />
            </div>
          </div>

          <div style={styles.row}>
            <label style={styles.checkbox}>
              <input type="checkbox" checked={form.afiliado} onChange={e => updateField('afiliado', e.target.checked)} />
              Afiliado al partido
            </label>
            <label style={styles.checkbox}>
              <input type="checkbox" checked={form.experiencia} onChange={e => updateField('experiencia', e.target.checked)} />
              Experiencia previa
            </label>
          </div>

          <button
            type="submit"
            disabled={submitStatus === 'sending' || dniStatus === 'exists'}
            style={{ ...styles.btn, opacity: submitStatus === 'sending' ? 0.7 : 1 }}
          >
            {submitStatus === 'sending' ? 'Registrando...' : 'Registrarme como Personero'}
          </button>
        </form>

        <div style={styles.footer}>
          <a href="/login" style={styles.link}>¿Ya tienes cuenta? Inicia sesión</a>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #1e3a5f 0%, #2d5a87 50%, #1e3a5f 100%)',
    padding: '2rem 1rem',
  },
  card: {
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
    padding: '2rem',
    maxWidth: '600px',
    width: '100%',
  },
  header: { textAlign: 'center', marginBottom: '1.5rem' },
  title: { fontSize: '1.5rem', fontWeight: 700, color: '#1e3a5f', margin: 0 },
  subtitle: { color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' },
  form: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  row: { display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
  field: { display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1, minWidth: '150px' },
  label: { fontSize: '0.8rem', fontWeight: 600, color: '#334155' },
  input: { padding: '0.6rem 0.8rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' },
  checkbox: { display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#475569', cursor: 'pointer' },
  btn: {
    padding: '0.85rem', background: 'linear-gradient(135deg, #c62828, #d32f2f)', color: '#fff',
    border: 'none', borderRadius: '8px', fontSize: '1rem', fontWeight: 600, cursor: 'pointer', marginTop: '0.5rem',
  },
  error: { background: '#fee2e2', color: '#dc2626', padding: '0.75rem', borderRadius: '8px', fontSize: '0.9rem' },
  dniMsg: { display: 'flex', alignItems: 'center', fontSize: '0.8rem', whiteSpace: 'nowrap' },
  footer: { textAlign: 'center', marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' },
  link: { color: '#2563eb', textDecoration: 'none', fontSize: '0.9rem' },
};
