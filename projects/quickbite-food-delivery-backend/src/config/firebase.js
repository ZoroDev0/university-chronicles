const admin = require('firebase-admin');
const logger = require('../utils/logger');

let firebaseAdmin = null;
let isFirebaseConfigured = false;

const initFirebase = () => {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;

  // Strict check: only initialize if all required real credentials are provided
  if (!projectId || !clientEmail || !privateKey) {
    logger.warn('Firebase credentials not provided in .env. Firebase Auth & FCM features are paused.');
    return null;
  }

  // Handle escaped newlines in private key string if passed from .env
  if (privateKey.includes('\\n')) {
    privateKey = privateKey.replace(/\\n/g, '\n');
  }

  try {
    firebaseAdmin = admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey
      })
    });
    isFirebaseConfigured = true;
    logger.info(`Firebase Admin SDK successfully initialized for project: ${projectId}`);
    return firebaseAdmin;
  } catch (error) {
    logger.error('Failed to initialize Firebase Admin SDK:', error);
    return null;
  }
};

// Initialize once
initFirebase();

const getFirebaseAdmin = () => firebaseAdmin;
const isConfigured = () => isFirebaseConfigured;

module.exports = {
  getFirebaseAdmin,
  isConfigured
};
