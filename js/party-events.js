/* 핀볼은 접촉 속도와 장치의 이동 속도를 함께 반영한다. 카메라는 해당 순간의 순위를 따라간다. */
(() => {
  const {ellipse,box,shape}=PartyArt
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
  const ink='#172555',tau=2*Math.PI
  const tricks={
    soda:['사이다 뚜껑 열립니다!','뻥! 탄산 거품이 솟아요!','#1f949c'],
    pop:['옥수수 볶는 중…','톡톡! 팝콘 범퍼!','#c5561b'],
    magnet:['자석에 전기가 들어와요!','철썩! 오리한테 달라붙어요!','#8345c9'],
  }
  // 양쪽 발사대의 빈 칸을 무작위로 뽑고 칸 안에서도 출발점과 속도를 달리한다.
  // 출발 전에 보여 주는 이름표와 실제 첫 프레임이 같은 좌표를 사용한다.
  function scatter(list,w,h,r,u,seed){
    const half=Math.ceil(list.length/2)
    const cols=Math.min(half,Math.ceil(Math.sqrt(half*w*.64/h)))
    const rows=Math.ceil(half/cols),dw=w*.455/cols,dh=h*.49/rows
    const cells=Array.from({length:cols*rows},(_,i)=>i)
    const bags=[PartyData.shuffle(cells),PartyData.shuffle(cells)]
    return list.map((p,i)=>{
      const side=i%2?1:-1,cell=bags[i%2].pop()
      const x=w*(.5+side*.242)+dw*(cell%cols-(cols-1)*.5+(Math.random()-.5)*.31)
      const y=.29*h+dh*(Math.floor(cell/cols)-(rows-1)*.5+(Math.random()-.5)*.29)
      const vx=-(6+Math.random()*6)*side+Math.cos(seed+i)*4
      return {p,i,r,x:clamp(x,r*1.22,w-r*1.22),y:clamp(y,r*1.6,h*.524),
        vx:vx*u,vy:(Math.random()*11+1)*u,path:[],last:-100,labelWidth:dw*.82,labelHeight:dh*.29}
    })
  }

  // 경사면의 법선으로 속도를 반사한다. 화면의 레일과 판정은 동일한 폭 함수를 쓴다.
  function chuteWidth(chute,y){
    return chute.exit+chute.slope*clamp(chute.throat-y,0,chute.throat-chute.start)
  }
  function bank(a,chute,u){
    if(a.y<chute.start)return
    const side=a.x<chute.middle?-1:1
    const slope=a.y>=chute.throat?0:chute.slope
    const edge=chuteWidth(chute,a.y)-a.r*Math.hypot(1,slope)
    if(Math.abs(a.x-chute.middle)<edge)return
    a.x=chute.middle+side*edge
    const v=(a.vx*side+a.vy*slope)/(1+slope*slope)
    if(v>0){
      a.vx-=side*v*1.58
      a.vy-=slope*v*1.58
      if(slope&&Math.abs(a.vx)<2*u)a.vx=-side*3*u
    }
  }
  function race(list,w,h,seconds){
    const n=list.length,u=Math.min(w/980,h/700)
    const sections=seconds<7?3:seconds<30?10:21
    const steps=[],tracks=[],hits=[]
    const pitch=w/Math.max(5,Math.round(w/(182*u)))
    const r=Math.min(28*u,pitch*.17,Math.sqrt(w*h/(n*29)))
    const exit=Math.max(2.55*r,w*.076)
    const pegs=[],seed=Math.random()*tau
    const balls=scatter(list,w,h,r,u,seed)
    const live=new Set(balls)
    for(const ball of balls)ball.routes=new Set()
    const winds=[],bouncers=[],mouths=[]
    const obstacles=PartyMotion.drawKinds('map',['gate','sweep','gate','duo','sweep'],sections)
    const trap=sections-2-PartyData.random(sections>5?2:1)
    obstacles[trap]='gate'
    const zones=PartyCourse.course(sections,trap,w,h,r,u)
    // 맨 끝에 합류 구간이 뽑혀도 출구와 결승 경사면 사이에 여유를 남긴다.
    const length=Math.max(h*(sections+1.84),zones.at(-1).end+h*1.5)
    const chute={middle:w/2,exit,start:length-1.36*h,throat:length-.17*h,slope:(w/2-exit)/(1.19*h)}
    for(let j=0;j<sections;j++){
      const y=(j+.98)*h
      if(zones.some(z=>z.slot===j))continue
      const type=obstacles[j]
      if(type==='gate'){
        mouths.push({y,trap:j===trap||sections>8&&j>2&&Math.random()<.26,hold:51+Math.random()*45,phase:Math.random()*tau,rate:2.8+Math.random()*1.5,offset:Math.random()*.26-.13})
      }else{
        const dir=Math.random()<.5?-1:1
        for(let m=0;m<(type==='duo'?2:1);m++){
          bouncers.push({y:y+m*h*.18,dir:m?-dir:dir,phase:Math.random()*tau,speed:1.86+Math.random()*1.3,toy:Math.random()<.55?'spring':'banana'})
        }
      }
      if(Math.random()<.71)winds.push({y:y-h*.145,height:h*.145,phase:Math.random()*tau})
      for(const dy of [-.37,.35]){
        if(zones.some(z=>z.slot===j+Math.sign(dy)))continue
        const gap=dy<0?pitch*1.21:pitch
        for(let x=gap*(.36+Math.random()*.55);x<w-gap*.23;x+=gap){
          const toy=Math.random()<.32
          pegs.push({x,y:y+h*(dy+.058*Math.sin(x*.018+seed+j)),rad:toy?22*u:14*u,toy:toy?'duck':'pin'})
        }
      }
    }
    // 구간 수에 맞춰 사건 수와 간격을 바꾼다. 경기장과 사건은 출발 전에 한 번만 만든다.
    const base=length/(12*u),max=Math.ceil(base*3.4+720)
    const period=Math.ceil(base*2.05)
    const events=PartyMotion.timeline(PartyMotion.drawKinds('marble',Object.keys(tricks),
      Math.max(3,Math.round(period/(165+Math.random()*60)))),period,18)
    const lanes=PartyMotion.drawKinds('whale',[.095,.5,.905],Math.ceil(max/66)+1)
    let cycle=-1,nextSplash=0,splashStart=0
    const bands=Array.from({length:Math.ceil(length/h)},()=>[])
    // 긴 코스에서도 바로 위아래 구간의 핀만 검사한다.
    for(const pin of pegs)for(let m=-1;m<=1;m++)bands[Math.floor(pin.y/h)+m]?.push(pin)
    for(let k=0;live.size;k++){
      const t=k/60,tools=[],jets=winds.map(a=>Math.cos(t*3.7+a.phase))
      const event=events.find(e=>k>=e.cue&&k<e.start+e.duration)
      const act=k>=event?.start?event.kind:''
      const devices=zones.map(z=>PartyCourse.device(z,k))
      const nearEnd=clamp((k-base*1.75-210)/240,0,1)
      if(k>=nextSplash){
        cycle++;splashStart=k;nextSplash=k+76+Math.floor(Math.random()*72)
      }
      const beat=(k-splashStart)/(nextSplash-splashStart)*104
      const whale={cycle,x:w/2+exit*1.54*(lanes[cycle%lanes.length]-.5),beat,
        show:nearEnd<1?clamp(Math.min(beat,104-beat)/16,0,1):0,
        jet:nearEnd<1?clamp(Math.min((beat-40)/11,(83-beat)/21),0,1):0}
      const gates=mouths.map(m=>{
        if(m.trap&&m.arrived==null&&[...live].some(b=>b.y+b.r>=m.y-39*u))m.arrived=k
        const charge=m.arrived==null?0:clamp((k-m.arrived)/m.hold,0,1)
        const locked=m.trap&&charge<1&&nearEnd<1
        const open=locked?0:Math.max(nearEnd,clamp(.49+.75*Math.cos(m.phase+t*m.rate),0,1))
        const center=w*(.5+m.offset+.09*Math.sin(t*2.7+m.phase)),gap=w*(.02+.39*open)
        return {y:m.y,charge,locked,left:locked?center:Math.max(0,center-gap),right:locked?center:Math.min(w,center+gap)}
      })
      const retract=Math.max(.24*Math.max(0,Math.cos(t*2.7+seed))**4,nearEnd)
      for(const p of bouncers){
        const a=t*p.speed*p.dir+p.phase
        tools.push({x:w*(.5+.355*Math.sin(a)),y:p.y,rad:35*u,toy:p.toy})
      }
      // 양쪽이 반대 박자로 받아친다. 아래로 처진 구간은 빨리 지나고 수평에 가까울 때 길게 뻗는다.
      const swing=Math.sin(9.6*t+seed)
      for(const side of [-1,1]){
        const beat=side*swing
        const a=-.075+.47*(beat-.18)/(1-.18*beat)
        const y=length-.57*h
        const armWidth=chuteWidth(chute,y)-20*u
        const p={x:w/2+side*armWidth,y,side,a}
        for(let m=0;m<=12;m++){
          const d=m*armWidth*.072*(1-retract)
          tools.push({x:p.x-Math.cos(a)*d*side,y:p.y+Math.sin(a)*d,rad:14*u,toy:'arm',root:m===0})
        }
      }
      const prior=steps.at(-1)?.tools
      tools.forEach((p,i)=>{
        p.vx=p.x-(prior?.[i]?.x??p.x)
        p.vy=p.y-(prior?.[i]?.y??p.y)
      })
      const active=[...live]
      const ranks=active.slice().sort((a,b)=>b.y-a.y)
      const front=ranks[0].y
      steps.push({tools,jets,whale,gates,event,act,devices,leader:ranks[0].i,live:ranks.map(p=>p.i),finished:tracks.length})
      for(const a of active){
        // 간격이 벌어질수록 파란 추진력이 세진다. 가속 중에도 모든 장애물과 충돌한다.
        const boost=clamp(((front-a.y)/h-.30)*2.7,0,1)
        a.vy+=(.59+boost*1.72)*u
        const {active:prize,fast}=PartyCourse.reward(a,k,u,r)
        a.path.push([a.x,a.y,boost,prize,a.r])
        const band=bands[Math.floor(a.y/h)]
        if(act==='magnet')for(const p of band){
          const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy)
          if(p.toy==='duck'&&d>0&&d<192*u){a.vx+=dx/d*1.35*u;a.vy+=dy/d*1.35*u}
        }
        if(act==='soda'&&a.soda!==event&&Math.sin(a.x/w*tau*2+t*3)>.3){
          a.soda=event;a.vy=-10.8*u;a.vx+=event.dir*3*u
        }
        for(let j=0;j<winds.length;j++){
          if(Math.abs(a.y-winds[j].y)<winds[j].height/2)a.vx+=jets[j]*.81*u
        }
        a.vx=clamp(a.vx,-16*u,16*u);a.vy=clamp(a.vy,-15*u,((fast?24:15)+boost*7)*u)
        a.x+=a.vx;a.y+=a.vy
      }
      const solid=k<max
      if(solid)for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)
        PartyMotion.collide(active[i],active[j],active[i].r>r||active[j].r>r?1.23:.84)
      for(const a of active){
        const radius=a.r
        PartyCourse.through(zones,devices,a,k,hits)
        if(solid)for(const g of gates){
          if(a.y<g.y-radius-19*u||a.y>g.y+radius+19*u)continue
          if(a.x>g.left+radius&&a.x<g.right-radius)continue
          const above=a.path.at(-1)[1]<g.y
          a.y=g.y+(above?-1:1)*(radius+20*u)
          a.vy=(above?-1:1)*Math.max(5*u,Math.abs(a.vy)*.63)
          a.vx+=(a.x<(g.left+g.right)*.5?1:-1)*4.4*u
          if(k-a.last>16){hits.push({k,i:a.i,x:a.x,y:g.y,toy:'gate'});a.last=k}
        }
        if(solid)for(const devices of [tools,bands[clamp(Math.floor(a.y/h),0,bands.length-1)]])for(const p of devices){
          const dx=a.x-p.x,dy=a.y-p.y,limit=p.rad+radius
          if(dx*dx+dy*dy>=limit*limit)continue
          const d=Math.hypot(dx,dy)||.01,nx=dx/d,ny=dy/d
          const v=(a.vx-(p.vx||0))*nx+(a.vy-(p.vy||0))*ny
          a.x=p.x+nx*limit;a.y=p.y+ny*limit
          if(v>=0)continue
          a.vx-=nx*v*1.69;a.vy-=ny*v*1.69
          if((p.toy!=='pin'||act==='pop')&&k-a.last>19&&nearEnd<1){
            a.vx+=nx*6*u;a.vy-=p.toy==='arm'?10*u:4*u
            if(p.toy==='banana')a.vx=14*u*Math.sign(dx||1)
            if(act==='pop')a.vy=-12*u
            hits.push({k,i:a.i,x:p.x,y:p.y,toy:act==='pop'?'pop':p.toy})
            a.last=k
          }
          if(Math.abs(a.vx)<u*.56)a.vx=(nx<0?-1:1)*u*1.42
        }
        if(a.x<radius||a.x>w-radius){
          a.x=clamp(a.x,radius,w-radius);a.vx*=-.94
        }
        if(a.y<radius){a.y=radius;a.vy=Math.abs(a.vy)}
        bank(a,chute,u)
        if(whale.jet&&a.splash!==cycle&&Math.abs(a.x-whale.x)<66*u+radius&&a.y+radius>=length-whale.jet*h*.48){
          a.vy=-15*u;a.vx=(a.x<whale.x?-1:1)*9*u
          a.splash=cycle
          a.y=Math.min(a.y,length-1)
          hits.push({k,i:a.i,x:a.x,y:a.y,toy:'whale'})
        }
        if(a.y>=length){
          const prev=a.path.at(-1)[1]
          a.finish=k+clamp((length-prev)/Math.max(.001,a.y-prev),0,1)
          a.path.push([a.x,length,0,'',r]);tracks.push(a);live.delete(a)
        }
      }
    }
    tracks.sort((a,b)=>a.finish-b.finish)
    const pickups=hits.filter(hit=>hit.item)
    return {game:'marble',list,w,h,u,seconds,pegs,r,winds,events,sections,steps:steps.length,timeline:steps,tracks,hits,pickups,length,max,chute,zones,ranked:tracks.map(a=>a.p)}
  }

  // 뽑는 자리까지 골인하면 곧바로 끝난다. 막판 경합을 조금 더 느리게 보여 준다.
  function raceTime(sim,progress,place,count){
    const finish=Math.ceil(sim.tracks[place+count-1].finish)
    const slow=Math.min(52,finish*.057),tail=Math.min(.107,2.24/sim.seconds)
    if(progress>=1)return finish
    if(progress>=1-tail)return finish-slow*(1-progress)/tail
    // 양쪽 선두를 읽기 힘들 만큼 빨리 지나가는 갈림길에만 시간을 나눠 준다.
    // 재생 시계만 조절하므로 실제 도착 순서와 결승의 슬로 모션은 그대로다.
    const main=finish-slow,rate=main/((1-tail)*sim.seconds)
    if(!sim.pacing||sim.pacing.finish!==finish){
      const turns=[]
      let total=main
      for(const z of sim.zones){
        if(!z.island||sim.seconds<7||z.exit>=main)continue
        const span=z.exit-z.entry
        const extra=clamp(rate*1.85-span,0,span*1.2)
        if(extra>0){
          turns.push({start:z.entry,end:z.exit+extra,extra})
          total+=extra
        }
      }
      sim.pacing={finish,turns,total}
    }
    let tick=sim.pacing.total*progress/(1-tail)
    for(const {start,end,extra} of sim.pacing.turns){
      if(tick<=start)break
      if(tick<end)return tick-extra*smooth((tick-start)/(end-start))
      tick-=extra
    }
    return tick
  }
  function fountain(c,sim,frame,t,reduced){
    const {length,u,h}=sim,{show,jet,x,beat}=frame.whale
    if(!show)return
    c.save();c.translate(x,length);c.scale(u,u)
    if(jet){
      const top=-jet*h*.48/u
      box(c,-66,top,132,95-top,55,'#31dfff70','#86f6ff',4)
      for(let j=0;j<7;j++){
        const q=reduced?j/7:(j*.34+7*t)%1
        box(c,-51+16*j,top*q,6,32,3,'#eaffff')
        ellipse(c,-59+j*20,top+Math.sin(j*2+t*11)*10,17,15,'#beffff')
      }
    }else if(beat<40){
      c.save();c.globalAlpha=show*(reduced?.65:.65+.3*Math.sin(t*18))
      for(const side of [-1,1])box(c,side*66,-135,4,137,2,'#ffea78')
      for(const y of [-113,-74]){c.save();c.translate(0,y);shape(c,'M-26 13L0-5 26 13',null,'#ffe547',9);c.restore()}
      c.restore()
    }
    c.translate(0,110+(1-show)*115)
    ellipse(c,0,0,92,62,'#409df3',ink,5)
    ellipse(c,0,25,73,37,'#a4f6ff')
    for(const side of [-1,1]){
      ellipse(c,side*49,-1,13,6,'#ff9aab')
      if(jet)shape(c,`M${side*45}-25l${-side*13} 7 ${side*13} 6`,null,ink,6)
      else ellipse(c,side*38,-17,6,9,ink)
    }
    ellipse(c,0,0,jet?14:8,jet?15:7,'#702d57',ink,3)
    c.restore()
  }
  function jaws(c,g,w,u,text){
    const color=g.locked?'#ff5274':'#1abbae'
    for(const side of [-1,1]){
      const width=side<0?g.left:w-g.right
      if(width<=0)continue
      c.save();c.translate(side<0?0:w,g.y);c.scale(-side,1)
      box(c,-12*u,-21*u,width+12*u,42*u,17*u,color,ink,4*u)
      box(c,-12*u,6*u,width+4*u,9*u,4*u,'#ffffff69')
      c.scale(u,u)
      for(let x=22;x<width/u-85;x+=39){
        c.save();c.translate(x,-17)
        shape(c,'M-14 0 L0-14 14 0Z','#fffbd6',ink,2);c.restore()
      }
      if(width/u>78){
        c.translate(width/u-39,-13)
        ellipse(c,0,0,24,24,'white',ink,4)
        ellipse(c,8,-2,10,11,ink);ellipse(c,10,-6,3,3,'white')
        shape(c,'M-20-30L14-14',null,ink,6)
      }
      c.restore()
    }
    if(g.locked&&g.charge>0){
      box(c,w/2-132*u,g.y+31*u,264*u,36*u,16*u,ink)
      box(c,w/2-128*u,g.y+35*u,256*u*g.charge,28*u,14*u,'#f5b025')
      text(c,'상어가 입을 벌려요!',w/2,g.y+50*u,22*u,'white',ink,240*u,4*u)
    }
  }
  function launch(c,w,h,u,phase,k,reduced){
    // 발사대 두 곳의 궤적을 보여 준다. 구슬은 물리 계산에 쓰는 실제 위치에서 출발한다.
    for(const side of [-1,1]){
      const col=side<0?'#37dcff':'#ff91bc'
      c.save();c.globalAlpha=clamp(1-k/40,0,1)
      c.translate(w*(.5+side*.239),h*.276)
      ellipse(c,0,0,w*.23,h*.228,col+'17',col+'87',4*u)
      for(let j=0;j<8;j++){
        const a=tau*j/8+(reduced?0:phase*2.6*side)
        c.beginPath();c.ellipse(0,0,w*.222,h*.218,0,a,a+.44)
        c.strokeStyle=col;c.lineWidth=6*u;c.stroke()
      }
      c.translate(-side*w*.066,h*.251);c.scale(-side*u,u);c.rotate(.49)
      for(let j=0;j<4;j++){
        c.translate(35,0)
        shape(c,'M-17-19H0L19 0 0 19H-17L2 0Z',col,'white',2)
      }
      c.restore()
    }
  }
  const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
  // 카메라는 현재 구슬의 위치만 읽는다. 정지하거나 재생 속도가 달라져도 시점은 같다.
  function viewFor(sim,k,target,progress,reps,reduce=false){
    const {w,h,chute,tracks,length,timeline}=sim
    if(!sim.byId){
      sim.byId=Array(tracks.length)
      for(const v of tracks)sim.byId[v.i]=v
      sim.roster=sim.byId.slice().sort((a,b)=>a.p.look-b.p.look||a.i-b.i)
    }
    const side=w/h>=1.19
    const reveal=reps||tracks.length<2?0:smooth(progress/.063)
    const wide=tracks.length>15
    const vw=side?w-Math.min(w*.33,Math.max(w*(wide?.272:.19),wide?324:232))*reveal:w
    const vh=side?h:h-Math.min(h*.34,Math.max(210,h*.27))*reveal
    const j=Math.min(timeline.length-1,Math.floor(k))
    if(!sim.shots||sim.shots.target!==target)sim.shots={target,points:[]}
    const points=sim.shots.points
    while(points.length<=Math.min(j+1,timeline.length-1)){
      const i=points.length,f=timeline[i]
      const rank=Math.max(0,target-f.finished)
      const track=sim.byId[f.live[rank]]
      const y=track.path[i][1],head=sim.byId[f.leader].path[i][1]
      // 앞선 구슬이 튕겨도 화면 전체가 매번 따라 튀지 않도록 무리의 앞쪽에 여백을 둔다.
      const active=Math.min(head,y+h*.44)
      const prev=points.at(-1)
      const follow=prev?clamp(prev.follow*.8+active*.2,active-h*.126,active+h*.126):active
      const end=smooth((y-chute.start-.09*h)/(length-chute.start-.09*h))
      const zoom=Math.max(end,(prev?.zoom||0)-.018)
      points.push({follow,zoom,y})
    }
    const a=points[j],b=points[j+1]||a,q=k-Math.floor(k)
    const end=progress>=1
    const zoom=end?1:a.zoom+(b.zoom-a.zoom)*q
    const scale=vw/w*(1+(reduce?.24:.94)*zoom)
    const height=vh/scale
    const at=end?length:a.follow+(b.follow-a.follow)*q
    const cam=clamp(at-height*(.736-.139*zoom),0,Math.max(0,length-height*.597))
    return {cam,height,scale,vw,vh,zoom,side,reveal}
  }
  // 명단 위치는 고정하고 순위와 거리만 갱신한다. 화면 밖 구슬도 같은 위치에서 계속 찾을 수 있다.
  function standings(c,sim,frame,view,k,current,pos,t,kit){
    if(!view.reveal)return
    const {w,h,roster,length,tracks}=sim,{vw,vh,side}=view
    const {text,actor}=kit
    const width=side?w-vw:w,height=side?h:h-vh
    const count=roster.length
    const cols=side?Math.ceil(count/15):Math.min(count,Math.ceil(width/181))
    const rows=Math.ceil(count/cols),header=side?62:42
    const cw=(width-14)/cols,ch=Math.min((height-header-8)/rows,side?90:62)
    if(cw<43||ch<9)return
    c.save()
    c.translate(side?vw:0,side?0:vh)
    c.beginPath();c.rect(0,0,width,height);c.clip()
    box(c,0,0,width,height,0,'#101f46')
    box(c,0,0,side?4:width,side?height:4,0,'#80e4ff')
    c.globalAlpha=view.reveal
    text(c,'실시간 위치',width*.5,side?22:23,side?25:23,'white',null,side?width*.82:220)
    if(side)text(c,'파란 불꽃은 추격 가속!',width*.5,46,16,'#73e8ff',null,width-18)
    const rank=[]
    frame.live.forEach((id,i)=>rank[id]=frame.finished+i+1)
    const compact=ch<30||cw<101
    const small=Math.min(ch*.43,cw*.139,24)
    for(let j=0;j<count;j++){
      const v=roster[j],done=v.finish<=k,focus=v.i===current
      const x=8+Math.floor(j/rows)*cw,y=header+(j%rows)*ch
      const boost=!done&&v.path[k]?.[2]>.12,d=clamp(pos(v)[1]/length,0,1)
      const color=done?'#8affbd':focus?'#ffe25a':boost?'#6be8ff':'#abc6ff'
      const number=done?tracks.indexOf(v)+1:rank[v.i]
      const badge=compact?0:Math.min(ch*.35,cw*.109)
      const size=compact?Math.min(ch*.58,cw*.16):small
      const bg=focus?'#ffe25a':done?'#194b52':boost?'#134c77':'#223965'
      box(c,x,y,cw-4,ch-3,Math.min(ch*.24,11),bg)
      const cy=y+ch*.43
      if(badge){
        actor(c,v.p,x+badge+5,cy+2,badge,t,done?1:0,false)
        if(boost)text(c,'»',x+badge*1.85,cy+badge*.35,22,'#a2faff',ink,16,3)
      }
      const textStart=x+badge*2+(badge?9:3),rankW=Math.min(cw*.32,size*2.5)
      const nameW=x+cw-11-rankW-textStart
      text(c,v.p.name,textStart+nameW/2,cy+1,size,focus?ink:'white',null,nameW)
      text(c,number+(compact?'':'등'),x+cw-7-rankW/2,cy+1,size*.85,focus?ink:color,null,rankW)
      const bw=cw-19
      box(c,x+7,y+ch-10,bw,5,2.5,focus?'#d6972c':'#0e2348')
      box(c,x+7,y+ch-10,bw*d,5,2.5,focus?'#744022':color)
    }
    c.restore()
  }
  function finishRails(c,sim,t,reduced){
    const {w,h,u,length,chute}=sim
    const {exit,start,throat,middle}=chute
    for(const side of [-1,1]){
      c.save();c.translate(middle,0);c.scale(side,1)
      c.beginPath();c.moveTo(middle,start);c.lineTo(exit,throat)
      c.lineTo(exit,length+18*u);c.lineTo(middle,length+18*u);c.closePath()
      c.fillStyle='#101a40';c.fill()
      for(const [color,width] of [[ink,26],['#fac747',19],['#fff4a1',6]]){
        c.beginPath();c.moveTo(middle,start);c.lineTo(exit,throat);c.lineTo(exit,length+18*u)
        c.strokeStyle=color;c.lineWidth=width*u;c.stroke()
      }
      for(let j=0;j<18;j++){
        const d=(j/18+(reduced?0:t*.34))%1,y=start+(throat-start)*d
        ellipse(c,chuteWidth(chute,y),y,6*u,6*u,j%2?'white':'#ff8351')
      }
      for(let i=0;i<3;i++){
        c.save();c.translate(exit+(68+i*58)*u,length-95*u)
        c.scale(u,u)
        shape(c,'M-26 0L-1-27H20L-4 0 20 27H-1Z',i%2?'#ffc755':'#fff4ab')
        c.restore()
      }
      c.restore()
    }
    const step=2*exit/12
    for(let j=0;j<12;j++)for(let y=0;y<2;y++)
      box(c,middle-exit+j*step,length+y*step,step+.5,step+.5,0,(j+y)%2?'white':ink)
  }

  // 당첨 순위와 별개로 실제 선두를 추적한다. 첫 골인이 지나면 해당 이름을 유지한다.
  function leaderAt(sim,k){
    if(sim.tracks[0].finish<=k)return sim.tracks[0]
    const id=sim.timeline[Math.floor(k)].leader
    return sim.byId?.[id]||sim.tracks.find(v=>v.i===id)
  }
  function showLeader(sign,lead,arrived,kit){
    if(!sign)return
    const label=(arrived?'1등 골인':'현재 1등')+' '+lead.p.name
    sign.hidden=false
    if(sign.getAttribute('aria-label')===label)return
    sign.setAttribute('aria-label',label)
    const c=sign.getContext('2d')
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,480,104)
    c.lineJoin=c.lineCap='round'
    box(c,6,10,468,90,32,'#d9850b',ink,5)
    box(c,6,4,468,89,31,'#ffc42c',ink,5)
    box(c,14,12,452,72,24,'#fff3a0','#fffbd6',3)
    ellipse(c,59,49,37,37,'#ffcc38',ink,3)
    kit.actor(c,lead.p,59,52,33,0,1,false)
    box(c,99,32,110,41,20,ink)
    PartyArt.crown(c,152,22,.45,-.08)
    kit.text(c,arrived?'1등 골인':'현재 1등',154,54,24,'#fff4ad',null,96)
    kit.text(c,lead.p.name,334,51,64,ink,null,232)
  }
  function draw(c,sim,t,s,kit) {
    const {text,gradient,player,toy,caption,streaks,pop}=kit
    const {w,h,u,length,steps,tracks,pegs,winds,timeline}=sim
    const reps=s.round.reps
    const target=reps?0:s.round.place||0,count=reps?1:s.round.results.length
    const clock=raceTime(sim,t/s.duration,target,count),k=Math.floor(clock)
    const frame=timeline[Math.min(k,steps-1)],next=timeline[Math.min(k+1,steps-1)]
    const act=frame.act
    const blend=(a,b)=>a+(b-a)*(clock-k)
    const watch=Math.max(0,target-frame.finished)
    const current=t>=s.duration||!t?null:frame.live[watch]
    const pos=v=>{
      const a=v.path[k]||v.path.at(-1),b=v.path[k+1]
      return b?[blend(a[0],b[0]),blend(a[1],b[1])]:a
    }
    const highest=tracks.find(a=>a.i===current)
    const focus=!t?0:highest?pos(highest)[1]:length
    const view=viewFor(sim,clock,target,t/s.duration,reps,s.reduce)
    const {cam,height,scale,vw,vh}=view
    const lead=leaderAt(sim,k)
    if(t>0&&!s.locating){
      sim.leadName=lead.p.name
      showLeader(s.sign,lead,lead.finish<=k,kit)
    }
    c.fillStyle=gradient(c,h,'#11245c','#452481');c.fillRect(0,0,w,h)
    if(act)box(c,0,0,w,h,0,tricks[act][2]+'38')
    c.save();c.beginPath();c.rect(0,0,vw,vh);c.clip()
    c.translate(vw/2,0);c.scale(scale,scale);c.translate(-w/2,-cam)
    c.lineWidth=1.6
    for(let y=Math.floor(cam/(66*u))*66*u;y<cam+height;y+=66*u)box(c,0,y,w,2*u,1,'#adc4ff20')
    for(let j=0;j<sim.sections;j++){
      const y=(j+.98)*h
      if(y<cam-h*.6||y>cam+height+h*.6)continue
      if(j%2)box(c,0,y-h*.5,w,h,0,'#048dce2b')
      if(!reps)text(c,String(j+1).padStart(2,'0'),w/2,y,204*u,'#ffffff11',null)
      for(let n=0;n<5;n++)for(const x of [0,w-17*u])box(c,x,y+n*h*.2-h*.5,17*u,h*.115,4*u,n%2?'#fd92a8':'#60c5fe')
    }
    for(const x of [3,w-10])box(c,x,0,7,length,2,'#8ef7ff')
    if(k<40)launch(c,w,h,u,s.time,k,s.reduce)
    if(cam+height>sim.chute.start)finishRails(c,sim,t,s.reduce)
    if(cam+height>length-h*.5)fountain(c,sim,frame,t,s.reduce)
    winds.forEach((a,j)=>{
      if(a.y<cam-a.height||a.y>cam+height+a.height)return
      const flow=frame.jets[j]
      box(c,0,a.y-a.height/2,w,a.height,0,'#57ddff34')
      streaks(c,w,a.y,flow<0?-1:1,s.reduce?0:clock/65,Math.abs(flow)*.7,u)
    })
    if(act==='soda')for(let j=0;j<23;j++){
      const x=w*(j+.5)/23
      if(Math.sin(x/w*tau*2+clock/20)>.3){
        for(let m=0;m<5;m++){
          const y=cam+height*(1-((s.reduce?0:clock*.012)+j*.72+m*.2)%1)
          ellipse(c,x,y,(8+j%14)*u,(8+j%14)*u,'#7cfdff44','#8dfdff99',2*u)
        }
      }
    }
    for(const z of sim.zones){
      if(z.end<cam||z.start>cam+height)continue
      PartyCourse.paint(c,z,frame.devices[z.id],k,s.reduce,kit,sim)
    }
    if(k<sim.max){
      for(const g of frame.gates)if(g.y>cam-52*u&&g.y<cam+height+52*u)jaws(c,g,w,u,text)
      for(const p of pegs){
        if(p.y<cam-36||p.y>cam+height+36)continue
        if(act==='magnet'&&p.toy==='duck'){
          ellipse(c,p.x,p.y,103*u,103*u,'#ff9bec33','#fb8aec88',2*u)
          toy(c,p.x,p.y,p.rad,'magnet',t)
        }else if(p.toy!=='pin')toy(c,p.x,p.y,p.rad,p.toy,t)
        else{
          ellipse(c,p.x,p.y+4,p.rad+3,p.rad+3,'#377cdd',ink,3)
          ellipse(c,p.x,p.y,p.rad,p.rad,act==='pop'?'#ffd040':'#53ccfb','white',3)
          ellipse(c,p.x-4,p.y-5,p.rad*.38,p.rad*.22,'white')
        }
      }
      const tools=frame.tools.map((p,i)=>({...p,x:blend(p.x,next.tools[i].x),y:blend(p.y,next.tools[i].y)}))
      tools.forEach((p,i)=>{
        if(p.toy!=='arm')toy(c,p.x,p.y,p.rad,p.toy,t)
        else if(p.root){
          const end=tools[i+12]
          if(!s.reduce&&end.vy<-3*u){
            const old=timeline[Math.max(0,k-3)].tools[i+12]
            c.beginPath();c.moveTo(p.x,p.y);c.lineTo(old.x,old.y);c.lineTo(end.x,end.y);c.closePath()
            c.fillStyle='#ffb44954';c.fill()
          }
          c.beginPath();c.moveTo(p.x,p.y);c.lineTo(end.x,end.y)
          for(const [line,col] of [[34,ink],[27,'#ff607b'],[9,'#ffe76b']]){
            c.lineWidth=line*u;c.strokeStyle=col;c.stroke()
          }
          ellipse(c,p.x,p.y,21*u,21*u,'#e6f2ff',ink,5)
          ellipse(c,end.x,end.y,8*u,8*u,'#fffbd6')
        }
      })
    }
    const strays=[]
    // 이름표가 겹쳐도 지금 선두가 제일 위에 보인다.
    const order=Array.from(tracks.keys())
    const priority=i=>tracks[i]===lead?2:tracks[i].i===current?1:0
    order.sort((a,b)=>priority(a)-priority(b))
    for(const i of order){
      const v=tracks[i]
      const [x,y]=pos(v),done=v.finish<=k
      const prize=v.path[k]?.[3]||'',r=v.path[k]?.[4]||sim.r
      if(reps&&!done&&y<cam+r)strays.push(v)
      if(y<cam-80||y>cam+height+80||done&&(i<target||i>=target+count))continue
      const boost=v.path[k]?.[2]||0
      if(!s.locating&&boost>.12){
        c.save();c.translate(x,y)
        const fire=r*(1.35+boost*1.82)*(s.reduce?1:1+.13*Math.sin(33*t+v.i))
        c.scale(r/30,fire/88)
        shape(c,'M-23-12Q-25-48 0-88Q23-46 23-12Z','#139fff','#54eeff',3)
        shape(c,'M-14-11L0-63 14-11Z','#e0ffff')
        c.restore()
      }
      if(!s.reduce)for(let j=1;j<=7;j++){
        const p=v.path[k-j]
        const trail=prize==='rocket'?'#d5ff5a90':v.i===current?'#ffbf495e':'#adffff25'
        if(p)ellipse(c,p[0],p[1],r*(1-j*.12),r*(1-j*.12),trail)
      }
      const first=t>0&&v===lead,here=first||done||v.i===current
      if(prize)PartyCourse.aura(c,x,y,r,prize,t,s.reduce)
      ellipse(c,x,y,r+2,r+2,'#def9ff69',first?'#ffe44a':here?'#60ffed':'white',here?5:2)
      player(v.p,x,y,r*.96,t,done?1:0,here,0,!s.locating)
      if(first)PartyArt.crown(c,x,y-1.05*r,r/54,-.17)
      if(s.locating){
        const fs=Math.min(33*u,v.labelHeight,v.labelWidth*.31)
        const bw=Math.min(v.labelWidth,(v.p.name.length+.72)*fs)
        const tx=clamp(x,bw/2+4,w-bw/2-4)
        box(c,tx-bw/2,y+r*.61,bw,fs*1.28,fs*.39,'#fff4ad',ink,3*u)
        text(c,v.p.name,tx,y+r*.61+fs*.68,fs,ink,null,bw-6*u)
      }
    }
    const last=sim.hits.findLast(a=>a.k<=k&&k-a.k<24&&a.y>cam&&a.y<cam+height)
    if(last&&!s.reduce){
      let x=last.x
      if(highest&&Math.abs(pos(highest)[0]-x)<98*u)x+=x<w*.5?120*u:-120*u
      pop(c,clamp(x,74*u,w-74*u),last.y,last.toy,(clock-last.k)/24,u*.86)
    }
    if(last&&!reps&&sim.cue!==last&&t-(sim.soundTime??-1)>.27){
      sim.cue=last;sim.soundTime=t
      if(last.item){kit.beep(610,.13,'triangle',.1,0,930);kit.beep(900,.16,'triangle',.08,.09,1420)}
      else if(last.toy==='boxing')kit.beep(205,.21,'triangle',.15,0,61)
      else if(last.toy==='whale'){kit.beep(240,.17,'sine',.15,0,780);kit.beep(620,.18,'sine',.14,.14,160)}
      else if(last.toy==='arm'||last.toy==='spring')kit.beep(210,.21,'sine',.1,0,940)
      else kit.beep(560,.12,'triangle',.09,0,145)
    }
    c.restore()
    if(s.locating){
      if(!reps){
        text(c,'내 구슬을 찾아보세요!',w/2,h*.726,45*u,'#fff9b1',ink,w*.84,8*u)
        caption('조금 더 볼 땐 스페이스바로 일시정지')
      }
      return
    }
    if(reps){
      if(strays.length){
        const cols=Math.min(7,strays.length)
        strays.sort((a,b)=>a.i-b.i).forEach((v,i)=>{
          const x=(i%cols+.5)*w/cols
          const y=56*sim.scale+Math.floor(i/cols)*86*u
          box(c,x-w/cols*.46,y-23*u,w/cols*.92,46*u,16*u,'#15447e')
          text(c,'▲ '+v.p.name,x,y,29*u,'#98faff',null,w/cols*.84)
        })
      }
    }else{
      standings(c,sim,frame,view,k,lead.i,pos,t,kit)
      const progress=clamp(focus/length,0,1)
      box(c,0,0,vw,8*u,0,'#101441')
      box(c,0,0,vw*progress,8*u,0,'#ffda33')
      const zone=sim.zones.find(z=>focus>=z.start-.12*h&&focus<=z.end)
      if(zone&&t>0){
        PartyCourse.banner(c,zone,vw,focus,k,u,text)
      }else if(view.zoom>.27&&t<s.duration){
        text(c,'결승 직선 코스!',vw*.5,41*u,32*u,'#ffe76c',ink,vw*.68,7*u)
      }else if(frame.event&&t>0&&t<s.duration){
        const [alert,msg,color]=tricks[frame.event.kind],str=act?msg:alert
        const width=Math.min(vw*.86,(str.length*28+65)*u)
        box(c,(vw-width)/2,16*u,width,46*u,24*u,color,'white',2*u)
        text(c,str,vw/2,40*u,26*u,'white',null,width-28*u)
      }
    }
    const rank=Math.max(target,frame.finished)+1
    const note=!t?'양쪽에서 발사 준비!':highest?`현재 ${rank}등   ${highest.p.name}`:'골인!'
    if(!reps&&t<s.duration&&view.zoom<.25){
      const since=raceTime(sim,Math.max(0,t-1.25)/s.duration,target,count)
      const recent=sim.pickups.filter(a=>a.k<=k&&a.k>=since).slice(-2)
      const names={rocket:'로켓 발사!',mini:'콩알로 변신!',giant:'왕구슬로 변신!',gum:'풍선껌에 붙었다!'}
      const y=vh-(target>0||count>1?111:55)*u
      recent.forEach((item,j)=>{
        const msg=sim.list[item.i].name+'  ·  '+names[item.toy]
        const x=recent.length===1?vw/2:vw*(.27+.46*j)
        const width=Math.min(vw*.88/recent.length,(msg.length*26+60)*u)
        box(c,x-width/2,y,width,44*u,22*u,'#ffdc59',ink,3*u)
        text(c,msg,x,y+23*u,26*u,ink,null,width-22*u)
      })
    }
    if(!reps&&(target>0||count>1)){
      const str=`${target+1}등${count>1?'부터 '+count+'자리':''} 당첨   ·   ${note}`
      const width=Math.min(vw*.92,(str.length*26+45)*u)
      box(c,(vw-width)/2,vh-60*u,width,51*u,23*u,ink,'#fff',2*u)
      text(c,str,vw/2,vh-32*u,29*u,'white',null,width-20*u)
    }
  }
  window.PartyEvents={race,draw,raceTime,viewFor,chuteWidth,leaderAt}
})()
