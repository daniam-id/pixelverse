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
  i: 'ink',
  N: 'midnightIndigo',
  V: 'duskViolet',
  X: 'portalViolet',
  E: 'weatheredStone',
  w: 'warmLimestone',
  c: 'cloudCream',
  f: 'foam',
  q: 'deepTeal',
  a: 'aqua',
  Y: 'runeCyan',
  F: 'foam',
  b: 'sepia',
  h: 'shadowStone',
} as const;

const RAMPS: Record<string, Ramp> = {
  violet: ['ink', 'midnightIndigo', 'duskViolet', 'portalViolet'],
  pale: ['weatheredStone', 'warmLimestone', 'cloudCream', 'foam'],
  rune: ['deepTeal', 'aqua', 'runeCyan', 'foam'],
  leather: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
};

const GLOW = ['rune'];

const part = (rows: string[]) => {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`stranger: row ${i} is ${r.length} wide, expected ${w}: ${r}`);
  });
  return PixelCanvas.fromRows(rows, L);
};

// ── down view ─────────────────────────────────────────────────────────────────
const hoodDown = part([
  '.........VVVV.........',
  '........VVVVVV........',
  '.......VVVVVVVV.......',
  '......VVVVVVVVVV......',
  '.....VVVVVVVVVVVV.....',
  '....VVVVVVVVVVVVVV....',
  '...VVVVVVVVVVVVVVVV...',
  '..VVVVVVNNNNNNNNVVVV..',
  '..VVVVVNNNNNNNNNNVVV..',
  '..VVVVNNNNNNNNNNNNVV..',
  '..VVVNNNccwwwwwwNNNV..',
  '..VVVNNcYFwwwwYFcNNV..',
  '..VVVNNcYFwwwwYFcNNV..',
  '..VVVNNccwwwwwwccNNV..',
  '..VVVNNccwwwwwwccNNV..',
  '...VVNNNccwwwwccNNV...',
  '....VNNNNccwwccNNV....',
  '.....VVNNNNNNNNVV.....',
]);

const cloakDown = part([
  '..VVVVVVVVVVVVVVVV..',
  '.VVVVVVVVVVVVVVVVVV.',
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
  'VVVVVVVVVVVVVVVVVVVV',
]);

const cloakHemDown = part([
  '.VVVVVVVVVVVVVVVVVVVV.',
  '.VVVVVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVVVV',
  'V.VV.VVV.VVVV.VVV.VV.V',
  '.V..V...V..V..V...V..V',
]);

const beltDown = part([
  'bbbbbbbbbbbbbb',
  'bccYcccccccccb',
  'bbbbbbbbbbbbbb',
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
  'VVVVV',
  'ccccc',
  'ccccc',
  'ccccc',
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
  'VVVVV',
  'ccccc',
  'ccccc',
  'ccccc',
]);

const legLeftDown = part([
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
  'NNNNN.',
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
  '.NNNNN',
  '.NNNNN',
  'VVVVVV',
  'VVVVVV',
  'VVVVVV',
  'iiiiii',
]);

const wispDown = part([
  '..aa..',
  '.aYYa.',
  'aYFFYa',
  'YFYYFY',
  '.aYYa.',
  '..aa..',
]);

function downLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: cloakHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: cloakDown, x: 14, y: 22 + b, big: false },
    { canvas: beltDown, x: 17, y: 36 + b, line: false },
    { canvas: hoodDown, x: 13, y: 2 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: wispDown, x: 34 + pose.armB[0] + pose.prop[0], y: 42 + pose.armB[1] + pose.prop[1] + b, shade: false },
  ];
}


// ── up view ───────────────────────────────────────────────────────────────────
const cloakUp = part([
  '..VVVVVVVVVVVVVVVV..',
  '.VVVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVaaVVVVVVVVV',
  'VVVVVVVVaYYaVVVVVVVV',
  'VVVVVVVaYFFYaVVVVVVV',
  'VVVVVVaYFFFFYaVVVVVV',
  'VVVVVVVaYFFYaVVVVVVV',
  'VVVVVVVVaYYaVVVVVVVV',
  'VVVVVVVVVaaVVVVVVVVV',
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
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
]);

const hoodUp = part([
  '.........VVVV.........',
  '........VVVVVV........',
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

// ── left view (facing left) ───────────────────────────────────────────────────
const hoodLeft = part([
  '.......VVVVV......',
  '.....VVVVVVVVV....',
  '....VVVVVVVVVVV...',
  '...VVVVVVVVVVVVV..',
  '..VVVVVVVVVVVVVVV.',
  '..VVVVVVVVVVVVVVVV',
  '.VVVVVVNNNNNNVVVVV',
  '.VVVVVNNNNNNNNVVVV',
  '.VVVVNNccwwwwNNVVV',
  '.VVVVNNccYFwwNNVVV',
  '.VVVVNNccwwwwNNVVV',
  '.VVVVNNccwwwwNNVVV',
  '.VVVVNNccwwwwNNVVV',
  '.VVVVNNccwwwwNNVVV',
  '.VVVVNNccwwwwNNVVV',
  '..VVVNNNccwwwNNVV.',
  '...VVNNNNccwwNNV..',
  '....VVNNNNNNNNVV..',
]);

const cloakLeft = part([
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
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVV',
]);

const cloakHemLeft = part([
  '.VVVVVVVVVVVVVVVVVV.',
  '.VVVVVVVVVVVVVVVVVV.',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'VVVVVVVVVVVVVVVVVVVV',
  'V.VV.VVV.VVVV.VVV.VV',
  '.V..V...V..V..V...V.',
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
  '.VVVV..',
  '.VVVV..',
  '.VVVV..',
  'cccc...',
  'cccc...',
  'cccc...',
]);

const legSide = part([
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  '.NNNNNN',
  'VVVVVVV',
  'VVVVVVV',
  'VVVVVVV',
  'iiiiiii',
]);

function upLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: cloakHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: cloakUp, x: 14, y: 22 + b, big: false },
    { canvas: hoodUp, x: 13, y: 2 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: wispDown, x: 34 + pose.armB[0] + pose.prop[0], y: 42 + pose.armB[1] + pose.prop[1] + b, shade: false },
  ];
}

function leftBodyLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legSide, x: 19 + pose.legB[0], y: 46 + pose.legB[1] + b, shade: -1 },
    { canvas: legSide, x: 21 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: cloakHemLeft, x: 14 + pose.cloak, y: 42 + b, big: false },
    { canvas: cloakLeft, x: 15, y: 22 + b, big: false },
    { canvas: hoodLeft, x: 14, y: 2 + pose.head + b },
    { canvas: armLeftSide, x: 15 + pose.armA[0], y: 26 + pose.armA[1] + b },
  ];
}

function drawLeft(pose: Pose): PixelCanvas {
  const c = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false });
  const b = pose.bob;
  c.stamp(wispDown, 11 + pose.prop[0], 42 + pose.prop[1] + b, { ramps: RAMPS, line: false });
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawRight(pose: Pose): PixelCanvas {
  const body = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false }).mirrorX();
  const b = pose.bob;
  body.stamp(wispDown, 31 - pose.prop[0], 42 + pose.prop[1] + b, { ramps: RAMPS, line: false });
  return body.edgeLight({ ramps: RAMPS, side: 'left' }).outline({ ramps: RAMPS, lit: true });
}

export const stranger = defineCharacter({
  id: 'stranger',
  renderFrame(anim: AnimName, frame: number): PixelCanvas {
    const pose = poseFor(anim, frame);
    if (anim.endsWith('_up')) return composeFrame(upLayers(pose), { ramps: RAMPS, glow: GLOW });
    if (anim.endsWith('_left')) return drawLeft(pose);
    if (anim.endsWith('_right')) return drawRight(pose);
    return composeFrame(downLayers(pose), { ramps: RAMPS, glow: GLOW });
  },
});
