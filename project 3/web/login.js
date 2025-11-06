import { auth, db } from './firebase.js';
import { logAction } from './logger.js';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js';

const authContent = document.getElementById('authContent');
const tabs = document.querySelectorAll('.tab');

function renderLogin() {
  authContent.innerHTML = `
    <form id="loginForm" class="grid" style="grid-template-columns:1fr;">
      <div>
        <label for="loginEmail">Email</label>
        <input type="email" id="loginEmail" required />
      </div>
      <div>
        <label for="loginPassword">Password</label>
        <input type="password" id="loginPassword" required />
      </div>
      <button class="button primary" type="submit">Login</button>
    </form>
  `;
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      await logAction({ action: 'login', entityType: 'auth', metadata: { email } });
    } catch (err) {
      alert(err.message);
    }
  });
}

function renderSignup() {
  authContent.innerHTML = `
    <form id="signupForm" class="grid" style="grid-template-columns:1fr;">
      <div>
        <label for="signupEmail">Email</label>
        <input type="email" id="signupEmail" required />
      </div>
      <div>
        <label for="signupPassword">Password</label>
        <input type="password" id="signupPassword" required />
      </div>
      <div>
        <label for="displayName">Display Name</label>
        <input type="text" id="displayName" required />
      </div>
      <button class="button primary" type="submit">Create Account</button>
    </form>
  `;
  document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const displayName = document.getElementById('displayName').value;
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, 'users', user.uid), {
        email,
        displayName,
        role: 'user',
        createdAt: serverTimestamp()
      });
      await logAction({ action: 'signup', entityType: 'auth', entityId: user.uid, metadata: { email } });
    } catch (err) {
      alert(err.message);
    }
  });
}

tabs.forEach(btn => btn.addEventListener('click', () => {
  tabs.forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const tab = btn.getAttribute('data-tab');
  if (tab === 'login') renderLogin();
  else renderSignup();
}));

renderLogin();

onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  const snap = await getDoc(doc(db, 'users', user.uid));
  const role = snap.exists() ? snap.data().role : 'user';
  if (role === 'admin') window.location.href = './admin.html';
  else window.location.href = './index.html';
});

// Expose logout for other pages to reuse via module import
export async function logout() {
  await signOut(auth);
  await logAction({ action: 'logout', entityType: 'auth' });
}

