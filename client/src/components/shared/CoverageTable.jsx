import { useState, useMemo } from 'react';
import { sortData, filterData, getCoverageColor, getCoverageBgColor, formatPercent, formatNumber } from '../../utils/coverage';

export default function CoverageTable({ data, columns, onRowClick, defaultSortKey = 'coveragePercent', searchableKeys = [] }) {
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState('asc');
  const [filterText, setFilterText] = useState('');

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const processed = useMemo(() => {
    const filtered = filterData(data, filterText, searchableKeys);
    return sortData(filtered, sortKey, sortDir);
  }, [data, filterText, searchableKeys, sortKey, sortDir]);

  const arrow = (key) => {
    if (sortKey !== key) return '';
    return sortDir === 'asc' ? ' ▲' : ' ▼';
  };

  return (
    <div style={styles.wrap}>
      <div style={styles.toolbar}>
        <input
          type="text"
          placeholder="Buscar..."
          value={filterText}
          onChange={e => setFilterText(e.target.value)}
          style={styles.search}
        />
        <span style={styles.count}>{processed.length} registros</span>
      </div>
      <div style={styles.tableScroll}>
        <table style={styles.table}>
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  style={{
                    ...styles.th,
                    cursor: 'pointer',
                    userSelect: 'none',
                    width: col.width || 'auto',
                    textAlign: col.align || (col.numeric ? 'right' : 'left'),
                  }}
                >
                  {col.label}{arrow(col.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {processed.map((row, i) => (
              <tr
                key={row._id || row.ubigeo || i}
                onClick={() => onRowClick?.(row)}
                style={{
                  ...styles.tr,
                  cursor: onRowClick ? 'pointer' : 'default',
                  background: row.coveragePercent === 0 ? '#fef2f2' : (i % 2 === 0 ? '#fff' : '#f8fafc'),
                }}
              >
                {columns.map(col => (
                  <td
                    key={col.key}
                    style={{
                      ...styles.td,
                      textAlign: col.align || (col.numeric ? 'right' : 'left'),
                    }}
                  >
                    {col.render ? col.render(row) : renderCell(row, col)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function renderCell(row, col) {
  const val = row[col.key];
  if (col.key === 'coveragePercent') {
    return (
      <span style={{
        padding: '0.15rem 0.5rem',
        borderRadius: '10px',
        fontSize: '0.78rem',
        fontWeight: 600,
        background: getCoverageBgColor(val),
        color: getCoverageColor(val),
      }}>
        {formatPercent(val)}
      </span>
    );
  }
  if (col.key === 'isPriority') {
    return val ? <span style={{ color: '#f59e0b', fontSize: '1rem' }}>★</span> : '';
  }
  if (col.numeric) {
    return formatNumber(val);
  }
  return val ?? '';
}

const styles = {
  wrap: {
    background: '#fff',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    overflow: 'hidden',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    borderBottom: '1px solid #e2e8f0',
    gap: '1rem',
  },
  search: {
    padding: '0.4rem 0.75rem',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    fontSize: '0.85rem',
    outline: 'none',
    flex: '0 1 280px',
  },
  count: {
    fontSize: '0.78rem',
    color: '#94a3b8',
  },
  tableScroll: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.85rem',
  },
  th: {
    padding: '0.6rem 0.75rem',
    borderBottom: '2px solid #e2e8f0',
    fontWeight: 600,
    color: '#475569',
    fontSize: '0.78rem',
    textTransform: 'uppercase',
    letterSpacing: '0.02em',
    whiteSpace: 'nowrap',
    background: '#f8fafc',
  },
  tr: {
    transition: 'background 0.1s',
  },
  td: {
    padding: '0.55rem 0.75rem',
    borderBottom: '1px solid #f1f5f9',
    color: '#334155',
    whiteSpace: 'nowrap',
  },
};
