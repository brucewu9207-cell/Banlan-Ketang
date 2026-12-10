(() => {
  const button=document.getElementById('importRoster'),input=document.getElementById('rosterFile'),status=document.getElementById('importStatus');
  input.multiple=true;
  function dialog(content){
    const modal=document.createElement('div');modal.className='modal';modal.style.cssText='display:flex;z-index:150';
    modal.innerHTML='<div class="panel" role="dialog" aria-modal="true" aria-label="导入名单" style="max-height:85vh;overflow:auto">'+content+'</div>';
    const previous=document.activeElement;
    const close=()=>{modal.remove();previous?.focus();};
    modal.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();close();}
      if(event.key==='Tab'){
        const items=[...modal.querySelectorAll('button,textarea,input,select')].filter(x=>!x.disabled);
        const first=items[0],last=items[items.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
      }
    });
    document.body.append(modal);
    modal.querySelector('button,textarea')?.focus();
    return {modal,close};
  }
  button.onclick=()=>input.click();
  input.onchange=()=>{const files=[...input.files];input.value='';if(files.length)importFiles(files);};
  async function importFiles(files){
    if(files.length>30){status.textContent='一次最多选择30个文件，请分批导入。';return;}
    if(files.some(file=>file.size>20000000)){status.textContent='每个文件需在20MB以内，请重新选择。';return;}
    files.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    button.disabled=true;status.textContent='正在识别，请稍候…';
    try{
      const health=await(await fetch('/api/health')).json();
      if(health.importVersion!==2)throw Error('后台版本过旧，请退出星星榜并结束旧后台后重开；本次未导入，避免把文字行误算成人数。');
      const session=await fetch('/api/session',{cache:'no-store'});
      if(!session.ok)throw Error('无法连接导入服务，名单未更改，请稍后重试。');
      let token=(await session.json()).token;
      if(!token)throw Error('导入服务没有返回有效授权，请检查后台连接。');
      if(window.classroomConnection)window.classroomConnection.token=token;
      const results=[],errors=[];
      for(const [i,file] of files.entries()){
        status.textContent=`正在识别 ${i+1}/${files.length}：${file.name}`;
        try{
          const upload=()=>fetch('/api/import-roster',{method:'POST',headers:{'X-Classroom-Token':token,'X-Import-Extension':file.name.split('.').pop().toLowerCase()},body:file});
          let response=await upload();
          if(response.status===403){
            const renewed=await fetch('/api/session',{cache:'no-store'});
            if(!renewed.ok)throw Error('连接已中断，请稍后重试。');
            token=(await renewed.json()).token;
            if(!token)throw Error('无法更新导入授权。');
            if(window.classroomConnection)window.classroomConnection.token=token;
            response=await upload();
          }
          const result=await response.json();if(!response.ok)throw Error(result.error);
          if(!result.choices?.length)throw Error('没有识别到姓名');
          results.push({file,result});
        }catch(error){errors.push(file.name+'：'+(error instanceof TypeError?'连接中断，请稍后重新导入此文件。':error.message||'识别失败'));}
      }
      if(!results.length)throw Error(errors.join('\n'));
      const {modal,close}=dialog('<h1 style="text-align:center">核对导入名单</h1><p class="import-warning" hidden></p><textarea class="import-names" aria-label="序号、姓名、学号，一行一人" style="height:45vh;min-height:260px;font-size:17px;line-height:1.7;white-space:pre;overflow:auto"></textarea><p class="import-count"></p><div class="row"><button class="import-cancel">取消</button><button class="primary import-apply">填入名单</button></div>');
      modal.querySelector('.panel').style.width='min(860px, 94vw)';modal.querySelector('.panel').style.maxWidth='860px';
      const warning=modal.querySelector('.import-warning');
      if(errors.length){warning.hidden=false;warning.textContent='未导入：'+errors.join('；');}
      const area=modal.querySelector('textarea'),count=modal.querySelector('.import-count');
      const parts=[];
      const parseLine=line=>{line=line.trim().replace(/^\d+\.\s+/, '');const match=line.match(/^(.*?)\t([A-Za-z0-9٠-٩]{1,30})$/);return match?{name:match[1].trim(),id:match[2]}:{name:line,id:''};};
      const expected=[...new Set(results.flatMap(x=>x.result.choices.map(c=>c.expected).filter(Boolean)))];
      const formatChoice=choice=>choice.students?choice.students.map(s=>s.name+'\t'+s.id).join('\n'):choice.names.join('\n');
      const refresh=()=>{
        const records=area.value.split('\n').filter(x=>x.trim()).map(parseLine);
        const names=records.map(x=>x.name),seen=new Map();
        names.forEach(name=>{const key=name.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');seen.set(key,(seen.get(key)||0)+1);});
        const repeated=[...seen].filter(([,n])=>n>1);
        count.textContent=`共 ${names.length} 人`+(expected.length===1&&names.length!==expected[0]?`；原表 ${expected[0]} 人，请检查遗漏。`:'')+(repeated.length?'；同名待核对：'+repeated.map(([name,n])=>`${name} ×${n}`).join('；'):'');
      };
      const rebuild=()=>{
        const seen=new Map(),merged=[];let removed=0;
        for(const line of parts.flatMap(x=>x.value.split('\n')).filter(x=>x.trim())){
          const student=parseLine(line),key=student.id;
          if(key&&seen.has(key)&&seen.get(key).toLowerCase()===student.name.toLowerCase()){removed++;continue;}
          if(key)seen.set(key,student.name);merged.push(line.trim());
        }
        area.value=merged.map((line,i)=>(i+1)+'. '+line).join('\n');refresh();
      };
      for(const {file,result} of results){
        parts.push({value:formatChoice(result.choices[0])});
      }
      rebuild();area.oninput=refresh;
      modal.querySelector('.import-cancel').onclick=close;
      modal.querySelector('.import-apply').onclick=()=>{
        if(!area.value.trim()){count.textContent='请至少保留一个姓名。';return;}
        const students=area.value.split('\n').filter(x=>x.trim()).map(parseLine),ids=students.map(x=>x.id).filter(Boolean);
        if(new Set(ids).size!==ids.length){count.textContent='有重复学号或同学号姓名冲突，请核对修改后再填入。';return;}
        if(expected.length===1&&students.length!==expected[0]&&!confirm(`当前 ${students.length} 人，与原表 ${expected[0]} 人不一致。确定仍要填入吗？`))return;
        const target=document.getElementById('names');
        if(target.value.trim()&&!confirm('填入将替换当前输入框中的名单，是否继续？（已保存班级不会在此步骤改变）'))return;
        window.importedRoster=students;
        target.value=students.map(x=>x.name).join('\n');updatePreview();status.textContent='已填入，请核对后保存班级。';close();
      };
      document.body.append(modal);area.focus();area.setSelectionRange(0,0);area.scrollTop=0;status.textContent='识别完成';
    }catch(error){status.textContent=error.message||'导入失败，请重试。';}
    finally{button.disabled=false;}
  };
})();
