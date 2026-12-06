import { getApp, getApps, initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBh3a2UpUsrzN1TID04j1wMpVxGqSYOJuY",
    authDomain: "dams-b3e97.firebaseapp.com",
    projectId: "dams-b3e97",
    messagingSenderId: "51722579003",
    appId: "1:51722579003:web:ba252bd0cc02de21e7c01e",
    measurementId: "G-PV19D7J6HV"
};

export const mediaApiUrl = 'https://dams-media-api.dams-media-api.workers.dev';
export function getMediaApiUrl(path = '') {
    if (!mediaApiUrl) {
        throw new Error('Set the Cloudflare Worker URL in assets/firebase-config.js.');
    }
    return `${mediaApiUrl.replace(/\/$/, '')}${path}`;
}
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const analytics = isSupported().then((supported) => (
    supported ? getAnalytics(app) : null
));
