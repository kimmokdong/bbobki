/* 구슬 대탈출 중간 코스. 충돌면과 그림이 같은 시점의 좌표를 사용한다. */
(() => {
  const {ellipse,box,shape}=PartyArt
  const tau=2*Math.PI,ink='#132454'
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
  const items={
    rocket:['로켓','#f75251'],mini:['콩알','#23cbaf'],gum:['풍선껌','#ef68ba'],giant:['왕구슬','#9e69ff']
  }
  const names={
    washer:['빙글빙글 빨래방','날개에 맞으면 반대편으로!','#34d8ff'],
    boxing:['불쑥 권투장','불이 켜진 쪽에서 주먹이 나와요!','#ff626e'],
    sneeze:['코찔찔 돼지','초록은 급가속! 빨강은 에취!','#ffc24c']
  }
  function course(sections,trap,w,h,r,u){
    const slots=[]
    for(let j=1;j+1<sections;j+=3){
      const free=[j,j+1].filter(v=>v!==trap)
      slots.push(free[PartyData.random(free.length)])
    }
    const kinds=PartyMotion.drawKinds('courses',Object.keys(names),slots.length)
    const layouts=PartyMotion.drawKinds('layouts',['funnel','fork','slalom'],slots.length)
    const prizes=PartyMotion.drawKinds('loot',Object.keys(items),slots.length*2)
    return slots.map((slot,id)=>{
      const y=(slot+.98)*h,kind=kinds[id]
      const dir=PartyData.random(2)?1:-1
      const layout=layouts[id]
      const center=w*(.5+dir*(layout==='fork'?.034*Math.random():.04+Math.random()*.073))
      const waist=Math.max(r*(kind==='boxing'?2.91:2.18),w*(.048+Math.random()*.014))
      const z={id,kind,layout,slot,y,w,h,u,dir,center,waist,seed:Math.random()*tau,
        start:y-h*.66,throat:y+h*.16,lip:y+h*.29,end:y+h*.68}
      terrain(z)
      z.prizes=[-1,1].map((side,j)=>({
        side,kind:prizes[id*2+j],y:y+h*((z.island?.235:.485)+Math.random()*.063),rad:31*u
      }))
      return z
    })
  }
  // 각 단면은 [높이, 왼쪽 끝, 오른쪽 끝]이다. 그림과 반사가 같은 꼭짓점을 쓴다.
  function terrain(z){
    const {w,h,y,start,end,center,waist,dir}=z
    const row=(dy,l,r)=>[y+h*dy,l*w,r*w]
    if(z.layout==='fork'){
      const mid=center/w
      z.lip=y+h*.15
      z.firstOut={}
      z.pivot={tilt:0,history:[],seen:new Set()}
      z.walls=[[start,0,w],row(-.18,.092,.908),row(.31,.13,.87),[end,0,w]]
      z.island=[row(-.48,mid,mid),row(-.11,mid-.163,mid+.163),
        row(.31,mid-.163,mid+.163),row(.57,mid,mid)]
    }else if(z.layout==='slalom'){
      // 위아래 뱅크를 반대로 꺾고 판마다 코스 전체를 좌우 반전한다.
      const turn=(dy,l,r)=>dir>0?row(dy,l,r):row(dy,1-r,1-l)
      z.walls=[[start,0,w],turn(-.31,.49,.98),turn(-.08,.285,.89),
        turn(.245,.025,.505),turn(.34,.025,.55),[end,0,w]]
    }else{
      z.walls=[[start,0,w],[z.throat,center-waist,center+waist],
        [z.lip,center-waist,center+waist],[end,0,w]]
      z.stopper={y:y+h*.249,delay:32+PartyData.random(25),first:null,open:null,visitors:new Set()}
    }
  }
  // 갈림길의 뾰족한 입구만 시계추처럼 흔들린다. 양쪽 출구는 항상 열어 둔다.
  function tipX(z,k){
    return z.pivot.history[k]??z.center+z.w*.11*Math.sin(z.seed+k*.071)
  }
  // 먼저 들어온 구슬의 무게로 갈림판이 기울면서 반대편 길이 넓어진다.
  // 프레임마다 입구 위치를 기록해 재생할 때도 같은 지점에서 갈라진다.
  function tilt(z,k){
    const p=z.pivot
    const x=tipX(z,k)
    const target=z.center+z.w*clamp(.11*Math.sin(z.seed+k*.071)+p.tilt,-.256,.256)
    p.history[k+1]=x+clamp((target-x)*.21,-.016*z.w,.016*z.w)
    p.tilt*=.98
  }
  function section(rows,y,tip){
    let i=1
    while(i<rows.length-1&&y>rows[i][0])i++
    const [top,x1,x2]=rows[i-1],[bottom,ll,rr]=rows[i]
    const l=i===1&&tip!=null?tip:x1,r=i===1&&tip!=null?tip:x2
    const t=clamp((y-top)/(bottom-top))
    return {l:l+(ll-l)*t,r:r+(rr-r)*t,sl:(ll-l)/(bottom-top),sr:(r-rr)/(bottom-top)}
  }
  function divided(z,y){
    return z.island&&y>=z.island[0][0]&&y<=z.island.at(-1)[0]
  }
  function limits(z,y,side=0,k=0){
    const edges=section(z.walls,y)
    if(side&&divided(z,y)){
      const inner=section(z.island,y,tipX(z,k))
      if(side<0){edges.r=inner.l;edges.sr=-inner.sl}
      else{edges.l=inner.r;edges.sl=-inner.sr}
    }
    return edges
  }
  function rails(a,z,k){
    if(a.y<z.start||a.y>z.end)return
    // 입구에서 충돌로 선택한 길을 벽 안에서 유지한다. 꼭짓점을 돌아온 구슬은 다시 선택한다.
    if(divided(z,a.y)){
      if(a.fork!==z.id){
        a.fork=z.id
        const divider=section(z.island,a.y,tipX(z,k))
        a.side=Math.sign(a.x-(divider.l+divider.r)*.5)||Math.sign(a.vx)||z.dir
        if(!z.pivot.seen.has(a.i)){
          z.pivot.seen.add(a.i)
          z.pivot.tilt=clamp(z.pivot.tilt+a.side*.102,-.36,.36)
        }
      }
    }else if(a.fork===z.id)a.fork=null
    const {l,r,sl,sr}=limits(z,a.y,a.fork===z.id?a.side:0,k)
    const left=a.x<(l+r)/2,sign=left?-1:1,slope=left?sl:sr
    const margin=Math.min((r-l)*.5,a.r*Math.hypot(1,slope))
    const bound=(left?l:r)-sign*margin
    if(sign*(a.x-bound)<=0)return
    a.x=bound
    const v=(sign*a.vx+slope*a.vy)/(1+slope*slope)
    if(v>0){
      const dropping=a.vy>0
      a.vx-=sign*v*1.46
      a.vy-=slope*v*1.46
      if(slope>0&&dropping){
        a.vy=Math.max(a.vy,2.5*z.u)
        if(z.layout==='slalom'&&kink(z,sign,a.y)){
          a.vx=-sign*Math.max(Math.abs(a.vx),12*z.u)
          a.vy=Math.max(a.vy,6*z.u)
        }
      }
    }
  }
  function kink(z,side,y){
    const i=side===-z.dir?1:3
    return y>=z.walls[i-1][0]&&y<=z.walls[i][0]
  }
  function prizeX(z,p,k){
    const wave=Math.sin(k*.058+z.seed+p.side)
    if(z.layout==='funnel')return z.center+p.side*(z.waist*.88+z.w*.043*wave)
    const {l,r}=limits(z,p.y,p.side)
    const drift=z.island?.13*wave:p.side*(.195+.064*wave)
    return (l+r)/2+(r-l)*drift
  }
  // 두 주먹은 서로 반대 박자로 대기, 예고, 타격, 회수를 반복한다.
  function glove(z,side,k){
    const {y,h,u}=z,py=y+h*(side<0?-.125:.008)
    const {l,r}=limits(z,py,side,k)
    const phase=((k/69+z.seed/tau+(side<0?.5:0))%1)
    const stretch=clamp(Math.min((phase-.51)/.09,(.94-phase)/.27))
    const rad=Math.min(51*u,(r-l)*.15)
    const base=side<0?l:r
    return {x:base-side*(rad*.53+(r-l)*.438*stretch),y:py,rad,base,side,
      alert:phase>.18&&phase<.51,firing:phase>=.51&&phase<.7}
  }
  function device(z,k){
    if(z.island&&z.pivot.history[k+1]==null)tilt(z,k)
    const y=z.y-z.h*.135,{l,r}=limits(z,y),u=z.u
    if(z.kind==='boxing')return {gloves:[glove(z,-1,k),glove(z,1,k)]}
    if(z.kind==='washer'){
      const rotors=(z.island?[-1,1]:[0]).map(side=>{
        const py=y+side*z.h*.115
        const lane=limits(z,py,side,k),width=lane.r-lane.l
        const x=(lane.l+lane.r)/2+side*width*.365
        const omega=z.dir*(side||1)*.072
        return {x,y:py,omega,angle:z.seed+omega*k,
          arm:Math.min(115*u,width*(side?.37:.32)),rad:20*u}
      })
      return {rotors}
    }
    const cycle=(k+Math.floor(z.seed*17))%120
    const x=z.island?z.center:(l+r)*.5
    return {x,y,rad:Math.min(70*u,(r-l)*.155),hot:cycle<60?-1:1,warning:cycle%60>=47}
  }
  function hit(hits,k,a,x,y,toy,item=false){
    hits.push({k,i:a.i,x,y,toy,item})
  }
  function spin(d,k,a,hits){
    // 회전 날개에서 가장 가까운 한 점의 접선 속도까지 반영한다.
    let contact=null
    for(let i=0;i<3;i++){
      const angle=d.angle+i*tau/3,nx=Math.cos(angle),ny=Math.sin(angle)
      const dist=clamp((a.x-d.x)*nx+(a.y-d.y)*ny,0,d.arm)
      const x=d.x+nx*dist,py=d.y+ny*dist
      const dx=a.x-x,dy=a.y-py,len=Math.hypot(dx,dy)
      if(len<d.rad+a.r&&(!contact||len<contact.len))contact={x,py,dx,dy,len}
    }
    if(!contact)return
    const {x,py,dx,dy,len}=contact
    const nx=len?dx/len:Math.sign(d.omega),ny=len?dy/len:0
    a.x=x+nx*(a.r+d.rad);a.y=py+ny*(a.r+d.rad)
    const omega=d.omega
    const v=(a.vx+omega*(py-d.y))*nx+(a.vy-omega*(x-d.x))*ny
    if(v<0){
      a.vx-=nx*v*1.7;a.vy-=ny*v*1.7
      if(k-(a.rotor??-30)>15){a.vx-=omega*(py-d.y)*.72;a.vy+=omega*(x-d.x)*.72;a.rotor=k;hit(hits,k,a,x,py,'washer')}
    }
  }
  function obstacles(z,d,k,a,hits){
    const {u,h,y}=z
    if(z.kind==='washer'){
      for(const rot of d.rotors)spin(rot,k,a,hits)
    }else if(z.kind==='boxing'){
      for(const g of d.gloves){
        const dx=a.x-g.x,dy=a.y-g.y,dist=Math.hypot(dx,dy)
        if(dist>=a.r+g.rad)continue
        const nx=dist?dx/dist:-g.side,ny=dist?dy/dist:0
        a.x=g.x+nx*(a.r+g.rad);a.y=g.y+ny*(a.r+g.rad)
        const v=a.vx*nx+a.vy*ny
        if(v<0){a.vx-=1.52*nx*v;a.vy-=1.52*ny*v}
        if(g.firing&&k-(a.punch??-20)>12){
          a.vx=-g.side*18*u;a.vy=-10*u;a.punch=k
          hit(hits,k,a,g.x,g.y,'boxing')
        }
      }
    }else{
      const dx=a.x-d.x,dy=a.y-d.y,dist=Math.hypot(dx,dy)
      if(dist<d.rad+a.r){
        const nx=dist?dx/dist:z.dir,ny=dist?dy/dist:0
        a.x=d.x+nx*(d.rad+a.r);a.y=d.y+ny*(d.rad+a.r)
        const v=a.vx*nx+a.vy*ny
        if(v<0){a.vx-=nx*v*1.55;a.vy-=ny*v*1.55}
        a.vx+=Math.sign(dx||z.dir)*3*u
      }
      // 한 갈림길에서 두 번 튕겨도 재채기나 가속은 처음 통과할 때만 발동한다.
      if(a.routes.has(z.id)||a.y<y-.066*h||a.y>y+.063*h||a.vy<=0)return
      a.routes.add(z.id)
      const side=a.x<d.x?-1:1
      const sneeze=side===d.hot
      a.vy=(sneeze?-15:24)*u;a.vx=-side*(sneeze?7:4)*u
      if(!sneeze)a.sprint=k+14
      hit(hits,k,a,a.x,a.y,sneeze?'sneeze':'zoom')
    }
  }
  // 마개는 첫 충돌로 작동한다. 새 구슬이 부딪힐 때마다 열리는 시점이 당겨진다.
  function stopper(z,a,k,hits){
    const gate=z.stopper
    if(gate.open!=null)return
    if(gate.first!=null&&k-gate.first>=gate.delay){
      gate.open=k
      hit(hits,k,a,z.center,gate.y,'cork')
      return
    }
    if(a.y+a.r<gate.y-10*z.u)return
    gate.first??=k
    if(!gate.visitors.has(a.i)){
      gate.visitors.add(a.i)
      gate.delay=Math.max(24,gate.delay-4)
    }
    a.y=gate.y-10*z.u-a.r
    a.vy=-Math.max(3*z.u,Math.abs(a.vy)*.43)
    a.vx+=Math.sign(z.center-a.x||1)*2.2*z.u
  }
  function through(zones,devices,a,k,hits){
    for(const z of zones){
      if(a.y<z.start||a.y>z.end)continue
      obstacles(z,devices[z.id],k,a,hits)
      if(z.stopper)stopper(z,a,k,hits)
      rails(a,z,k+1)
      if(z.island){
        if(a.y>=z.island[0][0])z.entry??=k+1
        if(a.y>=z.island.at(-1)[0])z.exit??=k+1
      }
      if(a.fork===z.id&&a.y>=z.island[2][0]){
        z.firstOut[a.side]??={k:k+1,i:a.i}
      }
      if(a.y<z.lip||a.lastPrize===z.id)continue
      for(const p of z.prizes){
        if(p.taken!=null||z.island&&p.side!==a.side)continue
        const x=prizeX(z,p,k)
        if(Math.hypot(a.x-x,a.y-p.y)>a.r+p.rad)continue
        p.taken=k;p.owner=a.i;a.lastPrize=z.id
        a.reward={kind:p.kind,start:k,end:k+(p.kind==='gum'?41:52)}
        if(p.kind==='rocket'){a.vx*=.27;a.vy=24*z.u}
        if(p.kind==='gum'){a.vx*=.2;a.vy=-7*z.u}
        hit(hits,k,a,x,p.y,p.kind,true)
        break
      }
    }
  }
  function reward(a,k,u,r){
    const active=k<a.reward?.end?a.reward.kind:''
    const age=k-(a.reward?.start??0)
    const shrink=active==='mini',large=active==='giant'
    a.r=r*(shrink?.61:large?1.47:1)
    const rocket=active==='rocket'||k<a.sprint
    if(rocket)a.vy+=1.78*u
    if(active==='gum'){
      if(age<25){a.vx*=.89;a.vy=Math.min(a.vy,1.45*u)}
      else if(age===25)a.vy=25*u
    }
    return {active,fast:rocket||shrink||active==='gum'&&age>=25}
  }

  const laneColor=side=>side<0?'#40e7ff':'#ff74c1'
  function stripe(c,points,u,color,k,reduced){
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.lineJoin='round'
    for(const [width,col] of [[24,ink],[18,color],[4,'#ffffffab']]){
      c.strokeStyle=col;c.lineWidth=u*width;c.stroke()
    }
    c.setLineDash([7*u,48*u]);c.lineDashOffset=reduced?0:-k*3*u
    c.lineWidth=9*u;c.strokeStyle='#fff';c.stroke();c.setLineDash([])
  }
  function arrows(c,x,y,dir,scale,color,k,reduced){
    c.save();c.translate(x,y);c.scale(dir*scale,scale)
    for(let i=-1;i<=1;i++){
      c.save();c.translate(i*45,0)
      const lit=!reduced&&Math.floor(k/7)%3===i+1
      shape(c,'M-21-33H3L31 0 3 33H-21L4 0Z',lit?'white':color)
      c.restore()
    }
    c.restore()
  }
  function wall(c,z,side,k,reduced){
    const {u,h,w,start,end}=z,edge=side<0?0:w
    const color=z.island?laneColor(side):z.layout==='slalom'?'#ffc94e':names[z.kind][2]
    const points=z.walls.map(row=>[row[side<0?1:2],row[0]])
    c.save()
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.closePath();c.fillStyle='#111c44';c.fill()
    c.save();c.clip()
    for(let i=-3;i<11;i++){
      const y=start+(end-start)*i/10
      c.beginPath();c.moveTo(edge,y);c.lineTo(w-edge,y+h*.56)
      c.lineWidth=24*u;c.strokeStyle=color+'20';c.stroke()
    }
    c.restore()
    stripe(c,points,u,color,k,reduced)
    if(z.layout==='slalom'){
      const idx=side===-z.dir?1:3
      const [ax,ay]=points[idx-1],[x,y]=points[idx]
      c.beginPath();c.moveTo(ax,ay);c.lineTo(x,y)
      c.lineWidth=22*u;c.strokeStyle='#ff7048';c.stroke()
      c.setLineDash([15*u,22*u]);c.lineDashOffset=reduced?0:-k*2.5*u
      c.strokeStyle='#ffe658';c.stroke();c.setLineDash([])
      ellipse(c,x,y,17*u,17*u,'#ff7653',ink,4*u)
      ellipse(c,x,y,8*u,8*u,'white')
      arrows(c,edge*.57+x*.43,y,-side,1.35*u,'#ffcc54',k,reduced)
    }else if(!z.island){
      const x=points[1][0]
      arrows(c,edge*.52+x*.48,z.y+h*.18,-side,Math.min(u*1.36,Math.abs(x-edge)/240),color+'aa',k,reduced)
    }
    c.restore()
  }
  // 이 구간의 첫 출구 통과자가 정해지기 전까지 양쪽에서 가장 앞선 이름을 보여 준다.
  function branchLeads(z,sim,k){
    const leaders={}
    for(const side of [-1,1]){
      const winner=z.firstOut[side]
      if(winner&&winner.k<=k)leaders[side]=sim.list[winner.i].name
    }
    for(const i of sim.timeline[k]?.live||[]){
      const [x,y]=sim.byId[i].path[k]
      if(!divided(z,y))continue
      const side=x<limits(z,y,-1,k).r?-1:1
      leaders[side]??=sim.list[i].name
      if(leaders[-1]&&leaders[1])break
    }
    return leaders
  }
  function fork(c,z,k,reduced,text,sim){
    const {center:x,y,h,u,w}=z,tip=tipX(z,k)
    const leaders=branchLeads(z,sim,k)
    c.save()
    for(const side of [-1,1]){
      const color=laneColor(side)
      const points=z.island.map((row,i)=>[i?row[side<0?1:2]:tip,row[0]])
      c.beginPath()
      for(const [px,py] of points)c.lineTo(px,py)
      c.lineTo(x,z.island[1][0]);c.closePath()
      c.fillStyle=side<0?'#113e64':'#50245c';c.fill()
      stripe(c,points,u,color,k,reduced)
      const width=.124*w,cx=x+side*.078*w
      box(c,cx-width/2,y+.037*h,width,.123*h,16*u,ink,color,3*u)
      text(c,side<0?'◀ 왼쪽':'오른쪽 ▶',cx,y+.07*h,21*u,color,null,width-8*u)
      text(c,leaders[side]||'대기',cx,y+.122*h,32*u,'#fff',null,width-14*u)
      arrows(c,x+side*.075*w,y+.227*h,side,Math.min(1.03*u,w/1380),color,k,reduced)
    }
    c.translate(x,y+h*.102);c.scale(u,u)
    shape(c,'M2-34L-19 4H-4L-11 33 19-9H7L15-34Z','#ffdf57',ink,4)
    c.restore()
    ellipse(c,tip,z.island[0][0],13*u,13*u,'#fff47f',ink,4*u)
  }
  function rotor(c,d,u){
    c.save();c.translate(d.x,d.y)
    const length=d.arm/u
    c.scale(u,u)
    ellipse(c,0,0,length+23,length+23,'#63cfff24','#7cfafa72',3)
    for(let i=0;i<3;i++){
      c.save();c.rotate(d.angle+tau*i/3)
      box(c,-13,-20,length+33,40,20,i===1?'#ff6984':'#28d6fe',ink,4)
      box(c,10,-15,length-8,10,5,'#ffffffaa')
      ellipse(c,length,0,11,11,'#ffeb72',ink,3)
      c.restore()
    }
    ellipse(c,0,0,35,35,'#fce867',ink,5)
    for(const sign of [-1,1]){
      ellipse(c,sign*12,-6,7,9,'white',ink,3)
      ellipse(c,sign*12+Math.cos(d.angle)*3,-6+Math.sin(d.angle)*3,3,4,ink)
      ellipse(c,sign*21,7,6,3,'#ffa3a6')
    }
    ellipse(c,0,13,7,8,'#73325d',ink,3)
    c.restore()
  }
  function boxing(c,g,u,text){
    c.save()
    const s=g.rad/50
    c.translate(g.x,g.y);c.scale(-g.side*s,s)
    const back=-Math.abs(g.x-g.base)/s
    box(c,back-28,-20,-back+12,40,11,'#687a9e',ink,5)
    for(let x=back;x<-45;x+=18)box(c,x,-18,9,36,4,'#c3effc')
    if(g.alert){
      box(c,10,-51,128,102,32,'#ff503c3d')
      text(c,'!',94,2,61,'#ffe066','#831f33',65,7)
    }
    box(c,-63,-41,41,82,8,'#ffcd32',ink,5)
    box(c,-57,-28,22,56,5,'white',ink,3)
    shape(c,'M-31-34Q-25-56 8-55Q45-53 48-23L50 17Q47 49 22 49H-6Q-27 48-31 33Z','#ff4259',ink,5)
    shape(c,'M-25 3Q7-7 11 9Q14 22 1 30L-5 42H-21Q-42 19-25 3Z','#da2849',ink,4)
    shape(c,'M-13-36Q11-53 29-30',null,'#ffbdc6',8)
    if(g.firing)for(const sign of [-1,1]){
      shape(c,`M54 ${sign*19}l26 ${sign*20}M37 ${sign*42}l6 ${sign*19}`,null,'#ffe477',6)
    }
    c.restore()
  }
  function pig(c,z,d,k,reduced){
    const {u,h}=z
    for(const side of [-1,1]){
      const hot=d.hot===side,color=hot?'#ff5e6a':'#62ffc3'
      const y=z.y-.043*h,lim=limits(z,y,side)
      const x=z.island?(lim.l+lim.r)/2:((side<0?lim.l:lim.r)+d.x)/2
      c.save();c.translate(x,y)
      const scale=Math.min(u,(lim.r-lim.l)/(z.island?189:373))
      c.scale(scale,hot?-scale:scale)
      for(let j=0;j<4;j++){
        c.save();c.translate(0,j*31-68)
        c.globalAlpha=d.warning?.54:reduced||Math.floor(k/4)%4!==j?.76:1
        shape(c,'M-25-7L0 12 25-7',null,color,10)
        c.restore()
      }
      c.restore()
    }
    c.save();c.translate(d.x,d.y);c.scale(d.rad/65,d.rad/65)
    for(const side of [-1,1])ellipse(c,side*43,-41,22,24,'#fc88a3',ink,5)
    ellipse(c,0,0,65,61,'#ff9cb7',ink,5)
    for(const side of [-1,1]){
      if(d.warning||side===d.hot)shape(c,`M${side*34}-32l${-side*14} 9 ${side*12} 6`,null,ink,6)
      else ellipse(c,side*27,-22,6,9,ink)
    }
    ellipse(c,0,15,44,29,'#ff698f',ink,4)
    for(const side of [-1,1])ellipse(c,side*19,15,10,15,d.warning?'#ffdd36':side===d.hot?'#a31840':'#34ffbc',ink,3)
    c.restore()
  }
  function prize(c,z,p,k,text){
    if(k>=p.taken)return
    const [word,col]=items[p.kind]
    const x=prizeX(z,p,k)
    c.save();c.translate(x,p.y);c.scale(z.u,z.u)
    ellipse(c,0,0,40,40,col+'49')
    ellipse(c,0,0,32,32,col,ink,5)
    ellipse(c,0,0,28,28,null,'white',2)
    if(p.kind==='rocket'){
      c.save();c.rotate(.56)
      shape(c,'M-9 11L0 25 10 11Z','#ffdd38',ink,2)
      shape(c,'M-11-2L-21 10H21L11-2Q11-19 0-24Q-11-18-11-2Z','white',ink,3)
      ellipse(c,0,-6,6,6,'#49d8fa',ink,3);c.restore()
    }else if(p.kind==='gum'){
      for(const [x,y,r] of [[-11,7,11],[7,-5,15]])ellipse(c,x,y,r,r,'#ffa8e6',ink,2)
      ellipse(c,3,-10,5,4,'white')
    }else{
      const big=p.kind==='giant'
      ellipse(c,0,0,big?12:5,big?12:5,'#fff671',ink,2)
      for(let j=0;j<4;j++){
        c.save();c.rotate(j*tau/4);c.translate(0,-16);c.scale(1,big?1:-1)
        shape(c,'M-7 2L0-6 7 2',null,'white',4);c.restore()
      }
    }
    box(c,-44,28,88,27,10,ink,col,2)
    text(c,word,0,43,21,'white',null,80)
    c.restore()
  }
  function paint(c,z,d,k,reduced,kit,sim){
    const {u,center,waist,stopper:g}=z
    for(const side of [-1,1])wall(c,z,side,k,reduced)
    if(z.island)fork(c,z,k,reduced,kit.text,sim)
    if(z.kind==='washer')for(const p of d.rotors)rotor(c,p,u)
    if(z.kind==='boxing')for(const p of d.gloves)boxing(c,p,u,kit.text)
    if(z.kind==='sneeze')pig(c,z,d,k,reduced)
    for(const p of z.prizes)prize(c,z,p,k,kit.text)
    if(!g)return
    if(g.open==null||k<g.open){
      const q=g.first!=null&&k>g.first?clamp((k-g.first)/Math.max(1,g.open-g.first)):0
      const y=g.y+(q&&!reduced?Math.sin(1.6*k)*3*u:0)
      box(c,center-waist,y-12*u,waist*2,24*u,7*u,'#9e4e39',ink,4*u)
      box(c,center-waist,y-9*u,waist*2*q,18*u,7*u,'#ffdf49')
      for(const sign of [-1,1])ellipse(c,center+sign*(waist-12*u),y,5*u,5*u,'white')
    }else if(k<g.open+13&&!reduced){
      const q=(k-g.open)/13
      for(const side of [-1,1]){
        c.save();c.translate(center+side*waist*(.5+q),g.y+q*53*u)
        c.rotate(side*q*1.9);c.globalAlpha=1-q
        box(c,-waist/2,-11*u,waist,22*u,6*u,'#ffdf49',ink,4*u);c.restore()
      }
    }
  }
  function aura(c,x,y,r,kind,t,reduced){
    const color=items[kind][1]
    c.save();c.translate(x,y)
    if(kind==='rocket'){
      const len=r*(reduced?1:1+.18*Math.sin(33*t))
      c.scale(r/28,len/28)
      shape(c,'M-23-15L-10-70 -5-54 5-90 12-60 22-68 24-14Z','#ff7436','#ffdf34',4)
    }else{
      const size=r*(kind==='gum'?1.53:1.2)
      ellipse(c,0,0,size,size,color+'6d',color,5)
      if(kind==='gum')ellipse(c,-size*.51,-size*.62,r*.27,r*.14,'#ffedfe')
    }
    c.restore()
  }
  function banner(c,z,vw,focus,k,u,text){
    const [name,hint,color]=names[z.kind]
    const gate=z.stopper
    const layout=z.island?'두 갈래 대결':gate?'한길 쟁탈전':'지그재그 점프'
    let title=layout+'  ·  '+(focus<z.y-z.h*.34?name:hint)
    if(gate&&k>=gate.first&&k<gate.open)title='함께 부딪히면 마개가 더 빨리 열려요!'
    if(focus>z.lip){
      if(z.prizes.every(p=>p.taken!=null&&k>=p.taken))return
      title=z.island?'양쪽 길에서 아이템 하나씩 선착순!':'아이템마다 먼저 닿은 한 명만 획득!'
    }
    const width=Math.min(vw*.9,(title.length*23+54)*u)
    box(c,(vw-width)/2,16*u,width,47*u,22*u,'#122249f5',color,3*u)
    text(c,title,vw/2,41*u,26*u,'white',null,width-35*u)
  }
  window.PartyCourse={course,limits,device,through,reward,paint,aura,banner}
})()
