import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    target: { type: String, default: '' },
    meta: { type: Object, default: {} },
  },
  { timestamps: true }
);

auditSchema.index({ createdAt: -1, _id: -1 });

export default mongoose.model('AuditLog', auditSchema);
