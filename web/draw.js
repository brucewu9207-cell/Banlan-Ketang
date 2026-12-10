(() => {
  const style=document.createElement('style');
  style.textContent=`#drawStudent{height:36px;min-width:104px;padding:4px 8px}#grid .stu{transition:filter .12s ease,opacity .12s ease,transform .12s ease,box-shadow .12s ease}#grid.draw-spotlight .stu:not(.draw-active){filter:brightness(.42) saturate(.45);opacity:.48;transform:scale(.985)}#grid .stu.draw-active{position:relative;z-index:8;background:#fff5bd;border-color:#e5a30b;box-shadow:0 0 0 5px #ffd34e,0 0 34px 12px #ffd34ecc,inset 0 0 0 2px #fff;transform:scale(1.035)}#grid .stu.draw-winner{position:relative;z-index:8;border-color:#c87d00;box-shadow:0 0 0 5px #ffd34e,0 0 32px 10px #ffd34e99}#drawOverlay{z-index:120}#drawOverlay .panel{text-align:center;max-width:760px;border:3px solid #d8a331}#drawOverlay h1{font-size:clamp(28px,4vw,60px);overflow-wrap:anywhere;margin:24px 0}#drawOverlay .draw-meta{font-size:20px}#drawOverlay .draw-rest{font-size:22px;overflow-wrap:anywhere}#drawCancel{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:110;background:#20231f;color:white}#drawCancel[hidden]{display:none}@media(prefers-reduced-motion:reduce){#grid .stu{transition:none!important}}`;
  document.head.append(style);
  style.textContent += '#drawOverlay .draw-meta{font-size:40px;line-height:1.2;font-weight:800}';
  const words={zh:['🎲 幸运抽签','🎲 幸运抽签中…','停止抽签','请你来回答','再抽一个','返回课堂','暂无可抽取的出勤学生'],en:['🎲 Lucky draw','🎲 Drawing…','Cancel draw','Your turn to answer','Pick another','Back to class','No present students available'],ar:['🎲 القرعة المحظوظة','🎲 جارٍ الاختيار…','إلغاء الاختيار','حان دورك للإجابة','اختيار آخر','العودة للصف','لا يوجد طلاب حاضرون للاختيار']};
  const t=()=>words[uiLanguage]||words.zh;
  const launch=document.createElement('button');launch.id='drawStudent';launch.type='button';
  document.getElementById('resetBtn').after(launch);
  const cancel=document.createElement('button');cancel.id='drawCancel';cancel.hidden=true;document.body.append(cancel);
  const overlay=document.createElement('div');overlay.className='modal';overlay.id='drawOverlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
  overlay.innerHTML='<div class="panel"><div class="draw-meta"></div><h1></h1><div class="draw-rest"></div><p class="draw-prompt"></p><div class="row"><button class="primary draw-again"></button><button class="draw-back"></button></div></div>';
  document.body.append(overlay);
  overlay.querySelector('.draw-prompt').hidden=true;
  let drawAudio;
  let lastTick=-Infinity;
  function sound(reveal=false){
    try{
      if(reveal===false){const now=performance.now();if(now-lastTick<=45)return;lastTick=now;}
      const Engine=window.AudioContext||window.webkitAudioContext;drawAudio ||= new Engine();drawAudio.resume();
      const start=drawAudio.currentTime;
      const finish=reveal==='stop';
      (finish?[1320]:reveal?[523,659,784,1047]:[900]).forEach((frequency,i)=>{
        const osc=drawAudio.createOscillator(),gain=drawAudio.createGain(),time=start+i*.09;
        const duration=finish?.25:reveal?.35:.04;
        osc.type=finish?'sine':reveal?'triangle':'square';osc.frequency.setValueAtTime(frequency,time);
        gain.gain.setValueAtTime(finish?.12:reveal?.1:.03,time);
        gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
        osc.connect(gain);gain.connect(drawAudio.destination);osc.start(time);osc.stop(time+duration+.02);
      });
    }catch(error){console.warn('Draw audio unavailable',error);}
  }
  const rounds=new Map();let running=false,timer=null,active=null,selected=null,source=null;
  function labels(){launch.textContent=t()[running?1:0];cancel.textContent=t()[2];overlay.querySelector('.draw-prompt').textContent=t()[3];overlay.querySelector('.draw-again').textContent=t()[4];overlay.querySelector('.draw-back').textContent=t()[5];overlay.dir=uiLanguage==='ar'?'rtl':'ltr';}
  labels();document.getElementById('languageSwitch').addEventListener('click',labels);
  function unlock(){const grid=document.getElementById('grid');grid.inert=wasInert;grid.classList.remove('draw-spotlight');locked.forEach(([el,disabled])=>el.disabled=disabled);locked=[];cancel.hidden=true;launch.disabled=false;running=false;labels();}
  let locked=[],wasInert=false;
  function stop(){clearTimeout(timer);active?.classList.remove('draw-active');if(running)unlock();}
  cancel.onclick=stop;
  const key=c=>JSON.stringify([c.excelClass||c.name,c.lessonDate,c.lesson,c.editSession?.lesson??null]);
  function random(n){const x=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(x)}while(x[0]>=limit);return x[0]%n;}
  function begin(){
    if(running)return;source=cur();if(!source)return;
    const eligible=source.scores.map((s,i)=>i).filter(i=>[0,2].includes(source.scores[i].att||0));
    if(!eligible.length){alert(t()[6]);return;}
    let used=rounds.get(key(source));if(!used){used=new Set();rounds.set(key(source),used);}
    let pool=eligible.filter(i=>!used.has(String(source.ids?.[i]??i)));if(!pool.length){used.clear();pool=eligible;}
    const chosen=random(pool.length),steps=pool.length*2+chosen+1;
    overlay.style.display='none';document.querySelectorAll('.draw-winner').forEach(el=>el.classList.remove('draw-winner'));
    running=true;labels();launch.disabled=true;cancel.hidden=false;
    const grid=document.getElementById('grid');wasInert=grid.inert;grid.inert=true;
    grid.classList.add('draw-spotlight');
    locked=[...document.querySelectorAll('.bar button,.bar select,.bar input')].filter(el=>el!==launch).map(el=>[el,el.disabled]);locked.forEach(([el])=>el.disabled=true);
    const durations=Array.from({length:steps},(_,i)=>35+Math.pow(i/Math.max(1,steps-1),5)*450),scale=4200/durations.reduce((a,b)=>a+b,0);
    let step=0;
    function tick(){
      active?.classList.remove('draw-active');selected=pool[step%pool.length];
      const id=String(source.ids?.[selected]??''),cards=[...grid.querySelectorAll('.stu:not(.ct-add)')];
      active=cards.find(card=>String(card.dataset.studentId||'')===id)||grid.querySelectorAll(':scope > .stu:not(.ct-add)')[selected];
      if(!active||cur()!==source){stop();return;}
      active.classList.add('draw-active');
      sound();
      const box=active.getBoundingClientRect(),view=grid.getBoundingClientRect();
      if(box.top<view.top||box.bottom>view.bottom)grid.scrollTo({top:active.offsetTop-grid.offsetTop-12,behavior:'instant'});
      step++;
      if(step===steps){
        sound('stop');
        used.add(String(source.ids?.[selected]??selected));active.classList.add('draw-winner');
        timer=setTimeout(()=>{active?.classList.remove('draw-active');unlock();
          const name=splitName(source.roster[selected]);
          overlay.querySelector('.draw-meta').textContent=String(source.numbers?.[selected]||selected+1);
          overlay.querySelector('h1').textContent=name.first;
          overlay.querySelector('.draw-rest').textContent=[name.rest,name.last].filter(Boolean).join(' ');
          overlay.style.display='flex';overlay.querySelector('.draw-back').focus();sound(true);
        },600);return;
      }
      timer=setTimeout(tick,durations[step-1]*scale);
    }tick();
  }
  function back(){overlay.style.display='none';active?.scrollIntoView({block:'center',behavior:'smooth'});launch.focus();}
  launch.onclick=begin;overlay.querySelector('.draw-again').onclick=begin;overlay.querySelector('.draw-back').onclick=back;
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){if(running)stop();else if(overlay.style.display==='flex')back();}if(overlay.style.display==='flex'&&event.key==='Tab'){const buttons=[...overlay.querySelectorAll('button')];if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons[1].focus();}else if(!event.shiftKey&&document.activeElement===buttons[1]){event.preventDefault();buttons[0].focus();}}});
})();
