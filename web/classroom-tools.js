(() => {
  const APP_VERSION='v0.25.9',APP_VERSION_DATE='2026-10-02';
  const copy={
    '全班 +⭐':['全班 +🌟','All +🌟','الكل +🌟'], '完成':['完成','Done','تم'],
    '🧰 课堂工具':['🧰 课堂工具','🧰 Tools','🧰 الأدوات'],
    '🔒 锁定大屏':['🔒 锁定大屏','🔒 Lock','🔒 قفل'],
    '🔓 解锁大屏':['🔓 解锁大屏','🔓 Unlock','🔓 فتح القفل'],
    '🔒 大屏只读保护中':['🔒 大屏只读保护中','🔒 Screen is read-only','🔒 الشاشة للعرض فقط'],
    '🎵 歌曲':['🎵 歌曲','🎵 Songs','🎵 الأغاني'],
    '🌐 常用网站':['🌐 常用网站','🌐 Websites','🌐 المواقع المفضلة'],
    '✍️ 手写白板':['✍️ 手写白板','✍️ Whiteboard','✍️ السبورة'],
    '🎭 Showtime':['🎭 表演时间','🎭 Showtime','🎭 وقت العرض'],
    '⏱ 倒计时':['⏱ 倒计时','⏱ Countdown','⏱ العد التنازلي'],
    '👥 分组活动':['👥 分组活动','👥 Group activities','👥 أنشطة المجموعات'],
    '🪜 分层教学':['🪜 分层教学','🪜 Differentiated teaching','🪜 التدريس المتمايز'],
    '关闭':['关闭','Close','إغلاق'],'添加学生':['添加学生','Add student','إضافة طالب'],
    '姓名':['姓名','Name','الاسم'],'学号':['学号','Student ID','رقم الطالب'],'转入日期':['转入日期','Joining date','تاريخ الانضمام'],
    '添加':['添加','Add','إضافة'],'移出学生':['移出学生','Remove student','إزالة الطالب'],
    '确认移出':['确认移出','Confirm removal','تأكيد الإزالة'],
    '倒计时':['倒计时','Countdown','العد التنازلي'],'开始':['开始','Start','ابدأ'],
    '暂停 / 继续':['暂停 / 继续','Pause / Resume','إيقاف مؤقت / متابعة'],
    '重置':['重置','Reset','ضبط'],'自定义分钟':['自定义分钟','Custom minutes','دقائق مخصصة'],
    '时间到 · 点击关闭':['时间到 · 点击关闭','Time is up · Click to dismiss','انتهى الوقت · انقر للإغلاق'],
    '手写白板':['手写白板','Whiteboard','السبورة'],'画笔颜色':['画笔颜色','Pen color','لون القلم'],
    '画笔粗细':['画笔粗细','Pen width','سُمك القلم'],'橡皮':['橡皮','Eraser','ممحاة'],
    '切回画笔':['切回画笔','Switch to pen','العودة إلى القلم'],'撤销':['撤销','Undo','تراجع'],
    '清空':['清空','Clear','مسح'],'清空当前板书？':['清空当前板书？','Clear this whiteboard?','هل تريد مسح السبورة؟'],
    '分组':['分组','Groups','المجموعات'],'按组数':['按组数','Number of groups','عدد المجموعات'],
    '按每组人数':['按每组人数','Students per group','عدد الطلاب في المجموعة'],
    '分组数量':['分组数量','Group size/count','حجم / عدد المجموعات'],
    '本组 +⭐':['本组 +⭐','Group +⭐','المجموعة +⭐'],
    '随机分组':['随机分组','Random groups','مجموعات عشوائية'],
    '保存为固定分组':['保存为固定分组','Save fixed groups','حفظ مجموعات ثابتة'],
    '固定分组已保存':['固定分组已保存','Fixed groups saved','تم حفظ المجموعات'],
    '使用固定分组':['使用固定分组','Load fixed groups','استخدام المجموعات الثابتة'],
    '退出分组':['退出分组','Exit groups','الخروج من المجموعات'],
    '重新分组':['重新分组','Regroup','إعادة التجميع'],
    '重新分层':['重新分层','Reset tiers','إعادة تنظيم المستويات'],
    '自定义人数':['自定义人数','Custom size','عدد مخصص'],
    '开始分组':['开始分组','Start grouping','ابدأ التقسيم'],
    '选择小组头像':['选择小组头像','Choose group avatar','اختر صورة المجموعة'],
    '调整分层':['调整分层','Adjust tiers','تعديل المستويات'],
    '退出分层':['退出分层','Exit tiers','الخروج من المستويات'],
    '完成设置':['完成设置','Start tiers','بدء المستويات'],
    '点击层级标题可移动已选择的学生':['点击层级标题可移动已选择的学生','Select students, then click a tier heading to move them','حدد الطلاب ثم انقر عنوان المستوى لنقلهم'],
    '选择':['选择','Select','اختيار'],
    '恢复全班总览':['恢复全班总览','Show whole class','عرض الصف كاملاً'],
    '放大到大卡片':['放大到大卡片','Enlarge cards','تكبير البطاقات']
  };
  const langIndex=()=>({zh:0,en:1,ar:2}[typeof uiLanguage==='undefined'?'zh':uiLanguage]||0);
  function tr(s){const key=s.trim(),i=langIndex();if(copy[key])return s.replace(key,copy[key][i]);let m;
    if(m=key.match(/^第 (\d+) 组$/))return ['第 '+m[1]+' 组','Group '+m[1],'المجموعة '+m[1]][i];
    if(m=key.match(/^(\d+) 分钟$/))return [key,m[1]+' min',m[1]+' دقائق'][i];
    if(m=key.match(/^移出 (.+)？该学生及全部记录将放到 Excel 最底部，标注“已移出”。正在记录的本节表现也会一并保存。$/))return [key,'Remove '+m[1]+'? All records will remain at the bottom of Excel, marked as removed. Current lesson records will also be saved.','إزالة '+m[1]+'؟ ستبقى جميع السجلات أسفل Excel مع علامة الإزالة، وسيتم حفظ سجلات الحصة الحالية أيضاً.'][i];
    if(m=key.match(/^移出 (.+)$/))return [key,'Remove '+m[1],'إزالة '+m[1]][i];return s;
  }
  const translated=new WeakMap();
  function translateTools(){for(const root of document.querySelectorAll('.ct-bar,.ct-mode-bar,.ct-dialog,.ct-add,.ct-group-badge,.ct-remove,.ct-alarm')){
    root.dir=langIndex()===2?'rtl':'ltr';const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
    while(node=walker.nextNode()){let old=translated.get(node);if(!old||node.nodeValue!==old.output)old={source:node.nodeValue};const output=tr(old.source);if(node.nodeValue!==output)node.nodeValue=output;translated.set(node,{source:old.source,output});}
    for(const el of [root,...root.querySelectorAll('[aria-label],[title]')])for(const attr of ['aria-label','title']){if(!el.hasAttribute(attr))continue;const saved='ctSource'+attr.replace('-','');let original=el.dataset[saved];if(!original||el.getAttribute(attr)!==tr(original))original=el.getAttribute(attr);el.dataset[saved]=original;const value=tr(original);if(el.getAttribute(attr)!==value)el.setAttribute(attr,value);}
  } all.textContent=tr('全班 +⭐');all.removeAttribute('aria-pressed');zoom.title=tr(large?'恢复全班总览':'放大到大卡片');}
  const grid=document.getElementById('grid');let editing=false,large=true,suppressClick=false,homeGroupMode=false,homeTierMode=false,groupTransitionRects=null,selectedTierStudents=new Set();
  const button=(label,fn,parent)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent?.append(b);return b;};
  function dialog(title){const shell=document.createElement('div');shell.className='ct-dialog';const panel=document.createElement('div');panel.className='ct-panel';const h=document.createElement('h2');h.textContent=title;panel.append(h);shell.append(panel);document.body.append(shell);const close=()=>shell.remove();button('关闭',close,panel);shell.addEventListener('keydown',e=>{if(e.key==='Escape')close();});return {shell,panel,close};}
  const bar=document.createElement('div');bar.className='ct-bar';document.querySelector('#board .bar').append(bar);
  Object.assign(copy,{'📍 课程进度':['📍 课程进度','📍 Progress','📍 التقدم']});
  const progressText=(zh,en,ar)=>[zh,en,ar][langIndex()];
  const progressKey='classroom.lesson-progress.v1';
  function readProgress(){const raw=localStorage.getItem(progressKey);return raw?JSON.parse(raw):{};}
  async function progressApi(records){
    const response=await fetch('/api/progress',{method:records?'POST':'GET',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},...(records?{body:JSON.stringify({records})}:{})});
    const result=await response.json();if(!response.ok)throw Error(result.error||'课程进度读取失败');return result;
  }
  let progressLoading=null;
  function loadProgress(){
    if(!window.classroomConnection)return Promise.resolve();
    if(progressLoading)return progressLoading;
    progressLoading=(async()=>{
      const remote=await progressApi(),local=readProgress();
      const pending=Object.entries(local).filter(([id,p])=>!remote[id]||String(p.updatedAt||'')>String(remote[id].updatedAt||'')).map(([,p])=>p);
      let merged=remote;for(const entry of pending)merged=await progressApi([entry]);
      localStorage.setItem(progressKey,JSON.stringify(merged));updateProgressSummary();
    })().finally(()=>{progressLoading=null;});return progressLoading;
  }
  function progressContext(){const c=cur();return {className:c?.excelClass||c?.name||'',date:c?.lessonDate||'',lesson:Number(c?.lesson||0)};}
  function progressId(c){return JSON.stringify([c.className,c.date,c.lesson]);}
  function priorProgress(data,c){return Object.values(data).filter(p=>p.className===c.className&&(p.date<c.date||(p.date===c.date&&p.lesson<c.lesson))).sort((a,b)=>b.date.localeCompare(a.date)||b.lesson-a.lesson)[0];}
  const progressSummary=document.createElement('div');progressSummary.className='ct-progress-summary';document.querySelector('#board .bar').after(progressSummary);
  function updateProgressSummary(){try{const c=progressContext(),records=readProgress(),current=records[progressId(c)];const excluded=current?.notTaught||cur()?.scores.some(s=>s.notTaught);const text=excluded?`本节未授课｜原因：${current?.lessonNote||cur()?.editSession?.lessonNote||'未填写'}\n考勤正常记录，仅供补录平台；本节不计入考勤率及参与分。`:'';progressSummary.style.cssText=excluded?'background:#fff1ce;color:#774600;border-bottom:2px solid #d49a32;white-space:pre-wrap;font-size:15px;font-weight:650;padding:10px 16px':'';if(progressSummary.textContent!==text)progressSummary.textContent=text;progressSummary.hidden=!text;}catch{progressSummary.textContent=progressText('课程进度暂时无法读取','Cannot read lesson progress','تعذر قراءة تقدم الدرس');progressSummary.hidden=false;}}
  async function progressPopup(onSave){
    try{await loadProgress();}catch(error){alert('课程进度无法读取：'+error.message);return;}
    onSave=typeof onSave==='function'?onSave:null;
    const c=progressContext(),d=dialog(tr('📍 课程进度'));d.panel.classList.add('ct-progress-panel');
    const header=document.createElement('div');header.className='ct-progress-header';header.append(d.panel.querySelector('h2'),d.panel.querySelector('button'));d.panel.prepend(header);
    const meta=document.createElement('p');meta.className='ct-progress-meta';meta.textContent=`${c.className} · ${c.date} · ${progressText(`第 ${Math.floor(c.lesson/2)+1} 周 · 第 ${c.lesson%2+1} 节`,`Week ${Math.floor(c.lesson/2)+1} · Lesson ${c.lesson%2+1}`,`الأسبوع ${Math.floor(c.lesson/2)+1} · الحصة ${c.lesson%2+1}`)}`;d.panel.append(meta);
    const message=document.createElement('p');message.setAttribute('role','status');
    let data;try{data=readProgress();}catch{message.textContent=progressText('记录读取失败，未覆盖原数据','Cannot read records; data kept unchanged','تعذر قراءة السجلات؛ لم تتغير البيانات');d.panel.append(message);return;}
    if(!c.className||!c.date){message.textContent=progressText('请先选择班级并开始本节课','Select a class and start the lesson first','اختر الصف وابدأ الحصة أولاً');d.panel.append(message);return;}
    const id=progressId(c),existing=data[id]||{},prior=priorProgress(data,c);
    const last=document.createElement('p');last.className='ct-progress-prior';last.textContent=prior?`${progressText('上次课程进度','Previous lesson progress','تقدم الحصة السابقة')} (${prior.date})：${prior.notTaught?progressText('未授课：','Not taught: ','لم تُدرّس: ')+(prior.lessonNote||'—'):prior.learned||'—'}`:progressText('暂无上次进度','No previous progress','لا يوجد تقدم سابق');d.panel.append(last);
    function field(title,value){const label=document.createElement('label');label.textContent=title;const input=document.createElement('textarea');input.rows=3;input.maxLength=4000;input.value=value||'';label.append(input);d.panel.append(label);return input;}
    const learned=field(progressText('本节学了什么','What we learned','ما تعلمناه في الحصة'),existing.learned);
    const statusLabel=document.createElement('label'),notTaught=document.createElement('input');notTaught.type='checkbox';notTaught.checked=!!existing.notTaught;notTaught.disabled=!!existing.notTaught;statusLabel.append(notTaught,document.createTextNode(progressText('本节未授课（排除考勤和参与分）','Not taught (exclude attendance and participation)','لم تُدرّس الحصة (استبعاد الحضور والمشاركة)')));d.panel.append(statusLabel);
    const lessonNote=field(progressText('本节课备注／占课原因','Lesson note / reason','ملاحظة الحصة / السبب'),existing.lessonNote);lessonNote.maxLength=1000;
    statusLabel.className='ct-progress-not-taught';d.panel.insertBefore(statusLabel,last);
    statusLabel.after(lessonNote.parentElement);
    const highlightStatus=()=>{statusLabel.classList.toggle('is-selected',notTaught.checked);lessonNote.parentElement.style.display=notTaught.checked?'':'none';learned.parentElement.style.display=notTaught.checked?'none':'';};notTaught.addEventListener('change',highlightStatus);highlightStatus();
    const saveProgress=button(progressText('保存进度','Save progress','حفظ التقدم'),async()=>{saveProgress.disabled=true;try{
      if(progressId(progressContext())!==id)throw Error(progressText('课次已改变，请重新打开课程进度','Lesson changed; reopen progress','تغيرت الحصة؛ أعد فتح التقدم'));
      if(!notTaught.checked&&!learned.value.trim()){learned.focus();throw Error(progressText('请填写本节学了什么','Enter what was learned this lesson','أدخل ما تم تعلمه في الحصة'));}
      if(notTaught.checked){
        if(!lessonNote.value.trim())throw Error(progressText('请填写占课原因','Enter a reason','أدخل السبب'));
        if(!await window.niceConfirm(progressText('确认本节未授课？保留学生实际考勤，供补录平台；本节不计考勤率和参与分，清除本节星星及警告。已有记录会先备份。','Mark as not taught? Keep attendance for ministry entry, exclude this lesson from statistics and clear classroom rewards and warnings. A backup will be kept.','تأكيد عدم تدريس الحصة؟ يُحفظ الحضور ويُستبعد الدرس من الإحصاءات.')))return;
        const current=cur();if((current.excelClass||current.name)!==c.className||Number(current.lesson)!==c.lesson||current.lessonDate!==c.date)throw Error('课次已改变，请重新打开课程进度');
        const payload={class:c.className,date:c.date,lesson:c.lesson,notTaught:true,lessonNote:lessonNote.value.trim(),students:current.ids.map((id,i)=>({id,att:current.scores[i].att,star:0,warn:0,note:current.scores[i].note||''}))};
        const post=async body=>{const response=await fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw Error(result.error);return result;};
        if(!onSave){const preview=await post({...payload,preview:true});await post({...payload,revision:preview.revision,overwrite:true});}
        current.scores=current.scores.map(s=>({...s,star:0,warn:0,notebookAward:false,warningNote:'',notTaught:true}));current.hist=[];save();render();notTaught.disabled=true;
      }
      const latest=readProgress();latest[id]={...latest[id],...c,learned:learned.value.trim(),notTaught:notTaught.checked,lessonNote:lessonNote.value.trim(),updatedAt:new Date().toISOString()};
      const persisted=await progressApi([latest[id]]);localStorage.setItem(progressKey,JSON.stringify(persisted));message.textContent=progressText('已保存','Saved','تم الحفظ');updateProgressSummary();
      if(onSave){d.close();onSave();}
    }catch(error){message.textContent=error.message||progressText('保存失败，请保留内容后重试','Save failed; keep your text and retry','فشل الحفظ؛ احتفظ بالنص وأعد المحاولة');}finally{saveProgress.disabled=false;}},d.panel);
    const footer=document.createElement('div');footer.className='ct-progress-footer';saveProgress.classList.add('ct-progress-save');footer.append(message,saveProgress);d.panel.append(footer);
    if(onSave)saveProgress.textContent=progressText('保存进度并保存','Save progress and Excel','حفظ التقدم وExcel');
  }
  window.openProgressBeforeSave=progressPopup;
  let progressReminderClass='',progressReminder=null;
  async function showClassProgressReminder(manual=false,opened=null){
    if(grid.dataset.lessonReady!=='true'){
      if(manual)alert(progressText('请先选择周次／课次','Select the week and lesson first','اختر الأسبوع والحصة أولاً'));
      return;
    }
    const requested=progressId(progressContext());
    let loadError=false;try{await loadProgress();}catch(error){console.error('Lesson progress:',error);loadError=true;}
    const c=cur(),key=c?.excelClass||c?.name,context=progressId(progressContext());if(!key||context!==requested||grid.dataset.lessonReady!=='true'||(!manual&&!opened&&context===progressReminderClass))return;
    progressReminder?.close();progressReminder=null;
    let entries=[];try{if(!loadError)entries=Object.values(readProgress()).filter(p=>p.className===key&&(p.learned?.trim()||p.lessonNote?.trim())).sort((a,b)=>String(b.date).localeCompare(String(a.date))||Number(b.lesson)-Number(a.lesson));}catch{loadError=true;}
    progressReminderClass=context;
    const latest=entries[0],d=dialog(progressText('📍 课程进度','📍 Progress','📍 التقدم'));progressReminder=d;
    d.panel.classList.add('ct-progress-panel');
    d.panel.querySelector('button').remove();
    const header=document.createElement('div');header.className='ct-progress-header ct-progress-reminder-header';header.append(d.panel.querySelector('h2'));d.panel.prepend(header);
    if(opened){
      const status=document.createElement('p');status.className='ct-progress-prior';status.style.color='#24623d';status.style.fontWeight='700';
      status.textContent=opened.attendanceSaved?progressText('✓ 出勤已保存；继续本节课，结束时保存课堂表现。','✓ Attendance saved. Continue this lesson and save participation at the end.','✓ تم حفظ الحضور. تابع الحصة ثم احفظ المشاركة في النهاية.'):opened.exists?progressText('✓ 已载入记录，可以直接修改','✓ Record loaded, ready to edit','✓ تم تحميل السجل ويمكن تعديله'):progressText('✓ 本节尚无记录，已开始新课','✓ No saved record; new lesson started','✓ بدأت حصة جديدة بدون سجل سابق');
      status.style.background='none';status.style.padding='0';status.style.fontSize='15px';
      status.className='ct-progress-load-status';header.append(status);
    }
    const selected=progressContext(),sameLesson=latest&&progressId(latest)===progressId(selected);
    if(latest){
    const saved=document.createElement('section');saved.className='ct-progress-saved-card';d.panel.append(saved);
    const section=document.createElement('h3');section.className='ct-progress-saved-heading';
    const metaText=`${key} · ${latest.date} · ${progressText(`第 ${Math.floor(latest.lesson/2)+1} 周 · 第 ${latest.lesson%2+1} 节`,`Week ${Math.floor(latest.lesson/2)+1} · Lesson ${latest.lesson%2+1}`,`الأسبوع ${Math.floor(latest.lesson/2)+1} · الحصة ${latest.lesson%2+1}`)}`;
    if(sameLesson)section.textContent=progressText('本节已保存的学习内容','Saved content for this lesson','المحتوى المحفوظ لهذه الحصة');
    else{section.append(document.createTextNode(progressText('上次课：','Previous lesson: ','الحصة السابقة: ')));const strong=document.createElement('strong');strong.textContent=metaText;section.append(strong);}saved.append(section);
    const body=document.createElement('p');body.className='ct-progress-prior';body.style.fontSize='20px';body.textContent=latest.notTaught?progressText('未授课，原因：','Not taught. Reason: ','لم تُدرّس. السبب: ')+(latest.lessonNote||'—'):latest.learned;
    saved.append(body);
    if(latest.notTaught){const taught=entries.find(p=>!p.notTaught&&p.learned?.trim());if(taught){const previous=document.createElement('p');previous.className='ct-progress-prior';previous.textContent=progressText('最近一次学到：','Last taught content: ','آخر محتوى تم تدريسه: ')+taught.learned;saved.append(previous);}}
    }else{const empty=document.createElement('p');empty.className='ct-progress-prior';empty.textContent=loadError?progressText('课程进度暂时无法读取，请稍后从顶栏重试','Progress unavailable; retry from the toolbar','تعذر تحميل التقدم؛ أعد المحاولة من شريط الأدوات'):progressText('暂无上次课程进度','No previous lesson progress','لا يوجد تقدم سابق');d.panel.append(empty);}
    const footer=document.createElement('div');footer.className='ct-progress-footer';footer.style.justifyContent='flex-end';
    button(progressText('知道了，开始上课','Got it, start class','حسنًا، ابدأ الحصة'),d.close,footer).classList.add('ct-progress-save');d.panel.append(footer);
  }
  addEventListener('classroom-attendance-saved',event=>{
    if(progressId(event.detail)!==progressId(progressContext()))return;
    showClassProgressReminder(false,{attendanceSaved:true});
  });
  const progressButton=button('📍 课程进度',()=>showClassProgressReminder(true),bar);
  const exitPassKey='classroom.exit-card.v1';
  const exitDestinations=[
    {id:'toilet',icon:'🚻',labels:['上厕所','Toilet','الحمام']},
    {id:'nurse',icon:'🏥',labels:['看医生','See a doctor','زيارة الطبيب']},
    {id:'admin',icon:'🏢',labels:['去行政','Administration','الإدارة']},
    {id:'teacher',icon:'👩‍🏫',labels:['找老师','See a teacher','مقابلة معلم']}
  ];
  const readExitPass=()=>{try{const value=JSON.parse(localStorage.getItem(exitPassKey)||'{}');return {active:value.active||null,history:Array.isArray(value.history)?value.history:[]};}catch{return {active:null,history:[]};}};
  const writeExitPass=value=>localStorage.setItem(exitPassKey,JSON.stringify(value));
  async function persistExitPass(value){writeExitPass(value);paintExitPass();if(!window.classroomConnection)return;try{const response=await fetch('/api/exit-card',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify(value)});if(!response.ok)throw Error((await response.json()).error||'Save failed');}catch(error){console.warn('Exit Card save failed',error);}}
  async function loadExitPass(){if(!window.classroomConnection)return;try{const response=await fetch('/api/exit-card',{headers:{'X-Classroom-Token':window.classroomConnection.token}}),value=await response.json();if(!response.ok)throw Error(value.error);writeExitPass(value);paintExitPass();}catch(error){console.warn('Exit Card load failed',error);paintExitPass();}}
  const exitDuration=started=>{const seconds=Math.max(0,Math.floor((Date.now()-Number(started||Date.now()))/1000)),minutes=Math.floor(seconds/60),rest=seconds%60;return minutes?`${minutes}:${String(rest).padStart(2,'0')}`:`0:${String(rest).padStart(2,'0')}`;};
  const exitDestination=active=>exitDestinations.find(item=>item.id===active?.destination)||exitDestinations[0];
  const exitDateTime=value=>new Date(value).toLocaleString([], {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  const exitFloat=document.createElement('button');exitFloat.type='button';exitFloat.hidden=true;exitFloat.style.cssText='position:fixed;right:18px;bottom:18px;z-index:900;width:min(340px,calc(100vw - 36px));padding:14px 18px;border:2px solid #b88b28;border-radius:14px;background:#fff9e8;color:#263447;box-shadow:0 5px 22px #0003;text-align:start;white-space:pre-line;font-size:15px;line-height:1.6;cursor:pointer';exitFloat.onclick=()=>exitPassPopup();document.body.append(exitFloat);
  function paintExitPass(){
    const state=readExitPass(),active=state.active,c=cur(),language=langIndex();
    exitFloat.hidden=true;
    const nativeExit=window.webkit?.messageHandlers?.exitCard;if(nativeExit){const history=state.history.slice(0,5).map(entry=>{const dest=exitDestination(entry);return `${entry.studentName}\n${entry.className} · ${dest.icon} ${dest.labels[language]}\n${exitDateTime(entry.outAt)} → ${exitDateTime(entry.backAt)}`;}).join('\n\n');nativeExit.postMessage(active?{active:true,outAt:active.outAt,name:active.studentName,reason:exitDestination(active).icon+' '+exitDestination(active).labels[language],started:['出发：','Left at: ','وقت الخروج: '][language]+exitDateTime(active.outAt),returned:['已回来','Returned','عاد'][language],historyTitle:['最近归还记录','Recent returns','أحدث حالات الإرجاع'][language],history:history||['暂无归还记录','No returned passes yet','لا توجد سجلات إرجاع'][language],rtl:language===2}:{active:false});}
    if(active&&!document.querySelector('.ct-exit-pass-panel'))exitPassPopup();
    const livePanel=document.querySelector('.ct-exit-pass-panel');if(active&&livePanel?.querySelector('.ct-exit-pass-current')){livePanel.dir=language===2?'rtl':'ltr';livePanel.lang=['zh','en','ar'][language];const status=livePanel.querySelector('.ct-exit-pass-current'),destination=exitDestination(active);status.querySelector('span').textContent=`${destination.icon} ${destination.labels[language]}`;status.querySelector('b').textContent=exitDuration(active.outAt);status.querySelector('b').title=['已离开时长','Time out','مدة الخروج'][language];status.querySelector('small').textContent=['出发：','Left at: ','وقت الخروج: '][language]+exitDateTime(active.outAt);livePanel.querySelector('.ct-exit-pass-return').textContent=['已回来','Returned','عاد'][language];const summary=livePanel.querySelector('summary');if(summary)summary.textContent=['最近归还记录','Recent returns','أحدث حالات الإرجاع'][language];livePanel.querySelectorAll('.ct-exit-pass-history>div').forEach((row,i)=>{const entry=state.history[i];if(!entry)return;const dest=exitDestination(entry),start=new Date(entry.outAt),end=new Date(entry.backAt),time=v=>v.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});row.textContent=`${entry.studentName}\n${entry.className} · ${dest.icon} ${dest.labels[language]}\n${start.toLocaleDateString()} · ${time(start)}–${start.toDateString()===end.toDateString()?time(end):exitDateTime(entry.backAt)}`;});}
    exitPassButton.classList.toggle('ct-exit-pass-active',Boolean(active));
    exitPassButton.textContent=['🎫 外出卡','🎫 Exit','🎫 خروج'][language];
    exitPassButton.title=active?[`正在使用：${active.studentName}`,`In use: ${active.studentName}`,`قيد الاستخدام: ${active.studentName}`][language]:['外出卡空闲','Exit Card available','بطاقة الخروج متاحة'][language];
    const cards=[...grid.querySelectorAll('.stu:not(.ct-add)')];
    cards.forEach((card,index)=>{card.querySelector('.ct-exit-pass-tag')?.remove();card.classList.remove('ct-exit-pass-holder');const id=String(card.dataset.studentId||c?.ids?.[index]||'');if(!active||active.className!==(c?.excelClass||c?.name)||String(active.studentId)!==id)return;card.classList.add('ct-exit-pass-holder');const destination=exitDestination(active),tag=button(`${destination.icon} ${destination.labels[language]} · ${exitDuration(active.outAt)}`,event=>{event.stopPropagation();exitPassPopup();},card);tag.className='ct-exit-pass-tag';});
  }
  function exitPassPopup(){
    if(document.querySelector('.ct-exit-pass-panel'))return;
    const state=readExitPass(),active=state.active,language=langIndex(),title=['🎫 外出卡','🎫 Exit','🎫 خروج'][language],d=dialog(title);d.panel.classList.add('ct-exit-pass-panel');const closeButton=d.panel.querySelector(':scope > button');closeButton.className='ct-popup-close';closeButton.textContent='×';closeButton.setAttribute('aria-label',['关闭','Close','إغلاق'][language]);
    if(active){
      d.shell.style.cssText='position:fixed;inset:auto 18px 18px auto;width:min(360px,calc(100vw - 36px));height:auto;background:transparent;z-index:900;display:block';d.panel.style.cssText='box-sizing:border-box;width:100%;max-width:none;max-height:70vh;overflow:auto;margin:0;padding:16px;border:2px solid #b88b28;border-radius:14px;background:#fff9e8;box-shadow:0 5px 22px #0003;font-size:14px';d.panel.querySelector('h2').style.cssText='font-size:18px;margin:0 0 10px';closeButton.hidden=true;
      const compact=document.createElement('style');compact.textContent='.ct-exit-pass-panel .ct-exit-pass-current{padding:10px;background:transparent;border:0;text-align:start}.ct-exit-pass-panel .ct-exit-pass-current strong{font-size:17px}.ct-exit-pass-panel .ct-exit-pass-current b{font-size:20px}.ct-exit-pass-panel .ct-exit-pass-return{font-size:14px;padding:10px}.ct-exit-pass-history>div{font-size:13px;line-height:1.5;white-space:pre-line;padding:10px;margin-top:8px}.ct-exit-pass-panel summary{font-size:14px}';d.panel.append(compact);
      const destination=exitDestination(active),status=document.createElement('div');status.className='ct-exit-pass-current';status.innerHTML=`<small></small><strong></strong><span></span><b></b>`;status.querySelector('small').textContent=active.className;status.querySelector('strong').textContent=active.studentName;status.querySelector('span').textContent=`${destination.icon} ${destination.labels[language]}`;const timer=status.querySelector('b'),tick=()=>{timer.textContent=exitDuration(active.outAt);};tick();const interval=setInterval(tick,1000);d.panel.append(status);const close=d.close;d.close=()=>{clearInterval(interval);close();};d.panel.querySelector(':scope > button').onclick=d.close;
      const returned=button(['✓ 学生已回来，归还外出卡','✓ Student returned — receive card','✓ عاد الطالب — استلام البطاقة'][language],()=>{const latest=readExitPass();if(!latest.active)return d.close();latest.history.unshift({...latest.active,backAt:Date.now()});latest.history=latest.history.slice(0,100);latest.active=null;persistExitPass(latest);d.close();},d.panel);returned.className='ct-exit-pass-return';
    }else{
      const c=cur(),available=(c?.ids||[]).map((id,index)=>({id,name:c.roster[index],score:c.scores[index]})).filter(item=>[0,2].includes(item.score?.att)&&!item.score?.notTaught),hint=document.createElement('p');hint.textContent=['每次只能一名学生使用；归还后才能交给下一名。','Only one student may use the card. It must be returned before the next student leaves.','يسمح لطالب واحد فقط باستخدام البطاقة، ويجب إعادتها قبل خروج الطالب التالي.'][language];d.panel.append(hint);
      hint.remove();
      if(!available.length){const empty=document.createElement('p');empty.textContent=['当前没有可选择的出勤学生。','No present student is available.','لا يوجد طالب حاضر متاح.'][language];d.panel.append(empty);return;}
      d.panel.classList.add('ct-exit-pass-idle');
      const studentLabel=document.createElement('label');studentLabel.textContent=['选择学生','Select student','اختر الطالب'][language];const student=document.createElement('select');available.forEach(item=>student.add(new Option(item.name,item.id)));studentLabel.append(student);d.panel.append(studentLabel);
      const destinationLabel=document.createElement('label');destinationLabel.textContent=['去向','Destination','الوجهة'][language];const destination=document.createElement('select');exitDestinations.forEach(item=>destination.add(new Option(`${item.icon} ${item.labels[language]}`,item.id)));destinationLabel.append(destination);d.panel.append(destinationLabel);
      const assign=button(['交出外出卡','Give Exit Card','تسليم بطاقة الخروج'][language],()=>{const latest=readExitPass();if(latest.active){d.close();paintExitPass();exitPassPopup();return;}const chosen=available.find(item=>String(item.id)===String(student.value));latest.active={className:c.excelClass||c.name,studentId:student.value,studentName:chosen?.name||student.options[student.selectedIndex].text,destination:destination.value,outAt:Date.now()};persistExitPass(latest);d.close();},d.panel);assign.className='ct-exit-pass-assign';
    }
    if(active){const started=document.createElement('small');started.textContent=['出发：','Left at: ','وقت الخروج: '][language]+exitDateTime(active.outAt);d.panel.querySelector('.ct-exit-pass-current').append(started);
      d.panel.querySelector('h2').remove();d.panel.querySelector('.ct-exit-pass-current > small').remove();d.panel.querySelector('.ct-exit-pass-return').textContent=['已回来','Returned','عاد'][language];
      const handle=d.panel.querySelector('.ct-exit-pass-current');handle.style.cursor='move';handle.style.touchAction='none';handle.title=['拖动移动浮窗','Drag to move','اسحب للتحريك'][language];
      d.panel.classList.add('ct-exit-compact');d.panel.dir=language===2?'rtl':'ltr';handle.querySelector('b').textContent=exitDuration(active.outAt);
      if(window.webkit?.messageHandlers?.exitCard)d.shell.style.display='none';
      handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();const rect=d.shell.getBoundingClientRect(),dx=e.clientX-rect.left,dy=e.clientY-rect.top;handle.setPointerCapture(e.pointerId);const move=event=>{const box=d.shell.getBoundingClientRect();d.shell.style.right='auto';d.shell.style.bottom='auto';d.shell.style.left=Math.max(0,Math.min(innerWidth-box.width,event.clientX-dx))+'px';d.shell.style.top=Math.max(0,Math.min(innerHeight-box.height,event.clientY-dy))+'px';};const stop=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop);};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop);});
    }
    const history=state.history.slice(0,5);if(history.length){const details=document.createElement('details'),heading=document.createElement('summary');heading.style.cssText='cursor:pointer;font-weight:700;margin-top:12px';heading.textContent=['最近归还记录','Recent returns','أحدث حالات الإرجاع'][language];const list=document.createElement('div');list.className='ct-exit-pass-history';history.forEach(entry=>{const row=document.createElement('div'),destination=exitDestination(entry),start=new Date(entry.outAt),end=new Date(entry.backAt),time=v=>v.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});row.style.cssText='font-size:13px;line-height:1.5;white-space:pre-line;padding:10px;margin-top:8px';row.textContent=`${entry.studentName}\n${entry.className} · ${destination.icon} ${destination.labels[language]}\n${start.toLocaleDateString()} · ${time(start)}–${start.toDateString()===end.toDateString()?time(end):exitDateTime(entry.backAt)}`;list.append(row);});details.append(heading,list);d.panel.append(details);}
  }
  const exitHistoryStyle=document.createElement('style');exitHistoryStyle.textContent='.ct-exit-pass-history>div{background:#e5f4ef!important;color:#124c3d!important;border-left:4px solid #23846a;border-radius:9px}.ct-exit-pass-panel summary{color:#17634f}';document.head.append(exitHistoryStyle);
  addEventListener('native-exit-return',()=>{document.querySelector('.ct-exit-pass-return')?.click();});
  exitHistoryStyle.textContent+='.ct-exit-pass-panel:not(.ct-exit-compact):not(.ct-exit-pass-idle)>label{display:block;font-size:17px!important;margin:14px 0!important}.ct-exit-pass-panel:not(.ct-exit-compact):not(.ct-exit-pass-idle)>label>select{box-sizing:border-box;width:100%;min-height:52px!important;padding:10px 12px!important;font-size:18px!important;line-height:1.4;border-radius:9px}';
  exitHistoryStyle.textContent+='.ct-exit-compact{padding:10px!important}.ct-exit-compact .ct-exit-pass-current{display:grid!important;grid-template-columns:minmax(0,1fr) auto;gap:6px 10px!important;padding:0!important;margin:0 0 8px!important}.ct-exit-compact .ct-exit-pass-current>strong{grid-column:1 / -1;margin:0!important;line-height:1.25;font-size:16px!important}.ct-exit-compact .ct-exit-pass-current>span{grid-column:1;grid-row:2;margin:0!important;font-size:16px!important;align-self:center}.ct-exit-compact .ct-exit-pass-current>b{grid-column:2;grid-row:2;direction:ltr;unicode-bidi:isolate;white-space:nowrap;margin:0!important;font-size:24px!important;color:#a44108!important;background:#fff0cd;border-radius:6px;padding:2px 7px;font-variant-numeric:tabular-nums}.ct-exit-compact .ct-exit-pass-current>small{grid-column:1 / -1;margin:0!important;font-size:12px!important;font-weight:400!important}.ct-exit-compact .ct-exit-pass-return{margin:0!important;padding:8px!important;min-height:0!important}.ct-exit-compact summary{margin-top:8px!important}.ct-exit-compact .ct-exit-pass-history>div{margin-top:6px!important;padding:8px!important}';
  const exitPassButton=button('🎫 外出卡',exitPassPopup,bar);paintExitPass();addEventListener('classroom-ready',loadExitPass);if(window.classroomConnection)loadExitPass();setInterval(()=>{if(!document.hidden&&readExitPass().active)paintExitPass();},1000);
  new MutationObserver(updateProgressSummary).observe(grid,{childList:true});
  document.addEventListener('change',updateProgressSummary);document.getElementById('languageSwitch')?.addEventListener('click',()=>queueMicrotask(()=>{progressButton.textContent=tr('📍 课程进度');updateProgressSummary();}));
  updateProgressSummary();
  Object.assign(copy,{'🔔 321':['🔔 321','🔔 321','🔔 321'],'🏆 积分总榜':['🏆 积分总榜','🏆 Total stars','🏆 مجموع النجوم'],'刷新':['刷新','Refresh','تحديث']});
  let disciplineActive=false;
  async function disciplinePopup(){
    if(disciplineActive)return;disciplineActive=true;
    const d=dialog('🔔 321');d.panel.classList.add('ct-discipline');const display=document.createElement('div');display.className='ct-discipline-number';display.textContent='…';d.panel.append(display);
    let context,interval,nodes=[];const close=()=>{clearInterval(interval);nodes.forEach(n=>{try{n.stop();}catch{}});context?.close();disciplineActive=false;d.close();};
    d.panel.querySelector('button').onclick=close;d.shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close();}},true);
    try{context=new (window.AudioContext||window.webkitAudioContext)();await context.resume();
      const buffers=await Promise.all(['3','2','1'].map(async n=>{const r=await fetch('/discipline-'+n+'.wav',{cache:'no-store'});if(!r.ok)throw Error('Audio');return context.decodeAudioData(await r.arrayBuffer());}));
      if(!d.shell.isConnected)return;const start=context.currentTime+.1;
      // Speak the countdown only; the final quiet reminder is visual.
      buffers.forEach((buffer,i)=>{const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.playbackRate.value=1;gain.gain.value=i===3?1.18:1.05;source.connect(gain);gain.connect(context.destination);source.start(start+i*1.05+.08);nodes.push(source);const beep=context.createOscillator(),beepGain=context.createGain();beepGain.gain.value=.045;beep.frequency.value=i===3?540:700;beep.connect(beepGain);beepGain.connect(context.destination);beep.start(start+i*1.05);beep.stop(start+i*1.05+.06);nodes.push(beep);});
      const tick=()=>{const phase=Math.max(0,Math.floor((context.currentTime-start)/1.05));display.classList.toggle('ct-discipline-end',phase>=3);display.replaceChildren();if(phase<3)display.textContent=String(3-phase);else{const icon=document.createElement('span');icon.textContent='🤫';icon.setAttribute('aria-hidden','true');const words=document.createElement('strong');words.textContent=['请安静','Quiet, please','الهدوء من فضلك'][langIndex()];display.append(icon,words);if(langIndex()===0){const pinyin=document.createElement('small');pinyin.textContent='qǐng ān jìng';display.append(pinyin);}const minus=document.createElement('div');minus.className='ct-discipline-minus';minus.textContent='− MINUS';minus.setAttribute('aria-label',progressText('扣分提醒','Minus points reminder','تنبيه خصم النقاط'));display.append(minus);context.suspend();clearInterval(interval);}};interval=setInterval(tick,30);tick();
    }catch{if(d.shell.isConnected)display.textContent=['声音加载失败，请关闭后重试','Audio unavailable. Close and retry.','تعذر تشغيل الصوت. أغلق وحاول مجدداً.'][langIndex()];}
  }
  function leaderboardPopup(){
    const d=dialog('🏆 积分总榜'),hint=document.createElement('p'),body=document.createElement('div');body.className='ct-leaderboard';d.panel.classList.add('ct-leaderboard-panel');
    const close=d.panel.querySelector(':scope > button');close.textContent='×';close.className='ct-popup-close';close.setAttribute('aria-label',tr('关闭'));
    hint.textContent=['仅统计已保存课次的累计星数，不是成绩平均分；未保存的本节星星不计入。','Saved lesson stars only, not grade averages. Unsaved stars are excluded.','نجوم الحصص المحفوظة فقط، وليست متوسط الدرجات. النجوم غير المحفوظة مستثناة.'][langIndex()];
    const currentClass=cur().excelClass;d.panel.append(hint,body);let request=0;
    const load=async()=>{const id=++request;body.textContent='…';try{const r=await fetch('/api/leaderboard?class='+encodeURIComponent(currentClass)+(window.classroomTermQuery?.()||''),{headers:{'X-Classroom-Token':window.classroomConnection.token}});const result=await r.json();if(!r.ok)throw Error(result.error);if(id!==request||!d.shell.isConnected)return;body.replaceChildren();result.students.forEach(s=>{const row=document.createElement('div');row.className='ct-leaderboard-row';const podium=s.rank>=1&&s.rank<=3&&s.stars>0;if(podium)row.classList.add('ct-top-rank','ct-rank-'+s.rank);for(const text of [s.rank,s.name,'⭐ '+s.stars]){const span=document.createElement('span');span.textContent=text;row.append(span);}if(podium){const medal=document.createElement('span');medal.className='ct-rank-medal';medal.setAttribute('aria-hidden','true');medal.textContent=['🥇','🥈','🥉'][s.rank-1];row.firstElementChild.classList.add('ct-rank-place');row.firstElementChild.prepend(medal);}body.append(row);});}catch(e){if(id===request)body.textContent=e.message;}};button('刷新',load,d.panel);load();
  }
  const all=button('全班 +⭐',toggleClassStar,bar);
  function bonusKey(c){return JSON.stringify([c.excelClass,c.lessonDate,c.lesson]);}
  function toggleClassStar(){const c=cur();if(c?.scores.some(s=>s.notTaught))return;if(c?.ids)award(c.ids);}
  const zoom=button('🔍',()=>{large=!large;zoom.title=tr(large?'恢复全班总览':'放大到大卡片');fit();},bar);zoom.title=tr('恢复全班总览');
  const photoDefaultVersion='classroom.hidePhotos.default-hidden.v1';
  if(localStorage.getItem(photoDefaultVersion)!=='true'){
    localStorage.setItem('classroom.hidePhotos','true');
    localStorage.setItem(photoDefaultVersion,'true');
  }
  const savedPhotoPreference=localStorage.getItem('classroom.hidePhotos');
  let hidePhotos=savedPhotoPreference===null||savedPhotoPreference==='true';
  const photoToggle=button('',()=>{hidePhotos=!hidePhotos;localStorage.setItem('classroom.hidePhotos',String(hidePhotos));updatePhotoToggle();requestAnimationFrame(()=>{fit();alignWarnings();});},bar);
  function updatePhotoToggle(){document.body.classList.toggle('ct-hide-photos',hidePhotos);photoToggle.textContent=(hidePhotos?['👤 显示头像','👤 Show photos','👤 إظهار الصور']:['👤 隐藏头像','👤 Hide photos','👤 إخفاء الصور'])[langIndex()];photoToggle.setAttribute('aria-pressed',String(!hidePhotos));}updatePhotoToggle();
  document.getElementById('languageSwitch').addEventListener('click',()=>setTimeout(updatePhotoToggle,0));
  const exitEditing=()=>{editing=false;suppressClick=false;clearTimeout(hold);decorate();};
  const done=button('完成',exitEditing,bar);done.hidden=true;
  async function songsPopup(){
    const previousFocus=document.activeElement,d=dialog(['🎵 歌曲','🎵 Songs','🎵 الأغاني'][langIndex()]);
    d.shell.classList.add('ct-songs-shell');d.panel.classList.add('ct-songs');
    const close=d.panel.querySelector(':scope > button');close.className='ct-popup-close';close.textContent='×';close.setAttribute('aria-label',tr('关闭'));
    const library=document.createElement('div');library.className='ct-song-library';
    const status=document.createElement('p');status.className='ct-song-status';status.textContent=['正在读取歌曲…','Loading songs…','جارٍ تحميل الأغاني…'][langIndex()];
    const list=document.createElement('div');list.className='ct-song-grid';library.append(status,list);d.panel.append(library);
    const playerPage=document.createElement('div');playerPage.className='ct-song-player-page';playerPage.hidden=true;
    const back=button(['← 返回歌曲列表','← Back to songs','→ العودة إلى الأغاني'][langIndex()],showLibrary,playerPage);back.className='ct-song-back';
    const now=document.createElement('h3');now.className='ct-song-now';
    const player=document.createElement('video');player.className='ct-song-player';player.controls=true;player.autoplay=true;player.playsInline=true;player.preload='auto';
    playerPage.append(now,player);d.panel.append(playerPage);
    function showLibrary(){player.pause();player.removeAttribute('src');player.load();d.panel.classList.remove('ct-song-active');playerPage.hidden=true;library.hidden=false;d.panel.querySelector('h2').textContent=['🎵 歌曲','🎵 Songs','🎵 الأغاني'][langIndex()];}
    async function playSong(song){
      library.hidden=true;playerPage.hidden=false;d.panel.classList.add('ct-song-active');now.textContent=song.title;d.panel.querySelector('h2').textContent=song.title;
      try{player.src=window.ktSongSrc?await window.ktSongSrc(song):'/song?name='+encodeURIComponent(song.name);}catch(e){now.textContent=song.title+' — '+(e.message||e);return;}  // ★ 线上版：Mac App 里从本机取视频
      player.play().catch(()=>{});
    }
    const dismiss=()=>{player.pause();d.close();if(previousFocus?.isConnected)previousFocus.focus();};close.onclick=dismiss;
    d.shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!playerPage.hidden)showLibrary();else dismiss();}},true);
    try{
      const response=await fetch('/api/songs',{headers:{'X-Classroom-Token':window.classroomConnection.token}}),result=await response.json();
      if(!response.ok)throw Error(result.error||'Songs unavailable');status.remove();
      if(result.pick&&window.ktPickSongs){const pick=button(result.songs.length?['📁 换歌曲文件夹','📁 Change folder','📁 تغيير المجلد'][langIndex()]:['📁 选择歌曲文件夹…','📁 Choose songs folder…','📁 اختر مجلد الأغاني…'][langIndex()],async()=>{try{if(await window.ktPickSongs()){dismiss();songsPopup();}}catch{}},library);pick.className='ct-song-pick';library.prepend(pick);}  // ★ 线上版：选一次电脑上的歌曲文件夹
      if(!result.songs.length){status.textContent=result.pick?['在电脑上选一次放歌曲视频的文件夹（MP4），以后打开就能直接播放。视频不会上传。','Choose the folder with your song videos (MP4) once.','اختر مجلد مقاطع الأغاني مرة واحدة.'][langIndex()]:['“歌曲”文件夹还没有 MP4 视频。','No MP4 videos in the Songs folder yet.','لا توجد مقاطع MP4 في مجلد الأغاني بعد.'][langIndex()];library.prepend(status);const pk=library.querySelector('.ct-song-pick');if(pk){pk.classList.add('ct-song-pick-big');status.after(pk);}return;}
      result.songs.forEach(song=>{const card=button('',()=>playSong(song),list);card.className='ct-song-card';card.setAttribute('aria-label',song.title);const preview=document.createElement('video');preview.className='ct-song-preview';preview.muted=true;preview.playsInline=true;preview.preload='metadata';if(window.ktSongSrc)window.ktSongSrc(song).then(u=>{preview.src=u+'#t=1';}).catch(()=>{});else preview.src='/song?name='+encodeURIComponent(song.name)+'#t=1';preview.addEventListener('loadedmetadata',()=>{if(Number.isFinite(preview.duration)&&preview.duration>0)try{preview.currentTime=Math.min(1,preview.duration/3);}catch{}});const title=document.createElement('strong');title.textContent=song.title;card.append(preview,title);});
    }catch(error){status.textContent=error.message;}
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')exitEditing();});
  document.addEventListener('pointerdown',e=>{if(editing&&!e.target.closest('.stu,.ct-dialog'))exitEditing();},true);
  const menu=document.createElement('div');menu.className='ct-menu';menu.hidden=true;
  const toolsButton=button('🧰 课堂工具',()=>{menu.hidden=!menu.hidden;document.body.classList.toggle('ct-menu-open',!menu.hidden);toolsButton.setAttribute('aria-expanded',String(!menu.hidden));},bar);
  toolsButton.setAttribute('aria-expanded','false');
  const guideVersion=document.createElement('p');guideVersion.className='ct-guide-version';guideVersion.textContent=`课堂星星榜 ${APP_VERSION} · ${APP_VERSION_DATE}`;document.getElementById('guideOk')?.before(guideVersion);
  const lockBanner=document.createElement('div');lockBanner.className='ct-readonly-banner';lockBanner.textContent='🔒 大屏只读保护中';lockBanner.hidden=true;document.body.append(lockBanner);
  const lockKey='classroom.display-lock.v1';
  let displayLocked=localStorage.getItem(lockKey)==='true';
  const lockButton=button('',()=>{displayLocked=!displayLocked;localStorage.setItem(lockKey,String(displayLocked));if(displayLocked)closeMenu();updateDisplayLock();},bar);
  lockButton.id='ctDisplayLock';lockButton.className='ct-display-lock';toolsButton.before(lockButton);
  function updateDisplayLock(){document.body.classList.toggle('ct-readonly-locked',displayLocked);lockBanner.hidden=!displayLocked;lockButton.textContent=tr(displayLocked?'🔓 解锁大屏':'🔒 锁定大屏');lockBanner.textContent=tr('🔒 大屏只读保护中');lockButton.setAttribute('aria-pressed',String(displayLocked));lockButton.title=displayLocked?['点击立即恢复操作','Click to restore controls','انقر لاستعادة التحكم'][langIndex()]:['锁定后学生无法修改课堂记录','Students cannot change records while locked','لا يمكن للطلاب تعديل السجلات أثناء القفل'][langIndex()];lockButton.lang=langIndex()===2?'ar':'';lockButton.dir=langIndex()===2?'rtl':'ltr';lockBanner.lang=lockButton.lang;lockBanner.dir=lockButton.dir;}
  updateDisplayLock();
  const lockControlTarget=target=>target.closest?.('#ctDisplayLock');
  const blockLockedEvent=event=>{if(!displayLocked||lockControlTarget(event.target)||!event.isTrusted)return;event.preventDefault();event.stopImmediatePropagation();};
  for(const type of ['click','dblclick','contextmenu','change','input','beforeinput','submit','dragstart','drop'])document.addEventListener(type,blockLockedEvent,true);
  document.addEventListener('keydown',event=>{if(!displayLocked||lockControlTarget(event.target)||!event.isTrusted)return;if(['Tab','Shift','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(event.key))return;event.preventDefault();event.stopImmediatePropagation();},true);
  bar.append(menu);
  const closeMenu=()=>{menu.hidden=true;document.body.classList.remove('ct-menu-open');toolsButton.setAttribute('aria-expanded','false');};
  button('🌐 常用网站',()=>{closeMenu();websitesPopup();},menu);
  button('🎵 歌曲',()=>{closeMenu();songsPopup();},menu);
  // ★ 补课任务抵扣：缺勤学生完成补课任务后标记，Excel 出勤格改为「📝 Makeup」，出勤率按出勤计，参与分仍不计
  Object.assign(copy,{'📝 补课登记':['📝 补课登记','📝 Make-up','📝 التعويض']});
  button('📝 补课登记',()=>{closeMenu();makeupPopup();},menu);
  window.openMakeupPopup=(className,onChange)=>makeupPopup(className,onChange);
  function makeupPopup(className,onChange){
    const L=(zh,en,ar)=>[zh,en,ar][langIndex()],c=className?{excelClass:className}:cur();
    const d=dialog(L('📝 补课登记','📝 Make-up tasks','📝 مهام التعويض')+(c?.excelClass?' · '+c.excelClass:''));
    const intro=document.createElement('p');intro.textContent=L('学生缺勤后完成补课任务，点「登记补课」：该节在 Excel 改为 📝 Makeup，出勤率按出勤计算；参与分仍不计入。登记有误可随时撤销。','After a student completes the make-up task, mark it: the lesson becomes 📝 Makeup in Excel and counts as attended. Participation is still excluded. You can undo at any time.','بعد إنجاز مهمة التعويض سجّلها: تصبح الحصة 📝 Makeup وتُحتسب حضورًا، دون المشاركة. يمكن التراجع في أي وقت.');
    const status=document.createElement('p');status.className='ct-error';status.setAttribute('role','status');
    const body=document.createElement('div');body.className='ct-makeup-list';d.panel.append(intro,status,body);
    if(!c?.excelClass){status.textContent=L('请先选择班级。','Select a class first.','اختر صفًا أولًا.');return;}
    const lessonText=i=>L(`第 ${Math.floor(i/2)+1} 周 · 第 ${i%2+1} 节`,`Week ${Math.floor(i/2)+1} · Class ${i%2+1}`,`الأسبوع ${Math.floor(i/2)+1} · الحصة ${i%2+1}`);
    const headers={'X-Classroom-Token':window.classroomConnection.token};
    async function load(){
      body.replaceChildren(Object.assign(document.createElement('p'),{textContent:L('正在读取…','Loading…','جارٍ التحميل…')}));
      try{
        const r=await fetch('/api/absences?class='+encodeURIComponent(c.excelClass),{headers});const result=await r.json();if(!r.ok)throw Error(result.error);
        if(!result.absences.length){body.replaceChildren(Object.assign(document.createElement('p'),{textContent:L('本班目前没有缺勤记录。','No absences recorded for this class.','لا يوجد غياب مسجل لهذا الصف.')}));return;}
        const byStudent=new Map();for(const x of result.absences){if(!byStudent.has(x.id))byStudent.set(x.id,{name:x.name,number:x.number,items:[]});byStudent.get(x.id).items.push(x);}
        const groups=[...byStudent.values()].sort((a,b)=>Number(a.number)-Number(b.number));
        body.replaceChildren(...groups.map(student=>{
          const box=document.createElement('section');box.className='ct-makeup-student';
          const pending=student.items.filter(x=>!x.makeup).length,h=document.createElement('h3');
          h.textContent=`${student.number}. ${student.name} · `+L(`缺勤 ${student.items.length} 次，待补 ${pending}`,`${student.items.length} absent, ${pending} to make up`,`غياب ${student.items.length}، بانتظار ${pending}`);box.append(h);
          for(const x of student.items.sort((a,b)=>a.lesson-b.lesson)){
            const row=document.createElement('div');row.className='ct-makeup-row'+(x.makeup?' done':'');
            const text=document.createElement('span');text.textContent=`${lessonText(x.lesson)}${x.date?' · '+x.date:''} · `+(x.makeup?L('📝 已补课','📝 Made up','📝 تم التعويض'):L('✖ 缺勤','✖ Absent','✖ غائب'));
            const action=button(x.makeup?L('撤销','Undo','تراجع'):L('登记补课','Mark made up','تسجيل التعويض'),async()=>{
              action.disabled=true;status.textContent='';
              try{const r=await fetch('/api/makeup',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({class:c.excelClass,lesson:x.lesson,id:x.id,done:!x.makeup})});const res=await r.json();if(!r.ok)throw Error(res.error);await load();if(onChange)onChange();}
              catch(e){status.textContent=e.message;action.disabled=false;}
            });
            row.append(text,action);box.append(row);
          }
          return box;
        }));
      }catch(e){body.replaceChildren();status.textContent=e.message;}
    }
    load();
  }
  function websitesPopup(){
    const sites=[
      [['斑斓汉字','Banlan Hanzi','بانلان للحروف الصينية'],'https://banlan-hanzi.vercel.app/'],
      [['斑斓部件','Banlan Components','بانلان لمكونات الحروف'],'https://banlan-bujian.vercel.app/'],
      [['HanziQuest','HanziQuest','HanziQuest'],'https://hanziquest.vercel.app/'],
      [['节奏说词','Say Words on Beat','قل الكلمات مع الإيقاع'],'https://www.haoteach.com/saywordsonbeat.html'],
      [['好教练习','Haoteach Practice','تدريبات Haoteach'],'https://www.haoteach.com/lianxi.html']
    ];
    const previous=document.activeElement,d=dialog(tr('🌐 常用网站'));
    d.shell.classList.add('ct-websites-shell');d.panel.classList.add('ct-websites');
    const heading=d.panel.querySelector('h2'),close=d.panel.querySelector('button');
    const library=document.createElement('div');library.className='ct-website-list';
    const stage=document.createElement('div');stage.className='ct-website-stage';stage.hidden=true;
    const back=button(['← 返回网站列表','← Back to websites','→ العودة إلى المواقع'][langIndex()],showList,d.panel);back.hidden=true;
    let frame=null;
    function clear(){if(frame){frame.src='about:blank';frame.remove();frame=null;}}
    function showList(){clear();stage.hidden=true;library.hidden=false;back.hidden=true;heading.textContent=tr('🌐 常用网站');}
    function closeAll(){clear();d.close();previous?.focus();}
    close.onclick=closeAll;
    d.shell.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll();});
    let preferences={};
    try{preferences=JSON.parse(localStorage.getItem('ct.website.cards')||'{}')||{};}catch{}
    const words=(zh,en,ar)=>[zh,en,ar][langIndex()];
    for(const [names,url] of sites){
      const defaultCover='/website-covers/'+['hanzi','bujian','quest','beat','practice'][sites.findIndex(site=>site[1]===url)]+'.png';
      let saved=preferences[url]||{},name=saved.name||names[langIndex()]||names[0];
      const card=document.createElement('div');card.className='ct-website-card';library.append(card);
      const entry=button('',()=>{
        clear();library.hidden=true;stage.hidden=false;back.hidden=false;heading.textContent=name;
        frame=document.createElement('iframe');frame.title=name;frame.allow='fullscreen; autoplay';frame.allowFullscreen=true;
        frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=url;stage.append(frame);
      },card);entry.className='ct-website-open';
      const cover=document.createElement('img');cover.alt=words('网页封面','Website cover','غلاف الموقع');
      const placeholder=document.createElement('span');placeholder.className='ct-website-placeholder';placeholder.textContent=words('📷 添加网页截图','📷 Add a website screenshot','📷 أضف لقطة للموقع');
      const title=document.createElement('strong');title.textContent=name;
      const address=document.createElement('small');address.textContent=new URL(url).hostname;entry.append(cover,placeholder,title,address);
      function paint(){cover.hidden=false;placeholder.hidden=true;cover.src=saved.cover||defaultCover;title.textContent=name;entry.setAttribute('aria-label',name);}
      const editor=document.createElement('div');editor.className='ct-website-editor';editor.hidden=true;
      const edit=button('⋯',()=>{editor.hidden=!editor.hidden;},card);edit.className='ct-website-edit';edit.setAttribute('aria-label',words('编辑网站卡片','Edit website card','تعديل بطاقة الموقع'));
      const input=document.createElement('input');input.value=name;input.maxLength=80;input.setAttribute('aria-label',words('网站名称','Website name','اسم الموقع'));editor.append(input);
      const picker=document.createElement('input');picker.type='file';picker.accept='image/*';picker.hidden=true;editor.append(picker);
      let pendingCover=saved.cover||'';
      const message=document.createElement('small');editor.append(message);
      button(words('📷 上传／更换截图','📷 Upload / replace screenshot','📷 تحميل / تغيير اللقطة'),()=>picker.click(),editor);
      picker.onchange=async()=>{
        const file=picker.files[0];if(!file)return;
        const objectUrl=URL.createObjectURL(file),image=new Image();
        try{image.src=objectUrl;await image.decode();const canvas=document.createElement('canvas');canvas.width=Math.min(800,image.naturalWidth);canvas.height=Math.round(image.naturalHeight*canvas.width/image.naturalWidth);if(canvas.height>2400)throw Error();const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);pendingCover=canvas.toDataURL('image/jpeg',.8);message.textContent=words('截图已选，点击保存','Screenshot selected. Click Save.','تم اختيار اللقطة. اضغط حفظ.');}catch{message.textContent=words('无法读取图片，请换一张截图','Cannot read image. Choose another screenshot.','تعذرت قراءة الصورة. اختر لقطة أخرى.');}finally{URL.revokeObjectURL(objectUrl);}
      };
      button(words('保存','Save','حفظ'),()=>{
        const nextName=input.value.trim();if(!nextName)return;
        const next={...preferences,[url]:{name:nextName,cover:pendingCover}};
        try{localStorage.setItem('ct.website.cards',JSON.stringify(next));preferences=next;saved=next[url];name=nextName;paint();editor.hidden=true;}catch{message.textContent=words('保存失败，请使用较小的截图','Save failed. Try a smaller screenshot.','تعذر الحفظ. استخدم لقطة أصغر.');}
      },editor);
      card.append(editor);paint();
    }
    d.panel.append(library,stage);
  }
  button('✍️ 手写白板',()=>{closeMenu();whiteboard();},menu);
  button('🎭 Showtime',()=>{closeMenu();showtimePopup();},menu);
  button('⏱ 倒计时',()=>{closeMenu();timerPopup();},menu);
  const groupMenuButton=button('👥 分组活动',()=>{closeMenu();groupPopup();},menu);
  const tierMenuButton=button('🪜 分层教学',()=>{closeMenu();tiersPopup();},menu);
  const saveTierMenuButton=button('💾 '+tr('保存分层'),()=>{closeMenu();saveHomeTiers();},menu);saveTierMenuButton.hidden=true;
  const modeBar=document.createElement('div');modeBar.className='ct-mode-bar';modeBar.hidden=true;document.querySelector('#board .bar').after(modeBar);
  const modeRedo=button('',()=>{},modeBar),modeExit=button('',()=>{},modeBar);modeExit.className='ct-mode-exit';
  button('🔔 321',()=>{closeMenu();disciplinePopup();},menu);
  button('🏆 积分总榜',()=>{closeMenu();leaderboardPopup();},menu);
  function showtimePopup(){
    const previousFocus=document.activeElement;
    let audioContext=null,audioSource=null,audioGeneration=0;
    const applauseReady=fetch('/showtime-applause.wav',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Applause unavailable');return r.arrayBuffer();}).then(bytes=>{const Decoder=window.OfflineAudioContext||window.webkitOfflineAudioContext;return new Decoder(2,1,44100).decodeAudioData(bytes);}).catch(()=>null);
    const stopApplause=()=>{audioGeneration++;if(audioSource){try{audioSource.stop();}catch{}audioSource=null;}if(audioContext){audioContext.close().catch(()=>{});audioContext=null;}};
    const playApplause=async()=>{
      stopApplause();const generation=audioGeneration;
      try{
        const context=new (window.AudioContext||window.webkitAudioContext)();audioContext=context;
        await context.resume();if(generation!==audioGeneration)return;
        const buffer=await applauseReady;if(generation!==audioGeneration)return;if(!buffer)throw Error('Applause unavailable');
        const source=context.createBufferSource(),volume=context.createGain();source.buffer=buffer;
        const start=context.currentTime,duration=Math.min(3,buffer.duration);
        volume.gain.setValueAtTime(0,start);volume.gain.linearRampToValueAtTime(.7,start+.08);volume.gain.setValueAtTime(.7,start+duration-.8);volume.gain.linearRampToValueAtTime(0,start+duration);
        source.connect(volume);volume.connect(context.destination);audioSource=source;
        source.onended=()=>{if(audioSource===source){audioSource=null;audioContext=null;context.close().catch(()=>{});}};
        source.start(start,0,duration);
      }catch{if(generation===audioGeneration){stopApplause();d.panel.title=['掌声音频未能加载，请重试','Applause failed to load. Please retry.','تعذر تحميل التصفيق، حاول مجدداً'][langIndex()];}}
    };
    const d=dialog(['表演时间','Showtime','وقت العرض'][langIndex()]);
    d.panel.classList.add('ct-showtime');d.panel.setAttribute('role','dialog');d.panel.setAttribute('aria-modal','true');d.panel.setAttribute('aria-label',['表演时间','Showtime','وقت العرض'][langIndex()]);
    if(langIndex()===0){const heading=d.panel.querySelector('h2');heading.replaceChildren();for(const [word,pinyin] of [['表','biǎo'],['演','yǎn'],['时','shí'],['间','jiān']]){const ruby=document.createElement('ruby');ruby.append(document.createTextNode(word));const rt=document.createElement('rt');rt.textContent=pinyin;ruby.append(rt);heading.append(ruby);}const english=document.createElement('small');english.className='ct-showtime-english';english.textContent='show time';heading.append(english);}
    const close=d.panel.querySelector(':scope > button');close.className='ct-popup-close';close.textContent='×';close.setAttribute('aria-label',tr('关闭'));
    const stage=document.createElement('div');stage.className='ct-stage';stage.setAttribute('aria-hidden','true');
    for(const name of ['ct-stage-light ct-stage-light-left','ct-stage-light ct-stage-light-right','ct-stage-floor','ct-curtain ct-curtain-left','ct-curtain ct-curtain-right','ct-stage-valance']){const part=document.createElement('div');part.className=name;stage.append(part);}d.panel.prepend(stage);
    const toggleCurtain=()=>{const open=d.panel.classList.toggle('ct-showtime-open');d.panel.setAttribute('aria-expanded',String(open));if(open)playApplause();else stopApplause();};
    d.panel.tabIndex=0;d.panel.setAttribute('aria-expanded','false');d.panel.addEventListener('click',e=>{if(e.target.closest('.ct-popup-close'))return;toggleCurtain();});
    const dismiss=()=>{stopApplause();d.close();if(previousFocus?.isConnected)previousFocus.focus();};close.onclick=dismiss;
    d.shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopImmediatePropagation();dismiss();return;}if((e.key==='Enter'||e.key===' ')&&document.activeElement===d.panel){e.preventDefault();toggleCurtain();return;}if(e.key==='Tab'){e.preventDefault();(document.activeElement===close?d.panel:close).focus();}},true);d.panel.focus();
  }
  function exitHomeMode(){captureGroupRects();homeGroupMode=false;homeTierMode=false;selectedTierStudents.clear();render();}
  function updateGroupMenu(){
    groupMenuButton.textContent=tr('👥 分组活动');groupMenuButton.hidden=homeGroupMode;
    tierMenuButton.textContent=tr('🪜 分层教学');tierMenuButton.hidden=homeTierMode;
    saveTierMenuButton.textContent='💾 '+tr('保存分层');saveTierMenuButton.hidden=!homeTierMode;
    modeBar.hidden=!homeGroupMode&&!homeTierMode;
    if(homeGroupMode){modeRedo.textContent='🔄 '+tr('重新分组');modeRedo.onclick=groupPopup;modeExit.textContent='↩ '+tr('退出分组');modeExit.onclick=exitHomeMode;}
    else if(homeTierMode){modeRedo.textContent='🔄 '+tr('重新分层');modeRedo.onclick=tiersPopup;modeExit.textContent='↩ '+tr('退出分层');modeExit.onclick=exitHomeMode;}
    modeBar.dir=langIndex()===2?'rtl':'ltr';
  }
  const clock=document.createElement('span');
  function arrange(){toolsButton.id='ctTools';all.id='ctAll';zoom.id='ctZoom';exitPassButton.id='ctExit';progressButton.id='ctProgress';const reset=document.getElementById('resetBtn'),finish=document.getElementById('finish'),draw=document.getElementById('drawStudent');document.getElementById('undo').before(document.getElementById('languageSwitch'));reset.after(zoom,all);const attendance=document.getElementById('attendanceOverviewButton');if(attendance&&(attendance.nextElementSibling!==exitPassButton||exitPassButton.nextElementSibling!==progressButton))attendance.after(exitPassButton,progressButton);if(toolsButton.parentElement!==bar)bar.insertBefore(toolsButton,menu);if(progressButton.nextElementSibling!==bar)progressButton.after(bar);for(const control of [photoToggle,document.getElementById('reviseSavedLesson'),draw]){if(control&&control.parentElement!==menu){menu.append(control);control.addEventListener('click',closeMenu);}}if(finish!==finish.parentElement.lastElementChild)finish.parentElement.append(finish);}
  arrange();addEventListener('classroom-ready',arrange);
  document.addEventListener('click',e=>{if(!bar.contains(e.target))closeMenu();});
  function award(ids){const c=cur();if(grid.dataset.lessonReady!=='true'||!c?.ids||c.scores.some(s=>s.notTaught))return;const wanted=new Set(ids);if(!c.scores.some((s,i)=>wanted.has(c.ids[i])&&[0,2].includes(s.att)))return;c.hist.push(JSON.stringify(c.scores));if(c.hist.length>80)c.hist.shift();const milestones=[];c.scores.forEach((s,i)=>{if(wanted.has(c.ids[i])&&[0,2].includes(s.att)){s.star++;if(s.star%5===0)milestones.push({index:i,trophy:s.star%10===0});}});save();render();if(milestones.length){const lead=milestones.find(m=>m.trophy)||milestones[0];milestones.forEach(m=>celebrateStars(m.index,m===lead&&m.trophy,m!==lead));}else playStarSound();}
  function fit(){document.body.classList.toggle('ct-overview',!large);if(large)return;const n=grid.children.length||1,h=Math.max(160,innerHeight-grid.getBoundingClientRect().top-32),w=grid.clientWidth;let best={score:Infinity,cols:1,rows:n};for(let cols=1;cols<=Math.min(n,10);cols++){const rows=Math.ceil(n/cols),ratio=(w/cols)/(h/rows);const score=Math.abs(Math.log(ratio/1.35))+(cols*rows-n)*.02;if(score<best.score)best={score,cols,rows};}grid.style.setProperty('--ct-cols',best.cols);grid.style.setProperty('--ct-rows',best.rows);grid.style.setProperty('--ct-height',h+'px');}
  function decorate(){const c=cur();if(!c?.ids)return;done.hidden=!editing;grid.querySelectorAll('.ct-remove,.ct-add,.ct-group-badge').forEach(x=>x.remove());[...grid.querySelectorAll('.stu')].forEach((card,i)=>{if(editing){const x=button('✖',e=>{e.stopPropagation();removeStudent(c.ids[i],c.roster[i]);},card);x.className='ct-remove';x.setAttribute('aria-label','移出 '+c.roster[i]);}if(homeGroupMode){const g=(c.classroomGroups||[]).findIndex(ids=>ids.includes(c.ids[i]));if(g>=0){const tag=document.createElement('span');tag.className='ct-group-badge';tag.append(compactGroupIdentity(g));card.append(tag);}}});const add=button('+',e=>{e.stopPropagation();studentDialog();},grid);add.className='stu ct-add';add.setAttribute('aria-label','添加学生');const label=document.createElement('small');label.textContent='添加学生';add.append(label);all.disabled=grid.inert;requestAnimationFrame(fit);}
  // A sibling add card remains usable before choosing a lesson, while existing cards remain gated.
  const originalRender=render;render=function(){grid.classList.remove('ct-home-group-mode','ct-home-tier-mode');originalRender();decorate();updateGroupMenu();if(homeGroupMode)requestAnimationFrame(applyHomeGroups);else if(homeTierMode)requestAnimationFrame(applyHomeTiers);else if(groupTransitionRects)requestAnimationFrame(()=>{const c=cur(),byId=new Map();[...grid.querySelectorAll(':scope > .stu:not(.ct-add)')].forEach((card,i)=>{card.dataset.studentId=c.ids[i];byId.set(c.ids[i],card);});animateGroupLayout(byId);});};
  let hold,start;
  grid.addEventListener('click',e=>{const slot=e.target.closest('.ct-photo-slot');if(slot){e.preventDefault();e.stopImmediatePropagation();suppressClick=false;slot.onclick(e);}},true);
  grid.addEventListener('click',e=>{if(!homeTierMode)return;const card=e.target.closest('.ct-tier-name-card');if(card){e.preventDefault();e.stopImmediatePropagation();card.onclick?.(e);}},true);
  grid.addEventListener('pointerdown',e=>{if(homeTierMode||grid.dataset.lessonReady!=='true'||e.target.closest('button,input,textarea,select'))return;const card=e.target.closest('.stu');if(!card||card.classList.contains('ct-add'))return;start=[e.clientX,e.clientY];hold=setTimeout(()=>{editing=true;suppressClick=true;decorate();},650);},true);
  ['pointerup','pointercancel','pointerleave'].forEach(type=>grid.addEventListener(type,()=>clearTimeout(hold),true));
  grid.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>12)clearTimeout(hold);},true);
  grid.addEventListener('contextmenu',e=>{if(e.target.closest('.stu:not(.ct-add)')){e.preventDefault();clearTimeout(hold);if(grid.dataset.lessonReady!=='true')return;editing=true;suppressClick=false;decorate();}},true);
  grid.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.stopImmediatePropagation();e.preventDefault();return;}const name=e.target.closest('.fn,.rest');if(name&&!editing&&grid.dataset.lessonReady==='true'){e.stopImmediatePropagation();e.preventDefault();toggleManager(name.closest('.stu'));return;}if((editing||grid.dataset.lessonReady!=='true')&&!e.target.closest('.ct-remove,.ct-add')){e.stopImmediatePropagation();e.preventDefault();return;}const warning=e.target.closest('.warning-choice,.warning-presets button');if(warning){const card=warning.closest('.stu'),index=card?.dataset.studentId?cur().ids.indexOf(card.dataset.studentId):[...grid.querySelectorAll('.stu:not(.ct-add)')].indexOf(card);if(index>=0){e.stopImmediatePropagation();e.preventDefault();outerWarning(index);}}},true);
  grid.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('.fn')&&!editing){e.preventDefault();e.stopImmediatePropagation();toggleManager(e.target.closest('.stu'));}},true);
  let managerPending=false;
  async function toggleManager(card){
    const c=cur(),index=card?.dataset.studentId?c.ids.indexOf(card.dataset.studentId):[...grid.querySelectorAll('.stu:not(.ct-add)')].indexOf(card);
    if(managerPending||index<0||!c?.ids?.[index])return;
    managerPending=true;card.setAttribute('aria-busy','true');const id=c.managerId===c.ids[index]?'':c.ids[index];
    const lesson=c.lesson,date=c.lessonDate;
    try{
      const response=await fetch('/api/manager',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:c.excelClass,id})});
      const result=await response.json();if(!response.ok)throw Error(result.error);
      if(c.lesson===lesson&&c.lessonDate===date){
        c.scores.forEach((s,i)=>{if(s.crownAward&&c.ids[i]!==id){s.star=Math.max(s.notebookAward?5:0,s.star-5);s.crownAward=false;}});
        const sc=c.scores[index];
        if(id&&grid.dataset.lessonReady==='true'&&!sc.notTaught&&[0,2].includes(sc.att)&&!sc.crownAward){sc.star+=5;sc.crownAward=true;}
      }
      c.managerId=id;save();render();
    }catch(error){const d=dialog(tr('👑 小班长'));const text=document.createElement('p');text.textContent=error.message;d.panel.append(text);}finally{managerPending=false;card.removeAttribute('aria-busy');}
  }
  function outerWarning(index){
    const c=cur();if(!c||[1,3,4].includes(c.scores[index].att))return;
    const d=dialog(['警告记录','Warning record','سجل التحذير'][langIndex()]);d.panel.classList.add('ct-warning-panel');
    const heading=document.createElement('h3');heading.textContent=c.roster[index];d.panel.append(heading);
    const sc=c.scores[index],initial=sc.warningNote||'',editor=document.createElement('div');editor.className='inline-warning ct-warning-outer options-open';d.panel.append(editor);
    const presets=document.createElement('div');presets.className='warning-presets';const area=document.createElement('textarea');area.value=initial;area.maxLength=1800;area.setAttribute('aria-label',['警告内容','Warning details','تفاصيل التحذير'][langIndex()]);editor.append(presets,area);
    const reasons=[['🤬 辱骂','🤬 Insulting','🤬 شتم','给老师说脏话'],['🚶 走动','🚶 Walking','🚶 التجول','多次在教室走动'],['💢 打闹','💢 Rough play','💢 مشاغبة','打闹'],['🗣️ 大声说话','🗣️ Talking loudly','🗣️ صوت مرتفع','大声说话','大声聊天'],['🚪 出去不回来','🚪 Leaves, no return','🚪 يخرج ولا يعود','出去不回来','出去后不回来'],['🏃 逃跑','🏃 Running away','🏃 الهروب','逃跑'],['↔️ 来回扔东西','↔️ Throwing things','↔️ رمي الأشياء','来回扔东西','在教室里面扔水瓶（扔来扔去）'],['🎮 大声玩游戏','🎮 Loud gaming','🎮 لعب بصوت مرتفع','大声玩游戏','大声玩电脑'],['🎵 大声放音乐','🎵 Loud music','🎵 موسيقى صاخبة','大声放音乐','大声播放音乐'],['🥊 打架','🥊 Fighting','🥊 شجار','打架'],['打牌♠️','Playing cards ♠️','لعب الورق ♠️','打牌']];
    const match=(entry,r)=>r.slice(3).some(reason=>entry===reason||entry.startsWith(reason+'（'));
    reasons.push(['📱 玩手机','📱 Using phone','📱 استخدام الهاتف','玩手机'],['📝 其他','📝 Other','📝 أخرى','其他']);
    const entriesOf=text=>text.split(/；(?![^（]*）)/).map(s=>s.trim()).filter(Boolean);
    const refresh=()=>presets.querySelectorAll('button').forEach((b,i)=>{const entries=entriesOf(area.value).filter(entry=>match(entry,reasons[i]));b.setAttribute('aria-pressed',String(entries.length>0));b.title=entries.join('\n');});
    const confirmAction=(message,action)=>{const q=dialog(message);q.shell.style.zIndex='400';button(['确定','Confirm','تأكيد'][langIndex()],()=>{q.close();action();},q.panel);};
    reasons.forEach(r=>button(r[langIndex()],()=>{const entries=entriesOf(area.value),found=entries.findIndex(entry=>match(entry,r));
      if(['给老师说脏话','其他'].includes(r[3])){
        const q=dialog(r[langIndex()]);q.shell.style.zIndex='400';const input=document.createElement('textarea');input.className='ct-warning-detail';input.maxLength=1200;input.setAttribute('aria-label',r[langIndex()]);input.value=found>=0?(entries[found].match(/（备注：([\s\S]*)）$/)?.[1]||''):'';q.panel.append(input);
        const commit=next=>{c.hist.push(JSON.stringify(c.scores));if(c.hist.length>80)c.hist.shift();sc.warningNote=next.join('；');sc.warn=sc.warningNote?1:0;sc.warningOptionsOpen=false;save();q.close();d.close();render();};
        button(['保存备注并完成','Save note','حفظ الملاحظة'][langIndex()],()=>{const value=input.value.trim();const entry=r[3]+(value?'（备注：'+value.replace(/[（）]/g,x=>x==='（'?'(':')')+'）':'');const next=[...entries];if(found>=0)next[found]=entry;else next.push(entry);if(next.join('；').length>1800){input.setCustomValidity(['内容过长，请缩短','Please shorten the text','يرجى تقصير النص'][langIndex()]);input.reportValidity();return;}commit(next);},q.panel);
        if(found>=0)button(['取消此条警告','Remove this warning','إزالة هذا التحذير'][langIndex()],()=>{entries.splice(found,1);commit(entries);},q.panel);input.focus();return;
      }
      if(found>=0){confirmAction(['取消这一条警告？','Remove this warning?','إزالة هذا التحذير؟'][langIndex()],()=>{entries.splice(found,1);area.value=entries.join('；');refresh();});}else{const next=[area.value,r[3]].filter(Boolean).join('；');if(next.length<=1800)area.value=next;refresh();area.focus();}},presets));area.oninput=refresh;refresh();
    const close=()=>{d.close();render();};const requestClose=()=>{if(area.value!==initial)confirmAction(['放弃未保存的修改？','Discard unsaved changes?','تجاهل التغييرات غير المحفوظة؟'][langIndex()],close);else close();};
    d.panel.querySelector(':scope > button').onclick=requestClose;
    d.shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopImmediatePropagation();requestClose();}},true);
    const submit=button(['保存警告','Save warning','حفظ التحذير'][langIndex()],()=>{c.hist.push(JSON.stringify(c.scores));if(c.hist.length>80)c.hist.shift();sc.warningNote=area.value.trim();sc.warn=sc.warningNote?1:0;sc.warningOptionsOpen=false;save();close();},d.panel);submit.className='ct-save-warning';
    area.focus();translateTools();
  }
  async function changeStudent(payload,d,error){const c=cur();try{const response=await fetch('/api/student',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:c.excelClass,...payload})});const result=await response.json();if(!response.ok)throw Error(result.error);const prior=new Map(c.ids.map((id,i)=>[id,c.scores[i]]));c.ids=result.students.map(s=>s.id);c.roster=result.students.map(s=>s.name);c.numbers=result.students.map(s=>s.number);c.joinDates=result.students.map(s=>s.joinDate||'');c.scores=c.ids.map(id=>prior.get(id)||{star:0,warn:0,att:0});c.hist=[];save();d.close();render();}catch(e){error.textContent=e.message;} }
  function studentDialog(){const d=dialog('添加学生');const fields={};for(const [key,label,type] of [['name','姓名','text'],['id','学号','text'],['date','转入日期','date']]){const l=document.createElement('label');l.textContent=label+' ';const input=document.createElement('input');input.type=type;input.required=true;if(type==='date'){const now=new Date();input.value=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);}l.append(input);d.panel.append(l);fields[key]=input;}const error=document.createElement('p');error.className='ct-error';d.panel.append(error);button('添加',async e=>{e.target.disabled=true;await changeStudent({action:'add',...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]))},d,error);e.target.disabled=false;},d.panel);fields.name.focus();}
  function removeStudent(id,name){const d=dialog('移出学生');const p=document.createElement('p');p.textContent='移出 '+name+'？该学生及全部记录将放到 Excel 最底部，标注“已移出”。正在记录的本节表现也会一并保存。';d.panel.append(p);const error=document.createElement('p');error.className='ct-error';d.panel.append(error);button('确认移出',async e=>{e.target.disabled=true;const c=cur();const current=grid.dataset.lessonReady==='true'?{date:c.lessonDate,lesson:Number(c.lesson),students:c.ids.map((sid,i)=>({id:sid,...c.scores[i]}))}:null;await changeStudent({action:'remove',id,current},d,error);e.target.disabled=false;},d.panel);}
  // Timer uses an absolute deadline, so switching views does not reset it.
  let timerEnd=0,remaining=300,ringed=false,alarmInterval=null,alarmAudio=null;
  const timeText=()=>{const s=timerEnd?Math.max(0,Math.ceil((timerEnd-Date.now())/1000)):remaining;return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  let nativeTimerText='';
  function nativeTimer(action='update'){
    const text=ringed?['时间到','Time is up','انتهى الوقت'][langIndex()]:timeText();
    if(action==='update'&&text===nativeTimerText)return;
    nativeTimerText=action==='hide'?'':text;
    try{window.webkit?.messageHandlers?.countdown?.postMessage({action,text,finished:ringed});}catch(error){console.warn('Native countdown unavailable',error);}
  }
  function alarmSound(){try{const Engine=window.AudioContext||window.webkitAudioContext;alarmAudio||=new Engine();alarmAudio.resume();const start=alarmAudio.currentTime;[880,1175,880,1175].forEach((frequency,i)=>{const oscillator=alarmAudio.createOscillator(),gain=alarmAudio.createGain(),time=start+i*.16;oscillator.type='square';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.13,time+.012);gain.gain.exponentialRampToValueAtTime(.0001,time+.13);oscillator.connect(gain);gain.connect(alarmAudio.destination);oscillator.start(time);oscillator.stop(time+.15);});}catch(error){console.warn('Alarm audio unavailable',error);}}
  let alarmStopTimer=null;
  function silenceAlarm(){clearInterval(alarmInterval);alarmInterval=null;if(bellSource){try{bellSource.stop();}catch{}bellSource.disconnect();bellSource=null;}alarmAudio?.suspend();}
  function stopAlarm(){clearTimeout(alarmStopTimer);silenceAlarm();document.querySelector('.ct-alarm')?.remove();}
  window.addEventListener('native-countdown-dismiss',()=>{ringed=false;stopAlarm();nativeTimer('hide');});
  function startAlarm(){stopAlarm();mechanicalAlarm();alarmStopTimer=setTimeout(silenceAlarm,3000);nativeTimer('show');}
  // Alternating struck bells with inharmonic partials, not an electronic square-wave beep.
  let bellSource=null;
  function mechanicalAlarm(){try{const Engine=window.AudioContext||window.webkitAudioContext;alarmAudio||=new Engine();alarmAudio.resume();const rate=alarmAudio.sampleRate,buffer=alarmAudio.createBuffer(1,rate*3,rate),samples=buffer.getChannelData(0);for(let strike=0;strike<36;strike++){const offset=Math.floor(strike*rate/12),base=strike%2?910:760;for(let n=0;n<Math.min(rate*.28,samples.length-offset);n++){const t=n/rate;let value=0;[1,1.483,2.091,2.731,3.917].forEach((ratio,j)=>{value+=Math.sin(2*Math.PI*base*ratio*t)*Math.exp(-t*(15+j*9))/(j+2);});samples[offset+n]+=value*.25*Math.min(1,t/.001);}}for(let n=samples.length-256;n<samples.length;n++)samples[n]*=(samples.length-n)/256;bellSource=alarmAudio.createBufferSource();bellSource.buffer=buffer;bellSource.connect(alarmAudio.destination);bellSource.start();bellSource.stop(alarmAudio.currentTime+3);}catch(error){console.warn('Alarm audio unavailable',error);}}
  setInterval(()=>{clock.textContent='⏱ '+timeText();if(timerEnd&&Date.now()>=timerEnd&&!ringed){timerEnd=0;remaining=0;ringed=true;startAlarm();}if(timerEnd||ringed)nativeTimer();},250);
  function timerDialog(){const d=dialog('倒计时');const row=document.createElement('div');row.className='ct-row';d.panel.append(row);const start=seconds=>{remaining=seconds;timerEnd=Date.now()+seconds*1000;ringed=false;playStarSound();};[1,3,5,10].forEach(m=>button(m+' 分钟',()=>start(m*60),row));const input=document.createElement('input');input.type='number';input.min='.1';input.max='180';input.step='.1';input.value='5';input.setAttribute('aria-label','自定义分钟');row.append(input);button('开始',()=>{const m=Number(input.value);if(m>0&&m<=180)start(Math.round(m*60));},row);button('暂停 / 继续',()=>{if(timerEnd){remaining=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));timerEnd=0;}else if(remaining)start(remaining);},d.panel);button('重置',()=>{timerEnd=0;remaining=300;ringed=false;},d.panel);const display=document.createElement('h2');d.panel.append(display);const interval=setInterval(()=>{display.textContent=timeText();if(!d.shell.isConnected)clearInterval(interval);},200);}
  function timerPopup(){
    const d=dialog('倒计时');d.panel.classList.add('ct-countdown');
    const close=d.panel.querySelector('button');close.textContent='×';close.setAttribute('aria-label',tr('关闭'));close.className='ct-popup-close';
    const dismiss=()=>{if(ringed)ringed=false;nativeTimer('hide');d.close();};close.onclick=dismiss;d.shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopImmediatePropagation();dismiss();}},true);
    const face=document.createElement('div');face.className='ct-timer-face';d.panel.append(face);
    const makeField=(label,max)=>{const wrap=document.createElement('label'),input=document.createElement('input');input.type='number';input.min=0;input.max=max;input.setAttribute('aria-label',label);const caption=document.createElement('span');caption.textContent=label;wrap.append(input,caption);face.append(wrap);return input;};
    const minutes=makeField(['分钟','Minutes','الدقائق'][langIndex()],180);const colon=document.createElement('b');colon.textContent=':';face.append(colon);const seconds=makeField(['秒','Seconds','الثواني'][langIndex()],59);
    let dirty=false;const refresh=()=>{if(dirty&&!timerEnd)return;const s=timerEnd?Math.max(0,Math.ceil((timerEnd-Date.now())/1000)):remaining;minutes.value=Math.floor(s/60);seconds.value=String(s%60).padStart(2,'0');};refresh();
    minutes.oninput=seconds.oninput=()=>{dirty=true;};
    const presets=document.createElement('div');presets.className='ct-timer-presets';face.before(presets);
    [1,3,5].forEach(m=>button(m+' 分钟',()=>{stopAlarm();timerEnd=0;remaining=m*60;ringed=false;dirty=false;refresh();},presets));
    const status=document.createElement('div');status.className='ct-timer-status';status.setAttribute('role','status');d.panel.append(status);
    const actions=document.createElement('div');actions.className='ct-timer-actions';d.panel.append(actions);
    const run=button('▶ '+tr('开始'),()=>{stopAlarm();if(timerEnd){remaining=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));timerEnd=0;nativeTimer('hide');}else{const m=Number(minutes.value),s=Number(seconds.value);if(!Number.isInteger(m)||!Number.isInteger(s)||m<0||m>180||s<0||s>59||m*60+s<=0)return;remaining=m*60+s;alarmAudio||=new (window.AudioContext||window.webkitAudioContext)();alarmAudio.resume();timerEnd=Date.now()+remaining*1000;ringed=false;dirty=false;nativeTimer('show');d.close();}refresh();},actions);
    button('↺ '+tr('重置'),()=>{stopAlarm();timerEnd=0;remaining=300;ringed=false;dirty=false;nativeTimer('hide');refresh();},actions);
    const update=()=>{refresh();d.panel.classList.toggle('ct-timer-finished',ringed);status.textContent=ringed?['时间到⌛️','Time is up ⌛️','انتهى الوقت ⌛️'][langIndex()]:'';minutes.disabled=seconds.disabled=Boolean(timerEnd);run.textContent=timerEnd?['⏸ 暂停','⏸ Pause','⏸ إيقاف مؤقت'][langIndex()]:'▶ '+tr('开始');};update();
    const tick=setInterval(()=>{if(!d.shell.isConnected){clearInterval(tick);return;}update();},200);
  }
  function captureGroupRects(){const c=cur(),rects=new Map(),cards=[...grid.querySelectorAll('.stu:not(.ct-add)')];cards.forEach((card,i)=>{const id=card.dataset.studentId||c?.ids?.[i];if(id)rects.set(id,card.getBoundingClientRect());});groupTransitionRects=rects;}
  function animateGroupLayout(byId){const from=groupTransitionRects;groupTransitionRects=null;if(!from?.size)return;requestAnimationFrame(()=>{for(const [id,card] of byId){const old=from.get(id),next=card.getBoundingClientRect();if(!old||!next.width||!next.height)continue;const dx=old.left-next.left,dy=old.top-next.top,sx=old.width/next.width,sy=old.height/next.height;card.animate([{transformOrigin:'top left',transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`,opacity:.84},{transformOrigin:'top left',transform:'translate(0,0) scale(1)',opacity:1}],{duration:850,easing:'cubic-bezier(.22,.8,.22,1)',fill:'both'});}});}
  function randomizeHomeGroups(size=5){const c=cur();if(!c?.ids?.length)return;homeTierMode=false;selectedTierStudents.clear();captureGroupRects();const ids=[...c.ids];for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}const n=Math.max(1,Math.ceil(ids.length/Math.max(1,Number(size)||5)));c.classroomGroups=Array.from({length:n},()=>[]);c.groupAwards=Array.from({length:n},()=>[]);c.groupAvatars=Array.from({length:n},(_,i)=>i%6);ids.forEach((id,i)=>c.classroomGroups[i%n].push(id));save();}
  function moveHomeGroupStudent(id,toGroup,beforeId=''){const c=cur(),from=c.classroomGroups.findIndex(ids=>ids.includes(id));if(from<0)return;captureGroupRects();c.classroomGroups[from]=c.classroomGroups[from].filter(x=>x!==id);const target=c.classroomGroups[toGroup],at=beforeId?target.indexOf(beforeId):-1;target.splice(at<0?target.length:at,0,id);save();render();}
  function addHomeGroupStar(groupIndex,ids){const c=cur(),eligible=ids.filter(id=>{const i=c.ids.indexOf(id);return i>=0&&[0,2].includes(c.scores[i].att);});if(!eligible.length)return;c.groupAwards=Array.from({length:c.classroomGroups.length},(_,i)=>Array.isArray(c.groupAwards?.[i])?c.groupAwards[i]:[]);c.groupAwards[groupIndex].push([...eligible]);award(eligible);requestAnimationFrame(()=>{const column=grid.querySelector('[data-home-group="'+groupIndex+'"]');column?.classList.add('ct-group-flash');setTimeout(()=>column?.classList.remove('ct-group-flash'),700);});}
  function applyHomeGroups(){const c=cur();if(!homeGroupMode||!c?.classroomGroups?.length)return;document.body.classList.add('ct-overview');const cards=[...grid.querySelectorAll(':scope > .stu:not(.ct-add)')],byId=new Map();cards.forEach((card,i)=>{card.dataset.studentId=c.ids[i];byId.set(c.ids[i],card);});grid.replaceChildren();grid.classList.add('ct-home-group-mode');const board=document.createElement('div');board.className='ct-home-group-board';board.dir=langIndex()===2?'rtl':'ltr';board.style.setProperty('--ct-home-groups',c.classroomGroups.length);grid.append(board);c.groupAwards=Array.from({length:c.classroomGroups.length},(_,i)=>Array.isArray(c.groupAwards?.[i])?c.groupAwards[i]:[]);c.classroomGroups.forEach((ids,groupIndex)=>{const column=document.createElement('section');column.className='ct-home-group-column';column.dataset.homeGroup=groupIndex;const header=document.createElement('div');header.className='ct-home-group-header';const identity=document.createElement('h3');identity.append(groupAvatar(groupIndex),groupIdentity(groupIndex));const score=document.createElement('strong');score.textContent='⭐ '+c.groupAwards[groupIndex].length;score.className='ct-home-group-score';const plus=button('＋⭐',()=>addHomeGroupStar(groupIndex,ids),header);plus.className='ct-home-group-add';header.prepend(identity,score);column.append(header);ids.filter(id=>byId.has(id)).forEach(id=>{const card=byId.get(id);card.querySelectorAll('.ct-group-badge').forEach(x=>x.remove());card.draggable=true;card.addEventListener('dragstart',e=>{card.classList.add('ct-dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id);});card.addEventListener('dragend',()=>{card.classList.remove('ct-dragging');grid.querySelectorAll('.ct-drop-target').forEach(x=>x.classList.remove('ct-drop-target'));});card.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation();card.classList.add('ct-drop-target');});card.addEventListener('dragleave',()=>card.classList.remove('ct-drop-target'));card.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();moveHomeGroupStudent(e.dataTransfer.getData('text/plain'),groupIndex,id);});column.append(card);});column.addEventListener('dragover',e=>{e.preventDefault();column.classList.add('ct-drop-target');});column.addEventListener('dragleave',e=>{if(!column.contains(e.relatedTarget))column.classList.remove('ct-drop-target');});column.addEventListener('drop',e=>{e.preventDefault();column.classList.remove('ct-drop-target');moveHomeGroupStudent(e.dataTransfer.getData('text/plain'),groupIndex);});board.append(column);});const maxMembers=Math.max(1,...c.classroomGroups.map(ids=>ids.length)),available=Math.max(360,innerHeight-board.getBoundingClientRect().top-18),cardHeight=Math.max(66,Math.min(150,Math.floor((available-82-(maxMembers-1)*7)/maxMembers)));board.style.setProperty('--ct-home-height',available+'px');board.style.setProperty('--ct-home-card-height',cardHeight+'px');board.classList.toggle('ct-home-compact',cardHeight<105);updateGroupMenu();translateTools();animateGroupLayout(byId);}
  function groupPopup(){const c=cur();if(!c?.ids?.length)return;const d=dialog(['每组几位学生？','Students per group','عدد الطلاب في المجموعة'][langIndex()]);d.shell.classList.add('ct-group-size-shell');d.panel.classList.add('ct-group-size-dialog');const heading=d.panel.querySelector('h2'),close=d.panel.querySelector(':scope > button');close.textContent='×';close.className='ct-group-size-close';const start=size=>{captureGroupRects();randomizeHomeGroups(size);homeGroupMode=true;d.close();render();};const choices=document.createElement('div');choices.className='ct-group-size-choices';d.panel.append(choices);[2,3,4,5,6].forEach(size=>button(String(size),()=>start(size),choices));const custom=document.createElement('div');custom.className='ct-group-custom-size';custom.hidden=true;const stepper=document.createElement('div');stepper.className='ct-group-custom-stepper';const input=document.createElement('input');input.type='number';input.min='1';input.max=String(c.ids.length);input.value=String(Math.min(7,c.ids.length));input.setAttribute('aria-label',tr('自定义人数'));button('−',()=>{input.value=String(Math.max(1,(Number(input.value)||1)-1));},stepper);stepper.append(input);button('＋',()=>{input.value=String(Math.min(c.ids.length,(Number(input.value)||1)+1));},stepper);custom.append(stepper);const confirm=button(tr('开始分组'),()=>start(Math.max(1,Math.min(c.ids.length,Math.floor(Number(input.value)||1)))),custom);confirm.className='ct-group-custom-confirm';button('＋',()=>{choices.hidden=true;custom.hidden=false;heading.textContent=tr('自定义人数');input.focus();input.select();},choices);d.panel.append(custom);translateTools();}
  Object.assign(copy,{'基础':['基础','Foundation','أساسي'],'巩固':['巩固','Consolidation','تعزيز'],'拓展':['拓展','Extension','توسع'],'待分配':['待分配','Unassigned','غير مصنف'],'保存分层':['保存分层','Save tiers','حفظ المستويات'],'已保存':['已保存','Saved','تم الحفظ'],'添加层级':['添加层级','Add tier','إضافة مستوى'],'层级名称':['层级名称','Tier name','اسم المستوى'],'分层仅用于教学安排，不影响成绩。':['分层仅用于教学安排，不影响成绩。','Tiers are for teaching arrangements only, not grades.','المستويات لتنظيم التدريس فقط ولا تؤثر في الدرجات.']});
  const GROUP_IDENTITIES=[
    {zh:'求知',py:'xué zhī',en:'Curiosity',ar:'حب المعرفة'},
    {zh:'创新',py:'chuàng xīn',en:'Innovation',ar:'الابتكار'},
    {zh:'勇敢',py:'yǒng gǎn',en:'Courage',ar:'الشجاعة'},
    {zh:'合作',py:'hé zuò',en:'Cooperation',ar:'التعاون'},
    {zh:'自信',py:'zì xìn',en:'Confidence',ar:'الثقة بالنفس'},
    {zh:'包容',py:'bāo róng',en:'Tolerance',ar:'التسامح'}
  ];
  function groupIdentity(index){const c=cur(),choice=Number.isInteger(c?.groupAvatars?.[index])?c.groupAvatars[index]:index%GROUP_IDENTITIES.length,data=GROUP_IDENTITIES[choice%GROUP_IDENTITIES.length],wrap=document.createElement('span');wrap.className='ct-group-identity';if(langIndex()===0){const pinyin=document.createElement('small');pinyin.textContent=data.py;wrap.append(pinyin);}const name=document.createElement('strong');name.textContent=langIndex()===1?data.en:langIndex()===2?data.ar:data.zh;wrap.append(name);return wrap;}
  function compactGroupIdentity(index){const c=cur(),choice=Number.isInteger(c?.groupAvatars?.[index])?c.groupAvatars[index]:index%GROUP_IDENTITIES.length,data=GROUP_IDENTITIES[choice%GROUP_IDENTITIES.length],wrap=document.createElement('span');wrap.className='ct-group-identity-compact';wrap.textContent=langIndex()===1?data.en:langIndex()===2?data.ar:data.zh+' · '+data.py;return wrap;}
  function groupAvatar(index,choice,suppressNumber=false){const c=cur(),selected=Number.isInteger(choice)?choice:Number.isInteger(c?.groupAvatars?.[index])?c.groupAvatars[index]:index%6,interactive=homeGroupMode&&!Number.isInteger(choice),el=document.createElement(interactive?'button':'span');if(interactive)el.type='button';el.className='ct-avatar ct-avatar-'+(selected%6);el.setAttribute('aria-hidden','true');if(!suppressNumber&&index>=6){const number=document.createElement('b');number.textContent=index+1;el.append(number);}if(interactive){el.classList.add('ct-avatar-selectable');el.removeAttribute('aria-hidden');el.setAttribute('aria-label',tr('选择小组头像'));el.title=tr('选择小组头像');el.onclick=e=>{e.stopPropagation();chooseGroupAvatar(index);};}return el;}
  function chooseGroupAvatar(groupIndex){const c=cur();if(!c?.classroomGroups?.[groupIndex])return;const d=dialog(tr('选择小组头像')),choices=document.createElement('div');choices.className='ct-avatar-choices';d.panel.append(choices);for(let choice=0;choice<6;choice++){const option=button('',()=>{c.groupAvatars=Array.from({length:c.classroomGroups.length},(_,i)=>Number.isInteger(c.groupAvatars?.[i])?c.groupAvatars[i]:i%6);c.groupAvatars[groupIndex]=choice;save();d.close();render();},choices);option.setAttribute('aria-label',tr('选择小组头像')+' '+(choice+1));option.append(groupAvatar(groupIndex,choice,true));}translateTools();}
  function refreshGroupAvatars(){const c=cur();if(!c)return;grid.querySelectorAll('.ct-group-badge').forEach(tag=>{if(tag.querySelector('.ct-avatar'))return;const card=tag.closest('.stu'),i=[...grid.querySelectorAll('.stu:not(.ct-add)')].indexOf(card),g=(c.classroomGroups||[]).findIndex(ids=>ids.includes(c.ids[i]));if(g>=0)tag.prepend(groupAvatar(g));});document.querySelectorAll('.ct-group-cards > section').forEach((section,i)=>{const h=section.querySelector('h3');if(h&&!h.querySelector('.ct-avatar'))h.prepend(groupAvatar(i));});}
  const decorateWithoutAvatars=decorate;decorate=function(){decorateWithoutAvatars();refreshGroupAvatars();const c=cur();grid.querySelectorAll('.ct-manager-crown').forEach(x=>x.remove());grid.querySelectorAll('.stu:not(.ct-add) .fn').forEach((name,i)=>{name.setAttribute('role','button');name.tabIndex=0;name.setAttribute('aria-pressed',String(c.ids[i]===c.managerId));name.title=['点击设置／取消小班长','Click to assign / remove class manager','انقر لتعيين / إلغاء قائد الصف'][langIndex()];});const index=c?.ids?.indexOf(c.managerId);if(index>=0){const crown=document.createElement('span');crown.className='ct-manager-crown';crown.textContent='👑';crown.title=tr('👑 小班长');crown.setAttribute('aria-label',crown.title);grid.querySelectorAll('.stu:not(.ct-add)')[index]?.querySelector('.fn')?.prepend(crown);}};
  Object.assign(copy,{'👑 小班长':['👑 小班长','👑 Class manager','👑 قائد الصف'],'取消小班长':['取消小班长','Remove manager','إلغاء قائد الصف'],'保存':['保存','Save','حفظ'],'暂不指派':['暂不指派','No manager','بدون قائد'],'选择小班长':['选择小班长','Choose class manager','اختيار قائد الصف']});
  function tierSetupSource(c){
    const defaults=[{name:'level 1',ids:[]},{name:'level 2',ids:[]},{name:'level 3',ids:[]}];
    const stored=c.tiers?.length?c.tiers:defaults;
    const legacy=stored.length===3&&stored.every((tier,index)=>tier.name===['基础','巩固','拓展'][index]);
    return stored.map((tier,index)=>({name:legacy?defaults[index].name:tier.name,ids:[...(tier.ids||[])]}));
  }
  function managerPopup(){const c=cur(),d=dialog('👑 小班长'),select=document.createElement('select');select.setAttribute('aria-label',tr('选择小班长'));select.add(new Option(tr('暂不指派'),''));c.ids.forEach((id,i)=>select.add(new Option(c.roster[i],id)));select.value=c.ids.includes(c.managerId)?c.managerId:'';d.panel.append(select);const status=document.createElement('p');status.setAttribute('role','status');d.panel.append(status);const submit=async id=>{const buttons=[...d.panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{const response=await fetch('/api/manager',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:c.excelClass,id})});const result=await response.json();if(!response.ok)throw Error(result.error);c.managerId=id;save();d.close();render();}catch(error){status.textContent=error.message;}finally{buttons.forEach(b=>b.disabled=false);}};button('保存',()=>submit(select.value),d.panel);button('取消小班长',()=>submit(''),d.panel);}
  function legacyTiersPopup(){
    const c=cur(),d=dialog('🪜 分层教学');d.shell.classList.add('ct-groups-fullscreen');d.panel.classList.add('ct-groups','ct-tiers');
    const hero=document.createElement('div');hero.className='ct-group-hero';hero.textContent='🪜 分层教学';d.panel.prepend(hero);
    const tiers=tierSetupSource(c).map(t=>({name:t.name,ids:t.ids.filter(id=>c.ids.includes(id))}));
    const note=document.createElement('p');note.textContent='分层仅用于教学安排，不影响成绩。';d.panel.append(note);
    const actions=document.createElement('div');actions.className='ct-row';d.panel.append(actions);const status=document.createElement('span');actions.append(status);
    const cards=document.createElement('div');cards.className='ct-group-cards';d.panel.append(cards);
    const show=()=>{cards.replaceChildren();const assigned=new Set(tiers.flatMap(t=>t.ids));[...tiers,{name:'待分配',ids:c.ids.filter(id=>!assigned.has(id))}].forEach((tier,i)=>{const section=document.createElement('section'),heading=document.createElement('h3');heading.append(groupAvatar(i));if(i<tiers.length){const input=document.createElement('input');input.value=tr(tier.name);input.maxLength=60;input.setAttribute('aria-label',tr('层级名称'));input.onchange=()=>{tier.name=input.value.trim()||tier.name;status.textContent='';show();};heading.append(input);}else heading.append(document.createTextNode(tr(tier.name)));section.append(heading);tier.ids.forEach(id=>{const line=document.createElement('div');line.className='ct-member';const name=document.createElement('span');name.textContent=splitName(c.roster[c.ids.indexOf(id)]).first;name.title=c.roster[c.ids.indexOf(id)];const select=document.createElement('select');[...tiers,{name:'待分配'}].forEach((t,j)=>select.add(new Option(tr(t.name),j)));select.value=i;select.onchange=()=>{tiers.forEach(t=>t.ids=t.ids.filter(x=>x!==id));const target=tiers[Number(select.value)];if(target)target.ids.push(id);status.textContent='';show();};line.append(name,select);section.append(line);});cards.append(section);});};
    button('添加层级',()=>{if(tiers.length>=12)return;tiers.push({name:tr('层级名称')+' '+(tiers.length+1),ids:[]});show();},actions);
    button('保存分层',async e=>{e.target.disabled=true;try{const response=await fetch('/api/tiers',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:c.excelClass,tiers})});const result=await response.json();if(!response.ok)throw Error(result.error);c.tiers=JSON.parse(JSON.stringify(tiers));save();status.textContent='已保存';}catch(error){status.textContent=error.message;}finally{e.target.disabled=false;}},actions);show();
  }
  function tiersPopup(){
    const c=cur();if(!c?.ids?.length)return;
    const d=dialog('🪜 分层教学');d.shell.classList.add('ct-tier-setup-shell');d.panel.classList.add('ct-tier-setup');
    const note=document.createElement('p');note.textContent=tr('分层仅用于教学安排，不影响成绩。');d.panel.append(note);
    const list=document.createElement('div');list.className='ct-tier-setup-list';d.panel.append(list);
    const source=tierSetupSource(c).map(t=>({name:t.name,ids:t.ids.filter(id=>c.ids.includes(id))}));
    const draw=()=>{list.replaceChildren();source.forEach((tier,index)=>{const row=document.createElement('div');row.className='ct-tier-setup-row';row.append(groupAvatar(index,index%6,true));const input=document.createElement('input');input.value=tr(tier.name);input.maxLength=30;input.setAttribute('aria-label',tr('层级名称'));input.oninput=()=>tier.name=input.value.trim()||tier.name;row.append(input);if(source.length>1){const remove=button('×',()=>{source.splice(index,1);draw();},row);remove.className='ct-tier-remove';}list.append(row);});};draw();
    const actions=document.createElement('div');actions.className='ct-tier-setup-actions';d.panel.append(actions);
    button('＋ '+tr('添加层级'),()=>{if(source.length<8){source.push({name:tr('层级名称')+' '+(source.length+1),ids:[]});draw();}},actions);
    button(tr('完成设置'),()=>{captureGroupRects();homeGroupMode=false;homeTierMode=true;selectedTierStudents.clear();c.tiers=source.map(t=>({name:t.name,ids:t.ids.filter(id=>c.ids.includes(id))}));save();d.close();render();},actions);
    translateTools();
  }
  function tierCollections(){const c=cur(),tiers=(c.tiers||[]).map(t=>({name:t.name,ids:(t.ids||[]).filter(id=>c.ids.includes(id))})),assigned=new Set(tiers.flatMap(t=>t.ids)),pending=c.ids.filter(id=>!assigned.has(id));return pending.length?[...tiers,{name:'待分配',ids:pending,unassigned:true}]:tiers;}
  function moveTierStudents(ids,toTier,beforeId=''){const c=cur(),wanted=ids.filter(id=>c.ids.includes(id));if(!wanted.length)return;captureGroupRects();for(const tier of c.tiers||[])tier.ids=tier.ids.filter(id=>!wanted.includes(id));if(toTier<(c.tiers||[]).length){const target=c.tiers[toTier].ids,at=beforeId?target.indexOf(beforeId):-1;target.splice(at<0?target.length:at,0,...wanted);}selectedTierStudents.clear();save();render();}
  async function saveHomeTiers(){const c=cur();if(!c?.tiers?.length)return;saveTierMenuButton.disabled=true;try{const response=await fetch('/api/tiers',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({class:c.excelClass,tiers:c.tiers})});const result=await response.json();if(!response.ok)throw Error(result.error);save();const old=saveTierMenuButton.textContent;saveTierMenuButton.textContent='✓ '+tr('已保存');setTimeout(()=>{saveTierMenuButton.textContent=old;},1200);}catch(error){const d=dialog(tr('保存分层'));const message=document.createElement('p');message.className='ct-error';message.textContent=error.message;d.panel.append(message);}finally{saveTierMenuButton.disabled=false;}}
  function applyHomeTiers(){
    const c=cur();if(!homeTierMode||!c?.tiers?.length)return;
    const cards=[...grid.querySelectorAll(':scope > .stu:not(.ct-add)')],byId=new Map();cards.forEach((original,i)=>{const card=document.createElement('div');card.className='stu ct-tier-name-card';card.dataset.studentId=c.ids[i];const name=document.createElement('div');name.className='ct-tier-student-name';name.textContent=c.roster[i];card.append(name);byId.set(c.ids[i],card);});
    grid.replaceChildren();grid.classList.add('ct-home-group-mode','ct-home-tier-mode');const board=document.createElement('div');board.className='ct-home-group-board ct-home-tier-board';board.dir=langIndex()===2?'rtl':'ltr';const collections=tierCollections();board.style.setProperty('--ct-home-groups',collections.length);grid.append(board);
    collections.forEach((tier,tierIndex)=>{const column=document.createElement('section');column.className='ct-home-group-column ct-home-tier-column'+(tier.unassigned?' ct-tier-unassigned':'');column.dataset.homeTier=tierIndex;const header=document.createElement('button');header.type='button';header.className='ct-home-group-header ct-home-tier-header';header.title=tr('点击层级标题可移动已选择的学生');const heading=document.createElement('h3');heading.append(groupAvatar(tierIndex,tierIndex%6,true));const title=document.createElement('strong');title.textContent=tr(tier.name);heading.append(title);const count=document.createElement('span');count.className='ct-tier-count';count.textContent=tier.ids.length;header.append(heading,count);header.onclick=()=>{if(selectedTierStudents.size)moveTierStudents([...selectedTierStudents],tierIndex);};column.append(header);
      tier.ids.filter(id=>byId.has(id)).forEach(id=>{const card=byId.get(id);card.querySelectorAll('.ct-group-badge').forEach(x=>x.remove());card.draggable=true;card.classList.toggle('ct-tier-selected',selectedTierStudents.has(id));card.onclick=e=>{if(e.target.closest('button,.fn,.rest,.star-display,.warning-note'))return;e.stopPropagation();selectedTierStudents.has(id)?selectedTierStudents.delete(id):selectedTierStudents.add(id);card.classList.toggle('ct-tier-selected',selectedTierStudents.has(id));};card.addEventListener('dragstart',e=>{card.classList.add('ct-dragging');const moving=selectedTierStudents.has(id)?[...selectedTierStudents]:[id];e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',JSON.stringify(moving));});card.addEventListener('dragend',()=>{card.classList.remove('ct-dragging');grid.querySelectorAll('.ct-drop-target').forEach(x=>x.classList.remove('ct-drop-target'));});card.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation();card.classList.add('ct-drop-target');});card.addEventListener('dragleave',()=>card.classList.remove('ct-drop-target'));card.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();let moving=[];try{moving=JSON.parse(e.dataTransfer.getData('text/plain'));}catch{}moveTierStudents(moving,tierIndex,id);});column.append(card);});column.addEventListener('dragover',e=>{e.preventDefault();column.classList.add('ct-drop-target');});column.addEventListener('dragleave',e=>{if(!column.contains(e.relatedTarget))column.classList.remove('ct-drop-target');});column.addEventListener('drop',e=>{e.preventDefault();column.classList.remove('ct-drop-target');let moving=[];try{moving=JSON.parse(e.dataTransfer.getData('text/plain'));}catch{}moveTierStudents(moving,tierIndex);});board.append(column);});
    board.querySelectorAll('.stu').forEach(card=>{const id=card.dataset.studentId,toggle=e=>{e.stopPropagation();selectedTierStudents.has(id)?selectedTierStudents.delete(id):selectedTierStudents.add(id);const selected=selectedTierStudents.has(id);card.classList.toggle('ct-tier-selected',selected);card.setAttribute('aria-pressed',String(selected));select.setAttribute('aria-pressed',String(selected));};const select=document.createElement('span');select.textContent='✓';select.className='ct-tier-select-button';select.setAttribute('aria-hidden','true');select.setAttribute('aria-pressed',String(selectedTierStudents.has(id)));card.append(select);card.onclick=toggle;card.setAttribute('role','button');card.tabIndex=0;card.setAttribute('aria-label',tr('选择')+' '+c.roster[c.ids.indexOf(id)]);card.setAttribute('aria-pressed',String(selectedTierStudents.has(id)));card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(e);}};});
    board.querySelectorAll('.ct-home-tier-column').forEach((column,index)=>{const tier=collections[index];if(tier.unassigned)return;const move=column.querySelector('.ct-home-tier-header'),header=document.createElement('div');header.className='ct-home-group-header ct-home-tier-header ct-tier-award-header';move.className='ct-tier-move-heading';move.before(header);header.append(move);const key=JSON.stringify([bonusKey(c),tier.name,index]),score=document.createElement('strong');score.className='ct-home-group-score';score.textContent='⭐ '+(c.tierAwards?.[key]||0);header.append(score);const plus=button('＋⭐',e=>{e.stopPropagation();if(grid.dataset.lessonReady!=='true')return;const eligible=tier.ids.filter(id=>{const i=c.ids.indexOf(id);return i>=0&&[0,2].includes(c.scores[i].att);});if(!eligible.length)return;c.tierAwards||={};c.tierAwards[key]=(c.tierAwards[key]||0)+1;award(eligible);requestAnimationFrame(()=>{const target=grid.querySelector('[data-home-tier="'+index+'"]');target?.classList.add('ct-group-flash');const feedback=document.createElement('span');feedback.className='ct-tier-award-feedback';feedback.textContent='＋⭐';target?.append(feedback);setTimeout(()=>{target?.classList.remove('ct-group-flash');feedback.remove();},900);});},header);plus.className='ct-home-group-add';plus.disabled=grid.dataset.lessonReady!=='true';});
    const maxMembers=Math.max(1,...collections.map(t=>t.ids.length)),available=Math.max(360,innerHeight-board.getBoundingClientRect().top-18),cardHeight=Math.max(64,Math.min(150,Math.floor((available-82-(maxMembers-1)*7)/maxMembers)));board.style.setProperty('--ct-home-height',available+'px');board.style.setProperty('--ct-home-card-height',cardHeight+'px');board.classList.toggle('ct-home-compact',cardHeight<105);updateGroupMenu();translateTools();animateGroupLayout(byId);
  }
  let strokes=[],whiteboardPages=[[]],whiteboardPage=0;
  try{const saved=JSON.parse(localStorage.getItem('classroom.whiteboard.pages')||'null');if(saved?.pages?.length&&saved.pages.every(Array.isArray)){whiteboardPages=saved.pages;whiteboardPage=Math.max(0,Math.min(saved.index||0,whiteboardPages.length-1));}else{const legacy=JSON.parse(localStorage.getItem('classroom.whiteboard')||'[]');whiteboardPages=[Array.isArray(legacy)?legacy:[]];}strokes=whiteboardPages[whiteboardPage];}catch{}
  function whiteboard(){const d=dialog('手写白板');d.panel.classList.add('ct-whiteboard');const row=document.createElement('div');row.className='ct-row';d.panel.append(row);const color=document.createElement('input');color.type='color';color.value='#171717';color.setAttribute('aria-label',tr('画笔颜色'));const palette=document.createElement('div');palette.className='ct-whiteboard-palette';const colorLabel=document.createElement('label');colorLabel.textContent='🎨 '+tr('画笔颜色');colorLabel.append(color);palette.append(colorLabel);row.append(palette);const width=document.createElement('input');width.type='range';width.min='1';width.max='20';width.value='4';width.setAttribute('aria-label','画笔粗细');row.append(width);let erase=false;const eraser=button('橡皮',()=>{erase=!erase;eraser.textContent=tr(erase?'切回画笔':'橡皮');},row);const canvas=document.createElement('canvas');d.panel.append(canvas);const ctx=canvas.getContext('2d');const persist=()=>{whiteboardPages[whiteboardPage]=strokes;try{localStorage.setItem('classroom.whiteboard.pages',JSON.stringify({pages:whiteboardPages,index:whiteboardPage}));}catch{}};
    eraser.onclick=()=>{erase=!erase;eraser.textContent=(erase?'✏️ ':'🧽 ')+tr(erase?'切回画笔':'橡皮');};
    const swatches=[];const selectColor=()=>{erase=false;eraser.textContent='🧽 '+tr('橡皮');swatches.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color.value)));};
    [['#171717','黑色','Black','أسود'],['#e53935','红色','Red','أحمر'],['#1976d2','蓝色','Blue','أزرق'],['#218c50','绿色','Green','أخضر'],['#f5a623','橙色','Orange','برتقالي'],['#8e44ad','紫色','Purple','بنفسجي']].forEach(([value,...names])=>{const b=button('',()=>{color.value=value;selectColor();},palette);b.className='ct-whiteboard-swatch';b.dataset.color=value;b.style.background=value;b.title=names[langIndex()];b.setAttribute('aria-label',b.title);swatches.push(b);});color.oninput=selectColor;selectColor();
    const paging=document.createElement('div');paging.className='ct-whiteboard-paging';row.append(paging);const previous=button(['← 上一页','← Previous','السابق →'][langIndex()],()=>turnPage(whiteboardPage-1),paging);const pageNumber=document.createElement('span');pageNumber.setAttribute('aria-live','polite');paging.append(pageNumber);const next=button(['下一页 →','Next →','← التالي'][langIndex()],()=>turnPage(whiteboardPage+1),paging);button(['＋ 新增页','＋ New page','＋ صفحة جديدة'][langIndex()],()=>{whiteboardPages.push([]);turnPage(whiteboardPages.length-1);},paging);
    function updatePages(){pageNumber.textContent=[`第 ${whiteboardPage+1} / ${whiteboardPages.length} 页`,`Page ${whiteboardPage+1} / ${whiteboardPages.length}`,`الصفحة ${whiteboardPage+1} / ${whiteboardPages.length}`][langIndex()];previous.disabled=whiteboardPage===0;next.disabled=whiteboardPage===whiteboardPages.length-1;}
    function turnPage(index){if(index<0||index>=whiteboardPages.length)return;active=null;persist();whiteboardPage=index;strokes=whiteboardPages[index];persist();updatePages();draw();}updatePages();
    const closeButton=d.panel.querySelector(':scope > button');closeButton.className='ct-popup-close';closeButton.textContent='×';closeButton.setAttribute('aria-label',tr('关闭'));
    function draw(){const r=canvas.getBoundingClientRect();canvas.width=Math.round(r.width*devicePixelRatio);canvas.height=Math.round(r.height*devicePixelRatio);ctx.scale(devicePixelRatio,devicePixelRatio);ctx.fillStyle='white';ctx.fillRect(0,0,r.width,r.height);for(const s of strokes){ctx.strokeStyle=s.color;ctx.lineWidth=s.width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();s.points.forEach((p,i)=>{if(i)ctx.lineTo(p[0]*r.width,p[1]*r.height);else ctx.moveTo(p[0]*r.width,p[1]*r.height);});ctx.stroke();}}
    button('↶ '+tr('撤销'),()=>{strokes.pop();draw();persist();},row);button('🗑️ '+['清空本页','Clear page','مسح الصفحة'][langIndex()],()=>{if(confirm(tr('清空当前板书？'))){strokes=[];draw();persist();}},row);row.append(paging);let active;
    const header=document.createElement('div');header.className='ct-whiteboard-header';const heading=d.panel.querySelector('h2');d.panel.prepend(header);header.append(heading,row,closeButton);heading.textContent='✍️ '+tr('手写白板');
    const point=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];};canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);active={color:erase?'#ffffff':color.value,width:erase?Number(width.value)*5:Number(width.value),points:[point(e)]};strokes.push(active);};canvas.onpointermove=e=>{if(active){active.points.push(point(e));draw();}};canvas.onpointerup=canvas.onpointercancel=()=>{active=null;persist();};const observer=new ResizeObserver(draw);observer.observe(canvas);const close=d.close;d.close=()=>{observer.disconnect();persist();close();};closeButton.onclick=d.close;d.shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopImmediatePropagation();d.close();}},true);translateTools();requestAnimationFrame(draw);
  }
  function groups(){const c=cur(),d=dialog('分组');const row=document.createElement('div');row.className='ct-row';d.panel.append(row);const mode=document.createElement('select');['按组数','按每组人数'].forEach(t=>mode.add(new Option(t,t)));row.append(mode);const count=document.createElement('input');count.type='number';count.min='1';count.max='40';count.value='4';count.setAttribute('aria-label','分组数量');row.append(count);const body=document.createElement('div');d.panel.append(body);
    const ensureAwards=()=>{c.groupAwards=Array.from({length:c.classroomGroups?.length||0},(_,i)=>Array.isArray(c.groupAwards?.[i])?c.groupAwards[i]:[]);};
    const animateStar=(source,target,section)=>{const star=document.createElement('span');star.className='ct-group-flying-star';star.textContent='⭐';document.body.append(star);const a=source.getBoundingClientRect(),b=target.getBoundingClientRect();star.style.left=(a.left+a.width/2)+'px';star.style.top=(a.top+a.height/2)+'px';star.style.setProperty('--ct-star-x',(b.left+b.width/2-a.left-a.width/2)+'px');star.style.setProperty('--ct-star-y',(b.top+b.height/2-a.top-a.height/2)+'px');star.addEventListener('animationend',()=>star.remove());section.classList.remove('ct-group-flash');requestAnimationFrame(()=>section.classList.add('ct-group-flash'));setTimeout(()=>section.classList.remove('ct-group-flash'),700);};
    const addGroupStar=(groupIndex,ids,source,target,section)=>{const eligible=ids.filter(id=>{const i=c.ids.indexOf(id);return i>=0&&[0,2].includes(c.scores[i].att);});if(!eligible.length)return;ensureAwards();c.groupAwards[groupIndex].push([...eligible]);award(eligible);animateStar(source,target,section);show();};
    const moveStudent=(id,toGroup,beforeId='')=>{const from=c.classroomGroups.findIndex(ids=>ids.includes(id));if(from<0)return;c.classroomGroups[from]=c.classroomGroups[from].filter(x=>x!==id);const target=c.classroomGroups[toGroup],at=beforeId?target.indexOf(beforeId):-1;target.splice(at<0?target.length:at,0,id);save();show();decorate();};
    const show=()=>{ensureAwards();body.replaceChildren();(c.classroomGroups||[]).forEach((ids,i)=>{const section=document.createElement('section');section.className='ct-group-section';section.dataset.groupIndex=i;const header=document.createElement('div');header.className='ct-group-header';const h=document.createElement('h3');h.append(groupIdentity(i));const score=document.createElement('strong');score.className='ct-group-score';score.textContent='⭐ '+c.groupAwards[i].length;const actions=document.createElement('div');actions.className='ct-group-star-actions';button('＋⭐',e=>addGroupStar(i,ids,e.currentTarget,score,section),actions);header.append(h,score,actions);section.append(header);ids.filter(id=>c.ids.includes(id)).forEach(id=>{const studentIndex=c.ids.indexOf(id),full=c.roster[studentIndex],parts=splitName(full),line=document.createElement('div');line.className='ct-member ct-group-student-card';line.draggable=true;line.dataset.studentId=id;const number=document.createElement('b');number.className='ct-group-student-number';number.textContent=(studentIndex+1)+'.';const attendance=document.createElement('span');attendance.className='ct-group-student-attendance';attendance.textContent=[0,2].includes(c.scores[studentIndex].att)?'✓ 出勤':'';const first=document.createElement('strong');first.className='ct-group-student-first';first.textContent=parts.first;const rest=document.createElement('small');rest.className='ct-group-student-rest';rest.textContent=parts.rest;line.append(number,attendance,first,rest);line.addEventListener('dragstart',e=>{line.classList.add('ct-dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id);});line.addEventListener('dragend',()=>{line.classList.remove('ct-dragging');body.querySelectorAll('.ct-drop-target').forEach(x=>x.classList.remove('ct-drop-target'));});line.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation();line.classList.add('ct-drop-target');});line.addEventListener('dragleave',()=>line.classList.remove('ct-drop-target'));line.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();moveStudent(e.dataTransfer.getData('text/plain'),i,id);});section.append(line);});section.addEventListener('dragover',e=>{e.preventDefault();section.classList.add('ct-drop-target');});section.addEventListener('dragleave',e=>{if(!section.contains(e.relatedTarget))section.classList.remove('ct-drop-target');});section.addEventListener('drop',e=>{e.preventDefault();section.classList.remove('ct-drop-target');moveStudent(e.dataTransfer.getData('text/plain'),i);});body.append(section);});};
    button('随机分组',()=>{const ids=[...c.ids];for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}const v=Math.max(1,Math.min(40,Math.floor(Number(count.value)||1))),n=mode.value==='按组数'?Math.min(v,ids.length):Math.ceil(ids.length/v);c.classroomGroups=Array.from({length:n},()=>[]);c.groupAwards=Array.from({length:n},()=>[]);ids.forEach((id,i)=>c.classroomGroups[i%n].push(id));save();show();decorate();},row);
    button('退出分组',()=>{c.classroomGroups=[];save();show();decorate();},row);show();
  }
  let studentPhotos={};
  window.ktReloadPhotos=()=>loadStudentPhotos();  // ★ 线上版：全班自拍保存后刷新卡片照片
  async function loadStudentPhotos(){try{const r=await fetch('/api/photos',{headers:{'X-Classroom-Token':window.classroomConnection.token}});if(r.ok){studentPhotos=await r.json();paintPhotos();}}catch{}}
  addEventListener('classroom-ready',loadStudentPhotos);
  if(window.classroomConnection?.token)loadStudentPhotos();
function paintPhotos(){const c=cur();if(!c?.ids)return;grid.querySelectorAll('.stu:not(.ct-add)').forEach((card,i)=>{const id=card.dataset.studentId||c.ids[i];card.querySelectorAll('.ct-photo-slot,.ct-student-photo,.ct-photo-edit').forEach(n=>n.remove());card.classList.add('ct-photo-card');card.classList.toggle('ct-has-photo',Boolean(studentPhotos[id]));const slot=button('',e=>{e.stopPropagation();photoDialog(id,c.roster[c.ids.indexOf(id)]);});slot.className='ct-photo-slot';slot.title=(studentPhotos[id]?['更换或移除照片','Change or remove photo','تغيير الصورة أو إزالتها']:['添加学生照片','Add student photo','إضافة صورة الطالب'])[langIndex()];slot.setAttribute('aria-label',slot.title);slot.addEventListener('pointerdown',e=>e.stopPropagation());if(studentPhotos[id]){const photo=document.createElement('img');photo.className='ct-student-photo';photo.src=studentPhotos[id];photo.alt='';slot.append(photo);}else{slot.innerHTML='<span aria-hidden="true">📷</span><b aria-hidden="true">＋</b>';}const name=card.querySelector('.first,.ct-tier-student-name');if(name){let identity=card.querySelector('.ct-identity');if(!identity){identity=document.createElement('div');identity.className='ct-identity';name.before(identity);const names=document.createElement('div');names.className='ct-identity-names';identity.append(names);names.append(name);const rest=card.querySelector('.rest');if(rest)names.append(rest);}identity.prepend(slot);}else card.prepend(slot);});}
  function photoDialog(id,name){const d=dialog(name),label=t=>t[langIndex()];const input=document.createElement('input');input.type='file';input.accept='image/*';d.panel.append(input);const preview=document.createElement('canvas');preview.width=preview.height=320;preview.className='ct-photo-preview';d.panel.append(preview);const controls=[];[['缩放','Zoom','تكبير'],['左右位置','Horizontal position','الموضع الأفقي'],['上下位置','Vertical position','الموضع الرأسي']].forEach((text,i)=>{const wrap=document.createElement('label');wrap.textContent=label(text);const slider=document.createElement('input');slider.type='range';slider.min=i?'0':'1';slider.max=i?'100':'3';slider.step=i?'1':'.01';slider.value=i?'50':'1';wrap.append(slider);d.panel.append(wrap);controls.push(slider);});let source=null;const ctx=preview.getContext('2d');const draw=()=>{ctx.fillStyle='#eee';ctx.fillRect(0,0,320,320);if(!source)return;const scale=Math.max(320/source.width,320/source.height)*Number(controls[0].value),w=source.width*scale,h=source.height*scale;ctx.drawImage(source,(320-w)*controls[1].value/100,(320-h)*controls[2].value/100,w,h);};controls.forEach(s=>s.oninput=draw);input.onchange=()=>{const file=input.files[0];if(!file)return;const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{source=img;controls.forEach((s,i)=>s.value=i?'50':'1');draw();URL.revokeObjectURL(url);};img.onerror=()=>{URL.revokeObjectURL(url);error.textContent=label(['无法读取图片','Cannot read image','تعذر قراءة الصورة']);};img.src=url;};const error=document.createElement('p');error.className='ct-error';d.panel.append(error);async function commit(photo){try{const r=await fetch('/api/photo',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify({id,photo})});const result=await r.json();if(!r.ok)throw Error(result.error);if(photo)studentPhotos[id]=photo;else delete studentPhotos[id];d.close();paintPhotos();}catch(e){error.textContent=e.message;}}button(label(['保存照片','Save photo','حفظ الصورة']),()=>{if(source)commit(preview.toDataURL('image/jpeg',.8));},d.panel);if(studentPhotos[id])button(label(['移除照片','Remove photo','إزالة الصورة']),()=>commit(''),d.panel);
    let revision=0,phoneSession=null,poll=null;
    const api=async(path,body)=>{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify(body)});const result=await r.json();if(!r.ok)throw Error(result.error);return result;};
    const adjust=document.createElement('details'),summary=document.createElement('summary');summary.textContent=label(['手动微调（可选）','Fine-tune (optional)','تعديل يدوي (اختياري)']);adjust.append(summary);controls.forEach(s=>adjust.append(s.parentElement));preview.after(adjust);
    async function loadImage(url){const current=++revision;const img=new Image();img.src=url;await img.decode();if(current!==revision||!d.shell.isConnected)return;source=img;controls.forEach((s,i)=>s.value=i?'50':'1');draw();error.textContent=label(['正在自动定位头像…','Locating face…','جار تحديد الوجه…']);try{const sample=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(img.width,img.height));sample.width=img.width*scale;sample.height=img.height*scale;sample.getContext('2d').drawImage(img,0,0,sample.width,sample.height);const result=await api('/api/face',{photo:sample.toDataURL('image/jpeg',.85)});if(current!==revision||!d.shell.isConnected)return;if(result.image){const clean=new Image();clean.src=result.image;await clean.decode();if(current!==revision||!d.shell.isConnected)return;const full=document.createElement('canvas');full.width=img.width;full.height=img.height;full.getContext('2d').drawImage(clean,0,0,full.width,full.height);source=full;}const f=result.face;if(f?.length===4){const side=Math.min(img.width,img.height,Math.max(f[2]*img.width*2.4,f[3]*img.height*2.2)),scale=320/side,base=Math.max(320/img.width,320/img.height);controls[0].max='12';controls[0].value=Math.min(12,scale/base);const actual=base*Number(controls[0].value),w=img.width*actual,h=img.height*actual;controls[1].value=w>320?100*((f[0]+f[2]/2)*w-160)/(w-320):50;controls[2].value=h>320?100*((f[1]+f[3]*.60)*h-160)/(h-320):50;draw();error.textContent=result.image?label(['已生成白底头像，请确认后保存','White-background portrait ready. Review and save.','الصورة بخلفية بيضاء جاهزة. راجع واحفظ.']):label(['已定位头像，去背景未成功，可保留原图','Face positioned; background removal unavailable.','تم تحديد الوجه، تعذر إزالة الخلفية.']);}else error.textContent=label(['未检测到人脸，可展开手动微调','No face found. You can fine-tune below.','لم يتم العثور على وجه. يمكنك التعديل يدوياً.']);}catch(e){error.textContent=e.message;}}
    input.onchange=async()=>{const file=input.files[0];if(!file)return;const url=URL.createObjectURL(file);try{await loadImage(url);}catch(e){error.textContent=e.message;}finally{URL.revokeObjectURL(url);}};
    const phone=button(label(['📱 用我的手机拍','📱 Use my phone','📱 استخدم هاتفي']),async()=>{phone.disabled=true;try{const info=await api('/api/phone-photo',{});phoneSession=info.session;const link=document.createElement('input');link.readOnly=true;link.value=info.url;link.style.width='100%';link.onclick=()=>link.select();const note=document.createElement('p');note.textContent=label(['手机与电脑连接同一 Wi-Fi，在手机打开此链接拍照；10分钟有效。','Use the same Wi-Fi and open this link on your phone. Valid for 10 minutes.','اتصل بنفس شبكة Wi-Fi وافتح الرابط على الهاتف. صالح لمدة 10 دقائق.']);if(info.online){note.textContent=label(['用手机扫下面的二维码（或打开链接）拍照，不用连同一个 Wi-Fi；10分钟有效，可以连拍。','Scan the QR code with your phone (or open the link). No shared Wi-Fi needed. Valid for 10 minutes.','امسح رمز QR بالهاتف أو افتح الرابط. صالح لمدة 10 دقائق.']);const qr=document.createElement('div');qr.className='ct-phone-qr';qr.style.cssText='width:200px;margin:8px auto;background:#fff;padding:8px;border-radius:10px';try{const q=qrcode(0,'M');q.addData(info.url);q.make();qr.innerHTML=q.createSvgTag(4,8);const svg=qr.querySelector('svg');if(svg){svg.style.width='100%';svg.style.height='auto';}}catch{}phone.after(note,qr,link);}else phone.after(note,link);poll=setInterval(async()=>{if(!d.shell.isConnected){clearInterval(poll);api('/api/phone-photo',{session:phoneSession,cancel:true}).catch(()=>{});return;}try{const result=await api('/api/phone-photo',{session:phoneSession});if(result.expired){clearInterval(poll);phone.disabled=false;note.textContent=label(['链接已过期，请重新连接','Link expired. Reconnect.','انتهت صلاحية الرابط. أعد الاتصال.']);}if(result.photo)await loadImage(result.photo);}catch(e){error.textContent=e.message;}},1500);}catch(e){error.textContent=e.message;phone.disabled=false;}},d.panel);input.after(phone);phone.title=label(['老师用自己的手机给这个学生拍','Take this student\'s photo with your phone','التقط صورة هذا الطالب بهاتفك']);{const hint=document.createElement('p');hint.style.cssText='margin:6px 0 0;font-size:13px;color:#789';hint.textContent=label(['全班一起拍？课堂工具 → 📸 全班扫码自拍','Whole class? Classroom Tools → 📸 Class QR selfie','للصف كله؟ أدوات الصف ← 📸 صورة ذاتية للصف']);phone.after(hint);}
draw();}
  const photoObserver=new MutationObserver(()=>{if(grid.querySelector('.stu:not(.ct-add)')&&!photoObserver.pending){photoObserver.pending=true;requestAnimationFrame(()=>{photoObserver.disconnect();paintPhotos();paintHistoryTotals();photoObserver.observe(grid,{childList:true,subtree:true});photoObserver.pending=false;});}});photoObserver.observe(grid,{childList:true,subtree:true});
  const alignWarnings=()=>{grid.querySelectorAll('.ct-is-manager.ct-photo-card').forEach(card=>{const crown=card.querySelector('.ct-manager-crown'),photo=card.querySelector('.ct-photo-slot');if(crown&&photo&&!hidePhotos){const size=parseFloat(getComputedStyle(crown).fontSize);crown.style.top=(photo.offsetTop-size*.86)+'px';crown.style.left=(photo.offsetLeft+photo.offsetWidth/2)+'px';}else if(crown&&hidePhotos){crown.style.removeProperty('top');crown.style.removeProperty('left');}});grid.querySelectorAll('.ct-extra-tags').forEach(tags=>{const card=tags.closest('.stu'),warning=card.querySelector('.card-reward-actions .warning-choice');if(!warning)return;const a=card.getBoundingClientRect(),b=warning.getBoundingClientRect();tags.style.bottom=Math.max(0,a.bottom-b.bottom-card.clientTop)+'px';tags.style.right=Math.max(0,a.right-b.left+6)+'px';tags.style.setProperty('--ct-warning-height',b.height+'px');});};
  function fitIdentityNames(){grid.querySelectorAll('.ct-identity-names').forEach(names=>{for(const line of names.querySelectorAll('.first,.rest')){line.style.removeProperty('font-size');const content=line.querySelector('.fn')||line,available=names.clientWidth;if(!available||!content.textContent.trim())continue;const base=parseFloat(getComputedStyle(line).fontSize),range=document.createRange();range.selectNodeContents(content);const natural=range.getBoundingClientRect().width;if(natural>available){line.style.setProperty('font-size',(Math.floor(base*(available-2)/natural*10)/10)+'px','important');}}});}
  new ResizeObserver(()=>{alignWarnings();fitIdentityNames();}).observe(grid);addEventListener('resize',()=>requestAnimationFrame(()=>{alignWarnings();fitIdentityNames();}));
  new MutationObserver(()=>requestAnimationFrame(fitIdentityNames)).observe(grid,{childList:true,subtree:true});
  document.fonts?.ready.then(fitIdentityNames);
  new MutationObserver(()=>requestAnimationFrame(fitIdentityNames)).observe(document.body,{attributes:true,attributeFilter:['class']});
  new MutationObserver(()=>requestAnimationFrame(alignWarnings)).observe(grid,{childList:true,subtree:true});
  const decorateManager=decorate;
  let warningNoteHover=null;
  const hideWarningNote=()=>{warningNoteHover?.remove();warningNoteHover=null;};
  const showWarningNote=(tag,text)=>{hideWarningNote();warningNoteHover=document.createElement('div');warningNoteHover.className='ct-warning-note-hover';warningNoteHover.setAttribute('role','tooltip');warningNoteHover.textContent=text||['暂无备注内容','No note details','لا توجد تفاصيل'][langIndex()];document.body.append(warningNoteHover);const r=tag.getBoundingClientRect(),tip=warningNoteHover.getBoundingClientRect(),gap=8;let left=Math.min(innerWidth-tip.width-gap,Math.max(gap,r.left)),top=r.top-tip.height-gap;if(top<gap)top=Math.min(innerHeight-tip.height-gap,r.bottom+gap);warningNoteHover.style.left=left+'px';warningNoteHover.style.top=top+'px';};
  decorate=function(){hideWarningNote();decorateManager();const c=cur();grid.querySelectorAll('.ct-manager-label,.ct-manager-trim,.ct-warning-extra').forEach(n=>n.remove());grid.querySelectorAll('.stu:not(.ct-add)').forEach((card,i)=>{
    const manager=c.ids[i]===c.managerId;card.classList.toggle('ct-is-manager',manager);
    if(manager){const crown=card.querySelector('.ct-manager-crown');if(crown){card.append(crown);crown.onclick=e=>{e.stopPropagation();if(!editing)toggleManager(card);};}const trim=document.createElement('span');trim.className='ct-manager-trim';trim.setAttribute('aria-hidden','true');['❦','✦','❦','◆','❦','✦','❦','◆'].forEach(mark=>{const ornament=document.createElement('i');ornament.textContent=mark;trim.append(ornament);});card.append(trim);}
    const note=c.scores[i]?.warningNote||'';const entries=note.split(/；(?![^（]*）)/).filter(Boolean);
    card.querySelectorAll('.warning-presets button').forEach(b=>{if(/辱骂|Insult|شتم/.test(b.textContent))b.title=entries.filter(e=>e.startsWith('给老师说脏话')).join('\n');});
    card.querySelectorAll('.ct-extra-tags').forEach(n=>n.remove());
    if(entries.length){card.querySelector('.warning-footer .inline-warning')?.remove();const tags=document.createElement('div');tags.className='ct-extra-tags';card.append(tags);const labels=[['给老师说脏话','🤬 辱骂','🤬 Insulting','🤬 شتم'],['其他','📝 其他','📝 Other','📝 أخرى'],['玩手机','📱 玩手机','📱 Phone','📱 الهاتف'],['多次在教室走动','🚶 走动','🚶 Walking','🚶 التجول'],['打闹','💢 打闹','💢 Rough play','💢 مشاغبة'],['大声说话','🗣️ 大声说话','🗣️ Loud talking','🗣️ صوت مرتفع'],['出去不回来','🚪 出去不回来','🚪 No return','🚪 لا يعود'],['逃跑','🏃 逃跑','🏃 Running away','🏃 الهروب'],['来回扔东西','↔️ 扔东西','↔️ Throwing','↔️ رمي الأشياء'],['大声玩游戏','🎮 玩游戏','🎮 Gaming','🎮 اللعب'],['大声放音乐','🎵 放音乐','🎵 Music','🎵 موسيقى'],['打架','🥊 打架','🥊 Fighting','🥊 شجار'],['打牌','打牌♠️','Playing cards ♠️','لعب الورق ♠️']];entries.forEach(entry=>{const label=labels.find(r=>entry===r[0]||entry.startsWith(r[0]+'（'));const isDetailed=/^(给老师说脏话|其他)(?:（备注：|$)/.test(entry),note=entry.match(/（备注：([\s\S]*)）$/)?.[1]||'';const tag=button(label?label[langIndex()+1]:['📝 其他','📝 Other','📝 أخرى'][langIndex()],e=>{e.stopPropagation();hideWarningNote();if(!editing&&grid.dataset.lessonReady==='true')outerWarning(i);},tags);tag.className='ct-warning-extra';tag.title=isDetailed?'':entry;if(isDetailed){tag.setAttribute('aria-label',tag.textContent+' '+note);tag.addEventListener('mouseenter',()=>showWarningNote(tag,note));tag.addEventListener('mouseleave',hideWarningNote);tag.addEventListener('blur',hideWarningNote);}});}
  });};
  const historyTotals=new Map(),historyRequests=new Set();
  window.classroomClearHistory=()=>{historyTotals.clear();};  // ★ 切换学期时清掉缓存的积分
  // ★ 线上版：积分榜带着班级的评分方案（saved.rule），卡片等级按方案算；Mac 版没有 rule，照旧用下面写死的规则
  const ruleGrade=(saved,score,lesson,ready)=>{
    const R=saved.rule,values=saved.categoryValues.map(value=>typeof value==='number'?value:null),oldScores=saved.lessonParticipation||[];
    if(ready&&score&&!score.notTaught&&Number(lesson)<R.lessons){
      const old=oldScores[lesson],eligible=[0,2].includes(score.att),warned=Number(score.warn||0)>0||Boolean((score.warningNote||'').trim()),star=Number(score.star||0);
      const current=!eligible?null:R.type==='levels'?(R.levels[score.level||'']??R.levels['']):(warned?(star>0?R.warnedWithStars:R.warnedNoStars):R.base+star);
      const samples=oldScores.filter(value=>typeof value==='number');let count=samples.length,sum=samples.reduce((a,b)=>a+b,0);
      if(typeof old==='number'){sum-=old;count--;}if(typeof current==='number'){sum+=current;count++;}
      if(count>0)values[1]=typeof R.cap==='number'?Math.min(R.cap,sum/count):sum/count;
    }
    const fin=v=>{const r1=Math.round(v*10)/10;return R.rounding==='ceil_after_round1'?Math.ceil(r1):R.rounding==='round0'?Math.round(r1):r1;};
    const done=values.filter(v=>typeof v==='number');if(!done.length)return {grade:'—',percent:null};
    const percent=Math.round(Math.min(100,done.reduce((s,v)=>s+fin(v),0))*10)/10;
    return {grade:(R.grades.find(([limit])=>limit===null||percent<limit)||[])[1]||'—',percent};
  };
  const liveGrade=(saved,score,lesson,ready)=>{
    if(!saved?.categoryValues)return {grade:saved?.grade||'—',percent:saved?.percent};
    if(saved.rule)return ruleGrade(saved,score,lesson,ready);
    const values=saved.categoryValues.map(value=>typeof value==='number'?value:null),oldScores=saved.lessonParticipation||[];
    if(ready&&score&&!score.notTaught&&Number(lesson)<22){
      const old=oldScores[lesson],eligible=[0,2].includes(score.att),warned=Number(score.warn||0)>0||Boolean((score.warningNote||'').trim());
      const current=eligible?(warned?(Number(score.star||0)>0?4:3):5+Number(score.star||0)):null;  // ★ 每节不封顶
      const samples=oldScores.filter(value=>typeof value==='number');let count=samples.length,sum=samples.reduce((a,b)=>a+b,0);
      if(typeof old==='number'){sum-=old;count--;}if(typeof current==='number'){sum+=current;count++;}
      if(count>0)values[1]=Math.min(10,sum/count);  // ★ 学期平均最高 10
    }
    const maxima=[10,10,20,15,15,15,15],completed=values.map((value,i)=>[typeof value==='number'?Math.ceil(Math.round(value*10)/10):value,maxima[i]]).filter(([value])=>typeof value==='number');  // ★ 进一法
    if(!completed.length)return {grade:'—',percent:null};
    // ★ 卡片等级 = 期末最终总分：未录入的项目按 0 计，与期末汇总一致
    const percent=Math.min(100,completed.reduce((sum,[value])=>sum+value,0));
    const limits=[[50,'F'],[53,'E-'],[57,'E'],[60,'E+'],[63,'D-'],[67,'D'],[70,'D+'],[73,'C-'],[77,'C'],[80,'C+'],[83,'B-'],[87,'B'],[90,'B+'],[93,'A-'],[97,'A'],[Infinity,'A+']];
    return {grade:limits.find(([ceiling])=>percent<ceiling)[1],percent};
  };
  // ★ 学生卡片「⋯」菜单（以后的功能也放这里）
  function studentMenu(id,name){
    const L=(zh,en,ar)=>[zh,en,ar][langIndex()];const d=tidyDialog(name,'ct-student-menu');
    const list=document.createElement('div');list.className='ct-menu-list';d.panel.append(list);
    button(L('🔁 换班级','🔁 Change class','🔁 تغيير الصف'),()=>{d.close();transferDialog(id,name);},list);
  }
  function tidyDialog(title,cls){const d=dialog(title);d.panel.classList.add('ct-tidy',cls);const close=d.panel.querySelector(':scope > button');close.textContent='×';close.className='ct-popup-close';close.setAttribute('aria-label',['关闭','Close','إغلاق'][langIndex()]);return d;}
  function dialogFooter(d){const f=document.createElement('div');f.className='ct-tidy-footer';d.panel.append(f);return f;}
  const applyRoster=(cls,students)=>{if(!cls||!students)return;const prior=new Map((cls.ids||[]).map((sid,i)=>[sid,cls.scores[i]]));cls.ids=students.map(s=>s.id);cls.roster=students.map(s=>s.name);cls.numbers=students.map(s=>String(s.number));cls.joinDates=students.map(s=>s.joinDate||'');cls.scores=cls.ids.map(sid=>prior.get(sid)||{star:0,warn:0,att:0});cls.hist=[];};
  const findClass=name=>data.classes.find(x=>x.excelClass===name);
  async function transferRequest(body){const r=await fetch('/api/transfer',{method:'POST',headers:{'Content-Type':'application/json','X-Classroom-Token':window.classroomConnection.token},body:JSON.stringify(body)});const res=await r.json();if(!r.ok)throw Error(res.error);return res;}
  function transferDialog(id,name){
    const L=(zh,en,ar)=>[zh,en,ar][langIndex()],c=cur();if(!c?.excelClass)return;
    const grade=String(c.excelClass).match(/^\s*(\d+)/)?.[1];
    const options=data.classes.filter(x=>x.excelClass&&x.excelClass!==c.excelClass&&String(x.excelClass).match(/^\s*(\d+)/)?.[1]===grade);
    const d=tidyDialog(L('🔁 换班级','🔁 Change class','🔁 تغيير الصف'),'ct-transfer');
    const who=document.createElement('div');who.className='ct-transfer-name';who.textContent=name;d.panel.append(who);
    const error=document.createElement('p');error.className='ct-error';
    if(!options.length){error.textContent=L('没有同年级的其他班级。','No other class in the same grade.','لا يوجد صف آخر في نفس المستوى.');d.panel.append(error);return;}
    const route=document.createElement('div');route.className='ct-transfer-route';
    const from=document.createElement('span');from.className='ct-transfer-class';from.textContent=c.excelClass;
    const arrow=document.createElement('span');arrow.className='ct-transfer-arrow';arrow.textContent='→';
    const select=document.createElement('select');select.className='ct-transfer-class';options.forEach(x=>select.add(new Option(x.name||x.excelClass,x.excelClass)));
    route.append(from,arrow,select);d.panel.append(route);
    const info=document.createElement('ul');info.className='ct-transfer-info';
    for(const line of [L('全部记录搬到新班：课堂记录、单元测试、PBL、听说分项、星星','All records move: lessons, tests, PBL, listening/speaking, stars','تنتقل كل السجلات: الحصص والاختبارات والمشاريع والنجوم'),
      L('课堂记录按“第几次上课”对应，不看日期','Lessons are matched by count, not by date','تُطابق الحصص بالعدد لا بالتاريخ'),
      L('原班保留记录，标记【已移出】','The old class keeps the records, marked as removed','يحتفظ الصف القديم بالسجلات مع علامة "تم النقل"'),
      L('本节课还没保存的记录不会带走，请先保存','Unsaved records of this lesson do not move; save first','احفظ الحصة الحالية أولًا')]){const li=document.createElement('li');li.textContent=line;info.append(li);}
    d.panel.append(info,error);
    const foot=dialogFooter(d);button(L('取消','Cancel','إلغاء'),()=>d.close(),foot);
    const go=button(L('确认换班','Confirm','تأكيد'),async()=>{go.disabled=true;error.textContent='';
      try{const res=await transferRequest({class:c.excelClass,target:select.value,id});
        applyRoster(c,res.students);applyRoster(findClass(select.value),res.targetStudents);historyTotals.clear();save();render();d.close();
        if(!res.banlan){go.textContent=L('正在同步斑斓…','Syncing Banlan…','مزامنة بانلان…');res.banlan=await banlanMove(c.excelClass,select.value,id);}
        transferDone(res,c.excelClass,select.value);}
      catch(e){error.textContent=e.message;go.disabled=false;}},foot);go.className='primary';
  }
  // ★ 换班后斑斓也跟着换（Mac 版：星星榜换完再请斑斓服务器换；线上版由后台一起换好，res.banlan 已有结果）
  const banlanBase=()=>window.BANLAN_API_BASE||'https://banlan-api.bruce-wu9207.workers.dev';
  async function banlanCall(path,body){
    const link=await (await fetch('/api/banlan-link',{headers:{'X-Classroom-Token':window.classroomConnection?.token||''}})).json();
    if(!link.token)return {moved:false,reason:'星星榜还没登录斑斓（在「在线测试」里登录一次即可）'};
    const r=await fetch(banlanBase()+'/api/ketang/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+link.token},body:JSON.stringify({...body,links:link.classes||{}})});
    const j=await r.json().catch(()=>({}));if(!r.ok)return {moved:false,reason:r.status===401?'斑斓登录已过期，请在「在线测试」里重新登录':(j.error||'斑斓服务器错误 '+r.status)};return j;
  }
  async function banlanMove(source,target,id){try{return await banlanCall('banlan-move',{from:source,to:target,code:id});}catch(e){return {moved:false,reason:'连不上斑斓服务器'};}}
  function transferDone(res,source,target){
    const L=(zh,en,ar)=>[zh,en,ar][langIndex()];const d=tidyDialog(L('✅ 换班完成','✅ Class changed','✅ تم تغيير الصف'),'ct-transfer');
    const p=document.createElement('p');p.style.whiteSpace='pre-wrap';
    p.textContent=L(`${res.name}：${source} → ${target}\n课堂记录搬了 ${res.copied} 次`+(res.na?`；新班多出的 ${res.na} 次记为 N/A（不算缺勤）`:'')+(res.leftover?`；原班多出的 ${res.leftover} 次留在原班，星星 ${res.carriedStars} 颗计入积分榜`:'')+'。\n\n'+(res.banlan?.moved?`✅ 斑斓里也已经换到 ${target}（班级码 ${res.banlan.to}），学生用原来的学号和密码进新班。`:`⚠️ 斑斓没有自动换：${res.banlan?.reason||'未知原因'}。请在斑斓里手动把这个学生换到 ${target}。`),
      `${res.name}: ${source} → ${target}\n${res.copied} lessons moved.`+(res.na?` ${res.na} extra lessons marked N/A.`:'')+(res.leftover?` ${res.leftover} lessons stay in the old class; ${res.carriedStars} stars carried.`:'')+'\n\n'+(res.banlan?.moved?`✅ Also moved in Banlan (${res.banlan.to}).`:`⚠️ Not moved in Banlan: ${res.banlan?.reason||''}`),
      `${res.name}: ${source} → ${target}\n`+(res.banlan?.moved?'✅ تم النقل في بانلان أيضًا.':'⚠️ انقل الطالب أيضًا في بانلان.'));
    const error=document.createElement('p');error.className='ct-error';d.panel.append(p,error);
    const foot=dialogFooter(d);const undo=button(L('撤销换班','Undo','تراجع'),async()=>{undo.disabled=true;error.textContent='';
      try{const r=await transferRequest({action:'undo',undo:res.undo});if(res.banlan?.undo)await banlanCall('banlan-move/undo',{undo:res.banlan.undo}).catch(()=>{});applyRoster(findClass(r.source),r.students);applyRoster(findClass(r.target),r.targetStudents);historyTotals.clear();save();render();d.close();}
      catch(e){error.textContent=e.message;undo.disabled=false;}},foot);
    button(L('完成','Done','تم'),()=>d.close(),foot).className='primary';
  }
  // ★ 星星里程碑：累计到 50、100 颗时弹出恭喜（每个学生每个里程碑只弹一次）
  const MILESTONES=[50,100],lastTotals=new Map();
  const milestoneKey='classroom.star-milestones.v1';
  const readMilestones=()=>{try{return JSON.parse(localStorage.getItem(milestoneKey)||'{}');}catch{return {};}};
  function checkMilestone(cls,id,name,total){
    if(!Number.isFinite(total)||window.classroomTermView)return;const key=cls+'|'+id,prev=lastTotals.get(key);lastTotals.set(key,total);
    if(prev===undefined||total<=prev||grid.dataset.lessonReady!=='true')return;
    const done=readMilestones();const hit=MILESTONES.filter(m=>prev<m&&total>=m&&!(done[key]||[]).includes(m));if(!hit.length)return;
    done[key]=[...(done[key]||[]),...hit];try{localStorage.setItem(milestoneKey,JSON.stringify(done));}catch{}
    celebrate(name,Math.max(...hit));
  }
  function celebrate(name,count){
    const L=(zh,en,ar)=>[zh,en,ar][langIndex()];document.querySelector('.ct-celebrate')?.remove();
    const shell=document.createElement('div');shell.className='ct-celebrate'+(count>=100?' ct-celebrate-100':'');
    const panel=document.createElement('div');panel.className='ct-celebrate-panel';
    const burst=document.createElement('div');burst.className='ct-celebrate-burst';burst.textContent=count>=100?'🏆':'🌟';
    const title=document.createElement('h2');title.textContent=L('恭喜！','Congratulations!','تهانينا!');
    const who=document.createElement('div');who.className='ct-celebrate-name';who.textContent=name;who.dir='auto';
    const msg=document.createElement('div');msg.className='ct-celebrate-msg';msg.textContent=L(`累计获得 ${count} 颗星星！`,`${count} stars collected!`,`جمع ${count} نجمة!`);
    const ok=document.createElement('button');ok.type='button';ok.textContent=L('太棒了','Awesome','رائع');
    panel.append(burst,title,who,msg,ok);shell.append(panel);
    for(let i=0;i<28;i++){const s=document.createElement('span');s.className='ct-celebrate-star';s.textContent=['⭐','🌟','✨'][i%3];s.style.left=Math.random()*100+'%';s.style.animationDelay=(Math.random()*1.2)+'s';s.style.fontSize=(18+Math.random()*26)+'px';shell.append(s);}
    const close=()=>shell.remove();ok.onclick=close;shell.onclick=e=>{if(e.target===shell)close();};
    document.body.append(shell);ok.focus();
    try{const a=new Audio('/showtime-applause.wav');a.volume=.7;a.play().catch(()=>{});setTimeout(()=>{a.pause();},6000);}catch{}
    setTimeout(()=>{if(shell.isConnected)close();},12000);
  }
  function paintHistoryTotals(){
    const c=cur();if(!c?.ids||!c.excelClass)return;
    const cached=historyTotals.get(c.excelClass);
    const totalBadges=[];
    grid.querySelectorAll('.stu:not(.ct-add)').forEach((card,i)=>{
      const actions=card.querySelector('.card-reward-actions');if(!actions)return;
      let badge=card.querySelector('.ct-history-total');if(!badge){badge=document.createElement('div');badge.className='ct-history-total';}
      if(badge.parentElement!==actions||actions.firstElementChild!==badge)actions.prepend(badge);
      const studentId=String(card.dataset.studentId||c.ids[i]),saved=cached?.values.get(studentId),index=c.ids.findIndex(id=>String(id)===studentId),score=c.scores[index];
      // ★ 换班级直接放在卡片上（警告上面，警告始终在最下面）；以后功能多了再收进「⋯」菜单（studentMenu）
      actions.querySelector('.ct-more')?.remove();
      let move=actions.querySelector('.ct-move');if(!move){move=document.createElement('button');move.type='button';move.className='ct-move';}
      const warnBtn=actions.querySelector('.warning-choice');
      if(warnBtn){if(move.nextElementSibling!==warnBtn)actions.insertBefore(move,warnBtn);}else if(actions.lastElementChild!==move)actions.append(move);
      move.textContent=['换班','Class','الصف'][langIndex()];move.title=['换班级','Change class','تغيير الصف'][langIndex()];move.setAttribute('aria-label',move.title);
      move.disabled=grid.dataset.lessonReady!=='true';  // 未选课次时不可用
      move.onclick=e=>{e.stopPropagation();if(move.disabled)return;transferDialog(studentId,c.roster[index]||'');};
      // ★ 项目组标准版：卡片底部横排 Excellent / Normal / Poor（参与分只看这个，不用警告）；没选 = Normal
      const lv=!!c.levels;card.classList.toggle('ct-has-levels',lv);
      const warnChoice=actions.querySelector('.warning-choice');if(warnChoice)warnChoice.hidden=lv;
      let levelRow=card.querySelector(':scope > .ct-levels');
      if(lv&&score){
        if(!levelRow){levelRow=document.createElement('div');levelRow.className='ct-levels';card.append(levelRow);}
        const off=grid.dataset.lessonReady!=='true'||score.notTaught||[1,3,4].includes(score.att),now=score.level||'normal';
        levelRow.replaceChildren(...[['excellent','Excellent'],['normal','Normal'],['poor','Poor']].map(([k,label])=>{
          const b=document.createElement('button');b.type='button';b.textContent=label;b.className='ct-level ct-level-'+k;
          b.setAttribute('aria-pressed',String(!off&&now===k));b.disabled=off;
          b.onclick=e=>{e.stopPropagation();if(b.disabled)return;score.level=k==='normal'?'':k;save();render();};
          return b;}));
      }else levelRow?.remove();
      let gradeBadge=card.querySelector('.ct-dynamic-grade');
      if(!gradeBadge){gradeBadge=document.createElement('div');gradeBadge.className='ct-dynamic-grade';card.append(gradeBadge);}
      const ready=grid.dataset.lessonReady==='true',live=liveGrade(saved,score,Number(c.lesson),ready),grade=live.grade,band=(grade==='—'?'':grade).charAt(0).toLowerCase();
      gradeBadge.className='ct-dynamic-grade'+(band?' ct-grade-'+band:' ct-grade-pending');
      gradeBadge.replaceChildren(document.createTextNode(grade));
      gradeBadge.lang='en';gradeBadge.dir='ltr';gradeBadge.setAttribute('role','img');
      const progress=saved?.completedMax||0,percent=live.percent;
      gradeBadge.setAttribute('aria-label',percent===undefined||percent===null?['动态等级待计算','Dynamic grade pending','التقدير الديناميكي قيد الانتظار'][langIndex()]:['动态等级 '+grade+'，已录入 '+progress+'/100 分项目',`Dynamic grade ${grade}; ${progress}/100 points assessed`,`التقدير الديناميكي ${grade}؛ تم تقييم ${progress}/100`][langIndex()]);
      gradeBadge.title=percent===undefined||percent===null?['尚无已录入的成绩','No assessed scores yet','لا توجد درجات مقيمة بعد'][langIndex()]:[`期末等级 ${grade}（未录入按 0 计）`,`Final grade ${grade} (blanks count as 0)`,`التقدير النهائي ${grade}`][langIndex()];
      const total=saved===undefined?undefined:saved.stars+(ready&&Array.isArray(saved.lessonStars)?(score?.notTaught||![0,2].includes(score?.att)?0:Number(score?.star||0))-Number(saved.lessonStars[Number(c.lesson)]||0):0);
      totalBadges.push({badge,total});
      checkMilestone(c.excelClass,studentId,c.roster[index]||'',total);
      const language=langIndex(),value=total===undefined?'—':new Intl.NumberFormat(['zh-CN','en','ar'][language],{useGrouping:false}).format(total);
      const text=[`历史总积分 ${value}`,`All-time points: ${value}`,`مجموع النقاط الكلي: ${value}`][language];
      if(badge.textContent!==value)badge.textContent=value;
      badge.setAttribute('aria-label',text);badge.setAttribute('role','img');
      badge.lang=['zh','en','ar'][language];badge.dir=language===2?'rtl':'ltr';
      badge.title=['累计总积分，包含本节实时变动；请记得保存','Total points including live changes; save to Excel to keep them','مجموع النقاط مع التغييرات الحالية؛ احفظ للاحتفاظ بها'][language];
    });
    const highestTotal=Math.max(0,...totalBadges.map(({total})=>Number.isFinite(total)?total:0));
    totalBadges.forEach(({badge,total})=>badge.classList.toggle('ct-total-gold',highestTotal>0&&total===highestTotal));
    if(window.classroomConnection&&!historyRequests.has(c.excelClass)&&(!cached||Date.now()-cached.time>30000)){
      const key=c.excelClass;historyRequests.add(key);
      fetch('/api/leaderboard?class='+encodeURIComponent(key)+(window.classroomTermQuery?.()||''),{headers:{'X-Classroom-Token':window.classroomConnection.token}}).then(async r=>{if(!r.ok)throw Error('读取失败');return r.json();}).then(result=>{
        historyTotals.set(key,{time:Date.now(),values:new Map(result.students.map(s=>[String(s.id),{stars:s.stars,lessonStars:s.lessonStars,lessonParticipation:s.lessonParticipation,categoryValues:s.categoryValues,grade:s.grade,percent:s.percent,completedMax:s.completedMax,final:s.final,rule:s.rule}]))});
      }).catch(()=>{historyTotals.set(key,{time:Date.now(),values:cached?.values||new Map()});}).finally(()=>{historyRequests.delete(key);if(cur()?.excelClass===key)paintHistoryTotals();});
    }
  }
  function lessonLeaderIds(c){
    if(grid.dataset.lessonReady!=='true'||!c?.ids||c.scores.some(s=>s.notTaught))return new Set();
    const points=c.scores.map(s=>[0,2].includes(s.att)?Math.max(0,Number(s.star)||0):0);
    const max=Math.max(0,...points);
    return new Set(max>0?c.ids.filter((id,i)=>points[i]===max):[]);
  }
  let previousLeaderContext='',previousLeaders=new Set();
  function paintLessonLeaders(){
    const c=cur(),leaders=lessonLeaderIds(c);
    const context=progressId(progressContext());
    if(context!==previousLeaderContext){previousLeaders=new Set();previousLeaderContext=context;}
    grid.querySelectorAll('.stu:not(.ct-add)').forEach((card,i)=>{
      const id=card.dataset.studentId||c?.ids?.[i];
      card.querySelector('.ct-lesson-leader')?.remove();
      const leading=leaders.has(id);
      card.classList.toggle('ct-leading-points',leading);
      card.classList.toggle('ct-leading-points-new',leading&&!previousLeaders.has(id));
    });
    previousLeaders=new Set(leaders);
  }
  const decorateBeforeHistory=decorate;decorate=function(){decorateBeforeHistory();paintHistoryTotals();paintLessonLeaders();paintExitPass();};
  addEventListener('classroom-record-saved',()=>{historyTotals.clear();paintHistoryTotals();});
  setInterval(()=>{if(!document.hidden)paintHistoryTotals();},30000);
  addEventListener('resize',fit);addEventListener('classroom-ready',()=>{const undo=document.getElementById('undo');undo.hidden=false;decorate();});
  if(window.classroomConnection)decorate();
  let translating=false;
  const translationObserver=new MutationObserver(()=>{if(translating)return;translating=true;translationObserver.disconnect();translateTools();translationObserver.observe(document.body,{childList:true,subtree:true,characterData:true});translating=false;});
  translationObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
  document.getElementById('languageSwitch').addEventListener('click',()=>{setTimeout(()=>{translateTools();updateDisplayLock();paintHistoryTotals();paintExitPass();},0);});
  // Card rebuilds briefly collapse the scrollable content, especially in large-card mode.
  // Keep every existing scroll container stable through the deferred photo/group layout.
  const renderWithTools=render;
  let scrollRestoreVersion=0;
  render=function(...args){
    const version=++scrollRestoreVersion,active=cur(),lesson=active?.lesson;
    const positions=[];
    for(let node=grid;node;node=node.parentElement)positions.push([node,node.scrollTop,node.scrollLeft]);
    const restore=()=>{
      if(version!==scrollRestoreVersion||cur()!==active||cur()?.lesson!==lesson)return;
      for(const [node,top,left] of positions){node.scrollTop=top;node.scrollLeft=left;}
    };
    const result=renderWithTools.apply(this,args);
    restore();
    requestAnimationFrame(()=>{restore();requestAnimationFrame(restore);});
    return result;
  };
  translateTools();
})();
