import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Normalize 127.0.0.1 to localhost for Firebase Auth redirect compatibility
const standaloneUrl = new URL(window.location.href);
if (standaloneUrl.hostname === '127.0.0.1') {
  standaloneUrl.hostname = 'localhost';
  window.location.replace(standaloneUrl.toString());
}

const ADMIN_EMAIL = 'priyanshusahoo961@gmail.com';
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo: u && u.providerData
        ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
        : []
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  showGlobalError(`Unable to complete ${operationType} on ${path || 'board'}. Please check permissions or try again.`);
  throw new Error(JSON.stringify(errInfo));
}

const CATEGORIES = [
  { id: 'Projector', icon: '📽' },
  { id: 'Light / Fan', icon: '💡' },
  { id: 'Water / Washroom', icon: '💧' },
  { id: 'Bench / Desk', icon: '🪑' },
  { id: 'Wi-Fi', icon: '📶' },
  { id: 'Lab Equipment', icon: '🔬' },
  { id: 'Hostel', icon: '🏠' },
  { id: 'Cleanliness', icon: '🧹' }
];
const BUILDINGS = ['All', 'ECE Block', 'ME Block', 'CE Block', 'IE Block', 'CHEM Block', 'MANU Hall', 'Library', 'Boys Hostel', 'Girls Hostel', 'Sports Complex', 'Cafeteria'];

const PREVIEW_ISSUES = [
  {
    id: 'SAMPLE-1',
    title: 'Projector lamp warning light blinking — not turning on',
    note: 'Warning amber light is blinking on the ceiling projector. Morning lecture slides could not be shown.',
    category: 'Projector', building: 'ECE Block', room: 'Room 204',
    photo: 'assets/samples/projector.jpg',
    ownerId: 'preview', reporterName: 'Aarav Sharma', studentRoll: '22ECE045',
    status: 'Pending', facultyRemark: '',
    createdAt: new Date(Date.now() - 3 * 36e5).toISOString(),
    votes: 18, votedByMe: false, isPreview: true
  },
  {
    id: 'SAMPLE-2',
    title: 'Drinking water cooler leaking onto corridor floor',
    note: 'Water is pooling under the cooler tray near the hostel corridor, making the floor slippery.',
    category: 'Water / Washroom', building: 'Boys Hostel', room: 'Hostel A · 1F Corridor',
    photo: 'assets/samples/cooler.jpg',
    ownerId: 'preview', reporterName: 'Rohan Patel', studentRoll: '23CE012',
    status: 'Pending', facultyRemark: '',
    createdAt: new Date(Date.now() - 5 * 36e5).toISOString(),
    votes: 14, votedByMe: false, isPreview: true
  },
  {
    id: 'SAMPLE-3',
    title: 'One side of LED tube light not working',
    note: 'Front row tube light is half dead and flickering during class hours.',
    category: 'Light / Fan', building: 'ME Block', room: 'Lecture Hall 102',
    photo: 'assets/samples/light.jpg',
    ownerId: 'preview', reporterName: 'Riya Verma', studentRoll: '22ME018',
    status: 'In Progress', facultyRemark: 'Electrician informed — will replace tube today after 4 PM.',
    createdAt: new Date(Date.now() - 9 * 36e5).toISOString(),
    votes: 10, votedByMe: false, isPreview: true
  },
  {
    id: 'SAMPLE-4',
    title: 'Broken wooden corner on front student desk',
    note: 'Desktop edge is chipped and sharp, could snag clothes or scratch hands.',
    category: 'Bench / Desk', building: 'CE Block', room: 'Room 305',
    photo: 'assets/samples/bench.jpg',
    ownerId: 'preview', reporterName: 'Ananya Das', studentRoll: '22CHEM07',
    status: 'Fixed', facultyRemark: 'Carpenter repaired and sanded the desk edge. Ready for use.',
    createdAt: new Date(Date.now() - 48 * 36e5).toISOString(),
    votes: 6, votedByMe: false, isPreview: true
  }
];

const I18N = {
  en: {
    signInGoogle: 'Sign in with Google',
    logout: 'Logout',
    reportBtn: 'Report Issue',
    snapBtn: 'Snap & Report',
    calloutTitle: 'Sign in to view live campus posts, upload photos & vote',
    calloutSub: 'Everyone sees the same live board in real time across phones and laptops. Below is a preview of sample campus reports.',
    stAll: 'All', stPending: 'Pending', stProgress: 'In Progress', stFixed: 'Fixed ✓',
    modalTitle: 'Report Campus Issue',
    modalSub: 'Take a photo and tell us the room. That\'s it!',
    lblPhoto: '1. Photo of the Problem *',
    photoHint: 'Capture live photo or upload from gallery',
    lblCategory: '2. What is broken?',
    lblTitle: 'Short Title *',
    lblNote: 'Short Note (optional)',
    lblLoc: '3. Location (Building & Room) *',
    postBtn: 'Post Issue →',
    voteBtn: 'Repair Karo',
    votedBtn: 'Voted'
  },
  hi: {
    signInGoogle: 'Google से लॉगिन करें',
    logout: 'लॉगआउट',
    reportBtn: 'समस्या डालें',
    snapBtn: 'फ़ोटो डालें',
    calloutTitle: 'लाइव कैंपस पोस्ट देखने, फ़ोटो डालने और वोट करने के लिए लॉगिन करें',
    calloutSub: 'सभी फ़ोन और लैपटॉप पर एक ही लाइव बोर्ड दिखता है। नीचे नमूना पोस्ट दिखाए गए हैं।',
    stAll: 'सभी', stPending: 'पेंडिंग', stProgress: 'काम जारी', stFixed: 'ठीक हो गया ✓',
    modalTitle: 'कैंपस की समस्या रिपोर्ट करें',
    modalSub: 'बस फ़ोटो और रूम नंबर डालें — बाकी सर देखेंगे!',
    lblPhoto: '1. समस्या की फ़ोटो *',
    photoHint: 'कैमरे से फ़ोटो लें या गैलरी से चुनें',
    lblCategory: '2. क्या खराब है?',
    lblTitle: 'छोटा शीर्षक *',
    lblNote: 'अतिरिक्त जानकारी (वैकल्पिक)',
    lblLoc: '3. लोकेशन (भवन और रूम) *',
    postBtn: 'पोस्ट करें →',
    voteBtn: 'रिपेयर करो',
    votedBtn: 'वोट किया'
  }
};

// State
let currentUser = null;
let liveIssues = [];
let voteMap = new Map(); // issueId -> Set of voter UIDs
let unsubIssues = null;
const unsubVotes = new Map(); // issueId -> unsubscribe fn

let lang = localStorage.getItem('nist_lang') || 'en';
let theme = localStorage.getItem('nist_theme') || 'light';
let filterStatus = 'All';
let filterBldg = 'All';
let sortBy = 'votes';
let selectedCat = 'Projector';
let capturedPhoto = '';
let webcamStream = null;
let editingIssueId = null;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function isAdminUser(user) {
  return Boolean(user && user.email === ADMIN_EMAIL && user.emailVerified);
}

function showToast(msg, tone = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = msg;
  $('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

function showGlobalError(msg) {
  const box = $('global-error');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
}

function clearGlobalError() {
  const box = $('global-error');
  if (box) box.classList.add('hidden');
}

function showAuthFallbackLink() {
  const link = $('open-standalone-link');
  if (!link) return;
  link.href = standaloneUrl.toString();
  link.classList.remove('hidden');
}

function timeAgo(iso) {
  const hrs = (Date.now() - new Date(iso).getTime()) / 36e5;
  if (hrs < 0.05) return 'Just now';
  if (hrs < 1) return `${Math.max(1, Math.round(hrs * 60))}m ago`;
  if (hrs < 24) return `${Math.round(hrs)}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function compressFile(file, cb) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const encode = (maxW, quality) => {
        let w = img.width, h = img.height;
        if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        return c.toDataURL('image/jpeg', quality);
      };
      let out = encode(720, 0.68);
      if (out.length > 650000) out = encode(560, 0.55);
      if (out.length > 650000) out = encode(420, 0.45);
      if (out.length > 650000) {
        showToast('Photo is too large even after compression. Please pick another photo.', 'error');
        return;
      }
      cb(out);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', theme);
  $('theme-btn').textContent = theme === 'dark' ? '☀️' : '🌙';
}
function toggleTheme() {
  theme = theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('nist_theme', theme);
  applyTheme();
}
function applyLang() {
  const dict = I18N[lang] || I18N.en;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    if (dict[k]) el.textContent = dict[k];
  });
  $('lang-btn').textContent = lang === 'en' ? 'हिन्दी' : 'English';
  renderApp();
}
function toggleLang() {
  lang = lang === 'en' ? 'hi' : 'en';
  localStorage.setItem('nist_lang', lang);
  applyLang();
}

// ================= AUTH =================
async function doGoogleSignIn() {
  clearGlobalError();
  if (window.self !== window.top) {
    showAuthFallbackLink();
  }
  try {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);
    showToast(`Signed in as ${res.user.displayName || res.user.email}`, 'success');
    return res.user;
  } catch (err) {
    const code = err && err.code ? err.code : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      showAuthFallbackLink();
      showToast('Please open in a browser tab to complete Google Sign-In.', 'error');
    } else {
      showGlobalError(`Sign-in error: ${err.message || code}`);
    }
    return null;
  }
}

function cleanupListeners() {
  if (unsubIssues) { unsubIssues(); unsubIssues = null; }
  for (const fn of unsubVotes.values()) fn();
  unsubVotes.clear();
  voteMap.clear();
  liveIssues = [];
}

function attachIssueListeners() {
  cleanupListeners();
  const issuesRef = collection(db, 'issues');
  unsubIssues = onSnapshot(
    issuesRef,
    (snap) => {
      clearGlobalError();
      const activeIds = new Set();
      liveIssues = snap.docs.map((d) => {
        activeIds.add(d.id);
        return { id: d.id, ...d.data() };
      });

      // Remove stale vote listeners
      for (const [id, fn] of unsubVotes.entries()) {
        if (!activeIds.has(id)) {
          fn();
          unsubVotes.delete(id);
          voteMap.delete(id);
        }
      }

      // Attach live vote subcollection listener per issue
      for (const issue of liveIssues) {
        if (unsubVotes.has(issue.id)) continue;
        const vRef = collection(db, 'issues', issue.id, 'votes');
        const unsub = onSnapshot(
          vRef,
          (vSnap) => {
            const set = new Set(vSnap.docs.map((vd) => vd.id));
            voteMap.set(issue.id, set);
            renderApp();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `issues/${issue.id}/votes`)
        );
        unsubVotes.set(issue.id, unsub);
      }

      renderApp();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'issues')
  );
}

function updateAuthUI() {
  const signedIn = Boolean(currentUser);
  const isFac = isAdminUser(currentUser);

  $('signed-out-actions').classList.toggle('hidden', signedIn);
  $('signed-in-actions').classList.toggle('hidden', !signedIn);
  $('signin-callout').classList.toggle('hidden', signedIn);

  if (signedIn) {
    $('user-chip').classList.toggle('faculty', isFac);
    $('user-chip-badge').textContent = isFac ? '🎓 SIR' : '👤';
    $('user-chip-name').textContent = isFac ? 'Faculty Admin' : (currentUser.displayName || 'Student');
    $('status-dot').style.background = 'var(--success)';
    $('status-text').textContent = 'Live Sync';
    $('report-as-hint').textContent = `Posting as ${currentUser.displayName || currentUser.email}`;
  } else {
    $('status-dot').style.background = 'var(--warning)';
    $('status-text').textContent = 'Preview';
  }

  document.body.classList.toggle('is-faculty', isFac);
  const repBtn = $('btn-new-issue'); if (repBtn) repBtn.classList.toggle('hidden', isFac);
  const fab = $('mobile-fab'); if (fab) fab.classList.toggle('hidden', isFac);
  if (isFac && filterStatus === 'All') filterStatus = 'Pending';
  if ($('role-banner')) $('role-banner').classList.toggle('faculty-mode', isFac);
  if (isFac) {
    $('banner-title').textContent = lang === 'hi' ? 'सर रिव्यू पैनल — सबसे ज़्यादा वोट वाली समस्याएँ ऊपर हैं' : 'Faculty Dashboard';
    $('banner-desc').textContent = lang === 'hi' ? 'फ़ोटो और रूम नंबर देखकर तय करें: Approve करें, Fixed ✓ मार्क करें या नोट लिखें।' : 'Highest-voted requests first — approve, mark fixed, or add notes.';
  } else {
    $('banner-title').textContent = lang === 'hi' ? 'टूटी लाइट, प्रोजेक्टर या बेंच की फ़ोटो डालें — सभी वोट करेंगे!' : 'Campus Issues';
    $('banner-desc').textContent = lang === 'hi' ? 'बस फ़ोटो और रूम नंबर भेजें। जिस समस्या पर ज़्यादा ▲ रिपेयर करो वोट होंगे, सर उसे पहले ठीक करवाएंगे।' : 'Vote ▲ Repair Karo on what should be fixed first.';
  }
}

// ================= RENDER FEED =================
function getDisplayIssues() {
  if (!currentUser) return PREVIEW_ISSUES;
  return liveIssues.map((i) => {
    const voters = voteMap.get(i.id) || new Set();
    return {
      ...i,
      votes: voters.size,
      votedByMe: voters.has(currentUser.uid),
      isPreview: false
    };
  });
}

function statusMeta(st) {
  return {
    Pending:       { cls: 'status-pending',  label: lang === 'hi' ? 'पेंडिंग' : 'Pending Review' },
    'In Progress': { cls: 'status-progress', label: lang === 'hi' ? 'काम जारी' : 'In Progress' },
    Fixed:         { cls: 'status-fixed',    label: lang === 'hi' ? 'ठीक हो गया ✓' : 'Fixed ✓' },
    Rejected:      { cls: 'status-rejected', label: lang === 'hi' ? 'रद्द / डुप्लीकेट' : 'Rejected' }
  }[st] || { cls: 'status-pending', label: st };
}

function renderApp() {
  const all = getDisplayIssues();
  const total = all.length;
  const pending = all.filter((i) => i.status === 'Pending').length;
  const prog = all.filter((i) => i.status === 'In Progress').length;
  const fixed = all.filter((i) => i.status === 'Fixed').length;

  $('stats-row').innerHTML = `
    <span class="stat-chip"><strong>${total}</strong> ${lang === 'hi' ? 'कुल' : 'Total'}</span>
    <span class="stat-chip warn"><strong>${pending}</strong> ${lang === 'hi' ? 'पेंडिंग' : 'Pending'}</span>
    <span class="stat-chip info"><strong>${prog}</strong> ${lang === 'hi' ? 'जारी' : 'Active'}</span>
    <span class="stat-chip ok"><strong>${fixed}</strong> ${lang === 'hi' ? 'ठीक' : 'Fixed'}</span>
  `;

  const bSel = $('bldg-select');
  if (bSel && bSel.options.length <= 1) {
    bSel.innerHTML = BUILDINGS.map((b) => `<option value="${esc(b)}">${b === 'All' ? 'All Blocks' : esc(b)}</option>`).join('');
  }
  if (bSel) bSel.value = filterBldg;

  const q = ($('search-input').value || '').trim().toLowerCase();
  const list = all.filter((i) => {
    if (filterStatus !== 'All' && i.status !== filterStatus) return false;
    if (filterBldg !== 'All' && i.building !== filterBldg) return false;
    if (q) {
      const hay = `${i.title} ${i.note} ${i.building} ${i.room} ${i.category} ${i.reporterName} ${i.studentRoll || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
    return (b.votes - a.votes) || (new Date(b.createdAt) - new Date(a.createdAt));
  });

  const dict = I18N[lang] || I18N.en;
  const isFac = isAdminUser(currentUser);
  const topVoteId = sortBy === 'votes' && list.length && list[0].status !== 'Fixed' ? list[0].id : null;
  const grid = $('feed-grid');

  if (!list.length) {
    const showSeedBtn = currentUser && isFac && liveIssues.length === 0;
    grid.innerHTML = `
      <div class="empty-state">
        <div style="font-size:32px;margin-bottom:8px">📷</div>
        <strong>${currentUser && liveIssues.length === 0 ? 'No campus issues posted yet!' : 'No issues match your filter.'}</strong>
        <p style="margin-top:4px;font-size:12.5px">Click Report Issue to upload the first photo from your classroom or hostel.</p>
        ${showSeedBtn ? `<button type="button" id="btn-seed-samples" class="btn btn-primary btn-sm" style="margin-top:14px">Load 4 Sample Issues</button>` : ''}
      </div>`;
    const sb = $('btn-seed-samples');
    if (sb) sb.addEventListener('click', seedSampleIssues);
    return;
  }

  grid.innerHTML = list.map((i, idx) => {
    const sm = statusMeta(i.status);
    const remarkCls = i.status === 'In Progress' ? 'progress' : i.status === 'Rejected' ? 'rejected' : '';
    const rollTag = i.studentRoll ? `<strong class="mono">${esc(i.studentRoll)}</strong> · ` : '';
    return `
      <article class="issue-card" style="--i:${idx}">
        <div class="card-photo-wrap" data-open="${esc(i.id)}">
          <img src="${esc(i.photo || 'assets/samples/light.jpg')}" alt="${esc(i.title)}" loading="lazy" />
          <div class="photo-overlay-top">
            <span class="status-badge ${sm.cls}">${esc(sm.label)}</span>
            <span class="cat-badge">${esc(i.category)}</span>
          </div>
          ${i.id === topVoteId ? `<span class="rank-badge">🔥 #1 Most Voted</span>` : ''}
        </div>
        <div class="card-body">
          <span class="card-loc">📍 ${esc(i.building)} · ${esc(i.room)}</span>
          <h3 class="card-title" data-open="${esc(i.id)}">${esc(i.title)}</h3>
          ${i.note ? `<p class="card-note">${esc(i.note)}</p>` : ''}
          <div class="card-meta">
            <span>👤 ${rollTag}${esc(i.reporterName)}</span>
            <span>·</span>
            <span>${timeAgo(i.createdAt)}</span>
          </div>
          ${i.facultyRemark ? `<div class="sir-remark ${remarkCls}"><strong>Sir's Note:</strong> ${esc(i.facultyRemark)}</div>` : ''}
        </div>
        <div class="card-foot">
          ${isFac && !i.isPreview ? `
            <span class="faculty-vote-badge ${i.votes >= 12 && i.status === 'Pending' ? 'urgent' : ''}">▲ ${i.votes} votes</span>
            <div class="fac-actions">
              ${i.status === 'Pending' ? `<button type="button" class="btn btn-primary btn-sm" data-quick="${esc(i.id)}" data-qstatus="In Progress">Approve</button>` : ''}
              ${(i.status === 'Pending' || i.status === 'In Progress') ? `<button type="button" class="btn btn-success btn-sm" data-quick="${esc(i.id)}" data-qstatus="Fixed">Fixed ✓</button>` : ''}
              <button type="button" class="btn btn-secondary btn-sm" data-open="${esc(i.id)}">${i.status === 'Pending' || i.status === 'In Progress' ? 'Note' : 'View'}</button>
            </div>
          ` : `
            <button type="button" class="vote-btn ${i.votedByMe ? 'voted' : ''}" data-vote="${esc(i.id)}" title="${i.votedByMe ? 'Remove your vote' : 'Vote to repair this first'}">
              <span>${i.votedByMe ? '✓' : '▲'}</span>
              <span>${i.votedByMe ? dict.votedBtn : dict.voteBtn}</span>
              <span class="vote-count">${i.votes}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-open="${esc(i.id)}">View Photo</button>
          `}
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-vote]').forEach((btn) => btn.addEventListener('click', () => handleVote(btn.dataset.vote)));
  grid.querySelectorAll('[data-quick]').forEach((btn) => btn.addEventListener('click', async () => {
    const id = btn.dataset.quick;
    const status = btn.dataset.qstatus;
    try {
      await updateDoc(doc(db, 'issues', id), { status, updatedAt: new Date().toISOString() });
      showToast(`Updated to ${status}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `issues/${id}`);
    }
  }));
  grid.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', () => openDetail(el.dataset.open)));
}

// ================= ACTIONS =================
async function seedSampleIssues() {
  if (!auth.currentUser) return;
  const now = new Date();
  for (let idx = 0; idx < PREVIEW_ISSUES.length; idx++) {
    const s = PREVIEW_ISSUES[idx];
    const id = `NIST-${101 + idx}`;
    const createdAt = new Date(now.getTime() - (idx + 1) * 4 * 36e5).toISOString();
    try {
      await setDoc(doc(db, 'issues', id), {
        title: s.title,
        note: s.note,
        category: s.category,
        building: s.building,
        room: s.room,
        photo: s.photo,
        ownerId: auth.currentUser.uid,
        reporterName: s.reporterName,
        studentRoll: s.studentRoll,
        status: 'Pending',
        facultyRemark: '',
        createdAt,
        updatedAt: createdAt
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `issues/${id}`);
    }
  }
  showToast('4 sample campus issues added!', 'success');
}

async function handleVote(issueId) {
  if (!currentUser) {
    const u = await doGoogleSignIn();
    if (!u) return;
    showToast('Signed in! Tap Repair Karo again to vote on a live issue.');
    return;
  }
  if (issueId.startsWith('SAMPLE-')) {
    showToast('That is a preview sample — post or vote on a live issue!');
    return;
  }
  const voters = voteMap.get(issueId) || new Set();
  const voteRef = doc(db, 'issues', issueId, 'votes', currentUser.uid);
  try {
    if (voters.has(currentUser.uid)) {
      await deleteDoc(voteRef);
      showToast('Vote removed.');
    } else {
      await setDoc(voteRef, { uid: currentUser.uid, createdAt: new Date().toISOString() });
      showToast('Voted ▲ Repair Karo!', 'success');
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `issues/${issueId}/votes/${currentUser.uid}`);
  }
}

function openDetail(id) {
  const i = getDisplayIssues().find((x) => x.id === id);
  if (!i) return;
  const sm = statusMeta(i.status);
  const isFac = isAdminUser(currentUser) && !i.isPreview;
  const isOwner = currentUser && currentUser.uid === i.ownerId && !i.isPreview;

  $('detail-modal').innerHTML = `
    <div class="modal-head">
      <div style="min-width:0">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px">
          <span class="mono muted" style="font-size:12px">${esc(i.id)}</span>
          <span class="status-badge ${sm.cls}" style="font-size:11px;padding:2px 8px">${esc(sm.label)}</span>
        </div>
        <h2 style="font-size:16px;font-weight:800;line-height:1.3">${esc(i.title)}</h2>
      </div>
      <button type="button" class="close-btn" id="detail-close">&times;</button>
    </div>
    <div class="modal-body">
      <div style="border-radius:12px;overflow:hidden;border:1px solid var(--border)">
        <img src="${esc(i.photo || 'assets/samples/light.jpg')}" alt="${esc(i.title)}" style="width:100%;max-height:360px;object-fit:cover" />
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">
        <span class="card-loc">📍 ${esc(i.building)} · ${esc(i.room)}</span>
        <button type="button" class="vote-btn ${i.votedByMe ? 'voted' : ''}" id="detail-vote-btn">
          <span>${i.votedByMe ? '✓' : '▲'}</span>
          <span>${i.votedByMe ? 'Voted' : 'Repair Karo'}</span>
          <span class="vote-count">${i.votes}</span>
        </button>
      </div>

      ${i.note ? `<p style="font-size:13.5px;color:var(--text-sec);line-height:1.55">${esc(i.note)}</p>` : ''}

      <div class="card-meta" style="padding:10px 12px;background:var(--surface-soft);border-radius:10px;border:1px solid var(--border)">
        <span>Reported by ${i.studentRoll ? `<strong class="mono">${esc(i.studentRoll)}</strong> · ` : ''}${esc(i.reporterName)}</span>
        <span>·</span>
        <span>${timeAgo(i.createdAt)}</span>
      </div>

      ${i.facultyRemark ? `<div class="sir-remark ${i.status === 'In Progress' ? 'progress' : i.status === 'Rejected' ? 'rejected' : ''}"><strong>Sir's Official Note:</strong> ${esc(i.facultyRemark)}</div>` : ''}

      ${isFac ? `
        <div style="padding:14px;border-radius:12px;background:var(--surface-soft);border:1px solid var(--border-strong);display:flex;flex-direction:column;gap:10px">
          <strong style="font-size:13px">🎓 Sir's Decision</strong>
          <div class="field">
            <label for="d-remark">Note for Students (optional)</label>
            <input id="d-remark" type="text" maxlength="400" value="${esc(i.facultyRemark || '')}" placeholder="e.g., Electrician coming tomorrow at 10 AM" />
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn btn-primary btn-sm" data-decide="In Progress">🔧 Approve &amp; Repair</button>
            <button type="button" class="btn btn-success btn-sm" data-decide="Fixed">✓ Mark Fixed</button>
            <button type="button" class="btn btn-danger-outline btn-sm" data-decide="Rejected">✕ Reject</button>
          </div>
        </div>
      ` : ''}
    </div>
    <div class="modal-foot">
      <div style="display:flex;gap:8px">
        ${(isOwner || isFac) ? `<button type="button" class="btn btn-danger-outline btn-sm" id="detail-delete">🗑 Delete</button>` : ''}
        ${isOwner ? `<button type="button" class="btn btn-secondary btn-sm" id="detail-edit">✎ Edit</button>` : ''}
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="detail-done">Close</button>
    </div>
  `;

  $('detail-overlay').classList.remove('hidden');
  $('detail-close').addEventListener('click', closeDetail);
  $('detail-done').addEventListener('click', closeDetail);
  $('detail-vote-btn').addEventListener('click', async () => { await handleVote(i.id); if (!i.isPreview) closeDetail(); });

  $('detail-modal').querySelectorAll('[data-decide]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const status = btn.dataset.decide;
      const remark = ($('d-remark').value || '').trim().slice(0, 400);
      try {
        await updateDoc(doc(db, 'issues', i.id), {
          status,
          facultyRemark: remark,
          updatedAt: new Date().toISOString()
        });
        closeDetail();
        showToast(`Updated to "${status}".`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `issues/${i.id}`);
      }
    });
  });

  const delBtn = $('detail-delete');
  if (delBtn) {
    delBtn.addEventListener('click', async () => {
      try {
        await deleteDoc(doc(db, 'issues', i.id));
        closeDetail();
        showToast('Issue deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `issues/${i.id}`);
      }
    });
  }

  const editBtn = $('detail-edit');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      closeDetail();
      openReportModal(i);
    });
  }
}

function closeDetail() { $('detail-overlay').classList.add('hidden'); }

// ================= REPORT / EDIT MODAL =================
function renderCategoryChips() {
  $('cat-chips').innerHTML = CATEGORIES.map((c) =>
    `<button type="button" class="cat-chip ${selectedCat === c.id ? 'active' : ''}" data-cat="${esc(c.id)}">${c.icon} ${esc(c.id)}</button>`
  ).join('');
  $('cat-chips').querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => { selectedCat = btn.dataset.cat; renderCategoryChips(); });
  });
}

function stopWebcam() {
  if (webcamStream) {
    webcamStream.getTracks().forEach((t) => t.stop());
    webcamStream = null;
  }
  $('webcam-box').classList.add('hidden');
}

function setPhoto(dataUrl) {
  capturedPhoto = dataUrl;
  stopWebcam();
  if (dataUrl) {
    $('f-preview').src = dataUrl;
    $('preview-wrap').classList.remove('hidden');
    $('photo-empty').classList.add('hidden');
  } else {
    $('preview-wrap').classList.add('hidden');
    $('photo-empty').classList.remove('hidden');
    $('f-camera').value = '';
    $('f-gallery').value = '';
  }
}

async function openReportModal(editIssue = null) {
  if (!auth.currentUser) {
    const u = await doGoogleSignIn();
    if (!u) return;
  }
  editingIssueId = editIssue ? editIssue.id : null;
  $('report-form').reset();
  if (editIssue) {
    selectedCat = editIssue.category;
    $('f-title').value = editIssue.title;
    $('f-note').value = editIssue.note || '';
    $('f-roll').value = editIssue.studentRoll || '';
    $('f-roll').disabled = true;
    $('f-building').value = editIssue.building;
    $('f-room').value = editIssue.room;
    setPhoto(editIssue.photo || '');
    $('report-modal-title').textContent = 'Edit Issue';
    $('report-submit').textContent = 'Save Changes';
  } else {
    selectedCat = 'Projector';
    $('f-roll').disabled = false;
    $('f-roll').value = localStorage.getItem('nist_roll') || '';
    setPhoto('');
    $('report-modal-title').textContent = (I18N[lang] || I18N.en).modalTitle;
    $('report-submit').textContent = (I18N[lang] || I18N.en).postBtn;
  }
  renderCategoryChips();
  $('report-overlay').classList.remove('hidden');
}

function closeReportModal() {
  stopWebcam();
  editingIssueId = null;
  $('report-overlay').classList.add('hidden');
}

// ================= INIT =================
function initSplash() {
  const el = $("splash-screen");
  if (!el) return;
  const force = new URLSearchParams(window.location.search).has("splash");
  if (sessionStorage.getItem("nist_splash_seen") && !force) { el.remove(); return; }
  sessionStorage.setItem("nist_splash_seen", "1");
  let done = false;
  const hide = () => { if (done) return; done = true; el.classList.add("splash-hide"); setTimeout(() => el.remove(), 460); };
  el.addEventListener("click", hide);
  setTimeout(hide, 1180);
}

function init() {
  initSplash();
  applyTheme();
  renderCategoryChips();
  updateAuthUI();
  applyLang();

  if (window.self !== window.top) {
    showAuthFallbackLink();
  }

  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    updateAuthUI();
    if (user) {
      attachIssueListeners();
    } else {
      cleanupListeners();
      renderApp();
    }
  });

  $('btn-google-signin').addEventListener('click', doGoogleSignIn);
  $('btn-callout-signin').addEventListener('click', doGoogleSignIn);
  $('btn-logout').addEventListener('click', async () => {
    await signOut(auth);
    showToast('Signed out.');
  });

  $('theme-btn').addEventListener('click', toggleTheme);
  $('lang-btn').addEventListener('click', toggleLang);
  $('btn-new-issue').addEventListener('click', () => openReportModal());
  $('banner-cta').addEventListener('click', () => openReportModal());
  $('mobile-fab').addEventListener('click', () => openReportModal());
  $('report-close').addEventListener('click', closeReportModal);
  $('report-cancel').addEventListener('click', closeReportModal);

  $('search-input').addEventListener('input', renderApp);
  $('sort-select').addEventListener('change', (e) => { sortBy = e.target.value; renderApp(); });
  if ($('bldg-select')) $('bldg-select').addEventListener('change', (e) => { filterBldg = e.target.value; renderApp(); });
  document.querySelectorAll('.seg-tab').forEach((t) => t.addEventListener('click', () => {
    filterStatus = t.dataset.status;
    document.querySelectorAll('.seg-tab').forEach((x) => x.classList.toggle('active', x === t));
    renderApp();
  }));

  $('f-camera').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) compressFile(f, setPhoto); });
  $('f-gallery').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) compressFile(f, setPhoto); });
  $('btn-remove-photo').addEventListener('click', () => setPhoto(''));

  $('btn-webcam').addEventListener('click', async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Webcam unavailable here — use Take Photo or Upload Photo.', 'error');
      return;
    }
    try {
      webcamStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      $('webcam-video').srcObject = webcamStream;
      $('photo-empty').classList.add('hidden');
      $('webcam-box').classList.remove('hidden');
    } catch (err) {
      showToast('Camera permission denied — please use Upload Photo.', 'error');
    }
  });
  $('btn-stop-cam').addEventListener('click', () => { stopWebcam(); $('photo-empty').classList.remove('hidden'); });
  $('btn-snap').addEventListener('click', () => {
    const v = $('webcam-video');
    const c = document.createElement('canvas');
    const maxW = 720;
    let w = v.videoWidth || 640, h = v.videoHeight || 360;
    if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    setPhoto(c.toDataURL('image/jpeg', 0.68));
  });

  $('btn-gps').addEventListener('click', () => {
    const list = BUILDINGS.filter((b) => b !== 'All');
    const cur = list.indexOf($('f-building').value);
    const next = list[(cur + 1) % list.length];
    $('f-building').value = next;
    showToast(`Selected: ${next}`);
  });

  $('report-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!auth.currentUser) {
      const u = await doGoogleSignIn();
      if (!u) return;
    }
    const fallbackPhoto = selectedCat === 'Projector' ? 'assets/samples/projector.jpg'
      : selectedCat === 'Water / Washroom' ? 'assets/samples/cooler.jpg'
      : selectedCat === 'Bench / Desk' ? 'assets/samples/bench.jpg'
      : 'assets/samples/light.jpg';

    const title = $('f-title').value.trim().slice(0, 140);
    const note = $('f-note').value.trim().slice(0, 600);
    const building = $('f-building').value;
    const room = $('f-room').value.trim().slice(0, 80);
    const photo = capturedPhoto || fallbackPhoto;
    const now = new Date().toISOString();

    if (editingIssueId) {
      try {
        await updateDoc(doc(db, 'issues', editingIssueId), {
          title, note, category: selectedCat, building, room, photo, updatedAt: now
        });
        closeReportModal();
        showToast('Changes saved!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `issues/${editingIssueId}`);
      }
      return;
    }

    const roll = $('f-roll').value.trim().toUpperCase().slice(0, 32);
    if (roll) localStorage.setItem('nist_roll', roll);
    const id = `ISS-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    try {
      await setDoc(doc(db, 'issues', id), {
        title,
        note,
        category: selectedCat,
        building,
        room,
        photo,
        ownerId: auth.currentUser.uid,
        reporterName: (auth.currentUser.displayName || 'Student').slice(0, 100),
        studentRoll: roll,
        status: 'Pending',
        facultyRemark: '',
        createdAt: now,
        updatedAt: now
      });
      await setDoc(doc(db, 'issues', id, 'votes', auth.currentUser.uid), {
        uid: auth.currentUser.uid,
        createdAt: now
      });
      closeReportModal();
      showToast('Issue posted live! Students can now vote ▲ Repair Karo.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `issues/${id}`);
    }
  });

  $('report-overlay').addEventListener('click', (e) => { if (e.target.id === 'report-overlay') closeReportModal(); });
  $('detail-overlay').addEventListener('click', (e) => { if (e.target.id === 'detail-overlay') closeDetail(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeReportModal(); closeDetail(); }
  });
}

document.addEventListener('DOMContentLoaded', init);
