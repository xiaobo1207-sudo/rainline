'use strict';

const CORRIDOR_FLOOR = 227;
const BREACH_TIME = .74;
const corridorLane = lane => 240 + lane * 57;
let corridor;

function loadRoom(index) {
  const {cores,guards,pattern,supply:reward}=stage.rooms[index];
  const finale = index === stage.rooms.length - 1;
  corridor = {
    index, pattern, finale, open: false, advance: 0, time: 0, timer: 1.55, volley: 0, rounds: [],
    breachAge: null, fragments: [], bossPhase: finale?1:0, reinforcements:6.5,
    supply: reward ? { x: corridorLane(reward[0]), kind: reward[1] } : null,
    locks: cores.map(([lane,stance,hp,shield=0,kind]) => ({ x:corridorLane(lane),stance,hp,shield,kind,flash:0,lock:true })),
    guards: guards.map(([lane,stance,hatch=0],i)=>({x:corridorLane(lane),stance,hp:stageIndex===1?3:4,shield:0,flash:0,hatch,phase:i*.53}))
  };
  if (finale) {
    boss.active = true;
    boss.x = W / 2;
    boss.drives = stage.encounter==='mirrors' ? [-1,1].map(side=>({side,x:W/2+side*64,hp:Math.ceil(stage.hp/2),flash:0,solid:false})) : null;
    ui.bossHealth.hidden = false;
    ui.bossBar.style.width = '100%';
    ui.bossName.textContent = `${stage.boss} · 封锁矩阵`;
  }
  if (index > 0) say(finale ? stage.boss : `闸室 ${index + 1} / ${stage.rooms.length}`, 1.5);
  updateProgress(index / stage.rooms.length);
}

function spawnInCorridor(index, weapon, boosted) {
  return pilot(index, teamSize === 1 ? W / 2 : W / 2 + (index ? 49 : -49), CORRIDOR_FLOOR, weapon, boosted);
}

function updateCorridorPilot(p, dt) {
  if (p.out) return;
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) respawn(p);
    return;
  }
  const keys = bindings[p.index];
  const direction = p.stun>0 ? 0 : Number(held.has(keys.right)) - Number(held.has(keys.left));
  p.cooldown -= dt;
  p.immune -= dt;
  p.shield -= dt;
  p.stun -= dt;
  p.flash -= dt;
  p.prone = p.ground && p.stun<=0 && held.has(keys.down);
  p.vx = direction * (p.prone ? 62 : 159);
  p.x = clamp(p.x + p.vx * dt, 77, W - 77);
  p.stride += Math.abs(p.vx) * dt;
  if (direction) p.face = direction;
  if (p.ground && p.stun<=0 && pressed.has(keys.jump)) {
    jump(p, -229, p.face);
  }
  p.vy += dt * 790;
  p.y = Math.min(CORRIDOR_FLOOR, p.y + p.vy * dt);
  p.ground = p.y === CORRIDOR_FLOOR;
  if (p.ground) p.vy = 0;
  advanceFlip(p, dt);
  if ((corridor.breachAge !== null && corridor.bossPhase!==2) || p.stun>0 || p.cooldown > 0 || (!held.has(keys.fire) && !pressed.has(keys.fire))) return;
  fireWeapon(p, ({ offset, kind, side, speed, color, damage }) => {
    corridor.rounds.push({ x: p.x, targetX: p.x + offset * 150, rate: speed / 109, progress: 0,
      kind, side, color, damage, stance:p.prone?'low':p.y<CORRIDOR_FLOOR-13?'high':'mid',
      muzzleHeight: CORRIDOR_FLOOR - p.y + (p.prone ? 6 : 16) });
  });
}

function targetY(stance,lock) {
  return stance==='low'?146:stance==='high'?86:lock?110:123;
}

function guardOpen(target) { return !target.hatch||(corridor.time+target.phase)%2.75>1.12; }

function stopCorridorShot(round) {
  for(const threat of corridor.rounds) {
    if(!threat.intercept||threat.progress<0||threat.progress>=1||Math.abs(threat.progress+round.progress-1)>.10)continue;
    const x=threat.x+(threat.targetX-threat.x)*threat.progress;
    if(Math.abs(corridorShotX(round,round.progress)-x)>22)continue;
    spark(projectLane(x,.7),154,'#ffcf8d',12,58);
    threat.progress=2;threat.intercepted=true;
    round.progress=2;
    return true;
  }
  return false;
}

function corridorTargets() {
  return [...corridor.guards, ...corridor.locks].filter(target => target.hp > 0);
}

function updateCorridorRounds(dt, active) {
  for (const round of corridor.rounds) {
    if(round.intercepted)continue;
    if(round.track&&round.progress>.36&&round.progress<.77&&active.length) {
      const p=nearest(round.targetX,active);
      round.targetX+=clamp(p.x-round.targetX,-60,60)*dt*2.4;
    }
    round.progress += dt * (round.hostile ? round.rate ?? .91 + stageIndex * .04 : round.rate ?? 3.1);
    if(!round.hostile&&round.progress<1&&stopCorridorShot(round)) continue;
    if (round.progress < 1) continue;
    if (round.hostile) {
      for (const p of active) {
        const dodged = round.low ? p.y < CORRIDOR_FLOOR - 12 : !round.intercept && !round.grid && p.prone;
        if (dodged || Math.abs(p.x - round.targetX) >= (round.intercept?20:15))continue;
        if(round.grid){if(p.shield<=0){p.stun=.9;spark(p.x,p.y-9,'#a3edec',12);say('电网干扰 · 短暂僵直',.9);}}
        else losePilot(p);
      }
      if (state !== 'playing') break;
      continue;
    }
    const hitX = corridorShotX(round, 1);
    const targets = corridorTargets().filter(item => Math.abs(item.x - hitX) < 23 && (!round.stance||item.stance===round.stance));
    const hits = round.kind === 'pierce' ? targets : targets.slice(0, 1);
    for (const target of hits) {
      if(!guardOpen(target))continue;
      if(target.shield>0) target.shield=Math.max(0,target.shield-round.damage);
      else target.hp -= round.damage;
      target.flash = .13;
      const impact = projectLane(target.x, target.lock ? .59 : .62);
      spark(impact,targetY(target.stance,target.lock),target.hp<=0?'#ffc87e':'#fff6c7',target.hp<=0?12:4,target.hp<=0?86:46);
      if (target.hp <= 0) {
        score += 230;
        tone(215, .12, 'triangle', 78);
      }
    }
    if (corridor.bossPhase===2 && (!hits.length || round.kind === 'pierce')) {
      const drive=boss.drives?.find(d=>d.hp>0&&d.solid&&Math.abs(hitX-d.x)<28);
      if(boss.drives&&!drive || !boss.drives&&Math.abs(hitX-boss.x)>=40)continue;
      if(drive){drive.hp=Math.max(0,drive.hp-round.damage);drive.flash=.1;boss.hp=boss.drives.reduce((sum,d)=>sum+d.hp,0);}
      else boss.hp = Math.max(0, boss.hp - round.damage);
      boss.flash = .095;
      ui.bossBar.style.width = `${boss.hp / boss.maxHp * 100}%`;
      if (boss.hp === 0) {
        score += 1800 + stageIndex * 250;
        completeStage();
        break;
      }
    }
  }
  corridor.rounds = corridor.rounds.filter(round => round.progress < 1);
}

function breachGate() {
  corridor.breachAge = 0;
  corridor.rounds = [];
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1;
    const size = 2 + noise(i + 144) * (i % 6 === 0 ? 10 : 4);
    corridor.fragments.push({ x: W / 2 + side * noise(i + 18) * 48, y: 95 + noise(i * 7 + 83) * 57,
      vx: side * (25 + noise(i + 44) * 108), vy: -28 - noise(i * 5 + 17) * 80,
      size, spin: side * (1 + noise(i + 904) * 7), angle: 0, life: .55 + noise(i + 820) * .4 });
  }
  for (const [x, y] of [[213,102],[240,124],[267,112],[238,145]]) {
    spark(x, y, '#ff934e', 12, 120);
    spark(x + 3, y - 6, '#ffe8a1', 9, 135);
  }
  tone(88, .36, 'sawtooth', 36, .065);
  tone(49, .34, 'triangle', 30, .085);
  say('闸门爆破', 1);
}

function updateCorridor(dt) {
  corridor.time += dt;
  for (const p of party) updateCorridorPilot(p, dt);
  const active = party.filter(p => !p.dead && !p.out);
  if (corridor.breachAge !== null) {
    corridor.breachAge += dt;
    for (const part of corridor.fragments) {
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.vy += dt * 137;
      part.angle += part.spin * dt;
      part.life -= dt;
    }
    corridor.fragments = corridor.fragments.filter(part => part.life > 0);
    if (!corridor.open && corridor.bossPhase!==2) {
      if (corridor.breachAge >= BREACH_TIME) {
        if(corridor.finale){corridor.bossPhase=2;corridor.timer=.95;ui.bossName.textContent=stage.boss;say(stage.boss,1.75);}
        else {corridor.open = true;say(teamSize === 2 ? '闸门已破 · ↑ 或 W 前进' : '闸门已破 · 按住 ↑ 前进', 2.8);}
        tone(440, .25, 'triangle', 690);
      }
      return;
    }
  }
  if (corridor.open) {
    const supply = corridor.supply;
    const receiver = supply && active.find(p => Math.abs(p.x - supply.x) < 17 && p.y > CORRIDOR_FLOOR - 27);
    if (receiver) {
      collectSupply(receiver, supply.kind, supply.x, CORRIDOR_FLOOR - 10);
      corridor.supply = null;
    }
    if (active.some(p => held.has(bindings[p.index].up))) {
      corridor.advance += dt * 1.12;
      if (corridor.advance >= 1) {
        for (const p of active) Object.assign(p, spawnInCorridor(p.index, p.weapon, p.boosted));
        loadRoom(corridor.index + 1);
      }
    }
    return;
  }
  if (corridor.bossPhase===2) {
    boss.x=W/2+Math.sin(corridor.time*1.45)*48;
    for(const d of boss.drives??[]) {
      d.x=W/2+d.side*69+Math.sin(corridor.time*1.58+d.side)*20;
      d.solid=(corridor.time+(d.side===1?.92:0))%2.75>1.35;d.flash-=dt;
    }
  } else if(corridor.finale&&stage.encounter==='mirrors') {
    corridor.reinforcements-=dt;
    if(corridor.reinforcements<=0) {
      corridor.reinforcements=6.5;
      if(!corridor.guards.some(g=>g.decoy&&g.hp>0))corridor.guards.push({x:corridorLane(corridor.volley%2?1.6:-1.6),hp:2,stance:'high',flash:0,shield:0,decoy:true,glide:corridor.volley%2===0});
    }
  }
  boss.flash -= dt;
  for (const target of corridorTargets()) target.flash -= dt;
  updateCorridorRounds(dt, active);
  if (state !== 'playing') return;
  const remains=corridorTargets();
  const blocked=corridor.finale||stage.encounter==='mirrors'?remains.some(t=>!t.decoy):remains.some(t=>t.lock);
  if (corridor.breachAge===null && !blocked) {
    corridor.guards.forEach(guard=>{guard.hp=0;});
    breachGate();
    return;
  }
  if (!active.length) return;
  corridor.timer -= dt;
  if (corridor.timer > 0) return;
  const target = active[corridor.volley % active.length];
  const low = corridor.bossPhase!==2&&(corridor.pattern === 'low' || (corridor.volley % 3 === 1 && stageIndex > 1));
  const powered=corridor.bossPhase===2;
  const grid=stageIndex===1&&!corridor.finale&&corridor.volley%3===1;
  const livingDrives=boss.drives?.filter(d=>d.hp>0);
  const source = powered ? (livingDrives?.length?livingDrives[corridor.volley%livingDrives.length].x:boss.x) : corridor.guards.find(guard => guard.hp > 0)?.x ?? W/2;
  const offsets = corridor.pattern === 'mirror' || powered&&boss.drives ? [-34,34] : powered || corridor.pattern === 'cross' ? [-42,0,42] : [0];
  for (const offset of offsets) {
    const x = clamp(target.x + offset, 76, W - 76);
    corridor.rounds.push({ x: source,targetX:x,progress:-.28,hostile:true,low:low&&!grid,grid,intercept:powered,
      track:powered&&!!boss.drives,rate:powered?(boss.drives ? .8 : .94):undefined,
      color:powered?(boss.drives?'#a8d9ff':'#ffab77'):grid?'#9ef0ef':low?'#ffc475':'#fc7d80' });
  }
  corridor.volley += 1;
  corridor.timer = corridor.finale ? 1.2 : stageIndex === 1 ? 1.9 : 1.47;
  tone(138, .08, 'triangle', 74, .028);
}

function projectLane(x, scale) {
  return W / 2 + (x - W / 2) * scale;
}

function corridorShotX(shot, progress) {
  return shot.x + (shot.targetX - shot.x) * progress + lateralOffset(shot.kind, shot.side, progress / (shot.rate ?? 3.1));
}

function corridorShotPoint(shot, progress) {
  const depth = 1 - progress;
  const x = projectLane(corridorShotX(shot, progress), .60 + depth * .40);
  const wave = shot.kind === 'flame' ? Math.cos(progress * 28 / shot.rate) * shot.side * 5 * Math.min(1, progress * 8) : 0;
  const wallY=targetY(shot.stance,true);
  const y = wallY + depth * (CORRIDOR_FLOOR - (shot.muzzleHeight ?? 16) - wallY) + wave;
  return { x, y };
}

function drawGatePanel(side, distance, top, breached, light, shadow) {
  ctx.save();
  ctx.translate(W / 2 + side * distance, top);
  ctx.scale(side, 1);
  const seam = breached ? [[0,0],[5,9],[12,20],[4,29],[11,40],[5,51],[0,68]] : [[1,0],[1,68]];
  poly('#202839', [...seam,[76,68],[76,0]]);
  poly('#566877', [[9,1],[72,1],[72,63],[8,63],[12,50],[16,34],[9,18]]);
  poly('#41525e', [[12,7],[67,7],[67,59],[13,59],[19,35]]);
  line(light, 2, 18, 8, 66, 8);
  line('#718087', 1, 69, 9, 69, 58);
  for (const y of [15, 42]) {
    rect(27, y, 31, 10, shadow);
    rect(30, y + 1, 25, 2, '#6d7b80');
    for (let n = 31; n < 56; n += 5) rect(n, y + 5, 3, 2, '#36434a');
  }
  for (const [x, y] of [[19,10],[63,10],[19,56],[63,56],[11,28],[11,42]]) {
    rect(x - 1, y - 1, 3, 3, '#27333a');
    rect(x - 1, y - 1, 1, 1, '#a7aca1');
  }
  rect(18, 29, 48, 8, '#252f3a');
  for (let x = 21; x < 58; x += 10) poly('#ad865b', [[x,36],[x+4,30],[x+8,30],[x+4,36]]);
  if (breached) {
    line('#b27c56', 2, 5, 9, 12, 20);
    line('#b27c56', 2, 11, 40, 5, 51);
    line('#262d33', 2, 12, 20, 29, 25);
    line('#262d33', 2, 11, 40, 28, 47);
  }
  ctx.restore();
}

function drawCorridorGate(accent, shadow, trim, light) {
  const age = corridor.breachAge;
  const breached = age !== null;
  const split = breached ? clamp(age / .63, 0, 1) : 0;
  const gap = 72 * (1 - (1 - split) ** 2);
  rect(138, 60, 204, 98, '#1a1929');
  rect(144, 64, 192, 92, trim);
  rect(148, 69, 184, 87, '#293640');
  for (const x of [153, 319]) {
    rect(x, 76, 8, 73, shadow);
    rect(x + 1, 78, 2, 66, light);
    for (let y = 83; y < 143; y += 10) rect(x + 4, y, 3, 2, '#758885');
    rect(x + 2, 148, 6, 2, '#cda476');
  }
  rect(164, 80, 152, 77, '#101821');
  poly('#1d303b', [[165,156],[202,129],[278,129],[315,156]]);
  poly('#273949', [[165,81],[202,99],[278,99],[315,81]]);
  rect(202, 100, 76, 29, '#16232e');
  line('#3b5060', 1, 202, 100, 202, 129);
  line('#3b5060', 1, 278, 100, 278, 129);
  rect(206, 107, 3, 11, accent);
  rect(271, 107, 3, 11, accent);
  line('#819882', 1, 204, 144, 227, 131);
  line('#819882', 1, 276, 144, 253, 131);
  line('#3c6263', 2, 165, 155, 315, 155);
  ctx.save();
  ctx.beginPath();
  ctx.rect(164, 80, 152, 76);
  ctx.clip();
  if (gap < 71) {
    for (const side of [-1, 1]) drawGatePanel(side, gap, 85 + split * 14, breached, light, shadow);
  }
  ctx.restore();
  rect(162, 76, 156, 6, '#203340');
  rect(167, 77, 146, 1, '#809285');
  const signal = corridor.open||corridor.bossPhase===2 ? accent : breached ? '#f7aa68' : '#e67f58';
  for (let i = 0; i < 7; i++) rect(213 + i * 8, 78, 5, 2, signal);
  if (!breached) {
    for (const lock of corridor.locks) {
      const x = projectLane(lock.x, .59);
      const y=targetY(lock.stance,true);
      if(lock.kind==='sensor') {
        rect(x-5,y-4,10,8,'#273442');rect(x-3,y-2,6,4,lock.hp>0?'#ff8b76':'#695653');continue;
      }
      if(lock.shield>0)rect(x-13,y-10,26,20,lock.flash>0?'#a9f5ee':'#43858c');
      rect(x - 11, y-8, 22, 17, '#1c232c');
      rect(x - 9, y-7, 18, 14, '#7a7b6d');
      rect(x - 7, y-5, 14, 10, lock.hp <= 0 ? '#23272c' : lock.flash > 0 ? '#fff2b9' : '#ff936d');
      if (lock.hp > 0) {
        for (let n = 0; n < Math.min(5,lock.hp); n++) rect(x - 6 + n * 3, y, 2, 3, '#773948');
        rect(x - 6, y-5, 12, 1, '#ffd190');
      } else {
        line('#9e674f', 1, x - 5, y-5, x + 4, y+3);
        rect(x - 1, y+1, 3, 2, '#321e22');
      }
    }
  }
  if (breached && age < .88) {
    const progress = age / .88;
    ctx.globalAlpha = .37 * (1 - progress);
    for (let n = 0; n < 8; n++) {
      const size = 12 + progress * (27 + noise(n + 13) * 28);
      const x = 201 + n * 11 + (n - 3.5) * progress * 7;
      const y = 116 - progress * (17 + noise(n + 7) * 35) + noise(n * 9) * 23;
      poly(n % 2 ? '#a2917e' : '#c3ad91', [[x-size*.5,y],[x-size*.3,y-size*.3],[x+size*.19,y-size*.4],
        [x+size*.48,y-size*.12],[x+size*.37,y+size*.25],[x-size*.24,y+size*.33]]);
    }
    ctx.globalAlpha = 1;
    if (age < .29) {
      const radius = 18 + age * 285;
      const glow = ctx.createRadialGradient(240, 119, 0, 240, 119, radius);
      const alpha = 1 - age / .29;
      glow.addColorStop(0, `rgba(255,245,201,${alpha})`);
      glow.addColorStop(.43, `rgba(255,167,67,${alpha * .93})`);
      glow.addColorStop(1, '#ff5c2100');
      rect(240 - radius, 119 - radius, radius * 2, radius * 2, glow);
    }
  }
  for (const part of corridor.fragments) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, part.life * 4);
    ctx.translate(Math.round(part.x), Math.round(part.y));
    ctx.rotate(part.angle);
    rect(-part.size / 2, -part.size / 3, part.size, part.size * .68, '#485055');
    rect(-part.size / 2, -part.size / 3, part.size, 1, '#d4ad81');
    ctx.restore();
  }
  drawParticles(0);
}

function drawCorridor() {
  const mirror = stage.encounter==='mirrors';
  const accent = mirror ? '#d4b3fa' : '#7de2d5';
  const shadow = mirror ? '#181a35' : '#102d35';
  const trim = mirror ? '#595179' : '#2d6870';
  const light = mirror ? '#806d93' : '#458887';
  const t = corridor.advance;
  const zoom = 1 + t * 1.8;
  rect(0, 0, W, H, '#10141e');
  ctx.save();
  const shake = corridor.breachAge === null ? 0 : Math.max(0, 1 - corridor.breachAge * 3.3);
  ctx.translate(Math.round(shake * Math.sin(corridor.time * 145) * 3), Math.round(shake * Math.cos(corridor.time * 127) * 2));
  ctx.translate(W / 2, 104);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -104);
  poly(shadow, [[0,0],[138,60],[138,158],[0,267]]);
  poly(shadow, [[W,0],[342,60],[342,158],[W,267]]);
  poly('#273043', [[0,270],[138,158],[342,158],[W,270]]);
  poly('#19242f', [[0,0],[W,0],[342,60],[138,60]]);
  for (const [inset, top, base] of [[5,10,259],[39,25,232],[72,39,207],[103,50,181],[138,60,158]]) {
    line(trim, 3, inset, top, inset, base);
    line(trim, 3, W - inset, top, W - inset, base);
    line(light, 2, inset, top, W - inset, top);
    line(trim, 1, inset, base, W - inset, base);
    rect(inset + 3, top + 17, 4, 13, accent);
    rect(W - inset - 7, top + 17, 4, 13, accent);
    for (const x of [inset + 3, W - inset - 11]) {
      for (let i = 0; i < 3; i++) rect(x, base - 18 + i * 4, 8, 1, light);
      rect(x + 1, base - 5, 2, 2, '#cac49b');
    }
  }
  for (let lane = -2; lane <= 2; lane++) {
    const x = corridorLane(lane);
    line(trim, 1, projectLane(x, .59), 158, projectLane(x, 1.6), H);
  }
  drawCorridorGate(accent, shadow, trim, light);
  for (const guard of corridor.guards) {
    if (guard.hp <= 0) continue;
    const x = projectLane(guard.x, .62);
    const y=targetY(guard.stance,false);
    if(guard.decoy) {
      const wobble=Math.sin(corridor.time*3)*8;
      const ink=guard.glide?'#cbd8dc':'#c97570';
      poly(ink,[[x-16,y+wobble],[x-6,y-6+wobble],[x+5,y-6+wobble],[x+16,y+wobble],[x+5,y+5+wobble],[x-6,y+5+wobble]]);
      continue;
    }
    if(guardOpen(guard))drawEnemy({x,y,type:'turret',flash:guard.flash,face:1,age:2},0);
    else {rect(x-13,y-5,26,12,'#475562');rect(x-12,y-5,24,2,'#8b9284');}
  }
  if(corridor.bossPhase===2&&boss.drives) {
    for(const d of boss.drives) {
      if(d.hp<=0)continue;
      const x=projectLane(d.x,.61);
      const y=109+Math.sin(corridor.time*2.1+d.side)*12;
      const color=d.flash>0?'#fff2bf':d.hp>16?'#84d3e2':d.hp>8?'#dc9a75':'#e4819b';
      const split=d.solid?0:12;
      for(const side of [-1,1]) {
        const sx=x+side*(8+split);
        poly(d.solid?color:color+'99',[[sx-11,y],[sx-6,y-13],[sx+5,y-10],[sx+11,y+1],[sx+4,y+11],[sx-5,y+11]]);
      }
      if(d.solid)rect(x-3,y-5,6,10,'#fff4d1');
    }
  } else if (corridor.bossPhase===2 && boss.hp > 0) {
    const x = projectLane(boss.x, .61);
    const y = 115 + Math.sin(corridor.time * 4) * 5;
    poly('#1b1b2a', [[x-29,y],[x-17,y-20],[x+17,y-20],[x+29,y],[x+18,y+19],[x-18,y+19]]);
    rect(x - 18, y - 11, 36, 22, boss.flash > 0 ? '#fff6bf' : light);
    rect(x - 10, y - 6, 20, 12, '#d65879');
    rect(x - 5, y - 3, 10, 6, '#ffe3a8');
  }
  ctx.restore();
  for (const shot of corridor.rounds) {
    const d = clamp(shot.progress, 0, 1);
    if (shot.progress < 0) {
      rect(shot.targetX - 10, CORRIDOR_FLOOR + 4, 20, 2, shot.color);
      continue;
    }
    if (!shot.hostile) {
      const point = corridorShotPoint(shot, d);
      const prior = corridorShotPoint(shot, Math.max(0, d - .065));
      drawPlayerShot(shot.kind, shot.color, point.x, point.y, point.x - prior.x, point.y - prior.y, .65 + (1 - d) * .35);
      continue;
    }
    const depth = d;
    const x = shot.x + (shot.targetX - shot.x) * d;
    const center = projectLane(x, .60 + depth * .40);
    const y = 127 + depth * (shot.low ? 100 : 83);
    if(shot.intercept) {
      const size=5+depth*12;
      poly(shot.color,[[center-size,y],[center-size*.55,y-size*.64],[center+size*.55,y-size*.64],[center+size,y],
        [center+size*.52,y+size*.64],[center-size*.52,y+size*.64]]);
      rect(center-size*.48,y-size*.27,size*.96,size*.54,'#263b52');continue;
    }
    rect(center - 2, y - 2, 4 + depth * 3, 4 + depth * 3, shot.color);
    rect(center, y, 2, 2, '#fffbd2');
  }
  if (corridor.open && corridor.supply) {
    drawPod(corridor.supply.x, CORRIDOR_FLOOR - 11 + Math.sin(corridor.time * 7) * 2, corridor.supply.kind, 0);
  }
  if (corridor.breachAge === null || corridor.bossPhase===2) {
    for (const p of party) {
      if (p.dead || p.out) continue;
      rect(p.x - 12, CORRIDOR_FLOOR + 4, 24, 2, p.index ? '#ffc391' : '#8aeac4');
      const aimAtWall = projectLane(p.x, .59);
      const y=targetY(p.prone?'low':p.y<CORRIDOR_FLOOR-13?'high':'mid',true);
      line(p.index ? '#ffc3918c' : '#8aeac47d', 1, p.x, CORRIDOR_FLOOR + 6, aimAtWall, y);
      rect(aimAtWall - 3, y-1, 7, 2, p.index ? '#ffc391' : '#8aeac4');
      if(p.stun>0)rect(p.x-7,p.y-25,14,2,'#abf1ff');
    }
  }
  for (const p of party) drawPilot(p, 0, true);
  const keys = teamSize === 2 ? '↑ / W' : '↑';
  const hint=corridorTargets().some(t=>t.stance==='low')?'低核趴射 · 高核跳射':'对准核芯射击';
  const label = corridor.open ? `按住 ${keys} 穿过闸门` : corridor.bossPhase===2 ? (mirror?'合体时攻击 · 泡弹可击碎':'焰环可用射击拦截') : corridor.breachAge !== null ? '闸门爆破' :
    `闸室 ${corridor.index + 1}/${stage.rooms.length}   ·   ${corridor.finale ? '清除封锁矩阵' : hint}`;
  ctx.fillStyle = '#e7f2ec';
  ctx.textAlign = 'center';
  ctx.font = 'bold 9px "Microsoft YaHei", sans-serif';
  ctx.fillText(label, W / 2, corridor.finale ? 59 : 257);
}
