/* eslint-disable no-undef */
/* Auto-generated from .env — do not edit. Run: npm start or npm run build */
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

const FIREBASE_CONFIG = {
  "apiKey": "AIzaSyDGRukspUTCr__RGNW_SUL3dqZplD1A1M0",
  "authDomain": "rent-gear-980be.firebaseapp.com",
  "projectId": "rent-gear-980be",
  "storageBucket": "rent-gear-980be.firebasestorage.app",
  "messagingSenderId": "179772373352",
  "appId": "1:179772373352:web:b8ef4888b6e061f135bedd"
};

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

