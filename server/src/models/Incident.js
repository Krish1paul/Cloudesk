import mongoose from 'mongoose';

export const INCIDENT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const INCIDENT_STATUSES = ['Open', 'In Progress', 'Resolved'];

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    priority: {
      type: String,
      enum: {
        values: INCIDENT_PRIORITIES,
        message: `Priority must be one of: ${INCIDENT_PRIORITIES.join(', ')}`,
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: `Status must be one of: ${INCIDENT_STATUSES.join(', ')}`,
      },
      default: 'Open',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Incident owner is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast user-scoped listing, filtering, and newest-first sorting
incidentSchema.index({ createdBy: 1, createdAt: -1 });
incidentSchema.index({ createdBy: 1, status: 1, priority: 1 });

incidentSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Incident = mongoose.model('Incident', incidentSchema);

export default Incident;
