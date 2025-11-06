import { auth, db } from './firebase.js';
import { logAction } from './logger.js';
import { logout } from './login.js';
import {
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js';
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js';

const toAdmin = document.getElementById('toAdmin');
const logoutBtn = document.getElementById('logoutBtn');
const doctorFilter = document.getElementById('doctorFilter');
const otFilter = document.getElementById('otFilter');
const onlyEmergency = document.getElementById('onlyEmergency');
const dateFrom = document.getElementById('dateFrom');
const dateTo = document.getElementById('dateTo');
const applyFilters = document.getElementById('applyFilters');
const scheduleList = document.getElementById('scheduleList');
const notificationsList = document.getElementById('notificationsList');

let currentUser = null;
let unsubNotif = null;

function initDefaultDates() {
  const now = new Date();
  const past = new Date(now);
  past.setDate(now.getDate() - 3);
  const future = new Date(now);
  future.setDate(now.getDate() + 14);
  dateFrom.valueAsDate = past;
  dateTo.valueAsDate = future;
}

function renderSurgeryCard(s) {
  const dt = s.scheduledAt?.toDate ? s.scheduledAt.toDate() : new Date(s.scheduledAt);
  const statusCls = `status ${s.status}`;
  const emergency = s.emergency ? '<span class="pill">EMERGENCY</span>' : '';
  return `
  <div class="card">
    <div class="row" style="justify-content:space-between;align-items:center;">
      <div>
        <div><strong>${dt.toLocaleString()}</strong> • OT: ${s.otId}</div>
        <div class="muted">Doctor: ${s.doctorName || s.doctorId} • Patient: ${s.patientName || s.patientId}</div>
      </div>
      <div class="row">
        ${emergency}
        <span class="${statusCls}">${s.status}</span>
      </div>
    </div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap">
      <span class="pill">Anesthesia: ${s.anesthesiaType || '-'}</span>
      <span class="pill">Nurses: ${(s.personnel?.nurses||[]).join(', ')||'-'}</span>
      <span class="pill">Assistants: ${(s.personnel?.assistants||[]).join(', ')||'-'}</span>
    </div>
    <div style="margin-top:8px;color:#c7cdd8;font-size:13px">${s.remarks || ''}</div>
  </div>`;
}

async function loadFilters() {
  const [docsSnap, otsSnap] = await Promise.all([
    getDocs(collection(db, 'doctors')),
    getDocs(collection(db, 'operatingRooms'))
  ]);
  doctorFilter.innerHTML = '<option value="">All</option>' + docsSnap.docs.map(d => `<option value="${d.id}">${d.data().name}</option>`).join('');
  otFilter.innerHTML = '<option value="">All</option>' + otsSnap.docs.map(d => `<option value="${d.id}">${d.data().name||d.id}</option>`).join('');
}

async function loadSchedule() {
  const from = Timestamp.fromDate(new Date(dateFrom.value));
  const to = Timestamp.fromDate(new Date(dateTo.value));
  let q = query(
    collection(db, 'surgeries'),
    where('scheduledAt', '>=', from),
    where('scheduledAt', '<=', to),
    orderBy('scheduledAt', 'asc')
  );
  const snap = await getDocs(q);
  const doctorVal = doctorFilter.value;
  const otVal = otFilter.value;
  const emergOnly = onlyEmergency.checked;
  const items = snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(s => (doctorVal ? s.doctorId === doctorVal : true))
    .filter(s => (otVal ? s.otId === otVal : true))
    .filter(s => (emergOnly ? !!s.emergency : true))
    .sort((a,b) => (b.emergency === a.emergency ? 0 : b.emergency ? 1 : -1) || (b.priority||0)-(a.priority||0));
  scheduleList.innerHTML = items.map(renderSurgeryCard).join('') || '<div class="muted">No surgeries in selected window.</div>';
}

function subscribeNotifications() {
  if (unsubNotif) unsubNotif();
  if (!currentUser) return;
  const q = query(collection(db, 'notifications'), where('userId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
  unsubNotif = onSnapshot(q, (snap) => {
    notificationsList.innerHTML = snap.docs.map(d => {
      const n = d.data();
      return `<li>${n.message} <span class="muted" style="float:right">${n.createdAt?.toDate?.().toLocaleString?.()||''}</span></li>`;
    }).join('');
  });
}

toAdmin.addEventListener('click', () => { window.location.href = './admin.html'; });
logoutBtn.addEventListener('click', async () => { await logout(); window.location.href = './login.html'; });
applyFilters.addEventListener('click', loadSchedule);

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = './login.html'; return; }
  currentUser = user;
  await logAction({ action: 'visit', entityType: 'page', metadata: { page: 'index' } });
  initDefaultDates();
  await loadFilters();
  await loadSchedule();
  subscribeNotifications();
});

