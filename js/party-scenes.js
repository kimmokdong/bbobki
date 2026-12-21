/* 이동 기록에서 선택한 시점만 그린다. 애니메이션과 판정은 같은 사건 목록을 읽는다. */
(() => {
  const {box,ellipse,shape,crown,colors}=PartyArt
  const ink='#172651',tau=Math.PI*2
  const clamp=x=>Math.max(0,Math.min(1,x))
  const mix=(a,b,t)=>a+(b-a)*clamp(t)
  function streaks(c,w,y,dir,t,alpha,u){
    c.save();c.globalAlpha=alpha
    c.translate(dir>0?0:w,y);c.scale(dir*u,u)
    const wide=w/u
    for(let j=0;j<6;j++){
      const x=((t*442+j*wide/5)%(wide+wide/5))-wide/5
      c.save();c.translate(x,0)
      for(const v of [-26,4]){
        c.save();c.translate(v,0)
        shape(c,'M-16-21H3L22 0 3 21H-16L1 0Z','#fcffff','#168fca',3);c.restore()
      }
      box(c,-114,-4,72,8,4,'#5ab8eb');box(c,-85,-15,33,5,3,'#fff')
      c.restore()
    }
    c.restore()
  }
  // 스프링, 고무 오리, 자석과 바나나는 색과 실루엣으로 구분한다.
  function toy(c,x,y,r,kind,t){
    c.save();c.translate(x,y);c.scale(r/34,r/34)
    const fill={spring:'#ff5980',duck:'#ffa421',magnet:'#895aff',banana:'#31cba9'}[kind]
    ellipse(c,0,5,35,35,ink,ink,2)
    ellipse(c,0,0,34,34,fill,ink,3)
    ellipse(c,0,0,28,28,null,'#fff4d9',2.5)
    c.rotate(.14*Math.sin(t*7))
    if(kind==='banana'){
      shape(c,'M-18 12Q6 9 6-19L12-19Q9-1 24 9Q13 14 6 6Q1 23-18 12Z','#ffe249','#6b3a25',3)
      shape(c,'M6 5Q-10-5-20 2Q-6-14 6-10Z','#fff39a','#6b3a25',2)
      box(c,5,-22,9,6,2,'#7b4821')
    }else if(kind==='duck'){
      ellipse(c,-2,6,19,12,'#fff047','#763421',2)
      ellipse(c,5,-8,13,12,'#fff047','#763421',2)
      ellipse(c,10,-10,2,3,ink)
      ellipse(c,18,-4,7,4,'#ff7751',ink,2)
      ellipse(c,-10,6,9,5,'#ffb630')
    }else if(kind==='magnet'){
      shape(c,'M-18-15H-6V3A6 6 0 0 0 6 3V-15H18V3A18 18 0 0 1-18 3Z','#ff4e6a',ink,3)
      for(const dx of [-18,6])box(c,dx,-17,12,9,1,'#fff',ink,2)
    }else{
      shape(c,'M-18 3L0-16 18 3M-18 17L0-2 18 17',null,ink,10)
      shape(c,'M-18 3L0-16 18 3M-18 17L0-2 18 17',null,'#ffed54',6)
    }
    c.restore()
  }
  function cloud(c,x,y,u,dir,t,charged){
    c.save();c.translate(x,y);c.scale(u*dir,u)
    const wave=1+Math.sin(t*18)*.035
    c.scale(wave,1/wave)
    shape(c,'M-42 32C-78 31-77-22-42-19Q-35-68 4-46Q40-52 42-16C85-17 79 38 39 36Z',charged?'#dbf4ff':'white',ink,4)
    for(const x of [-7,33]){
      if(charged)shape(c,`M${x-6} -8l10 5-10 5`,null,ink,4)
      else ellipse(c,x,-4,4,7,ink)
      ellipse(c,x,12,7,4,'#ff99a9')
    }
    ellipse(c,15,15,charged?9:4,charged?12:6,'#703465',ink,3)
    if(charged)for(let i=0;i<3;i++)box(c,75,i*16-16,48+15*Math.sin(t*17+i),7,4,'white','#2397e0',2)
    c.restore()
  }
  function visitor(c,p,u,t,reduced){
    if(p.progress<0)return
    c.save();c.translate(p.x,p.y);c.scale(p.dir*u,u)
    ellipse(c,0,53,67,11,'#16224f44')
    for(let j=0;j<3;j++)box(c,-119-j*19,-20+j*23,55+10*Math.sin(t*23),6,3,'#ffffffdd')
    if(p.toy==='rice'){
      if(!reduced)c.rotate(p.progress*4*tau)
      shape(c,'M-69 27Q-69 6-25-54Q0-87 25-54Q69 6 69 27Q72 55 43 59H-43Q-72 55-69 27Z','#fffdf1',ink,5)
      box(c,-28,23,56,36,6,'#183b48')
      for(const x of [-19,19]){
        shape(c,`M${x-7} -11l13 8-13 6`,null,ink,5)
        ellipse(c,x*1.6,12,9,5,'#ff97a6')
      }
      ellipse(c,0,9,8,11,'#733258',ink,3)
      for(let i=0;i<7;i++)ellipse(c,i*11-33,Math.cos(i*4)*11-29,5,2,'#c3ad89','',1,i)
    }else{
      const q=Math.sin(t*24)*7
      for(const dir of [-1,1])ellipse(c,13*dir+dir*q,50+dir*q,18,8,'#ff9035',ink,3)
      ellipse(c,-9,9,53,38,'white',ink,4)
      ellipse(c,24,-24,36,35,'white',ink,4)
      ellipse(c,58,-12,23,10,'#ffae18',ink,4)
      ellipse(c,36,-29,6,8,ink)
      shape(c,'M17-46L44-39',null,ink,5)
      ellipse(c,-33,5,34,18,'#caecff',ink,4,q*.1)
    }
    c.restore()
  }
  function announce(p){
    const from=p.dir>0?'왼쪽':'오른쪽'
    if(p.progress<0)return from+' 조심!   '+(p.toy==='rice'?'급식실에서 탈출한 건…?':'꽥꽥 소리가 들려요!')
    return p.toy==='rice'?'주먹밥이 굴러간다!':'비켜! 지각한 오리야!'
  }
  const words={banana:'미끌!',spring:'뿅!',duck:'꽥!',magnet:'철썩!',arm:'홈런!',bump:'통!',fall:'앗!',rice:'데굴!',goose:'꽥꽥!',whale:'딸꾹!',gate:'와작!',pop:'팡!',
    washer:'빙글!',boxing:'퍽!',sneeze:'에취!',zoom:'쌩!',cork:'뻥!',gum:'쩍!',mini:'쏙!',giant:'왕!',rocket:'슝!'}
  function pop(c,x,y,kind,p,u){
    const scale=u*(.65+.53*Math.sin(Math.PI*p))
    c.save();c.translate(x,y-(32+58*p)*u);c.scale(scale,scale)
    c.rotate(-.16);c.globalAlpha=1-p*p
    shape(c,'M-61-21L-25-19 -20-36 -5-24 21-36 28-21 61-26 49-4 69 16 34 17 30 33 10 20 -17 31 -24 17 -60 23 -50 4 -68-2Z','#ffe64a',ink,3.5)
    c.font='29px Jua, sans-serif';c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(words[kind],0,1)
    c.restore()
  }
  function school(c,w,h,u,gradient){
    c.fillStyle=gradient(c,h,'#fff9e7','#e6e9ff');c.fillRect(0,0,w,h)
    c.beginPath()
    for(let i=0;i<w;i+=48*u){c.moveTo(i,0);c.lineTo(i,h)}
    for(let j=0;j<h;j+=48*u){c.moveTo(0,j);c.lineTo(w,j)}
    c.strokeStyle='#526fe823';c.lineWidth=1.8*u;c.stroke()
    for(const edge of [0,w-22*u]){
      for(let i=0;i<4;i++){
        const y=h*i/4
        box(c,edge,y,22*u,h/4,6*u,'#ffce56','#9b592a',2*u)
        box(c,edge,y,22*u,h*.05,6*u,i%2?'#ff8893':'#6297ff','#7c3d2b',2*u)
        box(c,edge+4*u,y+h*.06,6*u,h*.15,2,'#fff79a')
      }
    }
    for(const [x,y,a] of [[0,0,.056],[w*.73,h-28*u,-.05]]){
      c.save();c.translate(x,y);c.rotate(a)
      box(c,0,0,w*.27,30*u,6,'#ffe29b','#c37c2d',2*u)
      for(let j=1;j<w*.027/u;j++)box(c,j*10*u,0,2*u,(j%5===0?16:7)*u,0,'#ac6817')
      c.restore()
    }
    for(let j=0;j<8;j++)ellipse(c,w*.5+(j-3.5)*43*u,17*u,10*u,10*u,'#a0a0b269','white',3*u)
  }
  // 통로가 열리기 전에는 양쪽 위치를 잇고, 통과한 뒤에는 실제 출발점과 출구를 남긴다.
  function trick(c,f,t,sim,s,kit){
    const {event,link,q}=f,{w,h,u,r}=sim
    if(!event)return
    if(link){
      const {from:a,exit:b}=link,elapsed=t-(link.t??t)
      if(elapsed>.74)return
      c.save()
      c.globalAlpha=clamp(1.58-elapsed*2.1)
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)
      c.strokeStyle='#6326c7';c.lineWidth=8*u;c.stroke()
      c.setLineDash([19*u,15*u]);c.lineDashOffset=s.reduce?0:-t*220
      c.strokeStyle='#fff0a2';c.lineWidth=5*u;c.stroke()
      c.setLineDash([])
      for(const [p,col] of [[a,'#885aff'],[b,'#03c6cf']]){
        c.save();c.translate(p.x,p.y)
        const size=r*1.58+u*9
        ellipse(c,0,0,size,size,col+'4d',ink,12*u)
        ellipse(c,0,0,size,size,null,col,7*u)
        if(!s.reduce)c.rotate(t*5)
        for(let k=0;k<4;k++){
          c.rotate(tau/4)
          ellipse(c,size,0,6*u,6*u,'#fff287',ink,2*u)
        }
        c.restore()
      }
      c.restore()
    }else if(q>=0){
      if(event.kind==='bell'){
        const radius=q*Math.hypot(w,h)*.8
        ellipse(c,w/2,h/2,radius,radius,'#ffeb8930','#ff9944',9*u)
        ellipse(c,w/2,h/2,radius*.94,radius*.94,null,'#fff47e',6*u)
      }
      if(event.kind==='whirl'){
        c.save();c.strokeStyle='#5498f6aa';c.lineWidth=9*u
        for(let j=0;j<9;j++){
          const x=w*(j%3+.5)/3,y=h*(.5+Math.floor(j/3))/3
          const a=s.reduce?0:event.dir*t*6+j
          for(let n=0;n<3;n++){
            c.beginPath();c.arc(x,y,(37+n*17)*u,a+n,a+n+3);c.stroke()
          }
        }
        c.restore()
      }
      if(event.kind==='skate'){
        box(c,0,0,w,h,0,'#76dfff5a')
        for(let i=0;i<19;i++)kit.text(c,'❄',w*((i*19)%31)/31,h*((i*37)%41)/41,46*u,'#fff','#65abec',100,2*u)
      }
    }
  }
  const crownLines={
    portal:['저 멀리서 순간이동 준비!','뿅! 왕관 바로 옆으로!'],
    express:['왕관 주인, 택배로 출발합니다!','띵동! 왕관 배송 왔어요!'],
    bell:['수업 끝날 시간인가?','땡땡땡! 종소리에 모두 튕겨요!'],
    whirl:['선풍기가 돌아간다!','강풍 모드! 빙글빙글!'],
    skate:['누가 바닥에 물을 쏟았지?','얼었다! 뒤로 미끌미끌!']
  }
  const trainLines={
    reverse:['기관사님, 방향이…?','앗, 반대로 갑니다!'],
    belt:['바닥이 움직이기 시작해요!','발밑에 무빙워크가!'],
    sneeze:['기관사님 코가 간질간질…','에취! 승강장 뒤로 쌩!'],
    snack:['간식차가 도착합니다!','떡볶이 먹으러! 아래 직행만 열려요!'],
    rabbit:['다 같이 무릎 굽히고…','토끼 뜀! 바나나도 뛰어넘어요!'],
    freeze:['빨간불이 깜박깜박!','잠깐! 기관사님이 딸꾹질 중!']
  }
  function launchPad(c,p,u,t,open,text,reduced){
    c.save();c.translate(p.x,p.y);c.scale(u,u)
    const color=p.on?open?'#8af748':'#62e6ff':'#c1c6d6'
    const size=p.rad/u
    ellipse(c,0,8,size+21,size+15,'#4d60a1',ink,4)
    ellipse(c,0,0,size+21,size+15,color,ink,4)
    ellipse(c,0,0,size+5,size,'#243663',ink,3)
    if(p.on){
      const dy=reduced?0:5*Math.sin(t*10)
      c.save();c.translate(0,dy)
      shape(c,'M-23 1L0-20 23 1M-23 20L0-1 23 20',null,color,9)
      c.restore()
      for(let i=0;i<6;i++){
        const a=tau*i/6+(reduced?0:t*1.6)
        ellipse(c,(size+13)*Math.cos(a),(size+8)*Math.sin(a),4,4,'#ffffe5')
      }
    }else shape(c,'M-12-12L12 12M-12 12L12-12',null,color,8)
    box(c,-61,size+9,122,33,15,p.on?'#243663':'#62647b','white',2)
    text(c,p.on?(open?'직행 탑승!':'직행 준비'):'닫힘',0,size+26,22,p.on?color:'white',null,113)
    c.restore()
  }
  function chaseView(c,sim,t,s,kit,replay){
    const {list,w,h,r,u,board,frames}=sim
    const {gradient,text,player,caption,beep}=kit
    const k=Math.min(frames.length-1,Math.floor(t*PartyMotion.fps))
    const f=frames[k],{king,guard,gust,wind,event,puff,fan}=f
    const left=s.duration-t
    const z=!s.reduce&&!s.round.reps?1+(replay?.3:.13)*clamp(1-left/1.75):1
    const [kx,ky]=f.pos[king]
    c.save();c.scale(z,z);c.translate(-clamp((kx-w/(2*z))/(w-w/z||1))*(w-w/z),-clamp((ky-h/(2*z))/(h-h/z||1))*(h-h/z))
    school(c,w,h,u,gradient)
    trick(c,f,t,sim,s,kit)
    if(wind){
      const x=wind>0?0:w
      const wash=c.createLinearGradient(x,0,w-x,0)
      wash.addColorStop(0,'#36c5ffe0');wash.addColorStop(.52,'#35c4ff43');wash.addColorStop(1,'#86dbff24')
      box(c,0,0,w,h,0,wash)
      for(let j=1;j<6;j++)streaks(c,w,h*j/6,wind,s.reduce?0:t+j*.22,.75,u)
    }
    for(const p of f.pads){
      if(p.dir)continue
      if(p.toy==='magnet')ellipse(c,p.x,p.y,p.rad*2.6,p.rad*2.6,'#a55dff1e','#ba7aff88',3)
      toy(c,p.x,p.y,p.rad,p.toy,t)
    }
    const recent=sim.hits.filter(a=>t>=a.t&&t-a.t<.55)
    if(fan)for(let j=0;j<14;j++){
      const a=tau*j/14,p=s.reduce?.55:1-(t*1.36+j*.38)%1
      const d=r*1.6+p*w*.41
      c.save();c.translate(kx+d*Math.cos(a),ky+d*Math.sin(a))
      c.scale(u*fan,u*fan);c.rotate(.23*Math.sin(a))
      shape(c,'M0 13C-34-8-8-23 0-10C8-23 34-8 0 13Z','#ff407a','white',3)
      c.restore()
    }
    const ids=list.map((_,i)=>i).filter(i=>i!==king)
    ids.sort((a,b)=>f.pos[a][1]-f.pos[b][1]);ids.push(king)
    for(const i of ids){
      const [x,y]=f.pos[i],main=i===king
      const hit=recent.find(a=>a.i===i)
      if(main||hit){
        for(let v=1;v<=6;v++){
          const [px,py]=frames[Math.max(0,k-v)].pos[i]
          ellipse(c,px,py,r*(1-v*.11),r*(1-v*.11),main?'#ffad2466':'#46b2ff50')
        }
        if(main) {
          const rim=r*(puff?1+1.24*puff:1.38)
          ellipse(c,x,y,rim,rim,'#ffdc5470','#f7a21c',5*u)
          if(guard>t){
            c.beginPath();c.arc(x,y,rim+.05*r,-tau/4,-tau/4+tau*(guard-t)/1.2)
            c.strokeStyle='#ff592b';c.lineWidth=7*u;c.stroke()
          }
        }
      }
      player(list[i],x,y,main?r*1.13:r,t,hit?3:main?2:0,main,hit?.toy==='banana'?(t-hit.t)*tau/.55:0)
      if(main)crown(c,x,Math.max(r*(1+puff),y-r*1.12),r/38*(1+puff),-.19+.09*Math.sin(8*t))
    }
    const guest=f.pads.find(p=>p.dir)
    if(guest)visitor(c,guest,u,t,s.reduce)
    if(recent.length&&!s.reduce){
      const a=recent.at(-1)
      pop(c,a.x,a.y,a.toy,(t-a.t)/.55,u)
    }
    // 큰 이름과 충돌 면을 하나의 물체로 유지한다. 카메라는 마지막에도 중앙판을 벗어나지 않는다.
    const {x,y,hw,hh,rad}=board
    c.save();c.translate(x,y);c.scale(u,u)
    const bw=(hw+rad)/u,bh=(hh+rad)/u,shock=t-f.hit<.17
    box(c,-bw,8-bh,bw*2,bh*2,26,'#98672e',ink,6)
    box(c,-bw,-bh,bw*2,bh*2,26,shock?'#fffbe8':'#ffbf13',ink,5)
    box(c,9-bw,9-bh,bw*2-18,bh*2-18,18,'#fff099','#fffbd4',3)
    for(const a of [-1,1])for(const b of [-1,1])ellipse(c,a*(bw-17),b*(bh-17),4,4,'white','#d89415',2)
    box(c,-92,-bh-9,184,34,16,ink)
    crown(c,-67,-bh+11,.31)
    text(c,'지금 왕관 주인',10,-bh+9,21,'white',null,116)
    text(c,list[king].name,0,12,guard-t>1?78:68,ink,null,bw*2-38)
    c.restore()
    c.restore()
    if(gust){
      const d=gust.dir,src=d>0?'왼쪽':'오른쪽',dest=d>0?'오른쪽':'왼쪽'
      cloud(c,d>0?76*u:w-76*u,h*.5,u,d,t,!!wind)
      const msg=wind?`에취!   ${src}에서 ${dest}으로 ${d>0?'▶▶▶':'◀◀◀'}`:`${src} 구름이 재채기 직전!`
      caption(msg,'#065b9d')
    }else if(guest)caption(announce(guest),'#a03159')
    else if(event?.kind==='puff')caption(puff?'왕관 뻥튀기! 금색 테두리까지 잡혀요!':'어? 왕관이 부풀어요!','#ba4d00')
    else if(event?.kind==='fan')caption(fan?'사인해 주세요! 왕관 주인에게 돌진!':'잠시 후 팬클럽이 몰려와요!','#ae235f')
    else if(crownLines[event?.kind]&&(!f.link?.t||t-f.link.t<.86))
      caption(crownLines[event.kind][f.q<0?0:1],'#5b30ae')
    else if(replay)caption('결정적 순간 다시 보기')
    else if(left<=0)caption('땡! 왕관 주인 확정!')
    else if(left<2.5)caption('왕관을 지켜라!')
    else if(!s.round.reps&&s.round.results.length>1)caption(`왕관 주인과 가까운 ${s.round.results.length-1}자리도 당첨!`)
    if(!s.round.reps&&!replay){
      if(f.q>=0&&event!==sim.effect){
        sim.effect=event
        if(f.link){beep(195,.23,'sine',.15,0,1190);beep(1120,.19,'sine',.12,.14,390)}
        else if(event.kind==='bell'){beep(930,.6,'sine',.12);beep(700,.46,'sine',.12,.19)}
      }
      if(wind!==sim.wind&&wind)beep(960,.5,'triangle',.12,0,112)
      if(!sim.special&&(puff||fan))beep(150,.48,'triangle',.15,0,puff?720:1090)
      sim.special=puff||fan
      if(sim.holder!==king)beep(620,.19,'sine',.1,0,1100)
      sim.holder=king;sim.wind=wind
    }
  }

  function platform(c,sim,t,s,kit){
    const {w,h,field,line,u,r,list,frames,rides,travel}=sim
    const {gradient,text,player,actor,beep,caption}=kit
    const end=frames.at(-1).time
    const time=t/sim.seconds*(end+travel)
    const f=frames[Math.max(0,Math.min(frames.length-1,Math.round(time*30)-1))]
    const {num,door,gate,delay}=f
    const ready=time>=delay,open=ready&&f.ports[0].on||num===list.length
    const last=rides[num-1],age=last?Math.max(0,time-last.time):9
    const lit=open||age<travel*.53
    const paint=lit?'#a7ff54':'#ff5a62'
    c.fillStyle=gradient(c,h,'#65cfff','#c4f3ff');c.fillRect(0,0,w,h)
    for(let i=0;i<6;i++){
      ellipse(c,(i*260+t*18)%(field+260)-80,h*.09+30*(i%2),87*u,30*u,'#ffffffca')
      ellipse(c,field*i/5,h*.36,field*.26,h*.23+(i%3)*17*u,i%2?'#70ce89':'#9ee081')
    }
    box(c,0,line,field,h-line,0,'#ffe6b8')
    for(let j=0;j<14;j++)box(c,j*field/13,line,2,h,0,'#eece99')
    for(let j=line;j<h;j+=h*.117)box(c,0,j,field,2,0,'#eaca9b')
    box(c,0,line-18*u,field,36*u,1,'#824c3e')
    for(let i=0;i<23;i++)box(c,i*field/23,line-6*u,field/29,15*u,1,'#fff06b')
    if(f.live&&f.act==='belt'){
      box(c,0,h*.493,field,h*.18,0,'#7797dd83')
      streaks(c,field,h*.583,f.event.dir,s.reduce?0:t,.88,u)
    }
    if(f.live&&f.act==='sneeze'){
      const y=line+f.prank*h*.96
      box(c,0,y-39*u,field,53*u,0,'#8bd4ffe8')
      for(let j=0;j<11;j++)text(c,'▼',(j+.5)*field/11,y-13*u,30*u,'white','#2996dc',70,3*u)
    }
    for(const p of f.ports.slice(1)){
      const launching=last?.station===p.id&&age<travel*.62
      launchPad(c,launching?{...p,on:true}:p,u,t,ready||launching,text,s.reduce)
    }
    if(f.ports[0].on)for(let j=1;j<=3;j++){
      const x=door,y=line+(59+j*38)*u
      c.save();c.translate(x,y);c.scale(u,u)
      shape(c,'M-54 16L0-11 54 16H25L0 4 -25 16Z',open?'#6abe26':'#f39a35','white',2);c.restore()
    }
    c.save();c.beginPath();c.rect(0,0,field,h);c.clip()
    // 이미 탄 승객은 뒤쪽 객차에서 손을 흔든다.
    const wheel=(x,y,r)=>{ellipse(c,x,y,r,r,'#586896',ink,4*u);ellipse(c,x,y,r*.48,r*.48,'#ffdf58',ink,2*u)}
    c.save();c.translate(door,line);c.scale(u,u)
    for(let j=1;j<12;j++){
      const x=-87-113*j
      box(c,x+25,-47,120,10,4,ink)
      box(c,x,-108,109,77,14,['#44c7f1','#f67086','#ffc534'][j%3],ink,4)
      box(c,x+10,-99,89,43,8,'#b2eeff',ink,3)
      wheel(x+25,-30,16);wheel(x+83,-30,16)
      const who=num-j-(age<travel?1:0)
      if(who>=0){
        actor(c,sim.ranked[who],x+55,-100,39,t,1,false)
        text(c,who+1+'',x+54,-52,23,'white',ink,95)
      }
    }
    box(c,73,-61,140,16,4,ink)
    box(c,91,-170,96,137,9,'#fc4257',ink,5)
    box(c,82,-181,114,23,9,'#2869da',ink,5)
    box(c,105,-150,65,65,6,'#cef6ff',ink,4)
    actor(c,{look:4,name:''},138,-114,34,t,1,false)
    box(c,222,-151,29,54,5,'#fd5550',ink,4)
    box(c,211,-162,48,18,7,'#ffde4b',ink,4)
    box(c,178,-111,95,82,12,'#328ef7',ink,5)
    box(c,254,-110,24,83,9,'#ffce42',ink,4)
    box(c,86,-51,207,24,10,'#ff4c4c',ink,4)
    for(const x of [115,180,250])wheel(x,-28,25)
    for(let i=0;i<3;i++){
      const p=(i/3+t*1.36)%1
      c.globalAlpha=1-p;ellipse(c,235-42*p,-166-65*p,9+13*p,9+12*p,'white')
    }
    c.globalAlpha=1
    const width=gate/u
    box(c,-width-23,-162,2*width+46,147,12,'#ffad22',ink,5)
    box(c,-width,-143,2*width,120,6,'#293d65',ink,3)
    box(c,-width-30,-176,2*width+60,30,11,'#2168cf',ink,4)
    if(!lit){
      box(c,-width,-143,2*width,129,7,'#a9badb',ink,4)
      for(const x of [-width+5,5])box(c,x,-128,width-10,50,6,'#e9f9ff',ink,3)
      box(c,-2,-138,4,126,2,ink)
    }
    box(c,-width-14,-21,2*width+28,29,6,paint,ink,4)
    text(c,num===list.length?'만석':lit?'탑승!':'잠깐!',0,-5,23,ink,null,2*width-5)
    for(const side of [-1,1])ellipse(c,side*(width+8),-159,8,8,paint,ink,2)
    c.restore()
    const guest=f.pads.find(p=>p.dir)
    for(const pad of f.pads)if(!pad.dir)toy(c,pad.x,pad.y,pad.rad,pad.toy,t)
    const recent=sim.hits.filter(a=>time>=a.time&&time-a.time<.5)
    const distance=p=>{
      const port=f.ports[p.route]
      return Math.hypot(port.x-p.x,port.y-p.y)
    }
    const players=f.pos.slice().sort((a,b)=>distance(b)-distance(a))
    for(const p of players){
      const strike=recent.find(a=>a.i===p.i),k=strike?(time-strike.time)*2:0
      const focus=p===players.at(-1)
      const jump=p.hop*59*u+(strike?.toy==='spring'?Math.sin(k*Math.PI)*61*u:0)
      if(p.hop>.4)for(const side of [-1,1])ellipse(c,p.x+side*r*.33,p.y-jump-r,r*.24,r*.7,'#fff6ed',ink,3*u)
      if(p.dash||strike)for(let i=0;i<3;i++)ellipse(c,p.x+r*(i-1)*.6,p.y+r*(1.1+i*.21),u*(7-i),u*5,'#fff9')
      player(list[p.i],p.x,p.y-jump,r,t,strike?3:p.stumble?2:0,focus,strike?.toy==='banana'?k*tau:0)
    }
    if(guest)visitor(c,guest,u,t,s.reduce)
    if(last&&age<travel){
      const q=clamp(age/travel)
      const x=mix(last.x,door-143*u,q),y=mix(last.y,line-100*u,q)-Math.sin(q*Math.PI)*99*u
      if(last.station){
        c.save();c.strokeStyle='#214a9e';c.lineWidth=9*u
        c.beginPath();c.moveTo(last.x,last.y)
        c.quadraticCurveTo((last.x+door-143*u)/2,(last.y+line-100*u)/2-198*u,door-143*u,line-100*u)
        c.stroke();c.strokeStyle='#8deaff';c.lineWidth=6*u;c.setLineDash([11*u,8*u]);c.stroke();c.restore()
        ellipse(c,x,y,r+15*u,r+15*u,'#54b8ff99','#fff68c',5*u)
      }
      player(list[last.i],x,y,r+13*u*Math.sin(q*Math.PI),t,1,true)
    }
    if(recent.length&&!s.reduce){
      const hit=recent.at(-1)
      pop(c,hit.x,hit.y,hit.toy,(time-hit.time)*2,u)
    }
    c.restore()
    if(num!==sim.boarded){if(num)beep(610+num%7*74,.18,'triangle',.16);sim.boarded=num}
    const area=w-field
    box(c,field+4*u,14*u,area-19*u,h-28*u,24*u,'#fffffff5',ink,4*u)
    text(c,`탑승 ${num} / ${list.length}`,field+area*.49,59*u,34*u,ink,null,area-58*u)
    const rows=Math.min(13,list.length),cols=list.length>13&&area>=315?2:1
    const height=Math.min(67*u,(h-132*u)/rows),cw=(area-46*u)/cols
    for(let j=0;j<Math.min(num,rows*cols);j++){
      const idx=j+Math.max(0,num-rows*cols),x=field+16*u+Math.floor(j/rows)*cw,y=94*u+(j%rows)*height
      box(c,x,y,cw-4*u,height-5*u,9*u,idx===num-1?'#ffdf54':'#edf3ff')
      text(c,(idx+1)+'. '+sim.ranked[idx].name,x+cw/2,y+height*.51,Math.min(height*.61,30*u),ink,null,cw-11)
    }
    const boarding=last&&age<Math.min(.66,travel+.24)
    const note=num===list.length?'전원 탑승 완료!':guest?announce(guest):
      trainLines[f.act]?trainLines[f.act][f.live?1:0]:
      boarding?`${list[last.i].name} · ${num}번째 ${last.station?'직행!':'탑승!'}`:'기차 문이나 아래 직행 발사대로!'
    caption(note,f.live||guest?'#bf3267':ink,field*.5)
  }

  function volcano(c,sim,t,s,kit){
    const {u,w,h,tiles,dw,dh,r,waves,list}=sim
    const {gradient,player,text,beep,caption}=kit
    const wave=waves.findLast(v=>v.start<=t)||waves[0],index=wave.lap
    const p=clamp((t-wave.start)/wave.duration),warning=p>.125,drop=p>=.81
    const locate=s.locating
    c.fillStyle=gradient(c,h,'#842655','#f04a17');c.fillRect(0,0,w,h)
    for(let i=0;i<74;i++){
      const x=(i*173.4)%w,y=(i*251+t*56)%h
      ellipse(c,x,y,u*(11+i%21),u*(4+i%7),'#ffae36a1','#ffce61',u*1.4)
    }
    const countdown=Math.max(1,Math.ceil((.81-p)*4))
    const scale=Math.min(dw/166,dh/120)
    for(const tile of tiles){
      const danger=warning&&!wave.safe.has(tile.id),sink=danger?clamp((p-.81)*8):0
      if(sink>=1)continue
      const shake=danger&&!s.reduce?Math.cos(t*57+tile.id)*2.6*u:0
      c.save();c.translate(tile.x+shake,tile.y+dh*(.055+sink*.6))
      c.scale((1-sink)*scale,(1-sink)*scale)
      const slab='M-76-1L-52-38H52L76-1 52 36H-52Z'
      c.save();c.translate(0,13)
      shape(c,slab,danger?'#96202d':'#3457aa',ink,4)
      c.restore()
      const ice=wave.final&&warning?'#72ffad':wave.twist==='ice'?'#c9fffd':'#67d8ff'
      shape(c,slab,danger?'#ff5a38':ice,danger?'#fff580':'#e0f6ff',4)
      if(danger){
        shape(c,'M-42-35L-24-12 -34 3 -11 33M15-34L2-15 17-1 7 17',null,'#982338',5)
        if(wave.steps.some(a=>a.mid===tile.id)){
          ellipse(c,49,-28,20,20,'#a51337','white',3)
          text(c,countdown+'',49,-26,32,'#fff',null)
        }
      }else{
        shape(c,'M-56-16L-48-29H-18M40 25H50L59 10',null,'#ffffffe0',5)
      }
      c.restore()
    }
    // 점선은 다음 착지 지점이다. 발판의 균열이 커지는 동안 이동 경로를 미리 보여 준다.
    const contested=new Set()
    if(p>.22&&p<.74)for(const a of wave.steps){
      if(a.target===a.mid)continue
      const from=tiles[a.mid],to=tiles[a.target]
      if(!contested.has(a.target)&&wave.steps.some(b=>b!==a&&b.target===a.target)){
        contested.add(a.target)
        const radius=(86+(s.reduce?0:6*Math.sin(t*17)))*scale
        ellipse(c,to.x,to.y,radius,radius*.57,'#fff68350','#fff737',5*scale)
      }
      if(p>=a.land)continue
      c.save();c.setLineDash([8*u,9*u]);c.lineWidth=3*u;c.strokeStyle='#fffade'
      c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();c.restore()
      if(a.toy&&p<a.depart)toy(c,from.x-.99*r,from.y+.35*r,r*.5,a.toy,t)
    }
    for(const a of wave.steps.slice().sort((a,b)=>Number(a.secured)-Number(b.secured))){
      const from=tiles[a.from],via=tiles[a.mid],target=tiles[a.target]
      const first=clamp(p/.275),late=a.reason==='시간 초과'
      const flight=clamp((p-a.depart)/(a.land-a.depart||.001))
      const progress=late?Math.min(.72,flight):flight
      const lift=wave.twist==='frog'?Math.abs(Math.sin(flight*2*Math.PI)):Math.sin(flight*Math.PI)
      const jump=Math.sin(first*Math.PI)+lift*(a.toy==='spring'?1.85:wave.twist==='gum'?1.51:1)
      let x=mix(mix(from.x,via.x,first),target.x,progress)
      let y=mix(mix(from.y,via.y,first),target.y,progress)-r*.45-jump*r*1.02
      if(wave.twist==='ice')x+=Math.sin(flight*Math.PI)*r*1.55
      if(flight>0&&flight<1){
        if(wave.twist==='gum')ellipse(c,x,y,r*1.34,r*1.34,'#f9a1dd70','#ffcef3',4*u)
        if(wave.twist==='sushi'){
          x+=Math.sin(flight*tau)*r*1.6
          ellipse(c,x,y+r*.75,r*1.5,r*.42,'#fff6e0','#ff8545',4*u)
        }
        if(wave.twist==='rocket'){
          for(let j=1;j<5;j++){
            const trail=clamp(flight-j*.065)
            ellipse(c,mix(via.x,target.x,trail),mix(via.y,target.y,trail),r*(.8-j*.13),r*.38,'#b3ff7fa0','#ecffbc',2)
          }
        }
        if(wave.twist==='magnet')toy(c,target.x,target.y-r*1.4,r*.56,'magnet',t)
      }
      const fail=!a.secured&&p>=Math.min(.81,a.land)
      if(!a.secured&&a.reason==='자리 경쟁'&&p>=a.land){
        x+=Math.sign(via.x-target.x||1)*r*clamp((p-a.land)*9)*1.86
        y-=r*Math.sin(clamp((p-a.land)*5)*Math.PI)
      }
      const sink=a.secured?0:clamp((p-.81)*6.6)
      if(sink>=1)continue
      if(fail&&sink>.58&&!s.reduce){pop(c,x,y+54*u,'fall',sink*.5,u*.65);continue}
      const spin=a.toy==='banana'?tau*flight:0
      c.save();c.globalAlpha=1-sink
      player(list[a.i],x,y+sink*r*1.8,r*(1-sink),t,fail?3:jump>.24?2:drop?1:0,drop&&a.secured,spin,!locate)
      if(locate){
        const name=list[a.i].name,fs=Math.min(dw*.22,dh*.28,35*u)
        const bw=Math.min(dw*.94,Math.max(fs*2.7,(name.length+.64)*fs))
        box(c,x-bw/2,y+r*.57,bw,fs*1.33,fs*.47,'#fff7b5',ink,3*u)
        text(c,name,x,y+r*.57+fs*.71,fs,ink,null,bw-8*u)
      }
      c.restore()
    }
    if(locate){
      if(!s.round.reps){
        box(c,w*.5-234*u,8*u,468*u,53*u,25*u,'#451c48f5','#ffffff86',2*u)
        text(c,'내 캐릭터를 찾아보세요!',w/2,36*u,34*u,'#fffba2',null,442*u)
        caption('조금 더 볼 땐 스페이스바로 일시정지','#54224f')
      }
      return
    }
    const left=drop?wave.after:wave.before
    const stage=wave.final?'최후의 발판':({banana:'바나나 대란!',spring:'인간 팝콘!',ice:'꽁꽁 빙판길!',gum:'풍선껌 둥둥!',frog:'개구리 두 번 폴짝!',rocket:'방귀 로켓!',magnet:'다 붙어라! 자석!',sushi:'빙글빙글 회전초밥!'})[wave.twist]||`${index+1} / ${waves.length} 라운드`
    if(!s.round.reps){
      box(c,w*.5-209*u,9*u,418*u,50*u,25*u,'#451c48de','#ffffff86',2*u)
      text(c,stage+'    ·    생존 '+left+s.round.unit,w/2,36*u,28*u,'white',null,384*u)
      caption(drop?(wave.losses.length?'앗! '+wave.losses.length+s.round.unit+' 퐁당!':'전원 무사 통과!'):
        !warning?'다음 발판으로!':wave.final?'초록 발판을 먼저 차지해!':contested.size?'노란 고리는 한 자리! 먼저 착지해!   '+countdown:'빨간 발판이 무너져요!   '+countdown,'#54224f')
      if(drop&&sim.bell!==index){sim.bell=index;beep(430,.26,'triangle',.14,0,95)}
      if(warning&&!drop&&countdown!==sim.countdown){sim.countdown=countdown;beep(580-countdown*95,.07)}
    }
  }
  function draw(c,sim,t,s,tools,replay){
    const {text,actor,teamRun}=tools,{w,h}=sim
    const u=sim.u||1
    function caption(msg,color=ink,mid=w*.5){
      if(s.round.reps)return
      const width=Math.min(mid*1.88,Math.max(220,msg.length*31+80)*u)
      box(c,mid-width/2,h-61*u,width,54*u,26*u,color,'white',2*u)
      text(c,msg,mid,h-32*u,31*u,'white',null,width-30*u)
    }
    function player(p,x,y,r,at,mood,focus,spin=0,tag=true){
      const right=sim.field||w,bottom=sim.game==='marble'?Infinity:h-62*u
      if(s.reduce)spin=0
      if(s.round.squads)teamRun(c,s.round.squads[p.id],p,x,y,r,at,mood,focus,spin,right,bottom,tag)
      else actor(c,p,x,y,r,at,mood,tag,focus,'',spin,right,bottom)
    }
    const kit={...tools,player,caption,streaks,pop,toy}
    const cue=sim.game==='train'?sim.hits.findLast(a=>a.time<=t/sim.seconds*(sim.frames.at(-1).time+sim.travel)):
      sim.game==='crown'?sim.hits.findLast(a=>a.t<=t):null
    if(!replay&&!s.round.reps&&cue&&cue!==sim.cue&&t-(sim.soundTime??-1)>.24){
      sim.cue=cue;sim.soundTime=t
      if(cue.toy==='spring')tools.beep(250,.25,'sine',.09,0,920)
      else if(cue.toy==='banana')tools.beep(770,.26,'triangle',.07,0,110)
      else{tools.beep(430,.08,'triangle',.1,0,250);tools.beep(375,.1,'triangle',.08,.085,175)}
    }
    if(sim.game==='train')platform(c,sim,t,s,kit)
    if(sim.game==='crown')chaseView(c,sim,t,s,kit,replay)
    if(sim.game==='lava')volcano(c,sim,t,s,kit)
    if(sim.game==='marble')PartyEvents.draw(c,sim,t,s,kit)
  }
  window.PartyScenes={draw}
})()
