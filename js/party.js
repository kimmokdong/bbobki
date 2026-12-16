(() => {
  const D=PartyData,G=PartyGame,{icon:I,avatar:A,sky,crown}=PartyArt
  const $=s=>document.querySelector(s)
  const db=D.read(),home=$('#home'),stage=$('#stage'),out=$('#outcome'),dlg=$('#dialog')
  const room=()=>D.current(db),ctx=()=>D.context(db)
  const e=str=>String(str??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
  const on=a=>a?' class="active"':''
  const opt=(v,label,selected)=>`<option value="${e(v)}" ${selected?'selected':''}>${e(label)}</option>`
  const btn=(act,label,cl='',extra='')=>`<button class="${cl}" data-act="${act}" ${extra}>${label}</button>`
  const tool=(act,icon,label,cl='tool')=>btn(act,I(icon),cl,`aria-label="${label}" title="${label}"`)
  const soundBtn=()=>tool('audio',['mute','volume','note'][db.sound],['무음','효과음','음악과 효과음'][db.sound])
  const gameKeys=Object.keys(D.games)
  let timer,draft,chosen,phase='home',last,playing=false
  function msg(str) {
    const el=$('#notice');el.textContent=str;el.classList.add('show')
    clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2900)
  }
  function save(){
    if(db.warning)return
    try{localStorage.setItem(D.key,JSON.stringify(db))}
    catch{msg('저장 공간을 확인해 주세요. 이번 변경은 현재 창에서만 유지됩니다.')}
  }
  function screen(name){
    phase=name;home.hidden=name!=='home';stage.hidden=name!=='play';out.hidden=name==='home'||name==='play'
    if(out.hidden)out.innerHTML=''
    if(dlg.open)dlg.close()
    window.scrollTo(0,0)
  }
  function modal(title,body,wide=false){
    dlg.className=wide?'wide':''
    dlg.innerHTML=`<div class="heading"><h2>${title}</h2>${tool('close','exit','닫기','small')}</div><div class="body">${body}</div>`
    if(!dlg.open)dlg.showModal()
  }
  function render(){
    screen('home')
    const c=room()
    $('#top').innerHTML=`<h1 aria-label="뽑기 대소동!"><canvas width="200" height="152"></canvas><span>뽑기</span> <em>대소동!</em></h1>
      <nav>${btn('classes',I('school')+'<b>'+e(c.label)+'</b>'+I('down',18),'tool classroom')}
      ${tool('history','history','뽑기 기록')}${soundBtn()}${tool('full','full','전체 화면')}</nav>`
    crown($('#top canvas').getContext('2d'),99,96,2,-.17)
    $('#foot').innerHTML=`<span>${btn('help',I('help',18)+'사용 방법')}<a href="classic.html">기존 구슬 뽑기 ${I('right',15)}</a></span>
      ${c.present?btn('resume',I('play',16)+'발표 이어하기'):''}<span class="credit">만든 사람 김현승</span>`
    selectGame();setup();save()
  }
  function selectGame(){
    const key=db.game,game=D.games[key],x=ctx()
    let desc=game[1].replace('친구',x.group?'모둠':'친구')
    const rank=key==='marble'&&!x.reps?`<select class="rank" id="rank" aria-label="당첨 순위">${Array.from({length:Math.max(1,x.active.length-x.count+1)},(_,i)=>opt(i+1,(i+1)+'등'+(x.count>1?'부터':''),i+1===db.rank)).join('')}${opt('last',x.count>1?'마지막 '+x.count+x.unit:'꼴등',db.rank==='last')}</select>`:''
    if(x.reps&&key==='marble')desc='모둠마다 가장 먼저 골인한 친구가 대표!'
    $('#selection').innerHTML=`<div class="cover">
      <img class="poster" src="assets/${key}.png" alt="">
      <div class="shade"></div>
      ${btn('duration',I('clock',19)+['번개','일반','예능'][db.duration]+' · '+(x.order?[9,25,47]:key==='lava'||key==='marble'?[9,25,49]:[6,22,46])[db.duration]+'초'+I('down',16),'pace')}
      ${btn('rules',I('help',18)+'게임 방법','pace library')}
      ${tool('prev','left','이전 게임','arrow prev')}${tool('next','right','다음 게임','arrow next')}
      <div class="legend"><h2>${game[0]}</h2><p>${desc}</p></div>
      ${rank||tool('random','dice','게임 무작위 선택','random')}
      </div>
      <div class="games">${gameKeys.map(g=>`<button data-act="game" data-id="${g}" aria-pressed="${key===g}"${on(key===g)}>
        <img src="assets/${g}.png" alt=""><strong>${D.games[g][0]}</strong>${key===g?'<i>'+I('check',18)+'</i>':''}</button>`).join('')}</div>`
  }
  function setup(){
    const x=ctx(),{c,set,team,task,order,reps,group,scope,sub,pool}=x
    if(db.game==='marble'){
      if(db.rank!=='last')db.rank=Math.max(1,Math.min(db.rank||1,x.active.length-x.count+1))
      selectGame()
    }
    const count=reps?x.lanes.length:x.active.length
    const qty=order?'전체 순서':reps?'모둠별 1명':x.count+x.unit
    const roles=['모둠끼리','모둠별 대표','모둠 안에서','모둠 단체전']
    const what=group||reps?'참가 모둠':'참가자'
    const heading=order?'순서 정하기':reps?'대표 뽑기':group?'뽑을 모둠':'뽑을 인원'
    const showUsed=!order&&x.exclude&&x.used.length>0
    const cols=pool.length<=4?2:pool.length<=9?3:pool.length<=16?4:pool.length<=20?5:6
    $('#setup').innerHTML=`<div class="mode">${['person','team'].map((v,i)=>`<button data-act="mode" data-id="${v}" aria-pressed="${db.mode===v}"${on(db.mode===v)}>${I(i?'team':'user',25)}${i?'모둠전':'개인전'}</button>`).join('')}</div>
      ${team?`<div class="team-bar">
        <select id="presets" aria-label="모둠 구성">${c.sets.map(p=>opt(p.id,p.label,p.id===set.id)).join('')}</select>
        ${!set.groupOnly?`<select id="roles" aria-label="모둠전 방식">${['all','reps','inside','squad'].map((p,i)=>opt(p,roles[i],task===p)).join('')}</select>`:''}
        ${sub?`<select id="inside" aria-label="대상 모둠">${x.teams.map(p=>opt(p.id,p.name,sub.id===p.id)).join('')}</select>`:''}
      </div>`:''}
      <div class="roster-title"><h2>${what} <span>${count}${team&&!sub?'팀':'명'}</span></h2>
        <div>${showUsed?btn('clearUsed',I('reset',15)+'초기화','minor'):''}
        ${btn(team?'teams':'people',I('edit',16)+(team?'모둠 관리':'명단 관리'),'minor')}</div></div>
      <div class="roster ${team?'team':''}" style="--cols:${cols};--rows:${Math.min(Math.ceil(pool.length/cols),4)}">
        ${pool.map(p=>{
          const suspended=p.off||sub?.off,empty=team&&!sub&&!set.groupOnly&&!p.members.length
          const used=x.block(p)
          const title=p.name+(p.members?.length?' · '+p.members.map(m=>m.name).join(', '):'')
          return `<button class="jelly ${suspended||used?'off':''}" title="${e(title)}" data-id="${p.id}" data-act="toggle" aria-pressed="${!suspended&&!used}" ${empty||used?'disabled':''}>
            ${A(p.look)}<span>${e(p.name)}</span>${suspended||used?'<b>'+(empty?'비어 있음':used?'당첨':'제외')+'</b>':''}
            ${team&&!sub&&!set.groupOnly?'<small>'+p.members.length+'명</small>':''}
          </button>`
        }).join('')||btn('people',I('plus')+'명단 등록','empty')}
      </div>
      <div class="options">
        <div class="amount"><span>${heading}</span>${!order&&!reps?
          `${btn('minus',I('minus',18),'step',x.count<=1?'disabled aria-label="줄이기"':'aria-label="줄이기"')}<strong>${qty}</strong>${btn('plus',I('plus',18),'step',x.count>=count?'disabled aria-label="늘리기"':'aria-label="늘리기"')}`
          :`<strong>${qty}</strong>`}</div>
        ${order?'<span>총 '+count+x.unit+'</span>':`<label class="switch">중복 제외<input type="checkbox" id="unique" ${x.exclude?'checked':''}><i></i></label>`}
      </div>
      ${btn('start',x.error?e(x.error):I('play',30)+'게임 시작!','start'+(x.error?' blocked':''),x.error?'disabled':'')}`
    save()
  }
  function pick(g){
    if(db.task==='reps'&&g==='train'&&db.mode==='team'){db.task='all';msg('모둠 전체의 순서를 정합니다.')}
    db.game=g;selectGame();setup()
  }
  function classes(){
    modal('학급 선택',`<div class="choices">${db.classes.map(c=>btn('class',e(c.label)+'<span>'+c.people.length+'명</span>',room()===c?'blue':'',`data-id="${c.id}"`)).join('')}</div>
    <div class="row"><input id="className" maxlength="32" placeholder="새 학급 이름" aria-label="학급 이름">${btn('addClass','학급 추가','blue')}</div>
    <div class="row">${btn('renameClass','현재 학급 이름 변경')}${btn('people','명단 관리')}${db.classes.length>1?btn('deleteClass','학급 삭제','danger'):''}</div>`)
  }
  function people(){
    modal('명단 관리',`<p>${e(room().label)} · 줄바꿈이나 쉼표로 구분해 주세요. 같은 이름은 번호로 구분해요.</p>
    <textarea id="people" placeholder="이름을 붙여넣으세요" aria-label="참가자 명단">${e(room().people.map(p=>p.name).join('\n'))}</textarea>
    <p>참가자를 눌러 이번 뽑기에서 제외하거나 다시 참여시킬 수 있어요. 새 친구는 인원이 적은 모둠에 배정돼요.</p>
    <div class="row">${btn('removeAll','입력 비우기')}${btn('includeAll','전원 참여')}${btn('savePeople','명단 저장','blue')}</div>`)
  }
  function rosterSave(){
    const names=$('#people').value.split(/[,，\n\t]/).map(n=>n.trim()).filter(Boolean)
    if(names.length>120||names.some(n=>n.length>36))return warn('이름은 36자, 한 학급은 120명까지 입력할 수 있어요.')
    const c=room(),toRemove=c.people.filter(p=>!names.includes(p.name))
    if((toRemove.length||names.length<c.people.length)&&!confirm('빠진 이름은 이 학급의 모든 모둠에서 제외됩니다. 명단을 저장할까요?'))return
    const empty=!c.people.length
    D.updatePeople(c,names)
    if(empty&&names.length&&c.sets.every(s=>s.groupOnly)){
      const p=D.preset(c,Math.min(6,Math.ceil(names.length/4)),'학생 모둠')
      c.sets.push(p);c.active=p.id
    }
    render();msg('명단을 저장했어요.')
  }
  function warn(str){
    let w=dlg.querySelector('.alert')
    if(!w){w=document.createElement('div');w.className='alert';w.role='alert';dlg.querySelector('.heading').after(w)}
    w.textContent=str
  }
  function move(id,to){
    if(!room().people.some(p=>p.id===id))return
    const target=draft.groups.find(g=>g.id===to)
    if(!target)return
    for(const g of draft.groups)g.ids=g.ids.filter(v=>v!==id)
    target.ids.push(id);chosen=null;groupEditor()
  }
  function groupEditor(){
    const c=room(),old=c.sets.find(s=>draft.id===s.id),names=D.players(c)
    const remember=dlg.querySelector('.body')?.scrollTop||0
    modal('모둠 관리',`<div class="row preset">
      <input id="setName" aria-label="구성 이름" placeholder="구성 이름" maxlength="22" value="${e(draft.label)}">
      <select id="size" aria-label="모둠 수">${Array.from({length:24},(_,i)=>opt(i+1,i+1+'모둠',draft.groups.length===i+1)).join('')}</select>
      ${btn('fresh',I('plus',17)+'새 구성')}${btn('groupOnly',draft.groupOnly?'학생 배정하기':'모둠 수만 사용')}
      ${draft.groupOnly?'':btn('assign',I('dice',19)+'무작위 배정','blue')}</div>
      <p>${draft.groupOnly?'학생 명단 없이 모둠 이름과 개수만 정해요.':'이름을 끌거나, 이름을 누른 뒤 옮길 모둠을 누르세요. 캐릭터를 누르면 모습이 바뀌어요.'}</p>
      <div class="groupGrid">${draft.groups.map((g,i)=>`<div class="group" data-drop="${g.id}" data-act="drop" data-id="${g.id}">
        <div class="groupTop">${btn('look',A(g.look),'face',`data-id="${i}" title="모둠 캐릭터 바꾸기"`)}<input aria-label="${i+1}모둠 이름" data-group="${i}" maxlength="20" value="${e(g.name)}"></div>
        ${draft.groupOnly?'':g.ids.map(id=>btn('member',e(names.find(p=>p.id===id)?.name),'chip'+(chosen===id?' blue':''),`draggable="true" data-id="${id}"`)).join('')||'<small>여기로 이동</small>'}
      </div>`).join('')}</div>
      <div class="row bottom">${old&&c.sets.length>1?btn('deleteSet','이 구성 삭제','danger'):''}
      ${old?btn('duplicate','다른 이름으로 저장'):''}${btn('saveGroups','저장하고 모둠전 시작 화면으로','blue')}</div>`,true)
    dlg.querySelector('.body').scrollTop=remember
  }
  function resizeSet(n){
    const groups=draft.groups,old=groups.length
    while(groups.length<n){
      const i=groups.length
      groups.push({name:(i+1)+'모둠',ids:[],id:D.uid(),look:i})
    }
    const extra=groups.splice(n).flatMap(g=>g.ids)
    if(!draft.groupOnly) {
      for(const id of extra)groups.reduce((a,b)=>b.ids.length<a.ids.length?b:a).ids.push(id)
      if(n>old){
        const ids=groups.flatMap(g=>g.ids)
        groups.forEach(g=>g.ids=[])
        ids.forEach((id,i)=>groups[Math.floor(i*n/ids.length)].ids.push(id))
      }
    }
    groupEditor()
  }
  function storeSet(copy=false){
    const c=room(),sets=c.sets
    if(!draft.label.trim()||draft.groups.some(g=>!g.name.trim()))return warn('모든 이름을 입력해 주세요.')
    if(new Set(draft.groups.map(g=>g.name.trim())).size!==draft.groups.length)return warn('서로 다른 모둠 이름을 입력해 주세요.')
    if(copy){
      draft=structuredClone(draft);draft.id=D.uid()
      draft.groups.forEach(g=>g.id=D.uid())
      if(sets.some(s=>s.label===draft.label))draft.label+=' 복사'
    }
    if(sets.some(p=>p.id!==draft.id&&p.label===draft.label))return warn('다른 구성 이름을 입력해 주세요.')
    const i=sets.findIndex(p=>p.id===draft.id)
    if(i<0)sets.push(draft)
    else sets[i]=draft
    c.active=draft.id;db.mode='team';db.task='all';render();msg('모둠 구성을 저장했어요.')
  }
  function history(){
    const c=room()
    modal('뽑기 기록',`<p>${e(c.label)} · 최근 60판이 이 기기에 저장돼요.</p>
      ${c.present?btn('resume','발표 이어하기','blue'):''}
      <div class="history">${c.history.map((r,i)=>btn('openResult',`<small>${new Date(r.time).toLocaleString('ko-KR')} · ${e(r.label)}</small><b>${D.gameName(r.game)} · ${e(r.results.slice(0,4).map(p=>p.name).join(', '))}${r.results.length>4?' 외 '+(r.results.length-4)+r.unit:''}</b>`,'',`data-id="${i}"`)).join('')||'<p>첫 게임을 시작하면 여기에 결과가 남아요.</p>'}</div>
      ${c.history.length?btn('clearHistory','이 학급의 기록 삭제','danger'):''}`)
  }

  function start(r){
    G.sound(db.sound)
    screen('play');playing=true;$('#pause').hidden=true;$('#notice').classList.remove('show')
    $('#playBar').innerHTML=`<div>${tool('pause','pause','일시정지')}<b>${D.gameName(r.game)}</b></div>
       ${r.game==='marble'&&!r.reps?'<canvas id="raceSign" width="960" height="208" role="img" hidden></canvas>':''}
       <strong id="timer">준비!</strong>
       <div>${soundBtn()}${btn('skip','결과 보기 '+I('right',17),'minor')}</div>`
    G.start(r,db.duration,done=>{
      D.commit(room(),done,ctx().exclude);save();result(room().history[0],true)
    })
  }
  function launch(){const x=ctx();if(x.error){msg(x.error);return}start(D.round(db))}
  function pause(flag){
    if(phase!=='play')return
    playing=!flag;G.pause(flag)
    $('#pause').hidden=!flag
    if(flag)$('#pause').innerHTML=`<div class="panel"><h2>잠깐 쉬어요!</h2>${btn('continue',I('play')+'계속하기','blue')}${btn('cancel','경기 취소')}</div>`
  }
  const line=(p,i)=>`${i+1}. ${p.team?p.team+' · ':''}${p.name}`
  function result(record,celebrate=false){
    screen('result');last=structuredClone(record)
    const {results:r,order,reps,game,label}=last,n=r.length,solo=n===1
    const title=order?'순서가 정해졌어요!':reps?'우리 모둠 대표는?':game==='marble'?(last.place+1)+'등'+(n>1?'부터 '+n+last.unit:'')+' 당첨!':'축하합니다!'
    const cols=n>18?4:n>10?3:n>5?2:1
    out.innerHTML=`<div class="results panel">
      <div class="heading">${btn('home',I('home',19)+'처음으로','minor')}<b>${e(label)} · ${D.gameName(game)}</b>${tool('history','history','뽑기 기록','small')}</div>
      <h2>${title}</h2>
      ${solo?`<div class="prize">${A(r[0].look)}<strong>${e(r[0].name)}</strong>${r[0].team?'<b>'+e(r[0].team)+'</b>':''}</div>`:
        `<div class="board" style="--bcols:${cols};--brows:${Math.ceil(n/cols)}">${r.map((p,i)=>`<div><b>${i+1}</b>${A(p.look)}<strong>${p.team?'<small>'+e(p.team)+'</small>':''}${e(p.name)}</strong></div>`).join('')}</div>`}
      <div class="row resultsOptions">${order?btn('reverse','역순 정렬'):''}${btn('copy','결과 복사')}${btn('image','이미지 저장')}
        ${n>1?btn('present',I('list',19)+'발표 진행'):''}</div>
      <div class="row resultsAction">${!order&&n>1?btn('sortReps',reps?'대표자 순서 정하기':'당첨 순서 섞기','gold'):''}
        ${btn('again',I('reset',19)+(order?'다시 섞기':'한 판 더!'),'blue')}</div></div>`
    if(celebrate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(let i=0;i<64;i++){
        const el=document.createElement('i');el.className='confetti'
        el.style.cssText=`left:${Math.random()*99}%;background:${PartyArt.colors[i%12]};animation-delay:${Math.random()*1.3}s`
        out.append(el)
        el.addEventListener('animationend',()=>el.remove())
      }
    }
  }
  function toTrain(){
    const list=D.shuffle(last.results)
    start({list,results:list,game:'train',label:last.label+' 순서',scope:'ordered',unit:last.unit,order:true,mode:last.mode,reps:false})
  }
  function present(){
    const {list,index}=room().present,p=list[index],next=list[index+1]
    screen('present')
    out.innerHTML=`<div class="panel presenter"><div class="heading">${btn('home',I('home',18)+'저장하고 닫기','minor')}<b>${index+1} / ${list.length}</b></div>
      <h2>현재 발표자</h2><div class="prize">${A(p.look)}<strong>${e(p.name)}</strong>${p.team?'<b>'+e(p.team)+'</b>':''}</div>
      <p>${next?'다음 차례　'+e(next.name):'마지막 차례예요!'}</p>
      <div class="row">${btn('prior',I('left')+'이전','',index?'':'disabled')}${btn('advance',next?'다음 '+I('right'):'발표 마치기','blue')}</div></div>`
    save()
  }
  async function copy(){
    const str=last.results.map(line).join('\n')
    try{await navigator.clipboard.writeText(str);msg('결과를 복사했어요.')}
    catch {
      modal('결과 복사',`<textarea readonly>${e(str)}</textarea><p>선택된 결과를 복사하세요.</p>`)
      dlg.querySelector('textarea').select()
    }
  }
  function exportImage(){
    const a=document.createElement('a'),v=document.createElement('canvas'),r=last.results
    v.width=1440;v.height=190+Math.ceil(r.length/2)*88
    const c=v.getContext('2d');c.fillStyle='#d9f4ff';c.fillRect(0,0,v.width,v.height)
    c.fillStyle='#21365a';c.textAlign='center';c.font='48px Jua, sans-serif'
    c.fillText('뽑기 대소동!   '+D.gameName(last.game),720,70)
    c.font='28px Jua, sans-serif';c.fillText(room().label+' · '+last.label,720,120,1300)
    c.textAlign='left'
    r.forEach((p,i)=>{
      const j=Math.ceil(r.length/2),x=34+Math.floor(i/j)*696,y=148+(i%j)*88
      PartyArt.box(c,x,y,668,77,16,'white')
      c.drawImage(PartyArt.sprite(p.look),x+8,y+3,70,70)
      c.fillStyle='#132557';c.font='32px Jua, sans-serif';c.fillText(line(p,i),x+92,y+51,555)
    })
    a.download='뽑기 대소동 결과.png';a.href=v.toDataURL();a.click()
  }
  function help(){
    modal('사용 방법',`<h3>우리 반 준비하기</h3><p>상단의 학급 이름을 눌러 새 학급을 추가하세요. 명단 관리에서 학생 이름을 붙여넣고, 결석한 친구는 준비 화면에서 눌러 빼세요.</p>
    <h3>모둠을 미리 만들어 두세요</h3><p>모둠전 → 모둠 관리에서 모둠 수를 설정하고 원하는 이름으로 저장하세요. 모둠끼리 겨루거나 모둠별로 한 명씩 뽑거나, 한 모둠 안에서 뽑을 수 있어요. 빈 모둠은 자동으로 쉬어요. 단체전에서는 색깔 유니폼을 입은 친구들이 함께 달려요. 인원수와 관계없이 모둠마다 한 자리씩 배정해요.</p>
    ${gameKeys.map(k=>'<h3>'+D.games[k][0]+'</h3><p>'+D.games[k][2]+'</p>').join('')}
    <p>출발 위치를 무작위로 섞고 한 판의 움직임과 순위를 함께 계산해요. 결과 보기를 눌러도 판정이 달라지지 않아요.</p>
    <h3>중복 제외와 저장</h3><p>중복 제외를 켠 동안 뽑힌 참가자는 다음 추첨에서 빠져요. 초기화를 누르면 다시 참여해요. 순서 열차는 당첨 기록과 관계없이 전원 탑승합니다. 명단과 기록은 이 브라우저에만 저장돼요.</p>
    <h3>키보드</h3><p>스페이스바로 시작, 일시정지, 발표 넘기기를 할 수 있어요. 방향키로 게임을 바꾸고 Esc로 잠시 멈출 수 있어요.</p>`)
  }
  function handle(act,id,target){
    const x=ctx(),{c,set,team,sub,scope}=x
    switch(act){
      case 'home':render();break
      case 'close':dlg.close();break
      case 'help':help();break
      case 'classes':classes();break
      case 'class':db.current=id;db.task='all';render();break
      case 'addClass':{
        const label=$('#className').value.trim()
        if(!label||db.classes.some(a=>a.label===label))return warn('새 학급 이름을 입력해 주세요.')
        const a=D.newClass(label);db.classes.push(a);db.current=a.id;db.mode='person';db.task='all';render();people();break
      }
      case 'renameClass':{
        const label=$('#className').value.trim()
        if(!label||db.classes.some(a=>a.id!==c.id&&a.label===label))return warn('위 칸에 새 학급 이름을 입력하세요.')
        c.label=label;render();break
      }
      case 'deleteClass':
        if(db.classes.length>1&&confirm(c.label+'의 모든 명단, 모둠, 기록을 지울까요?')){
          db.classes=db.classes.filter(a=>a!==c);db.current=db.classes[0].id;db.task='all';render()
        }break
      case 'people':people();break
      case 'removeAll':$('#people').value='';$('#people').focus();break
      case 'includeAll':c.people.forEach(p=>p.off=false);set.groups.forEach(g=>g.off=false);render();break
      case 'savePeople':rosterSave();break
      case 'teams':chosen=null;draft=structuredClone(set);groupEditor();break
      case 'fresh':chosen=null;draft=D.preset(c,Math.min(6,c.people.length||6),'모둠 구성 '+(c.sets.length+1));groupEditor();break
      case 'assign':{
        const ids=D.shuffle(c.people.map(p=>p.id))
        draft.groups.forEach((g,i)=>g.ids=ids.filter((_,j)=>j%draft.groups.length===i));groupEditor();break
      }
      case 'groupOnly':
        if(!c.people.length)return warn('학생을 배정하려면 개인전에서 명단을 먼저 등록해 주세요.')
        draft.groupOnly=!draft.groupOnly
        if(!draft.groupOnly){
          const members=new Set(draft.groups.flatMap(g=>g.ids))
          c.people.filter(p=>!members.has(p.id)).forEach(p=>draft.groups.reduce((a,b)=>b.ids.length<a.ids.length?b:a).ids.push(p.id))
        }
        groupEditor();break
      case 'look':draft.groups[id].look=(draft.groups[id].look+1)%24;groupEditor();break
      case 'member':chosen=chosen===id?null:id;groupEditor();break
      case 'drop':if(chosen&&target.tagName!=='INPUT')move(chosen,id);break
      case 'saveGroups':storeSet();break
      case 'duplicate':storeSet(true);break
      case 'deleteSet':
        if(c.sets.length>1&&confirm('이 모둠 구성을 삭제할까요?')){
          c.sets=c.sets.filter(a=>a.id!==draft.id);c.active=c.sets[0].id;db.task='all';render()
        }break
      case 'toggle':{
        const p=(team&&!sub?set.groups:c.people).find(a=>a.id===id)
        p.off=!p.off;const y=$('.roster').scrollTop;setup();$('.roster').scrollTop=y;break
      }
      case 'mode':db.mode=id;if(db.game==='train'&&db.task==='reps')db.task='all';selectGame();setup();break
      case 'clearUsed':c.used[scope]=[];setup();break
      case 'rules':{
        const game=D.games[db.game]
        modal(game[0],'<h3>'+game[1]+'</h3><p>'+game[2]+'</p>'+btn('close','알겠어요','blue'));break
      }
      case 'game':if(dlg.open)dlg.close();pick(id);break
      case 'prev':case 'next':pick(gameKeys[(gameKeys.indexOf(db.game)+(act==='next'?1:gameKeys.length-1))%gameKeys.length]);break
      case 'random':pick(D.shuffle(gameKeys.filter(k=>k!==db.game&&k!=='train'))[0]);break
      case 'duration':
        modal('게임 시간',`<div class="choices">${['번개','일반','예능'].map((v,i)=>btn('pace',v+'<span>약 '+(x.order?[9,25,47]:db.game==='lava'||db.game==='marble'?[9,25,49]:[6,22,46])[i]+'초</span>',db.duration===i?'blue':'',`data-id="${i}"`)).join('')}</div>`);break
      case 'pace':db.duration=Number(id);render();break
      case 'minus':case 'plus':c.count[scope]=Math.max(1,Math.min(x.active.length,x.count+(act==='plus'?1:-1)));setup();break
      case 'audio':
        db.sound=(db.sound+1)%3;G.sound(db.sound);G.beep()
        document.querySelectorAll('[data-act="audio"]').forEach(b=>b.outerHTML=soundBtn())
        msg(['무음','효과음','음악과 효과음'][db.sound]);save();break
      case 'full':
        if(document.fullscreenElement)document.exitFullscreen()
        else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>msg('이 창에서는 전체 화면을 지원하지 않아요.'))
        else msg('브라우저 메뉴에서 전체 화면을 선택해 주세요.')
        break
      case 'start':launch();break
      case 'pause':pause(true);break
      case 'continue':pause(false);break
      case 'skip':G.finish();break
      case 'cancel':G.stop();render();break
      case 'history':history();break
      case 'clearHistory':
        if(confirm('이 학급의 결과 기록과 발표 진행 상황을 지울까요?')){c.present=null;c.history=[];render()}break
      case 'openResult':result(c.history[id]);break
      case 'sortReps':toTrain();break
      case 'reverse':result({...last,results:last.results.slice().reverse()});break
      case 'copy':copy();break
      case 'image':exportImage();break
      case 'again':
        if(last.scope==='ordered')toTrain()
        else if(last.scope===scope&&last.game===db.game&&!x.error)launch()
        else{render();msg(x.error||'참가자와 게임을 확인해 주세요.')}break
      case 'present':c.present={list:last.results,index:0};present();break
      case 'resume':present();break
      case 'prior':c.present.index=Math.max(0,c.present.index-1);present();break
      case 'advance':
        if(c.present.index+1<c.present.list.length){c.present.index++;present()}
        else{c.present=null;render();msg('모든 발표를 마쳤어요!')}break
    }
  }
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-act]')
    if(!b||b.disabled)return
    handle(b.dataset.act,b.dataset.id,ev.target)
  })
  document.addEventListener('change',ev=>{
    const {id,value,checked}=ev.target
    if(id==='unique'){const c=room();c.exclude??={};c.exclude[ctx().scope]=checked;setup()}
    if(id==='presets'){room().active=value;db.task='all';render()}
    if(id==='roles'){db.task=value;if(value==='reps'&&db.game==='train')db.game='crown';render()}
    if(id==='inside'){db.inside=value;setup()}
    if(id==='rank'){db.rank=value==='last'?value:Number(value);save()}
    if(id==='size')resizeSet(Number(value))
  })
  dlg.addEventListener('input',ev=>{
    if(ev.target.id==='setName')draft.label=ev.target.value
    if(ev.target.dataset.group!=null)draft.groups[ev.target.dataset.group].name=ev.target.value
  })
  dlg.addEventListener('dragstart',ev=>{
    const b=ev.target.closest('[draggable="true"]')
    if(b)ev.dataTransfer.setData('text/plain',b.dataset.id)
  })
  dlg.addEventListener('dragover',ev=>{if(ev.target.closest('[data-drop]'))ev.preventDefault()})
  dlg.addEventListener('drop',ev=>{
    const g=ev.target.closest('[data-drop]');if(g){ev.preventDefault();move(ev.dataTransfer.getData('text/plain'),g.dataset.drop)}
  })
  document.addEventListener('keydown',ev=>{
    if(dlg.open||ev.repeat||ev.altKey||ev.ctrlKey||ev.metaKey||ev.target.matches('input,select,textarea'))return
    if(ev.key==='Escape'&&phase==='play')pause(playing)
    if(ev.code==='Space'){
      if(ev.target.matches('button:focus-visible'))return
      ev.preventDefault()
      if(phase==='play')pause(playing)
      else if(phase==='home')launch()
      else if(phase==='present')handle('advance')
      else if(phase==='result')handle('again')
    }
    if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){
      const f=ev.key==='ArrowRight'
      if(phase==='home')handle(f?'next':'prev')
      if(phase==='present')handle(f?'advance':'prior')
    }
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play'&&playing)pause(true)})
  sky();render()
  if(db.warning)msg(db.warning)
})()
