const test = require('node:test')
const assert = require('node:assert/strict')
global.window = global
const memory = new Map()
global.localStorage = {getItem: key => memory.get(key) ?? null}
for(const file of ['data','art','motion','course','events','scenes','games'])require('../js/party-'+file+'.js')
const D = PartyData
function sample() {
  memory.clear()
  return D.read()
}

test('기존 명단을 처음 불러오고 동명이인과 제외 상태를 보존한다',()=>{
  const legacy=JSON.stringify(['봄','봄','여름'].map(name=>({name})))
  memory.set('bbobki_marbles',legacy)
  const db=D.read(),c=D.current(db)
  assert.equal(new Set(D.players(c).map(p=>p.name)).size,3)
  c.people[0].off=true
  memory.set(D.key,JSON.stringify(db))
  assert.equal(D.context(D.read()).active.length,2)
  assert.equal(memory.get('bbobki_marbles'),legacy)
})

test('모든 모둠 구성에 학생이 한 번씩만 배정된다',()=>{
  const db=sample(),c=D.current(db)
  c.sets.push(D.preset(c,8,'과학',true))
  D.updatePeople(c,[...c.people.slice(2).map(p=>p.name),'겨울'])
  for(const s of c.sets) {
    const ids=s.groups.flatMap(g=>g.ids)
    assert.deepEqual(ids.sort(),c.people.map(p=>p.id).sort())
  }
})

test('중복 제외는 개인과 모둠의 기록을 구분하고 열차는 전체를 사용한다',()=>{
  const db=sample(),c=D.current(db)
  db.noRepeat=true
  const round=D.round(db)
  D.commit(c,round,true)
  assert.equal(D.context(db).active.length,23)
  db.mode='team'
  assert.equal(D.context(db).active.length,6)
  D.commit(c,D.round(db),true)
  assert.equal(D.context(db).active.length,5)
  db.game='train'
  assert.equal(new Set(D.round(db).results.map(p=>p.id)).size,6)
  db.mode='person'
  assert.equal(D.round(db).results.length,24)
})

test('빈 모둠과 결석자를 제외하고 모둠별 한 명씩만 뽑는다',()=>{
  const db=sample(),c=D.current(db)
  db.mode='team';db.task='reps'
  c.people.slice(0,5).forEach(p=>p.off=true)
  const r=D.round(db)
  assert.equal(r.lanes.length,5)
  r.results.forEach((p,i)=>{
    assert.ok(r.lanes[i].list.some(m=>m.id===p.id))
    assert.equal(c.people.find(m=>m.id===p.id).off,undefined)
  })
  db.task='inside';db.inside=D.selected(c).groups[1].id
  assert.equal(D.context(db).active.length,3)
})

test('학생 명단이 없는 모둠전과 인원수가 다른 단체전',()=>{
  const db=sample()
  db.mode='team';db.task='squad'
  D.current(db).people[1].off=true
  const r=D.round(db)
  assert.equal(r.list.length,6)
  assert.equal(Object.values(r.squads).flat().length,23)
  const empty=D.newClass('새 반')
  db.classes.push(empty);db.current=empty.id
  assert.equal(D.round(db).list.length,6)
})

test('고정 시간 판정은 경기 순위를 빠짐없이 한 번씩 기록한다',()=>{
  const pool=D.current(sample()).people
  for(const game of Object.keys(D.games)){
    const sim=PartyGame.arena(pool,1280,700,4,game)
    assert.equal(new Set(sim.ranked.map(x=>x.id)).size,24)
    if(game==='crown'){
      assert.equal(pool[sim.frames.at(-1).king].id,sim.ranked[0].id)
      assert.ok(sim.changes.every((v,i,a)=>!i||v.t-a[i-1].t>=1.199))
    }
  }
})

test('작은 분할 경기장과 모둠 레이스에서 핀에 갇히지 않는다',()=>{
  const db=sample()
  db.game='marble';db.rank='last'
  assert.equal(D.round(db).place,23)
  for(const [n,w,h] of [[4,400,360],[4,210,170],[24,1280,720],[6,980,740]]){
    const sim=PartyGame.arena(D.current(db).people.slice(0,n),w,h,4,'marble')
    for(const {finish,path} of sim.tracks) {
      assert.ok(finish<=sim.steps)
      assert.equal(path.at(-1)[1],sim.length)
    }
  }
})

test('목록에서 빠진 경기의 기록과 저장한 모둠은 유지한다',()=>{
  const db=sample(),c=D.current(db)
  db.game='ufo'
  c.history.push({game:'ufo',results:[c.people[1]]})
  memory.set(D.key,JSON.stringify(db))
  const restored=D.read()
  assert.equal(restored.game,'crown')
  assert.equal(D.gameName(D.current(restored).history[0].game),'UFO 대소동')
  assert.deepEqual(D.current(restored),c)
})

test('왕관 전광판을 통과하지 않고 예고한 방향과 실제 바람이 일치한다',()=>{
  const sim=PartyGame.arena(D.current(sample()).people,1280,720,40,'crown')
  const {board:b,frames,r,gusts,events}=sim
  assert.ok(new Set(events.map(e=>e.kind)).size>=6)
  assert.ok(sim.links.length>=3)
  assert.ok(sim.links.every(v=>v.remote!==v.king&&v.mover!==v.other&&v.distance>sim.r*3))
  const plan=[...events,...gusts].sort((a,b)=>a.cue-b.cue)
  for(const [i,e] of plan.entries()){
    if(i)assert.ok(e.cue>plan[i-1].start+plan[i-1].duration)
    assert.ok(e.start>e.cue&&e.duration>0)
  }
  for(const g of gusts){
    assert.ok(Math.abs(g.dir)===1)
    assert.ok(frames.some(f=>f.gust===g&&!f.wind))
    assert.ok(frames.some(f=>f.gust===g&&f.wind===g.dir))
  }
  for(const f of frames)for(const [x,y] of f.pos){
    const dx=Math.max(0,Math.abs(x-b.x)-b.hw),dy=Math.max(0,Math.abs(y-b.y)-b.hh)
    assert.ok(Math.hypot(dx,dy)>=b.rad+r-.0001)
  }
})

test('열차 문과 아래쪽 직행 발사대 모두 실제로 도착한 순서대로 한 번씩만 태운다',()=>{
  for(const n of [1,2,6,24,60]){
    const list=D.newClass('기차',Array.from({length:n},(_,i)=>String(i))).people
    const sim=PartyGame.arena(list,1280,720,22,'train')
    assert.equal(new Set(sim.rides.map(v=>v.i)).size,n)
    for(const [j,v] of sim.rides.entries()){
      assert.equal(sim.ranked[j],list[v.i])
      if(j)assert.ok(v.time>sim.rides[j-1].time)
      const frame=sim.frames[Math.round(v.time*PartyMotion.fps)-1]
      const port=frame.ports[v.station]
      assert.ok(port.on)
      if(v.station){
        assert.ok(port.y>(sim.line+sim.h)/2)
        assert.ok(Math.hypot(v.x-port.x,v.y-port.y)<=port.rad)
      }else{
        assert.ok(Math.abs(v.x-v.door)<=v.gate)
        assert.ok(v.y<=sim.line+sim.r*1.32)
      }
      assert.equal(frame.num,j+1)
      assert.ok(!frame.pos.some(p=>p.i===v.i))
    }
  }
})

test('발판은 한 칸에 한 명만 착지하고 마지막 생존자와 뽑는 인원이 일치한다',()=>{
  for(const [n,goal] of [[1,1],[2,1],[4,4],[6,2],[24,1],[24,23],[120,6]]){
    const list=D.newClass('발판',Array.from({length:n},(_,i)=>String(i))).people
    const sim=PartyGame.arena(list,1280,720,18,'lava',goal)
    let live=new Set(list.map((_,i)=>i))
    for(const wave of sim.waves){
      assert.ok(wave.duration>0)
      if(wave.lap){
        const prev=sim.waves[wave.lap-1]
        assert.equal(wave.start,prev.start+prev.duration)
        for(const step of wave.steps)assert.equal(step.from,prev.steps.find(v=>v.i===step.i).target)
      }
      assert.deepEqual(new Set(wave.steps.map(p=>p.i)),live)
      const landings=wave.steps.filter(p=>p.secured)
      assert.ok(wave.steps.every(p=>wave.safe.has(p.target)))
      assert.equal(new Set(landings.map(p=>p.target)).size,wave.after)
      assert.ok(landings.every(p=>wave.safe.has(p.target)&&p.land<.81))
      for(const p of wave.losses.filter(v=>v.reason==='자리 경쟁')){
        assert.ok(landings.some(v=>v.target===p.target&&v.land<=p.land))
      }
      live=new Set(landings.map(p=>p.i))
      assert.ok(live.size>=goal)
    }
    assert.equal(live.size,goal)
    assert.deepEqual(new Set(sim.ranked.slice(0,goal)),new Set([...live].map(i=>list[i])))
    assert.equal(new Set(sim.ranked).size,n)
  }
})

test('구슬은 필요한 마지막 자리가 골인하는 순간에 끝난다',()=>{
  const sim=PartyGame.arena(D.current(sample()).people,1280,720,18,'marble')
  const {tracks}=sim
  assert.ok(sim.length>10*sim.h)
  assert.ok(new Set(tracks.map(v=>v.path[0][1])).size>2)
  assert.ok(sim.timeline.some(f=>f.gates.some(g=>g.locked&&g.charge>0)))
  assert.ok(sim.timeline.some(f=>f.gates.some(g=>!g.locked&&g.charge===1)))
  assert.ok(sim.events.filter(e=>e.start<tracks[0].finish).length>1)
  for(const [i,track] of tracks.entries()){
    if(i)assert.ok(track.finish>=tracks[i-1].finish)
    assert.equal(sim.ranked[i],track.p)
  }
  for(const [place,count] of [[0,1],[2,1],[2,5],[23,1],[0,24]]){
    const at=p=>PartyEvents.raceTime(sim,p,place,count)
    assert.equal(at(0),0)
    assert.equal(at(1),Math.ceil(tracks[place+count-1].finish))
    for(let j=1;j<=100;j++)assert.ok(at(j/100)>at((j-1)/100))
  }
})

test('반전은 같은 종목에서 연달아 같은 종류로 시작하지 않고 예고와 발동 시간을 구분한다',()=>{
  const options=['가','나','다','라']
  let last
  for(let j=0;j<12;j++){
    const picks=PartyMotion.drawKinds('연속성',options,4)
    assert.notEqual(picks[0],last)
    assert.equal(new Set(picks).size,4)
    const plan=PartyMotion.timeline(picks,18,.65)
    assert.ok(plan.every(e=>e.cue<e.start&&e.start+e.duration<18))
    last=picks[0]
  }
})

test('구슬 전광판은 당첨 등수와 무관하게 실제 선두를 가리키고 골인 뒤 1등을 유지한다',()=>{
  const sim=PartyGame.arena(D.current(sample()).people,1400,720,18,'marble')
  const winner=sim.tracks[0]
  for(const target of [0,2,23]){
    let seats
    for(let j=0;j<=100;j++){
      const progress=j/100,k=Math.floor(PartyEvents.raceTime(sim,progress,target,1))
      const view=PartyEvents.viewFor(sim,k,target,progress,false)
      assert.ok(view.cam>=0&&view.scale>0&&view.height>0)
      const names=sim.roster.map(v=>v.p.id)
      assert.equal(new Set(names).size,24)
      seats??=names
      assert.deepEqual(names,seats)
      const lead=PartyEvents.leaderAt(sim,k)
      if(k>=winner.finish)assert.equal(lead,winner)
      else assert.equal(lead.path[k][1],Math.max(...sim.tracks.map(v=>v.path[k][1])))
    }
  }
})

test('결승 경사면과 체크무늬 골인 지점은 실제 구슬이 통과하는 폭을 사용한다',()=>{
  const sim=PartyGame.arena(D.current(sample()).people,1280,720,18,'marble')
  const {chute,tracks,length,w}=sim
  assert.ok(Math.abs(PartyEvents.chuteWidth(chute,chute.start)-w/2)<.001)
  assert.ok(PartyEvents.chuteWidth(chute,length)<w*.15)
  for(const v of tracks){
    for(const [x,y] of v.path){
      if(y>=chute.start)assert.ok(Math.abs(x-chute.middle)<=PartyEvents.chuteWidth(chute,y)+.001)
    }
    assert.equal(v.path.at(-1)[1],length)
  }
  const end=PartyEvents.viewFor(sim,Math.ceil(tracks[0].finish),0,1,false)
  assert.ok(end.scale>1&&end.cam<length&&end.cam+end.height>length)
})

test('결승 플리퍼는 동시에 처지지 않고 양쪽이 번갈아 빠르게 받아친다',()=>{
  const sim=PartyGame.arena(D.current(sample()).people,1280,720,18,'marble')
  let changes=0,wasDown=false
  for(const frame of sim.timeline.slice(0,180)){
    const arms=frame.tools.filter(v=>v.toy==='arm')
    const left=arms[12].y>arms[0].y,right=arms[25].y>arms[13].y
    assert.ok(!(left&&right))
    if(left!==wasDown)changes++
    wasDown=left
  }
  assert.ok(changes>=8)
})

test('경기마다 세 길을 섞어 배치하며 구슬이 벽을 넘지 않고 결승에 진입한다',()=>{
  for(const [seconds,count] of [[4,1],[18,3],[40,7]]){
    const sim=PartyGame.arena(D.current(sample()).people,1280,720,seconds,'marble')
    assert.equal(sim.zones.length,count)
    assert.equal(new Set(sim.zones.map(z=>z.kind)).size,Math.min(count,3))
    assert.equal(new Set(sim.zones.map(z=>z.layout)).size,Math.min(count,3))
    assert.ok(sim.zones.at(-1).end<sim.chute.start)
    for(const z of sim.zones){
      const g=z.stopper
      if(z.id){
        const prior=sim.zones[z.id-1]
        assert.ok(prior.end<z.start)
        assert.notEqual(prior.layout,z.layout)
      }
      assert.equal(!!g,z.layout==='funnel')
      if(g)assert.ok(g.visitors.size>0&&g.open>g.first)
      for(const v of sim.tracks){
        if(g){
          const k=v.path.findIndex(([,y])=>y>=g.y)
          assert.ok(k>=g.open)
          assert.ok(Math.abs(v.path[k][0]-z.center)<=z.waist+.001)
        }
        let branch=0
        for(const [k,[x,y]] of v.path.entries()){
          if(y<z.start||y>z.end)continue
          if(z.island&&y>=z.island[0][0]&&y<=z.island.at(-1)[0]){
            const left=PartyCourse.limits(z,y,-1,k)
            const side=x<=left.r+.001?-1:1
            if(branch)assert.equal(side,branch)
            branch=side
          }else branch=0
          const bounds=PartyCourse.limits(z,y,branch,k)
          assert.ok(bounds.l<=x+.001&&x<=bounds.r+.001)
        }
      }
      const taken=z.prizes.filter(p=>p.taken!=null)
      assert.equal(new Set(taken.map(p=>p.owner)).size,taken.length)
      for(const p of taken){
        const v=sim.tracks.find(v=>v.i===p.owner)
        assert.equal(v.path[p.taken+1][3],p.kind)
        assert.equal(sim.pickups.filter(hit=>hit.i===p.owner&&hit.k===p.taken&&hit.toy===p.kind).length,1)
      }
    }
  }
})

test('마개를 한 구슬이 반복해서 때릴 때는 추가로 열리는 시간이 당겨지지 않는다',()=>{
  const z=PartyCourse.course(10,7,1200,720,28,1).find(z=>z.stopper)
  const g=z.stopper,delay=g.delay,hits=[],devices=[]
  devices[z.id]=PartyCourse.device(z,0)
  const tap=(i,k)=>PartyCourse.through([z],devices,
    {i,x:z.center,y:g.y,r:28,vx:0,vy:2,routes:new Set()},k,hits)
  tap(0,5)
  tap(0,6)
  assert.equal(g.delay,delay-4)
  tap(1,7)
  assert.equal(g.delay,delay-8)
  tap(2,5+g.delay)
  assert.equal(g.open,5+g.delay)
  assert.equal(hits.filter(a=>a.toy==='cork').length,1)
})

test('갈림길의 중앙 벽이 구슬을 나누고 두 길에 아이템을 한 개씩 준다',()=>{
  const z=PartyCourse.course(10,7,1200,720,28,1).find(z=>z.island)
  const hits=[],devices=[]
  devices[z.id]=PartyCourse.device(z,0)
  for(const side of [-1,1]){
    const i=side<0?0:1
    const prize=z.prizes[i]
    const lane=PartyCourse.limits(z,prize.y,side)
    const a={i,x:(lane.l+lane.r)/2,y:prize.y,vx:0,vy:3,r:28,routes:new Set()}
    PartyCourse.through([z],devices,a,0,hits)
    assert.equal(a.side,side)
    assert.equal(prize.owner,i)
    a.x=z.center+side*(-5)
    PartyCourse.through([z],devices,a,1,hits)
    assert.ok(side<0?a.x<lane.r:a.x>lane.l)
    a.y=z.island[2][0]+5
    PartyCourse.through([z],devices,a,2,hits)
    assert.equal(z.firstOut[side].i,i)
  }
  assert.equal(hits.filter(h=>h.item).length,2)
})

test('지그재그 길은 서로 반대쪽으로 꺾이며 줄무늬 벽이 구슬을 튕긴다',()=>{
  const z=PartyCourse.course(10,7,1200,720,28,1).find(z=>z.layout==='slalom')
  const [first,second]=[z.walls[1],z.walls[3]]
  assert.ok((first[1]+first[2]-z.w)*(second[1]+second[2]-z.w)<0)
  const a={i:0,x:z.dir===1?20:1180,y:first[0]-50,vx:0,vy:5,r:28,routes:new Set()},devices=[]
  devices[z.id]=PartyCourse.device(z,0)
  PartyCourse.through([z],devices,a,0,[])
  assert.ok(a.vx*z.dir>0&&a.vy>0)
})

test('돼지 코 양쪽은 가속과 재채기가 엇갈리고 한 구슬에 두 번 적용되지 않는다',()=>{
  const z=PartyCourse.course(10,7,1200,720,28,1).find(z=>z.kind==='sneeze')
  const d=PartyCourse.device(z,0),devices=[],hits=[]
  devices[z.id]=d
  assert.equal(PartyCourse.device(z,60).hot,-d.hot)
  for(const side of [-1,1]){
    const a={i:side,x:d.x+side*100,y:z.y,r:20,vx:0,vy:3,routes:new Set()}
    PartyCourse.through([z],devices,a,0,hits)
    assert.ok(side===d.hot?a.vy<0:a.vy>3)
    a.vy=3
    PartyCourse.through([z],devices,a,1,hits)
    assert.equal(a.vy,3)
  }
  assert.deepEqual(hits.map(h=>h.toy).sort(),['sneeze','zoom'])
})

test('구슬별 변신과 가속은 획득한 구슬에만 적용되고 시간이 지나면 풀린다',()=>{
  const byKind=kind=>({vx:1,vy:4,reward:kind?{start:0,end:52,kind}:undefined})
  const [mini,giant,rocket,gum,plain]=['mini','giant','rocket','gum',''].map(byKind)
  for(const a of [mini,giant,rocket,gum,plain])PartyCourse.reward(a,10,1,28)
  assert.equal(plain.r,28)
  assert.equal(plain.vy,4)
  assert.ok(mini.r<plain.r&&giant.r>plain.r)
  assert.ok(rocket.vy>plain.vy&&gum.vy<plain.vy)
  PartyCourse.reward(gum,25,1,28)
  assert.ok(gum.vy>plain.vy)
  for(const a of [mini,giant,rocket,gum]){
    assert.equal(PartyCourse.reward(a,52,1,28).active,'')
    assert.equal(a.r,28)
  }
})
