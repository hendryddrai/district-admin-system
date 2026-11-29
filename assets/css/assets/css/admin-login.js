import { auth, db } from '../../../firebase-config.js';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const loginForm = document.getElementById('admin-login-form');
const loginMessage = document.getElementById('admin-login-message');
const submitButton = document.getElementById('admin-login-submit');

function showMessage(message) {
    loginMessage.textContent = message;
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return;

    try {
        const profile = await getDoc(doc(db, 'users', user.uid));
        if (profile.exists() && profile.data().role === 'admin') {
            window.location.href = 'admin-dashboard.html';
        }
    } catch (error) {
        console.error('Unable to check administrator profile:', error.code || error);
    }
});

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    loginMessage.textContent = '';
    submitButton.disabled = true;
    submitButton.textContent = 'Checking account...';
    let authenticatedUser = null;

    try {
        const credential = await signInWithEmailAndPassword(
            auth,
            document.getElementById('admin-username').value.trim().toLowerCase(),
            document.getElementById('admin-password').value
        );
        authenticatedUser = credential.user;
        const profile = await getDoc(doc(db, 'users', authenticatedUser.uid));

        if (!profile.exists() || profile.data().role !== 'admin') {
            await signOut(auth);
            showMessage('This account does not have administrator access.');
            return;
        }

        window.location.href = 'admin-dashboard.html';
    } catch (error) {
        console.error('Administrator sign-in failed:', error.code || error);
        if (authenticatedUser) {
            try {
                await signOut(auth);
            } catch (signOutError) {
                console.error('Unable to clear non-admin session:', signOutError);
            }
        }
        showMessage(`Unable to sign in (${error.code || 'unknown error'}). Check your credentials and connection.`);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Sign In';
    }
});