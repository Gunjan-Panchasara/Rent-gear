import { getMessaging, getToken, onMessage, isSupported, deleteToken } from 'firebase/messaging';
import { app } from '../config/firebase';
import { registerFcmToken, unregisterFcmToken } from './notificationApiService';
import toast from 'react-hot-toast';

let messagingInstance = null;
let unsubscribeForeground = null;
let activeToken = null;

/**
 * Registers the FCM service worker, obtains a token, sends it to the API,
 * and subscribes to foreground messages.
 */
export async function initializeFirebaseMessaging() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  if (activeToken && messagingInstance) {
    return;
  }

  if (unsubscribeForeground) {
    unsubscribeForeground();
    unsubscribeForeground = null;
  }

  if (!(await isSupported())) {
    return;
  }

  const vapidKey = process.env.REACT_APP_FIREBASE_VAPID_KEY;
  if (!vapidKey) {
    // eslint-disable-next-line no-console
    console.warn('[FCM] Set REACT_APP_FIREBASE_VAPID_KEY (Firebase Console → Cloud Messaging → Web Push certificates).');
    return;
  }

  try {
    messagingInstance = getMessaging(app);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[FCM] getMessaging failed:', err);
    return;
  }

  let registration;
  try {
    registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    await navigator.serviceWorker.ready;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[FCM] Service worker registration failed:', err);
    return;
  }

  let token;
  try {
    token = await getToken(messagingInstance, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[FCM] getToken failed:', err);
    return;
  }

  if (!token) {
    return;
  }

  activeToken = token;
  try {
    await registerFcmToken(token, typeof navigator !== 'undefined' ? navigator.userAgent : '');
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[FCM] Could not register token with API:', err?.response?.data || err?.message);
  }

  unsubscribeForeground = onMessage(messagingInstance, (payload) => {
    const title = payload.notification?.title || payload.data?.title || 'RentGear';
    const body = payload.notification?.body || payload.data?.body || '';
    toast(`${title}\n${body}`, { duration: 6000 });
  });
}

/**
 * Removes FCM token locally and from the API (call on logout).
 */
export async function teardownFirebaseMessaging() {
  if (unsubscribeForeground) {
    unsubscribeForeground();
    unsubscribeForeground = null;
  }

  if (messagingInstance && activeToken) {
    try {
      await deleteToken(messagingInstance);
    } catch {
      /* ignore */
    }
    try {
      await unregisterFcmToken(activeToken);
    } catch {
      /* ignore */
    }
  }

  activeToken = null;
  messagingInstance = null;
}
