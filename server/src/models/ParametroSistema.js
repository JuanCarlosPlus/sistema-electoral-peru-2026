import mongoose from 'mongoose';

const parametroSistemaSchema = new mongoose.Schema({
  clave:       { type: String, required: true, unique: true, trim: true },
  valor:       { type: String, required: true },
  descripcion: { type: String },
  tipo:        { type: String, enum: ['texto', 'numero', 'boolean'], default: 'texto' },
}, { timestamps: true });

export default mongoose.model('ParametroSistema', parametroSistemaSchema);
