import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

/**
 * The event switch (`meta/event`) lives in the Merry Christmas Firebase project, which is also the one that
 * holds the admin accounts allowed to change it. Both apps read it from here, through a separate named app
 * so it never collides with the default app each event app initialises for its own project.
 */
const app = initializeApp(firebaseConfig, 'event-switch');
export const switchDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const switchAuth = getAuth(app);
