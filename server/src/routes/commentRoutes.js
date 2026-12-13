import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getComments,
  createComment,
  deleteComment,
} from '../controllers/commentController.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router({ mergeParams: true });

const incidentParamValidation = [
  param('id').isMongoId().withMessage('Invalid incident ID format.'),
];

const createCommentValidation = [
  ...incidentParamValidation,
  body('content')
    .isString()
    .withMessage('Comment content must be text.')
    .trim()
    .notEmpty()
    .withMessage('Comment content is required.')
    .isLength({ max: 1000 })
    .withMessage('Comment cannot exceed 1000 characters.'),
];

const deleteCommentValidation = [
  ...incidentParamValidation,
  param('commentId').isMongoId().withMessage('Invalid comment ID format.'),
];

router.get('/', incidentParamValidation, validateRequest, getComments);
router.post('/', createCommentValidation, validateRequest, createComment);
router.delete('/:commentId', deleteCommentValidation, validateRequest, deleteComment);

export default router;
