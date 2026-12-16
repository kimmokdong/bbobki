/* 모든 아이콘과 말랑이의 표정은 오프라인에서도 같은 모습으로 그린다. */
(() => {
  const paths={
    school:'M2 21h20M4 21V10l8-5 8 5v11M12 5V1h5l-1 2h-4M10 21v-6h4v6M7 12h.1M17 12h.1',
    down:'M6 9l6 6 6-6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
    exit:'M6 6l12 12M6 18L18 6',history:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2',
    full:'M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5',
    mute:'M11 4L6 9H3v6h3l5 5zM16 9l6 6m0-6l-6 6',volume:'M11 4L6 9H3v6h3l5 5zM15 8q4 4 0 8M18 5q7 7 0 14',
    note:'M9 18V5l11-2v13M9 8l11-2M9 18a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 16a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
    user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4.5 21v-2a7.5 6 0 0 1 15 0v2z',
    team:'M12 8a3.6 3.6 0 1 1-7.2 0A3.6 3.6 0 1 1 12 8M2 20v-1a6.5 5.2 0 0 1 13 0v1zM16 5a3.5 3.5 0 0 1 0 7M17.5 14q5 1 4.5 6h-3',
    check:'M4 12l5 5 11-11',edit:'M15 5l4 4M4 20l5-1 12-12q1-1-1-3t-3-1L5 15z',
    play:'M6 4q0-2 2-1l13 8q1 1 0 2L8 21q-2 1-2-1z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    dice:'M7 2h10q5 0 5 5v10q0 5-5 5H7q-5 0-5-5V7q0-5 5-5M7 7h.2M17 17h.2M12 12h.2M7 17h.2M17 7h.2',
    back:'M3 12h18M10 5l-7 7 7 7',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3l-2 1.5v.7M12 17h.1',
    home:'M2 11L12 2l10 9M5 9v12h5v-6h4v6h5V9',reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
    list:'M4 5h.1M4 12h.1M4 19h.1M9 5h11M9 12h11M9 19h11',
    star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'
  }
  function icon(k,size=22){
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${['play','pause','star'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
  }
  const colors=['#ff4150','#ffbf19','#27dbaa','#ad73ff','#39b2ff','#ff7baa','#ffdc18','#6889ff','#ff6352','#81dc49','#ec6fdf','#ff9134']
  const TAU=2*Math.PI
  function ellipse(c,x,y,w,h,fill,edge='',l=2,a=0) {
    c.beginPath();c.ellipse(x,y,w,h,a,0,TAU)
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=l;c.strokeStyle=edge;c.stroke()}
  }
  function box(c,x,y,w,h,r,fill,edge='',l=2) {
    c.beginPath();c.roundRect(x,y,w,h,r)
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=l;c.strokeStyle=edge;c.stroke()}
  }
  function shape(c,d,fill,edge='',l=2){
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke(p)}
  }
  const ink='#281c41'
  function crown(c,x,y,s=1,angle=-.15) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);c.lineJoin='round'
    shape(c,'M-28 10L-38-23 -14-8 0-34 15-8 38-23 28 10Q0 5-28 10Z','#ffcd16','#783209',4)
    shape(c,'M-28 10 Q0 5 28 10 L27 16 Q0 12-27 16Z','#ff9213','#783209',3)
    shape(c,'M-28-10L-20 4-25 4Z M-10 1L0-22 -4 0Z','#fffab6')
    for(const [a,b] of [[-38,-23],[0,-34],[38,-23]])ellipse(c,a,b,5,5,'#fff278','#803700',3)
    shape(c,'M0-12L7-5 0 3 -7-5Z','#fa3165','#8f302a',2);c.restore()
  }
  function jelly(c,k,mood=0,step=0) {
    const col=colors[k%colors.length], style=k%8
    const line=ink, shadow='#74145b38'
    c.lineCap=c.lineJoin='round'
    const bean=(x,y,w,h,a=0,fill=col)=>ellipse(c,x,y,w,h,fill,line,3.2,a)
    if(style===5||style===3){
      for(const side of [-1,1]){
        bean(50+side*20,style===5?23:30,10,style===5?20:11,side*.36)
        ellipse(c,50+side*20,23,5,style===5?13:5,'#ffe4db','','',side*.36)
      }
    }
    for(const side of [-1,1]){
      bean(50+side*(18+Math.abs(step)*5),84+step*side*4,10,8,side*.3)
      bean(50+side*37,63+step*side*10,9,12,side*step*.8)
    }
    const grad=c.createRadialGradient(34,25,5,48,42,57)
    grad.addColorStop(0,'#fff');grad.addColorStop(.19,col+'a8');grad.addColorStop(.56,col);grad.addColorStop(.8,col);grad.addColorStop(1,'#fff')
    const body='M50 18C73 18 88 38 89 61C90 81 75 88 50 88C24 88 10 80 11 60C12 38 27 18 50 18Z'
    shape(c,body,col);shape(c,body,grad,line,3.5)
    shape(c,'M14 62Q45 92 86 60Q86 86 50 86T14 62',shadow)
    ellipse(c,30,34,10,4,'#ffffffed','',0,-.65)
    ellipse(c,74,38,4,2.3,'#ffffffca','',0,.56)
    if(style===0||style===6){
      shape(c,'M49 20Q45 10 51 5','',line,4)
      shape(c,'M49 14Q25 17 26 3Q44 0 49 14Z','#78db50',line,2.8)
      if(style===6)shape(c,'M50 15Q72 20 75 5Q55 2 50 15Z','#5abe54',line,2.8)
    }
    if(style===4)shape(c,'M41 20Q62 22 82 30L88 24L76 21Q61-3 41 20Z','#437bff',line,3)
    if(style===7){
      shape(c,'M66 23Q47 2 48 17T66 23Q86 29 84 15T66 23Z','#ff4c77',line,3)
      ellipse(c,66,21,5,5,'#ff94a2',line)
    }
    for(const side of [-1,1]){
      const x=50+side*15
      ellipse(c,50+side*24,65,6,3.5,'#ff5979ac')
      if(mood===1||(!mood&&k%5===1))shape(c,`M${x-5} 55q5-10 10 0`,'',line,4)
      else if(mood===3)shape(c,`M${x+side*5} 48l${-9*side} 5 ${9*side} 5`,'',line,4)
      else {
        if(mood===2)ellipse(c,x,53,9,11,'white',line,2.8)
        ellipse(c,x,54,mood===2?3.5:4.1,5.6,line)
        ellipse(c,x-1,51,1.4,1.4,'white')
      }
      if(style===2)ellipse(c,x,54,12,12,'#ffffff28',line,3)
    }
    if(style===2)box(c,47,53,6,3,1,line)
    if(mood===2||mood===3)ellipse(c,50,70,7,8,'#a62e4e',line,3)
    else if(mood===1||k%3!==0) {
      shape(c,'M40 62Q50 66 60 62Q58 77 50 77T40 62Z','#581546',line,2.5)
      ellipse(c,50,73,5.7,3,'#ff7594')
    } else shape(c,'M43 64Q50 74 57 64','',line,3.6)
  }
  const sprites=new Map(), urls=new Map()
  function sprite(k,m=0,step=0){
    k=(Number(k)||0)%120
    const key=k+'-'+m+'-'+step
    if(!sprites.has(key)){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=160
      const c=canvas.getContext('2d');c.scale(1.6,1.6)
      jelly(c,k,m,step)
      sprites.set(key,canvas)
    }
    return sprites.get(key)
  }
  function avatar(k){
    if(!urls.has(k))urls.set(k,sprite(k).toDataURL())
    return `<img class="avatar" src="${urls.get(k)}" alt="">`
  }
  function sky(){
    let s=`<svg width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">`
    for(const [x,y,z] of [[40,207,1],[1365,153,1.15],[303,120,.5],[980,61,.4],[749,232,.8],[41,581,1.1],[1386,450,.96],[610,680,2]]){
      s+=`<path transform="translate(${x} ${y}) scale(${z})" d="M-144 22Q-168-24-92-28C-88-100 0-119 32-56Q88-74 99-21Q160-22 151 16Q146 32 122 32H-110Z" fill="white" opacity=".68"/>`
    }
    s+='<path fill="#86dca3" d="M0 686Q120 716 290 800Q770 641 980 810Q1250 690 1440 664V910H0Z"/><path fill="#acf078" d="M0 721Q740 890 1440 728V915H0Z"/><path fill="#7eda74" d="M0 824Q355 752 715 842T1440 797V910H0Z"/>'
    for(let i=0;i<70;i++){
      const x=(i*467)%1440,y=(i*37+19)%880
      s+=`<g transform="translate(${x} ${y}) rotate(${i*51})" fill="${['#ffffff','#ffe85f','#ffa09a','#ffffff'][i%4]}"><path d="${i%3?'M-4-10Q0-4-5 6L1 8Q6-1 2-10Z':'M-12 0Q0 0 0-15Q0 0 12 0Q0 0 0 15Q0 0-12 0'}"/></g>`
    }
    document.getElementById('sky').innerHTML=s+'</svg>'
  }
  window.PartyArt={icon,colors,ellipse,box,shape,crown,sprite,avatar,sky}
})()
