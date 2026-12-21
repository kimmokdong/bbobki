/* 명단과 추첨 규칙. 이름이 같아도 각 참가자의 고유 번호는 유지한다. */
(() => {
  const key = 'bboki.party.1'
  const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), x=>x.toString(36)).join('-')
  // 나머지 연산의 편향을 없애고 모든 순열에 같은 기회를 준다.
  function random(n) {
    if (!Number.isSafeInteger(n) || n<1 || n>4294967296) throw Error('범위를 확인해 주세요.')
    const max = Math.floor(4294967296/n)*n, r = new Uint32Array(1)
    do { crypto.getRandomValues(r) } while (r[0]>=max)
    return r[0]%n
  }
  function shuffle(items) {
    const a=items.slice()
    for(let i=a.length-1;i>0;i--) {
      const j=random(i+1)
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  const games = {
    crown: ['왕관 술래잡기','종이 울릴 때 왕관을 쓴 친구가 당첨!',
      '왕관 주인과 부딪히면 왕관을 뺏어요. 새 주인은 1.2초간 보호돼요. 중앙 전광판에 닿으면 튕기고 구름이 재채기하면 화살표 방향으로 밀려요. 두 고리가 이어지면 멀리서도 왕관 쟁탈전이 벌어져요! 왕관이 커지면 금색 테두리까지 닿아도 뺏겨요. 여러 자리를 뽑을 땐 마지막 주인과 가까운 순서로 정해요.'],
    train: ['순서 열차','열차 문이나 아래쪽 직행 발사대에 먼저 닿으면 탑승!',
      '초록불이 켜진 열차 문과 아래쪽 직행 발사대 중 어느 쪽이든 먼저 닿으면 타요. 한 명이 타면 문이 잠깐 닫히고 발사대 위치도 바뀌어요. 무빙워크나 간식차가 등장하면 뒤쪽 친구도 단번에 앞설 수 있어요.'],
    lava: ['사라지는 발판','빨간 발판이 무너지기 전에 안전한 칸으로 점프!',
      '출발 전에 큰 이름표로 자기 캐릭터를 찾아요. 시간이 더 필요하면 스페이스바로 멈추세요. 금이 가고 숫자가 뜨면 점선을 따라 탈출해요. 노란 고리는 여러 명이 노리는 칸이에요. 먼저 착지한 한 명만 살아남아요. 마지막 초록 칸에 살아남은 친구가 당첨돼요.'],
    marble: ['구슬 대탈출','한길 쟁탈전, 두 갈래 대결, 지그재그를 지나 결승까지!',
      '먼저 내 구슬을 찾아보세요. 한길에서는 함께 부딪힐수록 마개가 빨리 열려요. 두 갈래 길에선 양쪽 선두 이름이 가운데 떠요. 지그재그에선 줄무늬 벽을 타고 튕겨요! 아이템은 먼저 닿은 구슬이 가져가요. 로켓은 급가속, 콩알은 작아지고 왕구슬은 크게 튕겨요. 풍선껌은 잠깐 붙었다가 튀어나와요. 오른쪽 아래에서 당첨 등수를 고르세요. 모둠별 대표는 각 경기의 1등이에요.']
  }
  // 이전 종목의 기록과 저장한 발표 목록은 남겨 둔다.
  const archived={ufo:'UFO 대소동',photo:'찰칵! 단체사진',island:'무인도 대소동',chicken:'황금 닭을 잡아라',subway:'막차를 잡아라'}
  const gameName=key=>games[key]?.[0]||archived[key]||'지난 게임'
  function preset(c,n,label,auto=false) {
    const groups=Array.from({length:n},(_,i)=>({id:uid(),name:(i+1)+'모둠',look:i,ids:[]}))
    const players=auto?shuffle(c.people):c.people
    players.forEach((p,i)=>groups[auto?i%n:Math.floor(i*n/players.length)].ids.push(p.id))
    return {id:uid(),label,groups,groupOnly:!players.length}
  }
  function updatePeople(c,names) {
    const pool=c.people.slice()
    c.people=names.map((name,i)=>{
      const j=pool.findIndex(p=>p.name===name)
      return j<0 ? {name,id:uid(),look:i} : pool.splice(j,1)[0]
    })
    const alive=new Set(c.people.map(p=>p.id))
    for(const s of c.sets) {
      const assigned=new Set()
      for(const g of s.groups) g.ids=g.ids.filter(id=>{
        if(!alive.has(id)||assigned.has(id))return false
        assigned.add(id)
        return true
      })
      if(s.groupOnly) continue
      for(const p of c.people) if(!assigned.has(p.id)){
        s.groups.reduce((a,b)=>b.ids.length<a.ids.length?b:a).ids.push(p.id)
      }
    }
  }
  function newClass(label,names=[]) {
    const c={id:uid(),label,people:[],sets:[],history:[],used:{},count:{},present:null}
    updatePeople(c,names)
    c.sets.push(preset(c,names.length?Math.min(6,Math.max(1,Math.ceil(names.length/4))):6,'기본 모둠'))
    c.active=c.sets[0].id
    return c
  }
  function read() {
    const sample='체리 망고 민트 포도 하늘 복숭아 레몬 블루베리 사과 메론 자두 오렌지 라임 딸기 코코 유자 살구 키위 밤비 수박 소다 모카 구름 바닐라'.split(' ')
    let names=sample,warning=''
    try {
      const stored=localStorage.getItem(key)
      if(stored) {
        const db=JSON.parse(stored)
        if(db.version!==1 || !db.classes?.length) throw Error()
        if(!Object.hasOwn(games,db.game))db.game='crown'
        return db
      }
      const legacy=JSON.parse(localStorage.getItem('bbobki_marbles') || 'null')
      if(Array.isArray(legacy)) names=legacy.map(m=>String(m.name).trim()).filter(Boolean)
    } catch {warning='저장소를 읽을 수 없어 임시 모드로 열었어요. 기존 저장 내용은 유지합니다.'}
    const room=newClass('우리 반',names)
    return {version:1,classes:[room],current:room.id,mode:'person',game:'crown',duration:1,sound:1,noRepeat:false,task:'all',warning}
  }
  const current=db=>db.classes.find(c=>c.id===db.current)||db.classes[0]
  const selected=c=>c.sets.find(s=>s.id===c.active)||c.sets[0]
  function players(c){
    const counts=new Map()
    for(const p of c.people) counts.set(p.name,(counts.get(p.name)||0)+1)
    return c.people.map((p,i)=>({...p,name:p.name+(counts.get(p.name)>1?' · '+(i+1):'')}))
  }
  function context(db) {
    const c=current(db),set=selected(c),team=db.mode==='team',all=players(c)
    const teams=set.groups.map(g=>{
      const members=all.filter(p=>g.ids.includes(p.id) && !p.off)
      return {...g,members,off:g.off||(!set.groupOnly&&!members.length)}
    })
    const task=team && !set.groupOnly && !(db.game==='train' && db.task==='reps') ? db.task : 'all'
    const sub=task==='inside' ? (teams.find(g=>g.id===db.inside)||teams[0]) : null
    const reps=task==='reps', order=db.game==='train'
    const group=team&&!sub&&!reps
    const scope=sub?'inside.'+sub.id:reps?'reps.'+set.id:team?set.id:'person'
    const unit=group?'팀':'명', pool=sub?all.filter(p=>sub.ids.includes(p.id)):team?teams:all
    const used=c.used[scope]||[], exclude=c.exclude?.[scope]??db.noRepeat
    const block=x=>exclude&&!order&&used.includes(x.id)
    const available=pool.filter(x=>!x.off && !sub?.off)
    const active=available.filter(x=>!block(x))
    const lanes=reps?available.map(g=>({group:g,list:g.members.filter(p=>!block(p))})):[]
    const count=order?active.length:reps?lanes.length:Math.min(c.count[scope]||1,active.length)
    const invalid=lanes.find(l=>!l.list.length)
    const error=invalid?invalid.group.name+'의 중복 제외를 초기화해 주세요.':!available.length?'참가할 명단을 확인해 주세요.':!active.length?'모두 뽑혔어요! 중복 제외를 초기화하세요.':''
    const label=sub?sub.name+' 안에서':reps?set.label+' · 모둠별 대표':team?set.label:'개인전'
    return {c,set,teams,team,task,sub,group,scope,all,unit,pool,used,block,available,active,reps,lanes,order,count,error,label,exclude}
  }
  const brief=p=>({id:p.id,name:p.name,look:p.look})
  // 순서와 연출은 분리한다. 모둠전에서는 인원수와 무관하게 각 모둠이 한 자리를 가진다.
  function round(db) {
    const x=context(db)
    if(x.error) throw Error(x.error)
    const lanes=x.reps?x.lanes.map(l=>({name:l.group.name,list:shuffle(l.list).map(brief)})):[]
    const list=x.reps?lanes.map(l=>({...l.list[0],team:l.name})):shuffle(x.active).map(brief)
    const squads=x.task==='squad'?Object.fromEntries(x.active.map(g=>[g.id,g.members.map(brief)])):null
    const place=db.game==='marble'&&!x.reps?Math.min(list.length-x.count,db.rank==='last'?list.length:Math.max(0,(db.rank||1)-1)):0
    return {list,lanes,squads,place,results:list.slice(0,x.count),scope:x.scope,mode:db.mode,game:db.game,label:x.label,order:x.order,reps:x.reps,unit:x.unit}
  }
  function commit(c,r,exclude) {
    if(!r.order&&exclude) c.used[r.scope]=[...new Set([...(c.used[r.scope]||[]),...r.results.map(x=>x.id)])]
    const {list,lanes,squads,...record}=r
    c.history.unshift({...record,time:Date.now()})
    c.history.length=Math.min(c.history.length,60)
  }
  window.PartyData={key,read,newClass,current,selected,games,gameName,preset,uid,shuffle,random,context,round,commit,updatePeople,players}
})()
