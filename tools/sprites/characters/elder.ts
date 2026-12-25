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
  t: 'deepPine',
  T: 'moss',
  L: 'sunlitLeaf',
  E: 'weatheredStone',
  w: 'warmLimestone',
  k: 'parchment',
  c: 'cloudCream',
  f: 'foam',
  s: 'sepia',
  i: 'ink',
  h: 'shadowStone',
  A: 'autumnAmber',
  b: 'sepia',
  l: 'autumnAmber',
  g: 'gold',
  G: 'sunGold',
  C: 'cloudCream',
  q: 'deepTeal',
  a: 'aqua',
  Y: 'runeCyan',
  F: 'foam',
} as const;

const RAMPS: Record<string, Ramp> = {
  moss: ['deepPine', 'moss', 'sunlitLeaf'],
  cream: ['weatheredStone', 'warmLimestone', 'parchment', 'cloudCream'],
  skin: ['sepia', 'warmLimestone', 'cloudCream', 'parchment'],
  beard: ['weatheredStone', 'warmLimestone', 'cloudCream', 'foam'],
  leather: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
  brass: ['sepia', 'gold', 'sunGold', 'cloudCream'],
  rune: ['deepTeal', 'aqua', 'runeCyan', 'foam'],
};

const GLOW = ['rune'];

const part = (rows: string[]) => {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`elder: row ${i} is ${r.length} wide, expected ${w}: ${r}`);
  });
  return PixelCanvas.fromRows(rows, L);
};

// ── down view ─────────────────────────────────────────────────────────────────
const hoodDown = part([
  '........kkkk........',
  '......kkkkkkkk......',
  '.....kkkkkkkkkk.....',
  '....kkkkkkkkkkkk....',
  '...kkkkkkkkkkkkkk...',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkTTTTTTTTTTkkk..',
  '..kkTwwwwwwwwwwTkk..',
  '..kkTcwwwwwwwwsTkk..',
  '..kkTcEEwwwEEwsTkk..',
  '..kkTcciwcwiwssTkk..',
  '..kkTcciwcwiwssTkk..',
  '..kkTccwwwwwwssTkk..',
  '..kkTccwwwwwwssTkk..',
  '..kkTccwwwwwwssTkk..',
  '...kTccwwwwwwssTk...',
  '....kTccwwwwssTk....',
  '.....kkTTTTTTkk.....',
]);

const beardDown = part([
  '..cccccc..',
  '.cccccccc.',
  '.cccccccc.',
  'cccccccccc',
  'cccccccccc',
  'cccccccccc',
  '.cccccccc.',
  '.cccccccc.',
  '..cccccc..',
  '..cccccc..',
  '...cccc...',
  '...cccc...',
  '....cc....',
  '....cc....',
  '...gGGg...',
  '....cc....',
  '....cc....',
]);

const shawlDown = part([
  '..TTTTTTTTTTTTTTTT..',
  '.TTTTTTTTTTTTTTTTTT.',
  'TTTTTTTTTTgGTTTTTTTT',
  'TTTTTTTTTTgGTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTT',
  '.TTTTTTTTTTTTTTTTTT.',
  '..TTTTTTTTTTTTTTTT..',
]);

const robeDown = part([
  '..wwwwwwwwwwwwwwww..',
  '.wwwwwwwwwwwwwwwwww.',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
]);

const robeHemDown = part([
  '.wwwwwwwwwwwwwwwwwwww.',
  '.wwwwwwwwwwwwwwwwwwww.',
  '.wwwwwwwwwwwwwwwwwwww.',
  'wwwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwwww',
  'TTTTTTTTTTTTTTTTTTTTTT',
]);

const beltDown = part([
  'bbbbbbbbbbbbbb',
  'bbbbbbgGbbbbbb',
  'bbbbbbbbbbbbbb',
]);

const armLeftDown = part([
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'TTTTT',
  'TTTTT',
  'wwwww',
  'wwwww',
  'wwwww',
]);

const armRightDown = part([
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'wwwww',
  'TTTTT',
  'TTTTT',
  'wwwww',
  'wwwww',
  'wwwww',
]);

const legLeftDown = part([
  'hhhhh.',
  'hhhhh.',
  'hhhhh.',
  'hhhhh.',
  'hhhhh.',
  'hhhhh.',
  'bbbbbb',
  'bbbbbb',
  'bbbbbb',
  'bbbbbb',
  'bbbbbb',
  'iiiiii',
]);

const legRightDown = part([
  '.hhhhh',
  '.hhhhh',
  '.hhhhh',
  '.hhhhh',
  '.hhhhh',
  '.hhhhh',
  'bbbbbb',
  'bbbbbb',
  'bbbbbb',
  'bbbbbb',
  'bbbbbb',
  'iiiiii',
]);

const staffDown = part([
  '..YY..',
  '.YFFY.',
  'YFFFFY',
  'YFYYFY',
  '.YYYY.',
  '..aa..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
]);

const pouchDown = part([
  '..bbbb..',
  '.bllllb.',
  'bllllllb',
  'bbbbbbbb',
  'blgGglb.',
  '.bbbbb..',
]);

function downLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: robeHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: robeDown, x: 14, y: 27 + b, big: false },
    { canvas: beltDown, x: 17, y: 36 + b, line: false },
    { canvas: pouchDown, x: 14, y: 38 + b },
    { canvas: shawlDown, x: 13, y: 23 + b },
    { canvas: hoodDown, x: 14, y: 6 + pose.head + b },
    { canvas: beardDown, x: 20, y: 21 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: staffDown, x: 34 + pose.armB[0] + pose.prop[0], y: 3 + pose.prop[1] },
  ];
}


// ── up view ───────────────────────────────────────────────────────────────────
const hoodUp = part([
  '........kkkk........',
  '......kkkkkkkk......',
  '.....kkkkkkkkkk.....',
  '....kkkkkkkkkkkk....',
  '...kkkkkkkkkkkkkk...',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkkk..',
  '...kkkkkkkkkkkkkk...',
  '....kkkkkkkkkkkk....',
  '.....TTTTTTTTTT.....',
]);

// ── left view (facing left) ───────────────────────────────────────────────────
const hoodLeft = part([
  '.......kkkkk......',
  '.....kkkkkkkkk....',
  '....kkkkkkkkkkk...',
  '...kkkkkkkkkkkkk..',
  '..kkkkkkkkkkkkkkk.',
  '..kkkkkkkkkkkkkkkk',
  '.kkkkkkTTTTTTkkkkk',
  '.kkkkkkTwwwwwwTkkk',
  '.kkkkkkTcEEwwwTkkk',
  '.kkkkkkTcciwcwTkkk',
  '.kkkkkkTcciwcwTkkk',
  '.kkkkkkTccwwwwTkkk',
  '.kkkkkkTccwwwwTkkk',
  '.kkkkkkTccwwwwTkkk',
  '.kkkkkkTccwwwwTkkk',
  '..kkkkkTccwwwTkkk.',
  '...kkkkkTcccTkkk..',
  '....kkkkkkkkkkk...',
]);

const beardLeft = part([
  '..cccccc',
  '.ccccccc',
  'cccccccc',
  'cccccccc',
  'cccccccc',
  '.ccccccc',
  '.ccccccc',
  '..cccccc',
  '..cccccc',
  '...ccccc',
  '...ccccc',
  '....cccc',
  '....cccc',
  '.....ccc',
  '.....cc.',
]);

const shawlLeft = part([
  '..TTTTTTTTTTTTT',
  '.TTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT',
  '.TTTTTTTTTTTTTT',
  '..TTTTTTTTTTTTT',
]);

const robeLeft = part([
  '..wwwwwwwwwwwww..',
  '.wwwwwwwwwwwwwww.',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwww',
]);

const robeHemLeft = part([
  '.wwwwwwwwwwwwwwwwww.',
  '.wwwwwwwwwwwwwwwwww.',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
  'TTTTTTTTTTTTTTTTTTTT',
]);

const armLeftSide = part([
  '...wwww',
  '...wwww',
  '..wwww.',
  '..wwww.',
  '..wwww.',
  '.wwww..',
  '.wwww..',
  '.wwww..',
  '.wwww..',
  '.wwww..',
  '.TTTT..',
  '.TTTT..',
  'wwww...',
  'wwww...',
  'wwww...',
  'wwww...',
]);

const legSide = part([
  '.hhhhhh',
  '.hhhhhh',
  '.hhhhhh',
  '.hhhhhh',
  '.hhhhhh',
  '.hhhhhh',
  'bbbbbbb',
  'bbbbbbb',
  'bbbbbbb',
  'bbbbbbb',
  'bbbbbbb',
  'iiiiiii',
]);

function upLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: robeHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: robeDown, x: 14, y: 27 + b, big: false },
    { canvas: beltDown, x: 17, y: 36 + b, line: false },
    { canvas: shawlDown, x: 13, y: 23 + b },
    { canvas: hoodUp, x: 14, y: 6 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: staffDown, x: 34 + pose.armB[0] + pose.prop[0], y: 3 + pose.prop[1] },
  ];
}

function leftBodyLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legSide, x: 19 + pose.legB[0], y: 46 + pose.legB[1] + b, shade: -1 },
    { canvas: legSide, x: 21 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: robeHemLeft, x: 14 + pose.cloak, y: 42 + b, big: false },
    { canvas: robeLeft, x: 15, y: 27 + b, big: false },
    { canvas: shawlLeft, x: 17, y: 22 + b },
    { canvas: hoodLeft, x: 14, y: 6 + pose.head + b },
    { canvas: beardLeft, x: 13, y: 20 + pose.head + b },
    { canvas: armLeftSide, x: 15 + pose.armA[0], y: 26 + pose.armA[1] + b },
  ];
}

function drawLeft(pose: Pose): PixelCanvas {
  const c = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false });
  c.stamp(staffDown.shadeForm({ ramps: RAMPS, glow: GLOW }), 12 + pose.armA[0] + pose.prop[0], 3 + pose.prop[1], { ramps: RAMPS });
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawRight(pose: Pose): PixelCanvas {
  const body = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false }).mirrorX();
  body.stamp(staffDown.shadeForm({ ramps: RAMPS, glow: GLOW }), 30 - pose.armA[0] - pose.prop[0], 3 + pose.prop[1], { ramps: RAMPS });
  return body.edgeLight({ ramps: RAMPS, side: 'left' }).outline({ ramps: RAMPS, lit: true });
}

export const elder = defineCharacter({
  id: 'elder',
  renderFrame(anim: AnimName, frame: number): PixelCanvas {
    const pose = poseFor(anim, frame);
    if (anim.endsWith('_up')) return composeFrame(upLayers(pose), { ramps: RAMPS, glow: GLOW });
    if (anim.endsWith('_left')) return drawLeft(pose);
    if (anim.endsWith('_right')) return drawRight(pose);
    return composeFrame(downLayers(pose), { ramps: RAMPS, glow: GLOW });
  },
});
