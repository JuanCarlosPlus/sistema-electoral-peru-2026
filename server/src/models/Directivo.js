import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const directivoSchema = new mongoose.Schema({
  dni:             { type: String, required: true, unique: true, match: /^\d{8}$/ },
  nombres:         { type: String, required: true, trim: true },
  apellidoPaterno: { type: String, required: true, trim: true },
  apellidoMaterno: { type: String, trim: true },
  telefono:        { type: String },
  correo:          { type: String, lowercase: true },
  password:        { type: String, required: true },
  cargoId:         { type: mongoose.Schema.Types.ObjectId, ref: 'Cargo', required: true },
  referidoPor:     { type: String },           // DNI del directivo que lo registró
  region:          { type: String },           // para coordinadores regionales
  distrito:        { type: String },           // para coordinadores distritales
  ubigeo:          { type: String },           // para coord. centro de votación
  activo:          { type: Boolean, default: true },
}, { timestamps: true });

directivoSchema.index({ cargoId: 1 });
directivoSchema.index({ referidoPor: 1 });
directivoSchema.index({ region: 1 });

directivoSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

directivoSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('Directivo', directivoSchema);
