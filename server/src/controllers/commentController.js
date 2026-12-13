import Comment from '../models/Comment.js';
import Incident from '../models/Incident.js';

const verifyIncidentOwnership = async (incidentId, userId) => {
  const incident = await Incident.findOne({
    _id: incidentId,
    createdBy: userId,
  }).select('_id');

  if (!incident) {
    const error = new Error('Incident not found.');
    error.statusCode = 404;
    throw error;
  }

  return incident;
};

export const getComments = async (req, res, next) => {
  try {
    await verifyIncidentOwnership(req.params.id, req.user._id);

    const comments = await Comment.find({ incident: req.params.id })
      .sort({ createdAt: 1 })
      .populate('author', 'name');

    res.status(200).json({
      success: true,
      comments,
    });
  } catch (error) {
    next(error);
  }
};

export const createComment = async (req, res, next) => {
  try {
    await verifyIncidentOwnership(req.params.id, req.user._id);

    // Accept content only; derive incident from route param and author from authenticated user
    const comment = await Comment.create({
      incident: req.params.id,
      author: req.user._id,
      content: req.body.content.trim(),
    });

    await comment.populate('author', 'name');

    res.status(201).json({
      success: true,
      comment,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    await verifyIncidentOwnership(req.params.id, req.user._id);

    const comment = await Comment.findOneAndDelete({
      _id: req.params.commentId,
      incident: req.params.id,
      author: req.user._id,
    });

    if (!comment) {
      const error = new Error('Comment not found.');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully.',
      deletedId: comment._id,
    });
  } catch (error) {
    next(error);
  }
};
