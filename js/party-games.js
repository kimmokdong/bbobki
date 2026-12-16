/* 추첨 장면은 고정 시간 간격으로 계산한다. 느린 컴퓨터, 일시정지, 다시 보기, 건너뛰기가 판정에 영향을 주지 않는다. */
(() => {
  const {box,ellipse,shape,crown,sprite,colors}=PartyArt
  const ink='#172655',TAU=2*Math.PI
  let audio, level=1, raf=0, session
  function sound(n){
    level=n
    if(n && window.AudioContext) {
      try { audio ||= new AudioContext(); if(audio.state==='suspended')audio.resume().catch(()=>{}) } catch {}
    }
  }
  function beep(hz=600,d=.12,type='sine',gain=.08,wait=0,end=hz){
    if(!audio||!level)return
    const a=audio,o=a.createOscillator(),g=a.createGain(),t=a.currentTime+wait
    o.type=type;o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+d)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d)
    o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02)
  }
  function win(){[523,659,784,1046,784,1175,1318].forEach((v,i)=>beep(v,.34,'triangle',.16,i*.105))}
  function text(c,str,x,y,size,col='white',stroke=ink,limit=2000,width=5){
    c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.font=`${size}px Jua, sans-serif`
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.strokeText(str,x,y,limit)}
    c.fillStyle=col;c.fillText(str,x,y,limit);c.restore()
  }
  function gradient(c,h,a,b){
    const f=c.createLinearGradient(0,0,0,h);f.addColorStop(0,a);f.addColorStop(1,b);return f
  }
  function actor(c,p,x,y,r,t,m,label=true,focus=false,jersey='',spin=0,right=Infinity,bottom=Infinity){
    const step=Math.sin(t*15+p.look)
    ellipse(c,x,y+r*.93,r*.91,r*.19,'#2422572b')
    c.save();c.translate(x,y-4*Math.abs(step));c.rotate(.08*step+spin)
    c.drawImage(sprite(p.look,m,Math.round(step)),-r*1.1,-r*1.1,r*2.2,r*2.2);c.restore()
    if(jersey){
      box(c,x-r*.77,y+r*.26,r*1.54,r*.44,r*.2,jersey,ink,2)
      ellipse(c,x,y+r*.47,r*.11,r*.11,'white')
    }
    if(label) {
      const s=focus?Math.max(24,r*.68):Math.max(15,r*.53),w=Math.min(Math.max(r*3,102),p.name.length*s+20)
      const tx=clamp(x,w/2+4,right-w/2-4),ty=y+r*.66+s*1.23>bottom?y-r-s*1.23:y+r*.66
      box(c,tx-w/2,ty,w,s*1.23,9,focus?'#ffdb3a':'#13234ce6',focus?ink:'white',focus?3:1.5)
      text(c,p.name,tx,ty+s*.65,s,focus?ink:'white',null,w-8)
    }
  }
  const clamp=(a,min=0,max=1)=>Math.min(max,Math.max(min,a))
  function teamRun(c,members,team,x,y,r,t,m,focus,spin,right,bottom,tag){
    const n=members.length,uniform=colors[team.look%colors.length]
    const lead=Math.floor(t/1.8)%n
    const scale=r/Math.max(1,Math.sqrt(n)*.76)
    ellipse(c,x,y,r*1.06,r*.95,uniform+'46',uniform,3)
    for(let j=n-1;j>=0;j--){
      const a=j/Math.max(1,n-1)*TAU+t*.7+spin,d=j?r*.74:0
      const p=members[(lead+j)%n]
      actor(c,p,x+Math.cos(a)*d,y+Math.sin(a)*d,scale*(j?.69:1.05),t,j?1:m,false,false,uniform)
    }
    if(!tag)return
    const size=Math.max(21,r*.44),width=Math.max(78,r*2.2)
    const tx=clamp(x,width/2+4,right-width/2-4),ty=y+r*.76+size*1.36>bottom?y-r-size*1.36:y+r*.76
    box(c,tx-width/2,ty,width,size*1.36,10,focus?'#ffdc34':ink,uniform,3)
    text(c,team.name,tx,ty+size*.73,size,focus?ink:'white',null,width-6)
  }

  function arena(list,w,h,seconds,game,count=1){
    // 모둠별로 작은 화면을 쓰더라도 최소 경기장 규격과 캐릭터 간격을 유지한다.
    const scale=Math.max(1,1040/w,670/h)
    w*=scale;h*=scale
    const build={crown:PartyMotion.chase,train:PartyMotion.railway,lava:PartyMotion.stepping,marble:PartyEvents.race}
    const sim=build[game](list,w,h,seconds,count)
    sim.scale=scale
    return sim
  }
  function drawArena(c,sim,t,s,replay=false){
    c.save();c.scale(1/sim.scale,1/sim.scale)
    PartyScenes.draw(c,sim,t,s,{actor,teamRun,beep,text,gradient},replay)
    c.restore()
  }
  function draw(s,now) {
    const {ctx:c,w,h,duration,round:r,pre}=s
    const elapsed=Math.max(0,now-pre),end=elapsed>=duration,replay=s.replay&&end&&elapsed>=duration+.42
    const t=replay?clamp(duration-1.4+(elapsed-duration-.42)*.57,0,duration):Math.min(duration,elapsed)
    s.ending=Math.max(0,elapsed-duration)
    s.locating=!!s.title&&now<pre
    if(s.title)s.title.textContent=s.locating?(r.game==='marble'?'내 구슬 찾기':'내 캐릭터 찾기'):PartyData.gameName(r.game)
    if(end&&!s.bell){s.bell=true;beep(1140,.53,'sine',.13);beep(1510,.35,'sine',.1,.15)}
    c.setTransform(s.canvas.width/w,0,0,s.canvas.height/h,0,0);c.clearRect(0,0,w,h)
    c.lineCap=c.lineJoin='round'
    if(r.reps){
      box(c,0,0,w,h,0,'#528ede')
      for(const [i,sim] of s.sims.entries()){
        const cw=sim.w/sim.scale,ch=sim.h/sim.scale
        const x=i%s.cols*cw,y=Math.floor(i/s.cols)*ch
        c.save();c.translate(x,y);c.beginPath();c.roundRect(5,5,cw-10,ch-10,17);c.clip()
        drawArena(c,sim,t,s)
        const who=sim.leadName&&!s.locating?'   ·   1등 '+sim.leadName:''
        text(c,r.lanes[i].name+who,cw/2,21,23,who?'#fff18e':'white',ink,cw-25)
        c.restore()
      }
    }else drawArena(c,s.sims[0],t,s,replay)
    const second=Math.ceil(duration-elapsed)
    if(!end&&now>pre&&s.second!==second){
      s.second=second
      if(second<=3)beep(950,.11,'triangle',.15)
    }
    const beat=Math.floor(now*3.5)
    if(level===2&&beat!==s.beat&&!end){
      s.beat=beat
      beep([262,330,392,523,440,392,330,294,220,262,349,440,392,330,294,196][beat%16],.21,'triangle',.044)
    }
    if(s.locating){
      const num=Math.ceil(pre-now)
      if(s.number!==num&&num<=3)beep(780-num*114,.16,'triangle',.12)
      s.number=num
    }else if(now<pre){
      const num=Math.ceil((pre-now)*3/pre)
      if(num!==s.number){s.number=num;beep(800-num*116,.21,'triangle',.18)}
      box(c,0,0,w,h,0,'#111c504d');text(c,num+'',w/2,h*.49,195,'#ffe84e',ink,w,21)
    }
    s.timer.textContent=s.locating?Math.ceil(pre-now)+'초':replay?'다시 보기':now<pre?'준비!':Math.max(0,duration-elapsed).toFixed(1)+'초'
  }
  function stop(){cancelAnimationFrame(raf);session=null}
  function finish(){
    if(!session)return
    const {done,round}=session
    stop();win();done(round)
  }
  function tick(ts){
    const s=session
    if(!s||s.paused)return
    if(s.last!=null)s.time+=Math.max(0,Math.min(.15,(ts-s.last)/1000))
    s.last=ts
    draw(s,s.time)
    if(s.time>=s.pre+s.duration+(s.replay?3.25:.85)){finish();return}
    raf=requestAnimationFrame(tick)
  }
  function pause(yes){
    if(!session)return
    cancelAnimationFrame(raf);session.last=null;session.paused=yes
    if(!yes)raf=requestAnimationFrame(tick)
  }
  function start(round,pace,done) {
    stop()
    const canvas=document.getElementById('play'),ratio=clamp(canvas.clientWidth/canvas.clientHeight,.6,2.7)
    const w=Math.round(Math.max(1000,ratio*720)),h=Math.round(w/ratio)
    const scale=Math.min(1.5,Math.max(1,canvas.clientWidth/w))
    canvas.width=w*scale;canvas.height=h*scale
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
    const s={canvas,ctx:canvas.getContext('2d'),w,h,round,done,reduce,timer:document.getElementById('timer'),time:0,pre:[.9,2.2,3][pace],
      duration:(round.order?[7,22,43]:[4,18,40])[pace],replay:pace>0&&!reduce&&round.game==='crown'&&!round.reps&&round.list.length>1}
    if(round.game==='lava'||round.game==='marble'){
      s.pre=[4,6,8][pace]
      s.title=document.querySelector('#playBar b')
      s.sign=document.getElementById('raceSign')
    }
    if(round.reps){
      const n=round.lanes.length
      s.cols=Math.max(1,Math.min(n,Math.round(Math.sqrt(n*ratio/1.22))))
      const rows=Math.ceil(n/s.cols)
      s.sims=round.lanes.map(l=>arena(l.list,w/s.cols,h/rows,s.duration,round.game))
      round.results=s.sims.map((a,i)=>({...a.ranked[0],team:round.lanes[i].name}))
    } else {
      const sim=arena(round.list,w,h,s.duration,round.game,round.results.length)
      const start=round.place||0
      s.sims=[sim];round.results=sim.ranked.slice(start,start+round.results.length)
    }
    session=s;raf=requestAnimationFrame(tick)
  }
  window.PartyGame={sound,beep,win,stop,finish,pause,start,arena}
})()
