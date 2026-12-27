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
  A: 'autumnAmber',
  g: 'gold',
  G: 'sunGold',
  C: 'cloudCream',
  D: 'deepPine',
  M: 'moss',
  L: 'sunlitLeaf',
  i: 'ink',
  h: 'shadowStone',
  b: 'sepia',
  l: 'autumnAmber',
  s: 'sepia',
  w: 'warmLimestone',
  c: 'cloudCream',
  k: 'parchment',
  p: 'horizonPeach',
} as const;

const RAMPS: Record<string, Ramp> = {
  tunic: ['autumnAmber', 'gold', 'sunGold', 'cloudCream'],
  cap: ['deepPine', 'moss', 'sunlitLeaf'],
  leather: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
  skin: ['sepia', 'warmLimestone', 'cloudCream', 'parchment'],
  hair: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
};

const part = (rows: string[]) => {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`child: row ${i} is ${r.length} wide, expected ${w}: ${r}`);
  });
  return PixelCanvas.fromRows(rows, L);
};

// ── down view ─────────────────────────────────────────────────────────────────
const capDown = part([
  '.......MMMMMMMM.......',
  '.....MMMMMMMMMMMM.....',
  '....MMMMMMMMMMMMMM....',
  '...MMMMMMMMMMMMMMMM...',
  '..MMMMMMMMMMMMMMMMMM..',
  '..DDDDDDDDDDDDDDDDDD..',
  '....LLLLLLLLLLLLLL....',
  '.....MMMMMMMMMMMM.....',
]);

const headDown = part([
  '....hhhhhhhhhhhh....',
  '...hhhhhhhhhhhhhh...',
  '...hhhwwwwwwwwhhh...',
  '..hhccwwwwwwwwsshh..',
  '..hcccwwwwwwwwsssh..',
  '..hccciwcwiwwwsssh..',
  '..hccciwcwiwwwsssh..',
  '..hcccwwwswwwwsssh..',
  '..hccpwwwwwwwwpssh..',
  '..hcccwwwsswwwsssh..',
  '...hccwwwwwwwwssh...',
  '....hhwwwwwwwwhh....',
  '.....hhhhhhhhhh.....',
]);

const tunicDown = part([
  '..gggggggggggggg..',
  '.gGGGGGGGGGGGGGGg.',
  'ggCCCCCCCCCCCCCCgg',
  'gggggggggggggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
  'ggggggggGGgggggggg',
]);

const tunicHemDown = part([
  '.gggggggggggggggg.',
  '.gggggggggggggggg.',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'AAAAAAAAAAAAAAAAAA',
]);

const beltDown = part([
  'bbbbbbbbbbbbbb',
  'bggggggggggggb',
  'bbbbbbbbbbbbbb',
]);

const armLeftDown = part([
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'wwww',
  'wwww',
  'wwww',
]);

const armRightDown = part([
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'gggg',
  'wwww',
  'wwww',
  'wwww',
]);

const legLeftDown = part([
  'hhhh.',
  'hhhh.',
  'hhhh.',
  'hhhh.',
  'hhhh.',
  'hhhh.',
  'bbbbb',
  'bbbbb',
  'bbbbb',
  'bbbbb',
  'iiiii',
]);

const legRightDown = part([
  '.hhhh',
  '.hhhh',
  '.hhhh',
  '.hhhh',
  '.hhhh',
  '.hhhh',
  'bbbbb',
  'bbbbb',
  'bbbbb',
  'bbbbb',
  'iiiii',
]);

const satchelDown = part([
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
    { canvas: legLeftDown, x: 17 + pose.legA[0], y: 47 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 47 + pose.legB[1] + b },
    { canvas: tunicHemDown, x: 15 + pose.cloak, y: 43 + b, big: false },
    { canvas: tunicDown, x: 16, y: 31 + b, big: false },
    { canvas: beltDown, x: 18, y: 38 + b, line: false },
    { canvas: satchelDown, x: 11, y: 40 + b },
    { canvas: headDown, x: 16, y: 19 + pose.head + b },
    { canvas: capDown, x: 15, y: 14 + pose.head + b },
    { canvas: armLeftDown, x: 12 + pose.armA[0], y: 32 + pose.armA[1] + b },
    { canvas: armRightDown, x: 32 + pose.armB[0], y: 32 + pose.armB[1] + b },
  ];
}


// ── up view ───────────────────────────────────────────────────────────────────
const packUp = part([
  '..bbbbbb..',
  '.bllllllb.',
  'bllbbbbllb',
  'bllbbbbllb',
  'bbbbbbbbbb',
  'bllbbbbllb',
  'bllbgGbllb',
  'bllbbbbllb',
  '.bllllllb.',
  '..bbbbbb..',
]);

const headUp = part([
  '.......hhhhhh.......',
  '......hhhhhhhh......',
  '....hhhhhhhhhhhh....',
  '...hhhhhhhhhhhhhh...',
  '...hhhAAAAAAAAhhh...',
  '..hhAAhhhhhhhhAAhh..',
  '..hAAhhhhhhhhhhAAh..',
  '..hAhhhhhhhhhhhhAh..',
  '..hAhhhhhhhhhhhhAh..',
  '..hAhhhhhhhhhhhhAh..',
  '..hAAhhhhhhhhhhAAh..',
  '...hAAhhhhhhhhAAh...',
  '....hhhhhhhhhhhh....',
  '.....hhhhhhhhhh.....',
  '......hhhhhhhh......',
]);

// ── left view (facing left) ───────────────────────────────────────────────────
const capLeft = part([
  '.......MMMMMMM....',
  '.....MMMMMMMMMMM..',
  '....MMMMMMMMMMMMM.',
  '...MMMMMMMMMMMMMMM',
  '..MMMMMMMMMMMMMMMM',
  '..DDDDDDDDDDDDDDDD',
  '....LLLLLLLLLLLLL.',
  '.....MMMMMMMMMMM..',
]);

const headLeft = part([
  '....hhhhhhhhhh....',
  '...hhhhhhhhhhhh...',
  '...hhhwwwwwwhhh...',
  '..hhccwwwwwwsshh..',
  '..hcccwwwwwwsssh..',
  '..hccciwcwwwsssh..',
  '..hccciwcwwwsssh..',
  '..hcccwwwswwsssh..',
  '..hccpwwwwwwpssh..',
  '..hcccwwwsswsssh..',
  '...hccwwwwwwssh...',
  '....hhwwwwwwhh....',
  '.....hhhhhhhh.....',
]);

const tunicLeft = part([
  '..gggggggggggggg..',
  '.gggggggggggggggg.',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
]);

const tunicHemLeft = part([
  '.gggggggggggggggg.',
  '.gggggggggggggggg.',
  'gggggggggggggggggg',
  'gggggggggggggggggg',
  'AAAAAAAAAAAAAAAAAA',
]);

const armLeftSide = part([
  '...gggg',
  '...gggg',
  '..gggg.',
  '..gggg.',
  '..gggg.',
  '.gggg..',
  '.gggg..',
  '.gggg..',
  'wwww...',
  'wwww...',
  'wwww...',
]);

const legSide = part([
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
  'iiiiii',
]);

function upLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 17 + pose.legA[0], y: 47 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 47 + pose.legB[1] + b },
    { canvas: tunicHemDown, x: 15 + pose.cloak, y: 43 + b, big: false },
    { canvas: tunicDown, x: 16, y: 31 + b, big: false },
    { canvas: beltDown, x: 18, y: 38 + b, line: false },
    { canvas: packUp, x: 20, y: 34 + b },
    { canvas: satchelDown, x: 11, y: 40 + b },
    { canvas: headUp, x: 16, y: 19 + pose.head + b },
    { canvas: capDown, x: 15, y: 14 + pose.head + b },
    { canvas: armLeftDown, x: 12 + pose.armA[0], y: 32 + pose.armA[1] + b },
    { canvas: armRightDown, x: 32 + pose.armB[0], y: 32 + pose.armB[1] + b },
  ];
}

function leftBodyLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legSide, x: 19 + pose.legB[0], y: 47 + pose.legB[1] + b, shade: -1 },
    { canvas: legSide, x: 21 + pose.legA[0], y: 47 + pose.legA[1] + b },
    { canvas: tunicHemLeft, x: 15 + pose.cloak, y: 43 + b, big: false },
    { canvas: tunicLeft, x: 16, y: 31 + b, big: false },
    { canvas: headLeft, x: 15, y: 19 + pose.head + b },
    { canvas: capLeft, x: 15, y: 14 + pose.head + b },
    { canvas: armLeftSide, x: 16 + pose.armA[0], y: 32 + pose.armA[1] + b },
  ];
}

function drawLeft(pose: Pose): PixelCanvas {
  const c = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, outline: false });
  const b = pose.bob;
  c.stamp(satchelDown.shadeForm({ ramps: RAMPS }), 22, 40 + b, { ramps: RAMPS });
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawRight(pose: Pose): PixelCanvas {
  const body = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, outline: false }).mirrorX();
  const b = pose.bob;
  body.stamp(satchelDown.shadeForm({ ramps: RAMPS }), 18, 40 + b, { ramps: RAMPS });
  return body.edgeLight({ ramps: RAMPS, side: 'left' }).outline({ ramps: RAMPS, lit: true });
}

export const child = defineCharacter({
  id: 'child',
  renderFrame(anim: AnimName, frame: number): PixelCanvas {
    const pose = poseFor(anim, frame);
    if (anim.endsWith('_up')) return composeFrame(upLayers(pose), { ramps: RAMPS });
    if (anim.endsWith('_left')) return drawLeft(pose);
    if (anim.endsWith('_right')) return drawRight(pose);
    return composeFrame(downLayers(pose), { ramps: RAMPS });
  },
});
