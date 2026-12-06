(async () => {
  try {
    const client = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
    const { data, error } = await client.from('news').select('id,title,excerpt,image_url,created_at').eq('published',true).order('created_at',{ascending:false}).limit(3);
    if (error || !data || !data.length) return;
    const grid=document.getElementById('publicNewsGrid'); if(!grid)return;
    grid.innerHTML='';
    data.forEach((item,index)=>{
      const article=document.createElement('article'); article.className='news-card '+(index===0?'news-main':'side-news');
      const image=document.createElement('div'); image.className=index===0?'news-image':'news-mini-image';
      if(item.image_url){const img=document.createElement('img');img.src=item.image_url;img.alt='Foto berita: '+item.title;img.loading='lazy';image.append(img);}
      const content=document.createElement('div');
      const meta=document.createElement('div');meta.className='news-meta';meta.textContent=new Date(item.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
      const title=document.createElement('h3');title.textContent=item.title;
      const excerpt=document.createElement('p');excerpt.textContent=item.excerpt;
      content.append(meta,title,excerpt);
      if(index===0){article.append(image,content);}else{article.append(image,content);}
      grid.append(article);
    });
  } catch (_) { /* Static demo content remains visible if the database is not configured yet. */ }
})();