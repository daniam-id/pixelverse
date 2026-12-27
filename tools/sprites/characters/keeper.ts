import {
  PixelCanvas,
  composeFrame,
  defineCharacter,
  poseFor,
  type AnimName,
  type Layer,
  type Pose,
  type Ramp,
} from '../kit';

const L = {
  N: 'midnightIndigo',
  V: 'duskViolet',
  X: 'portalViolet',
  C: 'cloudCream',
  q: 'deepTeal',
  a: 'aqua',
  Y: 'runeCyan',
  F: 'foam',
  s: 'sepia',
  w: 'warmLimestone',
  c: 'cloudCream',
  k: 'parchment',
  i: 'ink',
  h: 'shadowStone',
  A: 'autumnAmber',
  g: 'gold',
  G: 'sunGold',
  b: 'sepia',
  l: 'autumnAmber',
} as const;

const RAMPS: Record<string, Ramp> = {
  indigo: ['midnightIndigo', 'duskViolet', 'portalViolet', 'cloudCream'],
  rune: ['deepTeal', 'aqua', 'runeCyan', 'foam'],
  skin: ['sepia', 'warmLimestone', 'cloudCream', 'parchment'],
  hair: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
  brass: ['sepia', 'gold', 'sunGold', 'cloudCream'],
  leather: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
};

const GLOW = ['rune'];

const part = (rows: string[]) => {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`keeper: row ${i} is ${r.length} wide, expected ${w}: ${r}`);
  });
  return PixelCanvas.fromRows(rows, L);
};

// ── down view ─────────────────────────────────────────────────────────────────
const hoodDown = part([
  '.........VVVV.........',
  '........VXVVVV........',
  '.......VVVVVVVV.......',
  '......VVVVVVVVVV......',
  '.....VVVVVVVVVVVV.....',
  '....VVVVVVVVVVVVVV....',
  '...VVVVggggggggVVVV...',
  '..VVVVVVYYYYYYYYVVVV..',
  '..VVVVVYwwwwwwwwYVVV..',
  '..VVVVYcwwwwwwwwsYVV..',
  '..VVVYcciwcwiwwssYVV..',
  '..VVVYcciwcwiwwssYVV..',
  '..VVVYccwwwswwwwsYVV..',
  '..VVVYccwwwwwwwwsYVV..',
  '..VVVYccwwwsswwwsYVV..',
  '...VVYcwwwwwwwwsYVV...',
  '....VYcwwwwwwssYV.....',
  '.....VVYYYYYYYYVV.....',
]);

const robeDown = part([
  '..VVVVVVVVVVVVVVVV..',
  '.VVVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
]);

const robeHemDown = part([
  '.VVVVVVVVVYYVVVVVVVVV.',
  '.VVVVVVVVVYYVVVVVVVVV.',
  '.VVVVVVVVVYYVVVVVVVVV.',
  'VVVVVVVVVVYYVVVVVVVVVV',
  'VVVVVVVVVVYYVVVVVVVVVV',
  'aaaaaaaaaaaaaaaaaaaaaa',
]);

const armLeftDown = part([
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'YYYYY',
  'wwwww',
  'wwwww',
  'wwwww',
]);

const armRightDown = part([
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'VVVVV',
  'YYYYY',
  'wwwww',
  'wwwww',
  'wwwww',
]);

const legLeftDown = part([
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'VVVVVV',
  'VVVVVV',
  'VVVVVV',
  'VVVVVV',
  'VVVVVV',
  'iiiiii',
]);

const legRightDown = part([
  '.NNNNN',
  '.NNNNN',
  '.NNNNN',
  '.NNNNN',
  '.NNNNN',
  '.NNNNN',
  'VVVVVV',
  'VVVVVV',
  'VVVVVV',
  'VVVVVV',
  'VVVVVV',
  'iiiiii',
]);

const crystalDown = part([
  '..YY..',
  '.YFFY.',
  'YFFFFY',
  'YFYYFY',
  '.YFFY.',
  '..YY..',
]);

const sashDown = part([
  'VVVVVVVVgGGgVVVVVVVV',
  'NNNNNNNNggggNNNNNNNN',
]);

function downLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: robeHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: robeDown, x: 14, y: 24 + b, big: false },
    { canvas: sashDown, x: 14, y: 35 + b, line: false },
    { canvas: hoodDown, x: 13, y: 5 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: crystalDown, x: 9 + pose.cloak, y: 37 + pose.prop[1] + b, shade: false },
  ];
}


// ── up view ───────────────────────────────────────────────────────────────────
const hoodUp = part([
  '.........VVVV.........',
  '........VXVVVV........',
  '.......VVVVVVVV.......',
  '......VVVVVVVVVV......',
  '.....VVVVVVVVVVVV.....',
  '....VVVVVVVVVVVVVV....',
  '...VVVVVVVVVVVVVVVV...',
  '..VVVVVVVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVVVVV..',
  '...VVVVVVVVVVVVVVVV...',
  '....VVVVVVVVVVVVVV....',
  '.....VVVVVVVVVVVV.....',
]);

const robeUp = part([
  '..VVVVVVVVVVVVVVVV..',
  '.VVVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVYFFYVVVVVVVV',
  'VVVVVVVYFFFFYVVVVVVV',
  'VVVVVVYFFYYFFYVVVVVV',
  'VVVVVVVYFFFFYVVVVVVV',
  'VVVVVVVVYFFYVVVVVVVV',
  'VVVVVVVVVYYVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
]);

// ── left view (facing left) ───────────────────────────────────────────────────
const hoodLeft = part([
  '.......VVVVV......',
  '.....VVVVVVVVV....',
  '....VVVVVVVVVVV...',
  '...VVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVV.',
  '..VVVVVVVVVVVVVVVV',
  '.VVVVVVYYYYYYVVVVV',
  '.VVVVVYwwwwwwYVVVV',
  '.VVVVYcwwwwwwsYVVV',
  '.VVVVYcciwcwwsYVVV',
  '.VVVVYcciwcwwsYVVV',
  '.VVVVYccwwwswsYVVV',
  '.VVVVYccwwwwwsYVVV',
  '.VVVVYccwwwwwsYVVV',
  '.VVVVYccwwwwwsYVVV',
  '..VVVYcwwwwwsYVVV.',
  '...VVYcwwwwsYVVV..',
  '....VVYYYYYYVVV...',
]);

const robeLeft = part([
  '..VVVVVVVVVVVVVVV..',
  '.VVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
]);

const robeHemLeft = part([
  '.VVVVVVVVVVVVVVVVVV.',
  '.VVVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'YYYYYYYYYYYYYYYYYYYY',
]);

const armLeftSide = part([
  '...VVVV',
  '...VVVV',
  '..VVVV.',
  '..VVVV.',
  '..VVVV.',
  '.VVVV..',
  '.VVVV..',
  '.VVVV..',
  '.VVVV..',
  '.VVVV..',
  '.YYYY..',
  '.YYYY..',
  'wwww...',
  'wwww...',
  'wwww...',
  'wwww...',
]);

const legSide = part([
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  'VVVVVVV',
  'VVVVVVV',
  'VVVVVVV',
  'VVVVVVV',
  'VVVVVVV',
  'iiiiiii',
]);

const mantleUp = part([
  '..VVVVVVVVVVVVVVVVVVVV..',
  '.VVVVVVVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVVVVVV',
  'YYYYYYYYYYYYYYYYYYYYYYYY',
  '.VVVVVVVVVVVVVVVVVVVVVV.',
  '..VVVVVVVVVVVVVVVVVVVV..',
]);

function upLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: robeHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: robeUp, x: 14, y: 24 + b, big: false },
    { canvas: sashDown, x: 14, y: 35 + b, line: false },
    { canvas: mantleUp, x: 12, y: 23 + b },
    { canvas: hoodUp, x: 13, y: 5 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: crystalDown, x: 9 + pose.cloak, y: 37 + pose.prop[1] + b, shade: false },
  ];
}

function leftBodyLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legSide, x: 19 + pose.legB[0], y: 46 + pose.legB[1] + b, shade: -1 },
    { canvas: legSide, x: 21 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: robeHemLeft, x: 14 + pose.cloak, y: 42 + b, big: false },
    { canvas: robeLeft, x: 15, y: 24 + b, big: false },
    { canvas: hoodLeft, x: 14, y: 5 + pose.head + b },
    { canvas: armLeftSide, x: 15 + pose.armA[0], y: 26 + pose.armA[1] + b },
  ];
}

function drawLeft(pose: Pose): PixelCanvas {
  const c = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false });
  const b = pose.bob;
  c.stamp(crystalDown, 11 + pose.prop[0], 37 + pose.prop[1] + b, { ramps: RAMPS, line: false });
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawRight(pose: Pose): PixelCanvas {
  const body = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false }).mirrorX();
  const b = pose.bob;
  body.stamp(crystalDown, 31 - pose.prop[0], 37 + pose.prop[1] + b, { ramps: RAMPS, line: false });
  return body.edgeLight({ ramps: RAMPS, side: 'left' }).outline({ ramps: RAMPS, lit: true });
}

export const keeper = defineCharacter({
  id: 'keeper',
  renderFrame(anim: AnimName, frame: number): PixelCanvas {
    const pose = poseFor(anim, frame);
    if (anim.endsWith('_up')) return composeFrame(upLayers(pose), { ramps: RAMPS, glow: GLOW });
    if (anim.endsWith('_left')) return drawLeft(pose);
    if (anim.endsWith('_right')) return drawRight(pose);
    return composeFrame(downLayers(pose), { ramps: RAMPS, glow: GLOW });
  },
});
