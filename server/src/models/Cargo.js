import mongoose from 'mongoose';

const cargoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, unique: true, trim: true },
  nivel:  { type: Number, required: true },
  puedeRegistrar: { type: Boolean, default: false },
  activo: { type: Boolean, default: true },
}, { timestamps: true });

cargoSchema.index({ nivel: 1 });

export default mongoose.model('Cargo', cargoSchema);
