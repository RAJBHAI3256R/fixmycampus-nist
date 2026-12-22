/* FixMyCampus — NIST College (Simple Student Photo Reporting & Voting App)
 * Works live with Python SQLite3 backend (backend/server.py) OR offline via localStorage.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'nist_campus_simple_v1';
  const USER_KEY = 'nist_campus_user_v1';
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

  const SEED_ISSUES = [
    {
      id: 'ISS-101',
      title: 'Projector lamp warning light blinking — not turning on',
      note: 'Warning amber light is blinking on the ceiling projector. Morning lecture slides could not be shown.',
      category: 'Projector', building: 'ECE Block', room: 'Room 204',
      photo: 'assets/samples/projector.jpg',
      reporterId: '22ECE045', reporterName: 'Aarav Sharma', reporterDept: 'ECE',
      status: 'Pending', facultyRemark: '',
      createdAt: new Date(Date.now() - 3 * 36e5).toISOString(),
      voters: ['22ECE045','22ME018','23CE012','22CHEM07','22IE031','22NIST01','22NIST02','22NIST03','22NIST04','22NIST05','22NIST06','22NIST07','22NIST08','22NIST09','22NIST10','22NIST11','22NIST12','22NIST13'],
      votes: 18
    },
    {
      id: 'ISS-102',
      title: 'One side of LED tube light not working',
      note: 'Front row tube light is half dead and flickering during class hours.',
      category: 'Light / Fan', building: 'ME Block', room: 'Lecture Hall 102',
      photo: 'assets/samples/light.jpg',
      reporterId: '22ME018', reporterName: 'Riya Verma', reporterDept: 'ME',
      status: 'In Progress', facultyRemark: 'Electrician informed — will replace tube today after 4 PM.',
      createdAt: new Date(Date.now() - 9 * 36e5).toISOString(),
      voters: ['22ME018','22ECE045','23CE012','22NIST01','22NIST02','22NIST03','22NIST04','22NIST05','22NIST06','22NIST07'],
      votes: 10
    },
    {
      id: 'ISS-103',
      title: 'Drinking water cooler leaking onto corridor floor',
      note: 'Water is pooling under the cooler tray near the hostel corridor, making the floor slippery.',
      category: 'Water / Washroom', building: 'Boys Hostel', room: 'Hostel A · 1F Corridor',
      photo: 'assets/samples/cooler.jpg',
      reporterId: '23CE012', reporterName: 'Rohan Patel', reporterDept: 'CE',
      status: 'Pending', facultyRemark: '', urgent: true, afterPhoto: '',
      createdAt: new Date(Date.now() - 5 * 36e5).toISOString(),
      voters: ['23CE012','22IE031','22CHEM07','22NIST01','22NIST02','22NIST03','22NIST04','22NIST05','22NIST06','22NIST07','22NIST08','22NIST09','22NIST10','22NIST11'],
      votes: 14
    },
    {
      id: 'ISS-104',
      title: 'Broken wooden corner on front student desk',
      note: 'Desktop edge is chipped and sharp, could snag clothes or scratch hands.',
      category: 'Bench / Desk', building: 'CE Block', room: 'Room 305',
      photo: 'assets/samples/bench.jpg',
      reporterId: '22CHEM07', reporterName: 'Ananya Das', reporterDept: 'CHEM',
      status: 'Fixed', facultyRemark: 'Carpenter repaired and sanded the desk edge. Ready for use.',
      createdAt: new Date(Date.now() - 48 * 36e5).toISOString(),
      voters: ['22CHEM07','22ECE045','22NIST01','22NIST02','22NIST03','22NIST04'],
      votes: 6
    }
  ];

  const I18N = {
    en: {
      loginTagline: 'NIST College · Report & Vote',
      lblYourName: 'Name (optional)',
      lblPw: 'Password',
      loginHeadline: 'Snap the problem. Share the room. Vote to fix it first.',
      loginDesc: 'A simple campus board where students log in with their Student ID, upload a photo of broken lights, projectors, coolers, or desks, and vote so faculty can prioritize repairs.',
      step1: 'Log in using your Student ID',
      step2: 'Take / upload photo + enter Room Location',
      step3: 'Students vote ▲ Repair Karo — Sir decides & updates',
      signInTitle: 'Sign In',
      tabStudent: 'Student',
      tabFaculty: 'Faculty / Sir',
      enterBtn: 'Login →',
      demoLabel: 'Quick Demo Accounts (1-Click)',
      logout: 'Logout',
      printListBtn: 'Repair List',
      reportBtn: 'Report',
      snapBtn: 'Snap & Report',
      stAll: 'All', stPending: 'Pending', stProgress: 'Active', stFixed: 'Fixed',
      modalTitle: 'Report Campus Issue',
      modalSub: 'Take a photo and tell us the room. That\'s it!',
      lblPhoto: '1. Photo of the Problem *',
      photoHint: 'Capture live photo or upload from gallery',
      lblCategory: '2. What is broken?',
      lblTitle: 'Short Title *',
      lblUrgent: 'Urgent / Safety issue',
      lblNote: 'Short Note (optional)',
      lblLoc: '3. Location (Building & Room) *',
      postBtn: 'Post Issue →',
      voteBtn: 'Repair Karo',
      votedBtn: 'Voted'
    },
    hi: {
      loginTagline: 'NIST College · Report & Vote',
      lblYourName: 'Name (optional)',
      lblPw: 'Password',
      loginTagline: 'NIST कॉलेज · रिपोर्ट और वोट',
      lblYourName: 'नाम (वैकल्पिक)',
      lblPw: 'पासवर्ड',
      loginHeadline: 'फ़ोटो क्लिक करें। रूम बताएं। वोट करके पहले ठीक कराएं।',
      loginDesc: 'अपने Student ID से लॉगिन करें, खराब लाइट, प्रोजेक्टर, कूलर या बेंच की फ़ोटो और लोकेशन अपलोड करें। सभी छात्र वोट करेंगे ताकि सर पहले ज़रूरी काम ठीक करवाएं।',
      step1: 'अपने Student ID से लॉगिन करें',
      step2: 'फ़ोटो खींचें / अपलोड करें + रूम नंबर लिखें',
      step3: 'सभी छात्र ▲ रिपेयर करो वोट दें — सर फैसला करेंगे',
      signInTitle: 'लॉगिन करें',
      tabStudent: 'स्टूडेंट',
      tabFaculty: 'फैकल्टी / सर',
      enterBtn: 'लॉगिन →',
      demoLabel: 'तुरंत डेमो लॉगिन (1-क्लिक)',
      logout: 'लॉगआउट',
      printListBtn: 'रिपेयर लिस्ट',
      reportBtn: 'समस्या डालें',
      snapBtn: 'फ़ोटो डालें',
      stAll: 'सभी', stPending: 'पेंडिंग', stProgress: 'जारी', stFixed: 'ठीक',
      modalTitle: 'कैंपस की समस्या रिपोर्ट करें',
      modalSub: 'बस फ़ोटो और रूम नंबर डालें — बाकी सर देखेंगे!',
      lblPhoto: '1. समस्या की फ़ोटो *',
      photoHint: 'कैमरे से फ़ोटो लें या गैलरी से चुनें',
      lblCategory: '2. क्या खराब है?',
      lblTitle: 'छोटा शीर्षक *',
      lblUrgent: 'ज़्यादा ज़रूरी / सुरक्षा समस्या',
      lblNote: 'अतिरिक्त जानकारी (वैकल्पिक)',
      lblLoc: '3. लोकेशन (भवन और रूम) *',
      postBtn: 'पोस्ट करें →',
      voteBtn: 'रिपेयर करो',
      votedBtn: 'वोट किया'
    }
  };

  // State
  let apiOnline = false;
  let loginRole = 'student';
  let currentUser = loadUser();
  let issues = loadIssues();
  let lang = localStorage.getItem('nist_lang') || 'en';
  let theme = localStorage.getItem('nist_theme') || 'light';
  let filterStatus = 'All';
  let filterBldg = 'All';
  let sortBy = 'votes';
  let selectedCat = 'Projector';
  let capturedPhoto = '';
  let pendingAfterPhoto = '';
  let webcamStream = null;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  function loadUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch (e) { return null; }
  }
  function saveUser(u) {
    currentUser = u;
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_KEY);
  }
  function loadIssues() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(raw) && raw.length) return raw;
    } catch (e) {}
    return JSON.parse(JSON.stringify(SEED_ISSUES));
  }
  function saveIssues() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(issues)); } catch (e) {}
  }

  function showToast(msg, tone = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${tone}`;
    el.textContent = msg;
    $('toast-container').appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function timeAgo(iso) {
    const hrs = (Date.now() - new Date(iso).getTime()) / 36e5;
    if (hrs < 0.05) return 'Just now';
    if (hrs < 1) return `${Math.max(1, Math.round(hrs * 60))}m ago`;
    if (hrs < 24) return `${Math.round(hrs)}h ago`;
    return `${Math.round(hrs / 24)}d ago`;
  }

  // Compress uploaded or captured photo cleanly for fast SQLite / localStorage
  function compressFile(file, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 960;
        let w = img.width, h = img.height;
        if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(c.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // Backend Sync
  async function checkBackend() {
    if (location.protocol === 'file:' || location.hostname.endsWith('.github.io')) {
      apiOnline = false;
      $('sync-dot').style.background = 'var(--warning)';
      $('sync-label').textContent = 'Demo Mode';
      return;
    }
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1600);
      const res = await fetch('/api/health', { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        apiOnline = true;
        $('sync-dot').style.background = 'var(--success)';
        $('sync-label').textContent = 'SQLite Live';
        await refreshIssuesFromApi();
        return;
      }
    } catch (e) {}
    apiOnline = false;
    $('sync-dot').style.background = 'var(--warning)';
    $('sync-label').textContent = 'Offline Mode';
  }

  async function refreshIssuesFromApi() {
    if (!apiOnline) return;
    try {
      const res = await fetch('/api/issues');
      if (res.ok) {
        issues = await res.json();
        saveIssues();
        if (currentUser) renderApp();
      }
    } catch (e) {}
  }

  // Theme & Language
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    const icon = theme === 'dark' ? '☀️' : '🌙';
    $('login-theme-btn').textContent = icon;
    $('app-theme-btn').textContent = icon;
  }
  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('nist_theme', theme);
    applyTheme();
  }
  function applyLang() {
    const dict = I18N[lang] || I18N.en;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    const label = lang === 'en' ? 'हिन्दी' : 'English';
    $('login-lang-btn').textContent = label;
    $('app-lang-btn').textContent = label;
    if (currentUser) renderApp();
  }
  function toggleLang() {
    lang = lang === 'en' ? 'hi' : 'en';
    localStorage.setItem('nist_lang', lang);
    applyLang();
  }

  // ================= LOGIN =================
  function setLoginTab(role) {
    loginRole = role;
    document.querySelectorAll('.role-tab').forEach(t => t.classList.toggle('active', t.dataset.loginRole === role));
    $('student-extra').classList.toggle('hidden', role !== 'student');
    $('faculty-pw-wrap').classList.toggle('hidden', role !== 'faculty');
    $('l-id-label').textContent = role === 'student' ? 'Student ID' : 'Faculty ID';
    $('l-id').placeholder = role === 'student' ? 'e.g., 22ECE045' : 'e.g., FACULTY01';
    $('login-error').classList.add('hidden');
  }

  async function performLogin(payload) {
    const errBox = $('login-error');
    errBox.classList.add('hidden');

    if (apiOnline) {
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
          errBox.textContent = data.error || 'Login failed.';
          errBox.classList.remove('hidden');
          return;
        }
        saveUser(data);
        await refreshIssuesFromApi();
        showApp();
        return;
      } catch (e) {}
    }

    // Offline fallback login
    const id = payload.id.trim().toUpperCase();
    if (payload.role === 'faculty') {
      if (id !== 'FACULTY01' || (payload.password && payload.password !== 'nist123')) {
        errBox.textContent = 'Demo Faculty login: FACULTY01 / nist123';
        errBox.classList.remove('hidden');
        return;
      }
      saveUser({ id: 'FACULTY01', name: 'Dr. S. Mohanty (Sir)', dept: 'Admin', role: 'faculty' });
    } else {
      if (!id) { errBox.textContent = 'Please enter Student ID.'; errBox.classList.remove('hidden'); return; }
      saveUser({ id, name: payload.name || `Student ${id}`, dept: payload.dept || 'ECE', role: 'student' });
    }
    showApp();
  }

  function showApp() {
    if (!currentUser) {
      document.body.classList.remove('is-faculty');
      $('login-screen').classList.remove('hidden');
      $('app-shell').classList.add('hidden');
      return;
    }
    $('login-screen').classList.add('hidden');
    $('app-shell').classList.remove('hidden');

    const isFac = currentUser.role === 'faculty';
    document.body.classList.toggle('is-faculty', isFac);
    $('brand-sub-text').textContent = isFac ? 'Faculty Admin' : 'NIST College';

    $('user-chip').classList.toggle('faculty', isFac);
    $('user-chip-id').textContent = isFac ? '🎓 SIR' : currentUser.id;
    $('user-chip-name').textContent = isFac ? '' : `· ${currentUser.name}`;

    // Role-specific header & floating actions
    $('btn-new-issue').classList.toggle('hidden', isFac);
    $('mobile-fab').classList.toggle('hidden', isFac);
    $('btn-print-list').classList.toggle('hidden', !isFac);

    // Role-specific default tab & heading
    filterBldg = 'All';
    filterStatus = isFac ? 'Pending' : 'All';
    sortBy = 'votes';

    if (isFac) {
      $('banner-title').textContent = lang === 'hi' ? 'सर डैशबोर्ड' : 'Faculty Dashboard';
      $('banner-desc').textContent = lang === 'hi' ? 'सबसे ज़्यादा वोट वाली समस्याएँ ऊपर हैं — सीधे Approve या Fixed चुनें।' : 'Highest-voted requests first — approve, mark fixed, or add notes.';
    } else {
      $('banner-title').textContent = lang === 'hi' ? 'कैंपस समस्याएँ' : 'Campus Issues';
      $('banner-desc').textContent = lang === 'hi' ? 'फ़ोटो डालें या ▲ रिपेयर करो वोट दें।' : 'Vote ▲ Repair Karo on what should be fixed first.';
    }

    $('report-as-hint').textContent = `Posting as ${currentUser.id} (${currentUser.name})`;
    renderApp();
  }

  async function quickDecide(id, status) {
    const i = issues.find(x => x.id === id);
    if (!i) return;
    i.status = status;
    if (apiOnline) {
      await fetch(`/api/issues/${encodeURIComponent(id)}/decision`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, facultyRemark: i.facultyRemark || '' })
      }).catch(() => {});
    }
    saveIssues();
    renderApp();
    showToast(`${i.id} → ${status}`, 'success');
  }

  function openPrintRepairList() {
    const open = issues
      .filter(i => i.status === 'Pending' || i.status === 'In Progress')
      .sort((a, b) => (b.votes - a.votes));
    const dateStr = new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' });
    $('print-list-body').innerHTML = `
      <div style="margin-bottom:10px">
        <strong style="font-size:15px">NIST College — Campus Repair Queue</strong>
        <div class="muted" style="font-size:12px">Generated ${esc(dateStr)} · ${open.length} pending/active items sorted by student votes</div>
      </div>
      ${open.length ? `
        <table class="print-table">
          <thead><tr><th>ID</th><th>Location</th><th>Issue</th><th>Votes</th><th>Status</th></tr></thead>
          <tbody>
            ${open.map(i => `
              <tr>
                <td class="mono">${esc(i.id)}</td>
                <td><strong>${esc(i.building)}</strong> · ${esc(i.room)}</td>
                <td>${esc(i.title)}${i.facultyRemark ? `<div class="muted" style="font-size:11px">Note: ${esc(i.facultyRemark)}</div>` : ''}</td>
                <td class="tabular">▲ ${i.votes}</td>
                <td>${esc(i.status)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      ` : `<div class="muted">No pending or active repairs right now.</div>`}
    `;
    $('print-overlay').classList.remove('hidden');
  }

  // ================= RENDER FEED =================
  function statusMeta(st) {
    return {
      Pending:       { cls: 'status-pending',  label: lang === 'hi' ? 'पेंडिंग' : 'Pending Review' },
      'In Progress': { cls: 'status-progress', label: lang === 'hi' ? 'काम जारी' : 'In Progress' },
      Fixed:         { cls: 'status-fixed',    label: lang === 'hi' ? 'ठीक हो गया ✓' : 'Fixed ✓' },
      Rejected:      { cls: 'status-rejected', label: lang === 'hi' ? 'रद्द / डुप्लीकेट' : 'Rejected' }
    }[st] || { cls: 'status-pending', label: st };
  }

  function renderApp() {
    const isFac = currentUser && currentUser.role === 'faculty';
    const total = issues.length;
    const pending = issues.filter(i => i.status === 'Pending').length;
    const prog = issues.filter(i => i.status === 'In Progress').length;
    const fixed = issues.filter(i => i.status === 'Fixed').length;
    const totalVotes = issues.reduce((s, i) => s + (i.votes || 0), 0);
    const mine = currentUser ? issues.filter(i => i.reporterId === currentUser.id).length : 0;

    // Role-specific inline stats
    if (isFac) {
      $('stats-row').innerHTML = `
        <span class="stat-chip warn"><strong>${pending}</strong> ${lang === 'hi' ? 'रिव्यू बाकी' : 'To Review'}</span>
        <span class="stat-chip info"><strong>${prog}</strong> ${lang === 'hi' ? 'जारी' : 'In Repair'}</span>
        <span class="stat-chip ok"><strong>${fixed}</strong> ${lang === 'hi' ? 'ठीक' : 'Fixed'}</span>
        <span class="stat-chip"><strong>${totalVotes}</strong> ${lang === 'hi' ? 'वोट' : 'Votes'}</span>
      `;
    } else {
      $('stats-row').innerHTML = `
        <span class="stat-chip"><strong>${mine}</strong> ${lang === 'hi' ? 'मेरी रिपोर्ट' : 'Mine'}</span>
        <span class="stat-chip warn"><strong>${pending}</strong> ${lang === 'hi' ? 'पेंडिंग' : 'Pending'}</span>
        <span class="stat-chip ok"><strong>${fixed}</strong> ${lang === 'hi' ? 'ठीक' : 'Fixed'}</span>
      `;
    }

    // Faculty-only Block Pending Summary Strip
    const strip = $('faculty-block-strip');
    if (isFac) {
      const counts = {};
      issues.filter(i => i.status === 'Pending').forEach(i => { counts[i.building] = (counts[i.building] || 0) + 1; });
      const entries = Object.entries(counts);
      if (entries.length) {
        strip.classList.remove('hidden');
        strip.innerHTML = `<span class="block-strip-label">${lang === 'hi' ? 'पेंडिंग ब्लॉक:' : 'Pending by block:'}</span>` +
          entries.map(([b, c]) => `<button type="button" class="block-alert-chip ${filterBldg === b ? 'active' : ''}" data-blk="${esc(b)}">${esc(b)} (${c})</button>`).join('');
        strip.querySelectorAll('[data-blk]').forEach(btn => {
          btn.addEventListener('click', () => {
            filterBldg = filterBldg === btn.dataset.blk ? 'All' : btn.dataset.blk;
            filterStatus = 'Pending';
            renderApp();
          });
        });
      } else {
        strip.classList.add('hidden');
      }
    } else {
      strip.classList.add('hidden');
    }

    // Role-specific segmented tabs
    const tabs = isFac
      ? [
          { id: 'Pending', label: lang === 'hi' ? `रिव्यू (${pending})` : `Needs Review (${pending})` },
          { id: 'In Progress', label: lang === 'hi' ? 'जारी' : 'In Repair' },
          { id: 'Fixed', label: lang === 'hi' ? 'ठीक' : 'Fixed' },
          { id: 'All', label: lang === 'hi' ? 'सभी' : 'All' }
        ]
      : [
          { id: 'All', label: lang === 'hi' ? 'सभी' : 'All Issues' },
          { id: 'Mine', label: lang === 'hi' ? `मेरी (${mine})` : `My Reports (${mine})` },
          { id: 'In Progress', label: lang === 'hi' ? 'जारी' : 'Active' },
          { id: 'Fixed', label: lang === 'hi' ? 'ठीक' : 'Fixed' }
        ];
    const tabWrap = $('role-seg-tabs');
    tabWrap.innerHTML = tabs.map(t =>
      `<button type="button" class="seg-tab ${filterStatus === t.id ? 'active' : ''}" data-rtab="${t.id}">${esc(t.label)}</button>`
    ).join('');
    tabWrap.querySelectorAll('[data-rtab]').forEach(btn => {
      btn.addEventListener('click', () => { filterStatus = btn.dataset.rtab; renderApp(); });
    });

    // Building dropdown
    const bSel = $('bldg-select');
    if (bSel && bSel.options.length <= 1) {
      bSel.innerHTML = BUILDINGS.map(b => `<option value="${esc(b)}">${b === 'All' ? 'All Blocks' : esc(b)}</option>`).join('');
    }
    if (bSel) bSel.value = filterBldg;

    // Filter + sort
    const q = ($('search-input').value || '').trim().toLowerCase();
    const list = issues.filter(i => {
      if (filterStatus === 'Mine' && (!currentUser || i.reporterId !== currentUser.id)) return false;
      if (filterStatus !== 'All' && filterStatus !== 'Mine' && i.status !== filterStatus) return false;
      if (filterBldg !== 'All' && i.building !== filterBldg) return false;
      if (q) {
        const hay = `${i.title} ${i.note} ${i.building} ${i.room} ${i.category} ${i.reporterId} ${i.reporterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      const ua = (a.urgent && a.status !== 'Fixed' && a.status !== 'Rejected') ? 1 : 0;
      const ub = (b.urgent && b.status !== 'Fixed' && b.status !== 'Rejected') ? 1 : 0;
      if (ua !== ub) return ub - ua;
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      return (b.votes - a.votes) || (new Date(b.createdAt) - new Date(a.createdAt));
    });

    const dict = I18N[lang] || I18N.en;
    const topVoteId = sortBy === 'votes' && list.length && list[0].status !== 'Fixed' ? list[0].id : null;
    const grid = $('feed-grid');

    if (!list.length) {
      grid.innerHTML = `<div class="empty-state"><div style="font-size:30px;margin-bottom:8px">${isFac && filterStatus === 'Pending' ? '✅' : '📷'}</div><strong>${isFac && filterStatus === 'Pending' ? 'All caught up — no pending issues!' : filterStatus === 'Mine' ? 'You have not reported any issues yet.' : 'No issues found.'}</strong></div>`;
      return;
    }

    grid.innerHTML = list.map((i, idx) => {
      const sm = statusMeta(i.status);
      const voters = i.voters || [];
      const voted = currentUser && voters.includes(currentUser.id);
      const remarkCls = i.status === 'In Progress' ? 'progress' : i.status === 'Rejected' ? 'rejected' : '';

      const footerHtml = isFac
        ? `
          <span class="faculty-vote-badge ${i.votes >= 12 && i.status === 'Pending' ? 'urgent' : ''}">▲ ${i.votes} votes</span>
          <div class="fac-actions">
            ${i.status === 'Pending' ? `<button type="button" class="btn btn-primary btn-sm" data-quick="${esc(i.id)}" data-qstatus="In Progress">Approve</button>` : ''}
            ${(i.status === 'Pending' || i.status === 'In Progress') ? `<button type="button" class="btn btn-success btn-sm" data-quick="${esc(i.id)}" data-qstatus="Fixed">Fixed ✓</button>` : ''}
            <button type="button" class="btn btn-secondary btn-sm" data-open="${esc(i.id)}">${i.status === 'Pending' || i.status === 'In Progress' ? 'Note' : 'View'}</button>
          </div>
        `
        : `
          <button type="button" class="vote-btn ${voted ? 'voted' : ''}" data-vote="${esc(i.id)}" title="${voted ? 'Remove your vote' : 'Vote to repair this first'}">
            <span>${voted ? '✓' : '▲'}</span>
            <span>${voted ? dict.votedBtn : dict.voteBtn}</span>
            <span class="vote-count">${i.votes}</span>
          </button>
          <div class="card-right-actions"><button type="button" class="share-btn" data-share="${esc(i.id)}" title="Share" aria-label="Share issue">↗</button><button type="button" class="btn btn-secondary btn-sm" data-open="${esc(i.id)}">View</button></div>
        `;

      return `
        <article class="issue-card" style="--i:${idx}">
          <div class="card-photo-wrap" data-open="${esc(i.id)}">
            <img src="${esc(i.photo || 'assets/samples/light.jpg')}" alt="${esc(i.title)}" loading="lazy" />
            <div class="photo-overlay-top">
              <span style="display:inline-flex;gap:5px;flex-wrap:wrap"><span class="status-badge ${sm.cls}">${esc(sm.label)}</span>${i.urgent && i.status !== 'Fixed' ? `<span class="urgent-badge">⚠ Urgent</span>` : ''}</span>
              <span class="cat-badge">${esc(i.category)}</span>
            </div>
            ${i.afterPhoto ? `<span class="rank-badge" style="background:rgba(5,150,105,0.92);color:#fff">✓ Before &amp; After</span>` : (i.id === topVoteId ? `<span class="rank-badge">🔥 #1 Priority</span>` : '')}
          </div>
          <div class="card-body">
            <span class="card-loc">📍 ${esc(i.building)} · ${esc(i.room)}</span>
            <h3 class="card-title" data-open="${esc(i.id)}">${esc(i.title)}</h3>
            ${i.note ? `<p class="card-note">${esc(i.note)}</p>` : ''}
            <div class="card-meta">
              <span>👤 <strong class="mono">${esc(i.reporterId)}</strong> (${esc(i.reporterName)})</span>
              <span>·</span>
              <span>${timeAgo(i.createdAt)}</span>
            </div>
            ${i.facultyRemark ? `<div class="sir-remark ${remarkCls}"><strong>Sir's Note:</strong> ${esc(i.facultyRemark)}</div>` : ''}
          </div>
          <div class="card-foot">${footerHtml}</div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-vote]').forEach(btn => btn.addEventListener('click', () => {
      btn.classList.remove('just-voted');
      void btn.offsetWidth;
      btn.classList.add('just-voted');
      setTimeout(() => toggleVote(btn.dataset.vote), 130);
    }));
    grid.querySelectorAll('[data-quick]').forEach(btn => btn.addEventListener('click', () => quickDecide(btn.dataset.quick, btn.dataset.qstatus)));
    grid.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', () => openDetail(el.dataset.open)));
    grid.querySelectorAll('[data-share]').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      shareIssue(btn.dataset.share);
    }));
  }

  function shareIssue(id) {
    const i = issues.find(x => x.id === id);
    if (!i) return;
    const text = `FixMyCampus (${i.building} · ${i.room}): ${i.title} — Vote ▲ Repair Karo!`;
    const url = window.location.href.split('?')[0];
    if (navigator.share) {
      navigator.share({ title: 'FixMyCampus NIST', text, url }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(`${text} ${url}`);
    showToast('Issue link copied to share on WhatsApp!', 'success');
  }

  function checkDuplicateIssue() {
    const box = $('dup-box');
    if (!box) return;
    const title = ($('f-title').value || '').trim().toLowerCase();
    const bldg = $('f-building').value;
    const room = ($('f-room').value || '').trim().toLowerCase();
    if (title.length < 4 && room.length < 2) { box.classList.add('hidden'); return; }
    const words = title.split(/\s+/).filter(w => w.length >= 4);
    const match = issues.find(i =>
      (i.status === 'Pending' || i.status === 'In Progress') &&
      i.building === bldg &&
      ((room && i.room.toLowerCase().includes(room)) || words.some(w => i.title.toLowerCase().includes(w)))
    );
    if (match) {
      box.innerHTML = `<div><strong>Already reported in ${esc(match.building)}:</strong> "${esc(match.title)}" (${esc(match.room)})</div>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-vote-dup" style="width:fit-content">▲ Vote Existing Instead (${match.votes})</button>`;
      box.classList.remove('hidden');
      $('btn-vote-dup').addEventListener('click', async () => {
        if (!(match.voters || []).includes(currentUser?.id)) await toggleVote(match.id);
        closeReportModal();
      });
    } else {
      box.classList.add('hidden');
    }
  }

  // ================= VOTING (1 vote per Student ID) =================
  async function toggleVote(id) {
    if (!currentUser) return;
    const item = issues.find(x => x.id === id);
    if (!item) return;

    if (apiOnline) {
      try {
        const res = await fetch(`/api/issues/${encodeURIComponent(id)}/vote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId: currentUser.id, name: currentUser.name })
        });
        if (res.ok) {
          const data = await res.json();
          item.votes = data.votes;
          item.voters = item.voters || [];
          if (data.voted && !item.voters.includes(currentUser.id)) item.voters.push(currentUser.id);
          if (!data.voted) item.voters = item.voters.filter(v => v !== currentUser.id);
          saveIssues();
          renderApp();
          showToast(data.voted ? `Voted to repair ${item.id}!` : 'Vote removed.', data.voted ? 'success' : 'info');
          return;
        }
      } catch (e) {}
    }

    // Offline toggle
    item.voters = item.voters || [];
    const idx = item.voters.indexOf(currentUser.id);
    if (idx >= 0) {
      item.voters.splice(idx, 1);
      item.votes = Math.max(0, item.voters.length);
      showToast('Vote removed.');
    } else {
      item.voters.push(currentUser.id);
      item.votes = item.voters.length;
      showToast(`Voted to repair ${item.id}!`, 'success');
    }
    saveIssues();
    renderApp();
  }

  // ================= DETAIL & SIR DECISION MODAL =================
  function openDetail(id) {
    const i = issues.find(x => x.id === id);
    if (!i) return;
    const sm = statusMeta(i.status);
    const isFac = currentUser && currentUser.role === 'faculty';
    const canDelete = isFac || (currentUser && currentUser.id === i.reporterId);
    const voted = currentUser && (i.voters || []).includes(currentUser.id);
    pendingAfterPhoto = i.afterPhoto || '';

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
        ${i.afterPhoto
          ? `<div class="ba-grid">
               <div class="ba-card"><span class="ba-tag">Before</span><img src="${esc(i.photo || 'assets/samples/light.jpg')}" alt="Before repair"/></div>
               <div class="ba-card"><span class="ba-tag after">After ✓</span><img src="${esc(i.afterPhoto)}" alt="After repair proof"/></div>
             </div>`
          : `<div style="border-radius:12px;overflow:hidden;border:1px solid var(--border)">
               <img src="${esc(i.photo || 'assets/samples/light.jpg')}" alt="${esc(i.title)}" style="width:100%;max-height:340px;object-fit:cover" />
             </div>`}

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between">
          <span class="card-loc">📍 ${esc(i.building)} · ${esc(i.room)}</span>
          ${isFac
            ? `<span class="faculty-vote-badge ${i.votes >= 12 ? 'urgent' : ''}">▲ ${i.votes} student votes</span>`
            : `<button type="button" class="vote-btn ${voted ? 'voted' : ''}" id="detail-vote-btn"><span>${voted ? '✓' : '▲'}</span><span>${voted ? 'Voted' : 'Repair Karo'}</span><span class="vote-count">${i.votes}</span></button>`}
        </div>

        ${i.note ? `<p style="font-size:13.5px;color:var(--text-sec);line-height:1.55">${esc(i.note)}</p>` : ''}

        <div class="card-meta" style="padding:10px 12px;background:var(--surface-soft);border-radius:10px;border:1px solid var(--border)">
          <span>Reported by <strong class="mono">${esc(i.reporterId)}</strong> · ${esc(i.reporterName)} (${esc(i.reporterDept)})</span>
          <span>·</span>
          <span>${timeAgo(i.createdAt)}</span>
        </div>

        ${i.facultyRemark ? `<div class="sir-remark ${i.status === 'In Progress' ? 'progress' : i.status === 'Rejected' ? 'rejected' : ''}"><strong>Sir's Official Note:</strong> ${esc(i.facultyRemark)}</div>` : ''}

        ${isFac ? `
          <div style="padding:14px;border-radius:12px;background:var(--surface-soft);border:1px solid var(--border-strong);display:flex;flex-direction:column;gap:10px">
            <strong style="font-size:13px">🎓 Sir's Decision</strong>
            <div class="field">
              <label for="d-remark">Note for Students (optional)</label>
              <input id="d-remark" type="text" value="${esc(i.facultyRemark || '')}" placeholder="e.g., Electrician coming tomorrow at 10 AM" />
            </div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer">
                📷 After Photo (Fixed Proof)
                <input id="d-after-photo" type="file" accept="image/*" capture="environment" class="hidden" />
              </label>
              <span id="d-after-status" class="muted">${i.afterPhoto ? '✓ After photo attached' : 'Optional'}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="btn btn-primary btn-sm" data-decide="In Progress">🔧 Approve &amp; Repair</button>
              <button type="button" class="btn btn-success btn-sm" data-decide="Fixed">✓ Mark Fixed</button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-decide="Rejected">✕ Reject</button>
              ${i.status !== 'Pending' ? `<button type="button" class="btn btn-secondary btn-sm" data-decide="Pending">↺ Reopen</button>` : ''}
            </div>
          </div>
        ` : `<div class="muted" style="font-size:12px;text-align:center">Sir reviews student-voted issues from the <strong>Faculty / Sir Login</strong> tab.</div>`}
      </div>
      <div class="modal-foot">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${canDelete ? `<button type="button" class="btn btn-danger-outline btn-sm" id="detail-delete">Delete</button>` : ''}
          ${!isFac && i.status === 'Fixed' ? `<button type="button" class="btn btn-secondary btn-sm" id="detail-reopen">Still Broken?</button>` : ''}
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="detail-done">Close</button>
      </div>
    `;

    $('detail-overlay').classList.remove('hidden');
    $('detail-close').addEventListener('click', closeDetail);
    $('detail-done').addEventListener('click', closeDetail);
    const apInput = $('d-after-photo');
    if (apInput) {
      apInput.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (f) compressFile(f, (url) => {
          pendingAfterPhoto = url;
          const st = $('d-after-status');
          if (st) st.textContent = '✓ Ready — click Fixed ✓';
        });
      });
    }
    const reopenBtn = $('detail-reopen');
    if (reopenBtn) {
      reopenBtn.addEventListener('click', async () => {
        i.status = 'Pending';
        i.facultyRemark = `Flagged "Still Broken" by ${currentUser.id}.`;
        if (apiOnline) {
          await fetch(`/api/issues/${encodeURIComponent(i.id)}/decision`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Pending', facultyRemark: i.facultyRemark })
          }).catch(() => {});
        }
        saveIssues();
        renderApp();
        closeDetail();
        showToast('Reopened for Sir to re-check!', 'success');
      });
    }
    if ($('detail-vote-btn')) $('detail-vote-btn').addEventListener('click', async () => { await toggleVote(i.id); openDetail(i.id); });

    $('detail-modal').querySelectorAll('[data-decide]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const status = btn.dataset.decide;
        const remark = ($('d-remark')?.value || '').trim();
        i.status = status;
        i.facultyRemark = remark;
        if (pendingAfterPhoto) i.afterPhoto = pendingAfterPhoto;
        if (apiOnline) {
          await fetch(`/api/issues/${encodeURIComponent(i.id)}/decision`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, facultyRemark: remark, afterPhoto: i.afterPhoto || '' })
          }).catch(() => {});
        }
        saveIssues();
        renderApp();
        closeDetail();
        showToast(`${i.id} updated to "${status}".`, 'success');
      });
    });

    const delBtn = $('detail-delete');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        issues = issues.filter(x => x.id !== i.id);
        if (apiOnline) {
          await fetch(`/api/issues/${encodeURIComponent(i.id)}`, { method: 'DELETE' }).catch(() => {});
        }
        saveIssues();
        renderApp();
        closeDetail();
        showToast(`Deleted ${i.id}.`);
      });
    }
  }
  function closeDetail() { $('detail-overlay').classList.add('hidden'); }

  // ================= REPORT MODAL + CAMERA =================
  function renderCategoryChips() {
    $('cat-chips').innerHTML = CATEGORIES.map(c =>
      `<button type="button" class="cat-chip ${selectedCat === c.id ? 'active' : ''}" data-cat="${esc(c.id)}">${c.icon} ${esc(c.id)}</button>`
    ).join('');
    $('cat-chips').querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => { selectedCat = btn.dataset.cat; renderCategoryChips(); });
    });
  }

  function stopWebcam() {
    if (webcamStream) {
      webcamStream.getTracks().forEach(t => t.stop());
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
      $('photo-err')?.classList.add('hidden');
    } else {
      $('preview-wrap').classList.add('hidden');
      $('photo-empty').classList.remove('hidden');
      $('f-camera').value = '';
      $('f-gallery').value = '';
    }
  }

  function openReportModal() {
    $('report-form').reset();
    selectedCat = 'Projector';
    renderCategoryChips();
    setPhoto('');
    $('photo-err')?.classList.add('hidden');
    $('dup-box')?.classList.add('hidden');
    $('report-overlay').classList.remove('hidden');
  }
  function closeReportModal() {
    stopWebcam();
    $('report-overlay').classList.add('hidden');
  }

  // ================= INIT =================
  function initSplash() {
    const el = $('splash-screen');
    if (!el) return;
    const force = new URLSearchParams(window.location.search).has('splash');
    const seen = sessionStorage.getItem('nist_splash_seen');
    if (seen && !force) {
      el.remove();
      return;
    }
    sessionStorage.setItem('nist_splash_seen', '1');
    let done = false;
    const hide = () => {
      if (done) return;
      done = true;
      el.classList.add('splash-hide');
      setTimeout(() => el.remove(), 460);
    };
    el.addEventListener('click', hide);
    setTimeout(hide, 1180);
  }

  function init() {
    initSplash();
    applyTheme();
    applyLang();
    renderCategoryChips();

    // Login wiring
    document.querySelectorAll('.role-tab').forEach(t => t.addEventListener('click', () => setLoginTab(t.dataset.loginRole)));
    $('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      performLogin({
        id: $('l-id').value,
        name: $('l-name').value.trim(),
        dept: $('l-dept').value,
        role: loginRole,
        password: $('l-pw').value
      });
    });
    $('demo-student').addEventListener('click', () => performLogin({ id: '22ECE045', name: 'Aarav Sharma', dept: 'ECE', role: 'student' }));
    $('demo-faculty').addEventListener('click', () => performLogin({ id: 'FACULTY01', password: 'nist123', role: 'faculty' }));

    $('login-theme-btn').addEventListener('click', toggleTheme);
    $('app-theme-btn').addEventListener('click', toggleTheme);
    $('login-lang-btn').addEventListener('click', toggleLang);
    $('app-lang-btn').addEventListener('click', toggleLang);

    $('btn-logout').addEventListener('click', () => { saveUser(null); showApp(); });
    $('btn-new-issue').addEventListener('click', openReportModal);
    if ($('btn-print-list')) $('btn-print-list').addEventListener('click', openPrintRepairList);
    if ($('btn-do-print')) $('btn-do-print').addEventListener('click', () => window.print());
    if ($('print-close')) $('print-close').addEventListener('click', () => $('print-overlay').classList.add('hidden'));
    if ($('print-overlay')) $('print-overlay').addEventListener('click', (e) => { if (e.target.id === 'print-overlay') $('print-overlay').classList.add('hidden'); });
    $('mobile-fab').addEventListener('click', openReportModal);
    $('report-close').addEventListener('click', closeReportModal);
    $('report-cancel').addEventListener('click', closeReportModal);

    // Filter controls
    $('search-input').addEventListener('input', renderApp);
    $('sort-select').addEventListener('change', (e) => { sortBy = e.target.value; renderApp(); });
    if ($('bldg-select')) $('bldg-select').addEventListener('change', (e) => { filterBldg = e.target.value; renderApp(); });
    document.querySelectorAll('.seg-tab').forEach(t => t.addEventListener('click', () => {
      filterStatus = t.dataset.status;
      document.querySelectorAll('.seg-tab').forEach(x => x.classList.toggle('active', x === t));
      renderApp();
    }));

    // Photo capture & upload
    $('f-camera').addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) compressFile(f, setPhoto); });
    $('f-gallery').addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) compressFile(f, setPhoto); });
    $('btn-remove-photo').addEventListener('click', () => setPhoto(''));

    // Live Webcam capture
    $('btn-webcam').addEventListener('click', async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        showToast('Webcam unavailable here — use Take Photo or Upload Photo.', 'error');
        return;
      }
      try {
        webcamStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        $('webcam-video').srcObject = webcamStream;
        $('photo-empty').classList.add('hidden');
        $('webcam-box').classList.remove('hidden');
      } catch (e) {
        showToast('Camera permission denied — please use Upload Photo.', 'error');
      }
    });
    $('btn-stop-cam').addEventListener('click', () => { stopWebcam(); $('photo-empty').classList.remove('hidden'); });
    $('btn-snap').addEventListener('click', () => {
      const v = $('webcam-video');
      const c = document.createElement('canvas');
      c.width = v.videoWidth || 640;
      c.height = v.videoHeight || 360;
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      setPhoto(c.toDataURL('image/jpeg', 0.8));
    });

    ['f-title', 'f-room'].forEach(id => $(id)?.addEventListener('input', checkDuplicateIssue));
    $('f-building')?.addEventListener('change', checkDuplicateIssue);

    // GPS Auto-detect simulation
    $('btn-gps').addEventListener('click', () => {
      const sample = BUILDINGS.filter(b => b !== 'All')[Math.floor(Math.random() * 5)];
      $('f-building').value = sample;
      if (!$('f-room').value) $('f-room').value = 'Room 204';
      showToast(`Location detected: ${sample}`, 'success');
    });

    // Submit Issue
    $('report-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser) return;
      if (!capturedPhoto) {
        const pe = $('photo-err');
        if (pe) { pe.textContent = 'Please take or upload a photo first.'; pe.classList.remove('hidden'); }
        return;
      }
      const payload = {
        title: $('f-title').value.trim(),
        note: $('f-note').value.trim(),
        category: selectedCat,
        building: $('f-building').value,
        room: $('f-room').value.trim(),
        photo: capturedPhoto,
        urgent: Boolean($('f-urgent')?.checked),
        afterPhoto: '',
        reporterId: currentUser.id,
        reporterName: currentUser.name,
        reporterDept: currentUser.dept || 'ECE'
      };

      if (apiOnline) {
        try {
          const res = await fetch('/api/issues', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            await refreshIssuesFromApi();
            closeReportModal();
            showToast('Issue posted! Students can now vote ▲ Repair Karo.', 'success');
            return;
          }
        } catch (e) {}
      }

      const newIssue = {
        ...payload,
        id: `ISS-${101 + issues.length + 1}`,
        status: 'Pending',
        facultyRemark: '',
        createdAt: new Date().toISOString(),
        voters: [currentUser.id],
        votes: 1
      };
      issues.unshift(newIssue);
      saveIssues();
      closeReportModal();
      renderApp();
      showToast(`Posted ${newIssue.id}! Students can now vote.`, 'success');
    });

    // Backdrop & Esc
    $('report-overlay').addEventListener('click', (e) => { if (e.target.id === 'report-overlay') closeReportModal(); });
    $('detail-overlay').addEventListener('click', (e) => { if (e.target.id === 'detail-overlay') closeDetail(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeReportModal(); closeDetail(); if ($('print-overlay')) $('print-overlay').classList.add('hidden'); }
    });

    showApp();
    checkBackend();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
