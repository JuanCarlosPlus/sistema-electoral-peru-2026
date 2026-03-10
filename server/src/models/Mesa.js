import mongoose from 'mongoose';

const mesaSchema = new mongoose.Schema({
  ubigeo:       { type: String, required: true, index: true },
  departamento: { type: String, required: true, index: true },
  provincia:    { type: String, required: true },
  distrito:     { type: String, required: true },
  idLocal:      { type: String, required: true, index: true },
  nombreLocal:  { type: String, required: true },
  direccion:    { type: String },
  mesa:         { type: String, required: true, unique: true },
  electores:    { type: Number, required: true },
  status:       { type: Number, default: 0, enum: [0, 1, 2] },
  personeroId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Personero', default: null },
  assignedAt:   { type: Date, default: null },
  confirmedAt:  { type: Date, default: null },
}, { timestamps: true });

mesaSchema.index({ ubigeo: 1, idLocal: 1, mesa: 1 }, { unique: true });
mesaSchema.index({ ubigeo: 1, status: 1 });
mesaSchema.index({ departamento: 1, status: 1 });

export default mongoose.model('Mesa', mesaSchema);
