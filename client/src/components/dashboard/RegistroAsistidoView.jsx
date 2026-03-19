/**
 * RegistroAsistidoView — Coordinador registra a un personero sin smartphone
 * Edilberto (focus group): "Para los que tienen smartphone, el proceso digital.
 * Para los otros, yo los registro yo mismo con sus datos."
 */
import { useState } from 'react';
import { personeroAPI } from '../../utils/api';

const EMPTY = {
  dni: '', nombres: '', apellidoPaterno: '', apellidoMaterno: '',
  telefono: '', correo: '', region: '', provincia: '', distrito: '',
  ubigeo: '', grupoVotacion: '', referente: '',
  afiliado: false, experiencia: false, esForaneo: false,
};

export default function RegistroAsistidoView() {
  const [form, setForm]       = useState(EMPTY);
  const [dniCheck, setDniCheck] = useState(null); // {valid, exists}
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError]     = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const checkDni = async () => {
    if (!/^\d{8}$/.test(form.dni)) {
      setDniCheck({ valid: false });
      return;
    }
    try {
      const res = await personeroAPI.validateDni(form.dni);
      setDniCheck(res.data);
    } catch {
      setDniCheck(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{8}$/.test(form.dni)) return setError('DNI debe tener exactamente 8 digitos numericos');
    if (!form.nombres.trim())           return setError('Nombres es obligatorio');
    if (!form.apellidoPaterno.trim())   return setError('Apellido paterno es obligatorio');
    if (!form.region.trim())            return setError('Region es obligatoria');
    if (!form.provincia.trim())         return setError('Provincia es obligatoria');
    if (!form.distrito.trim())          return setError('Distrito es obligatorio');
    if (!form.grupoVotacion.trim())     return setError('Grupo de votacion es obligatorio');

    setLoading(true);
    try {
      const res = await personeroAPI.registroAsistido(form);
      setSuccess(res.data);
      setForm(EMPTY);
      setDniCheck(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ background: '#dbeafe', border: '1px solid #93c5fd', borderRadius: '10px',
        padding: '0.75rem 1rem', marginBottom: '1.25rem' }}>
        <div style={{ fontSize: '0.85rem', color: '#1e40af' }}>
          <strong>Registro Asistido</strong> — Para personeros sin smartphone o acceso a internet.
          El coordinador completa el formulario en su nombre. El registro quedara marcado como "asistido" en el sistema.
        </div>
      </div>

      {success && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', borderRadius: '10px',
          padding: '1rem', marginBottom: '1rem' }}>
          <div style={{ fontWeight: 700, color: '#15803d', marginBottom: '0.25rem' }}>
            Personero registrado exitosamente
          </div>
          <div style={{ fontSize: '0.85rem', color: '#166534' }}>
            {success.apellidoPaterno}, {success.nombres} — DNI: {success.dni}
          </div>
          <button onClick={() => setSuccess(null)}
            style={{ marginTop: '0.5rem', padding: '0.35rem 0.8rem', background: '#16a34a',
              color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}>
            Registrar otro
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={s.card}>
          <h3 style={s.cardTitle}>Verificacion de DNI</h3>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={s.label}>DNI *</label>
              <input type="text" maxLength={8} value={form.dni}
                onChange={e => { set('dni', e.target.value.replace(/\D/g, '')); setDniCheck(null); }}
                placeholder="12345678" style={s.input} />
            </div>
            <button type="button" onClick={checkDni} style={s.btnCheck}>
              Verificar DNI
            </button>
          </div>
          {dniCheck !== null && (
            <div style={{ marginTop: '0.4rem', fontSize: '0.83rem',
              color: dniCheck.exists ? '#dc2626' : (dniCheck.valid === false ? '#dc2626' : '#16a34a') }}>
              {dniCheck.valid === false
                ? 'DNI invalido. Debe tener exactamente 8 digitos.'
                : dniCheck.exists
                  ? 'Este DNI ya esta registrado en el sistema.'
                  : 'DNI disponible. Puede continuar con el registro.'}
            </div>
          )}
        </div>

        <div style={s.card}>
          <h3 style={s.cardTitle}>Datos personales</h3>
          <div style={s.row}>
            <Field label="Apellido paterno *" value={form.apellidoPaterno}
              onChange={v => set('apellidoPaterno', v)} />
            <Field label="Apellido materno" value={form.apellidoMaterno}
              onChange={v => set('apellidoMaterno', v)} />
          </div>
          <div style={s.row}>
            <Field label="Nombres *" value={form.nombres} onChange={v => set('nombres', v)} wide />
          </div>
          <div style={s.row}>
            <Field label="Telefono" value={form.telefono} onChange={v => set('telefono', v)} />
            <Field label="Correo" value={form.correo} type="email" onChange={v => set('correo', v)} />
          </div>
        </div>

        <div style={s.card}>
          <h3 style={s.cardTitle}>Ubicacion y votacion</h3>
          <div style={s.row}>
            <Field label="Region *" value={form.region} onChange={v => set('region', v)} />
            <Field label="Provincia *" value={form.provincia} onChange={v => set('provincia', v)} />
            <Field label="Distrito *" value={form.distrito} onChange={v => set('distrito', v)} />
          </div>
          <div style={s.row}>
            <Field label="Ubigeo" value={form.ubigeo} onChange={v => set('ubigeo', v)} placeholder="150101" />
            <Field label="Grupo de votacion (mesa donde vota) *" value={form.grupoVotacion}
              onChange={v => set('grupoVotacion', v)} placeholder="00123456" wide />
          </div>
          <div style={s.row}>
            <Field label="Referente" value={form.referente} onChange={v => set('referente', v)} />
          </div>
        </div>

        <div style={s.card}>
          <h3 style={s.cardTitle}>Informacion adicional</h3>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
            <CheckField label="Afiliado al partido" checked={form.afiliado}
              onChange={v => set('afiliado', v)} />
            <CheckField label="Tiene experiencia previa" checked={form.experiencia}
              onChange={v => set('experiencia', v)} />
            <CheckField label="Personero foraneo (viaja de otra ciudad)"
              checked={form.esForaneo} onChange={v => set('esForaneo', v)} />
          </div>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.75rem 1rem',
            borderRadius: '8px', marginBottom: '0.75rem', fontSize: '0.87rem' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" disabled={loading || dniCheck?.exists}
            style={{ ...s.btnSubmit, opacity: (loading || dniCheck?.exists) ? 0.6 : 1 }}>
            {loading ? 'Registrando...' : 'Registrar Personero'}
          </button>
          <button type="button" onClick={() => { setForm(EMPTY); setDniCheck(null); setError(''); }}
            style={s.btnReset}>
            Limpiar
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', placeholder, wide }) {
  return (
    <div style={{ flex: wide ? 2 : 1, minWidth: 150 }}>
      <label style={s.label}>{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder || ''} style={s.input} />
    </div>
  );
}

function CheckField({ label, checked, onChange }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem',
      cursor: 'pointer', fontSize: '0.87rem', color: '#334155' }}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}
        style={{ width: 16, height: 16 }} />
      {label}
    </label>
  );
}

const s = {
  card:     { background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0',
    padding: '1.25rem', marginBottom: '1rem' },
  cardTitle:{ margin: '0 0 1rem', fontSize: '0.95rem', fontWeight: 700, color: '#1e293b' },
  row:      { display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' },
  label:    { display: 'block', fontSize: '0.77rem', fontWeight: 600, color: '#64748b',
    marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.04em' },
  input:    { width: '100%', padding: '0.55rem 0.75rem', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', fontSize: '0.9rem', boxSizing: 'border-box' },
  btnCheck: { padding: '0.55rem 1rem', background: '#f1f5f9', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap' },
  btnSubmit:{ padding: '0.65rem 1.5rem', background: '#2563eb', color: '#fff', border: 'none',
    borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.95rem' },
  btnReset: { padding: '0.65rem 1.2rem', background: '#f1f5f9', border: '1px solid #e2e8f0',
    borderRadius: '8px', cursor: 'pointer', fontSize: '0.9rem' },
};
