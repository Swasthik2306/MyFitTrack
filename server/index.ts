import express from 'express';
import session from 'express-session';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import { prisma } from '../prismaClient.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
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
    new GoogleStrategy(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || `http://localhost:${port}/auth/google/callback`,
      },
      async (accessToken, refreshToken, profile, done) => {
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
  const body = req.body as {
    day: string;
    exercise: string;
    amount: number;
    diff: number;
    note?: string;
  };
  const user = req.user as { id: number };

  if (!body.day || !body.exercise || typeof body.amount !== 'number') {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const entry = await prisma.workoutEntry.create({
    data: {
      userId: user.id,
      day: body.day,
      exercise: body.exercise,
      amount: body.amount,
      diff: body.diff,
      note: body.note || '',
    },
  });

  res.json(entry);
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
