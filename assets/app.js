/* Helping the Community — accessible child-facing lesson. No tracking, no accounts. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STATIC = Boolean(window.__STATIC_PREVIEW__);
  const meta = {reading:'فهم القطعة',vocabulary:'المفردات',grammar:'القواعد'};
  const state = { data:null, group:'reading', index:0, chosen:[], feedback:null, completed:new Set(), voiceKey:null, segment:null, audio:new Audio() };
  const safeText = (el,value) => { el.textContent = value ?? ''; };
  const fmt = t => {if (!Number.isFinite(t)) return '0:00'; const v = Math.max(0,Math.floor(t));return `${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`};
  const currentSlug=decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()||'helping-the-community');
  const storeKey = 'english-adventure-completed-'+currentSlug+'-v4';
  try { const saved = JSON.parse(sessionStorage.getItem(storeKey)||'[]'); if(Array.isArray(saved))state.completed=new Set(saved); }catch{}
  const saveDone = () => {try{sessionStorage.setItem(storeKey,JSON.stringify([...state.completed]))}catch{}};
  // Storybook Classroom progress: only observed interactions, never fabricated learning scores.
  const journeyKey='english-adventure-journey-'+currentSlug+'-v6';
  const journeySteps=['watch','reading','words','quiz'];
  let finishedSteps=new Set();
  const practicedWordKeys=new Set();
  try {const saved=JSON.parse(sessionStorage.getItem(journeyKey)||'[]');if(Array.isArray(saved))finishedSteps=new Set(saved.filter(x=>journeySteps.includes(x)));}catch{}
  function updateJourney(){
    const n=finishedSteps.size;
    if(!$('lessonProgressValue'))return;
    $('lessonProgressValue').textContent=n+' من 4 خطوات';
    $('lessonProgressPercent').textContent=(n*25)+'%';
    $('lessonProgressBar').style.width=(n*25)+'%';
    for(const row of document.querySelectorAll('[data-lesson-step]')){
      const done=finishedSteps.has(row.dataset.lessonStep);
      row.classList.toggle('is-done',done);
      row.querySelector('.activity-check').textContent=done?'✓':'○';
      row.setAttribute('aria-label',row.textContent.trim()+(done?' — تمت ممارستها':''));
    }
  }
  function markJourney(name){if(!journeySteps.includes(name)||finishedSteps.has(name))return;finishedSteps.add(name);try{sessionStorage.setItem(journeyKey,JSON.stringify([...finishedSteps]))}catch{}updateJourney()}


  async function loadData(){
    if (window.__EMBEDDED_DATA__) return window.__EMBEDDED_DATA__;
    if (STATIC){
      const res=await fetch('./data/preview.json');
      if(!res.ok)throw new Error('لم تُحمّل بيانات المعاينة');
      return res.json();
    }
    const res=await fetch('/api/lessons/'+encodeURIComponent(currentSlug),{cache:'no-store'});
    if(!res.ok)throw new Error('تعذّر الاتصال بالخادم');
    return res.json();
  }
  async function checkQuestion(q,chosen){
    if(STATIC){ const right=[...(q.answer||[])].sort((a,b)=>a-b).join(',')=== [...chosen].sort((a,b)=>a-b).join(',');return {correct:right,explanation:right?q.explanation:'راجع الكلمات أو قطعة القراءة، وبعدها حاول مرة تانية.'}; }
    const res=await fetch('/api/lessons/'+encodeURIComponent(currentSlug)+'/quiz/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:q.id,answers:chosen})});
    if(!res.ok)throw new Error('تعذّر التحقق من الإجابة');
    return res.json();
  }
  function audioManifest(){ return state.data?.audio || {}; }
  function announce(message){ safeText($('audioStatus'),message); }
  function playAudioKey(key,label){
    const clip=audioManifest()[key];
    if(!clip?.url){
      announce('التسجيل الاحترافي لـ«'+label+'» غير متاح بعد. يقدر المعلم يضيفه من لوحة الأدمن.');
      return;
    }
    const player=state.audio;
    if(state.voiceKey===key){
      if(player.paused)player.play().catch(()=>announce('تعذّر تشغيل التسجيل. تأكد من فتح الموقع باستخدام HTTPS أو الخادم.'));
      else player.pause();
      return;
    }
    player.pause();
    $('lessonVideo')?.pause();
    state.voiceKey=key;
    state.segment=Number.isFinite(clip.start)&&Number.isFinite(clip.end)?{start:clip.start,end:clip.end}:null;
    player.src=clip.url;
    player.load();
    announce('🎧 '+label);
    const run=()=>{
      if(state.voiceKey!==key)return;
      if(state.segment){
        try {player.currentTime=state.segment.start;}catch(e){announce('تعذّر الوصول لبداية المقطع الصوتي. جرّب مرة أخرى.');return;}
      }
      player.play().catch(()=>announce('تعذّر تشغيل الصوت. تأكد من الإنترنت ومن السماح بالتشغيل في المتصفح.'));
    };
    if(state.segment && player.readyState<1){
      player.addEventListener('loadedmetadata',run,{once:true});
    }else run();
  }
  function buildWords(){
    const grid=$('wordGrid');grid.replaceChildren();
    state.data.vocabulary.forEach((w,index)=>{
      const num=String(index+1).padStart(2,'0');
      const card=document.createElement('article');card.className='word-card';
      const head=document.createElement('div');head.className='word-card-head';
      const symbol=document.createElement('span');symbol.className='word-symbol';symbol.textContent=w.symbol;symbol.setAttribute('aria-hidden','true');
      head.append(symbol);
      const word=document.createElement('strong');word.lang='en';word.dir='ltr';word.textContent=w.word;
      const arabic=document.createElement('span');arabic.className='arabic-word';arabic.textContent=w.arabic;
      const example=document.createElement('span');example.className='example';example.lang='en';example.dir='ltr';example.textContent=w.example;
      const voices=document.createElement('div');voices.className='word-voice-actions';
      for(const [key,label,text] of [
        [`word_${num}_en`,'🔊 كلمة',w.word],
        [`example_${num}_en`,'🎧 مثال',w.example],
        [`word_${num}_ar`,'🌐 عربي',w.arabic]]){
        const b=document.createElement('button');b.type='button';b.className='word-voice-btn';
        b.textContent=label;b.setAttribute('aria-label','استمع إلى '+text);
        b.title=audioManifest()[key]?'تشغيل التسجيل الصوتي':'لم يُضَف تسجيل احترافي بعد';
        if(!audioManifest()[key]){b.disabled=true;b.classList.add('voice-unavailable');b.setAttribute('aria-label','تسجيل '+text+' غير متاح بعد')}
        b.addEventListener('click',()=>playAudioKey(key,text));
        voices.append(b);
      }
      card.append(head,word,arabic,example,voices);grid.append(card);
    });
  }
  function setupSpeech(){
    const player=state.audio;
    player.preload='metadata';
    player.playbackRate=Number($('audioSpeed').value)||1;
    const duration=()=>Number.isFinite(player.duration)?player.duration:0;
    function refresh(){
      const dur=state.segment?state.segment.end-state.segment.start:duration();
      const elapsed=state.segment?Math.max(0,Math.min(dur,player.currentTime-state.segment.start)):player.currentTime;
      $('audioSeek').value=dur?String(elapsed/dur*100):'0';
      $('audioClock').textContent=`${fmt(elapsed)} / ${fmt(dur)}`;
      $('pauseNarration').textContent=!player.paused?'Ⅱ':'▶';
      $('pauseNarration').setAttribute('aria-label',!player.paused?'إيقاف الصوت مؤقتًا':'استكمال الصوت');
      const disabled=!state.voiceKey;
      $('pauseNarration').disabled=disabled;
      $('stopSpeech').disabled=disabled;
      $('audioSeek').disabled=disabled||!dur;
    }
    player.addEventListener('play',refresh);
    player.addEventListener('pause',refresh);
    player.addEventListener('loadedmetadata',refresh);
    player.addEventListener('timeupdate',()=>{
      if(state.segment && player.currentTime>=state.segment.end){
        if(state.voiceKey?.startsWith('word_')||state.voiceKey?.startsWith('example_')){
          practicedWordKeys.add(state.voiceKey);
          if(practicedWordKeys.size>=3)markJourney('words');
        }
        player.pause();
        try{player.currentTime=state.segment.start;}catch(e){}
        announce('انتهى نطق المقطع. اضغط على الزر لإعادته.');
      }
      refresh();
    });
    player.addEventListener('ended',()=>{
      if(state.voiceKey==='passage_en'||state.voiceKey==='passage_ar')markJourney('reading');
      if(state.voiceKey?.startsWith('word_')||state.voiceKey?.startsWith('example_')){
        practicedWordKeys.add(state.voiceKey);
        if(practicedWordKeys.size>=3)markJourney('words');
      }
      refresh();announce('انتهى التسجيل. تقدر تعيده في أي وقت.');
    });
    player.addEventListener('error',()=>{refresh();announce('ملف التسجيل غير موجود أو غير صالح. اطلب من المعلم تحديثه.');});
    $('readEnglish').disabled=!audioManifest().passage_en;
    $('readEnglish').classList.toggle('voice-unavailable',!audioManifest().passage_en);
    $('readEnglish').title=audioManifest().passage_en?'استمع للقطعة':'التسجيل غير متاح بعد';
    $('readArabic').disabled=!audioManifest().passage_ar;
    $('readArabic').classList.toggle('voice-unavailable',!audioManifest().passage_ar);
    $('readArabic').title=audioManifest().passage_ar?'استمع للترجمة':'التسجيل غير متاح بعد';
    $('readEnglish').addEventListener('click',()=>playAudioKey('passage_en','القطعة الإنجليزية كاملة'));
    $('readArabic').addEventListener('click',()=>{
      $('readingArabic').hidden=false;$('toggleMeaning').setAttribute('aria-expanded','true');
      $('toggleMeaning').firstChild.textContent='إخفاء المعنى بالعربي ';
      playAudioKey('passage_ar','معنى القطعة بالعربية');
    });
    $('pauseNarration').addEventListener('click',()=>{if(!state.voiceKey)return;if(player.paused)player.play().catch(()=>{});else player.pause();});
    $('stopSpeech').addEventListener('click',()=>{player.pause();player.currentTime=0;state.voiceKey=null;state.segment=null;refresh();announce('توقف التشغيل. اختر القطعة أو الكلمة للاستماع.');});
    $('audioSeek').addEventListener('input',e=>{if(duration())player.currentTime=state.segment?state.segment.start+Number(e.target.value)/100*(state.segment.end-state.segment.start):Number(e.target.value)/100*duration();});
    $('audioSpeed').addEventListener('change',e=>{player.playbackRate=Number(e.target.value)||1;});
    $('toggleMeaning').addEventListener('click',()=>{
      const el=$('readingArabic'),show=el.hidden;el.hidden=!show;
      $('toggleMeaning').setAttribute('aria-expanded',String(show));
      $('toggleMeaning').firstChild.textContent=show?'إخفاء المعنى بالعربي ':'إظهار المعنى بالعربي ';
    });
    window.addEventListener('pagehide',()=>player.pause());
    const n=Object.keys(audioManifest()).length;
    announce(n?`التسجيلات المتاحة: ${n} — اختر القطعة أو إحدى الكلمات للاستماع.`:'لم تُضف التسجيلات الاحترافية بعد. سيتم تفعيل الأزرار عند رفع ملفات MP3 من لوحة الأدمن.');
    refresh();
  }
  function setupVideo(){
    const video=$('lessonVideo'),big=$('bigPlay'),toggle=$('togglePlay'),mute=$('toggleMute'),seek=$('seek'),volume=$('volume');
    video.src=state.data.video_url||'./media/lesson.mp4';
    video.poster=state.data.poster_url||'./assets/poster.jpg';
    video.controls=false;
    const playPause=()=>{if(video.paused){state.audio.pause();video.play().catch(()=>{});}else video.pause();};
    $('bigPlay').addEventListener('click',playPause);toggle.addEventListener('click',playPause);
    $('rewind').addEventListener('click',()=>{video.currentTime=Math.max(0,video.currentTime-10)});
    $('forward').addEventListener('click',()=>{video.currentTime=Math.min(video.duration||Infinity,video.currentTime+10)});
    $('speed').addEventListener('change',e=>{video.playbackRate=Number(e.target.value)});
    $('fullScreen').addEventListener('click',()=>{
      const target=$('videoFrame'); if(document.fullscreenElement)document.exitFullscreen?.();else target.requestFullscreen?.().catch(()=>{});
    });
    const refresh=()=>{
      const dur=video.duration||0;
      seek.value=dur?String(video.currentTime/dur*100):'0';
      $('timeCode').textContent=`${fmt(video.currentTime)} / ${fmt(dur)}`;
      const isPlay=!video.paused&&!video.ended;
      toggle.textContent=isPlay?'Ⅱ':'▶';toggle.setAttribute('aria-label',isPlay?'إيقاف الفيديو مؤقتًا':'تشغيل الفيديو');
      big.classList.toggle('hidden',isPlay);
      mute.textContent=video.muted||video.volume===0?'🔇':'🔊';
    };
    seek.addEventListener('input',e=>{if(video.duration)video.currentTime=Number(e.target.value)/100*video.duration});
    volume.addEventListener('input',e=>{video.volume=Number(e.target.value)/100;video.muted=video.volume===0;refresh()});
    mute.addEventListener('click',()=>{video.muted=!video.muted;refresh()});
    for(const event of ['loadedmetadata','timeupdate','pause','play','ended','volumechange'])video.addEventListener(event,refresh);
    video.addEventListener('ended',()=>markJourney('watch'));
    video.addEventListener('error',()=>{big.classList.add('hidden');$('timeCode').textContent='تعذّر تشغيل الفيديو — تأكد من تحميل ملف MP4';});
    refresh();
  }

  const getQuestions=()=>state.data.questions.filter(q=>q.group===state.group);
  function setGroup(g){state.group=g;state.index=0;state.chosen=[];state.feedback=null;
    for(const pill of document.querySelectorAll('.quiz-pill')){
      const active=pill.dataset.group===g;pill.classList.toggle('active',active);pill.setAttribute('aria-pressed',String(active));
    }renderQuiz();
  }
  function renderQuiz(){
    const qs=getQuestions(),box=$('quizBody');box.replaceChildren();
    const finished=state.index>=qs.length;
    $('quizProgressText').textContent=finished?'تم إنهاء القسم':`السؤال ${Math.min(state.index+1,qs.length)} من ${qs.length}`;
    $('quizProgressFill').style.width=qs.length?`${Math.min(state.index,qs.length)/qs.length*100}%`:'0%';
    $('quizScoreText').textContent=`${state.completed.size} إجابة صحيحة`;
    if(!qs.length){ const p=document.createElement('p');p.textContent='لا توجد أسئلة في هذا القسم حاليًا.';box.append(p);return; }
    if(finished){
      if(qs.length && qs.every(q=>state.completed.has(q.id)))markJourney('quiz');
      const wrap=document.createElement('div');wrap.className='quiz-finished';
      const emoji=document.createElement('div');emoji.className='big-emoji';emoji.textContent='🏅';
      const h=document.createElement('h3');h.textContent='أحسنت! خلصت قسم '+meta[state.group];
      const p=document.createElement('p');p.textContent='كمل القسم اللي بعده، أو أعد التحدي علشان تراجع المعلومات.';
      const btn=document.createElement('button');btn.className='btn btn-primary';btn.textContent='أعد أسئلة هذا القسم';btn.onclick=()=>{state.index=0;state.chosen=[];state.feedback=null;renderQuiz()};
      wrap.append(emoji,h,p,btn);box.append(wrap);return;
    }
    const q=qs[state.index];
    const metaBox=document.createElement('div');metaBox.className='quiz-meta';
    const groupSpan=document.createElement('span');groupSpan.textContent=`📘 ${meta[state.group]}`;
    const diff=document.createElement('span');diff.className='difficulty-chip';diff.textContent=['','مستوى مبتدئ','مستوى متوسط','مستوى متقدم'][q.difficulty]||'تحدي';
    metaBox.append(groupSpan,diff);
    const title=document.createElement('h3');title.className='quiz-question';title.lang='en';title.textContent=q.question;
    const hint=document.createElement('p');hint.className='choose-hint';hint.textContent=q.kind==='multi'?'اختار كل الإجابات الصحيحة، ثم اضغط «تحقق من إجابتي».':'اختار الإجابة الصحيحة، ثم اضغط «تحقق من إجابتي».';
    const options=document.createElement('div');options.className='answer-options';
    q.choices.forEach((opt,i)=>{
      const label=document.createElement('label');label.className='answer-option'+(state.chosen.includes(i)?' selected':'');
      const inp=document.createElement('input');inp.type=q.kind==='multi'?'checkbox':'radio';inp.name='answer';inp.value=String(i);inp.checked=state.chosen.includes(i);inp.disabled=Boolean(state.feedback?.correct);
      inp.addEventListener('change',()=>{
        state.chosen=q.kind==='multi' ? inp.checked?[...state.chosen,i]:state.chosen.filter(x=>x!==i):[i];
        state.feedback=null;renderQuiz();
      });
      const span=document.createElement('span');span.textContent=opt;span.lang=/[\u0600-\u06ff]/.test(opt)?'ar':'en';span.dir='auto';
      label.append(inp,span);options.append(label);
    });
    const actions=document.createElement('div');actions.className='answer-actions';
    const submit=document.createElement('button');submit.className='btn btn-primary';submit.type='button';submit.textContent='تحقق من إجابتي';submit.disabled=state.chosen.length===0||Boolean(state.feedback?.correct);
    submit.onclick=async()=>{
      submit.disabled=true;
      try{
        state.feedback=await checkQuestion(q,state.chosen);
        if(state.feedback.correct){state.completed.add(q.id);saveDone();}
        renderQuiz();
      }catch(e){state.feedback={correct:false,explanation:'مشكلة مؤقتة في الاتصال. حاول مرة أخرى.'};renderQuiz();}
    };
    actions.append(submit);
    if(state.feedback?.correct){const next=document.createElement('button');next.className='btn btn-outline';next.textContent=state.index===qs.length-1?'إنهاء القسم ←':'السؤال التالي ←';next.onclick=()=>{state.index+=1;state.chosen=[];state.feedback=null;renderQuiz()};actions.append(next);}
    box.append(metaBox,title,hint,options,actions);
    if(state.feedback){const fb=document.createElement('div');fb.className='feedback '+(state.feedback.correct?'good':'retry');fb.setAttribute('role','status');fb.textContent=(state.feedback.correct?'✓ إجابة صحيحة! ':'💡 جرّب مجددًا. ')+state.feedback.explanation;box.append(fb);}
  }
  function setupQuiz(){
    for(const btn of document.querySelectorAll('.quiz-pill'))btn.addEventListener('click',()=>setGroup(btn.dataset.group));
    $('resetQuiz').addEventListener('click',()=>{if(confirm('هل تريد إعادة بدء الأسئلة من أول القسم؟')){state.index=0;state.chosen=[];state.feedback=null;state.completed.clear();saveDone();renderQuiz()}});
    renderQuiz();
  }
  async function init(){
    try{
      state.data=await loadData();
      safeText($('siteTitle'),state.data.title);
      safeText($('breadcrumbTitle'),state.data.title);
      safeText($('readingTitle'),state.data.title);
      safeText($('learningTip'),state.data.learning_tip||'كل معلومة فرصة جديدة للتجربة والاكتشاف.');
      safeText($('playerLessonTitle'),state.data.title);
      safeText($('siteSubtitle'),state.data.subtitle);
      safeText($('readingEnglish'),state.data.passage_en);
      safeText($('readingArabic'),state.data.passage_ar);
      $('toggleMeaning').setAttribute('aria-expanded','true');
      document.title=state.data.title+' | English Adventure';
      buildWords();setupSpeech();setupVideo();setupQuiz();updateJourney();
    }catch(e){$('quizBody').textContent='تعذّر تحميل بيانات الموقع. افتح الموقع من الخادم أو حزمة GitHub Pages الكاملة، وليس ملف HTML بمفرده.';console.error(e)}
  }
  init();
})();
