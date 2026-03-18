export default function ViewToggle({ view, onChange }) {
  const btn = (value, label) => ({
    ...styles.btn,
    ...(view === value ? styles.active : {}),
  });

  return (
    <div style={styles.wrap}>
      <button style={btn('cards')} onClick={() => onChange('cards')}>
        {view === 'cards' ? '▦' : '▦'} Tarjetas
      </button>
      <button style={btn('table')} onClick={() => onChange('table')}>
        ☰ Tabla
      </button>
    </div>
  );
}

const styles = {
  wrap: {
    display: 'inline-flex',
    borderRadius: '8px',
    overflow: 'hidden',
    border: '1px solid #cbd5e1',
    background: '#f8fafc',
  },
  btn: {
    padding: '0.4rem 1rem',
    fontSize: '0.8rem',
    fontWeight: 500,
    border: 'none',
    cursor: 'pointer',
    background: 'transparent',
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem',
    transition: 'all 0.15s',
  },
  active: {
    background: '#1e40af',
    color: '#fff',
  },
};
