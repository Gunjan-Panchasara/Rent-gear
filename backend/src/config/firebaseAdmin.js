'use strict';

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
const logger = require('./logger');

let initialized = false;

/**
 * Initialize Firebase Admin SDK.
 *
 * Credential resolution order:
 *   1. FIREBASE_SERVICE_ACCOUNT_PATH  — path to a downloaded JSON key file
 *   2. FIREBASE_SERVICE_ACCOUNT       — the full JSON string (one-liner in .env)
 *   3. Application Default Credentials (GOOGLE_APPLICATION_CREDENTIALS env var)
 */
function initializeFirebaseAdmin() {
  if (initialized) {
    return;
  }
  if (admin.apps.length > 0) {
    initialized = true;
    return;
  }

  let credentials = null;

  // ── Method 1: Load from a JSON file path ──────────────────────────────────
  const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (filePath) {
    const resolved = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(__dirname, '..', '..', filePath);
    try {
      const raw = fs.readFileSync(resolved, 'utf8');
      credentials = JSON.parse(raw);
      logger.info(`Firebase Admin: loaded service account from file: ${resolved}`);
    } catch (err) {
      logger.error(`Firebase Admin: failed to read/parse service account file "${resolved}":`, err.message);
      throw new Error(`Cannot load Firebase service account from ${resolved}: ${err.message}`);
    }
  }

  // ── Method 2: Parse JSON string from env var ──────────────────────────────
  if (!credentials && process.env.FIREBASE_SERVICE_ACCOUNT) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();

    // Guard: detect a bare PEM key (common mistake)
    if (raw.startsWith('-----BEGIN')) {
      logger.error(
        'Firebase Admin: FIREBASE_SERVICE_ACCOUNT contains a bare private key. ' +
        'It must be the FULL service-account JSON (download from Firebase Console → ' +
        'Project Settings → Service Accounts → Generate New Private Key).'
      );
      throw new Error(
        'FIREBASE_SERVICE_ACCOUNT must be the full service-account JSON, not a bare private key. ' +
        'Alternatively, set FIREBASE_SERVICE_ACCOUNT_PATH to the downloaded JSON file.'
      );
    }

    try {
      credentials = JSON.parse(raw);
      logger.info('Firebase Admin: loaded service account from FIREBASE_SERVICE_ACCOUNT env var');
    } catch (err) {
      logger.error('Firebase Admin: FIREBASE_SERVICE_ACCOUNT is not valid JSON:', err.message);
      throw new Error(`FIREBASE_SERVICE_ACCOUNT is not valid JSON: ${err.message}`);
    }
  }

  // ── Initialize the SDK ────────────────────────────────────────────────────
  if (credentials) {
    admin.initializeApp({
      credential: admin.credential.cert(credentials),
    });
  } else {
    // Falls back to Application Default Credentials (GOOGLE_APPLICATION_CREDENTIALS)
    logger.warn(
      'Firebase Admin: No service account configured. ' +
      'Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT in .env. ' +
      'Falling back to Application Default Credentials.'
    );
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
