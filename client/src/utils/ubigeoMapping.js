// INEI census ubigeo codes (GeoJSON) → ONPE electoral ubigeo codes (Mesa DB)
// They diverge because INEI places Callao at position 07, while ONPE places it at 24.
const ineiToOnpe = {
  '01': '01', // Amazonas
  '02': '02', // Ancash
  '03': '03', // Apurimac
  '04': '04', // Arequipa
  '05': '05', // Ayacucho
  '06': '06', // Cajamarca
  '07': '24', // Callao
  '08': '07', // Cusco
  '09': '08', // Huancavelica
  '10': '09', // Huanuco
  '11': '10', // Ica
  '12': '11', // Junin
  '13': '12', // La Libertad
  '14': '13', // Lambayeque
  '15': '14', // Lima
  '16': '15', // Loreto
  '17': '16', // Madre de Dios
  '18': '17', // Moquegua
  '19': '18', // Pasco
  '20': '19', // Piura
  '21': '20', // Puno
  '22': '21', // San Martin
  '23': '22', // Tacna
  '24': '23', // Tumbes
  '25': '25', // Ucayali
};

const onpeToInei = Object.fromEntries(
  Object.entries(ineiToOnpe).map(([k, v]) => [v, k])
);

export function geoToOnpe(ineiCode) {
  return ineiToOnpe[ineiCode] || ineiCode;
}

export function onpeToGeo(onpeCode) {
  return onpeToInei[onpeCode] || onpeCode;
}
