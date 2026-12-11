'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const W = 480;
const H = 270;
const STEP_HEIGHT = 24;
const FLIP_TIME = .53;
const ui = Object.fromEntries([
  'title', 'hud', 'stageNumber', 'stageName', 'score', 'lives', 'bossHealth', 'bossName', 'bossBar',
  'message', 'modal', 'modalKicker', 'modalTitle', 'modalText', 'continue', 'home', 'touch', 'sound',
  'fullscreen', 'solo', 'duo', 'touchPause', 'progress', 'loadout'
].map(id => [id, document.getElementById(id)]));
const backdrop = new Image();
backdrop.src = 'assets/rainforest.png';
const expeditionBackdrop = new Image();
expeditionBackdrop.src = 'assets/expedition.png';
const expeditionRows = { snow:0,heat:1,hangar:1,brood:2 };
const held = new Set();
const pressed = new Set();
const bindings = [
  { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jump: 'KeyZ', fire: 'KeyX' },
  { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', jump: 'KeyF', fire: 'KeyG' }
];
const secret = ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyB', 'KeyA', 'KeyB', 'KeyA'];
const weapons = {
  pulse: { label: '步枪', letter: 'P', delay: .14, angles: [0], color: '#ffe888', damage: 1, speed: 335 },
  rapid: { label: '机枪', letter: 'M', delay: .073, angles: [0], color: '#ff8678', damage: 1, speed: 370 },
  spread: { label: '散射枪', letter: 'S', delay: .27, angles: [-.34, -.17, 0, .17, .34], color: '#ffab6d', damage: 1, speed: 325 },
  flame: { label: '火球枪', letter: 'F', delay: .29, angles: [0, 0], color: '#ff7e49', damage: 2, speed: 246 },
  pierce: { label: '穿透激光', letter: 'L', delay: .28, angles: [0], color: '#9adfff', damage: 3, speed: 453 },
  twin: { label: '双列枪', letter: 'T', delay: .20, angles: [0, 0], color: '#8dffd8', damage: 1, speed: 359 }
};
const supplies = { ...weapons, boost: { label: '弹速提升', letter: 'R', color: '#f8dc84' },
  shield: { label:'防护罩',letter:'B',color:'#a7f4f6' }, clear: { label:'清除来袭单位',letter:'✦',color:'#ffe1ae' } };
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
const metric = n => String(n).padStart(2, '0');
const noise = n => {
  const value = Math.sin(n * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
let state = 'title';
let stageIndex = 0;
let stage = STAGES[0];
let party = [];
let enemies = [];
let pods = [];
let drops = [];
let shots = [];
let particles = [];
let boss;
let camera = 0;
let cameraY = 0;
let rails = [];
let elapsed = 0;
let sceneryTime = 0;
let transition = 0;
let messageTime = 0;
let checkpointIndex = -1;
let lives = 0;
let score = 0;
let teamSize = 1;
let secretIndex = 0;
let secretArmed = false;
let secretUsed = false;
let audio;
let soundOn = true;
let pausedFrom = 'playing';

function pilot(index, x, y, weapon = 'pulse', boosted = false) {
  return { index, x, y, vx: 0, vy: 0, face: 1, aim: 0, ground: true, prone: false, cooldown: 0,
    immune: 1.4, reentry: false, dead: 0, out: false, weapon, boosted, flash: 0, stride: 0,
    coyote: 0, buffer: 0, platform: null, flip: null, shield: 0, stun: 0, swimming: false };
}

function groundAt(x) {
  return stage.ground.find(([left, right]) => x >= left && x < right);
}

function floorAt(x) {
  return groundAt(x)?.[2] ?? H + 40;
}

function loadStage(index, carry = []) {
  stageIndex = index;
  stage = STAGES[index];
  elapsed = 0;
  camera = 0;
  cameraY = 0;
  checkpointIndex = -1;
  rails = (stage.rails ?? []).map(([x, y, width, dx, dy, period, phase, kind]) => ({
    x, y, width, originX: x, originY: y, dx, dy, period, phase, stepX: 0, stepY: 0, kind,hp:kind==='cart'?6:Infinity
  }));
  updateRails(0);
  party = Array.from({ length: teamSize }, (_, i) => {
    const { weapon, boosted } = carry[i] ?? {};
    return stage.mode === 'corridor' ? spawnInCorridor(i, weapon, boosted) : pilot(i, 46 + i * 26, floorAt(46), weapon, boosted);
  });
  enemies = stage.enemies.map(([x, type, y], i) => {
    const hp = type === 'turret' ? 3 + Math.floor(index / 3) : type === 'drone' ? 2 : 1 + (index >= 4 ? 1 : 0);
    return { x, baseX: x, baseY: y ?? floorAt(x) - 9, y: y ?? floorAt(x) - 9, type, hp, maxHp: hp,
      fire: .8 + (i % 4) * .35, face: -1, flash: 0, age: i * .29 };
  });
  pods = stage.pods.map(([x, y, weapon, fixed]) => ({ x, y, weapon, hp: 1,fixed }));
  drops = [];
  shots = [];
  particles = [];
  resetEncounters();
  boss = { x: stage.width - 114, y: floorAt(stage.width - 114) - 32, hp: stage.hp,
    maxHp: stage.hp, active: false, flash: 0, age: 0, fire: .85, volley: 0 };
  ui.bossHealth.hidden = true;
  ui.stageNumber.textContent = `第 ${metric(index + 1)} / 08 关`;
  ui.stageName.textContent = stage.name;
  ui.bossName.textContent = stage.boss;
  updateProgress(0);
  if (stage.mode === 'corridor') loadRoom(0);
}

function start(players) {
  enableAudio();
  teamSize = players;
  lives = players * 3 + (secretArmed ? 30 : 0);
  secretUsed = secretArmed;
  secretArmed = false;
  secretIndex = 0;
  score = 0;
  loadStage(0);
  state = 'playing';
  ui.title.hidden = ui.modal.hidden = true;
  ui.hud.hidden = ui.touch.hidden = ui.progress.hidden = false;
  clearInputs();
  document.activeElement?.blur();
  refreshHud();
  say(secretUsed ? '秘籍生效 · 共享生命 +30' : stage.name, 2);
  tone(370, .16, 'triangle', 620);
}

function showTitle() {
  state = 'title';
  stage = STAGES[0];
  camera = 0;
  cameraY = 0;
  rails = [];
  resetEncounters();
  checkpointIndex = -1;
  ui.modal.hidden = ui.hud.hidden = ui.bossHealth.hidden = ui.touch.hidden = ui.message.hidden = ui.progress.hidden = true;
  ui.title.hidden = false;
  ui.solo.focus();
  clearInputs();
}

function togglePause() {
  if (state === 'paused') {
    state = pausedFrom;
    ui.modal.hidden = true;
    document.activeElement?.blur();
    clearInputs();
  } else if (state === 'playing' || state === 'transition') {
    pausedFrom = state;
    state = 'paused';
    showModal('任务暂停', '暂停', `${stage.name} · 第 ${stageIndex + 1} 关`, '继续任务');
  }
}

function showModal(kicker, title, description, action) {
  ui.modalKicker.textContent = kicker;
  ui.modalTitle.textContent = title;
  ui.modalText.textContent = description;
  ui.continue.textContent = action;
  ui.modal.hidden = false;
  ui.message.hidden = true;
  ui.continue.focus();
  clearInputs();
}

function refreshHud() {
  ui.lives.textContent = metric(lives);
  ui.score.textContent = String(score).padStart(6, '0');
  const loadout = party.map(p => {
    const weapon = weapons[p.weapon];
    if (teamSize === 1) return `${weapon.label}${p.boosted ? ' +R' : ''}`;
    return `P${p.index + 1} ${p.out ? '出局' : weapon.letter + (p.boosted ? '+R' : '')}`;
  }).join(' · ');
  if (ui.loadout.textContent !== loadout) ui.loadout.textContent = loadout;
}

function updateProgress(progress) {
  ui.progress.value = clamp(progress, 0, 1);
}

function say(message, duration = 1.7) {
  ui.message.textContent = message;
  ui.message.hidden = false;
  messageTime = duration;
}

function checkSecret(code) {
  if (state !== 'title' && state !== 'playing') return;
  if (code === secret[secretIndex]) {
    secretIndex += 1;
  } else {
    secretIndex = code === secret[0] ? 1 : 0;
  }
  if (secretIndex !== secret.length) return;
  secretIndex = 0;
  if (state === 'title' && !secretArmed) {
    secretArmed = true;
    say('秘籍就绪 · 下一局生命 +30', 3);
  } else if (state === 'playing' && !secretUsed) {
    secretUsed = true;
    lives += 30;
    const survivor = party.find(p => !p.out);
    for (const p of party) {
      if (!p.out) continue;
      respawn(p, survivor);
    }
    refreshHud();
    say('秘籍生效 · 共享生命 +30', 2.6);
  } else {
    return;
  }
  tone(430, .3, 'triangle', 815);
}

function clearInputs() {
  held.clear();
  pressed.clear();
}

function pushInput(code, sequenceCode = code) {
  if (held.has(code)) return;
  held.add(code);
  pressed.add(code);
  checkSecret(sequenceCode);
}

function enableAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !soundOn) return;
  audio ??= new Audio();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}

function tone(hz, duration, type = 'square', end = hz, volume = .035) {
  if (!soundOn || audio?.state !== 'running') return;
  const t = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(hz, t);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, end), t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(.001, t + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(t);
  oscillator.stop(t + duration);
}

function toggleSound() {
  soundOn = !soundOn;
  ui.sound.setAttribute('aria-pressed', String(soundOn));
  ui.sound.textContent = soundOn ? '音效开' : '音效关';
  if (soundOn) {
    enableAudio();
    tone(440, .08);
  }
}

function spark(x, y, color, amount = 7, force = 60) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = force * (.3 + Math.random() * .7);
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: .22 + Math.random() * .38, color, size: 1 + Math.floor(Math.random() * 4) });
  }
}

function updateRails(time) {
  for (const platform of rails) {
    const travel = (1 - Math.cos((time + platform.phase) * Math.PI * 2 / platform.period)) / 2;
    const x = platform.originX + platform.dx * travel;
    const y = platform.originY + platform.dy * travel;
    platform.stepX = x - platform.x;
    platform.stepY = y - platform.y;
    platform.x = x;
    platform.y = y;
  }
}

function land(p, y, platform = null) {
  p.y = y;
  p.vy = 0;
  p.ground = true;
  p.platform = platform;
}

function jump(p, velocity, direction) {
  p.vy = velocity;
  p.prone = p.ground = false;
  p.swimming = false;
  p.flip = { age: 0, direction };
  tone(185, .1, 'triangle', 435, .035);
}

function advanceFlip(p, dt) {
  if (!p.flip) return;
  p.flip.age += dt;
  if (p.ground || p.flip.age >= FLIP_TIME) p.flip = null;
}

function neighboringLedge(oldX, x, y) {
  const current = stage.ledges.find(([left, width, top]) => oldX >= left && oldX < left + width && Math.abs(top - y) < .02);
  if (!current || (x >= current[0] && x < current[0] + current[1])) return;
  return stage.ledges.find(([left, width, top]) => x >= left && x < left + width &&
    left <= current[0] + current[1] && left + width >= current[0] && Math.abs(top - y) <= STEP_HEIGHT);
}

function clearJump(p, before, dt) {
  p.y += p.vy * dt;
  p.ground = false;
  p.platform = null;
  if (p.vy >= 0) {
    let landing = Infinity;
    let support = null;
    const bottom=stage.mode==='vertical'?cameraY+H:Infinity;
    for (const [left, right, top] of stage.ground) {
      if (top<bottom&&p.x >= left && p.x < right && before <= top + .01 && p.y >= top) landing = Math.min(landing, top);
    }
    for (const [left, length, top] of stage.ledges) {
      if (top<bottom&&p.x >= left && p.x < left + length && before <= top + .01 && p.y >= top) landing = Math.min(landing, top);
    }
    for (const platform of rails) {
      if (platform.y>=bottom||platform.hp<=0 || p.x < platform.x || p.x >= platform.x + platform.width || before > platform.y + .01 || p.y < platform.y || platform.y >= landing) continue;
      landing = platform.y;
      support = platform;
    }
    const bridge=bridgeTop(p.x);
    if(bridge&&before<=bridge.y+.01&&p.y>=bridge.y&&bridge.y<landing){landing=bridge.y;support=null;}
    if (landing !== Infinity) land(p, landing, support);
  }
}

function updatePilot(p, dt) {
  if (p.out) return;
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) respawn(p);
    return;
  }
  const keys = bindings[p.index];
  const horizontal = Number(held.has(keys.right)) - Number(held.has(keys.left));
  const vertical = Number(held.has(keys.down)) - Number(held.has(keys.up));
  if (p.platform) {
    p.x += p.platform.stepX;
    p.y += p.platform.stepY;
  }
  const before = p.y;
  const oldX = p.x;
  const oldFloor = groundAt(oldX);
  p.cooldown -= dt;
  p.flash -= dt;
  p.immune -= dt;
  p.shield -= dt;
  p.coyote = p.ground ? .085 : p.coyote - dt;
  p.buffer = pressed.has(keys.jump) ? .12 : p.buffer - dt;
  if (horizontal) p.face = horizontal;
  p.prone = p.ground && !p.swimming && vertical > 0 && !horizontal;
  p.vx = horizontal * (p.swimming?116:150);
  if (p.buffer > 0 && p.coyote > 0) {
    jump(p, p.swimming?-319:-288, p.face);
    p.coyote = p.buffer = 0;
  }
  const leftEdge = stage.mode === 'vertical' ? 13 : Math.max(11, camera + 9);
  const gate=routeStop();
  const rightEdge = stage.mode === 'vertical' ? W - 13 : Math.min(stage.width - 18, camera + W - 11,gate?gate.x-29:Infinity);
  p.x = clamp(p.x + p.vx * dt, leftEdge, rightEdge);
  const nextFloor = groundAt(p.x);
  const connected = oldFloor && nextFloor && (oldFloor === nextFloor || oldFloor[1] === nextFloor[0] || oldFloor[0] === nextFloor[1]);
  const walking = p.ground && !p.platform;
  const stepDownOrUp = connected && walking && Math.abs(before - oldFloor[2]) < .02 && Math.abs(nextFloor[2] - oldFloor[2]) <= STEP_HEIGHT;
  const nextLedge = walking && !stepDownOrUp ? neighboringLedge(oldX, p.x, before) : undefined;
  if (stepDownOrUp || nextLedge) {
    land(p, nextLedge ? nextLedge[2] : nextFloor[2]);
  } else {
    if (nextFloor && oldFloor !== nextFloor && before > nextFloor[2] + .02) {
      p.x = p.x > oldX ? nextFloor[0] - .02 : nextFloor[1];
    }
    p.vy = Math.min(360, p.vy + 585 * dt);
    clearJump(p, before, dt);
  }
  if (!p.ground) p.prone = false;
  advanceFlip(p, dt);
  p.stride += Math.abs(p.x - oldX);
  if (stage.zone === 'fern' && before < FOREST_WATER_Y && p.y >= FOREST_WATER_Y) {
    spark(p.x, FOREST_WATER_Y, '#a9ebdc', 14, 69);
    tone(96, .14, 'triangle', 52, .028);
  }
  if(stage.swim && !groundAt(p.x) && p.y>=FOREST_WATER_Y) {
    land(p,FOREST_WATER_Y);
    p.swimming=true;
  } else if(p.swimming) p.swimming=false;
  if (p.y > cameraY + H + (stage.mode==='vertical'?5:31)) {
    losePilot(p, true);
    return;
  }
  const aimX = horizontal || (vertical === 0 || p.prone ? p.face : 0);
  p.aim = Math.atan2(p.prone ? 0 : vertical, aimX);
  if ((held.has(keys.fire) || pressed.has(keys.fire)) && p.cooldown <= 0) shoot(p);
}

function fireWeapon(p, emit) {
  const weapon = weapons[p.weapon];
  const speed = weapon.speed * (p.boosted ? 1.3 : 1);
  p.cooldown = weapon.delay;
  p.flash = .067;
  for (const [index, offset] of weapon.angles.entries()) {
    const side = index === 0 ? -1 : 1;
    emit({ offset, side, speed, kind: p.weapon, color: weapon.color, damage: weapon.damage });
  }
  const pitch = { pulse: 310, rapid: 255, spread: 215, flame: 173, pierce: 590, twin: 425 }[p.weapon];
  tone(pitch, .066, p.weapon === 'flame' || p.weapon === 'rapid' ? 'triangle' : 'square', pitch * .43, .027);
}

function lateralOffset(kind, side, age) {
  if (kind === 'twin') return side * 7;
  if (kind === 'flame') return side * 13 * Math.sin(age * 28) * Math.min(1, age * 20);
  return 0;
}

function shoot(p) {
  const y = p.y - (p.prone || p.swimming ? 5 : 16);
  const muzzle = p.prone ? 22 : 12;
  const x = p.x + Math.cos(p.aim) * muzzle;
  const sourceY = y + Math.sin(p.aim) * muzzle;
  fireWeapon(p, ({ offset, kind, side, speed, color, damage }) => {
    const angle = p.aim + offset;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const lateral = lateralOffset(kind, side, 0);
    shots.push({ x: x - dy * lateral, y: sourceY + dx * lateral, vx: dx * speed, vy: dy * speed,
      kind, side, age: 0, normalX: -dy, normalY: dx, life: kind === 'flame' ? .94 : 1.1,
      color, damage, piercing: kind === 'pierce', hit: new Set() });
  });
}

function enemyShot(x, y, angle, speed, props = {}) {
  const projectile={ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    life: 4, color: '#ff775c', hostile: true,...props };
  shots.push(projectile);
  return projectile;
}

function safeSpawn(wanted) {
  const left = camera + 14;
  const right = Math.min(camera + W - 24, stage.width - 22);
  const options = stage.ground.flatMap(([start, end]) => {
    const low = Math.max(left, start + 11);
    const high = Math.min(right, end - 13);
    return low <= high ? [clamp(wanted, low, high)] : [];
  });
  return options.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0] ?? wanted;
}

function respawn(p, partner = party.find(other => other !== p && !other.dead && !other.out)) {
  if (stage.mode === 'corridor') {
    Object.assign(p, spawnInCorridor(p.index), { immune: 2.4, reentry: true });
    return;
  }
  if (stage.mode === 'vertical') {
    const checkpoint = stage.checkpoints[checkpointIndex] ?? { x: 68, y: 218 };
    const available = visibleLandingSpots();
    const spot = boss.active ? { x: p.index ? 257 : 186, y: stage.summit } :
      partner ? available.sort((a, b) => Math.hypot(a.x - partner.x, (a.y - partner.y) * 2) - Math.hypot(b.x - partner.x, (b.y - partner.y) * 2))[0] ?? checkpoint : checkpoint;
    if (!partner && !boss.active) {
      cameraY = Math.min(0, spot.y - 194);
      shots = [];
    }
    Object.assign(p, pilot(p.index, spot.x, spot.y), { immune: 2.35, reentry: true });
    spark(spot.x, spot.y - 11, '#94efc8', 12);
    return;
  }
  const checkpoint = stage.checkpoints[checkpointIndex] ?? 46;
  if (!partner && !boss.active) {
    camera = Math.max(0, checkpoint - 112);
    shots = [];
  }
  const target = partner ? partner.x - 27 : boss.active ? camera + 58 : checkpoint;
  const x = safeSpawn(target);
  Object.assign(p, pilot(p.index, x, floorAt(x)), { immune: 2.35, reentry: true });
  spark(x, p.y - 11, '#94efc8', 12);
}

function visibleLandingSpots() {
  const spots = stage.ledges.filter(([, , y]) => y >= cameraY + 60 && y <= cameraY + H - 14)
    .map(([x, width, y]) => ({ x: x + width / 2, y }));
  if (cameraY + H > 231) spots.push({ x: 68, y: 218 });
  return spots;
}

function losePilot(p, fell = false) {
  if (p.dead || p.out || (!fell && (p.immune > 0 || p.shield>0))) return;
  lives = Math.max(0, lives - 1);
  p.dead = lives > 0 ? 1 : 0;
  p.out = lives === 0;
  spark(p.x, Math.min(p.y - 10, H - 8), '#ffb46a', 20, 104);
  tone(170, .25, 'sawtooth', 48, .034);
  refreshHud();
  if (party.every(member => member.out)) {
    state = 'over';
    showModal('任务终止', '行动失联', `抵达第 ${stageIndex + 1} 关 · 得分 ${score}`, '再试一次');
  }
}

function nearest(x, active) {
  return active.reduce((best, p) => Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best);
}

function pilotHit(p, x, y, radiusX = 0, radiusY = 0) {
  const halfWidth = p.prone ? 14 : 8;
  const height = p.prone || p.swimming ? 10 : 25;
  return Math.abs(p.x - x) < halfWidth + radiusX && y > p.y - height - radiusY && y < p.y + 1 + radiusY;
}

function updateEnemies(dt, active) {
  if (!active.length) return;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (e.x < camera - 34 || e.x > camera + W + 28 || e.y < cameraY - 18 || e.y > cameraY + H + 12) continue;
    const p = stage.mode === 'vertical' ? [...active].sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0] : nearest(e.x, active);
    e.age += dt;
    e.flash -= dt;
    e.fire -= dt;
    e.face = Math.sign(p.x - e.x) || e.face;
    if(e.type==='hatchling') {
      e.y=Math.min(floorAt(e.x)-5,e.y+102*dt);
      if(e.y>=floorAt(e.x)-5)e.type='crawler';
    }
    specialFoe(e,p,dt);
    if (e.type === 'runner') {
      const next = e.x + e.face * (51 + stageIndex * 3) * dt;
      if (Math.abs(floorAt(next) - e.baseY - 9) < 3 && Math.abs(next - e.baseX) < 140) e.x = next;
    }
    if (e.type === 'drone') {
      e.x = e.baseX + Math.sin(e.age * 1.65) * 37;
      e.y = e.baseY + Math.sin(e.age * 3.1) * 18;
    }
    if (e.fire <= 0 && Math.abs(e.x - p.x) < 290 && !coveredFoe(e) && ['runner','drone','turret'].includes(e.type)) {
      e.fire = e.type === 'runner' ? 2.1 : Math.max(.93, 1.79 - stageIndex * .09);
      const angle = Math.atan2(p.y - (p.prone ? 5 : 14) - e.y, p.x - e.x);
      enemyShot(e.x + Math.cos(angle) * 10, e.y, angle, 79 + stageIndex * 7);
    }
    for (const member of active) {
      if (!coveredFoe(e)&&pilotHit(member, e.x, e.y, 7, 4)) losePilot(member);
    }
  }
}

function updateBoss(dt, active) {
  if (!active.length || boss.hp <= 0) return;
  const arenaStart = stage.width - W;
  const vertical = stage.mode === 'vertical';
  const arrived = vertical ? active.some(p => p.y <= stage.summit + 1 && p.ground) && active.every(p => p.y < stage.summit + 175) :
    active.some(p => p.x > arenaStart + 218) && active.every(p => p.x >= arenaStart + 15);
  if (!boss.active && arrived) {
    boss.active = true;
    boss.parts = activateBattle();
    enemies = [];
    shots = shots.filter(shot => !shot.hostile);
    ui.bossHealth.hidden = false;
    ui.bossBar.style.width = '100%';
    say(stage.boss, 1.4);
    tone(185, .4, 'sawtooth', 60);
  }
  if (!boss.active) return;
  if(boss.parts?.length){boss.age+=dt;updateBattle(dt,active);return;}
  const p = nearest(boss.x, active);
  boss.age += dt;
  boss.flash -= dt;
  boss.fire -= dt;
  const hover = stage.pattern === 'dive' || stage.pattern === 'core';
  boss.x = vertical ? W / 2 + Math.sin(boss.age * 1.55) * 129 : stage.width - 118 + Math.sin(boss.age * (hover ? 1.5 : .9)) * (hover ? 50 : 30);
  boss.y = vertical ? stage.summit - 62 + Math.sin(boss.age * 1.9) * 26 :
    hover ? 150 + Math.sin(boss.age * 2.15) * 43 : floorAt(boss.x) - 31;
  if (boss.fire <= 0) {
    const pattern = stage.pattern === 'core' ? ['fan', 'sweep', 'dive', 'burst'][boss.volley % 4] : stage.pattern;
    const aim = Math.atan2(p.y - (p.prone ? 5 : 14) - boss.y, p.x - boss.x);
    const speed = 94 + stageIndex * 5;
    switch (pattern) {
      case 'fan':
        for (const offset of [-.47, -.24, 0, .24, .47]) enemyShot(boss.x - 19, boss.y, aim + offset, speed);
        boss.fire = 1.44;
        break;
      case 'sweep':
        for (const y of [-17, 0, 18]) enemyShot(boss.x - 23, boss.y + y, Math.PI, speed + 12);
        boss.fire = 1.11;
        break;
      case 'dive':
        for (const offset of [-.18, 0, .18]) enemyShot(boss.x, boss.y + 14, aim + offset, speed + 23);
        boss.fire = .98;
        break;
      case 'burst':
        enemyShot(boss.x - 20, boss.y, aim, speed + 47);
        enemyShot(boss.x - 20, boss.y + 14, aim - .23, speed - 9);
        boss.fire = boss.volley % 3 === 2 ? 1.1 : .23;
        break;
    }
    boss.volley += 1;
    tone(115, .105, 'triangle', 75, .049);
  }
  for (const member of active) {
    if (pilotHit(member, boss.x, boss.y, 20, 17)) losePilot(member);
  }
}

function completeStage() {
  state = 'transition';
  transition = 2.5;
  shots = [];
  ui.bossHealth.hidden = true;
  updateProgress(1);
  say(stageIndex === STAGES.length - 1 ? '观测站恢复联络' : `${stage.name} · 已肃清`, 2.25);
  tone(330, .44, 'triangle', 830, .09);
}

function hitTarget(shot, target, radiusX, radiusY, offsetX=0, offsetY=0) {
  if (target.hp <= 0 || shot.hit.has(target) || Math.abs(shot.x-target.x-offsetX)>radiusX || Math.abs(shot.y-target.y-offsetY)>radiusY) return false;
  target.hp -= shot.damage;
  target.flash = .09;
  shot.hit.add(target);
  spark(shot.x, shot.y, shot.color, 3);
  if (!shot.piercing) shot.life = 0;
  return true;
}

function updateShots(dt, active) {
  for (const shot of shots) {
    if(shot.life<=0)continue;
    if (shot.kind === 'flame') {
      const previous = lateralOffset(shot.kind, shot.side, shot.age);
      shot.age += dt;
      const change = lateralOffset(shot.kind, shot.side, shot.age) - previous;
      shot.x += shot.normalX * change;
      shot.y += shot.normalY * change;
    }
    if(shot.gravity)shot.vy+=shot.gravity*dt;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if (shot.life <= 0 || shot.x < camera - 48 || shot.x > camera + W + 48 || shot.y < cameraY - 22 || shot.y > cameraY + H + 20) {
      shot.life = 0;
      continue;
    }
    if (shot.hostile) {
      if(shot.fuse!==undefined) {
        shot.fuse-=dt;
        if(shot.fuse<=0 || (shot.vy>0&&shot.y>=floorAt(shot.x)-4&&stage.mode!=='vertical')) {
          splitShot(shot);
          if(shot.kind==='grenade') {
            spark(shot.x,shot.y,'#ff9e6d',15,95);
            for(const p of active)if(pilotHit(p,shot.x,shot.y,13,12))losePilot(p);
          }
          shot.life=0;continue;
        }
      }
      for (const p of active) {
        if (p.immune <= 0 && pilotHit(p, shot.x, shot.y,shot.kind==='rock'?4:0,shot.kind==='orb'?5:0)) {
          losePilot(p);
          shot.life = 0;
          break;
        }
      }
      continue;
    }
    for(const incoming of shots) {
      if(shot.life<=0)break;
      if(!incoming.intercept||incoming.life<=0||Math.hypot(shot.x-incoming.x,shot.y-incoming.y)>11)continue;
      incoming.life=0;
      spark(incoming.x,incoming.y,'#ffbd83',9,72);
      if(!shot.piercing)shot.life=0;
    }
    for (const pod of pods) {
      if (shot.life <= 0) break;
      if (!hitTarget(shot, pod, 16, 9)) continue;
      drops.push({ x: pod.x, y: pod.y, vy: -32, weapon: pod.weapon, life: 16 });
      score += 150;
      spark(pod.x, pod.y, '#ffc975', 14, 100);
    }
    for (const e of enemies) {
      if (shot.life <= 0) break;
      if (!coveredFoe(e) && hitTarget(shot, e, 12, e.type === 'runner' ? 13 : 10) && e.hp <= 0) {
        score += e.type === 'runner' ? 110 : 240;
        spark(e.x, e.y, '#ffaf6b', 12, 95);
        tone(117, .095, 'triangle', 55, .033);
      }
    }
    for(const item of [...obstacles,routeStop(),...rails.filter(r=>r.kind==='cart')]) {
      if(!item||shot.life<=0)continue;
      const cart=item.kind==='cart';
      if(hitTarget(shot,item,cart?item.width/2:item.role==='tank'?29:item.role==='maw'?24:14,item.role==='tank'?20:14,
        cart?item.width/2:0,cart?7:0)&&item.hp<=0) {
        spark(item.x,item.y,'#ffd695',26,109);score+=350;
        if(item.id!==undefined)say(item.role==='tank'?'装甲车击破 · 通路开放':'菌闸破裂 · 通路开放',1.8);
      }
    }
    if(shot.life>0&&boss.active&&boss.parts?.length) {
      strikeBattle(shot);
      if(state==='transition')break;
      continue;
    }
    if (shot.life > 0 && boss.active && hitTarget(shot, boss, 27, 25)) {
      ui.bossBar.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
      if (boss.hp <= 0) {
        score += 1800 + stageIndex * 250;
        for (let i = 0; i < 7; i++) spark(boss.x + i * 8 - 24, boss.y + Math.sin(i) * 20, i % 2 ? '#ff864e' : '#fff1a6', 14, 145);
        completeStage();
        break;
      }
    }
  }
  shots = shots.filter(shot => shot.life > 0);
}

function collectSupply(p, type, x, y) {
  if (type === 'boost') p.boosted = true;
  else if(type==='shield')p.shield=10;
  else if(type==='clear'){
    for(const e of enemies)if(e.hp>0&&e.x>=camera&&e.x<=camera+W){e.hp=0;spark(e.x,e.y,'#ffca81',12);}
    for(const shot of shots)if(shot.hostile)shot.life=0;
  }
  else p.weapon = type;
  const item = supplies[type];
  say(`P${p.index + 1} · ${item.label}`, 1.3);
  score += 250;
  spark(x, y, item.color, 12);
  tone(360, .18, 'triangle', 820);
}

function updateSupplies(dt, active) {
  for (const pod of pods) {
    if(pod.fixed)continue;
    pod.x += Math.sin(elapsed * 1.95) * 21 * dt;
    pod.y += Math.cos(elapsed * 2.35) * 13 * dt;
  }
  for (const drop of drops) {
    const floor = Math.min(floorAt(drop.x),stage.swim?FOREST_WATER_Y:Infinity) - 9;
    const before = drop.y;
    drop.life -= dt;
    drop.vy += 392 * dt;
    drop.y = Math.min(floor, drop.y + drop.vy * dt);
    for (const [left, width, top] of stage.ledges) {
      if (drop.x >= left && drop.x < left + width && before <= top - 9 && drop.y >= top - 9) drop.y = top - 9;
    }
    if (drop.y === floor || drop.y < before && drop.vy > 0) drop.vy = 0;
    for (const p of active) {
      if (Math.abs(drop.x - p.x) < 15 && Math.abs(drop.y - p.y + 11) < 17) {
        collectSupply(p, drop.weapon, drop.x, drop.y);
        drop.life = 0;
        break;
      }
    }
  }
  drops = drops.filter(drop => drop.life > 0 && drop.y < H + 10);
}

function hazardPhase(type, offset) {
  const phase = (elapsed + offset) % (type.startsWith('flame') ? 4.2 : type === 'steam' ? 3.85 : 3.4);
  if (phase < 1.45) return 'idle';
  return phase < 2.35 ? 'warning' : 'active';
}

function hazardBounds(x,width,type) {
  const floor=Math.min(floorAt(x),236);
  if(type==='flameSide')return [x,floor-34,width,32];
  if(type==='fork')return [x,floor-64,width,64];
  if(type==='flameDown')return [x,floor-89,width,86];
  if(type==='flameUp')return [x,floor-63,width,63];
  const height=type==='steam'?55:13;
  return [x,floor-height,width,height];
}

function updateHazards(active) {
  for (const [x, width, type, offset] of stage.hazards) {
    if (hazardPhase(type, offset) !== 'active') continue;
    const [left,top,w,h]=hazardBounds(x,width,type);
    for (const p of active) {
      if (p.x >= left - 4 && p.x <= left+w + 4 && p.y > top && p.y - (p.prone ? 10 : 23) < top+h) losePilot(p);
    }
  }
}

function updateCamera(dt, active) {
  const vertical = stage.mode === 'vertical';
  let reached = -1;
  if (vertical) {
    const lead = Math.min(...active.map(p => p.y));
    const desired = boss.active ? stage.summit - 199 : lead - 143;
    const trailing = active.length === 2 ? Math.max(...active.map(p => p.y)) - H + 29 : -Infinity;
    const target = Math.max(desired, trailing, cameraY - 300 * dt);
    cameraY = Math.max(stage.summit - 199, Math.min(cameraY, target));
    updateProgress(Math.min(.93, (218 - lead) / (218 - stage.summit) * .93));
    reached = stage.checkpoints.findLastIndex(({ y }) => active.some(p => p.ground && p.y <= y + 1));
  } else {
    const lead = Math.max(...active.map(p => p.x));
    const desired = boss.active ? stage.width - W : lead - W * .55;
    const trailing = active.length === 2 ? Math.min(...active.map(p => p.x)) - 18 : Infinity;
    const target = Math.min(desired, trailing, camera + 300 * dt);
    camera = clamp(Math.max(camera, target), 0, stage.width - W);
    updateProgress(boss.active ? .95 : lead / stage.width);
    reached = stage.checkpoints.findLastIndex(x => lead >= x);
  }
  if (reached > checkpointIndex) {
    checkpointIndex = reached;
    say(`检查点 ${checkpointIndex + 1} / ${stage.checkpoints.length}`, 1.45);
  }
}

function update(dt) {
  sceneryTime += dt;
  if (messageTime > 0 && (state === 'playing' || state === 'transition' || state === 'title')) {
    messageTime -= dt;
    if (messageTime <= 0) ui.message.hidden = true;
  }
  if (state === 'paused' || state === 'title' || state === 'over' || state === 'won') return;
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += dt * 126;
    particle.life -= dt;
  }
  particles = particles.filter(p => p.life > 0);
  if (state === 'transition') {
    transition -= dt;
    if (transition > 0) return;
    if (stageIndex === STAGES.length - 1) {
      state = 'won';
      showModal('任务完成', '讯号已恢复', `全部 8 关通关 · 得分 ${score}`, '再玩一局');
    } else {
      const out = party.map(p => p.out);
      loadStage(stageIndex + 1, party);
      party.forEach((p, index) => { p.out = out[index]; });
      state = 'playing';
      const hint = stage.mode === 'vertical' ? ' · 沿平台向上攀登' : stage.mode === 'corridor' ? ' · 对准门锁射击' : '';
      say(stage.name + hint, 2.2);
    }
    return;
  }
  elapsed += dt;
  if (stage.mode === 'corridor') {
    updateCorridor(dt);
    refreshHud();
    return;
  }
  updateRails(elapsed);
  for (const p of party) updatePilot(p, dt);
  if (state !== 'playing') return;
  const active = party.filter(p => !p.dead && !p.out);
  if (active.length) updateCamera(dt, active);
  updateRouteEncounters(dt,active);
  if (state !== 'playing') return;
  updateHazards(active);
  if (state !== 'playing') return;
  updateEnemies(dt, active);
  if (state !== 'playing') return;
  updateBoss(dt, active);
  if (state !== 'playing') return;
  updateShots(dt, active);
  if (state === 'playing') updateSupplies(dt, active);
  refreshHud();
}

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function poly(color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y)));
  ctx.closePath();
  ctx.fill();
}

function line(color, width, x, y, endX, endY) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(x), Math.round(y));
  ctx.lineTo(Math.round(endX), Math.round(endY));
  ctx.stroke();
}

function drawBackground(view, preview) {
  rect(0, 0, W, H, '#173538');
  ctx.imageSmoothingEnabled = false;
  const row=expeditionRows[stage.zone];
  if(row!==undefined&&expeditionBackdrop.complete&&expeditionBackdrop.naturalWidth) {
    const rowHeight=expeditionBackdrop.naturalHeight/3;
    const sourceHeight=rowHeight-12;
    const sourceWidth=sourceHeight*W/H;
    const travel=expeditionBackdrop.naturalWidth-sourceWidth;
    ctx.drawImage(expeditionBackdrop,travel*(.10+.83*view/stage.width),row*rowHeight+6,sourceWidth,sourceHeight,0,0,W,H);
  } else if (backdrop.complete && backdrop.naturalWidth) {
    const sourceW = Math.min(backdrop.naturalWidth * .82, backdrop.naturalHeight * W / H);
    const sourceY = (backdrop.naturalHeight - sourceW * H / W) * .46;
    const travel = backdrop.naturalWidth - sourceW;
    const sourceX = travel * (.37 + (view / stage.width) * .55);
    ctx.drawImage(backdrop, sourceX, sourceY, sourceW, sourceW * H / W, 0, 0, W, H);
  }
  ctx.globalAlpha = preview ? .08 : stageIndex === 0 ? .14 : stage.zone==='hangar'?.43:row===undefined?.36:.13;
  rect(0, 0, W, H, stage.sky);
  ctx.globalAlpha = 1;
  if (stage.zone === 'fern') {
    drawRiver(view);
    drawForest(view, preview);
    return;
  }
  coast(view);
  drawStructures(view);
  drawZoneScenery(view);
  for (let i = 0; i < 28; i++) {
    const t = sceneryTime * (7 + noise(i + 39) * 21);
    const x = ((i * 83.5 + t - view * .43) % (W + 90) + W + 90) % (W + 90) - 35;
    const y = 47 + noise(i + 1) * 161;
    if (stage.zone === 'storm' || stage.zone === 'core') {
      const rainY = ((y + sceneryTime * (128 + (i % 3) * 12)) % H);
      line('#a5d5d45b', 1, x, rainY, x - 4, rainY + 9);
    } else {
      rect(x, y + Math.sin(t * .17) * 8, i % 5 === 0 ? 2 : 1, 1, i % 5 === 0 ? '#ffd790a6' : '#b7e7c776');
    }
  }
}

function coast(view) {
  const waterY = 251;
  rect(0, waterY, W, H - waterY, '#0b292e');
  rect(0, waterY, W, 2, '#5caca493');
  for (let i = 0; i < 27; i++) {
    const x = ((i * 69 - view * .55 + sceneryTime * (i % 4 + 6)) % 550 + 550) % 550 - 28;
    rect(x, waterY + 2 + (i * 7) % 17, 4 + i % 19, 1, i % 3 ? '#45958a84' : '#b2ded385');
  }
}

function drawStructures(view) {
  const z = stage.zone;
  if (z === 'cave') {
    for (let i = 0; i < 10; i++) {
      const x = i * 66 - view * .11;
      const h = 24 + noise(i + 44) * 46;
      poly('#112d3ae0', [[x - 35, 0], [x + 42, 0], [x + 23, h * .55], [x + 10, h], [x + 2, h * .63]]);
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 108 + i * 166 - view * .26;
    if (x < -110 || x > W + 100) continue;
    const top = 59 + noise(i + stageIndex * 5) * 86;
    const light = z === 'core' || z === 'storm' ? '#fb9c72a6' : '#dce3aa94';
    if (z === 'cable' || z === 'antenna' || z === 'storm') {
      line('#193137d9', 4, x, top, x, 230);
      rect(x - 22, top + 12, 44, 4, '#1d373bdb');
      line('#122b30c0', 1, x, top + 13, x + 166, top + 21);
      line('#122b30c0', 1, x + 2, top + 40, x + 164, top + 49);
      rect(x - 1, top - 2, 3, 3, light);
      if (z === 'antenna') poly('#24414be8', [[x - 31, top - 1], [x + 14, top + 15], [x + 30, top + 6], [x + 19, top + 28], [x - 10, top + 24]]);
    } else {
      const width = z === 'quarry' ? 75 : 43;
      rect(x, top + 19, width, 156, '#1a373bb8');
      rect(x + width - 15, top + 21, 11, 148, '#0b292fac');
      rect(x - 4, top + 17, width + 8, 4, '#49716f9e');
      for (let y = top + 32; y < 213; y += 19) rect(x + 6, y, width - 25, 2, light);
      if (z === 'water') rect(x + width + 9, top + 34, 11, 133, '#60cbe157');
      if (z === 'core') rect(x + width / 2, top, 3, 19, light);
    }
  }
}

function drawPlatforms(view) {
  const [dark, mid, rim] = stage.rock;
  for (const [index, [left, right, y]] of stage.ground.entries()) {
    if (right < view || left > view + W || y > cameraY + H) continue;
    const x = left - view;
    const length = right - left;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(x), y - 9, length, H - y + 9);
    ctx.clip();
    rect(x, y, length, H - y, '#111f25');
    for (let column = Math.max(0, Math.floor((view - left) / 26)); x + column * 26 < Math.min(W, right - view); column++) {
      const xx = x + column * 26;
      const size = Math.min(26, right - left - column * 26);
      const offset = noise(column + left) * 10;
      poly(dark, [[xx, y + 7], [xx + size - 3, y + 8], [xx + size, y + 27 + offset], [xx + size - 6, H], [xx + 4, H], [xx + 1, y + 27]]);
      poly(mid, [[xx + 3, y + 8], [xx + size - 4, y + 8], [xx + size - 2, y + 18 + offset], [xx + 11, y + 30 + offset], [xx + 4, y + 23]]);
      rect(xx + 5, y + 12 + offset, Math.max(1, size / 3), 3, rim);
      rect(xx + size - 8, y + 38 + offset, Math.min(5, size), 3, mid);
      if (stage.zone === 'cable') {
        const a = Math.min(10, size);
        poly('#1b5949', [[xx, y], [xx + a / 2, y - 4 - offset * .3], [xx + a, y - 2], [xx + a * 1.4, y], [xx + a, y + 6]]);
        rect(xx + a / 2, y - 3 - offset * .3, 3, 2, '#73c398');
      }
    }
    rect(x, y, length, 2, rim);
    rect(x, y + 3, length, 3, dark);
    if (stage.zone === 'fern') drawForestBank(left, right, y, view);
    const before = stage.ground[index - 1];
    const after = stage.ground[index + 1];
    const leftLip = before && (before[1] !== left || Math.abs(before[2] - y) > STEP_HEIGHT);
    const rightLip = after && (after[0] !== right || Math.abs(after[2] - y) > STEP_HEIGHT);
    for (const lip of [leftLip ? x : null, rightLip ? x + length - 10 : null]) {
      if (lip === null) continue;
      rect(lip, y, 10, 4, '#322c2f');
      rect(lip + 1, y, 3, 4, '#ffc174');
      rect(lip + 6, y, 3, 4, '#ffc174');
      rect(lip + 2, y + 6, 6, 2, '#dc9c63');
    }
    ctx.restore();
  }
  for (const [left, length, y] of stage.ledges) {
    const x = left - view;
    if (x + length < 0 || x > W || y > cameraY + H || y < cameraY - 16) continue;
    rect(x, y, length, 3, rim);
    rect(x + 1, y + 3, length - 2, 9, dark);
    rect(x + 2, y + 12, length - 4, 2, '#111f25');
    for (let n = 5; n < length - 6; n += 14) {
      rect(x + n, y + 5, 10, 4, mid);
      rect(x + n + 1, y + 5, 2, 2, '#b1c3aeb8');
    }
    rect(x + 3, y + 3, 5, 2, '#ffb75c');
    rect(x + length - 8, y + 3, 5, 2, '#ffb75c');
  }
  for (const [index, marker] of stage.checkpoints.entries()) {
    const x = (marker.x ?? marker) - view;
    const y = marker.y ?? floorAt(marker);
    if (x < -10 || x > W + 10 || y > cameraY + H + 41 || y < cameraY - 15) continue;
    rect(x, y - 35, 2, 35, '#4e756b');
    rect(x - 3, y - 39, 8, 8, '#173933');
    rect(x - 1, y - 37, 4, 4, index <= checkpointIndex ? '#92ffd4' : '#e6b572');
  }
}

function drawMachinery(view) {
  for (const platform of rails) {
    if(platform.hp<=0)continue;
    const { originX, originY, dx, dy, width } = platform;
    const x = platform.x - view;
    const y = platform.y;
    if (x + width < -130 || x > W + 130 || y < cameraY - 140 || y > cameraY + H + 140) continue;
    const rail = originX - view + width / 2;
    line('#48777a', 3, rail, originY + 6, rail + dx, originY + dy + 6);
    line('#9bb6ad', 1, rail, originY + 5, rail + dx, originY + dy + 5);
    rect(rail - 3, originY + 4, 6, 6, '#c3a775');
    rect(rail + dx - 3, originY + dy + 4, 6, 6, '#c3a775');
    rect(x, y, width, 3, '#b2d8c3');
    rect(x + 1, y + 3, width - 2, 10, '#244951');
    if(platform.kind==='cart') {
      rect(x+3,y+5,width-6,12,'#765a53');
      for(const wheel of [9,width-15])rect(x+wheel,y+14,9,5,'#adb2a7');
    }
    for (let segment = 6; segment < width - 5; segment += 10) rect(x + segment, y + 5, 5, 3, '#ebbc73');
  }
  for (const [worldX, width, type, offset] of stage.hazards) {
    const x = worldX - view;
    if (x + width < 0 || x > W) continue;
    const floor = floorAt(worldX);
    const phase = hazardPhase(type, offset);
    if(type.startsWith('flame')||type==='fork'){
      drawTimedHazard(worldX,width,type,phase,view);
      continue;
    }
    rect(x, floor - 2, width, 5, '#282e36');
    for (let i = 2; i < width - 1; i += 7) rect(x + i, floor - 2, 4, 2, phase === 'idle' ? '#8b836d' : '#ffb46e');
    if (phase === 'idle') continue;
    const steam = type === 'steam';
    const height = phase === 'warning' ? 6 : steam ? 55 : 13;
    const color = steam ? '#eff5d7' : '#adeaff';
    ctx.globalAlpha = phase === 'warning' ? .29 + Math.sin(elapsed * 21) * .17 : .36;
    rect(x - 2, floor - height, width + 4, height, color);
    ctx.globalAlpha = 1;
    for (let i = 4; i < width; i += 7) {
      const y = (elapsed * 100 + i * 7) % height;
      if (steam) rect(x + i + Math.sin(y * .37) * 2, floor - y, 2, 3, '#fff5cf');
      else line(color, 1, x + i - 4, floor - 1, x + i, floor - y);
    }
  }
}

function drawClimbBackground() {
  const cave = stage.zone === 'cave';
  const depth = -cameraY;
  const layer = ctx.createLinearGradient(0, 0, 0, H);
  layer.addColorStop(0, cave ? '#13212c' : '#2e5453');
  layer.addColorStop(1, cave ? '#345663' : '#163a3a');
  rect(0, 0, W, H, layer);
  if (!cave && backdrop.complete && backdrop.naturalWidth) {
    const w = backdrop.naturalWidth * .72;
    const h = w * H / W;
    const available = Math.max(0, backdrop.naturalHeight - h);
    ctx.globalAlpha = .34;
    ctx.drawImage(backdrop, (backdrop.naturalWidth - w) / 2, available * (1 - clamp(depth / 1300, 0, 1)), w, h, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  const base = Math.floor(depth / 87);
  for (let i = base - 3; i < base + 5; i++) {
    const y = depth - i * 87 + 20;
    const shade = cave ? '#22505d' : '#30544dcf';
    poly(shade, [[0,y-65],[52+noise(i)*38,y-29],[67,y+25],[114+noise(i+71)*37,y+63],[0,y+95]]);
    poly(shade, [[W,y-99],[W-60,y-55],[W-73-noise(i+2)*40,y+21],[W-43,y+56],[W,y+89]]);
    rect(38, y + 14, 31, 2, '#81ad9477');
    rect(W - 69, y + 6, 31, 2, '#81ad9477');
    const height = 48 + noise(i) * 24;
    for (const x of cave ? [27, W - 26] : [118, W - 119]) {
      rect(x, y - 8, 3, 87, '#101f2b90');
      line('#294a4dad', 2, x - 22, y + 45, x + 14, y + 45 - height);
      rect(x + 4, y + 51, 3, 4, i % 3 ? '#9bb2909a' : '#ffb677');
    }
    for (let detail = 0; detail < 9; detail++) {
      const seed = i * 71 + detail;
      const x = 13 + noise(seed) * 98;
      const at = y + noise(seed + 17) * 87;
      rect(x, at, 4 + noise(seed + 56) * 8, 1, '#91a99566');
      rect(W - x, at + 13, 3 + noise(seed + 88) * 8, 1, '#91a99566');
    }
  }
  if(stage.encounter==='idol') {
    for(const [start,width] of [[58,36],[307,71]]) {
      rect(start,0,width,H,'#75d0d552');
      rect(start+3,0,width-6,H,'#377c9692');
      for(let i=0;i<33;i++) {
        const x=start+noise(i*56+start)*width;
        const at=((i*37+sceneryTime*(91+i%7*16)+depth)%298)-22;
        rect(x,at,1+i%2,10+i%19,i%4?'#91d8df7c':'#d7ffffad');
      }
    }
  }
  if (cave && cameraY < -240) {
    rect(0, H - 11, W, 11, '#197e8bee');
    for (let i = 0; i < 27; i++) rect((i * 19 + elapsed * 26) % W, H - 13 + (i % 4), 12, 1, '#a8f5da');
  }
}

function drawPilotTag(p, x, y, color) {
  if (teamSize !== 2 || state === 'title') return;
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(`P${p.index + 1}`, x, y);
}

function drawPronePilot(p, x, y, rear, skin, hair, armor, trim) {
  const outline = '#12242a';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rear ? .5 : p.face * .5, .5);
  if (rear) {
    const crawl = Math.abs(p.vx) > 0 ? Math.round(Math.sin(p.stride * .3) * 3) : 0;
    poly(outline, [[-18,-7],[-11,-16],[-7,-18],[-8,-22],[7,-23],[11,-16],[18,-8],
      [14,-1],[6,-2],[-3,-5],[-12,-1]]);
    line('#334d57', 7, -7, -8, -12 - crawl, -2);
    line('#334d57', 7, 6, -8, 13 - crawl, -2);
    rect(-8, -17, 16, 10, armor);
    rect(-5, -16, 10, 6, '#61796b');
    rect(-5, -19, 10, 3, skin);
    rect(-7, -23, 14, 5, hair);
    rect(-4, -22, 8, 2, trim);
    line(skin, 4, -8, -14, -13 + crawl, -18);
    line(skin, 4, 8, -14, 15 + crawl, -19);
    rect(14 + crawl, -23, 4, 8, '#91a8a0');
    if (p.flash > 0) rect(14 + crawl, -28, 5, 6, '#ffc674');
  } else {
    poly(outline, [[-34,-1],[-30,-8],[-16,-11],[-11,-17],[3,-18],[9,-15],[12,-20],[21,-20],
      [26,-15],[24,-8],[18,-5],[9,-3],[-10,-2]]);
    line('#304758', 6, -9, -7, -28, -5);
    line('#536b69', 2, -11, -8, -25, -6);
    rect(-34, -5, 8, 5, '#25353f');
    rect(-32, -6, 5, 2, '#657d77');
    poly(armor, [[-14,-7],[-10,-14],[3,-15],[12,-10],[8,-5],[-8,-4]]);
    rect(-8, -18, 11, 6, '#3d5b54');
    rect(-7, -17, 7, 2, '#708a72');
    rect(-4, -13, 10, 2, trim);
    rect(14, -17, 9, 9, skin);
    rect(21, -13, 4, 3, skin);
    rect(13, -20, 10, 5, hair);
    rect(14, -18, 5, 2, trim);
    rect(21, -15, 2, 2, hair);
    line(outline, 7, 8, -8, 24, -4);
    line(skin, 4, 9, -8, 24, -5);
    rect(23, -13, 19, 5, outline);
    rect(25, -12, 16, 2, '#9baca4');
    rect(30, -10, 6, 1, weapons[p.weapon].color);
    rect(41, -12, 4, 3, '#cddbd1');
    if (p.flash > 0) {
      poly('#ff9d5c', [[45,-14],[57,-10],[45,-6],[48,-10]]);
      rect(45, -11, 8, 2, '#fff2a4');
    }
  }
  ctx.restore();
  drawPilotTag(p, x, y - 17, trim);
}

function drawPilot(p, view, rear = false) {
  if (p.out || p.dead > 0 || (p.reentry && p.immune > 0 && Math.floor(p.immune * 16) % 2)) return;
  const x = Math.round(p.x - view);
  const y = Math.round(p.y);
  const trim = p.index ? '#f3ad78' : '#abe1a4';
  const armor = p.index ? '#b96651' : '#457f64';
  const deep = p.index ? '#693a47' : '#2d5047';
  const skin = p.index ? '#c68155' : '#e6ac79';
  const skinLight = p.index ? '#ebb088' : '#ffce9a';
  const skinShade = p.index ? '#844839' : '#a6614d';
  const hair = p.index ? '#46343c' : '#2b292d';
  if(p.shield>0) {
    const flicker=p.shield>2||Math.floor(p.shield*10)%2;
    if(flicker)poly('#90dddf5e',[[x-20,y-8],[x-18,y-26],[x-8,y-40],[x+13,y-38],[x+21,y-26],[x+20,y-7],[x+10,y+3],[x-13,y+3]]);
  }
  if(p.swimming) {
    rect(x-12,y-2,24,3,'#a3ded19f');
    rect(x-9,y-9,18,8,armor);rect(x+p.face*3-4,y-12,9,8,hair);
    rect(x+p.face*4-3,y-9,8,6,skin);rect(x-13,y,25,2,'#79c3bf');
    if(p.flash>0)rect(x+p.face*15-2,y-7,5,4,'#ffd18b');
    drawPilotTag(p,x,y-18,trim);
    return;
  }
  if (p.prone) {
    drawPronePilot(p, x, y, rear, skin, hair, armor, trim);
    return;
  }
  const outline = '#12242a';
  const cloth = '#304758';
  const boot = '#20313b';
  const gait = p.stride * .23;
  const running = p.ground && Math.abs(p.vx) > 0;
  const step = running ? Math.sin(gait) * 10 : p.ground ? 0 : 7;
  const bob = running ? Math.round(Math.abs(Math.cos(gait)) * 3) : 0;
  const tumbling = p.flip && p.flip.age > .036 && p.flip.age < FLIP_TIME - .023;
  ctx.save();
  ctx.translate(x, y - (tumbling ? 20 : 0));
  if (tumbling) {
    const phase = (p.flip.age - .036) / (FLIP_TIME - .059);
    ctx.rotate(p.flip.direction * Math.PI * 2 * phase);
  }
  ctx.scale((rear ? 1 : tumbling ? p.flip.direction : p.face) * .5, .5);
  if (tumbling) ctx.translate(0, 40);
  for (const [i, hip, foot] of [[-1, -5, -8 - step], [1, 5, 8 + step]]) {
    const lift = tumbling ? 13 + i * 3 : running ? Math.max(0, Math.cos(gait) * i * 10) : p.ground ? 0 : i === 1 ? 10 : 5;
    const heel = tumbling ? i * 5 : foot;
    const knee = tumbling ? 16 + i * 4 : (hip + foot) / 2 + 2;
    const hipY = -25 + bob;
    const kneeY = tumbling ? -34 + i * 4 : -14 - lift * .45;
    line(outline, 12, hip, hipY, knee, kneeY);
    line(outline, 10, knee, kneeY, heel, -5 - lift);
    line(i < 0 ? deep : cloth, 7, hip, hipY, knee, kneeY);
    line(i < 0 ? deep : armor, 5, knee, kneeY, heel, -5 - lift);
    rect(knee - 4, kneeY - 1, 7, 4, i < 0 ? '#53665d' : '#77877a');
    rect(heel - 5, -7 - lift, 11, 6, boot);
    rect(heel - 4, -8 - lift, 8, 2, '#81928a');
    rect(heel - 6, -2 - lift, 14, 2, outline);
  }
  ctx.translate(0, bob);
  const pack = rear ? -12 : -22;
  poly(outline, [[pack,-49],[pack+4,-54],[pack+15,-54],[pack+18,-47],[pack+17,-26],[pack+3,-26],[pack,-31]]);
  rect(pack + 3, -48, 12, 18, '#3c595f');
  rect(pack + 4, -46, 3, 13, '#75908b');
  rect(pack + 8, -47, 6, 2, trim);
  rect(pack + 5, -34, 8, 2, '#1e303d');
  poly(outline, [[-14,-45],[-9,-50],[10,-50],[17,-43],[16,-29],[11,-21],[-12,-21],[-17,-30]]);
  poly(deep, [[-12,-44],[-7,-47],[9,-47],[14,-43],[12,-26],[-11,-25],[-14,-30]]);
  poly(armor, [[-11,-42],[-7,-48],[7,-48],[14,-41],[10,-35],[-7,-32],[-11,-36]]);
  line(trim, 2, -8, -47, -4, -35);
  rect(-1, -40, 10, 6, deep);
  rect(0, -39, 8, 2, armor);
  rect(-7, -31, 15, 2, '#688074');
  rect(-11, -27, 23, 4, boot);
  rect(1, -26, 5, 2, '#c0a769');
  rect(-3, -52, 10, 7, skinShade);
  poly(outline, [[-11,-60],[-8,-65],[-2,-68],[9,-67],[14,-63],[15,-58],[18,-54],[14,-51],[13,-48],[2,-47],[-6,-49],[-11,-54]]);
  poly(skin, [[-8,-59],[-4,-64],[6,-65],[12,-62],[12,-57],[15,-54],[12,-53],[11,-49],[2,-49],[-5,-51],[-8,-55]]);
  poly(hair, [[-9,-59],[-7,-65],[-2,-67],[8,-66],[13,-63],[12,-60],[4,-60],[0,-56],[-6,-54],[-9,-55]]);
  rect(-7, -63, 13, 2, p.index ? '#63434a' : '#454044');
  rect(-9, -60, 11, 2, trim);
  if (rear) {
    rect(-7, -60, 17, 7, hair);
    rect(-5, -60, 15, 2, trim);
    rect(-6, -53, 15, 3, skinShade);
    rect(-8, -49, 18, 17, '#527578');
    rect(-6, -48, 14, 4, '#749694');
    rect(-5, -41, 12, 5, deep);
    rect(-3, -40, 8, 2, trim);
    rect(13, -47, 7, 18, outline);
    rect(15, -45, 3, 11, '#88a0a1');
    if (p.flash > 0) rect(15, -51, 5, 5, '#ffcc78');
  } else {
    rect(5, -59, 7, 3, skinLight);
    rect(9, -58, 2, 2, hair);
    rect(11, -55, 4, 2, skinLight);
    rect(6, -52, 5, 1, skinShade);
    rect(-4, -56, 4, 4, skinShade);
    rect(-3, -56, 2, 3, skinLight);
  }
  if (tumbling) {
    line(outline, 10, 8, -43, 18, -36);
    line(skinShade, 7, 9, -43, 18, -36);
    line(skinLight, 3, 11, -43, 18, -38);
    rect(15, -39, 8, 5, boot);
  }
  ctx.restore();
  if (!rear && (!tumbling || p.flash > 0)) {
    ctx.save();
    ctx.translate(x, y - 16);
    ctx.rotate(p.aim);
    ctx.scale(.5, .5);
    if (!tumbling) {
      line(outline, 11, 3, 0, 16, 4);
      line(armor, 7, 3, 0, 8, 3);
      line(skin, 6, 8, 3, 17, 5);
      line(skinLight, 2, 9, 2, 16, 4);
      rect(8, -6, 23, 8, outline);
      rect(9, -5, 20, 3, '#97adad');
      rect(12, -2, 9, 2, weapons[p.weapon].color);
      rect(24, -4, 7, 6, '#557375');
      rect(30, -3, 4, 4, '#cbd8ce');
    }
    if (p.flash > 0) {
      poly('#ff995d', [[33,-11],[46,-5],[56,0],[42,4],[33,10],[36,0]]);
      rect(33, -2, 14, 4, '#fff4a8');
    }
    ctx.restore();
  }
  drawPilotTag(p, x, y - 39, trim);
}

function drawEnemy(e, view) {
  if(['floater','crawler','hatchling'].includes(e.type)){drawMechanism({...e,role:e.type},view);return;}
  const x = Math.round(e.x - view);
  const y = Math.round(e.y);
  const armor = e.flash > 0 ? '#fff3b5' : '#8e4d48';
  if(coveredFoe(e)) {
    rect(x-12,y+3,24,7,'#384347');rect(x-12,y+2,24,2,'#78857c');
    rect(x-2,y+3,4,2,'#ba925a');return;
  }
  if(e.type==='roller'){rect(x-8,y-6,16,13,'#d98658');rect(x-4,y-5,8,6,'#ffdc92');return;}
  if (['runner','gunner','grenadier','sniper','diver','snowhide'].includes(e.type)) {
    const stride = Math.sin(e.age * 12) * 4;
    line('#4d3944', 4, x - 3, y + 2, x - 5 + stride, y + 8);
    line('#535366', 4, x + 2, y + 1, x + 4 - stride, y + 9);
    rect(x - 7, y - 10, 13, 12, '#212b35');
    rect(x - 5, y - 11, 9, 10, armor);
    rect(x - 5, y - 16, 9, 7, '#503745');
    rect(x + e.face * 2 - 2, y - 14, 5, 2, '#ffa879');
    rect(x - 2 + e.face * 6, y - 7, 7, 3, '#cf8a73');
  } else if (e.type === 'turret') {
    rect(x - 12, y + 4, 24, 6, '#242c35');
    rect(x - 10, y - 8, 20, 14, armor);
    rect(x - 8, y - 10, 16, 3, '#d3886f');
    rect(x - 5, y - 5, 10, 7, '#392d3a');
    rect(x - 2, y - 4, 4, 3, '#ffd084');
    rect(x + e.face * 10 - 4, y - 2, 9, 4, '#66515b');
  } else {
    const rotor = 6 + Math.floor((1 + Math.sin(sceneryTime * 22)) * 5);
    rect(x - rotor, y - 8, rotor * 2, 2, '#bbc1af');
    poly('#273242', [[x - 15, y - 2], [x - 8, y - 7], [x + 9, y - 7], [x + 14, y - 1], [x + 7, y + 6], [x - 8, y + 6]]);
    rect(x - 8, y - 4, 16, 7, armor);
    rect(x - 2, y - 1, 4, 3, '#ffe290');
  }
}

function drawPod(x, y, weapon, view) {
  x -= view;
  const item = supplies[weapon];
  poly('#272b36', [[x - 16, y], [x - 9, y - 8], [x + 9, y - 8], [x + 16, y], [x + 8, y + 7], [x - 8, y + 7]]);
  rect(x - 10, y - 5, 20, 2, '#b28365');
  rect(x - 8, y - 6, 16, 12, item.color);
  rect(x - 6, y - 4, 12, 8, '#182932');
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = item.color;
  ctx.fillText(item.letter, x, y + 3);
}

function drawPlayerShot(kind, color, x, y, dx, dy, scale = 1) {
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length * scale;
  const uy = dy / length * scale;
  const streak = (from, to, width, ink) => line(ink, width * scale, x - ux * from, y - uy * from, x - ux * to, y - uy * to);
  if (kind === 'pierce') {
    for (const segment of [0, 10, 20, 30]) {
      streak(segment, segment + 7, 4, '#457def');
      streak(segment, segment + 7, 2, color);
    }
    streak(-2, 5, 1.25, '#eeffff');
  } else if (kind === 'flame') {
    streak(1, 10, 3, '#ba4838');
    poly(color, [[x, y - 4 * scale],[x + 4 * scale, y - scale],[x + 3 * scale, y + 3 * scale],
      [x - 3 * scale, y + 3 * scale],[x - 4 * scale, y - scale]]);
    rect(x - scale, y - 2 * scale, 3 * scale, 3 * scale, '#fff1a3');
  } else if (kind === 'spread') {
    rect(x - 1.5 * scale, y - 1.5 * scale, 3 * scale, 3 * scale, color);
    rect(x, y - scale, scale, scale, '#fff3ac');
  } else {
    streak(-1, kind === 'rapid' ? 6 : kind === 'twin' ? 8 : 3, kind === 'twin' ? 2.25 : 2, color);
    streak(-1, 1, 1.25, '#fff4cf');
  }
}

function drawBoss(view) {
  if (!boss.active || boss.hp <= 0) return;
  if(boss.parts?.length){drawBattle(view);return;}
  const x = Math.round(boss.x - view);
  const y = Math.round(boss.y);
  const hovering = stage.pattern === 'core' || stage.pattern === 'dive';
  const accent = ['#8ed6a7','#82d0ee','#ffd58c','#ff996c','#b6b1ff','#82f4e3','#ffb4e2','#ffc193'][stageIndex];
  const shell = boss.flash > 0 ? '#ffe2ab' : stage.rock[1];
  if (hovering) {
    line('#c7ddb4aa', 2, x - 37, y - 29, x + 37, y - 29);
    rect(x - 6, y - 28, 12, 6, '#374653');
    rect(x - 16, y + 24, 5, 6 + Math.floor(sceneryTime * 28) % 6, '#ffa96c');
    rect(x + 11, y + 24, 5, 6 + Math.floor(sceneryTime * 28) % 6, '#ffa96c');
  } else {
    rect(x - 27, y + 17, 54, 14, '#242836');
    for (let offset = -23; offset <= 23; offset += 8) rect(x + offset, y + 24, 5, 2, shell);
  }
  poly('#252d3c', [[x - 26, y - 12], [x - 13, y - 25], [x + 15, y - 25], [x + 27, y - 12], [x + 27, y + 14], [x + 17, y + 23], [x - 19, y + 23], [x - 26, y + 12]]);
  poly(shell, [[x - 22, y - 11], [x - 11, y - 21], [x + 14, y - 21], [x + 23, y - 10], [x + 22, y + 12], [x + 13, y + 19], [x - 15, y + 19], [x - 22, y + 8]]);
  rect(x - 18, y - 12, 36, 3, '#c3c3a8');
  rect(x - 21, y - 6, 42, 14, '#242a35');
  rect(x - 9, y - 9, 18, 20, '#3b343d');
  rect(x - 6, y - 6, 12, 14, accent);
  rect(x - 3, y - 4, 6, 10, '#fff4bd');
  rect(x - 29, y - 4, 10, 8, shell);
  rect(x + 19, y - 4, 10, 8, shell);
  if (stage.pattern === 'core') {
    for (const direction of [-1, 1]) {
      const xx = x + direction * (37 + Math.sin(boss.age * 3) * 5);
      rect(xx - 5, y - 15, 10, 30, '#453746');
      rect(xx - 2, y - 8, 4, 16, accent);
    }
  }
}

function drawParticles(view) {
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life * 4);
    rect(p.x - view, p.y, p.size, p.size, p.color);
  }
  ctx.globalAlpha = 1;
}

function render() {
  const preview = state === 'title';
  const view = preview ? 0 : camera;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  if (!preview && stage.mode === 'corridor') {
    drawCorridor();
    return;
  }
  if (stage.mode === 'vertical') drawClimbBackground();
  else drawBackground(view, preview);
  ctx.save();
  ctx.translate(0, -cameraY);
  drawPlatforms(view);
  if (preview) {
    drawPod(399, 150 + Math.sin(sceneryTime * 3) * 5, 'spread', 0);
    drawEnemy({ x: 451, y: 194, type: 'drone', flash: 0 }, 0);
    drawPilot({ ...pilot(0, 351, 173), immune: 0, flash: sceneryTime % 1 > .87 ? .07 : 0 }, 0);
    ctx.restore();
    return;
  }
  drawMachinery(view);
  drawRouteEncounters(view);
  for (const pod of pods) if (pod.hp > 0 && pod.y >= cameraY - 15 && pod.y <= cameraY + H + 15) {
    if(pod.fixed){rect(pod.x-view-18,pod.y-10,36,21,'#233138');rect(pod.x-view-17,pod.y-9,34,2,'#788977');}
    drawPod(pod.x, pod.y, pod.weapon, view);
  }
  for (const drop of drops) drawPod(drop.x, drop.y, drop.weapon, view);
  for (const e of enemies) if (e.hp > 0 && e.x > view - 30 && e.x < view + W + 30 && e.y > cameraY - 27 && e.y < cameraY + H + 27) drawEnemy(e, view);
  drawBoss(view);
  for (const p of party) drawPilot(p, view);
  for (const shot of shots) {
    const x = shot.x - view;
    if (shot.hostile) {
      const size=['orb','rock','disc','mortar','grenade'].includes(shot.kind)?8:5;
      rect(x-size/2,shot.y-size/2,size,size,shot.kind==='rock'?'#655e57':'#aa373c');
      rect(x-size/3,shot.y-size/3,size*.66,size*.66,shot.color??'#ffb578');
    } else {
      drawPlayerShot(shot.kind, shot.color, x, shot.y, shot.vx, shot.vy);
    }
  }
  drawParticles(view);
  ctx.restore();
}

const inputCodes = new Set([...bindings.flatMap(Object.values), ...secret]);
window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const code = event.code;
  if (code === 'Enter' && !event.repeat && (state === 'title' || state === 'paused' || state === 'over' || state === 'won')) {
    if (document.activeElement?.tagName === 'BUTTON') return;
    event.preventDefault();
    if (state === 'paused') togglePause();
    else start(state === 'title' ? 1 : teamSize);
  }
  if (code === 'Escape' || code === 'KeyP') {
    event.preventDefault();
    if (!event.repeat) togglePause();
  }
  if (code === 'KeyM' && !event.repeat) toggleSound();
  if (!inputCodes.has(code)) return;
  event.preventDefault();
  if (!event.repeat) pushInput(code);
});
window.addEventListener('keyup', event => { held.delete(event.code); });
window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (state === 'playing' || state === 'transition')) togglePause();
});
ui.solo.addEventListener('click', () => start(1));
ui.duo.addEventListener('click', () => start(2));
ui.sound.addEventListener('click', toggleSound);
ui.home.addEventListener('click', showTitle);
ui.continue.addEventListener('click', () => state === 'paused' ? togglePause() : start(teamSize));
ui.touchPause.addEventListener('click', togglePause);
ui.fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await canvas.closest('.arcade').requestFullscreen();
  } catch {
    say('当前浏览器无法切换全屏');
  }
});
document.addEventListener('fullscreenchange', () => {
  ui.fullscreen.textContent = document.fullscreenElement ? '退出全屏' : '全屏';
});
for (const button of ui.touch.querySelectorAll('[data-key]')) {
  const code = button.dataset.key;
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    pushInput(code, button.dataset.code ?? code);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, () => held.delete(code));
  }
}

let lastTime;
let accumulator = 0;
const frameStep = 1 / 120;
function frame(now) {
  accumulator += Math.min(.05, (now - (lastTime ?? now)) / 1000);
  lastTime = now;
  while (accumulator >= frameStep) {
    update(frameStep);
    pressed.clear();
    accumulator -= frameStep;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
