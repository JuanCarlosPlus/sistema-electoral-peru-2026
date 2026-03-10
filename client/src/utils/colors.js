const PALETTE = [
  '#FFEDA0',
  '#FED976',
  '#FEB24C',
  '#FD8D3C',
  '#FC4E2A',
  '#E31A1C',
  '#BD0026',
  '#800026',
];

const THRESHOLDS = {
  0: [100000, 250000, 500000, 750000, 1000000, 1500000, 3000000],
  1: [5000, 15000, 30000, 60000, 100000, 250000, 500000],
  2: [1000, 3000, 7000, 15000, 30000, 60000, 100000],
};

export function getColor(population, level) {
  const thresholds = THRESHOLDS[level] || THRESHOLDS[0];
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (population > thresholds[i]) return PALETTE[i + 1];
  }
  return PALETTE[0];
}

export function getColorScale(level) {
  const thresholds = THRESHOLDS[level] || THRESHOLDS[0];
  const items = [{ color: PALETTE[0], label: `< ${thresholds[0].toLocaleString('es-PE')}` }];
  for (let i = 0; i < thresholds.length; i++) {
    const upper = i < thresholds.length - 1 ? thresholds[i + 1] : null;
    const label = upper
      ? `${thresholds[i].toLocaleString('es-PE')} – ${upper.toLocaleString('es-PE')}`
      : `> ${thresholds[i].toLocaleString('es-PE')}`;
    items.push({ color: PALETTE[i + 1], label });
  }
  return items;
}
