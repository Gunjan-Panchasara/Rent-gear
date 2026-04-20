/* eslint-disable no-undef */
/* Auto-generated from .env — do not edit.
   Run `npm start` or `npm run build` to regenerate this file from your .env. */
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

const FIREBASE_CONFIG = self.FIREBASE_CONFIG || self.__FIREBASE_CONFIG__ || null;

function hasRequiredFirebaseConfig(config) {
  return Boolean(
    config &&
    config.apiKey &&
    config.authDomain &&
    config.projectId &&
    config.storageBucket &&
    config.messagingSenderId &&
    config.appId
  );
}

if (hasRequiredFirebaseConfig(FIREBASE_CONFIG)) {
  firebase.initializeApp(FIREBASE_CONFIG);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || payload.data?.title || 'RentGear';
    const body = payload.notification?.body || payload.data?.body || '';
    return self.registration.showNotification(title, {
      body,
      icon: '/logo192.png',
      badge: '/logo192.png',
      data: payload.data || {},
    });
  });
} else {
  console.warn(
    'firebase-messaging-sw.js loaded without generated Firebase config. ' +
    'Ensure this placeholder is overwritten at build/start time.'
  );
}
