import mongoose from 'mongoose';

const clasificacionSchema = new mongoose.Schema({
  ubigeo:       { type: String, required: true, unique: true },
  departamento: { type: String, required: true },
  provincia:    { type: String, required: true },
  distrito:     { type: String, required: true },
  macroRegion:  { type: String, index: true },
  zona:         { type: String, index: true },
  electores:    { type: Number },
  mesas:        { type: Number },
});

export default mongoose.model('Clasificacion', clasificacionSchema);
