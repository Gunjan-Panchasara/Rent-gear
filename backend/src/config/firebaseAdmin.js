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
  if (json) {
    const credentials = JSON.parse(json);
    admin.initializeApp({
      credential: admin.credential.cert(credentials),
    });
  } else {
    // Uses Application Default Credentials (e.g. GOOGLE_APPLICATION_CREDENTIALS) when set
    admin.initializeApp();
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
