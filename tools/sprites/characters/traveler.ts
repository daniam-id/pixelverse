import {
  PixelCanvas,
  composeFrame,
  defineCharacter,
  paletteSlot,
  poseFor,
  type AnimName,
  type Layer,
  type Pose,
  type Ramp,
} from '../kit';

const L = {
  t: 'deepTeal',
  T: 'deepTealRoof',
  a: 'aqua',
  f: 'foam',
  r: 'waxRed',
  o: 'emberOrange',
  p: 'horizonPeach',
  y: 'sunGold',
  s: 'sepia',
  w: 'warmLimestone',
  c: 'cloudCream',
  k: 'parchment',
  i: 'ink',
  h: 'shadowStone',
  A: 'autumnAmber',
  b: 'sepia',
  l: 'autumnAmber',
  g: 'gold',
  G: 'sunGold',
  C: 'cloudCream',
  e: 'emberOrange',
} as const;

const RAMPS: Record<string, Ramp> = {
  teal: ['deepTeal', 'deepTealRoof', 'aqua', 'foam'],
  scarf: ['waxRed', 'emberOrange', 'horizonPeach', 'sunGold'],
  skin: ['sepia', 'warmLimestone', 'cloudCream', 'parchment'],
  tunic: ['weatheredStone', 'warmLimestone', 'parchment', 'cloudCream'],
  leather: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
  brass: ['sepia', 'gold', 'sunGold', 'cloudCream'],
  hair: ['ink', 'shadowStone', 'sepia', 'autumnAmber'],
  glow: ['emberOrange', 'sunGold', 'cloudCream', 'foam'],
};

const GLOW = ['glow'];

const part = (rows: string[]) => {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`traveler: row ${i} is ${r.length} wide, expected ${w}: ${r}`);
  });
  return PixelCanvas.fromRows(rows, L);
};

// ── shared parts ──────────────────────────────────────────────────────────────
const scarfDown = part([
  '...oooooooooooo...',
  '.ooyyppppppppoooo.',
  'ooypppppooppppoooo',
  'ooppppppooppppoooo',
  '.ooppppppppppoooo.',
  '..rrooooooooorrr..',
]);

const knotDown = part([
  '.ooo.',
  'ooooo',
  'ooooo',
  '.ooo.',
]);

const scarfTailDown = part([
  '.ooo.',
  '.ooo.',
  '.ooo.',
  '.ooo.',
  '.ooo.',
  '..ooo',
  '..ooo',
  '..ooo',
  '...oo',
  '...oo',
  '...oo',
  '...oo',
  '...rr',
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

const armLeftDown = part([
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'bbbbb',
  'bbbbb',
  'wwwww',
  'wwwww',
  'wwwww',
]);

const armRightDown = part([
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'TTTTT',
  'bbbbb',
  'bbbbb',
  'wwwww',
  'wwwww',
  'wwwww',
]);

const satchelDown = part([
  '..bbbbbb..',
  '.bllbbbbb.',
  'bllbbbbbbb',
  'bllbbbbbbb',
  'bhhhhhhhhb',
  'blbbbbbbhb',
  'blbbgGbbhb',
  'blbbbbbbhb',
  '.bbbbbbhb.',
  '..bbbbbb..',
]);

const satchelRight = part([
  '..bbbbbb..',
  '.bllbbbbb.',
  'bllbbbbbbb',
  'bllbbbbbbb',
  'bhhhhhhhhb',
  'blbbbbbbhb',
  'blbbgGbbhb',
  'blbbbbbbhb',
  '.bbbbbbhb.',
  '..bbbbbb..',
]);

const lanternDown = part([
  '..ggg..',
  '..ggg..',
  '.gGGGb.',
  'geGCGeb',
  'geGCGeb',
  'geGCGeb',
  'geGCGeb',
  'geGCGeb',
  '.gGGGb.',
  '..ggb..',
  '..ggb..',
]);

// ── down view ─────────────────────────────────────────────────────────────────
const hoodDown = part([
  '.........TTTT.........',
  '.......TTTTTTTT.......',
  '......TTTTTTTTTT......',
  '.....TTTTTTTTTTTT.....',
  '....TTTTTTTTTTTTTT....',
  '...TTTTTTTTTTTTTTTT...',
  '..TTTTTTffffaaTTTTTT..',
  '..TTTTTaAhhhhAaTTTTT..',
  '..TTTTaAhhwwwwsaTTTT..',
  '..TTTaccwwwwwwssaTTT..',
  '..TTaccwciwciwwssaTT..',
  '..TTaccwwiwwiwwssaTT..',
  '..TTaccwwwwswwwssaTT..',
  '..TTacpwwwwwwwwpsaTT..',
  '..TTaccwwwsswwwssaTT..',
  '...TTacwwwwwwwwsaTT...',
  '....TTawwwwwwssaTT....',
  '.....TTTTTTTTTTTT.....',
]);

const cloakDown = part([
  '..TTTTTTTTTTTTTTTT..',
  '.TTTTTTTTTTTTTTTTTT.',
  'TTTTTTTTTgGTTTTTTTTT',
  'TTTTTTTTTgGTTTTTTTTT',
  'TTttttttttttttttttTT',
  'TTTTTTTTTttTTTTTTTTT',
  'TTaTtTTTTttTTTTtTTtt',
  'TTaTtTTTkccwTTTtTTtt',
  'TTaTtTTTkccwTTTtTTtt',
  'TTaTtTTTkccwTTTtTTtt',
  'TTaTtTTTkccwTTTtTTtt',
  'TTaTtTTTkccwTTTtTTtt',
  'TTaTtTTTbgGbTTTtTTtt',
  'TTaTtTTTbggbTTTtTTtt',
  'TTaTtTTkccwwwTTtTTtt',
  'TTaTtTTkccwwwTTtTTtt',
  'TTaTtTTkccwwwTTtTTtt',
  'TTaTtTTkccwwwTTtTTtt',
  'TTaTtTTkccwwwTTtTTtt',
  'TTaTtTTkccwwwTTtTTtt',
  'TTaTtTTkccwwwTTtTTtt',
]);

const cloakHemDown = part([
  '.TTaTtTTTkccwwwTTTtTTtt.',
  '.TTaTtTTTkccwwwTTTtTTtt.',
  '.TTaTtTTTkccwwwTTTtTTtt.',
  'TTaTtTTTTkccwwwTTTtTTttt',
  'TTaTtTTTTwwwwwwTTTtTTttt',
  'TTffaaaaawwwwwwtaaaaaatt',
]);

// ── up view ───────────────────────────────────────────────────────────────────
const hoodUp = part([
  '.........TTTT.........',
  '.......TTTTTTTT.......',
  '......TTTTTtTTTT......',
  '.....TTTTTTtTTTTT.....',
  '....TTTTTTTtTTTTTT....',
  '...TTTTTTTTtTTTTTTT...',
  '..TTTTTTTTTtTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '..TTTTTTTTttTTTTTTTT..',
  '...TTTTTTTttTTTTTTT...',
  '....TTTTTTttTTTTTT....',
  '.....TTTTTTTTTTTT.....',
]);

const cloakUp = part([
  '..TTTTTTTTTTTTTTTTTT..',
  '.TTTTTTTTTTTTTTTTTTTT.',
  'TTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTT',
  'TTttttttttttttttttttTT',
  'TTTTTTTTTTttTTTTTTTTTT',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
  'TTaTtTTTTTttTTTTTtTTtt',
]);

const cloakHemUp = part([
  '.TTaTtTTTTTttTTTTTtTTtt.',
  '.TTaTtTTTTTttTTTTTtTTtt.',
  '.TTaTtTTTTTttTTTTTtTTtt.',
  'TTaTtTTTTTttTTTTTtTTtttt',
  'TTaTtTTTTTttTTTTTtTTtttt',
  'TTffaaaaaattaaaaaaaaaatt',
]);

// ── left view (facing left) ───────────────────────────────────────────────────
const hoodLeft = part([
  '.......TTTTT......',
  '.....TTaaTTTTT....',
  '....TTaaTTTTTTT...',
  '...TTaTTTTTTTTTT..',
  '..TTaTTTTTTtTTTTT.',
  '..TTaTTTTTTtTTTTTT',
  '.TaaaaaaTTTtTTTTTT',
  '.aAhhhhAaTTTtTTTTT',
  '.acwwwwsaTTTtTTTTT',
  '.acwwwwsaTTTtTTTTT',
  '.acciwwsaTTTtTTTTT',
  '.scwiwwsaTTTtTTTTT',
  '.acwwwwsaTTTtTTTTT',
  '.acswwwsaTTTtTTTTT',
  '.acwwwwsaTTTtTTTTT',
  '..awwwwsaTTtTTTTT.',
  '...awwwsaTTtTTTT..',
  '....TTTTTTTTTTT...',
]);

const cloakLeft = part([
  '....TTTTTTTTTTTTT....',
  '...TTTTTTTTTTTTTTT...',
  '...TTTTTTTTTTTTTTTT..',
  '...TTTTTTTTTTTTTTTT..',
  '...TTTTTTTTTTTTTTTT..',
  '...TTTTTTTTTTTTTTTT..',
  '...kccwTTTTTtTTTTTT..',
  '..akccwTTTTTtTTTTTTT.',
  '..akccwTTTTTtTTTTTTT.',
  '..akccwTTTTTtTTTTTTT.',
  '..akccwTTTTTtTTTTTTT.',
  '..akccwTTTTTtTTTTTTT.',
  '..abgGbTTTTTtTTTTTTT.',
  '..abggbTTTTTtTTTTTTT.',
  '..akccwwTTTTtTTTTTTT.',
  '..akccwwTTTTtTTTTTTT.',
  '..akccwwTTTTtTTTTTTT.',
  '..akccwwTTTTtTTTTTTT.',
  '..akccwwTTTTtTTTTTTT.',
  '..akccwwTTTTtTTTTTTT.',
  '.akccwwwTTTTtTTTTTTt.',
]);

const cloakHemLeft = part([
  '.akccwwwTTTTtTTTTTTtt.',
  '.akccwwwTTTTtTTTTTTtt.',
  '.akccwwwTTTTtTTTTTTtt.',
  'akccwwwTTTTtTTTTTTTttt',
  'awwwwwwTTTTtTTTTTTTttt',
  'awwwwwwTTffaaaaaattaat',
]);

const scarfLeft = part([
  '..oooooooooo.',
  '.ooyypppppppp',
  'ooypppppppppp',
  'ooppppppppppp',
  '.oopppppppppp',
  '..rrooooooo..',
]);

const scarfTailLeft = part([
  'oooo..',
  '.oooo.',
  '..oooo',
  '..oooo',
  '...ooo',
  '...ooo',
  '..oooo',
  '..oooo',
  '.oooo.',
  '.ooo..',
  '..oo..',
  '..oo..',
  '..rr..',
  '..rr..',
]);

const legLeftSide = part([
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

const armLeftSide = part([
  '....TTTTT',
  '....TTTTT',
  '...TTTTT.',
  '...TTTTT.',
  '...TTTTT.',
  '..TTTTT..',
  '..TTTTT..',
  '..TTTTT..',
  '.TTTTT...',
  '.TTTTT...',
  '.bbbbb...',
  '.bbbbb...',
  'wwwww....',
  'wwwww....',
  'wwwww....',
]);

function downLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: cloakHemDown, x: 13 + pose.cloak, y: 42 + b, big: false },
    { canvas: cloakDown, x: 14, y: 24 + b, big: false },
    { canvas: satchelDown, x: 13, y: 37 + b },
    { canvas: hoodDown, x: 13, y: 5 + pose.head + b },
    { canvas: scarfDown, x: 15, y: 22 + b },
    { canvas: knotDown, x: 13 + pose.cloak, y: 23 + b },
    { canvas: scarfTailDown, x: 13 + pose.cloak, y: 27 + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: lanternDown, x: 33 + pose.armB[0] + pose.prop[0], y: 41 + pose.armB[1] + pose.prop[1] + b },
  ];
}

function upLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftDown, x: 16 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: legRightDown, x: 26 + pose.legB[0], y: 46 + pose.legB[1] + b },
    { canvas: cloakHemUp, x: 12 + pose.cloak, y: 42 + b, big: false },
    { canvas: cloakUp, x: 13, y: 24 + b, big: false },
    { canvas: satchelDown, x: 13, y: 37 + b },
    { canvas: hoodUp, x: 13, y: 5 + pose.head + b },
    { canvas: scarfDown, x: 15, y: 22 + b },
    { canvas: knotDown, x: 13 + pose.cloak, y: 23 + b },
    { canvas: scarfTailDown, x: 13 + pose.cloak, y: 27 + b },
    { canvas: armLeftDown, x: 10 + pose.armA[0], y: 26 + pose.armA[1] + b },
    { canvas: armRightDown, x: 33 + pose.armB[0], y: 26 + pose.armB[1] + b },
    { canvas: lanternDown, x: 33 + pose.armB[0] + pose.prop[0], y: 41 + pose.armB[1] + pose.prop[1] + b },
  ];
}

function leftBodyLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: legLeftSide, x: 18 + pose.legB[0], y: 46 + pose.legB[1] + b, shade: -1 },
    { canvas: legLeftSide, x: 20 + pose.legA[0], y: 46 + pose.legA[1] + b },
    { canvas: cloakHemLeft, x: 14 + pose.cloak, y: 42 + b, big: false },
    { canvas: cloakLeft, x: 14, y: 24 + b, big: false },
    { canvas: hoodLeft, x: 14, y: 5 + pose.head + b },
    { canvas: scarfLeft, x: 18, y: 21 + b },
    { canvas: scarfTailLeft, x: 29 + pose.cloak, y: 23 + b },
    { canvas: armLeftSide, x: 18 + pose.armA[0], y: 26 + pose.armA[1] + b },
  ];
}

function leftPropLayers(pose: Pose): Layer[] {
  const b = pose.bob;
  return [
    { canvas: satchelDown, x: 21, y: 37 + b },
    { canvas: lanternDown, x: 15 + pose.armA[0] + pose.prop[0], y: 40 + pose.armA[1] + pose.prop[1] + b },
  ];
}

function drawStrap(c: PixelCanvas, x0: number, y0: number, x1: number, y1: number, b: number): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    c.set(x, y + b, paletteSlot('autumnAmber'));
    c.set(x + 1, y + b, paletteSlot('sepia'));
  }
}

function drawDown(pose: Pose): PixelCanvas {
  const c = composeFrame(downLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false });
  drawStrap(c, 29, 25, 18, 37, pose.bob);
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawUp(pose: Pose): PixelCanvas {
  const c = composeFrame(upLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false });
  drawStrap(c, 29, 25, 18, 37, pose.bob);
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawLeft(pose: Pose): PixelCanvas {
  const c = composeFrame([...leftBodyLayers(pose), ...leftPropLayers(pose)], { ramps: RAMPS, glow: GLOW, outline: false });
  drawStrap(c, 25, 25, 25, 37, pose.bob);
  return c.outline({ ramps: RAMPS, lit: true });
}

function drawRight(pose: Pose): PixelCanvas {
  const body = composeFrame(leftBodyLayers(pose), { ramps: RAMPS, glow: GLOW, outline: false }).mirrorX();
  const b = pose.bob;
  // deliberate right-facing props: satchel and lantern keep their top-left key light
  body.stamp(satchelRight.shadeForm({ ramps: RAMPS, glow: GLOW }), 17, 37 + b, { ramps: RAMPS });
  drawStrap(body, 18, 25, 29, 37, b);
  body.stamp(lanternDown.shadeForm({ ramps: RAMPS, glow: GLOW }), 26 - pose.armA[0] - pose.prop[0], 40 + pose.armA[1] + pose.prop[1] + b, { ramps: RAMPS });
  const lit = body.edgeLight({ ramps: RAMPS, side: 'left' });
  return lit.outline({ ramps: RAMPS, lit: true });
}

export const traveler = defineCharacter({
  id: 'traveler',
  renderFrame(anim: AnimName, frame: number): PixelCanvas {
    const pose = poseFor(anim, frame);
    if (anim.endsWith('_up')) return drawUp(pose);
    if (anim.endsWith('_left')) return drawLeft(pose);
    if (anim.endsWith('_right')) return drawRight(pose);
    return drawDown(pose);
  },
});
