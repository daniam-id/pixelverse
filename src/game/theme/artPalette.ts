import { PALETTE } from './palette';

/**
 * Extended pixel-art palette for handcrafted scene sprites (trees, cloud banks,
 * distant isles, ridges, signs, sails). Every colour is either one of the 25
 * master palette colours or a derived ramp step mixed from them, so the sprites
 * stay inside the PIXELVERSE colour script.
 */
export const ART: Record<string, string> = {
  ...PALETTE,

  // foliage — broadleaf
  leafShadow: '#163A30',
  leafDeep: '#1F4D3A',
  leafMid: '#2E6B4A',
  leafMoss: '#3E7C4F',
  leafLight: '#5E9A55',
  leafSun: '#8FBF5A',
  leafHi: '#B8D46A',
  leafRim: '#FFD98A',
  leafViolet: '#2A3A52',
  leafWillowHi: '#D6E88A',

  // foliage — pine
  pineShadow: '#12302E',
  pineDeep: '#1A4438',
  pineMid: '#276050',
  pineLight: '#3E7C4F',
  pineHi: '#5E9A55',
  pineRim: '#FFD98A',
  pineViolet: '#1E3A4A',

  // foliage — autumn
  autumnDeep: '#6B2E2A',
  autumnMid: '#A63A32',
  autumnWarm: '#D98E3B',
  autumnLight: '#F2A65A',
  autumnHi: '#FFC857',
  autumnRim: '#FFE9B0',
  autumnGlow: '#FFE08A',
  autumnViolet: '#5A2E4A',

  // bark
  barkDark: '#2B2118',
  barkMid: '#4A4038',
  barkWarm: '#6B4E36',
  barkLight: '#8A6A45',
  barkHi: '#A9845A',

  // rock / island underside
  rockDeep: '#241C40',
  rockDark: '#3A2E5C',
  rockMid: '#4E3E78',
  rockLight: '#6B5A8E',
  rockWarm: '#8C7B5E',
  rockHi: '#C9B48A',
  rockRim: '#F2A65A',
  rockRimHi: '#FFD98A',

  // clouds
  cloudSun: '#FFE6A8',
  cloudCream: '#F6E7C8',
  cloudPeach: '#F2B27A',
  cloudPeachDeep: '#E8905A',
  cloudVioletLight: '#C79AB0',
  cloudViolet: '#9A78A8',
  cloudVioletMid: '#7A5A96',
  cloudVioletDeep: '#5B4A86',
  cloudIndigo: '#3A2E5C',

  // water / glow
  waterAqua: '#4FB3BF',
  waterFoam: '#D9F2F0',
  glowGold: '#FFD98A',
  glowWarm: '#FFB45A',
  glowCyan: '#7FE3E0',

  // signs / cloth
  signWood: '#8A6A45',
  signWoodDark: '#4A4038',
  signWoodLight: '#C9B48A',
  clothCream: '#F3E6C9',
  clothShade: '#C9B48A',
  clothRed: '#B5533C',
  clothRedDark: '#8A2E2A',
  clothTeal: '#2E6F6E',
  clothTealDark: '#1E5F6E',

  // metal
  metalIron: '#7A808C',
  metalDark: '#4A4E5A',

  // M1-R hand-authored village sprites — derived ramp steps mixed from the master colours
  roofTealHi: '#8DCFD5',
  roofTealLight: '#4FB3BF',
  roofTealMid: '#3A878A',
  roofTealDeep: '#26676E',
  roofTealShadow: '#1D445A',
  roofTealRim: '#FFD98A',
  goldHi: '#FFE9B0',
  goldLight: '#FFC857',
  goldShade: '#D98E3B',
  goldDeep: '#B99149',
  plasterHi: '#FAE6B8',
  plasterShade: '#DAB484',
  plasterViolet: '#C8A79D',
  timberHi: '#C09B6F',
  tileHi: '#FFE9B0',
  tileLight: '#F2A65A',
  tileMid: '#D98E3B',
  tileWarm: '#B5533C',
  tileDeep: '#A63A32',
  tileShadow: '#552E3B',
  stoneHi: '#E1CD9E',
  stoneLight: '#C9B48A',
  stoneMid: '#8C7B5E',
  stoneShade: '#4A4038',
  stoneViolet: '#42374A',
  stoneDeep: '#241C40',
  clothRedHi: '#C26C47',
  clothRedMid: '#B5533C',
  clothRedShade: '#8A2E2A',
  clothTealHi: '#3B898F',
  clothTealShade: '#1E5F6E',
  windowGlowHi: '#FFD98A',
  windowGlowMid: '#FFC857',
  windowGlowDeep: '#FFB45A',
  ironHi: '#7A808C',
  ironMid: '#4A4E5A',
};

export const ART_HEX: Record<string, string> = ART;
