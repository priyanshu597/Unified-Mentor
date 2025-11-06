import { auth, db } from './firebase.js';
import { addDoc, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js';

export async function logAction({ action, entityType, entityId = null, metadata = {} }) {
  const user = auth.currentUser;
  const payload = {
    userId: user ? user.uid : null,
    action,
    entityType,
    entityId,
    metadata,
    createdAt: serverTimestamp()
  };
  try {
    console.info('[LOG]', payload);
    await addDoc(collection(db, 'logs'), payload);
  } catch (e) {
    console.error('Failed to log action', e);
  }
}

