(() => {
  const client = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const $ = id => document.getElementById(id);
  const setStatus = (id, message, type='') => { const el=$(id); el.textContent=message; el.className='status '+type; };
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  async function isAdmin(user) {
    const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }

  async function showSession() {
    const { data: { session } } = await client.auth.getSession();
    if (!session) { $('loginCard').classList.remove('hidden'); $('dashboard').classList.add('hidden'); return; }
    try {
      if (!(await isAdmin(session.user))) {
        await client.auth.signOut();
        $('loginCard').classList.remove('hidden'); $('dashboard').classList.add('hidden');
        setStatus('loginStatus','Akun ini belum memiliki hak admin. Hubungi pengelola Supabase.','error');
        return;
      }
      $('loginCard').classList.add('hidden'); $('dashboard').classList.remove('hidden');
      $('signedInAs').textContent = session.user.email || 'Admin';
      await Promise.all([loadAnnouncements(),loadSchedules(),loadNews()]);
    } catch (error) {
      await client.auth.signOut(); $('loginCard').classList.remove('hidden'); $('dashboard').classList.add('hidden');
      setStatus('loginStatus','Gagal memeriksa hak admin: '+error.message,'error');
    }
  }

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault(); setStatus('loginStatus','Sedang masuk…');
    const { error } = await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
    if(error) return setStatus('loginStatus',error.message,'error');
    await showSession();
  });
  $('logoutBtn').addEventListener('click',async()=>{await client.auth.signOut();await showSession();});

  function resetForm(kind) {
    const form=$(kind+'Form'); form.reset(); $(kind+'Id').value='';
    const buttonId=kind==='announcement'?'saveAnnouncementBtn':kind==='schedule'?'saveScheduleBtn':'saveNewsBtn';
    $(buttonId).textContent=kind==='announcement'?'Terbitkan pengumuman':kind==='schedule'?'Simpan jadwal':'Terbitkan berita';
    setStatus(kind+'Status','');
  }
  document.querySelectorAll('[data-reset]').forEach(button=>button.addEventListener('click',()=>resetForm(button.dataset.reset)));

  function makeRow(title, detail, date, onEdit, onDelete) {
    const row=document.createElement('div'); row.className='data-row';
    const info=document.createElement('div'); const strong=document.createElement('strong'); strong.textContent=title;
    const desc=document.createElement('p'); desc.textContent=detail || '';
    const meta=document.createElement('small'); meta.textContent=date ? new Date(date).toLocaleString('id-ID') : '';
    info.append(strong,desc,meta);
    const actions=document.createElement('div'); actions.className='admin-actions';
    const edit=document.createElement('button'); edit.className='admin-btn secondary'; edit.textContent='Edit'; edit.addEventListener('click',onEdit);
    const del=document.createElement('button'); del.className='admin-btn danger'; del.textContent='Hapus'; del.addEventListener('click',onDelete);
    actions.append(edit,del); row.append(info,actions); return row;
  }
  async function deleteRow(table,id,statusId,reload) {
    if(!confirm('Yakin ingin menghapus data ini?')) return;
    const {error}=await client.from(table).delete().eq('id',id);
    if(error) setStatus(statusId,'Gagal menghapus: '+error.message,'error'); else {setStatus(statusId,'Data berhasil dihapus.','ok');await reload();}
  }

  $('announcementForm').addEventListener('submit',async e=>{
    e.preventDefault();setStatus('announcementStatus','Menyimpan pengumuman…');
    const id=$('announcementId').value;
    const row={title:$('announcementTitle').value.trim(),content:$('announcementContent').value.trim(),published:true};
    const result=id?await client.from('announcements').update(row).eq('id',id):await client.from('announcements').insert(row);
    if(result.error)return setStatus('announcementStatus','Gagal menyimpan: '+result.error.message,'error');
    setStatus('announcementStatus','Pengumuman berhasil disimpan.','ok');resetForm('announcement');await loadAnnouncements();
  });
  async function loadAnnouncements(){
    const el=$('announcementList');el.textContent='Memuat…';
    const {data,error}=await client.from('announcements').select('*').order('created_at',{ascending:false});
    if(error){el.textContent='Gagal memuat: '+error.message;return;} if(!data.length){el.textContent='Belum ada pengumuman.';return;}
    el.innerHTML='';data.forEach(item=>el.append(makeRow(item.title,item.content,item.created_at,()=>{
      $('announcementId').value=item.id;$('announcementTitle').value=item.title;$('announcementContent').value=item.content;$('saveAnnouncementBtn').textContent='Simpan perubahan';
    },()=>deleteRow('announcements',item.id,'announcementStatus',loadAnnouncements))));
  }

  $('scheduleForm').addEventListener('submit',async e=>{
    e.preventDefault();setStatus('scheduleStatus','Menyimpan jadwal…');
    const id=$('scheduleId').value;
    const row={day:$('scheduleDay').value,period:$('schedulePeriod').value.trim()||null,subject:$('scheduleSubject').value.trim(),teacher:$('scheduleTeacher').value.trim()||null,start_time:$('scheduleStart').value||null,end_time:$('scheduleEnd').value||null};
    const result=id?await client.from('class_schedules').update(row).eq('id',id):await client.from('class_schedules').insert(row);
    if(result.error)return setStatus('scheduleStatus','Gagal menyimpan: '+result.error.message,'error');
    setStatus('scheduleStatus','Jadwal berhasil disimpan.','ok');resetForm('schedule');await loadSchedules();
  });
  async function loadSchedules(){
    const el=$('scheduleList');el.textContent='Memuat…';
    const {data,error}=await client.from('class_schedules').select('*').order('day',{ascending:true}).order('start_time',{ascending:true});
    if(error){el.textContent='Gagal memuat: '+error.message;return;} if(!data.length){el.textContent='Belum ada jadwal.';return;}
    el.innerHTML='';data.forEach(item=>el.append(makeRow(item.day+' · '+item.subject,[item.period,item.start_time&&item.end_time?item.start_time+'–'+item.end_time:'',item.teacher].filter(Boolean).join(' · '),item.created_at,()=>{
      $('scheduleId').value=item.id;$('scheduleDay').value=item.day;$('schedulePeriod').value=item.period||'';$('scheduleSubject').value=item.subject;$('scheduleTeacher').value=item.teacher||'';$('scheduleStart').value=item.start_time||'';$('scheduleEnd').value=item.end_time||'';$('saveScheduleBtn').textContent='Simpan perubahan';
    },()=>deleteRow('class_schedules',item.id,'scheduleStatus',loadSchedules))));
  }

  $('newsForm').addEventListener('submit',async e=>{
    e.preventDefault();setStatus('newsStatus','Menyimpan berita…');
    const id=$('newsId').value;
    const row={title:$('newsTitle').value.trim(),excerpt:$('newsExcerpt').value.trim(),body:$('newsBody').value.trim(),image_url:$('newsImage').value.trim()||null,published:true};
    const result=id?await client.from('news').update(row).eq('id',id):await client.from('news').insert(row);
    if(result.error)return setStatus('newsStatus','Gagal menyimpan: '+result.error.message,'error');
    setStatus('newsStatus','Berita berhasil disimpan.','ok');resetForm('news');await loadNews();
  });
  async function loadNews(){
    const el=$('newsList');el.textContent='Memuat…';
    const {data,error}=await client.from('news').select('*').order('created_at',{ascending:false});
    if(error){el.textContent='Gagal memuat: '+error.message;return;} if(!data.length){el.textContent='Belum ada berita.';return;}
    el.innerHTML='';data.forEach(item=>el.append(makeRow(item.title,item.excerpt,item.created_at,()=>{
      $('newsId').value=item.id;$('newsTitle').value=item.title;$('newsExcerpt').value=item.excerpt;$('newsBody').value=item.body;$('newsImage').value=item.image_url||'';$('saveNewsBtn').textContent='Simpan perubahan';window.scrollTo({top:0,behavior:'smooth'});
    },()=>deleteRow('news',item.id,'newsStatus',loadNews))));
  }
  client.auth.onAuthStateChange(()=>{setTimeout(showSession,0);});
  showSession();
})();
