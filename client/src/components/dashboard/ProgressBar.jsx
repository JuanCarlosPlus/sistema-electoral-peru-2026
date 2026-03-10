import { getCoverageColor } from '../../utils/coverage';

export default function ProgressBar({ percent = 0, height = 10, showLabel = true }) {
  const color = getCoverageColor(percent);

  return (
    <div style={styles.container}>
      <div style={{ ...styles.track, height }}>
        <div
          style={{
            ...styles.fill,
            width: `${Math.min(percent, 100)}%`,
            background: color,
            height,
          }}
        />
      </div>
      {showLabel && (
        <span style={{ ...styles.label, color }}>{percent.toFixed(1)}%</span>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    width: '100%',
  },
  track: {
    flex: 1,
    background: '#e2e8f0',
    borderRadius: '999px',
    overflow: 'hidden',
  },
  fill: {
    borderRadius: '999px',
    transition: 'width 0.5s ease',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: 600,
    minWidth: '48px',
    textAlign: 'right',
  },
};
