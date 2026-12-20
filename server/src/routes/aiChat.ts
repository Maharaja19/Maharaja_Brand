import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  chat,
  getSession,
  getUserSessions,
  deleteSession,
  getRecommendations,
  getAIStatus,
} from '../controllers/aiChat';
import { authenticateUser, optionalAuth } from '../middleware/auth';

const router = Router();

// Public status check
router.get('/status', getAIStatus);

// Authenticated routes
router.post('/', optionalAuth, body('message').isLength({ min: 1, max: 2000 }), body('language').optional().isIn(['ta', 'en']), body('sessionId').optional().isMongoId(), validateRequest, chat);
router.get('/sessions', authenticateUser, getUserSessions);
router.get('/sessions/:sessionId', authenticateUser, param('sessionId').isMongoId(), validateRequest, getSession);
router.delete('/sessions/:sessionId', authenticateUser, param('sessionId').isMongoId(), validateRequest, deleteSession);
router.get('/recommendations', optionalAuth, query('query').notEmpty(), query('language').optional().isIn(['ta', 'en']), query('limit').optional().isInt({ min: 1, max: 20 }), validateRequest, getRecommendations);

export default router;