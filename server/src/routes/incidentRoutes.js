import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  createIncident,
  getIncidents,
  getIncidentStats,
  getIncidentById,
  updateIncident,
  deleteIncident,
} from '../controllers/incidentController.js';
import commentRoutes from './commentRoutes.js';
import { INCIDENT_PRIORITIES, INCIDENT_STATUSES } from '../models/Incident.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

// All incident endpoints require authentication
router.use(protect);

const incidentIdValidation = [
  param('id').isMongoId().withMessage('Invalid incident ID format.'),
];

const createIncidentValidation = [
  body('title')
    .isString()
    .withMessage('Title must be a string.')
    .trim()
    .notEmpty()
    .withMessage('Title is required.')
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters.'),
  body('description')
    .isString()
    .withMessage('Description must be a string.')
    .trim()
    .notEmpty()
    .withMessage('Description is required.')
    .isLength({ min: 5, max: 2000 })
    .withMessage('Description must be between 5 and 2000 characters.'),
  body('service')
    .isString()
    .withMessage('Affected service must be a string.')
    .trim()
    .notEmpty()
    .withMessage('Affected service is required.')
    .isLength({ min: 2, max: 80 })
    .withMessage('Service must be between 2 and 80 characters.'),
  body('priority')
    .optional()
    .isIn(INCIDENT_PRIORITIES)
    .withMessage(`Priority must be one of: ${INCIDENT_PRIORITIES.join(', ')}.`),
  body('status')
    .optional()
    .isIn(INCIDENT_STATUSES)
    .withMessage(`Status must be one of: ${INCIDENT_STATUSES.join(', ')}.`),
];

const updateIncidentValidation = [
  ...incidentIdValidation,
  body('title')
    .optional()
    .isString()
    .withMessage('Title must be a string.')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters.'),
  body('description')
    .optional()
    .isString()
    .withMessage('Description must be a string.')
    .trim()
    .isLength({ min: 5, max: 2000 })
    .withMessage('Description must be between 5 and 2000 characters.'),
  body('service')
    .optional()
    .isString()
    .withMessage('Affected service must be a string.')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Service must be between 2 and 80 characters.'),
  body('priority')
    .optional()
    .isIn(INCIDENT_PRIORITIES)
    .withMessage(`Priority must be one of: ${INCIDENT_PRIORITIES.join(', ')}.`),
  body('status')
    .optional()
    .isIn(INCIDENT_STATUSES)
    .withMessage(`Status must be one of: ${INCIDENT_STATUSES.join(', ')}.`),
];

const listIncidentsValidation = [
  query('search')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query cannot exceed 100 characters.'),
  query('priority')
    .optional({ values: 'falsy' })
    .isIn(INCIDENT_PRIORITIES)
    .withMessage(`Priority filter must be one of: ${INCIDENT_PRIORITIES.join(', ')}.`),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(INCIDENT_STATUSES)
    .withMessage(`Status filter must be one of: ${INCIDENT_STATUSES.join(', ')}.`),
  query('page')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be an integer between 1 and 50.'),
];

router.post('/', createIncidentValidation, validateRequest, createIncident);
router.get('/stats', getIncidentStats);
router.get('/', listIncidentsValidation, validateRequest, getIncidents);
router.use('/:id/comments', commentRoutes);
router.get('/:id', incidentIdValidation, validateRequest, getIncidentById);
router.put('/:id', updateIncidentValidation, validateRequest, updateIncident);
router.delete('/:id', incidentIdValidation, validateRequest, deleteIncident);

export default router;
