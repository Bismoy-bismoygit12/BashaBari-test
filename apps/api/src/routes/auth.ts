import { Router } from 'express';
import {
  acceptInviteVerifySchema,
  adminBootstrapSchema,
  adminLoginSchema,
  homeownerRegisterSchema,
  loginSchema,
  recoveryRequestSchema,
  recoveryResetSchema,
} from '@bashabari/shared';
import { prisma } from '../lib/prisma.ts';
import { clearSessionCookie, setSessionCookie } from '../lib/cookies.ts';
import {
  acceptInvitationWithOtp,
  inspectInvitation,
} from '../services/propertyService.ts';
import {
  bootstrapFirstAdmin,
  getAdminBootstrapStatus,
  loginAdmin,
  loginWithRoleCheck,
  registerHomeowner,
  requestPasswordRecovery,
  resetPasswordWithToken,
} from '../services/authService.ts';
import { createRateLimiter } from '../middleware/rateLimit.ts';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.ts';

export const authRouter = Router();

const authRateLimiter = createRateLimiter({ windowMs: 60_000, max: 20, keyPrefix: 'auth' });
const verifyRateLimiter = createRateLimiter({ windowMs: 60_000, max: 15, keyPrefix: 'verify' });

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.authUser });
});

authRouter.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const clientType = req.headers['x-client-platform'] === 'mobile' ? 'MOBILE' : 'WEB';
    const result = await loginWithRoleCheck({
      ...parsed,
      clientType,
      userAgent: req.headers['user-agent'],
    });
    if (clientType === 'WEB') {
      setSessionCookie(req, res, result.session.token, result.session.expiresAt);
    }
    res.json({
      user: result.user,
      token: clientType === 'MOBILE' ? result.session.token : undefined,
      expiresAt: result.session.expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register/homeowner', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = homeownerRegisterSchema.parse(req.body);
    const clientType = req.headers['x-client-platform'] === 'mobile' ? 'MOBILE' : 'WEB';
    const result = await registerHomeowner({
      ...parsed,
      clientType,
      userAgent: req.headers['user-agent'],
    });
    if (clientType === 'WEB') {
      setSessionCookie(req, res, result.session.token, result.session.expiresAt);
    }
    res.status(201).json({
      user: result.user,
      token: clientType === 'MOBILE' ? result.session.token : undefined,
      expiresAt: result.session.expiresAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.authUser?.sessionId) {
      await prisma.session.update({
        where: { id: req.authUser.sessionId },
        data: { revokedAt: new Date() },
      });
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/recovery/request', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = recoveryRequestSchema.parse(req.body);
    const result = await requestPasswordRecovery(parsed.identifier);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/recovery/reset', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = recoveryResetSchema.parse(req.body);
    const result = await resetPasswordWithToken(parsed.token, parsed.newPassword);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.get('/invite/:token', verifyRateLimiter, async (req, res, next) => {
  try {
    const data = await inspectInvitation(req.params.token);
    res.json({ invitation: data });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/invite/:token/accept', verifyRateLimiter, async (req, res, next) => {
  try {
    const parsed = acceptInviteVerifySchema.parse(req.body);
    const clientType = req.headers['x-client-platform'] === 'mobile' ? 'MOBILE' : 'WEB';
    const result = await acceptInvitationWithOtp({
      rawToken: req.params.token,
      ...parsed,
      clientType,
      userAgent: req.headers['user-agent'],
    });
    if (clientType === 'WEB') {
      setSessionCookie(req, res, result.session.token, result.session.expiresAt);
    }
    res.status(201).json({
      user: result.user,
      tenancyId: result.tenancyId,
      homeId: result.homeId,
      token: clientType === 'MOBILE' ? result.session.token : undefined,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/admin/bootstrap-status', async (_req, res, next) => {
  try {
    const status = await getAdminBootstrapStatus();
    res.json(status);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/admin/bootstrap', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = adminBootstrapSchema.parse(req.body);
    const result = await bootstrapFirstAdmin({
      ...parsed,
      userAgent: req.headers['user-agent'],
    });
    setSessionCookie(req, res, result.session.token, result.session.expiresAt);
    res.status(201).json({ user: result.user });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/admin/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = adminLoginSchema.parse(req.body);
    const result = await loginAdmin({
      ...parsed,
      userAgent: req.headers['user-agent'],
    });
    setSessionCookie(req, res, result.session.token, result.session.expiresAt);
    res.json({ user: result.user });
  } catch (err) {
    next(err);
  }
});
