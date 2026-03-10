import mongoose from 'mongoose';

const localSchema = new mongoose.Schema({
  ubigeo:           { type: String, required: true, index: true },
  idLocal:          { type: String, required: true },
  nombreLocal:      { type: String, required: true },
  direccion:        { type: String },
  departamento:     { type: String, required: true, index: true },
  provincia:        { type: String, required: true },
  distrito:         { type: String, required: true },

  totalMesas:       { type: Number, default: 0 },
  totalElectores:   { type: Number, default: 0 },
  mesasAsignadas:   { type: Number, default: 0 },
  mesasConfirmadas: { type: Number, default: 0 },
  mesasVacias:      { type: Number, default: 0 },

  mesas:            [{ type: String }],
}, { timestamps: true });

localSchema.index({ ubigeo: 1, idLocal: 1 }, { unique: true });

export default mongoose.model('Local', localSchema);
