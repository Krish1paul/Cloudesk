import mongoose from 'mongoose';
import Incident, {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
} from '../models/Incident.js';
import Comment from '../models/Comment.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createIncident = async (req, res, next) => {
  try {
    const { title, description, service, priority, status } = req.body;

    // Never trust client-supplied createdBy; always derive from authenticated user
    const incidentData = {
      title: title.trim(),
      description: description.trim(),
      service: service.trim(),
      createdBy: req.user._id,
    };

    if (priority !== undefined) incidentData.priority = priority;
    if (status !== undefined) incidentData.status = status;

    const incident = await Incident.create(incidentData);

    res.status(201).json({
      success: true,
      incident,
    });
  } catch (error) {
    next(error);
  }
};

export const getIncidents = async (req, res, next) => {
  try {
    const { search, priority, status } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const skip = (page - 1) * limit;

    // Always scope query to the authenticated user
    const filter = { createdBy: req.user._id };

    if (typeof search === 'string' && search.trim().length > 0) {
      const safePattern = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: safePattern, $options: 'i' } },
        { description: { $regex: safePattern, $options: 'i' } },
      ];
    }

    if (typeof priority === 'string' && priority.trim().length > 0) {
      filter.priority = priority.trim();
    }

    if (typeof status === 'string' && status.trim().length > 0) {
      filter.status = status.trim();
    }

    const [incidents, total] = await Promise.all([
      Incident.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Incident.countDocuments(filter),
    ]);

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      incidents,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!incident) {
      const error = new Error('Incident not found.');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      success: true,
      incident,
    });
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req, res, next) => {
  try {
    // Explicit allowlist prevents mass assignment (e.g., createdBy, _id)
    const allowedFields = ['title', 'description', 'service', 'priority', 'status'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      const error = new Error('Please provide at least one valid field to update.');
      error.statusCode = 400;
      return next(error);
    }

    const incident = await Incident.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!incident) {
      const error = new Error('Incident not found.');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      success: true,
      incident,
    });
  } catch (error) {
    next(error);
  }
};

export const getIncidentStats = async (req, res, next) => {
  try {
    const [result] = await Incident.aggregate([
      { $match: { createdBy: req.user._id } },
      {
        $facet: {
          totalCount: [{ $count: 'count' }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        },
      },
    ]);

    const byPriority = Object.fromEntries(INCIDENT_PRIORITIES.map((p) => [p, 0]));
    const byStatus = Object.fromEntries(INCIDENT_STATUSES.map((s) => [s, 0]));

    for (const item of result?.byPriority || []) {
      if (item._id in byPriority) {
        byPriority[item._id] = item.count;
      }
    }

    for (const item of result?.byStatus || []) {
      if (item._id in byStatus) {
        byStatus[item._id] = item.count;
      }
    }

    const total = result?.totalCount?.[0]?.count || 0;

    res.status(200).json({
      success: true,
      stats: {
        total,
        open: byStatus.Open,
        inProgress: byStatus['In Progress'],
        resolved: byStatus.Resolved,
        critical: byPriority.Critical,
        byPriority,
        byStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteIncident = async (req, res, next) => {
  let session;

  try {
    session = await mongoose.startSession();
    let incident;

    await session.withTransaction(async () => {
      incident = await Incident.findOneAndDelete({
        _id: req.params.id,
        createdBy: req.user._id,
      }).session(session);

      if (!incident) {
        const error = new Error('Incident not found.');
        error.statusCode = 404;
        throw error;
      }

      // Keep the incident and its comments in sync if either deletion fails.
      await Comment.deleteMany({ incident: incident._id }).session(session);
    });

    res.status(200).json({
      success: true,
      message: 'Incident deleted successfully.',
      deletedId: incident._id,
    });
  } catch (error) {
    next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};
