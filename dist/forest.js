'use strict';

const FOREST_WATER_Y = 241;
const canopyCache = new Map();
const foliagePalettes = [
  ['#183b39','#20504a','#276058','#327469','#40877a','#519186'],
  ['#11302d','#19483a','#255c48','#337155','#428363','#5a9773'],
  ['#162e2c','#1b4334','#255642','#32664e','#457559','#5d8961']
];

function forestWind(time, worldX = 0) {
  return Math.sin(time * 1.9 + worldX * .009) * 1.8 + Math.sin(time * .63 - worldX * .004) * 2.2;
}

function canopy(paletteIndex, shape) {
  const key = paletteIndex * 4 + shape;
  if (canopyCache.has(key)) return canopyCache.get(key);
  const sprite = document.createElement('canvas');
  sprite.width = 88;
  sprite.height = 46;
  const art = sprite.getContext('2d');
  const colors = foliagePalettes[paletteIndex];
  const clusters = [[18,25,17,11],[29,17,19,14],[49,16,23,15],[68,24,17,13],[48,30,30,11],[27,29,20,12]];
  for (const [index, [x, y, width, height]] of clusters.entries()) {
    const sx = x + Math.round((noise(shape * 19 + index) - .5) * 7);
    const sy = y + Math.round((noise(shape + index * 11) - .5) * 4);
    for (let n = -height; n <= height; n += 2) {
      const radius = Math.floor(Math.sqrt(1 - (n / height) ** 2) * width);
      const edge = Math.floor(noise(key + n * 23 + index * 101) * 6);
      art.fillStyle = colors[n < -4 ? 2 : n < 4 ? 1 : 0];
      art.fillRect(sx - radius + edge, sy + n, Math.max(0, radius * 2 - edge), 2);
    }
    for (let i = 0; i < 47; i++) {
      const a = Math.PI * 2 * noise(i * 5 + index * 221 + key * 13);
      const r = Math.sqrt(noise(i * 8 + index * 45 + shape * 33)) * .86;
      const px = Math.round(sx + Math.cos(a) * r * width);
      const py = Math.round(sy + Math.sin(a) * r * height);
      const light = py < sy - 3 ? 3 + i % 3 : 1 + i % 3;
      art.fillStyle = colors[light];
      art.fillRect(px, py, 2 + i % 4, i % 3 === 0 ? 2 : 1);
      if (i % 6 === 0) {
        art.fillStyle = colors[Math.min(5, light + 1)];
        art.fillRect(px, py - 1, 2, 1);
      }
    }
  }
  canopyCache.set(key, sprite);
  return sprite;
}

function drawForestTree(x, root, height, index, palette, gust) {
  const top = root - height;
  const lean = Math.round(gust + (noise(index + 283) - .5) * 15);
  const scale = height / 136;
  const width = 88 * scale;
  const crown = canopy(palette, ((index % 4) + 4) % 4);
  const trunk = palette === 0 ? '#264744' : '#263a31';
  const bark = palette === 0 ? '#456358' : '#52634b';
  const shade = palette === 0 ? '#183636' : '#172a27';
  const crownX = x + lean;
  const middleY = root - height * .49;
  poly(shade, [[x-15,root],[x-6,root-14],[x-5,middleY],[crownX-5,top+15],[crownX+1,top+9],
    [crownX+4,top+22],[x+6,middleY],[x+10,root-14],[x+19,root],[x+7,root-4],[x-2,root]]);
  poly(trunk, [[x-8,root-1],[x-2,root-15],[x-2,middleY],[crownX-2,top+17],
    [crownX+1,top+22],[x+3,middleY],[x+4,root-12],[x+11,root-2],[x+3,root-4]]);
  line(bark, 1.5, x - 3, root - 4, x + .5, middleY + 2);
  line(bark, 1, x + .5, middleY + 2, crownX, top + 22);
  for (const direction of [-1, 1]) {
    const reach = direction * (width * (.39 + noise(index * direction + 17) * .11));
    line(shade, 5, x + direction, middleY, crownX + reach * .52, top + 39 * scale);
    line(trunk, 3, crownX + reach * .52, top + 39 * scale, crownX + reach, top + 30 * scale);
    line(bark, 1.3, x + direction, middleY - 2, crownX + reach * .6, top + 35 * scale);
  }
  for (let i = 0; i < 13; i++) {
    const markY = top + 29 + noise(i * 91 + index) * (height - 37);
    const bx = x + lean * (root - markY) / height;
    rect(bx - 2 + (i % 5), markY, 1, 2 + i % 4, i % 3 ? bark : shade);
  }
  for (const [offset, level, size] of [[-21,19,.72],[20,18,.78],[0,0,1]]) {
    ctx.drawImage(crown, Math.round(crownX + offset * scale - width * size / 2), Math.round(top + level * scale - 8),
      Math.round(width * size), Math.round(46 * scale * size));
  }
  if (palette === 0) return;
  for (const [ordinal, offset] of [-24, 23, 36].entries()) {
    const vx = crownX + offset * scale;
    const start = top + (25 + ordinal * 4) * scale;
    const length = (15 + noise(index * 61 + ordinal) * 29) * scale;
    const drift = gust * (.57 + ordinal * .16);
    line('#3b6550', 1, vx, start, vx + drift * .48, start + length * .54);
    line('#4c7555', 1, vx + drift * .48, start + length * .54, vx + drift, start + length);
    for (let i = 1; i < 5; i++) {
      const direction = i % 2 ? -1 : 1;
      rect(vx + drift * i / 5 + direction * 2 - 1, start + length * i / 5, 3, 2, i % 2 ? '#407054' : '#5b8463');
    }
  }
}

function drawRiver(view) {
  const y = FOREST_WATER_Y;
  const water = ctx.createLinearGradient(0, y, 0, H);
  water.addColorStop(0, '#28706c');
  water.addColorStop(.22, '#226262');
  water.addColorStop(1, '#10373f');
  rect(0, y, W, H - y, water);
  for (let i = 0; i < 76; i++) {
    const lane = i % 13;
    const x = ((i * 87.4 + sceneryTime * (10 + lane * 1.8) - view * .79) % 541 + 541) % 541 - 52;
    const ripple = y + 1 + lane * 1.94 + Math.sin(sceneryTime * 2.4 + i) * .55;
    const span = 4 + noise(i + 421) * (13 + lane * 2.2);
    rect(x, ripple, span, lane % 5 === 0 ? 1.5 : 1, lane < 3 ? '#a4d8bcad' : i % 3 ? '#5aaba48b' : '#17444fba');
    if (i % 4 === 0) rect(x + span + 3, ripple, 3 + i % 5, 1, '#b4e1c37d');
  }
  for (const [index, [, right]] of stage.ground.entries()) {
    const next = stage.ground[index + 1];
    if (!next || next[0] === right || right - view > W || next[0] - view < 0) continue;
    for (const [edge, direction] of [[right - view, 1],[next[0] - view, -1]]) {
      for (let n = 0; n < 6; n++) {
        const foam = (n * 4 + sceneryTime * 11) % 22;
        rect(edge + direction * foam - (direction < 0 ? 4 : 0), y + 1 + n * 1.5, 4 + n % 3, 1, '#bcf0d2a6');
      }
      rect(edge + (direction < 0 ? -9 : 0), y + 1, 9, 2, '#bef9da91');
    }
  }
}

function drawForest(view, preview) {
  ctx.globalAlpha = preview ? .5 : .68;
  const parallax = view * .65;
  for (let i = Math.floor((parallax - 90) / 118); i * 118 < parallax + W + 110; i++) {
    const worldX = i * 118 + noise(i * 711 + 27) * 68;
    const x = worldX - parallax;
    drawForestTree(x, 216 + noise(i + 50) * 17, 65 + noise(i + 49) * 60, i, 0, forestWind(sceneryTime, worldX) * .58);
  }
  ctx.globalAlpha = preview ? .74 : 1;
  for (let i = Math.max(0, Math.floor((view - 92) / 142)); i * 142 < view + W + 94; i++) {
    const worldX = i * 142 + 27 + Math.floor(noise(i * 149 + 71) * 87);
    const root = floorAt(worldX);
    if (root > FOREST_WATER_Y || !groundAt(worldX - 6) || !groundAt(worldX + 6)) continue;
    drawForestTree(worldX - view, root, 106 + noise(i * 43 + 88) * 58, i, 1 + i % 2, forestWind(sceneryTime, worldX));
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 30; i++) {
    const t = sceneryTime * (14 + 17 * noise(i + 810));
    const x = ((i * 88 + t - view * .86) % 555 + 555) % 555 - 32;
    const y = 64 + noise(i * 33 + 11) * 141 + Math.sin(t * .114 + i) * 6;
    const flutter = Math.sin(t * .3 + i);
    ctx.globalAlpha = .24 + (flutter + 1) * .18;
    if (i % 3) poly(i % 2 ? '#8abd86' : '#bdd29b', [[x-2,y],[x+2,y-1],[x+4,y+flutter],[x,y+2]]);
    else line('#c1e1af', .8, x, y, x + 8 + flutter * 3, y - 1);
  }
  ctx.globalAlpha = 1;
}

function drawForestBank(left, right, y, view) {
  const wind = forestWind(sceneryTime, view);
  for (let ix = Math.max(left, left + Math.floor((view - left) / 9) * 9); ix < Math.min(right, view + W + 7); ix += 9) {
    if (ix < left + 4 || ix > right - 5) continue;
    const x = ix - view;
    const seed = noise(ix + 20);
    const top = 2 + Math.floor(seed * 5);
    poly('#234e3c', [[x-3,y+3],[x-4,y-1],[x-1+wind*.4,y-top],[x+2,y-2],[x+4+wind*.35,y-top+1],[x+5,y+2]]);
    rect(x - 3, y + 1, 6, 2, '#4b8d61');
    rect(x - 2 + wind * .35, y - top + 1, 2, 2, '#80a96d');
    rect(x + 1, y + 8 + seed * 20, seed < .4 ? 4 : 2, 1, '#568671b8');
    rect(x - 1, y + 20 + seed * 32, 6, 2, '#2d5452');
  }
}
