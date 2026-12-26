(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let data = {lessons:[],collections:[]}, filter='all';
  const matches = (item,search) => [item.title,item.description,item.age_range].some(v => (v||'').toLowerCase().includes(search));
  function card(lesson){
    const a=document.createElement('a');a.className='hub-card';a.href=window.__STATIC_PREVIEW__?'./lesson.html':'/lesson/'+encodeURIComponent(lesson.slug);
    const media=document.createElement('div');media.className='hub-card-image';
    const image=document.createElement('img');image.src=lesson.slug==='helping-the-community'?'./assets/storybook-community.webp':lesson.poster_url;image.alt='';image.loading='lazy';image.addEventListener('error',()=>{image.style.visibility='hidden'});
    const over=document.createElement('span');over.className='hub-play';over.textContent='▶';over.setAttribute('aria-hidden','true');
    if(lesson.slug==='helping-the-community') media.append(image); else media.append(image,over);
    const body=document.createElement('div');body.className='hub-card-body';
    const topic=document.createElement('span');topic.className='hub-card-topic';
    const coll=data.collections.find(x=>x.id===lesson.collection_id);
    topic.textContent=coll?`${coll.emoji} ${coll.title}`:'🌟 درس متاح للتعلّم';
    const h=document.createElement('h3');h.textContent=lesson.title;h.dir='auto';
    const p=document.createElement('p');p.textContent=lesson.description||'شاهد الدرس وتدرّب على القراءة والمفردات والأسئلة.';
    const foot=document.createElement('div');foot.className='hub-card-bottom';
    const count=document.createElement('span');count.textContent=`📖 ${lesson.vocabulary_count} كلمة · 🧩 ${lesson.question_count} سؤال`;
    const go=document.createElement('strong');go.textContent='▶ افتح الدرس';
    foot.append(count,go);body.append(topic,h,p,foot);a.append(media,body);return a;
  }
  function chip(id,title){const b=document.createElement('button');b.type='button';b.className='hub-chip'+(id===filter?' active':'');b.setAttribute('aria-pressed',String(id===filter));b.textContent=title;b.addEventListener('click',()=>{filter=id;render()});return b}
  function render(){
    const q=$('lessonSearch').value.toLowerCase().trim();
    const chips=$('collectionFilters');chips.replaceChildren();chips.append(chip('all','كل الدروس'));
    for(const c of data.collections)chips.append(chip(c.id,`${c.emoji} ${c.title}`));
    const cards=data.lessons.filter(x=>(filter==='all'||x.collection_id===filter)&&matches(x,q));
    const grid=$('lessonGrid');grid.replaceChildren();grid.classList.toggle('single',cards.length===1);
    if(cards.length){for(const l of cards)grid.append(card(l));}
    else{const empty=document.createElement('div');empty.className='hub-empty';empty.textContent=data.lessons.length?'ملقيناش دروس تطابق بحثك؛ جرّب كلمة تانية.':'مفيش دروس منشورة حاليًا. الأدمن يقدر يضيف أول درس من لوحة الإدارة.';grid.append(empty)}
    const collgrid=$('collectionGrid');collgrid.replaceChildren();$('collections').hidden=data.collections.length===0;const sc=$('collectionShortcut');if(sc)sc.hidden=data.collections.length===0;
    for(const c of data.collections){const b=document.createElement('button');b.className='hub-collection-card';b.type='button';b.innerHTML='';const emoji=document.createElement('span');emoji.textContent=c.emoji;const h=document.createElement('strong');h.textContent=c.title;const p=document.createElement('small');p.textContent=`${c.lesson_count} دروس`;
      b.append(emoji,h,p);b.onclick=()=>{filter=c.id;render();document.getElementById('library').scrollIntoView({behavior:'smooth'})};collgrid.append(b)}
  }
  async function init(){
    try{if(window.__STATIC_PREVIEW__){const r=await fetch('./data/catalog.json',{cache:'no-store'});if(!r.ok)throw Error(r.status);data=await r.json();}else{const r=await fetch('/api/catalog',{cache:'no-store'});if(!r.ok)throw Error(r.status);data=await r.json();}
      $('countLessons').textContent=String(data.lessons.length);render();}
    catch(e){$('lessonGrid').textContent='حصلت مشكلة أثناء تحميل الدروس. تأكد إن الخادم شغال وحاول تحديث الصفحة.';}
  }
  $('lessonSearch').addEventListener('input',render);init();
})();
