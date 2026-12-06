
(() => {
 const db = supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_PUBLISHABLE_KEY
 );

 const $ = id => document.getElementById(id);
 const loginPanel = $('loginPanel');
 const registerPanel = $('registerPanel');
 const portalPanel = $('portalPanel');

 let currentTab = 'announcements';

 const status = (msg, type = '') => {
  $('loginStatus').textContent = msg;
  $('loginStatus').className = 'status ' + type;
 };

 $('showRegister').addEventListener('click', () => {
  loginPanel.classList.add('hidden');
  registerPanel.classList.remove('hidden');
 });

 $('showLogin').addEventListener('click', () => {
  registerPanel.classList.add('hidden');
  loginPanel.classList.remove('hidden');
 });

 const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
 }[c]));

 // LOGIN
 $('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  status('Sedang masuk…');

  const { error } = await db.auth.signInWithPassword({
   email: $('email').value.trim(),
   password: $('password').value
  });

  if (error) {
   status('Login gagal: ' + error.message, 'error');
   return;
  }

  await boot();
 });

 // REGISTER
 $('registerForm').addEventListener('submit', async e => {
  e.preventDefault();

  const email = $('registerEmail').value.trim();
  const password = $('registerPassword').value;
  const className = $('registerClass').value.trim();

  const output = $('registerStatus');
  output.textContent = 'Sedang membuat akun…';
  output.className = 'status';

  const { data, error } = await db.auth.signUp({
   email,
   password,
   options: {
    data: {
     class_name: className
    }
   }
  });

  if (error) {
   output.textContent = 'Pendaftaran gagal: ' + error.message;
   output.className = 'status error';
   return;
  }

  if (data.session) {
   output.textContent = 'Pendaftaran berhasil!';
   output.className = 'status ok';
   await boot();
  } else {
   output.textContent =
    'Akun berhasil dibuat. Silakan cek email untuk konfirmasi, lalu login.';
   output.className = 'status ok';
  }
 });

 // LOGOUT
 $('logout').addEventListener('click', async () => {
  await db.auth.signOut();
  portalPanel.classList.add('hidden');
  loginPanel.classList.remove('hidden');
  registerPanel.classList.add('hidden');
 });

 // TAB NAVIGATION
 document.querySelectorAll('[data-tab]').forEach(b => {
  b.addEventListener('click', () => {
   currentTab = b.dataset.tab;

   document.querySelectorAll('[data-tab]').forEach(x => {
    x.classList.toggle('active', x === b);
   });

   renderTab();
  });
 });

 // CHECK SESSION
 async function boot() {
  const { data: { session } } = await db.auth.getSession();

  if (!session) {
   loginPanel.classList.remove('hidden');
   registerPanel.classList.add('hidden');
   portalPanel.classList.add('hidden');
   return;
  }

  const { data: profile, error } = await db
   .from('student_profiles')
   .select('full_name,class_name,nisn')
   .eq('user_id', session.user.id)
   .maybeSingle();

  if (error || !profile) {
   await db.auth.signOut();
   loginPanel.classList.remove('hidden');
   portalPanel.classList.add('hidden');
   status('Profil siswa belum ditemukan. Hubungi admin sekolah.', 'error');
   return;
  }

  loginPanel.classList.add('hidden');
  registerPanel.classList.add('hidden');
  portalPanel.classList.remove('hidden');

  $('studentName').textContent =
   profile.full_name || session.user.email;

  $('studentClass').textContent =
   profile.class_name ? 'Kelas ' + profile.class_name : '';

  window.studentProfile = profile;
  window.studentEmail = session.user.email;

  renderTab();
 }

 // LOAD CONTENT
 async function renderTab() {
  const el = $('tabContent');
  el.innerHTML = '<p class="muted">Memuat data…</p>';

  if (currentTab === 'profile') {
   const p = window.studentProfile || {};

   el.innerHTML =
    '<h2>Profil siswa</h2>' +
    '<div class="profile-line"><b>Nama</b>' + esc(p.full_name || 'Belum diisi') + '</div>' +
    '<div class="profile-line"><b>Email</b>' + esc(window.studentEmail) + '</div>' +
    '<div class="profile-line"><b>Kelas</b>' + esc(p.class_name || 'Belum diisi') + '</div>' +
    '<div class="profile-line"><b>NISN</b>' + esc(p.nisn || 'Belum diisi') + '</div>';

   return;
  }

  const config = {
   announcements: {
    table: 'announcements',
    title: 'Pengumuman sekolah',
    fields: 'title,content,created_at',
    order: 'created_at'
   },
   schedule: {
    table: 'class_schedules',
    title: 'Jadwal pelajaran',
    fields: 'day,period,subject,teacher,start_time,end_time',
    order: 'day'
   },
   news: {
    table: 'news',
    title: 'Berita sekolah',
    fields: 'title,excerpt,created_at',
    order: 'created_at'
   }
  }[currentTab];

  el.innerHTML = '<h2>' + config.title + '</h2>';

  const { data, error } = await db
   .from(config.table)
   .select(config.fields)
   .order(config.order, {
    ascending: currentTab === 'schedule'
   })
   .limit(50);

  if (error) {
   el.innerHTML +=
    '<p class="status error">Gagal memuat data: ' +
    esc(error.message) + '</p>';
   return;
  }

  if (!data?.length) {
   el.innerHTML +=
    '<p class="muted">Belum ada data yang diterbitkan sekolah.</p>';
   return;
  }

  data.forEach(row => {
   const item = document.createElement('article');
   item.className = 'item';

   if (currentTab === 'schedule') {
    item.innerHTML =
     '<h3>' + esc(row.day) + ' · ' + esc(row.subject) + '</h3>' +
     '<p>' + esc(row.period || '') + ' ' +
     esc(row.start_time || '') + '–' +
     esc(row.end_time || '') + '</p>' +
     '<p>' + esc(row.teacher || '') + '</p>';
   } else {
    item.innerHTML =
     '<h3>' + esc(row.title) + '</h3>' +
     '<p>' + esc(currentTab === 'news' ? row.excerpt : row.content) + '</p>' +
     '<small>' + new Date(row.created_at).toLocaleDateString('id-ID') + '</small>';
   }

   el.append(item);
  });
 }

 db.auth.onAuthStateChange(() => {
  setTimeout(boot, 0);
 });

 boot();
})();
      
