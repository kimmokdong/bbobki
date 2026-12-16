/* 입력 명단은 이미 섞여 있다. 이름이나 이전 결과를 참조하지 않고 실제 움직임으로 순위를 계산한다. */
(() => {
  const fps=30, tau=Math.PI*2
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
  const random=(a,b)=>a+(b-a)*Math.random()
  // 예고 후 실제로 가로질러 가는 물체. 매번 다른 높이와 방향에서 등장한다.
  function parade(kind,w,y,u,d,progress){
    const r=kind==='rice'?69*u:56*u
    return {toy:kind,x:d>0?w*progress:w*(1-progress),y:y+Math.sin(progress*tau)*31*u,
      dir:d,rad:r,hw:0,hh:0,progress}
  }
  function pack(list,w,h,r,top,bottom){
    const cols=Math.min(list.length,Math.ceil(Math.sqrt(list.length*w/(bottom-top))))
    const rows=Math.ceil(list.length/cols)
    return list.map((_,i)=>{
      const a=random(0,tau),last=Math.min(cols,list.length-Math.floor(i/cols)*cols)
      return {x:(i%cols+.5)*w/last,y:top+(Math.floor(i/cols)+.5)*(bottom-top)/rows,
        vx:Math.cos(a),vy:Math.sin(a),r}
    })
  }

  function collide(a,b,elasticity){
    const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy,limit=a.r+b.r
    if(d2>=limit*limit)return 0
    const d=Math.sqrt(d2),nx=d?dx/d:1,ny=d?dy/d:0,push=(limit-d)/2
    a.x-=push*nx;a.y-=push*ny;b.x+=push*nx;b.y+=push*ny
    const speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny
    if(speed<=0)return 0
    const impulse=speed*(1+elasticity)*.5
    a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse
    return speed
  }

  // 전광판의 면, 모서리와 양쪽 원형 스프링이 같은 반사 계산을 사용한다.
  function reflect(body,x,y,nx,ny,push){
    const dot=body.vx*nx+body.vy*ny
    body.x=x+nx*push;body.y=y+ny*push
    if(dot<0){body.vx-=2*dot*nx;body.vy-=2*dot*ny}
    return dot<0
  }
  function bounce(body,b){
    const dx=body.x-b.x,dy=body.y-b.y
    const x=clamp(dx,-b.hw,b.hw),y=clamp(dy,-b.hh,b.hh)
    const d=Math.hypot(dx-x,dy-y),limit=body.r+b.rad
    if(d>=limit)return false
    if(d)return reflect(body,b.x+x,b.y+y,(dx-x)/d,(dy-y)/d,limit)
    if(b.hw-Math.abs(dx)<b.hh-Math.abs(dy)){
      const side=Math.sign(dx)||1
      return reflect(body,b.x+side*b.hw,body.y,side,0,limit)
    }
    const side=Math.sign(dy)||1
    return reflect(body,body.x,b.y+side*b.hh,0,side,limit)
  }

  // 같은 종목을 이어 할 때 첫 사건이 연달아 겹치지 않도록 한다. 명단과 당첨 기록은 쓰지 않는다.
  const previous=new Map()
  function drawKinds(key,pool,count){
    const picks=[]
    while(picks.length<count){
      const bag=PartyData.shuffle(pool)
      if(bag[0]===(picks.at(-1)||previous.get(key))&&bag.length>1)bag.push(bag.shift())
      picks.push(...bag.slice(0,count-picks.length))
    }
    previous.set(key,picks[0])
    return picks
  }
  // 진행 중인 사건과 다음 예고가 겹치지 않도록 남은 시간을 무작위로 나눈다.
  function timeline(kinds,total,lead){
    const weights=kinds.map(()=>random(.73,1.24))
    const sum=weights.reduce((a,b)=>a+b,0)
    let clock=0
    return kinds.map((kind,i)=>{
      const span=total*weights[i]/sum
      const cue=clock+span*random(.04,i?.26:.34)
      const start=cue+Math.min(lead,span*.23)
      const duration=clock+span*random(.83,.99)-start
      clock+=span
      return {kind,cue,start,duration,dir:PartyData.random(2)?1:-1}
    })
  }
  function chasePlan(seconds,canLink){
    const size=seconds<7?0:seconds<30?1:2
    const tricks=drawKinds('crown',['rice','goose','fan','puff','whirl','bell','skate'],[1,2,4][size]+(size?PartyData.random(3):0))
    const windCount=size?size+PartyData.random(2):PartyData.random(2)
    if(!size&&windCount)tricks.pop()
    const links=canLink?drawKinds('warp',['portal','express'],[1,2,3][size]+(size?PartyData.random(2):0)):[]
    const kinds=tricks.slice()
    for(let j=0;j<windCount;j++)kinds.splice(PartyData.random(kinds.length+1),0,'wind')
    if(links.length){
      kinds.splice(PartyData.random(3)===0?1:0,0,links[0])
      for(let j=1;j<links.length;j++){
        const at=Math.round(j*kinds.length/links.length)+PartyData.random(2)
        kinds.splice(Math.max(2,at),0,links[j])
      }
    }
    if(kinds.length>3&&kinds[1]==='wind'&&kinds[2]==='wind'){
      const j=kinds.findLastIndex(k=>k!=='wind')
      ;[kinds[j],kinds[2]]=[kinds[2],kinds[j]]
    }
    return timeline(kinds,seconds,.78)
  }

  // 1회 이동으로 왕관을 넘겨주지 않는다. 장애물과 벽을 피한 출구에서 상대 쪽으로 튀어나온다.
  function jumpAcross(players,mover,other,board,w,h,u,pads){
    const p=players[mover],b=players[other],r=p.r
    const angle=Math.atan2(b.vy,b.vx)+random(-.35,.35)
    let exit,score=-Infinity
    for(let j=0;j<20;j++){
      const a=angle+tau*j/20
      const x=b.x+Math.cos(a)*r*3.35,y=b.y+Math.sin(a)*r*3.35
      if(x<r+24*u||x>w-r-24*u||y<r+54*u||y>h-r-55*u)continue
      if(Math.hypot(Math.max(0,Math.abs(x-board.x)-board.hw),Math.max(0,Math.abs(y-board.y)-board.hh))<board.rad+r)continue
      let value=Math.cos(a-angle)+.4
      for(const v of players)if(v!==p&&v!==b)value-=Math.max(0,2.15-Math.hypot(x-v.x,y-v.y)/r)*3
      for(const v of pads)if(Math.hypot(x-v.x,y-v.y)<r+v.rad)value-=4
      if(value>score){score=value;exit={x,y}}
    }
    if(!exit)return null
    const from={x:p.x,y:p.y}
    const distance=Math.hypot(b.x-p.x,b.y-p.y)
    p.x=exit.x;p.y=exit.y
    p.vx=(b.x-p.x)/(r*3.35);p.vy=(b.y-p.y)/(r*3.35)
    return {from,exit,distance,mover,other}
  }

  function chase(list,w,h,seconds){
    const n=list.length,u=Math.min(w/1040,h/640)
    const board={x:w*.5,y:h*.5,hw:138*u,hh:43*u,rad:26*u}
    const r=Math.min(54*u,Math.sqrt(w*h/(n*33)),h*.067,w*.067)
    const players=pack(list,w,h,r,h*.08,h*.92)
    const frames=[],changes=[],gusts=[],hits=[]
    let king=PartyData.random(n),guard=0,hit=-10
    const plan=chasePlan(seconds,n>1),links=[]
    const events=plan.filter(e=>e.kind!=='wind')
    gusts.push(...plan.filter(e=>e.kind==='wind'))
    const phase=random(0,tau), toys=PartyData.shuffle(['banana','duck','magnet','spring'])
    const guests=['rice','goose']
    const speed=Math.min(420*u,Math.max(210*u,r*6.7))*(seconds<7?1.3:1)
    for(let k=0;k<=fps*seconds;k++){
      const t=k/fps
      const gust=gusts.find(g=>t>=g.cue&&t<g.start+g.duration)
      const wind=gust&&t>=gust.start?gust.dir:0
      const pads=[-1,1].map((a,j)=>({
        x:w*(.5+a*(.289+.035*Math.cos(phase+t*2.6))),y:h*(.5+a*.24*Math.sin(phase+t*1.82)),
        rad:32*u,hw:0,hh:0,toy:toys[(Math.floor(t/4)+j)%toys.length]
      }))
      const event=events.find(e=>t>=e.cue&&t<e.start+e.duration)
      const q=event?(t-event.start)/event.duration:-1
      const power=clamp(Math.min(q,1-q)*7,0,1)
      const puff=event?.kind==='puff'?power:0,fan=event?.kind==='fan'?power:0
      if(event&&guests.includes(event.kind))
        pads.push(parade(event.kind,w,h*(.5+.3*event.dir),u,event.dir,q))
      const warp=event?.kind==='portal'||event?.kind==='express'
      if(warp&&!event.jump){
        const a=players[king]
        if(event.remote==null||event.remote===king||Math.hypot(players[event.remote].x-a.x,players[event.remote].y-a.y)<.29*Math.max(w,h)){
          const far=players.map((v,i)=>({i,d:Math.hypot(v.x-a.x,v.y-a.y)})).filter(v=>v.i!==king).sort((v,b)=>b.d-v.d)
          event.remote=far[PartyData.random(Math.ceil(far.length*.18))].i
        }
        if(q>=0){
          const remote=event.remote
          const give=event.kind==='express'
          const jump=jumpAcross(players,give?king:remote,give?remote:king,board,w,h,u,pads)
          if(jump){
            players[jump.mover].until=t+.44
            event.jump={...jump,t,king,remote}
            links.push(event.jump)
          }
        }
      }
      let link=null
      if(warp){
        const a=players[king],b=players[event.remote],give=event.kind==='express'
        const from=give?a:b,exit=give?b:a
        link=event.jump||{from:{x:from.x,y:from.y},exit:{x:exit.x,y:exit.y},remote:event.remote}
      }
      const target=players[king]
      for(const p of players){
        const a=(.53+5.8*fan)/(fps*(Math.hypot(target.x-p.x,target.y-p.y)||1))
        p.vx+=(target.x-p.x)*a;p.vy+=(target.y-p.y)*a
        for(const pad of pads)if(pad.toy==='magnet'){
          const dx=pad.x-p.x,dy=pad.y-p.y,d=Math.hypot(dx,dy)||1
          if(d<195*u){p.vx+=.088*dx/d;p.vy+=.088*dy/d}
        }
        if(power&&event.kind==='whirl'){
          const a=event.dir*power*.17
          const {vx,vy}=p
          p.vx=vx*Math.cos(a)-vy*Math.sin(a);p.vy=vx*Math.sin(a)+vy*Math.cos(a)
        }
        if(event?.kind==='bell'&&q>=0&&p.bell!==event){
          const dx=p.x-board.x,dy=p.y-board.y,d=Math.hypot(dx,dy)
          if(d<q*Math.hypot(w,h)*.8+r){
            p.bell=event;p.vx=dx/d;p.vy=dy/d;p.until=t+.52
          }
        }
        if(event?.kind==='skate'&&q>=0&&p.skate!==event){
          p.skate=event;p.vx*=-1;p.vy*=-1;p.until=t+.59
        }
        const v=Math.hypot(p.vx,p.vy)||1
        p.vx/=v;p.vy/=v
        const boost=(p.until>t?1+1.4*(p.until-t)/.56:1)*(p===target?1-.35*puff:1+.42*fan)
        p.x+=speed/fps*(p.vx*boost+wind*.94);p.y+=speed/fps*p.vy*boost
        for(const pad of pads)if(!(pad.progress<0)&&bounce(p,pad)&&!(p.until>t)){
          const a=Math.atan2(p.y-pad.y,p.x-pad.x)+(pad.toy==='banana'?random(-1.23,1.23):0)
          p.vx=Math.cos(a);p.vy=Math.sin(a);p.until=t+.56
          if(pad.dir){p.vx=.88*pad.dir;p.vy=-.78*pad.dir;p.until=t+.76}
          hits.push({t,x:pad.x,y:pad.y,i:players.indexOf(p),toy:pad.toy})
        }
        if(bounce(p,board)){hit=t;p.until=t+.29}
      }
      // 부푼 왕관의 금색 테두리까지가 유효 범위다. 여러 명이 닿으면 더 깊이 들어온 쪽이 가져간다.
      let take=-1,hardest=0
      if(puff&&t>=guard)players.forEach((p,i)=>{
        if(i===king)return
        const overlap=2+1.24*puff-Math.hypot(p.x-target.x,p.y-target.y)/r
        if(overlap>hardest){take=i;hardest=overlap}
      })
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
        const impulse=collide(players[i],players[j],1)
        if(t>=guard&&impulse>hardest&&(i===king||j===king)){
          hardest=impulse;take=king===i?j:i
        }
      }
      for(const p of players){
        const x=clamp(p.x,24*u+r,w-24*u-r),y=clamp(p.y,54*u+r,h-55*u-r)
        if(p.x!==x)p.vx=p.x<x?Math.abs(p.vx):-Math.abs(p.vx)
        if(p.y!==y)p.vy=p.y<y?Math.abs(p.vy):-Math.abs(p.vy)
        p.x=x;p.y=y
        if(bounce(p,board))hit=t
      }
      if(take!==-1){
        if(link?.t!=null&&t-link.t<.65&&link.king===king&&take===link.remote)event.jump.captured=true
        king=take;guard=t+1.2;changes.push({t,king})
      }
      frames.push({king,guard,wind,gust,event,link,q,puff,fan,pads,hit,pos:players.map(p=>[p.x,p.y])})
    }
    const center=players[king]
    const ranked=players.map((p,i)=>({i,d:i===king?-1:Math.hypot(p.x-center.x,p.y-center.y)}))
      .sort((a,b)=>a.d-b.d).map(item=>list[item.i])
    return {game:'crown',w,h,u,r,list,board,frames,changes,gusts,events,links,hits,ranked}
  }

  // 출입문은 정차와 이동을 반복한다. 문이 닫히면 밀려나고 다시 줄을 잡는다.
  function railway(list,w,h,seconds){
    const n=list.length,field=w*(w/h>1.27?.74:.69),line=h*.32
    const u=Math.min(field/940,h/710)
    const r=Math.min(42*u,Math.sqrt(field*h*.52/(n*18)))
    const runners=pack(list,field,h,r,line+2*r,h-70*u)
    const active=new Set(runners.map((_,i)=>i)),rides=[],frames=[],hits=[]
    const stride=h*.53,interval=clamp(17/n,.24,1.24)
    let door=field*.5,phase=random(0,tau),delay=random(.84,1.24),prev=door
    const offset=random(0,tau),first=PartyData.random(2)
    const length=Math.max(2.3,1+(n-1)*(interval+.17))
    const count=Math.max(1,Math.round(length/random(2.7,4.2)))
    const events=timeline(drawKinds('train',['reverse','rice','goose','belt','sneeze','snack','rabbit','freeze'],count),length,.62)
    for(const a of runners){
      a.vx*=stride*.32;a.vy*=stride*.24
      a.dash=random(.24,1.85);a.stop=0;a.prefersPort=Math.random()<.24
    }
    let time=0,side=1+first,epoch=0
    while(active.size){
      time+=1/fps
      const stall=Math.max(0,time-delay)
      const rush=stall>1.2
      const event=events.find(e=>time>=e.cue&&time<e.start+e.duration)
      const prank=event?(time-event.start)/event.duration:-1
      const act=event?.kind,live=prank>=0&&!rush
      const reverse=live&&act==='reverse'
      if(!rush&&!(live&&act==='freeze'))phase+=(reverse?-2.42:1.13+.58*Math.cos(time*1.4))/fps
      prev=door;door=field*(.5+.306*Math.sin(phase))
      const open=time>=delay
      const candidates=[],gate=54*u+Math.min(60*u,stall*42*u)
      // 0번은 움직이는 차문, 1·2번은 왼쪽과 오른쪽 승강장 끝의 직행 발사대다.
      const snack=live&&act==='snack'
      const ports=[{x:door,y:line+r,on:!snack,id:0,rad:gate}]
      for(const id of [1,2]){
        const x=field*((id===1?.225:.775)+.068*Math.cos(time*1.38+offset+id))
        ports.push({id,x,y:line+(h-line)*(.661+.048*Math.sin(time*1.59+id+offset)),
          rad:36*u+Math.min(18*u,stall*17*u),on:snack||side===id})
      }
      const pads=[-1,1].map((d,j)=>({
        x:field*(.5+d*.224+.122*Math.sin(time*2.4+offset+j)),
        y:line+h*(.205+d*.092*Math.cos(time*2+offset)),
        hw:0,hh:0,rad:31*u,toy:(j+Math.floor(time/3.8)+first)%2?'banana':'spring'
      }))
      if(act==='rice'||act==='goose')pads.push(parade(act,field,line+h*(event.dir>0?.195:.346),u,event.dir,prank))
      for(const i of active){
        const a=runners[i]
        if(time>a.dash+.31)a.dash=time+random(.32,1.65)
        a.fast=time>=a.dash&&time<a.dash+.31
        // 같은 문 앞에 뭉치지 않도록 거리와 각자 선호하는 경로를 함께 고려한다.
        if(a.epoch!==epoch||!ports[a.route]?.on||a.snack!==snack||rush){
          let best=Infinity
          for(const p of ports)if(p.on){
            const distance=Math.hypot(p.x-a.x,p.y-a.y)
            const d=rush?distance:distance+random(0,field*.41)+(p.id?(a.prefersPort?-.36*field:u*62):0)
            if(d<best){a.route=p.id;best=d}
          }
          a.epoch=epoch;a.snack=snack
        }
        const target=ports[a.route]
        const tx=target.x+(a.route?0:clamp((door-prev)*9,-field*.07,field*.07))
        const dx=tx-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy)||1
        const drive=stride*(a.fast?1.68:1)*(rush?1.6:1)
        const steer=time<a.stop?.04:rush?.4:.145
        a.vx+=(dx/d*drive-a.vx)*steer
        a.vy+=(dy/d*drive-a.vy)*steer
        if(live&&act==='belt'&&Math.abs(a.y-h*.583)<h*.09)a.vx+=event.dir*stride*.24
        if(live&&act==='sneeze'&&a.sneeze!==event&&a.y<line+prank*h*.96){
          a.sneeze=event;a.vy=stride*1.86;a.vx*=.6;a.stop=time+.28
        }
        a.hop=live&&act==='rabbit'?Math.abs(Math.sin(prank*3*Math.PI)):0
        a.x+=a.vx/fps*(1+a.hop);a.y+=a.vy/fps*(1+a.hop)
        if(stall<.75&&a.stop<time&&a.hop<.48)for(const pad of pads){
          if(pad.progress<0||Math.hypot(a.x-pad.x,a.y-pad.y)>a.r+pad.rad)continue
          const slip=pad.toy==='banana'
          a.vx=slip?Math.sign(a.x-pad.x||1)*stride*1.7:dx/d*stride*2
          a.vy=slip?stride*.94:dy/d*stride*2
          a.stop=time+(slip?.48:.29)
          if(pad.dir){a.vx=pad.dir*stride*1.62;a.vy=stride*1.32;a.stop=time+.44}
          hits.push({time,x:pad.x,y:pad.y,i,toy:pad.toy})
          break
        }
      }
      const ids=[...active]
      if(stall<2)for(let j=0;j<ids.length;j++)for(let k=j+1;k<ids.length;k++)collide(runners[ids[j]],runners[ids[k]],.67)
      for(const i of active){
        const a=runners[i]
        if(a.y<line+r){
          a.y=line+r
          a.vy=Math.abs(a.vy)*.62
          if(!open&&Math.abs(a.x-door)<gate)a.vy=stride*.67
        }
        a.x=clamp(a.x,r+4,field-r-4)
        if(a.y>h-72*u-r){a.y=h-72*u-r;a.vy=-Math.abs(a.vy)*.72}
        if(stall>2){
          const p=ports[a.route]
          a.x+=(p.x-a.x)*.3;a.y+=(p.y-a.y)*.3
        }
        if(open)for(const station of ports){
          if(!station.on)continue
          const dx=Math.abs(a.x-station.x),dy=a.y-station.y
          const dist=Math.hypot(dx,dy)
          const inside=station.id?dist<=station.rad:dx<gate&&dy<=.32*r
          if(inside)candidates.push({i,station,dist:dist/station.rad})
        }
      }
      if(candidates.length){
        const {i,station}=candidates.sort((a,b)=>a.dist-b.dist)[0],p=runners[i]
        active.delete(i)
        rides.push({i,time,x:p.x,y:p.y,door,gate,station:station.id})
        delay=time+interval*random(.85,1.15)
        if(station.id||Math.random()<.58)side=3-side
        epoch++
        for(const j of active){
          const a=runners[j]
          if(Math.hypot(a.x-station.x,a.y-station.y)>3*r+71*u)continue
          a.vx=Math.sign(a.x-station.x||1)*stride*random(.6,1.16)
          a.vy=(station.id?-1:1)*stride*random(.92,1.72);a.stop=time+random(.19,.43)
        }
      }
      frames.push({door,delay,gate,time,pads,ports,event,prank,reverse,act,live,num:rides.length,pos:[...active].map(i=>{
        const p=runners[i]
        return {i,x:p.x,y:p.y,route:p.route,hop:p.hop,dash:p.fast,stumble:p.stop>time}
      })})
    }
    const travel=clamp(time*.72/n,.19,.51)
    return {game:'train',w,h,field,line,u,r,frames,list,rides,hits,events,seconds,travel,ranked:rides.map(a=>list[a.i])}
  }

  // 한 칸에 한 명. 발판별 경고를 먼저 정한 뒤, 실제 이동 시간과 도착 순으로 착지자를 정한다.
  function stepping(list,w,h,seconds,count){
    const n=list.length,goal=clamp(count,1,n),u=Math.min(w/1040,h/640)
    const area=h-138*u
    const cols=Math.max(3,Math.ceil(Math.sqrt(Math.max(10,n*1.35)*w/area*.78)))
    const rows=Math.max(3,Math.ceil(Math.max(10,n*1.35)/cols))
    const dw=(w-26*u)/cols,dh=area/rows
    const size=cols*rows,r=Math.min(dw*.285,dh*.35,58*u)
    const tiles=Array.from({length:size},(_,id)=>({
      id,x:13*u+dw*(id%cols+.5),y:72*u+dh*(Math.floor(id/cols)+.5)
    }))
    const distance=(a,b)=>Math.hypot((tiles[a].x-tiles[b].x)/dw,(tiles[a].y-tiles[b].y)/dh)
    const spots=PartyData.shuffle(tiles.map(p=>p.id))
    let live=Array.from({length:n},(_,i)=>({i,id:spots[i]}))
    const fallen=[],waves=[],laps=seconds<6?3:seconds<24?7+PartyData.random(3):14+PartyData.random(4)
    const slots=PartyData.shuffle(Array.from({length:laps-1},(_,i)=>i)).slice(0,Math.ceil((laps-1)*random(.46,.75))).sort((a,b)=>a-b)
    const twists=drawKinds('lava',['banana','spring','ice','gum','frog','rocket','sushi','magnet'],slots.length)
    const spans=Array.from({length:laps},()=>random(.83,1.19))
    const total=spans.reduce((a,b)=>a+b,0)
    let clock=0
    for(let lap=0;lap<laps;lap++){
      const final=lap===laps-1
      const twist=twists[slots.indexOf(lap)]||''
      const start=clock,duration=spans[lap]/total*seconds
      clock+=duration
      // 경고가 나타나기 전에 다음 발판을 향해 도약한다.
      const free=new Set(tiles.map(p=>p.id))
      const steps=PartyData.shuffle(live).map(p=>{
        const options=[...free].filter(id=>distance(p.id,id)<=1.45&&p.id!==id)
        const mid=options.length?options[PartyData.random(options.length)]:
          [...free].sort((a,b)=>distance(p.id,a)-distance(p.id,b))[0]
        free.delete(mid)
        return {i:p.i,from:p.id,mid}
      })
      const reserve=goal+Math.ceil((n-goal)*.65*(1-(lap+1)/laps)**1.6)
      const practice=!final&&live.length<=reserve
      const threat=practice?1:Math.min(live.length-reserve,Math.ceil(live.length*(.34+lap/laps*.22)))
      const danger=new Set(PartyData.shuffle(steps).slice(0,threat).map(p=>p.mid))
      const empty=PartyData.shuffle([...free])
      const green=steps.filter(p=>!danger.has(p.mid)).map(p=>p.mid)
      const vacancies=Math.max(0,Math.ceil((threat+1)*(.86-.84*lap/(laps-1)))-1)
      // 1칸이라도 비워 둬서 위험한 칸에 선 참가자가 끝까지 뛰어 볼 수 있게 한다.
      const safe=final?empty.concat(PartyData.shuffle(steps.map(p=>p.mid))).slice(0,goal):
        green.concat(empty.slice(0,practice?empty.length:Math.max(1,vacancies)))
      const safeSet=new Set(safe)
      const taken=new Set(steps.filter(p=>safeSet.has(p.mid)).map(p=>p.mid))
      const reaction=final?.23:.26
      for(const p of steps){
        if(safeSet.has(p.mid)){
          Object.assign(p,{target:p.mid,depart:.36,land:.36,secured:true})
          continue
        }
        const options=safe.filter(id=>!taken.has(id)).map(id=>({id,d:distance(p.mid,id)+Math.random()*.35}))
        options.sort((a,b)=>a.d-b.d)
        const target=twist==='magnet'?safe.find(id=>!taken.has(id)):options[0].id
        const toy=PartyData.random(5)
        p.toy=twist?(twist==='banana'||twist==='spring'?twist:null):toy===0?'banana':toy===1?'spring':null
        const depart=.31+Math.random()*reaction+(p.toy==='banana'?(final?.05:.10):twist==='rocket'?.105:0)
        const ride={spring:.11,ice:.21,rocket:.074,frog:.246,gum:.286,magnet:.16,sushi:.224}
        const flight=ride[p.toy||twist]??(final?.12+distance(p.mid,target)/Math.hypot(cols,rows)*.1:
          .125+distance(p.mid,target)*random(.068,.127))
        const land=practice?Math.min(.78,depart+flight):depart+flight
        Object.assign(p,{target,depart,land,secured:false})
      }
      // 같은 칸을 노려도 실제로 먼저 발을 디딘 한 명만 살아남는다.
      for(const p of steps.slice().sort((a,b)=>a.land-b.land)){
        if(p.secured)continue
        if(!taken.has(p.target)&&p.land<.81){
          p.secured=true;taken.add(p.target)
        }else p.reason=p.land>=.81?'시간 초과':'자리 경쟁'
      }
      if(final && taken.size<goal){
        // 마지막 안전지대가 여럿이면 경합에서 밀린 친구가 남은 칸으로 한 번 더 점프한다.
        const spare=safe.filter(id=>!taken.has(id))
        for(const p of steps.filter(p=>!p.secured).sort((a,b)=>a.land-b.land)){
          if(!spare.length)break
          p.target=spare.shift();p.land=.79;p.secured=true;delete p.reason
        }
      }
      const survived=steps.filter(p=>p.secured)
      const losses=steps.filter(p=>!p.secured).sort((a,b)=>b.land-a.land)
      fallen.push(...losses.map(p=>p.i))
      waves.push({steps,safe:safeSet,losses,final,lap,twist,start,duration,before:steps.length,after:survived.length})
      live=survived.map(p=>({i:p.i,id:p.target}))
    }
    const ranked=[...live.map(p=>p.i),...fallen.reverse()].map(i=>list[i])
    return {game:'lava',list,w,h,u,ranked,tiles,waves,r,dw,dh,seconds,goal}
  }

  window.PartyMotion={chase,railway,stepping,fps,collide,timeline,drawKinds}
})()
