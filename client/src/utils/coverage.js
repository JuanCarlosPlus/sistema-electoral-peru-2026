/**
 * Coverage color system:
 * Red (<30%), Amber (30-70%), Sky blue (>70%), Bright sky (100%)
 */

export function getCoverageColor(percent) {
  if (percent >= 100) return '#0284c7'; // sky-600
  if (percent >= 70) return '#0ea5e9'; // sky-500
  if (percent >= 30) return '#f59e0b'; // amber-500
  return '#ef4444'; // red-500
}

export function getCoverageBgColor(percent) {
  if (percent >= 100) return '#e0f2fe'; // sky-100
  if (percent >= 70) return '#e0f2fe'; // sky-100
  if (percent >= 30) return '#fef3c7'; // amber-100
  return '#fee2e2'; // red-100
}

export function getCoverageLabel(percent) {
  if (percent >= 70) return 'Alta cobertura';
  if (percent >= 30) return 'Cobertura media';
  return 'Baja cobertura';
}

export function getCoverageMapColor(percent) {
  if (percent >= 100) return '#0369a1'; // sky-700
  if (percent >= 70) return '#0ea5e9'; // sky-500
  if (percent >= 50) return '#f59e0b'; // amber-500
  if (percent >= 30) return '#f97316'; // orange-500
  return '#ef4444'; // red-500
}

export function formatPercent(value) {
  return `${(value || 0).toFixed(1)}%`;
}

export function formatNumber(num) {
  return (num || 0).toLocaleString('es-PE');
}

// Status labels for mesas
export const MESA_STATUS = {
  0: { label: 'Vacía', color: '#9ca3af', bg: '#f3f4f6' },
  1: { label: 'Asignada', color: '#3b82f6', bg: '#dbeafe' },
  2: { label: 'Confirmada', color: '#22c55e', bg: '#dcfce7' },
};

export const PERSONERO_STATUS = {
  pendiente: { label: 'Pendiente', color: '#9ca3af' },
  asignado: { label: 'Asignado', color: '#3b82f6' },
  reserva: { label: 'Reserva', color: '#f59e0b' },
  confirmado: { label: 'Confirmado', color: '#22c55e' },
};
