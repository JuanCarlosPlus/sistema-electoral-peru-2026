import mongoose from 'mongoose';

const ubicacionSchema = new mongoose.Schema({
  nivel1:         { type: String },         // departamento/region
  nivel2:         { type: String },         // provincia
  nivel3:         { type: String },         // distrito
  tipoUbicacion:  { type: String },         // "Nacional" / "Extranjero"
  _class:         { type: String },         // metadato Java del partido
}, { collection: 'ubicaciones' });

ubicacionSchema.index({ nivel1: 1, nivel2: 1, nivel3: 1 });

export default mongoose.model('Ubicacion', ubicacionSchema);
