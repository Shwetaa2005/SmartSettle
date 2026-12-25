import 'dotenv/config';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });

export const requireAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    req.user = await getAuth().verifyIdToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Please sign in again' });
  }
};

export const requireSocketAuth = async (socket, next) => {
  try {
    socket.data.user = await getAuth().verifyIdToken(socket.handshake.auth.token);
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
};