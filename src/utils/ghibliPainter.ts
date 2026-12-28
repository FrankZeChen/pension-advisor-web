/**
 * 电影级手绘风景材质与离屏预渲染引擎（新海诚 / 吉卜力电影美术调色与笔触）。
 * 彻底告别扁平圆形拼云与正弦波假山：
 * 1) 离屏多层笔触体积云贴图（冷影底面 + 柔雾云体 + 逆光暖白银边）
 * 2) 离屏 destination-out 弯月贴图（绝不抠穿云层）
 * 3) 确定性分形棱角雪山剪影与受光/背光山面
 * 4) 细微胶片水彩颗粒纹理
 */

export type RGB = [number, number, number];

export interface CinematicPalette {
  t: number;
  skyTop: RGB;
  skyUpper: RGB;
  skyMid: RGB;
  skyHorizon: RGB;
  sunCore: RGB;
  sunHalo: RGB;
  cloudShadow: RGB;
  cloudMid: RGB;
  cloudLit: RGB;
  alpineFar: RGB;
  alpineFarLit: RGB;
  alpineMid: RGB;
  alpineMidLit: RGB;
  mist: RGB;
  hillFar: RGB;
  hillMid: RGB;
  hillNear: RGB;
  grassSunlit: RGB;
  grassMid: RGB;
  grassDeep: RGB;
  waterZenith: RGB;
  waterHorizon: RGB;
  pathLit: RGB;
  pathShade: RGB;
  windowGlow: number;
  starAlpha: number;
  godRayAlpha: number;
}

export const CINEMATIC_KEYFRAMES: CinematicPalette[] = [
  // 0.00 破晓春原（嫩蓝天穹 -> 粉杏晨光）
  {
    t: 0.0,
    skyTop: [76, 128, 186],
    skyUpper: [122, 168, 212],
    skyMid: [198, 206, 222],
    skyHorizon: [252, 216, 194],
    sunCore: [255, 248, 230],
    sunHalo: [255, 208, 174],
    cloudShadow: [152, 152, 182],
    cloudMid: [238, 226, 224],
    cloudLit: [255, 246, 234],
    alpineFar: [130, 146, 178],
    alpineFarLit: [218, 204, 210],
    alpineMid: [92, 120, 148],
    alpineMidLit: [158, 180, 174],
    mist: [248, 228, 214],
    hillFar: [94, 144, 118],
    hillMid: [76, 128, 92],
    hillNear: [54, 102, 68],
    grassSunlit: [148, 184, 106],
    grassMid: [68, 114, 68],
    grassDeep: [26, 52, 36],
    waterZenith: [78, 134, 174],
    waterHorizon: [224, 208, 202],
    pathLit: [228, 206, 172],
    pathShade: [162, 142, 112],
    windowGlow: 0.08,
    starAlpha: 0.0,
    godRayAlpha: 0.14,
  },
  // 0.28 晴空盛夏（深湛蓝天穹 -> 清透海雾地平线）
  {
    t: 0.28,
    skyTop: [24, 82, 168],
    skyUpper: [54, 128, 206],
    skyMid: [116, 180, 228],
    skyHorizon: [212, 234, 238],
    sunCore: [255, 253, 240],
    sunHalo: [230, 246, 255],
    cloudShadow: [122, 148, 186],
    cloudMid: [228, 234, 242],
    cloudLit: [255, 254, 248],
    alpineFar: [88, 124, 168],
    alpineFarLit: [198, 214, 228],
    alpineMid: [58, 106, 122],
    alpineMidLit: [128, 168, 152],
    mist: [224, 238, 242],
    hillFar: [64, 126, 104],
    hillMid: [48, 114, 78],
    hillNear: [34, 92, 56],
    grassSunlit: [128, 174, 82],
    grassMid: [52, 102, 54],
    grassDeep: [18, 44, 28],
    waterZenith: [34, 98, 156],
    waterHorizon: [182, 218, 228],
    pathLit: [224, 200, 154],
    pathShade: [148, 128, 92],
    windowGlow: 0.0,
    starAlpha: 0.0,
    godRayAlpha: 0.11,
  },
  // 0.55 鎏金盛年（钢蓝高空 -> 琥珀麦金地平线）
  {
    t: 0.55,
    skyTop: [42, 86, 148],
    skyUpper: [82, 130, 178],
    skyMid: [164, 182, 192],
    skyHorizon: [248, 206, 144],
    sunCore: [255, 244, 204],
    sunHalo: [255, 208, 128],
    cloudShadow: [124, 124, 148],
    cloudMid: [232, 214, 194],
    cloudLit: [255, 242, 210],
    alpineFar: [92, 106, 138],
    alpineFarLit: [222, 198, 176],
    alpineMid: [66, 86, 86],
    alpineMidLit: [158, 148, 104],
    mist: [244, 212, 168],
    hillFar: [92, 118, 86],
    hillMid: [104, 114, 62],
    hillNear: [78, 88, 42],
    grassSunlit: [198, 168, 82],
    grassMid: [96, 98, 44],
    grassDeep: [34, 40, 22],
    waterZenith: [46, 88, 128],
    waterHorizon: [236, 194, 138],
    pathLit: [216, 184, 128],
    pathShade: [138, 112, 74],
    windowGlow: 0.34,
    starAlpha: 0.0,
    godRayAlpha: 0.19,
  },
  // 0.75 山海晚晴（紫蓝暮色 -> 燃烧珊瑚金霞）
  {
    t: 0.75,
    skyTop: [30, 44, 92],
    skyUpper: [82, 68, 112],
    skyMid: [196, 112, 92],
    skyHorizon: [252, 188, 108],
    sunCore: [255, 236, 186],
    sunHalo: [255, 148, 84],
    cloudShadow: [86, 62, 88],
    cloudMid: [212, 132, 106],
    cloudLit: [255, 214, 148],
    alpineFar: [68, 62, 96],
    alpineFarLit: [218, 146, 118],
    alpineMid: [46, 50, 68],
    alpineMidLit: [152, 98, 80],
    mist: [238, 164, 124],
    hillFar: [58, 64, 72],
    hillMid: [54, 62, 48],
    hillNear: [34, 44, 34],
    grassSunlit: [168, 116, 66],
    grassMid: [54, 64, 38],
    grassDeep: [18, 26, 20],
    waterZenith: [38, 48, 86],
    waterHorizon: [244, 174, 112],
    pathLit: [186, 138, 96],
    pathShade: [98, 72, 54],
    windowGlow: 0.92,
    starAlpha: 0.28,
    godRayAlpha: 0.22,
  },
  // 0.93 星夜安澜（深邃宝蓝夜空 -> 暖琥珀地平微光）
  {
    t: 0.93,
    skyTop: [10, 18, 44],
    skyUpper: [20, 34, 72],
    skyMid: [38, 56, 98],
    skyHorizon: [96, 102, 128],
    sunCore: [248, 240, 210],
    sunHalo: [148, 168, 212],
    cloudShadow: [22, 30, 56],
    cloudMid: [48, 62, 94],
    cloudLit: [122, 138, 172],
    alpineFar: [24, 34, 64],
    alpineFarLit: [74, 90, 126],
    alpineMid: [18, 28, 48],
    alpineMidLit: [44, 62, 82],
    mist: [84, 98, 130],
    hillFar: [20, 38, 48],
    hillMid: [16, 34, 38],
    hillNear: [12, 26, 28],
    grassSunlit: [44, 74, 68],
    grassMid: [18, 38, 32],
    grassDeep: [8, 16, 16],
    waterZenith: [14, 24, 52],
    waterHorizon: [72, 88, 120],
    pathLit: [92, 96, 106],
    pathShade: [46, 50, 58],
    windowGlow: 1.0,
    starAlpha: 1.0,
    godRayAlpha: 0.04,
  },
];

const RAIN_STORM: CinematicPalette = {
  t: 1,
  skyTop: [34, 44, 56],
  skyUpper: [54, 66, 78],
  skyMid: [82, 96, 106],
  skyHorizon: [130, 140, 148],
  sunCore: [200, 212, 222],
  sunHalo: [140, 156, 170],
  cloudShadow: [42, 50, 62],
  cloudMid: [76, 88, 98],
  cloudLit: [134, 146, 156],
  alpineFar: [48, 60, 74],
  alpineFarLit: [108, 122, 134],
  alpineMid: [38, 50, 58],
  alpineMidLit: [74, 88, 92],
  mist: [128, 138, 146],
  hillFar: [42, 60, 60],
  hillMid: [34, 52, 48],
  hillNear: [24, 38, 36],
  grassSunlit: [68, 92, 74],
  grassMid: [34, 52, 42],
  grassDeep: [14, 24, 20],
  waterZenith: [34, 46, 58],
  waterHorizon: [96, 112, 122],
  pathLit: [96, 98, 94],
  pathShade: [54, 58, 56],
  windowGlow: 0.65,
  starAlpha: 0.0,
  godRayAlpha: 0.0,
};

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function rgba(c: RGB, a = 1): string {
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
}

export function blendPalette(a: CinematicPalette, b: CinematicPalette, t: number): CinematicPalette {
  const k = clamp01(t);
  return {
    t: lerp(a.t, b.t, k),
    skyTop: lerpRGB(a.skyTop, b.skyTop, k),
    skyUpper: lerpRGB(a.skyUpper, b.skyUpper, k),
    skyMid: lerpRGB(a.skyMid, b.skyMid, k),
    skyHorizon: lerpRGB(a.skyHorizon, b.skyHorizon, k),
    sunCore: lerpRGB(a.sunCore, b.sunCore, k),
    sunHalo: lerpRGB(a.sunHalo, b.sunHalo, k),
    cloudShadow: lerpRGB(a.cloudShadow, b.cloudShadow, k),
    cloudMid: lerpRGB(a.cloudMid, b.cloudMid, k),
    cloudLit: lerpRGB(a.cloudLit, b.cloudLit, k),
    alpineFar: lerpRGB(a.alpineFar, b.alpineFar, k),
    alpineFarLit: lerpRGB(a.alpineFarLit, b.alpineFarLit, k),
    alpineMid: lerpRGB(a.alpineMid, b.alpineMid, k),
    alpineMidLit: lerpRGB(a.alpineMidLit, b.alpineMidLit, k),
    mist: lerpRGB(a.mist, b.mist, k),
    hillFar: lerpRGB(a.hillFar, b.hillFar, k),
    hillMid: lerpRGB(a.hillMid, b.hillMid, k),
    hillNear: lerpRGB(a.hillNear, b.hillNear, k),
    grassSunlit: lerpRGB(a.grassSunlit, b.grassSunlit, k),
    grassMid: lerpRGB(a.grassMid, b.grassMid, k),
    grassDeep: lerpRGB(a.grassDeep, b.grassDeep, k),
    waterZenith: lerpRGB(a.waterZenith, b.waterZenith, k),
    waterHorizon: lerpRGB(a.waterHorizon, b.waterHorizon, k),
    pathLit: lerpRGB(a.pathLit, b.pathLit, k),
    pathShade: lerpRGB(a.pathShade, b.pathShade, k),
    windowGlow: lerp(a.windowGlow, b.windowGlow, k),
    starAlpha: lerp(a.starAlpha, b.starAlpha, k),
    godRayAlpha: lerp(a.godRayAlpha, b.godRayAlpha, k),
  };
}

export function sampleCinematicPalette(lifeT: number, rainy: boolean): CinematicPalette {
  const p = clamp01(lifeT);
  let out = CINEMATIC_KEYFRAMES[CINEMATIC_KEYFRAMES.length - 1];
  for (let i = 0; i < CINEMATIC_KEYFRAMES.length - 1; i++) {
    const a = CINEMATIC_KEYFRAMES[i];
    const b = CINEMATIC_KEYFRAMES[i + 1];
    if (p >= a.t && p <= b.t) {
      out = blendPalette(a, b, (p - a.t) / Math.max(0.001, b.t - a.t));
      break;
    }
  }
  return rainy ? blendPalette(out, RAIN_STORM, 0.85) : out;
}

/** 确定性伪随机数生成器（保证每次加载山脉云形稳定美观） */
function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PaintedCloudSprite {
  /** 仅包含透明通道与灰度亮度信息（用于实时按昼夜染色） */
  shadowMask: HTMLCanvasElement;
  litMask: HTMLCanvasElement;
  w: number;
  h: number;
}

/**
 * 预生成 5 朵电影级体积积云灰度贴图（每朵 65+ 柔边径向笔触团簇），
 * 绘制时通过 source-in 混合当前帧的冷影色/暖高光色，实现真实日出-正午-晚霞-星夜过渡。
 */
export function createCloudBankSprites(): PaintedCloudSprite[] {
  const specs = [
    { seed: 101, w: 460, h: 220, lobes: 7 },
    { seed: 207, w: 520, h: 250, lobes: 9 },
    { seed: 313, w: 380, h: 190, lobes: 6 },
    { seed: 421, w: 420, h: 180, lobes: 8 },
    { seed: 559, w: 320, h: 145, lobes: 5 },
  ];

  return specs.map(({ seed, w, h, lobes }) => {
    const rng = mulberry32(seed);
    const shadowMask = document.createElement('canvas');
    shadowMask.width = w;
    shadowMask.height = h;
    const sctx = shadowMask.getContext('2d')!;

    const litMask = document.createElement('canvas');
    litMask.width = w;
    litMask.height = h;
    const lctx = litMask.getContext('2d')!;

    // 先生成有机团簇中心分布（底平顶隆的新海诚积雨云骨架）
    const centers: { x: number; y: number; r: number }[] = [];
    for (let i = 0; i < lobes; i++) {
      const frac = i / Math.max(1, lobes - 1);
      const arch = Math.sin(frac * Math.PI);
      centers.push({
        x: w * (0.14 + frac * 0.72) + (rng() - 0.5) * 24,
        y: h * (0.74 - arch * 0.34) + (rng() - 0.5) * 18,
        r: (32 + arch * 44) * (0.85 + rng() * 0.32),
      });
    }

    // 底层体积阴影（65+ 柔和重叠气笔笔触）
    const drawSoftPuff = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      alpha: number
    ) => {
      const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.55, `rgba(255,255,255,${alpha * 0.72})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };

    for (const c of centers) {
      drawSoftPuff(sctx, c.x, c.y + 8, c.r * 1.06, 0.85);
      for (let k = 0; k < 8; k++) {
        const ang = rng() * Math.PI * 2;
        const dist = rng() * c.r * 0.72;
        drawSoftPuff(
          sctx,
          c.x + Math.cos(ang) * dist,
          c.y + 10 + Math.sin(ang) * dist * 0.65,
          c.r * (0.38 + rng() * 0.34),
          0.42
        );
      }
    }

    // 削平云底制造经典大气层结平底
    sctx.globalCompositeOperation = 'destination-in';
    const baseFade = sctx.createLinearGradient(0, h * 0.04, 0, h * 0.9);
    baseFade.addColorStop(0, 'rgba(255,255,255,1)');
    baseFade.addColorStop(0.84, 'rgba(255,255,255,1)');
    baseFade.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = baseFade;
    sctx.fillRect(0, 0, w, h);
    sctx.globalCompositeOperation = 'source-over';

    // 顶层受光高光蒙版（偏向左上迎光面）
    for (const c of centers) {
      drawSoftPuff(lctx, c.x - c.r * 0.14, c.y - c.r * 0.16, c.r * 0.86, 0.72);
      for (let k = 0; k < 6; k++) {
        const ang = Math.PI + (rng() - 0.15) * Math.PI * 1.15;
        const dist = rng() * c.r * 0.58;
        drawSoftPuff(
          lctx,
          c.x + Math.cos(ang) * dist,
          c.y - c.r * 0.18 + Math.sin(ang) * dist * 0.55,
          c.r * (0.3 + rng() * 0.28),
          0.46
        );
      }
    }
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(shadowMask, 0, 0);
    lctx.globalCompositeOperation = 'source-over';

    return { shadowMask, litMask, w, h };
  });
}

/** 复用离屏画布，为积云实时着上冷影/中调/暖银边色 */
export function drawTintedCloud(
  target: CanvasRenderingContext2D,
  scratch: HTMLCanvasElement,
  sprite: PaintedCloudSprite,
  x: number,
  y: number,
  scale: number,
  pal: CinematicPalette,
  alpha = 1
): void {
  const dw = sprite.w * scale;
  const dh = sprite.h * scale;
  if (scratch.width !== sprite.w || scratch.height !== sprite.h) {
    scratch.width = sprite.w;
    scratch.height = sprite.h;
  }
  const sctx = scratch.getContext('2d')!;
  sctx.globalCompositeOperation = 'source-over';
  sctx.clearRect(0, 0, sprite.w, sprite.h);

  // 先绘阴影层
  sctx.drawImage(sprite.shadowMask, 0, 0);
  sctx.globalCompositeOperation = 'source-in';
  const gShadow = sctx.createLinearGradient(0, 0, 0, sprite.h);
  gShadow.addColorStop(0, rgba(pal.cloudMid, 0.96));
  gShadow.addColorStop(0.55, rgba(pal.cloudMid, 0.94));
  gShadow.addColorStop(1, rgba(pal.cloudShadow, 0.96));
  sctx.fillStyle = gShadow;
  sctx.fillRect(0, 0, sprite.w, sprite.h);

  target.save();
  target.globalAlpha = alpha;
  target.drawImage(scratch, x - dw / 2, y - dh / 2, dw, dh);

  // 再叠高光层（受光面暖白/珊瑚金银边）
  sctx.globalCompositeOperation = 'source-over';
  sctx.clearRect(0, 0, sprite.w, sprite.h);
  sctx.drawImage(sprite.litMask, 0, 0);
  sctx.globalCompositeOperation = 'source-in';
  const gLit = sctx.createLinearGradient(0, 0, sprite.w * 0.4, sprite.h * 0.85);
  gLit.addColorStop(0, rgba(pal.cloudLit, 0.98));
  gLit.addColorStop(1, rgba(pal.cloudMid, 0.1));
  sctx.fillStyle = gLit;
  sctx.fillRect(0, 0, sprite.w, sprite.h);

  target.drawImage(scratch, x - dw / 2, y - dh / 2, dw, dh);
  target.restore();
}

/** 离屏预渲染干净透明的弯月（destination-out 抠除暗部，永不破坏背景云星） */
export function createCrescentMoonSprite(): HTMLCanvasElement {
  const size = 140;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // 外晕光环
  const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 66);
  halo.addColorStop(0, 'rgba(255, 246, 212, 0.55)');
  halo.addColorStop(0.42, 'rgba(216, 228, 255, 0.18)');
  halo.addColorStop(1, 'rgba(216, 228, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.fill();

  // 独立月面层抠弯月
  const moonLayer = document.createElement('canvas');
  moonLayer.width = size;
  moonLayer.height = size;
  const mctx = moonLayer.getContext('2d')!;
  mctx.fillStyle = '#FFF7DC';
  mctx.beginPath();
  mctx.arc(cx, cy, 22, 0, Math.PI * 2);
  mctx.fill();
  mctx.globalCompositeOperation = 'destination-out';
  mctx.beginPath();
  mctx.arc(cx + 10, cy - 8, 19, 0, Math.PI * 2);
  mctx.fill();

  ctx.drawImage(moonLayer, 0, 0);
  return c;
}

export interface AlpineRange {
  points: { x: number; y: number }[];
  ridgeFacets: { x0: number; y0: number; x1: number; y1: number; baseY: number }[];
}

/** 确定性棱角雪山轮廓生成（中点位移 + 棱面受光面） */
export function createAlpineRange(seed: number, segments = 48, peakAmp = 1.0): AlpineRange {
  const rng = mulberry32(seed);
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= segments; i++) {
    const nx = i / segments;
    const envelope =
      Math.sin(nx * Math.PI * 1.15 - 0.1) * 0.55 +
      Math.pow(Math.abs(Math.sin(nx * Math.PI * 2.8 + seed * 0.3)), 1.35) * 0.72 +
      Math.sin(nx * Math.PI * 6.5 + seed) * 0.18;
    const jag = (rng() - 0.5) * 0.16;
    points.push({ x: nx, y: Math.max(0.05, (envelope + jag) * peakAmp) });
  }

  const ridgeFacets: AlpineRange['ridgeFacets'] = [];
  for (let i = 1; i < points.length - 1; i++) {
    if (points[i].y > points[i - 1].y && points[i].y >= points[i + 1].y && points[i].y > 0.38) {
      ridgeFacets.push({
        x0: points[i - 1].x,
        y0: points[i - 1].y,
        x1: points[i].x,
        y1: points[i].y,
        baseY: 0,
      });
    }
  }
  return { points, ridgeFacets };
}

/** 细腻胶片水彩纸质感平铺图案 */
export function createFilmGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const gc = document.createElement('canvas');
  gc.width = 160;
  gc.height = 160;
  const gctx = gc.getContext('2d');
  if (!gctx) return null;
  const img = gctx.createImageData(160, 160);
  const rng = mulberry32(9001);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + Math.floor((rng() - 0.5) * 44);
    img.data[i] = v;
    img.data[i + 1] = v - 2;
    img.data[i + 2] = v - 5;
    img.data[i + 3] = 11;
  }
  gctx.putImageData(img, 0, 0);
  return ctx.createPattern(gc, 'repeat');
}
