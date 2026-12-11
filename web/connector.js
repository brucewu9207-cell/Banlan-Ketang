// First release: existing classroom board + local Excel connection.
// ★ 统一的确认窗口：大字、分段、列表清楚。用法：if(!await niceConfirm('标题？\n\n说明…\n• 要点')) return;
window.niceConfirm=(text,opts={})=>new Promise(resolve=>{
  const blocks=String(text).split(/\n\s*\n/).map(b=>b.trim()).filter(Boolean);
  const shell=document.createElement('div');shell.className='nice-confirm-back';
  const box=document.createElement('div');box.className='nice-confirm';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');shell.append(box);
  const title=document.createElement('h2');title.textContent=blocks.shift()||'';box.append(title);
  blocks.forEach(b=>{
    const lines=b.split('\n').map(x=>x.trim()).filter(Boolean),bullets=lines.filter(x=>/^[•·\-]/.test(x));
    if(bullets.length&&bullets.length===lines.length){const ul=document.createElement('ul');lines.forEach(x=>{const li=document.createElement('li');li.textContent=x.replace(/^[•·\-]\s*/,'');ul.append(li);});box.append(ul);}
    else{const p=document.createElement('p');p.textContent=lines.join(' ');if(/不受影响|可以找回|保留|可以撤销/.test(b))p.className='nice-confirm-safe';box.append(p);}
  });
  const danger=opts.danger??/删除|撤回|清空|覆盖|重置/.test(title.textContent);
  const row=document.createElement('div');row.className='nice-confirm-buttons';
  const no=document.createElement('button');no.type='button';no.textContent=opts.cancel||'取消';
  const yes=document.createElement('button');yes.type='button';yes.className=danger?'nice-confirm-danger':'primary';yes.textContent=opts.ok||(danger?(title.textContent.match(/删除|撤回|清空|覆盖|重置/)||['确定'])[0]:'确定');
  row.append(no,yes);box.append(row);
  const done=v=>{shell.remove();document.removeEventListener('keydown',key,true);resolve(v);};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();done(false);}};
  no.onclick=()=>done(false);yes.onclick=()=>done(true);shell.onclick=e=>{if(e.target===shell)done(false);};
  document.addEventListener('keydown',key,true);document.body.append(shell);no.focus();
});
(async () => {
  // ★ 查看旧学期时关掉了应用：先恢复当前学期的本机数据
  const TERM_VIEW_KEY='classroom.term.viewSnapshot';
  if(localStorage.getItem(TERM_VIEW_KEY)){localStorage.setItem(KEY,localStorage.getItem(TERM_VIEW_KEY));localStorage.removeItem(TERM_VIEW_KEY);location.reload();return;}
  // ★ 查看旧学期（只读）时，拦住所有写入请求
  window.classroomTermView=null;
  window.classroomTermQuery=()=>window.classroomTermView?'&term='+encodeURIComponent(window.classroomTermView.id):'';
  const rawFetch=window.fetch.bind(window);
  window.fetch=(url,opts={})=>{
    if(window.classroomTermView&&String(opts.method||'GET').toUpperCase()!=='GET'&&!String(url).startsWith('/api/new-term'))return Promise.reject(Error('正在查看已存档学期（只读），不能保存。'));
    return rawFetch(url,opts);
  };
  const notice = document.createElement('div');
  notice.style.cssText = 'position:fixed;bottom:0;left:0;right:0;padding:7px 340px 7px 16px;background:#edf4ee;color:#285637;font-size:12px;z-index:15';
  notice.textContent = '正在连接斑斓课堂…'; document.body.append(notice);
  let noticePopup=null,noticeTimer=null;
  function showCenterNotice(message,error=false){
    notice.textContent=message;
    clearTimeout(noticeTimer);if(noticePopup?.dismiss)noticePopup.dismiss();else noticePopup?.remove();
    const shell=document.createElement('div');noticePopup=shell;
    shell.style.cssText='position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:#0004;padding:20px;box-sizing:border-box';
    const panel=document.createElement('div');
    panel.setAttribute('role',error?'alert':'status');
    panel.style.cssText='box-sizing:border-box;width:min(520px,92vw);padding:28px;text-align:center;background:white;color:#244d32;border-radius:18px;box-shadow:0 16px 70px #0004;border:2px solid '+(error?'#b84137':'#80a58a');
    const heading=document.createElement('div');heading.textContent=error?'未完成':'✓';heading.style.cssText='font-size:32px;font-weight:800;margin-bottom:12px;color:'+(error?'#a42c24':'#218b50');
    const text=document.createElement('p');text.textContent=message;text.style.cssText='font-size:22px;font-weight:650;line-height:1.6;margin:0 0 20px;white-space:pre-wrap;overflow-wrap:anywhere';
    const close=document.createElement('button');close.textContent='知道了';close.style.cssText='padding:8px 24px;border:0;border-radius:8px;background:#28643d;color:white;font-size:16px;cursor:pointer';
    const dismiss=()=>{clearTimeout(noticeTimer);shell.remove();if(noticePopup===shell)noticePopup=null;document.removeEventListener('keydown',escape);};
    const escape=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();dismiss();}};
    shell.dismiss=dismiss;close.onclick=dismiss;shell.onclick=e=>{if(e.target===shell)dismiss();};document.addEventListener('keydown',escape);
    panel.append(heading,text,close);shell.append(panel);document.body.append(shell);
    if(!error)noticeTimer=setTimeout(dismiss,3000);
  }
  document.querySelector('.grid').style.paddingBottom = '38px';
  let config;
  try {
    
    const res = await fetch('/api/classes'); config = await res.json();
    if (!res.ok) throw Error(config.error);
  } catch(e) { notice.textContent = e.message; return; }
  // ★ 新学期 / 撤销后：本机的星星、课次、进度、里程碑、好坏学生标记一并清空（旧数据备份在 classroom.term.backup）
  try{
    const tr_=await fetch('/api/term');const ts=await tr_.json();
    if(tr_.ok){const id=ts.year+'|'+ts.current+'|'+ts.archives.length,prev=localStorage.getItem('classroom.term.v1');
      if(prev&&prev!==id){
        localStorage.setItem('classroom.term.backup',JSON.stringify(data));
        data.classes.forEach(c=>{c.scores=(c.ids||c.roster||[]).map(()=>({star:0,warn:0,att:0}));c.hist=[];delete c.draft;delete c.lessonDate;delete c.editSession;c.lesson=0;});
        ['classroom.lesson-progress.v1','classroom.star-milestones.v1','records-student-marks','classroom.exit-card.v1'].forEach(k=>localStorage.removeItem(k));
        Object.keys(localStorage).filter(k=>k.startsWith('classroom.records.')).forEach(k=>localStorage.removeItem(k));
      }
      localStorage.setItem('classroom.term.v1',id);}
  }catch(e){}
  // Preserve any existing browser board; add a separate linked class if necessary.
  config.classes.forEach(source => {
    const classKey=value=>String(value||'').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');  // ★ 保留中文等字母，「9G4·标准版」不会和「9G4」混成一个
    let c = data.classes.find(x => classKey(x.excelClass||x.name) === classKey(source.name));
    if (!c) {
      c = {name:source.name, excelClass:source.name, roster:[],scores:[],hist:[]};
      data.classes.push(c);
    }
    c.name=source.name;c.excelClass=source.name;
    const prior = new Map((c.ids||[]).map((id,i)=>[id,c.scores[i]]));
    c.roster = source.students.map(s=>s.name);
    c.ids = source.students.map(s=>s.id);
    c.joinDates = source.students.map(s=>s.joinDate||'');
    c.fixedGroups=source.fixedGroups||[];
    c.tiers=source.tiers||[];
    c.managerId=source.managerId||'';
    c.levels=!!source.levels;  // ★ 项目组标准版：卡片底部 Excellent / Normal / Poor
    c.numbers = source.students.map((s,i)=>String(s.number||i+1));
    c.scores = c.ids.map(id=>prior.get(id)||{star:0,warn:0,att:0});
    if (!Array.isArray(c.hist)) c.hist = [];
    // User-requested one-time 9A classroom reset. Keep a recoverable local snapshot.
    const resetKey='starboard.9A.reset.20260908-2301';
    if(source.name==='9A'&&!localStorage.getItem(resetKey)) {
      localStorage.setItem(resetKey+'.backup',JSON.stringify(c));
      c.scores=c.roster.map(()=>({star:0,warn:0,att:0}));c.hist=[];
      delete c.draft;delete c.lessonDate;c.lesson=0;
      localStorage.setItem(resetKey,'done');
    }
    // User-requested one-time 9A reset on 2026-09-09. Keep the previous board recoverable.
    const resetKey0909='starboard.9A.reset.20260909-0004';
    if(source.name==='9A'&&!localStorage.getItem(resetKey0909)) {
      localStorage.setItem(resetKey0909+'.backup',JSON.stringify(c));
      c.scores=c.roster.map(()=>({star:0,warn:0,att:0}));c.hist=[];
      delete c.draft;delete c.lessonDate;c.lesson=2;
      localStorage.setItem(resetKey0909,'done');
    }
  });
  // ★ 线上版：服务器上已经没有的班（删除、撤销新学期等）从本机列表里去掉
  if(window.kt){const names=new Set(config.classes.map(x=>x.name)),activeName=data.classes[data.active]?.excelClass;
    data.classes=data.classes.filter(c=>names.has(c.excelClass||c.name));const k=data.classes.findIndex(c=>c.excelClass===activeName);data.active=k>=0?k:0;}
  if (!data.classes.length) {
    editingNew=true;
    $('delCls').style.display='none';
    $('clearWrap').style.display='none';
    $('cancel').style.display='none';
    show('setup');
    window.classroomConnection={token:config.token};
    window.dispatchEvent(new Event('classroom-ready'));
    notice.textContent='尚无班级，请先导入名单并新建班级';
    return;
  }
  const defaultClass = data.classes.findIndex(x=>/^9(?:g|\/)4$/i.test(x.excelClass||''));
  if (defaultClass >= 0) data.active = defaultClass;
  else if (!cur()?.excelClass) data.active = data.classes.findIndex(x=>x.excelClass);
  save(); show('board'); render(); $('guide').style.display='none';
  notice.textContent = '斑斓课堂线上版 · 记录自动保存到云端 · 学期记录中可录入成绩和查看报告　｜　v0.25.9-online';
  const oldFinish = $('finish').onclick;
  $('finish').textContent = window.classroomText?.('saveExcel') || '保存';
  const reviseButton=document.createElement('button');
  reviseButton.id='reviseSavedLesson';reviseButton.textContent=window.classroomText?.('editRecord') || '改记录';
  reviseButton.style.cssText='white-space:nowrap;flex:none';
  // The lesson selector now owns record loading; no separate edit button.
  const lessonGate=document.createElement('div');
  lessonGate.id='lessonGate';
  lessonGate.style.cssText='display:none';
  lessonGate.innerHTML=`<strong id="lessonGateTitle">开始前请选择</strong>
    <input type="date" id="startLessonDate" aria-label="本节课日期">
    <select id="startLessonNumber" aria-label="本节课课次"></select>
    <button class="primary" id="startLesson">开始查考勤</button>
    <span id="lessonGateMessage" role="status" style="color:#825219"></span>`;
  $('attendance-summary').before(lessonGate);
  $('startLessonNumber').add(new Option('选择周次/课次',''));
  for(let i=0;i<24;i++) $('startLessonNumber').add(new Option(`第 ${Math.floor(i/2)+1} 周 · 第 ${i%2+1} 节`,i));
  $('classSel').after($('startLessonDate'),$('startLessonNumber'));
  document.querySelector('.bar .lbl')?.remove();
  document.querySelector('.bar .hint')?.remove();
  const topSelectorStyle='box-sizing:border-box;height:36px;flex:none;margin:0;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font-family:inherit;font-size:14px;line-height:18px;padding:7px 12px;text-align:center;text-align-last:center';
  $('classSel').style.cssText=topSelectorStyle+';width:76px;max-width:88px;font-weight:700;background:var(--ink);color:#fff;border-color:var(--ink);color-scheme:dark';
  $('startLessonDate').style.cssText=topSelectorStyle+';width:126px';
  $('startLessonNumber').style.cssText=topSelectorStyle+';width:150px';
  const termSel=document.createElement('select');termSel.id='termSel';termSel.setAttribute('aria-label','学期 Term');
  termSel.style.cssText=topSelectorStyle+';width:76px;max-width:88px;font-weight:700';
  $('classSel').after(termSel,$('startLessonNumber'),$('startLessonDate'));  // ★ 顺序：学期 → 周次 → 日期
  $('finish').style.cssText='box-sizing:border-box;height:36px;flex:none;margin:0;border-radius:8px;font-size:14px;line-height:18px;padding:7px 12px;background:var(--ink);color:#fff;border-color:var(--ink)';
  const modal = document.createElement('div'); modal.className='modal';
  modal.innerHTML = `<div class="panel" style="max-width:470px;width:94vw"><h1 id="syncTitle">保存本节课</h1>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:18px 0">
      <strong id="linkTarget" style="font-size:16px"></strong>
      <input type="date" id="lessonDate" aria-label="上课日期">
      <select id="lessonNumber" aria-label="课次"></select>
    </div>
    <p id="syncMessage" role="status" hidden style="margin:10px 0;color:#825219"></p>
    <div class="row"><button id="syncBack">取消</button><button class="primary" id="syncSave">保存</button></div>
    </div>`;
  document.body.append(modal);
  for(let i=0;i<24;i++) $('lessonNumber').add(new Option(`第 ${Math.floor(i/2)+1} 周 · 第 ${i%2+1} 节`,i));

  const reviseModal=document.createElement('div');reviseModal.className='modal';
  reviseModal.innerHTML=`<div class="panel" style="max-width:430px;width:94vw"><h1>修改课堂记录</h1>
    <div style="display:flex;gap:10px;align-items:center;margin:18px 0"><strong id="reviseClass"></strong><select id="reviseLesson" aria-label="已保存课次" style="flex:1"></select></div>
    <p id="reviseMessage" role="status" hidden style="margin:10px 0;color:#825219"></p>
    <div class="row"><button id="reviseCancel">取消</button><button class="primary" id="reviseLoad">载入记录</button></div></div>`;
  document.body.append(reviseModal);
  let activeClass, sourceScores;
  const readyLessons=new Map();
  const completedLessons=new Map();
  function localDate() {const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
  function clone(value){return JSON.parse(JSON.stringify(value));}
  function readyKey(c){return c?.excelClass||c?.name;}
  function isLessonReady(c){
    if(c?.editSession)return true;
    const ready=readyLessons.get(readyKey(c));
    return Boolean(ready&&ready.lesson===Number(c.lesson)&&ready.date===c.lessonDate);
  }
  function setLessonReady(c,ready){
    if(ready)readyLessons.set(readyKey(c),{lesson:Number(c.lesson),date:c.lessonDate});
    else readyLessons.delete(readyKey(c));
  }
  function lessonLabel(i){
    const formatter=window.classroomText?.('lessonLabel');
    return typeof formatter==='function'?formatter(Math.floor(i/2)+1,i%2+1):`第 ${Math.floor(i/2)+1} 周 · 第 ${i%2+1} 节`;
  }
  function applyLessonOptions(c){
    const done=completedLessons.get(readyKey(c))||new Set();
    for(const select of [$('startLessonNumber'),$('lessonNumber')]){
      const placeholder=[...select.options].find(option=>option.value==='');
      if(placeholder)placeholder.textContent=window.classroomText?.('chooseLesson')||'选择周次/课次';
      select.lang=uiLanguage==='ar'?'ar':uiLanguage;
      select.dir=uiLanguage==='ar'?'rtl':'ltr';
      for(const option of select.options){
        if(option.value==='')continue;
        const i=Number(option.value),completed=done.has(i);
        option.textContent=lessonLabel(i)+(completed?' · 已保存':'');
        option.disabled=false;
      }
    }
  }
  function savedState(c){return {scores:clone(c.scores),hist:clone(c.hist||[]),draft:c.draft===undefined?null:clone(c.draft),lesson:c.lesson,lessonDate:c.lessonDate,lessonReady:isLessonReady(c)};}
  function updateLessonGate(){
    const c=cur();if(!c?.excelClass)return;
    const editing=Boolean(c.editSession),ready=isLessonReady(c);
    $('startLessonDate').value=c.lessonDate||localDate();
    $('startLessonNumber').value=ready?String(Number(c.lesson||0)):'';
    $('startLessonDate').disabled=false;$('startLessonNumber').disabled=false;
    applyLessonOptions(c);
    $('grid').inert=false;
    for(const card of $('grid').children)card.inert=false;
    $('grid').style.opacity=ready?'1':'0.48';
    $('grid').dataset.lessonReady=String(ready);
    $('undo').disabled=!ready;$('resetBtn').disabled=!ready;
    $('finish').disabled=!ready;
    if(!ready&&!editing){
      $('attendance-summary').style.display='none';
    }else{
      $('attendance-summary').style.display='';
    }
  }
  const renderBoard=render;
  render=()=>{renderBoard();updateLessonGate();};
  function restoreCurrent(c){
    const state=c.editSession?.returnState;if(!state)return;
    c.scores=state.scores;c.hist=state.hist||[];c.lesson=state.lesson;c.lessonDate=state.lessonDate;
    if(state.draft===null)delete c.draft;else c.draft=state.draft;
    delete c.editSession;setLessonReady(c,state.lessonReady);save();render();setModeLabels();
  }
  function setModeLabels(){
    const editing=Boolean(cur()?.editSession);
    $('finish').textContent=({zh:attendanceStage(cur())?'保存出勤':'保存课堂表现',en:attendanceStage(cur())?'Save attendance':'Save participation',ar:attendanceStage(cur())?'حفظ الحضور':'حفظ المشاركة'})[uiLanguage]||'保存课堂表现';
    $('finish').title=$('finish').textContent; if(uiLanguage==='en')$('finish').textContent='Save';
    reviseButton.textContent=window.classroomText?.(editing?'cancelEdit':'editRecord') || (editing?'放弃修改课堂记录':'改记录');
    $('classSel').disabled=false;
    updateLessonGate();
  }
  window.applyConnectorLanguage=setModeLabels;
  async function getApi(path){
    if(window.classroomTermView&&/^\/api\/(lessons|leaderboard)\?/.test(path))path+=window.classroomTermQuery();
    const r=await fetch(path,{headers:{'X-Classroom-Token':config.token}});const result=await r.json();
    if(!r.ok)throw Error(result.error);return result;
  }
  async function refreshCompletedLessons(c,force=false){
    const key=readyKey(c);if(!key||(!force&&completedLessons.has(key))){applyLessonOptions(c);return;}
    try{
      const result=await getApi(`/api/lessons?class=${encodeURIComponent(c.excelClass)}`);
      completedLessons.set(key,new Set(result.lessons.map(item=>Number(item.lesson))));
      if(cur()===c){applyLessonOptions(c);setModeLabels();}
    }catch(e){notice.textContent=e.message;}
  }
  function buildPayload() {
    return {...notTaughtPayload(activeClass),class:activeClass.excelClass,date:$('lessonDate').value,lesson:Number($('lessonNumber').value),students:sourceScores.map((s,i)=>({id:activeClass.ids[i],star:s.star,crownAward:!!s.crownAward,notebookAward:!!s.notebookAward,warn:s.warn,att:s.att,warningNote:s.warningNote||'',note:s.note||'',level:s.level||''}))};
  }
  function attendanceStage(c){return c&&!c.editSession&&!completedLessons.get(readyKey(c))?.has(Number(c.lesson))&&!notTaughtPayload(c).notTaught;}
  function saveCurrentLesson() {
    if(!cur().excelClass) {oldFinish();return;}
    if(!isLessonReady(cur())){notice.textContent='请先选择本节课的日期和课次。';updateLessonGate();return;}
    activeClass=cur(); sourceScores=JSON.parse(JSON.stringify(activeClass.scores));
    $('linkTarget').textContent=activeClass.excelClass;
    $('lessonDate').value=activeClass.lessonDate||localDate();
    $('lessonNumber').value=activeClass.lesson||0;
    $('syncMessage').textContent='';$('syncMessage').hidden=true;
    $('syncSave').disabled=false;
    notice.textContent=activeClass.editSession?'正在更新课堂记录…':'正在保存…';
    $('finish').disabled=true;
    $('syncSave').click();
  }
  $('finish').onclick=()=>{
    if(!cur()?.excelClass){oldFinish();return;}
    if(!isLessonReady(cur())){showCenterNotice('请先选择本节课的日期和课次。',true);return;}
    if(attendanceStage(cur())){saveCurrentLesson();return;}
    if(!window.openProgressBeforeSave){showCenterNotice('课程进度尚未就绪，请稍后重试。',true);return;}
    window.openProgressBeforeSave(saveCurrentLesson);
  };
  $('syncBack').onclick=()=>{modal.style.display='none';render();};
  async function api(payload) {
    const r=await fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':config.token},body:JSON.stringify(payload)});
    const result=await r.json(); if(!r.ok) throw Error(result.error);if(!payload.preview)window.dispatchEvent(new Event('classroom-record-saved')); return result;
  }
  $('syncSave').onclick=async()=>{
    $('syncSave').disabled=true;$('syncMessage').hidden=false;$('syncMessage').textContent='正在保存…';
    const payload=buildPayload();
    payload.saveStage=attendanceStage(activeClass)?'attendance':'participation';
    activeClass.lesson=payload.lesson; activeClass.lessonDate=payload.date; save();
    try {
      const preview=await api({...payload,preview:true});
      await api({...payload,revision:preview.revision,overwrite:preview.occupied});
      const done=completedLessons.get(readyKey(activeClass))||new Set();done.add(payload.lesson);completedLessons.set(readyKey(activeClass),done);applyLessonOptions(activeClass);
      if(payload.saveStage==='attendance')setTimeout(()=>window.dispatchEvent(new CustomEvent('classroom-attendance-saved',{detail:{className:payload.class,date:payload.date,lesson:payload.lesson}})),0);
      if(payload.saveStage==='attendance'){baselines.set(activeClass,signature(activeClass));save();render();setModeLabels();notice.textContent=({zh:'出勤已保存；继续本节课，结束时保存课堂表现。',en:'Attendance saved. Continue this lesson and save participation at the end.',ar:'تم حفظ الحضور. تابع الدرس ثم احفظ المشاركة عند الانتهاء.'})[uiLanguage]||'已保存';modal.style.display='none';$('finish').disabled=false;return;}
      if(activeClass.editSession&&!activeClass.editSession.direct){
        if(activeClass.editSession.direct){baselines.set(activeClass,signature(activeClass));save();render();setModeLabels();}
        else restoreCurrent(activeClass);
        notice.textContent=`已更新 ${payload.class} 第 ${Math.floor(payload.lesson/2)+1} 周 · 第 ${payload.lesson%2+1} 节`;
      }else{
        activeClass.scores=activeClass.roster.map(()=>({star:0,warn:0,att:0}));activeClass.hist=[];
        delete activeClass.draft;delete activeClass.editSession;
        activeClass.groupAwards=[];activeClass.tierAwards={};
        activeClass.lesson=Math.min(payload.lesson+1,23);activeClass.lessonDate=localDate();
        setLessonReady(activeClass,false);
        baselines.set(activeClass,signature(activeClass));save();render();setModeLabels();
        notice.textContent=({zh:`最新出勤和课堂表现已保存到 ${payload.class}.xlsx；本节状态已清空，请选择下一课。`,en:`Attendance and participation saved to ${payload.class}.xlsx. Lesson cleared; select the next lesson.`,ar:`تم حفظ الحضور والمشاركة في ${payload.class}.xlsx ومسح حالة الحصة؛ اختر الحصة التالية.`})[uiLanguage];
      }
      modal.style.display='none';showCenterNotice(notice.textContent);
    } catch(e) {
      $('syncMessage').textContent=e.message;$('syncMessage').hidden=false;$('syncSave').disabled=false;
      $('finish').disabled=false;showCenterNotice('保存失败：'+e.message,true);
    }
  };
  modal.addEventListener('input',()=>{
    $('syncMessage').textContent='';$('syncMessage').hidden=true;
    $('syncBack').textContent='取消';$('syncSave').hidden=false;
    const p=buildPayload(); activeClass.lesson=p.lesson;activeClass.lessonDate=p.date;
    p.students.forEach((s,i)=>{activeClass.scores[i].warningNote=s.warningNote;sourceScores[i].warningNote=s.warningNote;});
    activeClass.draft={signature:JSON.stringify(sourceScores),students:p.students};save();
  });
  reviseButton.onclick=async()=>{
    const c=cur();if(!c?.excelClass)return;
    if(c.editSession){ask('确定放弃此次修改吗？',()=>restoreCurrent(c));return;}
    $('reviseClass').textContent=c.excelClass;$('reviseLesson').innerHTML='';
    $('reviseMessage').hidden=false;$('reviseMessage').textContent='正在读取…';$('reviseLoad').disabled=true;
    reviseModal.style.display='flex';
    try{
      const result=await getApi(`/api/lessons?class=${encodeURIComponent(c.excelClass)}`);
      $('reviseLesson').innerHTML=result.lessons.map(item=>{
        const label=`第 ${Math.floor(item.lesson/2)+1} 周 · 第 ${item.lesson%2+1} 节`+(item.date?` · ${item.date}`:'');
        return `<option value="${item.lesson}">${label}</option>`;
      }).join('');
      if(result.lessons.length)$('reviseLesson').selectedIndex=0;
      $('reviseMessage').textContent=result.lessons.length?'选择需要修改的课次。':'目前没有已保存的课次。';
      $('reviseLoad').disabled=!result.lessons.length;
    }catch(e){$('reviseMessage').textContent=e.message;}
  };
  $('reviseCancel').onclick=()=>{reviseModal.style.display='none';};
  $('reviseLoad').onclick=async()=>{
    const c=cur();$('reviseLoad').disabled=true;$('reviseMessage').hidden=false;$('reviseMessage').textContent='正在载入…';
    try{
      const lesson=Number($('reviseLesson').value);
      const result=await getApi(`/api/lessons?class=${encodeURIComponent(c.excelClass)}&lesson=${lesson}`);
      const byId=new Map(result.students.map(x=>[String(x.id),x]));
      if(c.ids.some(id=>!byId.has(String(id))))throw Error('Excel 名单与当前班级不一致，请重新打开应用。');
      c.editSession={lesson,returnState:savedState(c)};
      c.scores=c.ids.map(id=>{const x=byId.get(String(id));return {star:x.star,notebookAward:!!x.notebookAward,warn:x.warn,att:x.att,notTaught:String(result.header||'').includes('【未授课】'),warningNote:x.warningNote||'',note:x.note||'',level:x.level||''};});
      c.hist=[];delete c.draft;c.lesson=result.lesson;c.lessonDate=result.date||localDate();
      save();render();setModeLabels();reviseModal.style.display='none';
      notice.textContent=`正在修改 ${c.excelClass} 第 ${Math.floor(lesson/2)+1} 周 · 第 ${lesson%2+1} 节`;
    }catch(e){$('reviseMessage').textContent=e.message;$('reviseLoad').disabled=false;}
  };
  const baselines=new WeakMap();
  const signature=c=>JSON.stringify([c.lesson,c.lessonDate,c.scores]);
  let switching=false;
  function notTaughtPayload(c){
    let p={};try{p=JSON.parse(localStorage.getItem('classroom.lesson-progress.v1')||'{}')[JSON.stringify([c.excelClass||c.name,c.lessonDate,Number(c.lesson)])]||{};}catch{}
    return p.notTaught||c.scores.some(s=>s.notTaught)?{notTaught:true,lessonNote:p.lessonNote||c.editSession?.lessonNote||''}:{};
  }
  function switchDecision(){return new Promise(resolve=>{
    const shell=document.createElement('div');shell.className='modal';shell.style.display='flex';
    const panel=document.createElement('div');panel.className='panel';panel.style.maxWidth='480px';
    const title=document.createElement('h2');title.textContent='本节有未保存的修改';panel.append(title);
    for(const [text,result] of [['保存并切换','save'],['不保存并切换','discard'],['取消','cancel']]){
      const b=document.createElement('button');b.textContent=text;b.style.margin='6px';b.onclick=()=>{shell.remove();resolve(result);};panel.append(b);
    }
    shell.append(panel);document.body.append(shell);
  });}
  async function selectLessonFromTop(){
    const c=cur(),value=$('startLessonNumber').value;if(!c?.excelClass||switching)return;
    const target=Number(value);updateLessonGate();
    if(value===''||(isLessonReady(c)&&target===Number(c.lesson)))return;
    switching=true;$('startLessonNumber').disabled=true;$('startLessonDate').disabled=true;$('finish').disabled=true;$('grid').inert=true;
    try{
      const dirty=isLessonReady(c)&&(baselines.has(c)?baselines.get(c)!==signature(c):true);
      if(dirty){
        const decision=await switchDecision();if(decision==='cancel')return;
        if(decision==='save'){
          const payload={...notTaughtPayload(c),class:c.excelClass,date:c.lessonDate,lesson:Number(c.lesson),students:c.scores.map((s,i)=>({...s,id:c.ids[i]}))};
          const preview=await api({...payload,preview:true});await api({...payload,revision:preview.revision,overwrite:preview.occupied});
          baselines.set(c,signature(c));
        }
      }
      notice.textContent='正在读取所选课次…';
      const list=await getApi(`/api/lessons?class=${encodeURIComponent(c.excelClass)}`);
      completedLessons.set(readyKey(c),new Set(list.lessons.map(x=>Number(x.lesson))));
      const exists=list.lessons.some(x=>Number(x.lesson)===target);
      if(exists){
        const result=await getApi(`/api/lessons?class=${encodeURIComponent(c.excelClass)}&lesson=${target}`);
        const byId=new Map(result.students.map(x=>[String(x.id),x]));
        if(c.ids.some(id=>!byId.has(String(id))))throw Error('Excel 名单已变化，请重新打开应用。');
        const notTaught=String(result.header||'').includes('【未授课】');
        c.scores=c.ids.map(id=>{const x=byId.get(String(id));return {...x,notTaught};});
        c.lessonDate=result.date||localDate();c.editSession={direct:true,lesson:target,lessonNote:notTaught?result.header.split('【未授课】')[1]:''};
        // Recover the not-taught reason even if the browser progress cache is absent.
        if(notTaught){const key='classroom.lesson-progress.v1';let records;try{records=JSON.parse(localStorage.getItem(key)||'{}');}catch{records=null;}
          if(records){const id=JSON.stringify([c.excelClass,c.lessonDate,target]);records[id]={...records[id],className:c.excelClass,date:c.lessonDate,lesson:target,notTaught:true,lessonNote:c.editSession.lessonNote};localStorage.setItem(key,JSON.stringify(records));}}
      }else{
        c.scores=c.ids.map(()=>({att:0,star:0,warn:0}));c.lessonDate=localDate();delete c.editSession;
      }
      c.lesson=target;c.hist=[];delete c.draft;setLessonReady(c,true);save();render();setModeLabels();baselines.set(c,signature(c));
      window.dispatchEvent(new CustomEvent('classroom-lesson-opened',{detail:{exists}}));
    }catch(e){showCenterNotice('课次载入失败：'+e.message,true);}
    finally{switching=false;updateLessonGate();}
  }
  $('startLessonDate').addEventListener('change',()=>{const c=cur();if(c?.excelClass&&$('startLessonDate').value){c.lessonDate=$('startLessonDate').value;save();render();}});
  $('startLessonNumber').addEventListener('change',selectLessonFromTop);
  // ★ 学期：先选 T1/T2/T3，再选周次。旧学期只读查看；下一个学期 = 开始新学期
  let termInfo=null;
  const termText=(zh,en,ar)=>({zh,en,ar})[uiLanguage]||zh;
  async function fillTerms(){
    try{const r=await rawFetch('/api/term');termInfo=await r.json();if(!r.ok)throw Error(termInfo.error);}catch(e){termSel.hidden=true;return;}
    termSel.replaceChildren();
    ['Term 1','Term 2','Term 3'].forEach((t,i)=>{
      const short='T'+(i+1),arch=termInfo.archives.find(a=>a.term===t&&a.year===termInfo.year);let o;
      if(arch)o=new Option(short+' · '+termText('只读','view','عرض'),arch.id);
      else if(t===termInfo.current)o=new Option(short,'');
      else if(t===termInfo.next){o=new Option(short+' · '+termText('开始新学期','start','بدء'),'__new');if(!termInfo.savedLessons){o.disabled=true;o.textContent=short;}}
      else{o=new Option(short,'__later');o.disabled=true;}
      termSel.add(o);
    });
    termSel.value=window.classroomTermView?.id||'';
  }
  const lessonDirty=c=>c&&isLessonReady(c)&&(baselines.has(c)?baselines.get(c)!==signature(c):true);
  termSel.addEventListener('change',async()=>{
    const v=termSel.value,back=()=>{termSel.value=window.classroomTermView?.id||'';};
    if(v==='__new'){
      if(window.classroomTermView){back();alert('请先切回当前学期，再开始新学期。');return;}
      if(lessonDirty(cur())){back();alert('当前课次还有未保存的记录，请先保存，再开始新学期。');return;}
      back();newTermDialog();
      return;
    }
    if(!v){exitArchive();return;}
    const a=termInfo.archives.find(x=>x.id===v);if(!a){back();return;}
    if(!window.classroomTermView){
      if(lessonDirty(cur())){back();alert('当前课次还有未保存的记录，请先保存，再查看旧学期。');return;}
      localStorage.setItem(TERM_VIEW_KEY,JSON.stringify(data));
    }
    window.classroomTermView={id:a.id,label:a.label};document.body.classList.add('term-archived');
    window.classroomClearHistory?.();completedLessons.clear();
    await loadArchiveRoster();
  });
  function newTermDialog(){
    const label={'Term 2':'第二学期','Term 3':'第三学期'}[termInfo.next]||termInfo.next,now={'Term 1':'第一学期','Term 2':'第二学期'}[termInfo.current]||termInfo.current;
    const shell=document.createElement('div');shell.className='ct-term-dialog-back';
    shell.innerHTML=`<div class="ct-term-dialog" role="dialog" aria-modal="true">
      <h2>开始${label}（${termInfo.next}）</h2>
      <p class="ct-term-lead">只有在${now}已经结束、成绩都录完时才需要这样做。</p>
      <section><h3>📦 ${now}会被存档</h3><ul><li>所有班级的 Excel 和星星榜记录原样保存到「学期存档」</li><li>之后在顶部学期里选回 ${termInfo.current}，可以只读查看</li></ul></section>
      <section><h3>🧹 这些会清空</h3><ul><li>各班 Excel：课堂记录、单元测试、PBL（用原模板）</li><li>星星总积分</li><li>分组、分层、小班长、学生标记</li><li>课程进度、外出卡、第 12 周记录</li></ul></section>
      <section><h3>👥 这些会保留</h3><ul><li>名单按各班现在的学生带过去（已移出的不带，换班的按新班）</li><li>学号和 SEN 备注</li></ul></section>
      <p class="ct-term-warn">开始前请先关闭所有班级的 Excel。做错了可以在「总表 → 撤销新学期…」里恢复。</p>
      <label class="ct-term-check"><input type="checkbox"> 我确认${now}已经结束，要开始${label}</label>
      <div class="ct-term-buttons"><button type="button" class="ct-term-cancel">取消</button><button type="button" class="primary ct-term-go" disabled>开始${label}</button></div>
      <p class="ct-term-error" role="status"></p></div>`;
    const close=()=>shell.remove(),go=shell.querySelector('.ct-term-go'),err=shell.querySelector('.ct-term-error');
    shell.querySelector('input').onchange=e=>{go.disabled=!e.target.checked;};
    shell.querySelector('.ct-term-cancel').onclick=close;shell.onclick=e=>{if(e.target===shell)close();};
    go.onclick=async()=>{go.disabled=true;err.textContent='正在处理，请稍候…';
      try{const r=await rawFetch('/api/new-term',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':config.token},body:JSON.stringify({next:termInfo.next})});
        const res=await r.json();if(!r.ok)throw Error(res.error);location.reload();}
      catch(e){err.textContent='没有完成：'+e.message;go.disabled=false;}};
    document.body.append(shell);
  }
  async function loadArchiveRoster(){
    const c=cur();if(!c?.excelClass||!window.classroomTermView)return;
    try{const res=await getApi('/api/term-roster?class='+encodeURIComponent(c.excelClass)+window.classroomTermQuery());
      c.roster=res.students.map(s=>s.name);c.ids=res.students.map(s=>s.id);c.numbers=res.students.map(s=>String(s.number));c.joinDates=res.students.map(s=>s.joinDate||'');
    }catch(e){c.roster=[];c.ids=[];c.numbers=[];c.joinDates=[];showCenterNotice(e.message,true);}
    c.scores=c.ids.map(()=>({star:0,warn:0,att:0}));c.hist=[];delete c.draft;delete c.editSession;c.fixedGroups=[];c.tiers=[];c.managerId='';
    setLessonReady(c,false);render();setModeLabels();refreshCompletedLessons(c,true);
    notice.textContent=`正在查看 ${window.classroomTermView.label}（只读）· 选择周次可查看当时的点名记录 · 在学期里选回当前学期即可继续上课`;
  }
  function exitArchive(){const snap=localStorage.getItem(TERM_VIEW_KEY);if(snap)localStorage.setItem(KEY,snap);localStorage.removeItem(TERM_VIEW_KEY);location.reload();}
  fillTerms();
  $('classSel').addEventListener('change',()=>{if(window.classroomTermView)setTimeout(loadArchiveRoster,0);});
  $('classSel').addEventListener('change',()=>setTimeout(()=>{
    setModeLabels();refreshCompletedLessons(cur());
    notice.textContent=`已切换到 ${cur().excelClass||cur().name} · 各班未保存的修改仍保留，请分别保存`;
  },0));
  setModeLabels();
  applyLessonOptions(cur());
  refreshCompletedLessons(cur());
  // Linked rosters are owned by Excel; editing them here would break student identity.
  const originalEdit=$('edit')?.onclick;
  if($('edit')) $('edit').onclick=()=>{if(cur().excelClass) window.openClassroomRecords?.('roster');else originalEdit?.();};
  window.classroomConnection={token:config.token};
  window.dispatchEvent(new Event('classroom-ready'));
})().catch(error=>{
  const failure=document.createElement('div');
  failure.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99;padding:8px 14px;background:#ffe2e2;color:#8b1f1f;font-size:13px';
  failure.textContent='Excel 联动加载失败：'+error.message;
  document.body.append(failure);
});
