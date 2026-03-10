import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema({
  personeroId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Personero', required: true },
  personeroDni: { type: String, required: true },
  mesa:         { type: String, required: true },
  ubigeo:       { type: String, required: true },
  idLocal:      { type: String, required: true },
  action:       { type: String, enum: ['assign', 'unassign', 'confirm', 'reserve'], required: true },
  performedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reason:       { type: String },
}, { timestamps: true });

assignmentSchema.index({ personeroId: 1 });
assignmentSchema.index({ mesa: 1 });
assignmentSchema.index({ createdAt: -1 });

export default mongoose.model('Assignment', assignmentSchema);
