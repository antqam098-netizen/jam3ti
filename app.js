const LECTURES_KEY = 'jam3ti.lectures';

const el = id => document.getElementById(id);

let lectures = [];
let currentFilter = 'today'; // 'today' | 'all' | 0..6
let editIndex = -1; // when editing a lecture, store its index
function genId(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }

// i18n
const TRANSLATIONS = {
  ar: {
    appName: 'جامعتي', install: 'تثبيت', menuHome: 'العودة إلى القائمة الرئيسية', menuShowTimetable: 'عرض الجدول الأسبوعي',
    menuAddLecture: 'إضافة محاضرة', menuShowDays: 'عرض الأيام', menuInfo: 'معلومات', chooseDay: 'اختر اليوم', today: 'اليوم',
    day0:'الأحد',day1:'الأثنين',day2:'الثلاثاء',day3:'الأربعاء',day4:'الخميس',day5:'الجمعة',day6:'السبت',allWeek:'كل الأسبوع',
    nextLecture:'المحاضرة القادمة', noLectures:'لا يوجد محاضرات مجدولة', addLecture:'إضافة محاضرة', fieldTitle:'اسم المحاضرة',
    fieldType:'النوع', typeTheory:'نظري', typePractical:'عملي', typeLab:'مخبر', typeTraining:'تدريب', fieldTeacher:'اسم الدكتور', fieldRoom:'القاعة', fieldDay:'اليوم',
  fieldTime:'الوقت', fieldGroup:'الفئة/المجموعة', saveLecture:'حفظ المحاضرة', saveEdit:'حفظ التعديل', in:'بعد', hours:'ساعة', minutes:'دقيقة', clearAll:'مسح الكل', timetableTitle:'الجدول الأسبوعي', exportPdf:'حفظ/طباعة PDF',
    infoTitle:'معلومات عن التطبيق', aboutUs:'من نحن', contactDev:'تواصل مع المطور', followFB:'تابعنا على الفيسبوك', close:'إغلاق',
    confirmClear:'مسح كل المحاضرات؟', confirmDelete:'هل تريد حذف هذه المحاضرة؟', saveError:'يرجى تعبئة الحقول الأساسية', endedNow:'انتهت أو بدأت الآن'
  },
  en: {
    appName: 'Jam3ti', install: 'Install', menuHome: 'Back to Home', menuShowTimetable: 'Show Timetable',
    menuAddLecture: 'Add Lecture', menuShowDays: 'Show Days', menuInfo: 'Info', chooseDay: 'Choose a day', today: 'Today',
    day0:'Sunday',day1:'Monday',day2:'Tuesday',day3:'Wednesday',day4:'Thursday',day5:'Friday',day6:'Saturday',allWeek:'All week',
    nextLecture:'Next Lecture', noLectures:'No lectures scheduled', addLecture:'Add Lecture', fieldTitle:'Lecture title',
    fieldType:'Type', typeTheory:'Theory', typePractical:'Practical', typeLab:'Lab', typeTraining:'Training', fieldTeacher:'Teacher', fieldRoom:'Room', fieldDay:'Day',
  fieldTime:'Time', fieldGroup:'Group', saveLecture:'Save Lecture', saveEdit:'Save changes', in:'in', hours:'h', minutes:'m', clearAll:'Clear All', timetableTitle:'Weekly Timetable', exportPdf:'Save/Print PDF',
    infoTitle:'About', aboutUs:'About us', contactDev:'Contact developer', followFB:'Follow on Facebook', close:'Close',
    confirmClear:'Clear all lectures?', confirmDelete:'Delete this lecture?', saveError:'Please fill required fields', endedNow:'Ended or started now'
  }
};

let LANG = localStorage.getItem('jam3ti.lang') || 'ar';
function t(key){ return (TRANSLATIONS[LANG] && TRANSLATIONS[LANG][key]) || key; }
function translateAll(){
  // translate data-i18n elements
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    const k = el.getAttribute('data-i18n');
    el.textContent = t(k);
  });
  // translate options with data-i18n-option
  document.querySelectorAll('[data-i18n-option]').forEach(opt=>{
    const k = opt.getAttribute('data-i18n-option');
    opt.textContent = t(k) || opt.textContent;
  });
  // adjust direction and html lang
  if(LANG === 'ar'){
    document.documentElement.setAttribute('dir','rtl');
    document.documentElement.setAttribute('lang','ar');
    // set toggle label
    const lbtn = document.getElementById('toggle-lang'); if(lbtn) lbtn.textContent = 'EN';
  } else {
    document.documentElement.setAttribute('dir','ltr');
    document.documentElement.setAttribute('lang','en');
    const lbtn = document.getElementById('toggle-lang'); if(lbtn) lbtn.textContent = 'AR';
  }
}

function setLanguage(lang){ LANG = lang; localStorage.setItem('jam3ti.lang', lang); translateAll(); }


function loadLectures(){
  try{
    const raw = localStorage.getItem(LECTURES_KEY);
    lectures = raw ? JSON.parse(raw) : [];
    // migrate: ensure every lecture has an id
    let changed = false;
    lectures = lectures.map(l=>{
      if(!l.id){ l.id = genId(); changed = true; }
      return l;
    });
    if(changed) saveLectures();
  }catch(e){console.error(e); lectures = []}
}

function saveLectures(){
  localStorage.setItem(LECTURES_KEY, JSON.stringify(lectures));
}

function addLecture(l){
  l.id = l.id || genId();
  lectures.push(l);
  // sort by day then time
  lectures.sort((a,b)=> (a.day-b.day) || a.time.localeCompare(b.time));
  saveLectures();
  renderTimetable();
  updateNext();
}

function clearAll(){
  showConfirm(t('confirmClear')).then(ok=>{
    if(!ok) return;
    lectures = [];
    saveLectures();
    renderTimetable();
    updateNext();
    showToast(t('clearAll') + ' ✓','success');
  });
}

function renderTimetable(){
  const container = el('timetable');
  container.innerHTML = '';
  // determine which days to show based on currentFilter
  const daysToShow = [];
  if(currentFilter === 'all'){
    for(let d=0; d<7; d++) daysToShow.push(d);
  } else if(currentFilter === 'today'){
    daysToShow.push(new Date().getDay());
  } else {
    daysToShow.push(Number(currentFilter));
  }

  daysToShow.forEach(d=>{
    const col = document.createElement('div');
    col.className = 'day-column';
    const title = document.createElement('div');
    title.className = 'day-title';
  title.textContent = t('day' + d);
    col.appendChild(title);

    const dayLectures = lectures.filter(l=>l.day===d);
    dayLectures.forEach((l,idx)=>{
      const tpl = document.getElementById('lecture-template');
      const node = tpl.content.cloneNode(true).querySelector('.lecture');
      // attach data-id for stable lookup
      if(l.id) node.dataset.id = l.id;
      const icon = {
        theory: '📘', practical: '🔬', lab: '🧪', training: '🏫'
      }[l.type] || '';
      node.querySelector('.lecture-title').textContent = `${icon} ${l.title}`;
      node.querySelector('.lecture-meta').textContent = `${l.teacher || ''} · ${l.room || ''} · ${l.group || ''}`;
      node.querySelector('.lecture-time').textContent = l.time;
      node.classList.add(`type-${l.type}`);
  // highlight if within next hour (initial render)
  const nextStart = nextOccurrence(d, l.time);
  const diff = nextStart - new Date();
  if(diff>0 && diff <= 60*60*1000){ node.classList.add('highlight'); }
      node.setAttribute('role','article');
      node.setAttribute('aria-label', `${l.title} ${l.time} ${l.teacher || ''}`);

  // attach actions (edit/delete) using id
  const editBtn = node.querySelector('.edit-lecture');
  const delBtn = node.querySelector('.delete-lecture');
  editBtn.addEventListener('click', ()=> startEditById(l.id));
  delBtn.addEventListener('click', ()=> deleteLectureById(l.id));

      col.appendChild(node);
    });

    container.appendChild(col);
  });
}

function nextOccurrence(day, timeStr){
  // returns Date of next occurrence of given weekday (0=Sun) at timeStr HH:MM
  const [hh,mm] = timeStr.split(':').map(Number);
  const now = new Date();
  const today = now.getDay();
  // convert Sunday-based index: JS getDay 0=Sun matches our mapping
  let delta = day - today;
  if(delta<0) delta += 7;
  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate()+delta, hh, mm,0,0);
  if(candidate < now) {
    // already passed today -> next week
    candidate.setDate(candidate.getDate()+7);
  }
  return candidate;
}

function findNextLecture(){
  const now = new Date();
  let best = null;
  for(const l of lectures){
    const start = nextOccurrence(l.day, l.time);
    if(start > now){
      if(!best || start < best.start) best = { lecture: l, start };
    }
  }
  return best;
}

let countdownTimer = null;

function updateNext(){
  const next = findNextLecture();
  const info = el('next-info');
  const cd = el('countdown');
  if(!next){ info.textContent = t('noLectures'); cd.textContent = '--:--:--'; return; }
  const l = next.lecture;
  info.textContent = `${l.title} · ${l.teacher || ''} · ${l.room || ''} · ${l.group || ''}`;

  if(countdownTimer) clearInterval(countdownTimer);
  function tick(){
    const now = new Date();
    let diff = next.start - now;
    if(diff<=0){
      cd.textContent = t('endedNow');
      renderTimetable();
      updateNext();
      return;
    }
    const h = Math.floor(diff/3600000); diff%=3600000;
    const m = Math.floor(diff/60000); diff%=60000;
    const s = Math.floor(diff/1000);
    cd.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    // highlight UI if within hour
    const lectureElements = document.querySelectorAll('.lecture');
    lectureElements.forEach(elm=>elm.classList.remove('highlight'));
    // re-render highlights quickly
    const start = next.start;
    if((start - now) <= 60*60*1000){
      // find matching element by data-id (more robust)
      const id = l.id;
      if(id){
        const node = document.querySelector(`.lecture[data-id="${id}"]`);
        if(node) node.classList.add('highlight');
      }
    }
  }
  tick();
  countdownTimer = setInterval(tick,1000);
}

function setupForm(){
  const form = el('lecture-form');
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const l = {
      title: el('title').value.trim(),
      type: el('type').value,
      teacher: el('teacher').value.trim(),
      room: el('room').value.trim(),
      day: Number(el('day').value),
      time: el('time').value,
      group: el('group').value.trim()
    };
  if(!l.title || !l.time) { showToast(t('saveError'),'error'); return; }
    if(editIndex >= 0){
      // save edited (preserve id)
      l.id = lectures[editIndex].id || l.id || genId();
      lectures[editIndex] = l;
      // re-sort after edit
      lectures.sort((a,b)=> (a.day-b.day) || a.time.localeCompare(b.time));
      editIndex = -1;
  el('lecture-form').querySelector('button[type=submit]').textContent = t('saveLecture');
    } else {
      addLecture(l);
    }
    saveLectures();
    renderTimetable();
    updateNext();
    form.reset();
  });
  el('clear-btn').addEventListener('click', clearAll);
  // export/print button (may be hidden depending on view)
  const exportBtn = el('export-pdf');
  if(exportBtn) exportBtn.addEventListener('click', ()=>window.print());
}

function startEdit(index){
  if(index<0 || index>=lectures.length) return;
  const l = lectures[index];
  // switch to the add/edit view so the form is visible
  setView('add');
  el('title').value = l.title;
  el('type').value = l.type;
  el('teacher').value = l.teacher;
  el('room').value = l.room;
  el('day').value = l.day;
  el('time').value = l.time;
  el('group').value = l.group;
  editIndex = index;
  el('lecture-form').querySelector('button[type=submit]').textContent = t('saveEdit');
  // scroll to form
  window.scrollTo({top:0,behavior:'smooth'});
}

function startEditById(id){
  const idx = lectures.findIndex(x=> x.id === id);
  if(idx === -1) return;
  startEdit(idx);
}

function deleteLectureById(id){
  const idx = lectures.findIndex(x=> x.id === id);
  if(idx === -1) return;
  deleteLecture(idx);
}

function deleteLecture(index){
  if(index<0 || index>=lectures.length) return;
  showConfirm(t('confirmDelete')).then(ok=>{
    if(!ok) return;
    lectures.splice(index,1);
    saveLectures();
    renderTimetable();
    updateNext();
    showToast(t('confirmDelete'),'info');
  });
}

// Toast helper
function showToast(message, type='info', timeout=3500){
  const container = document.getElementById('toast-container');
  if(!container) return;
  const node = document.createElement('div');
  node.className = 'toast ' + type;
  node.textContent = message;
  container.appendChild(node);
  setTimeout(()=>{ node.style.opacity = '0'; setTimeout(()=>node.remove(),400); }, timeout);
}

// Confirm modal helper returning Promise<boolean>
function showConfirm(message){
  return new Promise(resolve=>{
    const modal = document.getElementById('confirm-modal');
    const msg = document.getElementById('confirm-message');
    const ok = document.getElementById('confirm-ok');
    const cancel = document.getElementById('confirm-cancel');
    if(!modal || !msg || !ok || !cancel){ resolve(window.confirm(message)); return; }
    msg.textContent = message;
    modal.classList.remove('hidden');
    ok.focus();
    function cleanup(val){ modal.classList.add('hidden'); ok.removeEventListener('click',onOk); cancel.removeEventListener('click',onCancel); document.removeEventListener('keydown',onKey); resolve(val); }
    function onOk(){ cleanup(true); }
    function onCancel(){ cleanup(false); }
    function onKey(e){ if(e.key === 'Escape'){ cleanup(false); } }
    ok.addEventListener('click', onOk);
    cancel.addEventListener('click', onCancel);
    document.addEventListener('keydown', onKey);
  });
}

function setupTheme(){
  const btn = el('toggle-theme');
  const saved = localStorage.getItem('jam3ti.theme');
  // our CSS uses default (dark) and data-theme="light" for light mode
  if(saved === 'light'){
    document.documentElement.setAttribute('data-theme','light');
    if(btn) btn.textContent = '☀️';
  } else {
    document.documentElement.removeAttribute('data-theme');
    if(btn) btn.textContent = '🌙';
  }
  if(!btn) return;
  btn.addEventListener('click', ()=>{
    const cur = document.documentElement.getAttribute('data-theme');
    if(cur === 'light'){
      // switch to dark (remove attribute)
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('jam3ti.theme','');
      btn.textContent = '🌙';
    } else {
      // switch to light
      document.documentElement.setAttribute('data-theme','light');
      localStorage.setItem('jam3ti.theme','light');
      btn.textContent = '☀️';
    }
  });
}

// Sidebar behavior and day filtering
function setupSidebar(){
  const dayList = document.getElementById('day-list');
  dayList.addEventListener('click', (ev)=>{
    const li = ev.target.closest('li');
    if(!li) return;
    dayList.querySelectorAll('li').forEach(x=>x.classList.remove('active'));
    li.classList.add('active');
    const day = li.dataset.day;
    currentFilter = day;
    renderTimetable();
    // on small screens close sidebar after selection
    const sidebar = document.getElementById('sidebar');
    if(window.innerWidth < 900) sidebar.classList.remove('open');
  });
  const sidebar = document.getElementById('sidebar');
  const openBtn = document.getElementById('open-sidebar');
  const closeBtn = document.getElementById('close-sidebar');
  openBtn.addEventListener('click', ()=> sidebar.classList.add('open'));
  openBtn.addEventListener('click', ()=>{ sidebar.classList.add('open'); openBtn.setAttribute('aria-expanded','true'); });
  closeBtn.addEventListener('click', ()=>{ sidebar.classList.remove('open'); openBtn.setAttribute('aria-expanded','false'); });
}

function showOnlyMain(){
  // main page: show next-lecture and today's lectures
  document.getElementById('add-lecture-section').classList.add('hidden');
  document.getElementById('timetable-section').classList.remove('hidden');
  // ensure filter is 'today'
  currentFilter = 'today';
  // mark day-list active if exists
  const dayList = document.getElementById('day-list');
  if(dayList){ dayList.querySelectorAll('li').forEach(x=>x.classList.remove('active')); const todayLi = dayList.querySelector('li[data-day="today"]'); if(todayLi) todayLi.classList.add('active'); }
  renderTimetable();
}

function setupMenuButtons(){
  const showTimetableBtn = document.getElementById('menu-show-timetable');
  const addLectureBtn = document.getElementById('menu-add-lecture');
  const homeBtn = document.getElementById('menu-home');
  const showDaysBtn = document.getElementById('menu-show-days');
  const sidebar = document.getElementById('sidebar');
  homeBtn.addEventListener('click', ()=>{ setView('home'); if(window.innerWidth < 900) sidebar.classList.remove('open'); });
  showTimetableBtn.addEventListener('click', ()=>{
    // show full weekly timetable view
    setView('full');
    if(window.innerWidth < 900) sidebar.classList.remove('open');
  });
  addLectureBtn.addEventListener('click', ()=>{
    setView('add');
    if(window.innerWidth < 900) sidebar.classList.remove('open');
  });
  showDaysBtn.addEventListener('click', ()=>{
    // reveal the day list inside sidebar
    const sideDay = document.getElementById('side-day-list');
    sideDay.classList.toggle('hidden');
  });
  const infoBtn = document.getElementById('menu-info');
  infoBtn.addEventListener('click', ()=>{
    const modal = document.getElementById('info-modal');
    modal.classList.remove('hidden');
    if(window.innerWidth < 900) sidebar.classList.remove('open');
  });
}

function setView(view){
  // views: 'home' | 'add' | 'full'
  const header = document.querySelector('.app-header h1');
  const nextCard = document.getElementById('next-lecture');
  const addSection = document.getElementById('add-lecture-section');
  const tableSection = document.getElementById('timetable-section');
  if(view === 'home'){
    header.textContent = t('appName');
    nextCard.classList.remove('hidden');
    addSection.classList.add('hidden');
    tableSection.classList.remove('hidden');
    currentFilter = 'today';
    renderTimetable();
    // hide export when not in full view
    const exportBtn = el('export-pdf'); if(exportBtn) exportBtn.classList.add('hidden');
  } else if(view === 'add'){
    header.textContent = t('addLecture');
    nextCard.classList.add('hidden');
    addSection.classList.remove('hidden');
    tableSection.classList.add('hidden');
  } else if(view === 'full'){
    header.textContent = t('timetableTitle');
    nextCard.classList.add('hidden');
    addSection.classList.add('hidden');
    tableSection.classList.remove('hidden');
    currentFilter = 'all';
    renderTimetable();
    // show export when viewing full timetable
    const exportBtn = el('export-pdf'); if(exportBtn) exportBtn.classList.remove('hidden');
  }
}

// PWA install prompt
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault();
  deferredPrompt = e;
  el('install-btn').classList.remove('hidden');
});
el('install-btn').addEventListener('click', async ()=>{
  if(!deferredPrompt) return;
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  if(choice.outcome==='accepted'){
    console.log('installed');
  }
  deferredPrompt = null;
  el('install-btn').classList.add('hidden');
});

// register service worker
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js').then(()=>console.log('sw registered')).catch(e=>console.warn(e));
}

// init
loadLectures();
setupForm();
setupTheme();
setupSidebar();
setupMenuButtons();
// ensure UI uses saved language and translations apply before rendering
translateAll();
// wire language toggle button
const langBtn = document.getElementById('toggle-lang');
if(langBtn){
  langBtn.addEventListener('click', ()=>{
    const nextLang = LANG === 'ar' ? 'en' : 'ar';
    setLanguage(nextLang);
  });
}
setView('home');
updateNext();

// modal close handlers
const modal = document.getElementById('info-modal');
if(modal){
  const closeInfoBtn = document.getElementById('close-info');
  closeInfoBtn.addEventListener('click', ()=> modal.classList.add('hidden'));
  modal.addEventListener('click', (ev)=>{ if(ev.target.classList.contains('modal-backdrop')) modal.classList.add('hidden'); });
  // keyboard: Escape closes info modal
  document.addEventListener('keydown', (e)=>{ if(e.key === 'Escape' && !modal.classList.contains('hidden')) modal.classList.add('hidden'); });
}

// auto-refresh next every minute in case of long waits
setInterval(()=>{ renderTimetable(); updateNext(); }, 60*1000);
