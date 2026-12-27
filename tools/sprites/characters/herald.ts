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
  e: 'terracotta',
  r: 'waxRed',
  p: 'horizonPeach',
  y: 'sunGold',
  g: 'gold',
  G: 'sunGold',
  C: 'cloudCream',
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
} as const;

const RAMPS: Record<string, Ramp> = {
  terracotta: ['waxRed', 'terracotta', 'horizonPeach', 'sunGold'],
  brass: ['sepia', 'gold', 'sunGold', 'cloudCream'],
  cream: ['weatheredStone', 'warmLimestone', 'parchment', 'cloudCream'],
  feather: ['sepia', 'warmLimestone', 'cloudCream', 'sunGold'],
  skin: ['sepia', 'warmLimestone', 'cloudCream', 'parchment'],
  hair: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
  leather: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
};

const part = (rows: string[]) => {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`herald: row ${i} is ${r.length} wide, expected ${w}: ${r}`);
  });
  return PixelCanvas.fromRows(rows, L);
};

// ── down view ─────────────────────────────────────────────────────────────────
const capDown = part([
  '..........eeeeeeee..........',
  '........eeeeeeeeeeee........',
  '.......eeeeeeeeeeeeee.......',
  '......eeeeeeeeeeeeeeee......',
  '.....eeeeeeeeeeeeeeeeee.....',
  '.....gggggggggggggggggg.....',
  '....eeeeeeeeeeeeeeeeeeee....',
  '....eeeeeeeeeeeeeeeeeeee....',
]);

const featherDown = part([
  '..........cc..',
  '.........cccc.',
  '........cccccc',
  '.......ccccccc',
  '......ccccwccc',
  '.....ccccwcccc',
  '....ccccwccccc',
  '...ccccwcccccc',
  '..ccccwcccccc.',
  '..cccwcccccc..',
  '.ccccwccccc...',
  '.ccccwcccc....',
  '..cccwccc.....',
  '...ccwcc......',
  '....ccc.......',
  '.....c........',
]);

const headDown = part([
  '....eeeeeeeeeeee....',
  '...eeeeeeeeeeeeee...',
  '...eeeeeeeeeeeeee...',
  '..eeeeeeeeeeeeeeee..',
  '..eeeeeccccccceeee..',
  '..eeeccwwwwwwsssee..',
  '..eeccciwcwiwsssee..',
  '..eeccciwcwiwsssee..',
  '..eecccwwwswwwsssee.',
  '..eecccwwwwwwwsssee.',
  '..eecccwwwsswwsssee.',
  '...eeccwwwwwwsssee..',
  '....eecwwwwwwssee...',
  '.....eeeeeeeeeeee...',
]);

const tabardDown = part([
  '..eeeeeeeeeeeeeeee..',
  '.eeeeeeeeeeeeeeeeee.',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
  'eeeeeeeeegGgeeeeeeee',
]);

const tabardHemDown = part([
  '.eeeeeeeeegGgeeeeeeee.',
  '.eeeeeeeeegGgeeeeeeee.',
  '.eeeeeeeeegGgeeeeeeee.',
  'eeeeeeeeegGggeeeeeeeee',
  'eeeeeeeeegGggeeeeeeeee',
  'gggggggggggggggggggggg',
]);

const beltDown = part([
  'bbbbbbbbbbbbbbbb',
  'bggggggggggggggb',
  'bbbbbbbbbbbbbbbb',
]);

const armLeftDown = part([
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'eeeee',
  'eeeee',
  'wwwww',
  'wwwww',
  'wwwww',
]);

const armRightDown = part([
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'ccccc',
  'eeeee',
  'eeeee',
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

const poleDown = part([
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
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
  '..bb..',
]);

const bannerDown = part([
  'eeeeeeeeeeee',
  'eGGGGGGGGGGe',
  'eeeeeGGeeeee',
  'eeeeGGGGeeee',
  'eeeGGGGGGeee',
  'eeeeGGGGeeee',
  'eeeeeGGeeeee',
  'eGGGGGGGGGGe',
  'eeeeeeeeeeee',
  'eeeeeeeeeeee',
  '.eeeeeeeeee.',
  '..eeeeeeee..',
  '...eeeeee...',
]);

function downLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: tabardHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: tabardDown, x: 14, y: 24 + b, big: false },
    { canvas: beltDown, x: 17, y: 36 + b, line: false },
    { canvas: headDown, x: 14, y: 10 + pose.head + b },
    { canvas: capDown, x: 13, y: 4 + pose.head + b },
    { canvas: featherDown, x: 27 + pose.cloak, y: 2 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: poleDown, x: 32 + pose.armB[0] + pose.prop[0], y: 2 + pose.prop[1] },
    { canvas: bannerDown, x: 33 + pose.armB[0] + pose.prop[0], y: 3 + pose.prop[1] },
  ];
}


// ── up view ───────────────────────────────────────────────────────────────────
const headUp = part([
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

const featherUp = part([
  '..cc..........',
  '.cccc.........',
  'cccccc........',
  'ccccccc.......',
  'cccwcccc......',
  'ccccwcccc.....',
  'cccccwcccc....',
  'ccccccwcccc...',
  '.ccccccwcccc..',
  '..ccccccwccc..',
  '...cccccwcccc.',
  '....ccccwcccc.',
  '.....cccwccc..',
  '......ccwcc...',
  '.......ccc....',
  '........c.....',
]);

// ── left view (facing left) ───────────────────────────────────────────────────
const capLeft = part([
  '.......eeeeeee....',
  '.....eeeeeeeeeee..',
  '....eeeeeeeeeeeee.',
  '...eeeeeeeeeeeeeee',
  '..eeeeeeeeeeeeeeee',
  '..gggggggggggggggg',
  '.eeeeeeeeeeeeeeeee',
  '.eeeeeeeeeeeeeeeee',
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
  '..hcccwwwwwwsssh..',
  '..hcccwwwsswsssh..',
  '...hccwwwwwwssh...',
  '....hhwwwwwwhh....',
  '.....hhhhhhhh.....',
]);

const tabardLeft = part([
  '..eeeeeeeeeeeeeee..',
  '.eeeeeeeeeeeeeeeee.',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeee',
]);

const tabardHemLeft = part([
  '.eeeeeeeeeeeeeeeeee.',
  '.eeeeeeeeeeeeeeeeee.',
  'eeeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeeee',
  'gggggggggggggggggggg',
]);

const armLeftSide = part([
  '...ccccc',
  '...ccccc',
  '..ccccc.',
  '..ccccc.',
  '..ccccc.',
  '.ccccc..',
  '.ccccc..',
  '.ccccc..',
  '.ccccc..',
  '.ccccc..',
  '.eeeee..',
  '.eeeee..',
  'wwwww...',
  'wwwww...',
  'wwwww...',
  'wwwww...',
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

const bannerLeft = part([
  'eeeeeeeeeeee',
  'eGGGGGGGGGGe',
  'eeeeeGGeeeee',
  'eeeeGGGGeeee',
  'eeeGGGGGGeee',
  'eeeeGGGGeeee',
  'eeeeeGGeeeee',
  'eGGGGGGGGGGe',
  'eeeeeeeeeeee',
  'eeeeeeeeeeee',
  '.eeeeeeeeee.',
  '..eeeeeeee..',
  '...eeeeee...',
]);

function upLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: tabardHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: tabardDown, x: 14, y: 24 + b, big: false },
    { canvas: beltDown, x: 17, y: 36 + b, line: false },
    { canvas: headUp, x: 14, y: 10 + pose.head + b },
    { canvas: capDown, x: 13, y: 4 + pose.head + b },
    { canvas: featherUp, x: 13 + pose.cloak, y: 2 + pose.head + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: poleDown, x: 32 + pose.armB[0] + pose.prop[0], y: 2 + pose.prop[1] },
    { canvas: bannerDown, x: 33 + pose.armB[0] + pose.prop[0], y: 3 + pose.prop[1] },
  ];
}

function leftBodyLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legSide, x: 19 + pose.legB[0], y: 46 + pose.legB[1] + b, shade: -1 },
    { canvas: legSide, x: 21 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: tabardHemLeft, x: 14 + pose.cloak, y: 42 + b, big: false },
    { canvas: tabardLeft, x: 15, y: 24 + b, big: false },
    { canvas: headLeft, x: 14, y: 10 + pose.head + b },
    { canvas: capLeft, x: 14, y: 4 + pose.head + b },
    { canvas: featherDown, x: 26 + pose.cloak, y: 2 + pose.head + b },
    { canvas: armLeftSide, x: 15 + pose.armA[0], y: 26 + pose.armA[1] + b },
  ];
}

function drawLeft(pose: Pose): PixelCanvas {
  const c = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, outline: false });
  c.stamp(poleDown.shadeForm({ ramps: RAMPS }), 12 + pose.armA[0] + pose.prop[0], 2 + pose.prop[1], { ramps: RAMPS });
  c.stamp(bannerLeft.shadeForm({ ramps: RAMPS }), 8 + pose.armA[0] + pose.prop[0], 3 + pose.prop[1], { ramps: RAMPS });
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawRight(pose: Pose): PixelCanvas {
  const body = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, outline: false }).mirrorX();
  body.stamp(poleDown.shadeForm({ ramps: RAMPS }), 30 - pose.armA[0] - pose.prop[0], 2 + pose.prop[1], { ramps: RAMPS });
  body.stamp(bannerLeft.shadeForm({ ramps: RAMPS }), 27 - pose.armA[0] - pose.prop[0], 3 + pose.prop[1], { ramps: RAMPS });
  return body.edgeLight({ ramps: RAMPS, side: 'left' }).outline({ ramps: RAMPS, lit: true });
}

export const herald = defineCharacter({
  id: 'herald',
  renderFrame(anim: AnimName, frame: number): PixelCanvas {
    const pose = poseFor(anim, frame);
    if (anim.endsWith('_up')) return composeFrame(upLayers(pose), { ramps: RAMPS });
    if (anim.endsWith('_left')) return drawLeft(pose);
    if (anim.endsWith('_right')) return drawRight(pose);
    return composeFrame(downLayers(pose), { ramps: RAMPS });
  },
});
