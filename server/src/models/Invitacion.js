import mongoose from 'mongoose';

const invitacionSchema = new mongoose.Schema({
  dni:            { type: String, required: true, match: /^\d{8}$/ },
  telefono:       { type: String, required: true },
  nombres:        { type: String, trim: true },
  apellidos:      { type: String, trim: true },
  usuario:        { type: String, trim: true },          // auto-generado: jperez
  password:       { type: String },                       // texto plano: jperez2026
  invitadoPor:    { type: String, required: true },       // DNI del que invita
  mensajeEnviado: { type: String },                       // texto SMS generado
  estado:         { type: String, enum: ['pendiente', 'enviado', 'registrado', 'error'], default: 'pendiente' },
  seRegistro:     { type: Boolean, default: false },      // si completó inscripción
  fechaRegistro:  { type: Date },                         // cuándo se inscribió
}, { timestamps: true });

invitacionSchema.index({ invitadoPor: 1 });
invitacionSchema.index({ estado: 1 });
invitacionSchema.index({ createdAt: -1 });

export default mongoose.model('Invitacion', invitacionSchema);
