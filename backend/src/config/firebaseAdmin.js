'use strict';

const admin = require('firebase-admin');

let initialized = false;

/**
 * Initialize Firebase Admin using FIREBASE_SERVICE_ACCOUNT (JSON string) or
 * default credentials (e.g. GOOGLE_APPLICATION_CREDENTIALS).
 */
function initializeFirebaseAdmin() {
  if (initialized) {
    return;
  }
  if (admin.apps.length > 0) {
    initialized = true;
    return;
  }

  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  try {
    if (json) {
      const credentials = JSON.parse(json);
      admin.initializeApp({
        credential: admin.credential.cert(credentials),
      });
    } else {
      // Uses Application Default Credentials (e.g. GOOGLE_APPLICATION_CREDENTIALS) when set
      admin.initializeApp();
    }
  } catch (error) {
    if (json) {
      console.error(
        'Failed to initialize Firebase Admin from FIREBASE_SERVICE_ACCOUNT. ' +
        'Ensure the environment variable contains valid service account JSON.',
        error
      );
    } else {
      console.error('Failed to initialize Firebase Admin with application default credentials.', error);
    }
    throw error;
  }
  initialized = true;
}

function getFirebaseAuth() {
  initializeFirebaseAdmin();
  return admin.auth();
}

function getFirebaseMessaging() {
  initializeFirebaseAdmin();
  return admin.messaging();
}

module.exports = { getFirebaseAuth, getFirebaseMessaging, initializeFirebaseAdmin };
