export default function MetricCard({ label, value, icon, color = '#3b82f6', subtitle }) {
  return (
    <div style={styles.card}>
      <div style={{ ...styles.iconBox, background: `${color}15` }}>
        <span style={{ fontSize: '1.5rem' }}>{icon}</span>
      </div>
      <div style={styles.info}>
        <div style={styles.label}>{label}</div>
        <div style={{ ...styles.value, color }}>{value}</div>
        {subtitle && <div style={styles.subtitle}>{subtitle}</div>}
      </div>
    </div>
  );
}

const styles = {
  card: {
    background: '#fff',
    borderRadius: '12px',
    padding: '1.25rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    border: '1px solid #e2e8f0',
  },
  iconBox: {
    width: '52px',
    height: '52px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: '0.8rem',
    color: '#64748b',
    fontWeight: 500,
  },
  value: {
    fontSize: '1.5rem',
    fontWeight: 700,
    lineHeight: 1.2,
  },
  subtitle: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    marginTop: '2px',
  },
};
