'use strict';

let bridges = [];
let obstacles = [];
let locks = [];
let rockfalls = [];

function drawZoneScenery(view) {
  if(stage.zone==='snow') {
    ctx.globalAlpha=.11;
    rect(0,0,W,H,'#a7b9c5');
    ctx.globalAlpha=1;
    for(let i=0;i<88;i++) {
      const x=((i*97.7+sceneryTime*(17+i%9)-view*.47)%510+510)%510-15;
      const y=(i*49+sceneryTime*(16+i%7*5))%H;
      rect(x,y,1+i%3,1+i%2,i%5?'#e3f5f5b8':'#fffdf1');
    }
  }
  if(stage.zone==='heat'||stage.zone==='hangar'||stage.zone==='brood') {
    for(let i=Math.floor(view*.72/116)-1;i*116<view*.72+W+116;i++) {
      const x=i*116-view*.72;
      if(stage.zone==='brood') {
        poly('#482c42b8',[[x-37,0],[x+73,0],[x+51,31],[x+25,59],[x+15,119],[x,96],[x-14,51]]);
        for(let j=0;j<7;j++)rect(x+9+j*5,20+j*6,4,2,'#b267737c');
      } else {
        rect(x-10,46,17,168,'#283943cc');rect(x-7,47,3,167,'#6d736d');
        line('#425567',7,x,64,x+110,118);line('#85928b89',1,x,62,x+110,116);
        if(stage.zone==='heat')rect(x+5,105,3,32,'#eb936dc1');
      }
    }
  }
}

function drawTimedHazard(x,width,type,phase,view) {
  const [left,top,w,h]=hazardBounds(x,width,type);
  const dx=left-view;
  if(type==='fork') {
    const length=phase==='active'?h:phase==='warning'?24:11;
    rect(dx-2,top-3,w+4,5,'#53616f');
    for(let i=1;i<w;i+=6) {
      rect(dx+i,top,3,length,'#b8c5cb');
      poly('#e1dacf',[[dx+i,top+length],[dx+i+3,top+length],[dx+i+1,top+length+4]]);
    }
    if(phase!=='idle')rect(dx,top-4,w,2,'#ffaf76');
    return;
  }
  const side=type==='flameSide', up=type==='flameUp';
  const nozzleX=side?dx+w-5:dx, nozzleY=up?top+h-3:top;
  rect(nozzleX-2,nozzleY-2,side?7:w+4,side?h+4:6,'#5e4c46');
  if(phase==='idle')return;
  if(phase==='warning'){rect(nozzleX,nozzleY,side?5:w,side?h:4,'#f9bc73');return;}
  const ripple=Math.sin(elapsed*31+x)*4;
  if(side) {
    poly('#d45139',[[dx+w,top],[dx+w,top+h],[dx+9,top+h-3],[dx,top+12],[dx+8,top+4]]);
    poly('#ffd089',[[dx+w,top+4],[dx+w,top+h-4],[dx+8,top+h/2+ripple]]);
  } else {
    const a=up?top+h:top,b=up?top:top+h;
    poly('#d45139',[[dx,a],[dx+w,a],[dx+w-3,b+(up?7:-7)],[dx+w*.5,b],[dx+4,b+(up?8:-8)]]);
    poly('#ffd089',[[dx+4,a],[dx+w-5,a],[dx+w/2+ripple,b+(up?9:-9)]]);
  }
}

function resetEncounters() {
  bridges = (stage.bridges ?? []).map(([from,to,y]) => ({from,to,y,age:null}));
  obstacles = (stage.obstacles ?? []).map(([x,role],id) => ({x,y:floorAt(x)-(role==='nest'?74:12),role,hp:role==='nest'?5:3,fire:iPhase(id),flash:0}));
  locks = (stage.challenges ?? []).map(([x,role],id) => ({x,origin:x,y:floorAt(x)-(role==='tank'?23:52),role,hp:role==='tank'?15:13,
    maxHp:role==='tank'?15:13,fire:.7,age:0,flash:0,id}));
  rockfalls = (stage.rockfalls ?? []).map(([x,y],id)=>({x,y,fire:2.2+iPhase(id)}));
}

function iPhase(index) { return (index % 5) * .47; }

function bridgeTop(x) {
  return bridges.find(bridge => x >= bridge.from && x < bridge.to &&
    (bridge.age === null || bridge.age < .48 + Math.floor((x-bridge.from)/12) * .105));
}

function routeStop() { return locks.find(lock=>lock.hp>0); }

function makeFoe(x, type, y, hp=2) {
  return {x,y,type,hp,baseX:x,baseY:y,age:0,flash:0,fire:.9,face:-1};
}

function arcShot(x,y,vx,vy,split=false) {
  return enemyShot(x,y,0,0,{vx,vy,gravity:195,fuse:split?1.03:1.42,split,
    kind:split?'mortar':'grenade',color:'#ffba77'});
}

function splitShot(shot) {
  if (!shot.split) return;
  for (const angle of [Math.PI*.17,Math.PI*.5,Math.PI*.83]) {
    enemyShot(shot.x,shot.y,angle,117,{kind:'shard',color:'#ffb084'});
  }
  spark(shot.x,shot.y,'#ffc17d',9,79);
}

function coveredFoe(foe) {
  return ['turret','sniper','snowhide'].includes(foe.type) && (foe.age+.3)%2.8<1.30;
}

function specialFoe(e,p,dt) {
  if (e.type==='floater') {
    e.x += Math.sign(p.x-e.x)*34*dt;
    e.y += clamp(p.y-28-e.y,-52,52)*dt + Math.sin(e.age*5)*16*dt;
  } else if (e.type==='crawler' || e.type==='roller') {
    const dir=e.type==='roller' ? Math.cos(e.age*1.27) : Math.sign(p.x-e.x);
    const x=e.x+dir*(e.type==='roller'?92:129)*dt;
    const floor=floorAt(x);
    if(e.type==='roller') e.x=clamp(x,46,W-46);
    else if(floor<H) { e.x=x; e.y=floor-5; }
  } else if (['gunner','grenadier','diver','sniper','snowhide'].includes(e.type) && e.fire<=0 && !coveredFoe(e)) {
    e.fire=e.type==='gunner'?2.95:2.2;
    if(e.type==='grenadier'||e.type==='diver') arcShot(e.x,e.y,clamp((p.x-e.x)*.8,-145,145),-110,e.type==='diver');
    else enemyShot(e.x,e.y,Math.atan2(p.y-16-e.y,p.x-e.x),108);
  }
}

function updateRouteEncounters(dt,active) {
  for (const bridge of bridges) {
    if (bridge.age===null && active.some(p=>p.ground&&p.x>=bridge.from&&p.x<bridge.to&&Math.abs(p.y-bridge.y)<2)) bridge.age=0;
    if(bridge.age===null)continue;
    const before=Math.floor((bridge.age-.48)/.105);
    bridge.age+=dt;
    const after=Math.floor((bridge.age-.48)/.105);
    const x=bridge.from+after*12;
    if(after>=0&&after!==before&&x<bridge.to) { spark(x+5,bridge.y+3,'#ffbb77',12,103); tone(98,.11,'sawtooth',45,.025); }
  }
  if(!active.length||boss.active)return;
  const gate=routeStop();
  if(gate&&gate.x<camera+W-24) {
    gate.age+=dt;gate.fire-=dt;gate.flash-=dt;
    if(gate.role==='tank'&&gate.fire>.9&&gate.x>gate.origin-72&&active.every(p=>p.x<gate.x-58)&&floorAt(gate.x-25)<H) {
      gate.x-=31*dt;gate.y=floorAt(gate.x)-23;
    }
    if(gate.fire<0) {
      const p=nearest(gate.x,active);
      if(gate.role==='tank') {
        for(const y of [-3,6,14])enemyShot(gate.x-24,gate.y+y,Math.PI,122);
        gate.fire=2.2;
      } else {
        enemies.push(makeFoe(gate.x-21,'floater',gate.y+3));gate.fire=2.55;
      }
    }
  }
  for(const o of obstacles) {
    if(o.hp<=0||o.x<camera-35||o.x>camera+W+22)continue;
    o.fire-=dt;o.flash-=dt;
    if(o.role==='spike') {
      const height=13+Math.max(0,Math.sin(elapsed*2.7+o.x))*37;
      o.y=floorAt(o.x)-height/2;
      for(const p of active)if(pilotHit(p,o.x,o.y,7,height/2))losePilot(p);
    } else if(o.fire<=0) {
      enemies.push(makeFoe(o.x-7,'floater',o.y+8));o.fire=3.4;
    }
  }
  for(const item of rockfalls) {
    if(item.y<cameraY-21||item.y>cameraY+176)continue;
    item.fire-=dt;
    if(item.fire<=0){enemyShot(item.x,item.y,Math.PI/2,61,{gravity:153,kind:'rock',color:'#b9aa8a'});item.fire=4.4;}
  }
  const carts=rails.filter(r=>r.kind==='cart'&&r.hp>0);
  if(carts.length===2 && Math.abs(carts[0].x-carts[1].x)<75) {
    const [a,b]=[...carts].sort((a,b)=>a.x-b.x);
    for(const p of active) if(p.x>a.x+a.width*.75&&p.x<b.x+12&&p.y>a.y+5)losePilot(p);
  }
}

function activateBattle() {
  const x=stage.width-105;
  const y=floorAt(x);
  const part=(role,x,y,hp)=>({role,x,y,hp,maxHp:hp,flash:0,fire:1.35+iPhase(hp)});
  switch(stage.encounter) {
    case 'rampart': return [part('lookout',x-38,y-82,4),part('mortar',x+9,y-70,6),part('mortar',x-9,y-37,6),part('core',x-20,y-13,14)];
    case 'idol': return [part('arm',98,stage.summit-65,9),part('arm',381,stage.summit-65,9),part('core',239,stage.summit-103,20)];
    case 'switch': return [part('mortar',x-55,y-42,7),part('mortar',x+31,y-61,7),part('switch',x-5,y-75,17)];
    case 'heart': return [part('sac',x-51,y-11,7),part('sac',x+45,y-11,7),part('sac',x-52,y-88,7),part('sac',x+47,y-88,7),part('heart',x,y-41,36)];
    case 'carrier': return [part('carrier',x,y-68,40)];
    case 'discs': return [part('walker',x,y-27,39)];
    default: return [];
  }
}

function updateBattle(dt,active) {
  const parts=boss.parts;
  for(const part of parts) {
    if(part.hp<=0)continue;
    const p=nearest(part.x,active);
    const angle=Math.atan2(p.y-11-part.y,p.x-part.x);
    const side=Math.sign(p.x-part.x)||-1;
    part.flash-=dt;part.fire-=dt;
    if(part.role==='carrier'||part.role==='walker') {
      part.x=stage.width-174+Math.sin(boss.age*(part.role==='carrier'?1.17:.8))*111;
      part.y=part.role==='carrier'?139+Math.sin(boss.age*1.85)*29:floorAt(part.x)-26;
      if(pilotHit(p,part.x,part.y,part.role==='carrier'?25:17,14))losePilot(p);
    }
    if(part.fire>0)continue;
    switch(part.role) {
      case 'lookout': enemyShot(part.x,part.y,angle,141);part.fire=1.42;break;
      case 'mortar': arcShot(part.x,part.y,clamp((p.x-part.x)*.72,-157,157),-82,stage.encounter==='switch');part.fire=2.8;break;
      case 'arm': enemyShot(part.x,part.y,angle,100,{kind:'orb',intercept:true,color:'#ff936c'});part.fire=4.8;break;
      case 'core':
        if(stage.encounter==='idol')for(const offset of [-.34,0,.34])enemyShot(part.x,part.y,angle+offset,105,{kind:'orb',intercept:true});
        part.fire=3.65;break;
      case 'switch':
        if(enemies.filter(e=>e.hp>0).length<6)enemies.push(makeFoe(part.x-12,'crawler',floorAt(part.x)-5));part.fire=2.8;break;
      case 'sac':
        if(enemies.filter(e=>e.hp>0).length<8)enemies.push(makeFoe(part.x,'hatchling',part.y,1));part.fire=3.4;break;
      case 'carrier':
        if(enemies.filter(e=>e.hp>0).length<5) for(const offset of [-25,25])enemies.push(makeFoe(part.x+offset,'floater',part.y+8));part.fire=3.1;break;
      case 'walker':
        for(const delay of [0,.22,.44])enemyShot(part.x+side*(24+delay*42),floorAt(part.x)-6,side>0?0:Math.PI,143-delay*77,{kind:'disc',color:'#ffbc79'});
        part.fire=2.8;break;
    }
  }
}

function strikeBattle(shot) {
  const parts=boss.parts;
  for(const part of parts) {
    if(shot.life<=0)break;
    if(stage.encounter==='idol'&&part.role==='core'&&parts.some(p=>p.role==='arm'&&p.hp>0))continue;
    if(!hitTarget(shot,part,part.role==='heart'||part.role==='carrier'?26:15,part.role==='walker'?25:13))continue;
    if(part.hp<=0)spark(part.x,part.y,'#ffb66b',23,106);
  }
  const key=parts.find(p=>['core','switch','heart','carrier','walker'].includes(p.role));
  ui.bossBar.style.width=`${Math.max(0,key.hp/key.maxHp*100)}%`;
  if(key.hp>0)return;
  boss.hp=0;
  score+=1800+stageIndex*250;
  parts.forEach(p=>spark(p.x,p.y,'#ffc88d',30,128));
  completeStage();
}

function drawRouteEncounters(view) {
  for(const {from,to,y} of bridges) {
    for(let x=from;x<to;x+=12)if(bridgeTop(x)) {
      rect(x-view,y,Math.min(12,to-x),3,'#bcc5b7');rect(x-view,y+3,Math.min(12,to-x),7,'#46565a');
      line('#a07a56',1,x-view,y+9,x-view+Math.min(11,to-x),y+4);
    }
  }
  for(const item of [...obstacles,...locks.filter(l=>l===routeStop())]) {
    if(item.hp<=0||item.x<view-40||item.x>view+W+44)continue;
    drawMechanism(item,view);
  }
  for(const {x,y,fire} of rockfalls)if(y>cameraY-15&&y<cameraY+H){rect(x-11,y-7,22,13,'#27323c');rect(x-7,y-5,14,7,fire<.65?'#a58762':'#111b22');}
}

function drawMechanism(item,view) {
  const x=item.x-view,y=item.y;
  const hit=item.flash>0;
  if(item.role==='tank') {
    const shell=hit?'#fff0b1':item.hp>8?'#bcac70':'#c56d52';
    poly(shell,[[x-34,y+9],[x-32,y-3],[x-13,y-15],[x+22,y-15],[x+34,y+6],[x+27,y+13],[x-27,y+13]]);
    rect(x-38,y-5,34,5,'#53596a');rect(x-25,y+10,52,11,'#293640');
    for(let i=-23;i<25;i+=9)rect(x+i,y+13,5,4,'#8b9395');
    rect(x-10,y-9,7,4,'#ffde91'); return;
  }
  if(item.role==='spike') {
    const floor=floorAt(item.x);
    rect(x-8,y,16,floor-y,'#58626e');
    for(let i=-8;i<8;i+=5)poly(hit?'#fff4c5':'#b3bdc8',[[x+i,y],[x+i+3,y-7],[x+i+5,y]]);
    return;
  }
  if(item.role==='carrier') {
    poly('#293842',[[x-33,y],[x-20,y-7],[x-12,y-16],[x+15,y-16],[x+24,y-7],[x+34,y],[x+24,y+9],[x-25,y+9]]);
    poly(hit?'#fff2c2':'#79a7b5',[[x-29,y],[x-17,y-6],[x-10,y-13],[x+14,y-13],[x+21,y-6],[x+31,y],[x+23,y+4],[x-22,y+4]]);
    rect(x-11,y-9,22,7,'#263e56');rect(x-8,y-8,16,2,'#a9ede9');
    for(const lamp of [-20,-9,2,13,23])rect(x+lamp,y+6,4,2,lamp%2?'#d7eed5':'#ffc886');
    return;
  }
  if(item.role==='walker') {
    const shell=hit?'#fff2c8':item.hp>25?'#426f9b':item.hp>12?'#845780':'#aa4f52';
    const stride=Math.sin(boss.age*5.1)*7;
    for(const side of [-1,1]) {
      line('#2b3545',9,x+side*9,y+8,x+side*(13+stride),y+22);
      line(shell,4,x+side*9,y+10,x+side*(13+stride),y+21);
      rect(x+side*(13+stride)-6,y+21,13,5,'#24323e');
    }
    poly(shell,[[x-20,y-11],[x-11,y-21],[x+11,y-21],[x+20,y-11],[x+16,y+12],[x-15,y+12]]);
    rect(x-12,y-17,23,6,'#30384c');rect(x-7,y-16,14,2,'#f8c292');
    rect(x-21,y-7,8,15,'#bbc3ad');rect(x+13,y-7,8,15,'#bbc3ad');
    rect(x-4,y-1,8,9,'#ced2c1');return;
  }
  if(['maw','nest','sac','heart','floater','hatchling','crawler'].includes(item.role)) {
    const w=item.role==='heart'?33:item.role==='maw'?27:item.role==='crawler'||item.role==='hatchling'?13:18;
    const h=item.role==='heart'?33:item.role==='crawler'||item.role==='hatchling'?6:item.role==='floater'?12:17;
    if(item.role==='maw') {
      const floor=floorAt(item.x);
      poly('#482e48',[[x-24,y-74],[x+17,y-72],[x+24,y+4],[x+12,floor],[x-16,floor],[x-22,y+6]]);
      for(let n=0;n<6;n++)line('#714250',3,x-14,y-59+n*15,x+17,y-49+n*15);
    }
    poly('#352637',[[x-w,y],[x-w*.72,y-h*.75],[x-w*.19,y-h],[x+w*.65,y-h*.73],[x+w,y-h*.15],[x+w*.73,y+h*.64],[x,y+h],[x-w*.65,y+h*.57]]);
    poly(hit?'#ffe9b4':'#9c526e',[[x-w*.78,y],[x-w*.43,y-h*.64],[x+w*.37,y-h*.61],[x+w*.69,y-h*.05],[x+w*.41,y+h*.55],[x-w*.46,y+h*.52]]);
    line('#e89088',2,x-w*.38,y-h*.42,x+w*.43,y-h*.3);
    rect(x-6,y-3,12,6,item.role==='heart'?'#ffc7a3':'#322135');
    return;
  }
  const w=17;
  const h=14;
  poly('#2a3646',[[x-w,y],[x-w+6,y-h],[x+w-8,y-h],[x+w,y],[x+w-6,y+h],[x-w+5,y+h]]);
  rect(x-w+7,y-h+4,2*w-14,2*h-8,hit?'#ffe4ae':'#607e83');
  rect(x-7,y-6,14,12,['core','switch','arm'].includes(item.role)?'#ffb46c':'#bed0c8');
  rect(x-2,y-3,4,6,'#fff0b2');
  if(item.role==='switch')rect(x-6,y-1,12,2,'#fff0b2');
}

function drawBattle(view) {
  const parts=boss.parts;
  if(['rampart','switch','idol'].includes(stage.encounter)) {
    const low=Math.max(...parts.map(p=>p.y));
    const high=Math.min(...parts.map(p=>p.y));
    const left=Math.min(...parts.map(p=>p.x))-26-view;
    const right=Math.max(...parts.map(p=>p.x))+26-view;
    if(stage.encounter==='idol') {
      const x=(left+right)/2;
      poly('#695a4b',[[x-116,low+17],[x-80,high],[x-26,high-23],[x+29,high-23],[x+82,high],[x+117,low+17]]);
      poly('#9d815a',[[x-59,high-3],[x-35,high-33],[x+35,high-33],[x+62,high-2],[x+39,low+16],[x-39,low+16]]);
      line('#d0ab6f',3,x-29,high-28,x+31,high-28);
      for(const side of [-1,1])line('#ba9c68',8,x+side*39,high+9,x+side*124,low-3);
    } else {
      rect(left,high-20,right-left,low-high+38,'#263746');
      for(let y=high-17;y<low+16;y+=15)line('#4b5761',1,left+4,y,right-4,y);
    }
  }
  for(const item of parts)if(item.hp>0)drawMechanism(item,view);
}
