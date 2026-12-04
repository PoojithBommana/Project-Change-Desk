import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { loginController, logoutController, meController, organisationsController, refreshController, sessionController, signupController } from '../controllers/authController';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { loginSchema, logoutSchema, refreshSchema, signupSchema } from '../validators/schemas';
import { getEnv } from '../config/env';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => getEnv().NODE_ENV === 'test',
  message: { success: false, message: 'Too many login attempts. Try again later.' },
});

export const authRouter = Router();

authRouter.get('/organisations', asyncHandler(organisationsController));
authRouter.post('/signup', loginLimiter, validate(signupSchema), asyncHandler(signupController));
authRouter.post('/login', loginLimiter, validate(loginSchema), asyncHandler(loginController));
authRouter.post('/session', requireAuth, asyncHandler(sessionController));
authRouter.post('/refresh', loginLimiter, validate(refreshSchema), asyncHandler(refreshController));
authRouter.post('/logout', validate(logoutSchema), asyncHandler(logoutController));
authRouter.get('/me', requireAuth, asyncHandler(meController));
