import mongoose from 'mongoose';

const personeroSchema = new mongoose.Schema({
  dni:              { type: String, required: true, unique: true, match: /^\d{8}$/ },
  nombres:          { type: String, required: true },
  apellidoPaterno:  { type: String, required: true },
  apellidoMaterno:  { type: String, default: '' },
  telefono:         { type: String },
  correo:           { type: String, lowercase: true },

  region:           { type: String, required: true },
  provincia:        { type: String, required: true },
  distrito:         { type: String, required: true },
  ubigeo:           { type: String, index: true },
  direccion:        { type: String, default: '' },
  fechaNacimiento:  { type: String, default: '' },

  grupoVotacion:    { type: String, required: true },
  referente:        { type: String, default: '' },
  afiliado:         { type: Boolean, default: false },
  experiencia:      { type: Boolean, default: false },

  assignmentStatus: {
    type: String,
    enum: ['pendiente', 'asignado', 'reserva', 'confirmado'],
    default: 'pendiente',
    index: true,
  },
  assignedLocalId:  { type: String, default: null },
  assignedMesas:    [{ type: String }],

  source:           { type: String, enum: ['import', 'registration'], default: 'registration' },
  active:           { type: Boolean, default: true },
}, { timestamps: true });

personeroSchema.index({ grupoVotacion: 1 });
personeroSchema.index({ region: 1, provincia: 1, distrito: 1 });

export default mongoose.model('Personero', personeroSchema);
