import { auth, db, storage } from './firebase.js';
import { logAction } from './logger.js';
import { logout } from './login.js';
import {
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  where
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-storage.js';

const toUser = document.getElementById('toUser');
const logoutBtn = document.getElementById('logoutBtn');
const tabContent = document.getElementById('tabContent');
const tabs = document.querySelectorAll('.tab');
const seedBtn = document.getElementById('seedBtn');

const surgeryForm = document.getElementById('surgeryForm');
const patientId = document.getElementById('patientId');
const doctorId = document.getElementById('doctorId');
const anesthesiologistId = document.getElementById('anesthesiologistId');
const otId = document.getElementById('otId');
const scheduledAt = document.getElementById('scheduledAt');
const durationMin = document.getElementById('durationMin');
const anesthesiaType = document.getElementById('anesthesiaType');
const nurses = document.getElementById('nurses');
const assistants = document.getElementById('assistants');
const instruments = document.getElementById('instruments');
const materials = document.getElementById('materials');
const emergency = document.getElementById('emergency');
const priority = document.getElementById('priority');
const remarks = document.getElementById('remarks');
const resetForm = document.getElementById('resetForm');

const adminDateFrom = document.getElementById('adminDateFrom');
const adminDateTo = document.getElementById('adminDateTo');
const adminApplyFilters = document.getElementById('adminApplyFilters');
const adminScheduleList = document.getElementById('adminScheduleList');

const reportSurgeryId = document.getElementById('reportSurgeryId');
const reportFile = document.getElementById('reportFile');
const uploadReportBtn = document.getElementById('uploadReportBtn');

let currentUser = null;
let editingSurgeryId = null;

toUser.addEventListener('click', () => { window.location.href = './index.html'; });
logoutBtn.addEventListener('click', async () => { await logout(); window.location.href = './login.html'; });

function initDefaultDates() {
  const now = new Date();
  const past = new Date(now); past.setDate(now.getDate() - 3);
  const future = new Date(now); future.setDate(now.getDate() + 14);
  adminDateFrom.valueAsDate = past;
  adminDateTo.valueAsDate = future;
}

async function guardAdmin(user) {
  const u = await getDoc(doc(db, 'users', user.uid));
  if (!u.exists() || u.data().role !== 'admin') {
    alert('Access denied: Admins only');
    window.location.href = './index.html';
  }
}

async function renderEntityTab(kind) {
  const col = collection(db, kind);
  const snap = await getDocs(col);
  const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const label = {
    doctors: 'Doctor name',
    patients: 'Patient name',
    operatingRooms: 'Operating Room name'
  }[kind];
  tabContent.innerHTML = `
    <div class="grid" style="grid-template-columns:1fr 140px;align-items:end">
      <div>
        <label>${label}</label>
        <input id="entityName" placeholder="Name"/>
      </div>
      <button id="addEntityBtn" class="button">Add</button>
    </div>
    <div class="list" style="margin-top:10px">
      ${items.map(it => `<div class="card row" style="justify-content:space-between"><div>${it.name||it.id}</div><button data-id="${it.id}" class="button danger del">Delete</button></div>`).join('')}
    </div>
  `;
  document.getElementById('addEntityBtn').onclick = async () => {
    const name = document.getElementById('entityName').value.trim();
    if (!name) return;
    await addDoc(collection(db, kind), { name, createdAt: serverTimestamp() });
    await logAction({ action: 'create', entityType: kind, metadata: { name } });
    renderEntityTab(kind);
  };
  tabContent.querySelectorAll('.del').forEach(btn => btn.onclick = async () => {
    await deleteDoc(doc(db, kind, btn.getAttribute('data-id')));
    await logAction({ action: 'delete', entityType: kind, entityId: btn.getAttribute('data-id') });
    renderEntityTab(kind);
  });
}

tabs.forEach(btn => btn.addEventListener('click', async () => {
  tabs.forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  await renderEntityTab(btn.getAttribute('data-tab'));
}));

seedBtn.addEventListener('click', async () => {
  if (!confirm('Insert sample Doctors, Patients, and Operating Rooms?')) return;
  const now = serverTimestamp();
  const addAll = async (kind, items) => {
    await Promise.all(items.map(item => addDoc(collection(db, kind), { ...item, createdAt: now })));
  };
  await addAll('doctors', [
    { name: 'Dr. A. Sharma', specialization: 'General Surgery' },
    { name: 'Dr. B. Rao', specialization: 'Orthopedics' }
  ]);
  await addAll('patients', [
    { name: 'Rohan Gupta', mrn: 'MRN001' },
    { name: 'Anita Desai', mrn: 'MRN002' }
  ]);
  await addAll('operatingRooms', [
    { name: 'OT-1' },
    { name: 'OT-2' }
  ]);
  await logAction({ action: 'seed', entityType: 'setup' });
  alert('Sample data inserted');
  await populateFormOptions();
  const activeTab = document.querySelector('.tab.active')?.getAttribute('data-tab') || 'doctors';
  await renderEntityTab(activeTab);
});

async function populateFormOptions() {
  const [pSnap, dSnap, aSnap, oSnap] = await Promise.all([
    getDocs(collection(db, 'patients')),
    getDocs(collection(db, 'doctors')),
    getDocs(collection(db, 'doctors')),
    getDocs(collection(db, 'operatingRooms'))
  ]);
  patientId.innerHTML = pSnap.docs.map(d => `<option value="${d.id}">${d.data().name||d.id}</option>`).join('');
  doctorId.innerHTML = dSnap.docs.map(d => `<option value="${d.id}">${d.data().name||d.id}</option>`).join('');
  anesthesiologistId.innerHTML = aSnap.docs.map(d => `<option value="${d.id}">${d.data().name||d.id}</option>`).join('');
  otId.innerHTML = oSnap.docs.map(d => `<option value="${d.id}">${d.data().name||d.id}</option>`).join('');
}

function resetSurgeryForm() {
  editingSurgeryId = null;
  surgeryForm.reset();
}

resetForm.addEventListener('click', resetSurgeryForm);

async function saveSurgery(e) {
  e.preventDefault();
  const payload = {
    patientId: patientId.value,
    doctorId: doctorId.value,
    anesthesiologistId: anesthesiologistId.value || null,
    otId: otId.value,
    scheduledAt: Timestamp.fromDate(new Date(scheduledAt.value)),
    durationMin: parseInt(durationMin.value||'60',10),
    anesthesiaType: anesthesiaType.value || null,
    personnel: {
      nurses: (nurses.value||'').split(',').map(s=>s.trim()).filter(Boolean),
      assistants: (assistants.value||'').split(',').map(s=>s.trim()).filter(Boolean)
    },
    resources: {
      instruments: (instruments.value||'').split(',').map(s=>s.trim()).filter(Boolean),
      materials: (materials.value||'').split(',').map(s=>s.trim()).filter(Boolean)
    },
    remarks: remarks.value || '',
    emergency: !!emergency.checked,
    priority: parseInt(priority.value||'1',10),
    status: 'scheduled',
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid
  };
  if (!editingSurgeryId) {
    const docRef = await addDoc(collection(db, 'surgeries'), { ...payload, createdAt: serverTimestamp(), createdBy: currentUser.uid });
    await logAction({ action: 'create', entityType: 'surgery', entityId: docRef.id, metadata: { otId: payload.otId } });
    await notifyStaff(docRef.id, payload, 'Surgery scheduled');
  } else {
    await updateDoc(doc(db, 'surgeries', editingSurgeryId), payload);
    await logAction({ action: 'update', entityType: 'surgery', entityId: editingSurgeryId });
    await notifyStaff(editingSurgeryId, payload, 'Surgery updated');
  }
  resetSurgeryForm();
}

surgeryForm.addEventListener('submit', saveSurgery);

async function notifyStaff(surgeryId, s, message) {
  const recipients = new Set([s.doctorId, s.anesthesiologistId, ...s.personnel.nurses, ...s.personnel.assistants].filter(Boolean));
  await Promise.all(Array.from(recipients).map(uid => addDoc(collection(db, 'notifications'), {
    userId: uid,
    message: `${message} • OT ${s.otId} • ${new Date(s.scheduledAt.toDate ? s.scheduledAt.toDate() : s.scheduledAt).toLocaleString()}`,
    entityType: 'surgery',
    entityId: surgeryId,
    createdAt: serverTimestamp(),
    read: false
  })));
}

function renderAdminCard(item) {
  const dt = item.scheduledAt?.toDate ? item.scheduledAt.toDate() : new Date(item.scheduledAt);
  return `
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div>
          <div><strong>${dt.toLocaleString()}</strong> • OT: ${item.otId} • Status: <span class="status ${item.status}">${item.status}</span></div>
          <div class="muted">Doctor: ${item.doctorId} • Patient: ${item.patientId}</div>
        </div>
        <div class="row">
          <button class="button" data-act="edit" data-id="${item.id}">Edit</button>
          <button class="button" data-act="postpone" data-id="${item.id}">Postpone</button>
          <button class="button" data-act="complete" data-id="${item.id}">Complete</button>
          <button class="button danger" data-act="cancel" data-id="${item.id}">Cancel</button>
        </div>
      </div>
    </div>
  `;
}

async function loadAdminSchedule() {
  const from = Timestamp.fromDate(new Date(adminDateFrom.value));
  const to = Timestamp.fromDate(new Date(adminDateTo.value));
  const qy = query(collection(db, 'surgeries'), where('scheduledAt', '>=', from), where('scheduledAt', '<=', to), orderBy('scheduledAt', 'asc'));
  const snap = await getDocs(qy);
  const items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a,b) => (b.emergency === a.emergency ? 0 : b.emergency ? 1 : -1) || (b.priority||0)-(a.priority||0));
  adminScheduleList.innerHTML = items.map(renderAdminCard).join('') || '<div class="muted">No items</div>';
  adminScheduleList.querySelectorAll('button[data-id]').forEach(btn => btn.onclick = () => onAction(btn.getAttribute('data-act'), btn.getAttribute('data-id')));

  // Populate report surgery dropdown
  reportSurgeryId.innerHTML = items.map(i => `<option value="${i.id}">${i.id} • ${i.otId} • ${i.scheduledAt?.toDate?.().toLocaleString?.()||''}</option>`).join('');
}

async function onAction(act, id) {
  const ref = doc(db, 'surgeries', id);
  const s = (await getDoc(ref)).data();
  if (!s) return;
  if (act === 'edit') {
    editingSurgeryId = id;
    patientId.value = s.patientId;
    doctorId.value = s.doctorId;
    anesthesiologistId.value = s.anesthesiologistId || '';
    otId.value = s.otId;
    const dt = s.scheduledAt?.toDate ? s.scheduledAt.toDate() : new Date(s.scheduledAt);
    scheduledAt.value = dt.toISOString().slice(0,16);
    durationMin.value = s.durationMin || 60;
    anesthesiaType.value = s.anesthesiaType || '';
    nurses.value = (s.personnel?.nurses||[]).join(',');
    assistants.value = (s.personnel?.assistants||[]).join(',');
    instruments.value = (s.resources?.instruments||[]).join(',');
    materials.value = (s.resources?.materials||[]).join(',');
    emergency.checked = !!s.emergency;
    priority.value = s.priority || 1;
    remarks.value = s.remarks || '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (act === 'postpone') {
    const newIso = prompt('New date-time (YYYY-MM-DDTHH:mm):');
    if (!newIso) return;
    await updateDoc(ref, { scheduledAt: Timestamp.fromDate(new Date(newIso)), status: 'postponed', updatedAt: serverTimestamp(), updatedBy: currentUser.uid });
    await logAction({ action: 'postpone', entityType: 'surgery', entityId: id });
    await notifyStaff(id, { ...s, scheduledAt: newIso }, 'Surgery postponed');
    await loadAdminSchedule();
  }
  if (act === 'complete') {
    await updateDoc(ref, { status: 'completed', updatedAt: serverTimestamp(), updatedBy: currentUser.uid });
    await logAction({ action: 'complete', entityType: 'surgery', entityId: id });
    await notifyStaff(id, s, 'Surgery completed');
    await loadAdminSchedule();
  }
  if (act === 'cancel') {
    if (!confirm('Cancel surgery?')) return;
    await updateDoc(ref, { status: 'cancelled', updatedAt: serverTimestamp(), updatedBy: currentUser.uid });
    await logAction({ action: 'cancel', entityType: 'surgery', entityId: id });
    await notifyStaff(id, s, 'Surgery cancelled');
    await loadAdminSchedule();
  }
}

adminApplyFilters.addEventListener('click', loadAdminSchedule);

uploadReportBtn.addEventListener('click', async () => {
  const sid = reportSurgeryId.value;
  const file = reportFile.files?.[0];
  if (!sid || !file) return alert('Choose surgery and file');
  const storageRef = ref(storage, `reports/${sid}/${Date.now()}_${file.name}`);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  const sref = doc(db, 'surgeries', sid);
  const s = (await getDoc(sref)).data();
  const reportUrls = Array.isArray(s?.reportUrls) ? s.reportUrls : [];
  await updateDoc(sref, { reportUrls: [...reportUrls, url], updatedAt: serverTimestamp(), updatedBy: currentUser.uid });
  await logAction({ action: 'attach_report', entityType: 'surgery', entityId: sid, metadata: { file: file.name } });
  alert('Report uploaded');
});

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = './login.html'; return; }
  currentUser = user;
  await guardAdmin(user);
  await logAction({ action: 'visit', entityType: 'page', metadata: { page: 'admin' } });
  initDefaultDates();
  await populateFormOptions();
  await renderEntityTab('doctors');
  await loadAdminSchedule();
});

