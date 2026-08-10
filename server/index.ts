import express from 'express';
import session from 'express-session';
import passport from 'passport';
import {
  Strategy as GoogleStrategy,
  StrategyOptions,
  GoogleCallbackParameters,
  Profile as GoogleProfile,
} from 'passport-google-oauth20';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import { prisma } from '../prismaClient.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
const authEnabled = Boolean(googleClientId && googleClientSecret);

app.use(cors({ origin: clientUrl, credentials: true }));
app.use(cookieParser());
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'replace-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      sameSite: 'lax',
    },
  })
);
app.use(passport.initialize());
app.use(passport.session());

if (!authEnabled) {
  console.warn('Google auth is disabled because GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is not configured.');
}

declare module 'express-session' {
  interface SessionData {
    passport?: { user: number };
  }
}

passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: number, done) => {
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    done(null, user);
  } catch (error) {
    done(error as Error);
  }
});

if (authEnabled) {
  passport.use(
    new (GoogleStrategy as any)(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || `http://localhost:${port}/auth/google/callback`,
      },
      async (
        accessToken: string,
        refreshToken: string,
        params: GoogleCallbackParameters,
        profile: GoogleProfile,
        done: (error: Error | null, user?: unknown) => void
      ) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            return done(new Error('Google account has no email'));
          }

          const user = await prisma.user.upsert({
            where: { email },
            update: {
              name: profile.displayName || undefined,
              googleId: profile.id,
            },
            create: {
              email,
              name: profile.displayName || '',
              googleId: profile.id,
            },
          });

          done(null, user);
        } catch (error) {
          done(error as Error);
        }
      }
    )
  );
}

function ensureAuthenticated(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!authEnabled) {
    return res.status(501).json({ error: 'Authentication is not configured' });
  }

  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized' });
}

app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get(
  '/auth/google/callback',
  passport.authenticate('google', {
    failureRedirect: clientUrl,
    session: true,
  }),
  (_, res) => {
    res.redirect(clientUrl);
  }
);

app.get('/auth/session', (req, res) => {
  if (!req.user) {
    return res.json({ user: null });
  }

  const user = req.user as { id: number; name: string; email: string };
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/auth/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.sendStatus(204);
  });
});

app.get('/api/me/history', ensureAuthenticated, async (req, res) => {
  const day = String(req.query.day || '');
  const exercise = String(req.query.exercise || '');
  const user = req.user as { id: number };

  const entries = await prisma.workoutEntry.findMany({
    where: {
      userId: user.id,
      day,
      exercise,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(entries);
});

app.post('/api/me/history', ensureAuthenticated, async (req, res) => {
  const user = req.user as { id: number };
  const body = req.body as {
    day?: string;
    exercise?: string;
    sets?: number;
    reps?: number;
    weight?: number;
  };

  const day = String(body.day || '');
  const exercise = String(body.exercise || '');
  const sets = Number(body.sets ?? 0);
  const reps = Number(body.reps ?? 0);
  const weight = Number(body.weight ?? 0);

  if (!day || !exercise || sets <= 0 || reps <= 0 || weight < 0) {
    return res.status(400).json({ error: 'Missing or invalid workout details' });
  }

  const lastEntry = await prisma.workoutEntry.findFirst({
    where: {
      userId: user.id,
      day,
      exercise,
    },
    orderBy: { createdAt: 'desc' },
  });

  const diff = weight - (lastEntry?.amount ?? 0);
  const entry = await prisma.workoutEntry.create({
    data: {
      userId: user.id,
      day,
      exercise,
      amount: weight,
      diff,
      note: `sets:${sets}, reps:${reps}, weight:${weight}`,
    },
  });

  res.json(entry);
});

app.get('/api/me/plan', ensureAuthenticated, async (req, res) => {
  const user = req.user as { id: number };
  const plan = await prisma.workoutPlan.findFirst({
    where: { userId: user.id },
    include: {
      planDays: {
        include: {
          exercises: true,
        },
        orderBy: { id: 'asc' },
      },
    },
  });
  res.json(plan);
});

app.post('/api/me/plan', ensureAuthenticated, async (req, res) => {
  const user = req.user as { id: number };
  const body = req.body as {
    split: string;
    focusMuscles: string[];
    planDays: Array<{ day: string; exercises: Array<{ name: string; sets: number; reps: number; weight: number }> }>;
  };

  if (!body.split || !Array.isArray(body.focusMuscles) || !Array.isArray(body.planDays)) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const existingPlan = await prisma.workoutPlan.findFirst({ where: { userId: user.id } });
  const planData = {
    userId: user.id,
    split: body.split,
    focusMuscles: body.focusMuscles,
    planDays: {
      create: body.planDays.map((planDay) => ({
        day: planDay.day,
        exercises: {
          create: planDay.exercises.map((exercise) => ({
            name: exercise.name,
            sets: exercise.sets,
            reps: exercise.reps,
            weight: exercise.weight,
          })),
        },
      })),
    },
  };

  if (existingPlan) {
    await prisma.workoutExercise.deleteMany({
      where: {
        planDay: {
          planId: existingPlan.id,
        },
      },
    });
    await prisma.workoutPlanDay.deleteMany({ where: { planId: existingPlan.id } });
    const updatedPlan = await prisma.workoutPlan.update({
      where: { id: existingPlan.id },
      data: planData,
      include: {
        planDays: {
          include: { exercises: true },
          orderBy: { id: 'asc' },
        },
      },
    });
    return res.json(updatedPlan);
  }

  const newPlan = await prisma.workoutPlan.create({
    data: planData,
    include: {
      planDays: {
        include: { exercises: true },
        orderBy: { id: 'asc' },
      },
    },
  });

  res.json(newPlan);
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
