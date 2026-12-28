import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePension } from '../context/PensionContext';
import type { LifePathId } from '../types/pension';
import { formatPct, formatWan, formatYuan } from '../utils/format';
import { SoundscapeEngine } from '../utils/soundscape';
import { TravelerSilhouette } from './TravelerSilhouette';

type PrologueStage = 'intro' | 'overlook' | 'voyage' | 'reveal';

type RGB = [number, number, number];

interface GhibliPalette {
  t: number;
  skyTop: RGB;
  skyMid: RGB;
  skyHorizon: RGB;
  cloudShadow: RGB;
  cloudBody: RGB;
  cloudRim: RGB;
  alpineFar: RGB;
  alpineSnow: RGB;
  hillFar: RGB;
  hillMid: RGB;
  hillNear: RGB;
  cliffGrass: RGB;
  cliffGrassDark: RGB;
  waterShallow: RGB;
  waterDeep: RGB;
  road: RGB;
  roadEdge: RGB;
  windowGlow: number;
  starAlpha: number;
  sunGlow: RGB;
}

const KEYFRAMES: GhibliPalette[] = [
  // 0.00 破晓春原（出生 · 童年春风）
  {
    t: 0.0,
    skyTop: [108, 162, 214],
    skyMid: [192, 214, 228],
    skyHorizon: [252, 224, 206],
    cloudShadow: [182, 178, 202],
    cloudBody: [248, 240, 234],
    cloudRim: [255, 248, 238],
    alpineFar: [152, 170, 198],
    alpineSnow: [252, 246, 240],
    hillFar: [118, 168, 134],
    hillMid: [96, 152, 108],
    hillNear: [76, 132, 86],
    cliffGrass: [92, 148, 86],
    cliffGrassDark: [48, 88, 54],
    waterShallow: [134, 198, 214],
    waterDeep: [78, 146, 184],
    road: [228, 206, 168],
    roadEdge: [186, 162, 124],
    windowGlow: 0.0,
    starAlpha: 0.0,
    sunGlow: [255, 238, 206],
  },
  // 0.28 晴空盛夏（青春 · 盛放大陆）
  {
    t: 0.28,
    skyTop: [52, 124, 198],
    skyMid: [122, 186, 232],
    skyHorizon: [224, 240, 236],
    cloudShadow: [158, 176, 204],
    cloudBody: [248, 246, 236],
    cloudRim: [255, 254, 248],
    alpineFar: [118, 152, 188],
    alpineSnow: [250, 250, 246],
    hillFar: [86, 152, 114],
    hillMid: [72, 140, 88],
    hillNear: [62, 124, 68],
    cliffGrass: [88, 146, 68],
    cliffGrassDark: [44, 86, 42],
    waterShallow: [98, 186, 212],
    waterDeep: [48, 124, 172],
    road: [226, 202, 152],
    roadEdge: [176, 150, 108],
    windowGlow: 0.0,
    starAlpha: 0.0,
    sunGlow: [255, 248, 214],
  },
  // 0.55 鎏金盛年（秋实 · 暖金原野）
  {
    t: 0.55,
    skyTop: [66, 118, 172],
    skyMid: [158, 190, 202],
    skyHorizon: [248, 214, 156],
    cloudShadow: [164, 156, 166],
    cloudBody: [250, 236, 212],
    cloudRim: [255, 246, 224],
    alpineFar: [122, 136, 162],
    alpineSnow: [252, 242, 226],
    hillFar: [118, 142, 100],
    hillMid: [126, 136, 74],
    hillNear: [112, 118, 56],
    cliffGrass: [132, 138, 62],
    cliffGrassDark: [64, 72, 34],
    waterShallow: [136, 178, 182],
    waterDeep: [66, 114, 146],
    road: [218, 188, 136],
    roadEdge: [168, 138, 94],
    windowGlow: 0.25,
    starAlpha: 0.0,
    sunGlow: [255, 226, 158],
  },
  // 0.76 山海晚晴（退休 · 晚霞海岸）
  {
    t: 0.76,
    skyTop: [54, 74, 122],
    skyMid: [188, 118, 96],
    skyHorizon: [250, 196, 124],
    cloudShadow: [128, 94, 112],
    cloudBody: [238, 168, 126],
    cloudRim: [255, 228, 176],
    alpineFar: [94, 86, 118],
    alpineSnow: [248, 206, 170],
    hillFar: [84, 92, 88],
    hillMid: [76, 86, 66],
    hillNear: [58, 72, 48],
    cliffGrass: [78, 88, 52],
    cliffGrassDark: [36, 46, 30],
    waterShallow: [232, 166, 112],
    waterDeep: [88, 92, 128],
    road: [198, 158, 112],
    roadEdge: [142, 108, 74],
    windowGlow: 0.88,
    starAlpha: 0.3,
    sunGlow: [255, 208, 132],
  },
  // 0.94 星夜安澜（晚年 · 萤火湖湾）
  {
    t: 0.94,
    skyTop: [18, 30, 62],
    skyMid: [38, 56, 98],
    skyHorizon: [96, 102, 128],
    cloudShadow: [38, 48, 76],
    cloudBody: [68, 84, 118],
    cloudRim: [146, 158, 188],
    alpineFar: [38, 52, 84],
    alpineSnow: [152, 168, 202],
    hillFar: [28, 52, 58],
    hillMid: [24, 48, 48],
    hillNear: [20, 42, 38],
    cliffGrass: [30, 56, 42],
    cliffGrassDark: [14, 28, 24],
    waterShallow: [78, 104, 138],
    waterDeep: [26, 42, 74],
    road: [112, 104, 96],
    roadEdge: [68, 66, 62],
    windowGlow: 1.0,
    starAlpha: 0.95,
    sunGlow: [244, 232, 196],
  },
];

const STORM_PALETTE: GhibliPalette = {
  t: 1,
  skyTop: [46, 58, 72],
  skyMid: [82, 96, 110],
  skyHorizon: [132, 142, 150],
  cloudShadow: [58, 68, 80],
  cloudBody: [98, 110, 122],
  cloudRim: [158, 168, 176],
  alpineFar: [64, 78, 92],
  alpineSnow: [148, 160, 172],
  hillFar: [58, 78, 76],
  hillMid: [48, 68, 62],
  hillNear: [38, 56, 50],
  cliffGrass: [48, 68, 54],
  cliffGrassDark: [24, 38, 30],
  waterShallow: [84, 102, 114],
  waterDeep: [44, 58, 72],
  road: [114, 114, 108],
  roadEdge: [76, 78, 74],
  windowGlow: 0.45,
  starAlpha: 0.0,
  sunGlow: [188, 200, 210],
};

const PATH_OPTIONS: {
  id: LifePathId;
  title: string;
  sub: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'freedom',
    title: '自由远行',
    sub: '55岁提前转身',
    icon: <Compass className="h-4 w-4" />,
  },
  {
    id: 'steady',
    title: '稳步安澜',
    sub: '60岁细水长流',
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    id: 'guardian',
    title: '家族守护',
    sub: '双人长寿缓冲',
    icon: <Shield className="h-4 w-4" />,
  },
];

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t), 3);
}

function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** 平滑进出场包络函数：让沿途风景随时间自然显现与淡去 */
function windowFade(t: number, inStart: number, inEnd: number, outStart: number, outEnd: number): number {
  if (t <= inStart || t >= outEnd) return 0;
  if (t < inEnd) return easeOutCubic((t - inStart) / Math.max(0.001, inEnd - inStart));
  if (t > outStart) return easeOutCubic((outEnd - t) / Math.max(0.001, outEnd - outStart));
  return 1;
}

function rgb(c: RGB, a = 1): string {
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
}

function blendPal(a: GhibliPalette, b: GhibliPalette, t: number): GhibliPalette {
  const k = clamp(t);
  return {
    t: lerp(a.t, b.t, k),
    skyTop: lerpRGB(a.skyTop, b.skyTop, k),
    skyMid: lerpRGB(a.skyMid, b.skyMid, k),
    skyHorizon: lerpRGB(a.skyHorizon, b.skyHorizon, k),
    cloudShadow: lerpRGB(a.cloudShadow, b.cloudShadow, k),
    cloudBody: lerpRGB(a.cloudBody, b.cloudBody, k),
    cloudRim: lerpRGB(a.cloudRim, b.cloudRim, k),
    alpineFar: lerpRGB(a.alpineFar, b.alpineFar, k),
    alpineSnow: lerpRGB(a.alpineSnow, b.alpineSnow, k),
    hillFar: lerpRGB(a.hillFar, b.hillFar, k),
    hillMid: lerpRGB(a.hillMid, b.hillMid, k),
    hillNear: lerpRGB(a.hillNear, b.hillNear, k),
    cliffGrass: lerpRGB(a.cliffGrass, b.cliffGrass, k),
    cliffGrassDark: lerpRGB(a.cliffGrassDark, b.cliffGrassDark, k),
    waterShallow: lerpRGB(a.waterShallow, b.waterShallow, k),
    waterDeep: lerpRGB(a.waterDeep, b.waterDeep, k),
    road: lerpRGB(a.road, b.road, k),
    roadEdge: lerpRGB(a.roadEdge, b.roadEdge, k),
    windowGlow: lerp(a.windowGlow, b.windowGlow, k),
    starAlpha: lerp(a.starAlpha, b.starAlpha, k),
    sunGlow: lerpRGB(a.sunGlow, b.sunGlow, k),
  };
}

function samplePalette(lifeT: number, rainy: boolean): GhibliPalette {
  const p = clamp(lifeT);
  let res = KEYFRAMES[0];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    const a = KEYFRAMES[i];
    const b = KEYFRAMES[i + 1];
    if (p >= a.t && p <= b.t) {
      res = blendPal(a, b, (p - a.t) / Math.max(0.001, b.t - a.t));
      break;
    }
    if (p > KEYFRAMES[KEYFRAMES.length - 1].t) {
      res = KEYFRAMES[KEYFRAMES.length - 1];
    }
  }
  return rainy ? blendPal(res, STORM_PALETTE, 0.86) : res;
}

interface CloudDef {
  x: number;
  y: number;
  scale: number;
  speed: number;
  puffs: { ox: number; oy: number; r: number }[];
}

interface GrassBlade {
  x: number;
  h: number;
  lean: number;
  phase: number;
  w: number;
  flower?: 'white' | 'gold' | 'coral';
}

interface FloatParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface BirdDef {
  x: number;
  y: number;
  speed: number;
  span: number;
  phase: number;
}

interface StarDef {
  x: number;
  y: number;
  r: number;
  phase: number;
}

export const LifeJourneyPrologue: React.FC = () => {
  const {
    profile,
    updateProfile,
    summary,
    monteCarlo,
    readinessScore,
    chosenPath,
    chooseLifePath,
    elderMode,
    setElderMode,
    enterWorkspace,
  } = usePension();

  const activePath: LifePathId = chosenPath ?? 'steady';
  const targetLifeAge = profile.lifeExpectancy + (profile.planningMode === 'couple' ? 4 : 0);

  const [stage, setStage] = useState<PrologueStage>('intro');
  const [introProgress, setIntroProgress] = useState<number>(0);
  const [simAge, setSimAge] = useState<number>(profile.age);
  const [paused, setPaused] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const soundRef = useRef<SoundscapeEngine | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const holdEndRef = useRef<number>(0);
  const lastSoundAgeRef = useRef<number>(profile.age);

  // 非旅行阶段，显示年龄跟随用户选定的起点或终点
  const effectiveSimAge =
    stage === 'voyage' ? simAge : stage === 'reveal' ? targetLifeAge : profile.age;

  const lifeT = clamp(effectiveSimAge / Math.max(1, targetLifeAge));

  const isInShortfallNow =
    (stage === 'voyage' || stage === 'reveal') &&
    summary.depletionAge !== null &&
    effectiveSimAge >= summary.depletionAge;

  const isDarkSky = lifeT > 0.72 || isInShortfallNow;

  // 当前连续年龄对应的精算插值点
  const displayAgeInt = Math.round(effectiveSimAge);
  const livePoint = useMemo(() => {
    const pts = summary.points;
    if (!pts.length) return null;
    if (displayAgeInt <= pts[0].age) return pts[0];
    return pts.find((p) => p.age === displayAgeInt) ?? pts[pts.length - 1];
  }, [summary.points, displayAgeInt]);

  // 连续季节与诗意字幕（无任何离散节点框）
  const narrative = useMemo(() => {
    const retireAge = summary.effectiveRetireAge;
    if (isInShortfallNow) {
      return {
        season: '风原警醒',
        line: `风起雨落，若此刻多留一点晴朗，这段路本不会阴云密布。`,
        stat: `资金约于 ${summary.depletionAge} 岁开始吃紧`,
      };
    }
    if (effectiveSimAge < profile.age - 0.5) {
      return {
        season: effectiveSimAge < 12 ? '破晓春原' : '晴空盛夏',
        line:
          effectiveSimAge < 12
            ? '最初的微风吹过山谷，你带着好奇来到这片广阔大陆。'
            : '少年时期的奔跑与梦想，正悄悄长成今日的你。',
        stat: '已走过的成长岁月',
      };
    }
    if (effectiveSimAge < retireAge - 12) {
      return {
        season: '晴空盛夏',
        line: '风穿过青翠草场，你一边赶路，一边为远方种下绿荫。',
        stat: `累计储备约 ${formatWan(livePoint?.totalFinancialWealth ?? profile.liquidAssets, 0)}`,
      };
    }
    if (effectiveSimAge < retireAge) {
      return {
        season: '鎏金盛年',
        line: '原野渐染暖金，多年前埋下的种子，正顺着时间生长成林。',
        stat: `累计储备约 ${formatWan(livePoint?.totalFinancialWealth ?? 0, 0)}`,
      };
    }
    if (effectiveSimAge < 74) {
      return {
        season: '山海晚晴',
        line: `告别赶路，大海与灯塔在前方展开。每月的退休工资单准时到账。`,
        stat: `退休月领约 ${formatYuan((livePoint?.totalRetirementIncome ?? 0) / 12)}`,
      };
    }
    return {
      season: '星夜安澜',
      line: '萤火点亮宁静的湖湾，你提着灯回头看，整片大陆依然温暖明亮。',
      stat: `退休月领 ${formatYuan((livePoint?.totalRetirementIncome ?? 0) / 12)} · 余粮 ${formatWan(livePoint?.totalFinancialWealth ?? 0, 0)}`,
    };
  }, [
    isInShortfallNow,
    effectiveSimAge,
    profile.age,
    profile.liquidAssets,
    summary.effectiveRetireAge,
    summary.depletionAge,
    livePoint,
  ]);

  // 初始化生成式环境配乐
  useEffect(() => {
    const engine = new SoundscapeEngine();
    soundRef.current = engine;
    return () => {
      engine.dispose();
      soundRef.current = null;
    };
  }, []);

  // 同步配乐生态氛围
  useEffect(() => {
    const biome = lifeT < 0.2 ? 0 : lifeT < 0.45 ? 1 : lifeT < 0.65 ? 2 : lifeT < 0.82 ? 3 : 4;
    soundRef.current?.setBiome(biome, isInShortfallNow);
    if (stage === 'voyage' && !paused) {
      const rounded = Math.round(simAge);
      if (Math.abs(rounded - lastSoundAgeRef.current) >= 10) {
        soundRef.current?.playNodeArrival(
          biome,
          Math.abs(rounded - summary.effectiveRetireAge) <= 1,
          isInShortfallNow
        );
        lastSoundAgeRef.current = rounded;
      }
    }
  }, [lifeT, isInShortfallNow, stage, paused, simAge, summary.effectiveRetireAge]);

  // 鼠标平滑视差监听
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointerTargetRef.current = {
        x: (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2,
        y: (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2,
      };
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const toggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      soundRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  // 同步给 Canvas 循环的实时 Ref
  const mortgageFreeT =
    profile.mortgageDebt > 0 && profile.mortgageYearsLeft > 0
      ? clamp((profile.age + profile.mortgageYearsLeft) / Math.max(1, targetLifeAge))
      : 0;

  const stateRef = useRef({
    stage: 'intro' as PrologueStage,
    introProgress: 0,
    lifeT: 0.35,
    paused: false,
    rainy: false,
    retireT: 0.66,
    mortgageFreeT: 0,
  });

  useEffect(() => {
    stateRef.current = {
      stage,
      introProgress,
      lifeT,
      paused,
      rainy: isInShortfallNow,
      retireT: clamp(summary.effectiveRetireAge / Math.max(1, targetLifeAge)),
      mortgageFreeT,
    };
  }, [
    stage,
    introProgress,
    lifeT,
    paused,
    isInShortfallNow,
    summary.effectiveRetireAge,
    targetLifeAge,
    mortgageFreeT,
  ]);

  // 2 秒开场镜头自云端缓缓俯瞰新大陆
  useEffect(() => {
    if (stage !== 'intro') return;
    let raf = 0;
    const start = performance.now();
    const duration = 2000;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setIntroProgress(t);
      if (t >= 1) {
        setStage('overlook');
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage]);

  // 连续一生动画推进器（从当前起点顺滑流转至生命终点）
  useEffect(() => {
    if (stage !== 'voyage' || paused) return;
    let raf = 0;
    let last = performance.now();
    const yearsPerSec = Math.max(2.6, (targetLifeAge - Math.min(profile.age, targetLifeAge - 10)) / 11.5);

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      setSimAge((prev) => {
        if (prev >= targetLifeAge) {
          holdEndRef.current += dt;
          if (holdEndRef.current >= 1.0) {
            holdEndRef.current = 0;
            setStage('reveal');
          }
          return targetLifeAge;
        }
        holdEndRef.current = 0;
        return Math.min(targetLifeAge, prev + dt * yearsPerSec);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, paused, targetLifeAge, profile.age]);

  // ============ 宫崎骏手绘风开放世界 60fps Canvas 渲染引擎 ============
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // 离线生成轻柔水彩纸纹理（极低透明度增加手绘动画片质感）
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = 160;
    grainCanvas.height = 160;
    const gctx = grainCanvas.getContext('2d');
    if (gctx) {
      const img = gctx.createImageData(160, 160);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 230 + Math.floor(Math.random() * 25);
        img.data[i] = v;
        img.data[i + 1] = v - 4;
        img.data[i + 2] = v - 10;
        img.data[i + 3] = 14;
      }
      gctx.putImageData(img, 0, 0);
    }
    const grainPattern = ctx.createPattern(grainCanvas, 'repeat');

    // 7 朵宫崎骏标志性高耸奶油积雨云
    const clouds: CloudDef[] = [
      {
        x: 0.12,
        y: 0.24,
        scale: 1.05,
        speed: 0.0022,
        puffs: [
          { ox: -62, oy: 12, r: 34 },
          { ox: -28, oy: -18, r: 46 },
          { ox: 18, oy: -28, r: 52 },
          { ox: 64, oy: -4, r: 40 },
          { ox: 94, oy: 16, r: 28 },
        ],
      },
      {
        x: 0.42,
        y: 0.17,
        scale: 1.28,
        speed: 0.0016,
        puffs: [
          { ox: -76, oy: 18, r: 36 },
          { ox: -32, oy: -16, r: 50 },
          { ox: 20, oy: -38, r: 62 },
          { ox: 72, oy: -12, r: 48 },
          { ox: 112, oy: 14, r: 32 },
        ],
      },
      {
        x: 0.78,
        y: 0.22,
        scale: 1.15,
        speed: 0.002,
        puffs: [
          { ox: -68, oy: 14, r: 38 },
          { ox: -20, oy: -24, r: 54 },
          { ox: 34, oy: -18, r: 48 },
          { ox: 78, oy: 12, r: 34 },
        ],
      },
      {
        x: 0.26,
        y: 0.36,
        scale: 0.72,
        speed: 0.0028,
        puffs: [
          { ox: -48, oy: 10, r: 28 },
          { ox: 0, oy: -12, r: 36 },
          { ox: 46, oy: 10, r: 26 },
        ],
      },
      {
        x: 0.63,
        y: 0.35,
        scale: 0.78,
        speed: 0.0025,
        puffs: [
          { ox: -52, oy: 12, r: 28 },
          { ox: -6, oy: -14, r: 40 },
          { ox: 46, oy: 10, r: 30 },
        ],
      },
      {
        x: 0.94,
        y: 0.37,
        scale: 0.68,
        speed: 0.0026,
        puffs: [
          { ox: -44, oy: 8, r: 28 },
          { ox: 6, oy: -12, r: 38 },
          { ox: 46, oy: 12, r: 26 },
        ],
      },
    ];

    // 68 株前景草原风吹野草与小花
    const grasses: GrassBlade[] = Array.from({ length: 68 }, (_, i) => {
      const fRoll = Math.random();
      return {
        x: i / 67 + (Math.random() - 0.5) * 0.018,
        h: 24 + Math.random() * 44,
        lean: (Math.random() - 0.35) * 18,
        phase: Math.random() * Math.PI * 2,
        w: 1.6 + Math.random() * 1.9,
        flower:
          fRoll > 0.88 ? 'white' : fRoll > 0.78 ? 'gold' : fRoll > 0.72 ? 'coral' : undefined,
      };
    });

    const petals: FloatParticle[] = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0.00055 + Math.random() * 0.0006,
      vy: 0.00025 + Math.random() * 0.00045,
      size: 2.6 + Math.random() * 3.4,
      phase: Math.random() * Math.PI * 2,
    }));

    const birds: BirdDef[] = Array.from({ length: 6 }, (_, i) => ({
      x: 0.14 + i * 0.06,
      y: 0.25 + (i % 3) * 0.04,
      speed: 0.0002 + Math.random() * 0.00014,
      span: 6.5 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
    }));

    const stars: StarDef[] = Array.from({ length: 90 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.5,
      r: 0.8 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));

    // 预分配复用粒子池（蒸汽烟圈、农舍炊烟、海湾水灯、星夜流星）
    const steamPuffs = Array.from({ length: 12 }, (_, i) => ({
      active: false,
      x: 0,
      y: 0,
      r: 3,
      alpha: 0,
      phase: i * 0.5,
    }));
    let steamSpawnTimer = 0;
    let steamNextIdx = 0;

    const chimneyPuffs = Array.from({ length: 8 }, (_, i) => ({
      u: i / 8,
      sway: Math.random() * Math.PI * 2,
    }));

    const waterLanterns = Array.from({ length: 10 }, (_, i) => ({
      x: 0.14 + (i / 10) * 0.72 + (Math.random() - 0.5) * 0.04,
      yOff: 26 + (i % 4) * 14,
      phase: Math.random() * Math.PI * 2,
      size: 2.2 + (i % 3) * 0.8,
    }));

    const shootingStar = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      nextSpawnAt: 2.4,
    };

    let trainPos = 0.22;
    let balloonDrift = 0;
    let curPal = samplePalette(stateRef.current.lifeT, false);
    let curPX = 0;
    let curPY = 0;
    let roadFlow = 0;
    let windmillAngle = 0;
    let raf = 0;

    const drawGhibliCloud = (
      cx: number,
      cy: number,
      scale: number,
      puffs: CloudDef['puffs'],
      pal: GhibliPalette
    ) => {
      // 底层冷影
      ctx.fillStyle = rgb(pal.cloudShadow, 0.92);
      ctx.beginPath();
      for (const p of puffs) {
        const px = cx + p.ox * scale;
        const py = cy + (p.oy + 10) * scale;
        ctx.moveTo(px + p.r * scale, py);
        ctx.arc(px, py, p.r * scale, 0, Math.PI * 2);
      }
      ctx.fill();

      // 中层奶油云体
      ctx.fillStyle = rgb(pal.cloudBody, 0.97);
      ctx.beginPath();
      for (const p of puffs) {
        const px = cx + p.ox * scale;
        const py = cy + (p.oy + 1) * scale;
        ctx.moveTo(px + p.r * 0.96 * scale, py);
        ctx.arc(px, py, p.r * 0.96 * scale, 0, Math.PI * 2);
      }
      ctx.fill();

      // 顶层受光暖白高光
      ctx.fillStyle = rgb(pal.cloudRim, 0.92);
      ctx.beginPath();
      for (const p of puffs) {
        const px = cx + (p.ox - 5) * scale;
        const py = cy + (p.oy - 7) * scale;
        ctx.moveTo(px + p.r * 0.72 * scale, py);
        ctx.arc(px, py, p.r * 0.72 * scale, 0, Math.PI * 2);
      }
      ctx.fill();
    };

    const drawCypress = (x: number, y: number, h: number, color: string, rim: string) => {
      ctx.fillStyle = '#4B3726';
      ctx.fillRect(x - 1.5, y - 3, 3, 5);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y - h * 0.55, h * 0.34, h * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.ellipse(x - h * 0.08, y - h * 0.68, h * 0.16, h * 0.3, -0.15, 0, Math.PI * 2);
      ctx.fill();
    };

    const render = (t: number) => {
      const s = stateRef.current;
      const timeSec = t * 0.001;
      const targetPal = samplePalette(s.lifeT, s.rainy);
      curPal = blendPal(curPal, targetPal, 0.08);
      curPX = lerp(curPX, pointerTargetRef.current.x, 0.05);
      curPY = lerp(curPY, pointerTargetRef.current.y, 0.05);

      const introEase = s.stage === 'intro' ? easeOutCubic(s.introProgress) : 1;
      const horizonY =
        (s.stage === 'intro' ? lerp(height * 0.84, height * 0.5, introEase) : height * 0.5) +
        curPY * 10;

      if (s.stage === 'voyage' && !s.paused) {
        roadFlow = (roadFlow + 0.012) % 1;
      } else {
        roadFlow = (roadFlow + 0.0016) % 1;
      }
      windmillAngle += s.rainy ? 0.025 : 0.014;

      // 1. 手绘水粉天空渐变
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 80);
      skyGrad.addColorStop(0, rgb(curPal.skyTop));
      skyGrad.addColorStop(0.58, rgb(curPal.skyMid));
      skyGrad.addColorStop(1, rgb(curPal.skyHorizon));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 星夜繁星与偶发温柔流星
      if (curPal.starAlpha > 0.02) {
        for (const st of stars) {
          const tw = 0.55 + 0.45 * Math.sin(timeSec * 1.8 + st.phase);
          ctx.fillStyle = `rgba(255, 248, 224, ${curPal.starAlpha * tw})`;
          ctx.beginPath();
          ctx.arc(st.x * width - curPX * 8, st.y * height - curPY * 4, st.r, 0, Math.PI * 2);
          ctx.fill();
        }

        if (curPal.starAlpha > 0.45 && !s.rainy) {
          if (!shootingStar.active && timeSec >= shootingStar.nextSpawnAt) {
            shootingStar.active = true;
            shootingStar.x = width * (0.25 + Math.random() * 0.55);
            shootingStar.y = height * (0.06 + Math.random() * 0.16);
            shootingStar.vx = -6.5 - Math.random() * 3;
            shootingStar.vy = 2.6 + Math.random() * 1.6;
            shootingStar.life = 1;
          }
          if (shootingStar.active) {
            shootingStar.x += shootingStar.vx;
            shootingStar.y += shootingStar.vy;
            shootingStar.life -= 0.022;
            const mg = ctx.createLinearGradient(
              shootingStar.x,
              shootingStar.y,
              shootingStar.x - shootingStar.vx * 14,
              shootingStar.y - shootingStar.vy * 14
            );
            mg.addColorStop(0, `rgba(255, 250, 224, ${shootingStar.life * 0.92})`);
            mg.addColorStop(1, 'rgba(255, 250, 224, 0)');
            ctx.strokeStyle = mg;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(shootingStar.x, shootingStar.y);
            ctx.lineTo(
              shootingStar.x - shootingStar.vx * 14,
              shootingStar.y - shootingStar.vy * 14
            );
            ctx.stroke();
            if (shootingStar.life <= 0) {
              shootingStar.active = false;
              shootingStar.nextSpawnAt = timeSec + 3.4 + Math.random() * 2.4;
            }
          }
        }
      }

      // 2. 沿天空弧线连续移动的太阳 / 弯月
      const sunProgress = clamp(s.lifeT / 0.86);
      const sunX = lerp(width * 0.14, width * 0.82, sunProgress) + curPX * 10;
      const sunY =
        horizonY -
        Math.sin(sunProgress * Math.PI) * (height * 0.31) -
        height * 0.04 +
        curPY * 5;
      if (s.lifeT < 0.86 && !s.rainy) {
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
        sunGrad.addColorStop(0, rgb(curPal.sunGlow, 0.92));
        sunGrad.addColorStop(0.32, rgb(curPal.sunGlow, 0.32));
        sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFF9E2';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
        ctx.fill();
      } else if (curPal.starAlpha > 0.25 && !s.rainy) {
        // 温柔弯月
        const mx = width * 0.76 + curPX * 10;
        const my = height * 0.21 + curPY * 5;
        ctx.fillStyle = `rgba(255, 246, 214, ${curPal.starAlpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(mx, my, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgb(curPal.skyTop);
        ctx.beginPath();
        ctx.arc(mx - 10, my - 6, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. 高耸奶油积雨云（多平面漂移视差）
      for (const c of clouds) {
        c.x = (c.x + c.speed * (s.rainy ? 0.06 : 0.02)) % 1.24;
        const cx = (c.x - 0.12) * width - curPX * 14;
        const cy = c.y * height + (horizonY - height * 0.5) * 0.65;
        drawGhibliCloud(cx, cy, c.scale * Math.max(0.75, width / 1380), c.puffs, curPal);
      }

      // 晴朗飞鸟
      if (!s.rainy && curPal.starAlpha < 0.35) {
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.85)';
        ctx.lineWidth = 1.6;
        for (const b of birds) {
          b.x = (b.x + b.speed) % 1.15;
          const bx = (b.x - 0.08) * width - curPX * 16;
          const by = b.y * height + Math.sin(timeSec * 1.4 + b.phase) * 5;
          const flap = Math.sin(timeSec * 5.2 + b.phase) * (b.span * 0.45);
          ctx.beginPath();
          ctx.moveTo(bx - b.span, by + flap);
          ctx.quadraticCurveTo(bx - b.span * 0.35, by - 2.5, bx, by);
          ctx.quadraticCurveTo(bx + b.span * 0.35, by - 2.5, bx + b.span, by + flap);
          ctx.stroke();
        }
      }

      // 季节天空细节 1：童年舞动的菱形纸鸢（0–26%）
      const springAlpha = windowFade(s.lifeT, 0, 0.03, 0.19, 0.27);
      if (springAlpha > 0.02 && !s.rainy) {
        const kx = width * 0.72 + Math.sin(timeSec * 1.1) * 18 - curPX * 14;
        const ky = height * 0.26 + Math.cos(timeSec * 1.5) * 10 - curPY * 8;
        ctx.save();
        ctx.globalAlpha = springAlpha * 0.92;
        // 细风筝线连向右草坡
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 4);
        ctx.quadraticCurveTo(kx + 24, ky + 90, width * 0.79, horizonY + 86);
        ctx.stroke();
        // 飘逸彩尾
        ctx.strokeStyle = '#E8836B';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 10);
        ctx.quadraticCurveTo(
          kx - 14 + Math.sin(timeSec * 3.8) * 6,
          ky + 26,
          kx - 28 + Math.cos(timeSec * 4.2) * 8,
          ky + 36
        );
        ctx.stroke();
        // 菱形纸鸢主体
        ctx.translate(kx, ky);
        ctx.rotate(-0.22 + Math.sin(timeSec * 1.6) * 0.12);
        ctx.fillStyle = '#F7EFE1';
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#E5805B';
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 季节天空细节 2：盛夏高空漂流条纹热气球（20–60%）
      const balloonAlpha = windowFade(s.lifeT, 0.18, 0.25, 0.5, 0.6);
      if (balloonAlpha > 0.02 && !s.rainy) {
        balloonDrift = (balloonDrift + 0.00009) % 1;
        const balloons = [
          { baseX: 0.24, y: 0.2, s: 1.0, c1: '#D96B4A', c2: '#F6E7CB' },
          { baseX: 0.64, y: 0.26, s: 0.72, c1: '#5E8FA8', c2: '#F8EFE0' },
        ];
        ctx.save();
        ctx.globalAlpha = balloonAlpha * 0.9;
        balloons.forEach((bl, i) => {
          const bx = ((bl.baseX + balloonDrift * (i === 0 ? 1 : 0.7)) % 1.12 - 0.06) * width - curPX * 13;
          const by = bl.y * height + Math.sin(timeSec * 0.7 + i * 2) * 7;
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(bl.s, bl.s);
          // 吊篮与细绳
          ctx.strokeStyle = 'rgba(72, 54, 38, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-4, 14);
          ctx.lineTo(-3, 21);
          ctx.moveTo(4, 14);
          ctx.lineTo(3, 21);
          ctx.stroke();
          ctx.fillStyle = '#805737';
          ctx.fillRect(-5, 21, 10, 6);
          // 气球圆顶与竖条纹
          ctx.fillStyle = bl.c2;
          ctx.beginPath();
          ctx.arc(0, 0, 14, Math.PI, 0, false);
          ctx.quadraticCurveTo(14, 11, 5, 14);
          ctx.lineTo(-5, 14);
          ctx.quadraticCurveTo(-14, 11, -14, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = bl.c1;
          ctx.beginPath();
          ctx.ellipse(0, 1, 6.2, 13.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      }

      // 季节天空细节 3：金秋南飞人字雁阵（45–74%）
      const geeseAlpha = windowFade(s.lifeT, 0.43, 0.5, 0.68, 0.75);
      if (geeseAlpha > 0.02 && !s.rainy) {
        const gHeadX = ((0.18 + timeSec * 0.018) % 1.24 - 0.12) * width - curPX * 15;
        const gHeadY = height * 0.25 + Math.sin(timeSec * 0.9) * 6;
        ctx.save();
        ctx.globalAlpha = geeseAlpha * 0.78;
        ctx.strokeStyle = '#3B342E';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 7; i++) {
          const rank = Math.ceil(i / 2);
          const side = i === 0 ? 0 : i % 2 === 1 ? -1 : 1;
          const gx = gHeadX - rank * 16;
          const gy = gHeadY + side * rank * 8;
          const flap = Math.sin(timeSec * 4.6 + i * 0.6) * 3;
          ctx.beginPath();
          ctx.moveTo(gx - 6, gy + flap);
          ctx.quadraticCurveTo(gx - 2, gy - 2, gx, gy);
          ctx.quadraticCurveTo(gx + 2, gy - 2, gx + 6, gy + flap);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. 远方阿尔卑斯雪峰（大气透视柔化）
      ctx.beginPath();
      ctx.moveTo(-40, height);
      for (let x = -40; x <= width + 40; x += 48) {
        const nx = x / width;
        const ridge =
          horizonY -
          28 -
          Math.abs(Math.sin(nx * 5.2 + 0.5 - curPX * 0.05)) * 78 -
          Math.cos(nx * 11.4 - 0.4) * 26;
        ctx.lineTo(x, ridge);
      }
      ctx.lineTo(width + 40, height);
      ctx.closePath();
      ctx.fillStyle = rgb(curPal.alpineFar);
      ctx.fill();

      // 阳光雪脊高光
      ctx.strokeStyle = rgb(curPal.alpineSnow, s.rainy ? 0.25 : 0.72);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let x = -40; x <= width + 40; x += 48) {
        const nx = x / width;
        const ridge =
          horizonY -
          28 -
          Math.abs(Math.sin(nx * 5.2 + 0.5 - curPX * 0.05)) * 78 -
          Math.cos(nx * 11.4 - 0.4) * 26;
        if (x === -40) ctx.moveTo(x, ridge);
        else ctx.lineTo(x, ridge);
      }
      ctx.stroke();

      // 5. 广阔河谷、湖海扩展（退休起渐渐展开辽阔金色海岸）
      const seaReveal = clamp((s.lifeT - 0.52) / 0.26);
      const valleyGrad = ctx.createLinearGradient(0, horizonY - 10, 0, height);
      valleyGrad.addColorStop(0, rgb(curPal.hillFar));
      valleyGrad.addColorStop(0.55, rgb(curPal.hillMid));
      valleyGrad.addColorStop(1, rgb(curPal.hillNear));
      ctx.fillStyle = valleyGrad;
      ctx.fillRect(0, horizonY - 4, width, height - horizonY + 10);

      // 大海/河谷水面（带柔缓起伏的远岸海岸线，告别生硬直线）
      const waterGrad = ctx.createLinearGradient(0, horizonY + 8, 0, horizonY + 150);
      waterGrad.addColorStop(0, rgb(curPal.waterShallow, 0.94));
      waterGrad.addColorStop(1, rgb(curPal.waterDeep, 0.98));
      const seaH = lerp(64, height * 0.25, seaReveal);
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(-20, horizonY + 10);
      for (let x = -20; x <= width + 20; x += 48) {
        const shore = Math.sin(x * 0.0045 + 0.8) * 9 + Math.cos(x * 0.011) * 4;
        ctx.lineTo(x, horizonY + 10 + shore);
      }
      ctx.lineTo(width + 20, horizonY + seaH);
      ctx.lineTo(-20, horizonY + seaH);
      ctx.closePath();
      ctx.fill();

      // 柔化远岸薄雾与浅滩亮边
      const shoreMist = ctx.createLinearGradient(0, horizonY - 8, 0, horizonY + 26);
      shoreMist.addColorStop(0, rgb(curPal.skyHorizon, 0));
      shoreMist.addColorStop(0.55, rgb(curPal.skyHorizon, s.rainy ? 0.22 : 0.34));
      shoreMist.addColorStop(1, rgb(curPal.waterShallow, 0));
      ctx.fillStyle = shoreMist;
      ctx.fillRect(0, horizonY - 8, width, 34);

      // 远处海湾绿屿（增强新大陆纵深层次）
      ctx.fillStyle = rgb(curPal.hillFar, 0.92);
      ctx.beginPath();
      ctx.ellipse(width * 0.48 - curPX * 12, horizonY + 14, width * 0.14, 15, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(width * 0.89 - curPX * 10, horizonY + 16, width * 0.11, 13, 0, Math.PI, 0);
      ctx.fill();

      // 水面波光粼粼
      ctx.fillStyle = rgb(curPal.sunGlow, s.rainy ? 0.14 : 0.46);
      for (let i = 0; i < 16; i++) {
        const wy = horizonY + 22 + (i * 7) % 68;
        const wx =
          ((i * 0.09 + Math.sin(timeSec * 0.5 + i) * 0.02) % 1) * width - curPX * 12;
        ctx.fillRect(wx, wy, 22 + (i % 4) * 14, 1.8);
      }

      // 标志性宫崎骏风石拱桥与红白蒸汽小火车（青春与盛年 14–66%）
      const trainAlpha = windowFade(s.lifeT, 0.12, 0.2, 0.58, 0.67);
      if (trainAlpha > 0.02) {
        const bridgeY = horizonY + 34;
        const bridgeX0 = width * 0.04 - curPX * 14;
        const bridgeX1 = width * 0.66 - curPX * 14;
        const spanW = bridgeX1 - bridgeX0;

        ctx.save();
        ctx.globalAlpha = trainAlpha;
        // 桥体与连续拱洞
        ctx.fillStyle = rgb(lerpRGB(curPal.alpineFar, [196, 184, 162], 0.48), 0.92);
        ctx.fillRect(bridgeX0, bridgeY, spanW, 24);
        ctx.fillStyle = rgb(curPal.waterDeep, 0.86);
        const arches = 9;
        const archStep = spanW / arches;
        for (let i = 0; i < arches; i++) {
          const ax = bridgeX0 + i * archStep + archStep * 0.5;
          ctx.beginPath();
          ctx.arc(ax, bridgeY + 24, archStep * 0.34, Math.PI, 0, false);
          ctx.fill();
        }
        // 桥面石栏高光
        ctx.strokeStyle = rgb(curPal.sunGlow, 0.38);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bridgeX0, bridgeY);
        ctx.lineTo(bridgeX1, bridgeY);
        ctx.stroke();

        // 匀速驶过的红白复古蒸汽小火车
        if (!s.paused) {
          trainPos = (trainPos + 0.00125) % 1.35;
        }
        const locoX = bridgeX0 + (trainPos - 0.16) * spanW;
        const carY = bridgeY - 7;
        const carWinGlow = clamp(curPal.windowGlow + (s.lifeT > 0.45 ? 0.38 : 0));

        // 3 节车厢 + 1 节车头
        for (let c = 3; c >= 0; c--) {
          const cx = locoX - c * 22;
          if (cx < bridgeX0 - 20 || cx > bridgeX1 + 6) continue;
          if (c === 0) {
            // 蒸汽机车头
            ctx.fillStyle = '#3C322C';
            ctx.fillRect(cx, carY - 2, 16, 9);
            ctx.fillStyle = '#B84737';
            ctx.fillRect(cx, carY + 3, 16, 4);
            ctx.fillStyle = '#2B2420';
            ctx.fillRect(cx + 11, carY - 8, 3.5, 6);
            // 柔和前灯
            ctx.fillStyle = '#FFF5C4';
            ctx.beginPath();
            ctx.arc(cx + 16.5, carY + 1, 1.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // 红白客车厢
            ctx.fillStyle = '#F7EFE0';
            ctx.fillRect(cx, carY, 18, 7);
            ctx.fillStyle = '#C44E3D';
            ctx.fillRect(cx, carY + 4, 18, 3);
            ctx.fillStyle = '#52443A';
            ctx.fillRect(cx - 0.5, carY - 1, 19, 1.5);
            // 车窗（暮色亮起暖黄光）
            ctx.fillStyle =
              carWinGlow > 0.15
                ? `rgba(255, 224, 134, ${0.45 + carWinGlow * 0.55})`
                : '#4E6270';
            ctx.fillRect(cx + 2.5, carY + 1.2, 3, 2.2);
            ctx.fillRect(cx + 7.5, carY + 1.2, 3, 2.2);
            ctx.fillRect(cx + 12.5, carY + 1.2, 3, 2.2);
          }
        }

        // 蒸汽烟圈粒子发射与消散
        steamSpawnTimer += 1;
        if (steamSpawnTimer >= 12 && locoX > bridgeX0 && locoX < bridgeX1) {
          steamSpawnTimer = 0;
          const puff = steamPuffs[steamNextIdx % steamPuffs.length];
          steamNextIdx += 1;
          puff.active = true;
          puff.x = locoX + 12;
          puff.y = carY - 10;
          puff.r = 2.8;
          puff.alpha = 0.72;
        }
        ctx.fillStyle = 'rgba(255, 250, 242, 0.85)';
        for (const pf of steamPuffs) {
          if (!pf.active) continue;
          pf.x -= 0.48;
          pf.y -= 0.34;
          pf.r += 0.12;
          pf.alpha -= 0.011;
          if (pf.alpha <= 0) {
            pf.active = false;
            continue;
          }
          ctx.globalAlpha = trainAlpha * pf.alpha;
          ctx.beginPath();
          ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 远海双帆船与海岸灯塔旋转光束（晚晴渐显）
      if (seaReveal > 0.15) {
        const shipX = width * (0.28 + Math.sin(timeSec * 0.12) * 0.025) - curPX * 16;
        const shipY = horizonY + 46;
        ctx.globalAlpha = seaReveal;
        // 主白帆船及水面倒影
        ctx.fillStyle = 'rgba(255, 248, 224, 0.22)';
        ctx.fillRect(shipX - 9, shipY + 6, 18, 2);
        ctx.fillStyle = '#5C3C24';
        ctx.beginPath();
        ctx.moveTo(shipX - 10, shipY);
        ctx.lineTo(shipX + 10, shipY);
        ctx.lineTo(shipX + 6, shipY + 5);
        ctx.lineTo(shipX - 7, shipY + 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFF9EA';
        ctx.beginPath();
        ctx.moveTo(shipX, shipY - 1);
        ctx.lineTo(shipX, shipY - 18);
        ctx.lineTo(shipX + 11, shipY - 3);
        ctx.closePath();
        ctx.fill();

        // 远景第二艘小红帆船
        const ship2X = width * (0.62 - Math.sin(timeSec * 0.09) * 0.02) - curPX * 13;
        const ship2Y = horizonY + 38;
        ctx.fillStyle = '#523622';
        ctx.fillRect(ship2X - 6, ship2Y, 12, 3.5);
        ctx.fillStyle = '#D97B60';
        ctx.beginPath();
        ctx.moveTo(ship2X, ship2Y - 1);
        ctx.lineTo(ship2X, ship2Y - 12);
        ctx.lineTo(ship2X + 7.5, ship2Y - 2);
        ctx.closePath();
        ctx.fill();

        // 右岸红白灯塔与真实扫掠光束
        const lx = width * 0.78 - curPX * 18;
        const ly = horizonY + 54;
        ctx.fillStyle = rgb(curPal.hillNear);
        ctx.beginPath();
        ctx.ellipse(lx, ly + 10, 44, 14, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#FAF5EA';
        ctx.fillRect(lx - 4, ly - 32, 8, 36);
        ctx.fillStyle = '#C95A3F';
        ctx.fillRect(lx - 4.2, ly - 24, 8.4, 7);
        ctx.fillRect(lx - 4.2, ly - 9, 8.4, 7);
        ctx.fillStyle = '#C95A3F';
        ctx.beginPath();
        ctx.moveTo(lx - 6, ly - 32);
        ctx.lineTo(lx, ly - 40);
        ctx.lineTo(lx + 6, ly - 32);
        ctx.closePath();
        ctx.fill();
        if (curPal.windowGlow > 0.15) {
          const beamAngle = -Math.PI * 0.85 + Math.sin(timeSec * 0.52) * 0.28;
          const beamLen = width * 0.28;
          const beamSweep = ctx.createLinearGradient(
            lx,
            ly - 34,
            lx + Math.cos(beamAngle) * beamLen,
            ly - 34 + Math.sin(beamAngle) * beamLen
          );
          beamSweep.addColorStop(0, `rgba(255, 242, 186, ${curPal.windowGlow * 0.36})`);
          beamSweep.addColorStop(1, 'rgba(255, 242, 186, 0)');
          ctx.fillStyle = beamSweep;
          ctx.beginPath();
          ctx.moveTo(lx, ly - 34);
          ctx.lineTo(
            lx + Math.cos(beamAngle - 0.08) * beamLen,
            ly - 34 + Math.sin(beamAngle - 0.08) * beamLen
          );
          ctx.lineTo(
            lx + Math.cos(beamAngle + 0.08) * beamLen,
            ly - 34 + Math.sin(beamAngle + 0.08) * beamLen
          );
          ctx.closePath();
          ctx.fill();

          const beamG = ctx.createRadialGradient(lx, ly - 34, 2, lx, ly - 34, 72);
          beamG.addColorStop(0, `rgba(255, 240, 178, ${curPal.windowGlow * 0.85})`);
          beamG.addColorStop(1, 'rgba(255, 240, 178, 0)');
          ctx.fillStyle = beamG;
          ctx.beginPath();
          ctx.arc(lx, ly - 34, 72, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 星夜海湾漂浮水灯（星夜安澜且非雨夜）
      if (curPal.starAlpha > 0.25 && !s.rainy) {
        for (const wl of waterLanterns) {
          const wx = wl.x * width + Math.sin(timeSec * 0.6 + wl.phase) * 10 - curPX * 14;
          const wy = horizonY + wl.yOff;
          const glow = (0.55 + 0.45 * Math.sin(timeSec * 2.2 + wl.phase)) * curPal.starAlpha;
          ctx.fillStyle = `rgba(255, 224, 132, ${glow * 0.28})`;
          ctx.beginPath();
          ctx.arc(wx, wy, wl.size * 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 244, 196, ${glow * 0.92})`;
          ctx.beginPath();
          ctx.arc(wx, wy, wl.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. 中景绵延山丘 + 风车小镇 + 柏树群
      // 左丘（柔和起伏直至海湾）
      ctx.beginPath();
      ctx.moveTo(-40, height);
      ctx.bezierCurveTo(
        width * 0.12 - curPX * 20,
        horizonY + 46,
        width * 0.32 - curPX * 20,
        horizonY + 34,
        width * 0.56 - curPX * 20,
        horizonY + 128
      );
      ctx.lineTo(width * 0.56, height);
      ctx.closePath();
      ctx.fillStyle = rgb(curPal.hillMid);
      ctx.fill();

      // 左丘向光草缘
      ctx.beginPath();
      ctx.moveTo(-40, horizonY + 90);
      ctx.bezierCurveTo(
        width * 0.12 - curPX * 20,
        horizonY + 46,
        width * 0.32 - curPX * 20,
        horizonY + 34,
        width * 0.56 - curPX * 20,
        horizonY + 128
      );
      ctx.strokeStyle = rgb(curPal.cliffGrass, 0.48);
      ctx.lineWidth = 4;
      ctx.stroke();

      // 右丘
      ctx.beginPath();
      ctx.moveTo(width * 0.42, height);
      ctx.bezierCurveTo(
        width * 0.68 - curPX * 22,
        horizonY + 48,
        width * 0.88 - curPX * 22,
        horizonY + 44,
        width + 40,
        horizonY + 120
      );
      ctx.lineTo(width + 40, height);
      ctx.closePath();
      ctx.fillStyle = rgb(curPal.hillNear);
      ctx.fill();

      // 远处右侧海湾岛屿上再添一抹温暖草坡
      ctx.beginPath();
      ctx.moveTo(width * 0.42, horizonY + 128);
      ctx.bezierCurveTo(
        width * 0.68 - curPX * 22,
        horizonY + 48,
        width * 0.88 - curPX * 22,
        horizonY + 44,
        width + 40,
        horizonY + 120
      );
      ctx.strokeStyle = rgb(curPal.cliffGrass, 0.36);
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // 金秋麦浪梯田与圆草垛（盛年 44–75%）
      const wheatAlpha = windowFade(s.lifeT, 0.42, 0.5, 0.68, 0.76);
      if (wheatAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = wheatAlpha * 0.78;
        ctx.strokeStyle = '#E6B85C';
        ctx.lineWidth = 3.2;
        for (let r = 0; r < 4; r++) {
          const wy = horizonY + 88 + r * 14;
          ctx.beginPath();
          ctx.moveTo(width * 0.62 - curPX * 22, wy + 12);
          ctx.quadraticCurveTo(
            width * 0.79 - curPX * 22 + Math.sin(timeSec * 1.4 + r) * 5,
            wy - 8,
            width * 0.96 - curPX * 22,
            wy + 8
          );
          ctx.stroke();
        }
        // 丰收圆草垛
        [
          { x: 0.75, y: 102, r: 8 },
          { x: 0.81, y: 112, r: 7 },
        ].forEach((hs) => {
          const hx = width * hs.x - curPX * 22;
          const hy = horizonY + hs.y;
          ctx.fillStyle = '#D9A74A';
          ctx.beginPath();
          ctx.arc(hx, hy, hs.r, Math.PI, 0, false);
          ctx.fill();
          ctx.fillStyle = '#B8842D';
          ctx.fillRect(hx - hs.r, hy, hs.r * 2, 2.5);
        });
        ctx.restore();
      }

      // 左山坡上的转动白帆风车、错落红瓦小屋与袅袅炊烟
      const vx = width * 0.22 - curPX * 20;
      const vy = horizonY + 86;
      // 远处赭黄小屋
      ctx.fillStyle = '#F0E4CE';
      ctx.fillRect(vx - 62, vy - 2, 16, 13);
      ctx.fillStyle = '#C98A42';
      ctx.beginPath();
      ctx.moveTo(vx - 65, vy - 2);
      ctx.lineTo(vx - 54, vy - 12);
      ctx.lineTo(vx - 43, vy - 2);
      ctx.closePath();
      ctx.fill();
      if (curPal.windowGlow > 0.08) {
        ctx.fillStyle = `rgba(255, 222, 128, ${curPal.windowGlow})`;
        ctx.fillRect(vx - 56, vy + 3, 4, 4);
      }

      // 近处红瓦主石屋
      ctx.fillStyle = '#EAE0CE';
      ctx.fillRect(vx - 38, vy - 10, 22, 16);
      // 烟囱与袅袅炊烟
      ctx.fillStyle = '#8F5B4A';
      ctx.fillRect(vx - 20, vy - 22, 4, 9);
      if (!s.rainy) {
        ctx.fillStyle = `rgba(255, 250, 242, ${curPal.starAlpha > 0.5 ? 0.34 : 0.48})`;
        for (const cp of chimneyPuffs) {
          cp.u = (cp.u + 0.0045) % 1;
          const sx = vx - 18 + Math.sin(timeSec * 1.1 + cp.sway + cp.u * 4) * 5 + cp.u * 8;
          const sy = vy - 24 - cp.u * 30;
          ctx.globalAlpha = (1 - cp.u) * 0.52;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 + cp.u * 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#BD5B42';
      ctx.beginPath();
      ctx.moveTo(vx - 42, vy - 10);
      ctx.lineTo(vx - 27, vy - 22);
      ctx.lineTo(vx - 12, vy - 10);
      ctx.closePath();
      ctx.fill();
      if (curPal.windowGlow > 0.08) {
        ctx.fillStyle = `rgba(255, 222, 128, ${curPal.windowGlow})`;
        ctx.fillRect(vx - 32, vy - 4, 5, 5);
        ctx.fillRect(vx - 23, vy - 4, 5, 5);
      }

      // 房贷清零后，主屋旁悄然绽放一簇暖金小花园
      if (s.lifeT >= s.mortgageFreeT && s.mortgageFreeT > 0 && !s.rainy) {
        ctx.fillStyle = '#F7C95B';
        ctx.beginPath();
        ctx.arc(vx - 14, vy + 7, 3, 0, Math.PI * 2);
        ctx.arc(vx - 42, vy + 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F09480';
        ctx.beginPath();
        ctx.arc(vx - 22, vy + 9, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 第三间靠山小舍
      ctx.fillStyle = '#E6DAC6';
      ctx.fillRect(vx + 16, vy - 2, 15, 11);
      ctx.fillStyle = '#B85A40';
      ctx.beginPath();
      ctx.moveTo(vx + 13, vy - 2);
      ctx.lineTo(vx + 23.5, vy - 11);
      ctx.lineTo(vx + 34, vy - 2);
      ctx.closePath();
      ctx.fill();
      if (curPal.windowGlow > 0.08) {
        ctx.fillStyle = `rgba(255, 222, 128, ${curPal.windowGlow})`;
        ctx.fillRect(vx + 21, vy + 2, 4, 4);
      }

      // 风车塔
      ctx.fillStyle = '#F2EADE';
      ctx.beginPath();
      ctx.moveTo(vx - 6, vy - 32);
      ctx.lineTo(vx + 6, vy - 32);
      ctx.lineTo(vx + 10, vy + 6);
      ctx.lineTo(vx - 10, vy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#B85A40';
      ctx.beginPath();
      ctx.arc(vx, vy - 32, 7, Math.PI, 0);
      ctx.fill();
      if (curPal.windowGlow > 0.08) {
        ctx.fillStyle = `rgba(255, 222, 128, ${curPal.windowGlow})`;
        ctx.fillRect(vx - 2.5, vy - 16, 5, 6);
      }
      // 转动风车翼
      ctx.save();
      ctx.translate(vx, vy - 30);
      ctx.rotate(windmillAngle);
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#5E432C';
        ctx.fillRect(-1.2, 0, 2.4, 28);
        ctx.fillStyle = '#FAF4E8';
        ctx.fillRect(1.2, 6, 7.5, 20);
      }
      ctx.restore();

      // 春日樱花树与随风荡漾的木秋千（0–28%）
      const cherryAlpha = windowFade(s.lifeT, 0, 0.02, 0.21, 0.29);
      if (cherryAlpha > 0.02) {
        const tx = width * 0.78 - curPX * 22;
        const ty = horizonY + 94;
        ctx.save();
        ctx.globalAlpha = cherryAlpha;
        // 树干与横枝
        ctx.strokeStyle = '#5C402C';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty + 14);
        ctx.quadraticCurveTo(tx - 2, ty - 8, tx + 2, ty - 26);
        ctx.moveTo(tx + 2, ty - 14);
        ctx.lineTo(tx + 20, ty - 22);
        ctx.stroke();
        // 木秋千（轻柔摆动）
        const swingAng = Math.sin(timeSec * 1.45) * 0.22;
        ctx.save();
        ctx.translate(tx + 17, ty - 20);
        ctx.rotate(swingAng);
        ctx.strokeStyle = '#6B523E';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-3, 0);
        ctx.lineTo(-3, 22);
        ctx.moveTo(3, 0);
        ctx.lineTo(3, 22);
        ctx.stroke();
        ctx.fillStyle = '#9E6E46';
        ctx.fillRect(-5.5, 21, 11, 3);
        ctx.restore();
        // 柔和粉樱树冠
        ctx.fillStyle = '#F7C2CC';
        ctx.beginPath();
        ctx.arc(tx - 6, ty - 28, 17, 0, Math.PI * 2);
        ctx.arc(tx + 10, ty - 34, 19, 0, Math.PI * 2);
        ctx.arc(tx + 24, ty - 26, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE3E8';
        ctx.beginPath();
        ctx.arc(tx + 6, ty - 40, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 星夜湖畔暖灯茶亭（晚晴至星夜 74–100%，非雨夜）
      const pavilionAlpha = windowFade(s.lifeT, 0.72, 0.8, 1.1, 1.2);
      if (pavilionAlpha > 0.02 && !s.rainy) {
        const px = width * 0.8 - curPX * 22;
        const py = horizonY + 100;
        ctx.save();
        ctx.globalAlpha = pavilionAlpha;
        // 温暖灯晕
        const pGlow = ctx.createRadialGradient(px, py - 12, 4, px, py - 12, 54);
        pGlow.addColorStop(0, 'rgba(255, 222, 132, 0.52)');
        pGlow.addColorStop(1, 'rgba(255, 222, 132, 0)');
        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(px, py - 12, 54, 0, Math.PI * 2);
        ctx.fill();
        // 木柱与飞檐屋顶
        ctx.fillStyle = '#3B2C22';
        ctx.fillRect(px - 18, py - 18, 3, 20);
        ctx.fillRect(px + 15, py - 18, 3, 20);
        ctx.fillRect(px - 22, py + 1, 44, 4);
        ctx.fillStyle = '#523B2B';
        ctx.beginPath();
        ctx.moveTo(px - 28, py - 17);
        ctx.quadraticCurveTo(px, py - 34, px + 28, py - 17);
        ctx.closePath();
        ctx.fill();
        // 悬垂纸灯笼
        ctx.fillStyle = '#FFF1B8';
        ctx.beginPath();
        ctx.arc(px, py - 13, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 点缀手绘小柏树
      const treeColor = rgb(curPal.cliffGrassDark, 0.92);
      const treeRim = rgb(curPal.cliffGrass, 0.85);
      [
        { x: 0.13, y: 100, h: 30 },
        { x: 0.16, y: 96, h: 24 },
        { x: 0.29, y: 104, h: 28 },
        { x: 0.32, y: 108, h: 22 },
        { x: 0.69, y: 96, h: 26 },
        { x: 0.72, y: 92, h: 32 },
        { x: 0.84, y: 104, h: 26 },
      ].forEach((tr) => {
        drawCypress(width * tr.x - curPX * 20, horizonY + tr.y, tr.h, treeColor, treeRim);
      });

      // 7. 阳光泥土小径 + 小木质指路牌 + 乡间小石桥
      const pathTopX = width * 0.44 - curPX * 18;
      const pathTopY = horizonY + 106;
      const pathBotX = width * 0.5;
      ctx.beginPath();
      ctx.moveTo(pathTopX - 8, pathTopY);
      ctx.quadraticCurveTo(width * 0.56, horizonY + 185, pathBotX - 110, height);
      ctx.lineTo(pathBotX + 110, height);
      ctx.quadraticCurveTo(width * 0.61, horizonY + 185, pathTopX + 8, pathTopY);
      ctx.closePath();
      ctx.fillStyle = rgb(curPal.road);
      ctx.fill();
      ctx.strokeStyle = rgb(curPal.roadEdge, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();

      // 路旁小木质指路牌
      const signX = width * 0.39 - curPX * 21;
      const signY = horizonY + 132;
      ctx.fillStyle = '#5B3E28';
      ctx.fillRect(signX - 1.5, signY - 16, 3, 20);
      ctx.fillStyle = '#A67A4E';
      ctx.beginPath();
      ctx.moveTo(signX - 2, signY - 15);
      ctx.lineTo(signX + 14, signY - 15);
      ctx.lineTo(signX + 19, signY - 11.5);
      ctx.lineTo(signX + 14, signY - 8);
      ctx.lineTo(signX - 2, signY - 8);
      ctx.closePath();
      ctx.fill();

      // 流动石板纹理提示前进
      ctx.fillStyle = rgb(curPal.sunGlow, s.rainy ? 0.15 : 0.34);
      for (let i = 0; i < 6; i++) {
        const u = (i / 6 + roadFlow) % 1;
        const py = lerp(pathTopY + 14, height - 12, u * u);
        const px = lerp(pathTopX, pathBotX, Math.pow(u, 0.9)) + Math.sin(u * Math.PI) * 32;
        ctx.fillRect(px - lerp(6, 28, u), py, lerp(12, 56, u), lerp(1.5, 4, u));
      }

      // 8. 前景山坡草坪剪影（第三视角观察台）
      const cliffY = height - 88;
      ctx.beginPath();
      ctx.moveTo(-20, height + 20);
      ctx.lineTo(-20, cliffY + 10);
      ctx.quadraticCurveTo(width * 0.25, cliffY - 18, width * 0.5, cliffY + 6);
      ctx.quadraticCurveTo(width * 0.75, cliffY - 14, width + 20, cliffY + 12);
      ctx.lineTo(width + 20, height + 20);
      ctx.closePath();
      ctx.fillStyle = rgb(curPal.cliffGrassDark);
      ctx.fill();

      // 亮面草坪坡缘
      ctx.beginPath();
      ctx.moveTo(-20, cliffY + 16);
      ctx.quadraticCurveTo(width * 0.25, cliffY - 14, width * 0.5, cliffY + 10);
      ctx.quadraticCurveTo(width * 0.75, cliffY - 10, width + 20, cliffY + 18);
      ctx.lineTo(width + 20, cliffY + 34);
      ctx.quadraticCurveTo(width * 0.5, cliffY + 14, -20, cliffY + 32);
      ctx.closePath();
      ctx.fillStyle = rgb(curPal.cliffGrass, 0.85);
      ctx.fill();

      // 风吹摇曳的野草与小花
      ctx.lineCap = 'round';
      for (const g of grasses) {
        const gx = g.x * width - curPX * 28;
        const gy = cliffY + 18 + Math.sin(g.x * Math.PI) * 6;
        const sway = Math.sin(timeSec * 2.1 + g.phase + g.x * 8) * (s.rainy ? 14 : 9) + g.lean * 0.4;
        ctx.strokeStyle =
          g.phase > Math.PI ? rgb(curPal.cliffGrass) : rgb(curPal.cliffGrassDark);
        ctx.lineWidth = g.w;
        ctx.beginPath();
        ctx.moveTo(gx, gy + 16);
        ctx.quadraticCurveTo(gx + sway * 0.45, gy - g.h * 0.45, gx + sway, gy - g.h);
        ctx.stroke();

        if (g.flower && !s.rainy && curPal.starAlpha < 0.65) {
          ctx.fillStyle =
            g.flower === 'white' ? '#FFFBF0' : g.flower === 'gold' ? '#F8CE5C' : '#E87B5A';
          ctx.beginPath();
          ctx.arc(gx + sway, gy - g.h, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 9. 季节氛围粒子（春樱花瓣 -> 夏日蒲公英 -> 秋金叶 -> 星夜萤火虫 / 暴雨）
      if (s.rainy) {
        ctx.strokeStyle = 'rgba(216, 228, 238, 0.42)';
        ctx.lineWidth = 1.25;
        for (const pt of petals) {
          pt.x = (pt.x - 0.008 + 1) % 1;
          pt.y = (pt.y + 0.032) % 1;
          const rx = pt.x * width;
          const ry = pt.y * height;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 10, ry + 26);
          ctx.stroke();
        }
      } else if (curPal.starAlpha > 0.35) {
        // 温暖萤火虫
        for (const pt of petals) {
          pt.x = (pt.x + Math.sin(timeSec + pt.phase) * 0.0005 + 1) % 1;
          pt.y = (pt.y - 0.0003 + 1) % 1;
          const fx = pt.x * width;
          const fy = lerp(height * 0.46, height * 0.96, pt.y);
          const glow = 0.45 + 0.55 * Math.sin(timeSec * 3.1 + pt.phase);
          ctx.fillStyle = `rgba(255, 232, 132, ${glow * 0.25})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 248, 198, ${glow})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 春瓣 / 蒲公英 / 秋叶
        const pColor =
          s.lifeT < 0.22
            ? 'rgba(255, 206, 214, 0.85)'
            : s.lifeT < 0.48
              ? 'rgba(255, 252, 240, 0.82)'
              : 'rgba(232, 166, 72, 0.82)';
        ctx.fillStyle = pColor;
        for (const pt of petals) {
          pt.x = (pt.x + pt.vx) % 1;
          pt.y = (pt.y + pt.vy + Math.sin(timeSec * 1.4 + pt.phase) * 0.0002) % 1;
          const px = pt.x * width;
          const py = pt.y * height;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(timeSec + pt.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 10. 极轻水彩纸质感覆盖层
      if (grainPattern) {
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const startVoyage = () => {
    holdEndRef.current = 0;
    lastSoundAgeRef.current = profile.age;
    setSimAge(profile.age);
    setPaused(false);
    soundRef.current?.playJourneyLaunch();
    setStage('voyage');
  };

  const replayIntro = () => {
    setIntroProgress(0);
    setStage('intro');
  };

  const startRatio = clamp(profile.age / Math.max(1, targetLifeAge));
  const simRatio = clamp(simAge / Math.max(1, targetLifeAge));

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden overflow-y-auto flex flex-col justify-between transition-colors duration-700 ${
        isDarkSky ? 'text-white bg-[#141E3A]' : 'text-[#1E2620] bg-[#7AB5E0]'
      }`}
    >
      {/* 全屏宫崎骏手绘风开放世界画布 */}
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full pointer-events-none" />

      {/* 顶部极简透明浮栏（自动适应白天晴空 / 夜晚星海） */}
      <header className="relative z-30 flex items-center justify-between gap-3 px-5 sm:px-9 py-4">
        <div
          className={`flex items-center gap-2.5 rounded-full px-3.5 py-1.5 backdrop-blur-md border transition-colors ${
            isDarkSky
              ? 'bg-black/35 border-white/15 text-white'
              : 'bg-[#FFFBF2]/72 border-white/70 text-[#223026] shadow-sm'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <defs>
              <linearGradient id="ghLogo" x1="0" y1="0" x2="24" y2="24">
                <stop offset="0%" stopColor="#F3D999" />
                <stop offset="100%" stopColor="#B87A28" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="11" fill="url(#ghLogo)" />
            <path
              d="M12 6.2L13.6 10.4L17.8 12L13.6 13.6L12 17.8L10.4 13.6L6.2 12L10.4 10.4L12 6.2Z"
              fill="#2B2113"
            />
          </svg>
          <span className="text-base font-semibold tracking-tight whitespace-nowrap">
            AI养老投顾
          </span>
        </div>

        <div
          className={`flex items-center gap-2 transition-opacity duration-500 ${
            stage === 'intro' ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={audioEnabled ? '关闭环境配乐' : '开启环境配乐'}
            className={`cursor-pointer inline-flex items-center gap-1.5 rounded-full backdrop-blur-md border px-3.5 py-1.5 text-sm font-medium transition-all whitespace-nowrap ${
              audioEnabled
                ? 'bg-[#C98C3A] border-[#E8C17B] text-white shadow-sm'
                : isDarkSky
                  ? 'bg-black/35 border-white/20 text-white/90 hover:bg-black/50'
                  : 'bg-[#FFFBF2]/75 border-white/75 text-[#2C362D] hover:bg-white shadow-sm'
            }`}
          >
            {audioEnabled ? (
              <>
                <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
                  <span className="w-[2.5px] h-full rounded-full bg-white eq-bar-1" />
                  <span className="w-[2.5px] h-full rounded-full bg-white eq-bar-2" />
                  <span className="w-[2.5px] h-full rounded-full bg-white eq-bar-3" />
                </span>
                <Volume2 className="h-3.5 w-3.5 hidden sm:inline" />
                <span className="hidden sm:inline">沉浸配乐中</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">开启配乐</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={replayIntro}
            className={`cursor-pointer hidden sm:inline-flex items-center rounded-full backdrop-blur-md border px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              isDarkSky
                ? 'bg-black/35 border-white/20 text-white/85 hover:bg-black/50'
                : 'bg-[#FFFBF2]/75 border-white/75 text-[#2C362D] hover:bg-white shadow-sm'
            }`}
          >
            重播开场
          </button>

          <button
            type="button"
            onClick={() => setElderMode(!elderMode)}
            className={`cursor-pointer hidden sm:inline-flex items-center rounded-full backdrop-blur-md border px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              elderMode
                ? 'bg-[#9E7223] border-[#9E7223] text-white'
                : isDarkSky
                  ? 'bg-black/35 border-white/20 text-white/85 hover:bg-black/50'
                  : 'bg-[#FFFBF2]/75 border-white/75 text-[#2C362D] hover:bg-white shadow-sm'
            }`}
          >
            {elderMode ? '大字版已开' : '大字版'}
          </button>

          <button
            type="button"
            onClick={() => enterWorkspace('overview')}
            className={`cursor-pointer rounded-full backdrop-blur-md border px-4 py-1.5 text-sm font-medium transition-all whitespace-nowrap ${
              isDarkSky
                ? 'bg-black/40 border-white/25 text-white hover:bg-black/60'
                : 'bg-[#223026]/82 border-[#223026]/20 text-white hover:bg-[#18221B] shadow-sm'
            }`}
          >
            跳过，直接规划 →
          </button>
        </div>
      </header>

      {/* ============ STAGE 0: 2 秒云端降落开场 ============ */}
      {stage === 'intro' && (
        <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-6 pb-8 pt-6 text-center">
          <div
            className="space-y-2.5"
            style={{
              opacity: introProgress > 0.12 ? Math.min(1, (introProgress - 0.12) / 0.55) : 0,
              transform: `translateY(${Math.round((1 - easeOutCubic(introProgress)) * 20)}px)`,
            }}
          >
            <p className="text-sm font-semibold tracking-[0.26em] text-[#2A3F52]/85 drop-shadow-[0_1px_12px_rgba(255,255,255,0.9)]">
              AI 时代 · 踏入新大陆
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.02em] text-[#1D2D3B] drop-shadow-[0_2px_18px_rgba(255,250,240,0.92)] leading-tight">
              前方，是你尚未走完的新大陆
            </h1>
          </div>

          <div
            className="flex justify-center"
            style={{
              opacity: Math.min(1, introProgress * 1.4),
              transform: `translateY(${Math.round((1 - easeOutCubic(introProgress)) * 42)}px)`,
            }}
          >
            <TravelerSilhouette
              age={profile.age}
              daylightPhase={lifeT}
              pathId={activePath}
              scale={1.12}
            />
          </div>
        </div>
      )}

      {/* ============ STAGE 1: 开放世界眺望与选择起点（80%+ 视野留白） ============ */}
      {stage === 'overlook' && (
        <div className="relative z-20 flex-1 flex flex-col justify-end w-full max-w-[1080px] mx-auto px-4 sm:px-6 pb-6 sm:pb-7 pt-2 gap-3">
          {/* 轻盈标题浮在开阔天空上方 */}
          <div className="fixed left-1/2 -translate-x-1/2 top-[13%] z-10 text-center pointer-events-none px-4 w-full max-w-3xl">
            <h1
              className={`text-3xl sm:text-5xl font-bold tracking-[-0.02em] leading-tight transition-colors duration-500 ${
                isDarkSky
                  ? 'text-white drop-shadow-[0_3px_18px_rgba(0,0,0,0.55)]'
                  : 'text-[#1E2E3B] drop-shadow-[0_2px_16px_rgba(255,250,240,0.92)]'
              }`}
            >
              选定你的起点，看这一生去向何方
            </h1>
          </div>

          {/* 站在草原山脊上的第三视角无性别旅人背影 */}
          <div className="flex justify-center -mb-5 pointer-events-none">
            <TravelerSilhouette
              age={profile.age}
              daylightPhase={lifeT}
              pathId={activePath}
              scale={1.06}
            />
          </div>

          {/* 紧凑温润的羊皮纸磨砂底栏（保留上方广阔新大陆视野） */}
          <div
            className={`chapter-fade rounded-[26px] backdrop-blur-xl border p-4 sm:p-5 shadow-[0_18px_48px_rgba(24,34,26,0.22)] space-y-4 transition-colors duration-500 ${
              isDarkSky
                ? 'bg-[#121A2E]/78 border-white/18 text-white'
                : 'bg-[#FBF8F1]/86 border-white/80 text-[#222B24]'
            }`}
          >
            {/* 连续生命轴起点指示条（0岁出生 → 你的起点 → 终点） */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs opacity-75 tabular-nums">
                <span>0 岁 · 出生</span>
                <span className={isDarkSky ? 'text-[#F3D999] font-semibold' : 'text-[#9E6B24] font-semibold'}>
                  你的起点：{profile.age} 岁
                </span>
                <span>{targetLifeAge} 岁 · 终章</span>
              </div>
              <div className="relative h-2 w-full rounded-full bg-black/10 overflow-visible">
                <div
                  className="absolute left-0 top-0 h-full rounded-full bg-[#C98C3A]/38"
                  style={{ width: `${startRatio * 100}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-[#FFFDF7] border-[3px] border-[#C98C3A] shadow"
                  style={{ left: `${startRatio * 100}%` }}
                />
              </div>
            </div>

            {/* 3 个核心滑块 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
              <GhibliSlider
                label="此刻年龄"
                valueText={`${profile.age} 岁`}
                min={18}
                max={65}
                value={profile.age}
                dark={isDarkSky}
                onChange={(v) => {
                  updateProfile({ age: v, retirementAge: Math.max(profile.retirementAge, v) });
                  soundRef.current?.playSculptChime(v);
                }}
              />
              <GhibliSlider
                label="当前月薪"
                valueText={formatYuan(profile.monthlySalary)}
                min={4000}
                max={60000}
                step={1000}
                value={profile.monthlySalary}
                dark={isDarkSky}
                onChange={(v) => updateProfile({ monthlySalary: v })}
              />
              <GhibliSlider
                label="每月为未来留存"
                valueText={formatYuan(profile.extraMonthlySaving)}
                min={0}
                max={15000}
                step={500}
                value={profile.extraMonthlySaving}
                dark={isDarkSky}
                onChange={(v) => {
                  updateProfile({ extraMonthlySaving: v });
                  soundRef.current?.playSculptChime(Math.round(v / 500));
                }}
              />
            </div>

            {/* 人生方向 + 启程按钮 */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              <div className="grid grid-cols-3 gap-2 flex-1">
                {PATH_OPTIONS.map((opt) => {
                  const selected = activePath === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        chooseLifePath(opt.id);
                        soundRef.current?.playSculptChime(opt.id === 'freedom' ? 0 : opt.id === 'steady' ? 1 : 2);
                      }}
                      className={`cursor-pointer flex items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-sm font-medium transition-all ${
                        selected
                          ? isDarkSky
                            ? 'bg-[#C98C3A] border-[#F3D999] text-white shadow-sm'
                            : 'bg-[#2C3A2E] border-[#2C3A2E] text-white shadow-sm'
                          : isDarkSky
                            ? 'bg-white/[0.08] border-white/15 text-white/85 hover:bg-white/[0.15]'
                            : 'bg-white/65 border-[#C8BEA8]/60 text-[#2E3830] hover:bg-white'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.title}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={startVoyage}
                className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D99B42] to-[#B07222] hover:brightness-105 px-7 py-3 text-base font-semibold text-white shadow-[0_8px_24px_rgba(176,114,34,0.38)] hover:scale-[1.02] transition-all whitespace-nowrap shrink-0"
              >
                踏上未来旅程
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ STAGE 2: 连续一生流动动画（0岁 出生 → 生命终点） ============ */}
      {stage === 'voyage' && (
        <div className="relative z-20 flex-1 flex flex-col justify-between w-full max-w-[1160px] mx-auto px-5 sm:px-8 pb-7 pt-2">
          {/* 上方开阔天幕：电影字幕式连续年龄与生活意境 */}
          <div className="text-center space-y-2 pt-2 sm:pt-4 pointer-events-none">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs sm:text-sm font-medium backdrop-blur-md border ${
                isDarkSky
                  ? 'bg-black/35 border-white/20 text-[#F6DF9F]'
                  : 'bg-[#FFFBF2]/72 border-white/75 text-[#8A5B1A]'
              }`}
            >
              <span>{narrative.season}</span>
              <span className="opacity-45">·</span>
              <span className="tabular-nums">{narrative.stat}</span>
            </div>

            <div
              className={`text-5xl sm:text-7xl font-bold tracking-tight tabular-nums leading-none transition-colors duration-500 ${
                isDarkSky
                  ? 'text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.55)]'
                  : 'text-[#1E2E3B] drop-shadow-[0_2px_18px_rgba(255,250,240,0.92)]'
              }`}
            >
              {Math.round(simAge)} 岁
            </div>

            <p
              className={`mx-auto max-w-2xl text-base sm:text-xl leading-relaxed transition-colors duration-500 ${
                isDarkSky
                  ? 'text-white/92 drop-shadow-[0_2px_14px_rgba(0,0,0,0.65)]'
                  : 'text-[#23322B] drop-shadow-[0_1px_12px_rgba(255,250,240,0.95)]'
              }`}
            >
              {narrative.line}
            </p>
          </div>

          {/* 站在草原山径上持续向前的无性别旅人背影 */}
          <div className="flex flex-col items-center justify-end gap-4 mt-auto">
            <TravelerSilhouette
              age={simAge}
              daylightPhase={lifeT}
              pathId={activePath}
              walking={!paused && simAge < targetLifeAge}
              rainy={isInShortfallNow}
              scale={1.14}
            />

            {/* 极简连续生命轴进度与拖拽预览（0岁 出生 ─── 起点 XX 岁 ═══ 终章） */}
            <div
              className={`w-full max-w-[920px] rounded-full backdrop-blur-xl border px-5 py-3 shadow-[0_10px_32px_rgba(18,28,22,0.22)] flex flex-col sm:flex-row items-center gap-3 sm:gap-4 transition-colors duration-500 ${
                isDarkSky
                  ? 'bg-[#0F172A]/72 border-white/18 text-white'
                  : 'bg-[#FBF8F1]/82 border-white/80 text-[#222B24]'
              }`}
            >
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium shrink-0 transition-colors ${
                  isDarkSky
                    ? 'bg-white/14 hover:bg-white/24 text-white'
                    : 'bg-[#2C3A2E] hover:bg-[#1E2820] text-white'
                }`}
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {paused ? '继续' : '暂停'}
              </button>

              <div className="flex-1 w-full space-y-1">
                <div className="relative h-5 flex items-center">
                  {/* 底轨 */}
                  <div className="absolute left-0 right-0 h-1.5 rounded-full bg-current/15" />
                  {/* 已走过的 0 -> 起点 段 */}
                  <div
                    className="absolute left-0 h-1.5 rounded-full bg-[#C98C3A]/35"
                    style={{ width: `${startRatio * 100}%` }}
                  />
                  {/* 当前流转进度 */}
                  <div
                    className="absolute left-0 h-1.5 rounded-full bg-gradient-to-r from-[#E6B866] to-[#C98C3A]"
                    style={{ width: `${simRatio * 100}%` }}
                  />
                  {/* 起点标记点 */}
                  <div
                    className="absolute -translate-x-1/2 h-3 w-3 rounded-full bg-white border-2 border-[#C98C3A] pointer-events-none"
                    style={{ left: `${startRatio * 100}%` }}
                    title={`你的起点 ${profile.age} 岁`}
                  />
                  {/* 可任意拖动回溯 0 -> 终点 的透明滑块 */}
                  <input
                    type="range"
                    min={0}
                    max={targetLifeAge}
                    step={0.2}
                    value={simAge}
                    aria-label="拖动浏览从出生到终点的人生"
                    onChange={(e) => {
                      setPaused(true);
                      setSimAge(Number(e.target.value));
                    }}
                    className="relative z-10 w-full opacity-0 cursor-pointer h-5"
                  />
                  {/* 视觉滑块头 */}
                  <div
                    className="absolute -translate-x-1/2 h-4 w-4 rounded-full bg-[#FFFDF7] border-[3px] border-[#B07222] shadow pointer-events-none"
                    style={{ left: `${simRatio * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs opacity-70 tabular-nums">
                  <span>0 岁 · 出生</span>
                  <span>起点 {profile.age} 岁</span>
                  <span>{targetLifeAge} 岁 · 终点</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStage('reveal')}
                className={`cursor-pointer inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-medium shrink-0 transition-colors ${
                  isDarkSky
                    ? 'bg-[#C98C3A]/28 hover:bg-[#C98C3A]/45 text-[#FFF2C9]'
                    : 'bg-[#C98C3A]/18 hover:bg-[#C98C3A]/30 text-[#8A5B1A]'
                }`}
              >
                <FastForward className="h-3.5 w-3.5" />
                看结局
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ STAGE 3: 星夜终章与当场改写未来 ============ */}
      {stage === 'reveal' && (
        <div className="relative z-20 flex-1 flex flex-col justify-between w-full max-w-[1040px] mx-auto px-4 sm:px-6 pb-5 pt-1 gap-2">
          <div className="text-center space-y-1.5 chapter-fade">
            <p
              className={`text-sm font-medium tracking-[0.2em] ${
                summary.depletionAge !== null ? 'text-slate-200' : 'text-[#F3D999]'
              }`}
            >
              {targetLifeAge} 岁 · 走到大陆尽头回望
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-white drop-shadow-[0_3px_18px_rgba(0,0,0,0.5)] leading-tight">
              {summary.depletionAge !== null
                ? '若此刻多留一点晴朗，阴云便会散去。'
                : '整片星夜与萤火，都在温柔照亮这一生。'}
            </h1>
          </div>

          {/* 脚下柔和的星夜苔草小山包，避免旅人悬空于海面上 */}
          <div className="relative flex flex-col items-center justify-end -mb-3">
            <svg
              width="240"
              height="44"
              viewBox="0 0 240 44"
              className="absolute bottom-[-6px] pointer-events-none"
              aria-hidden="true"
            >
              <path
                d="M0 44 Q120 -6 240 44 Z"
                fill={summary.depletionAge !== null ? '#1C2B26' : '#1A3429'}
                stroke={summary.depletionAge !== null ? '#3A5248' : '#3C6A50'}
                strokeWidth="2"
              />
            </svg>
            <div className="relative z-10">
              <TravelerSilhouette
                age={targetLifeAge}
                daylightPhase={lifeT}
                pathId={activePath}
                rainy={summary.depletionAge !== null}
                scale={0.74}
              />
            </div>
          </div>

          <div className="chapter-fade rounded-[26px] bg-[#0F172A]/84 backdrop-blur-2xl border border-white/16 p-4 sm:p-5 text-white shadow-[0_22px_60px_rgba(0,0,0,0.45)] space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center sm:text-left">
              <div>
                <div className="text-sm text-white/65">
                  {summary.yearsToRetirement < profile.mortgageYearsLeft && profile.mortgageDebt > 0
                    ? '退休首年月领（含房贷）'
                    : '退休预计月领'}
                </div>
                <div className="mt-0.5 text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {formatYuan(summary.firstRetireMonthIncome)}
                </div>
              </div>
              <div>
                <div className="text-sm text-white/65">
                  {summary.depletionAge !== null ? '开始吃紧年龄' : `${targetLifeAge} 岁结余`}
                </div>
                <div
                  className={`mt-0.5 text-2xl sm:text-3xl font-bold tabular-nums ${
                    summary.depletionAge !== null ? 'text-amber-300' : 'text-[#F3D999]'
                  }`}
                >
                  {summary.depletionAge !== null
                    ? `${summary.depletionAge} 岁`
                    : formatWan(summary.terminalWealth, 0)}
                </div>
              </div>
              <div>
                <div className="text-sm text-white/65">安心指数 · 达成率</div>
                <div className="mt-0.5 text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {readinessScore} · {formatPct(monteCarlo.successRatePct, 0)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-3.5 grid gap-4 sm:grid-cols-2">
              <GhibliSlider
                label="试着改写 · 每月为未来留存"
                valueText={formatYuan(profile.extraMonthlySaving)}
                min={0}
                max={15000}
                step={500}
                value={profile.extraMonthlySaving}
                dark
                onChange={(v) => updateProfile({ extraMonthlySaving: v })}
              />
              <GhibliSlider
                label="或 · 预计退休年龄"
                valueText={`${profile.retirementAge} 岁`}
                min={Math.max(50, profile.age)}
                max={68}
                value={profile.retirementAge}
                dark
                onChange={(v) => updateProfile({ retirementAge: v })}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => enterWorkspace('overview')}
                className="cursor-pointer inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#F3D999] to-[#C98C3A] px-7 py-2.5 text-base font-semibold text-[#18140C] shadow-[0_8px_28px_rgba(201,140,58,0.42)] hover:scale-[1.02] transition-all"
              >
                进入理性规划，兑现这一生
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setStage('overlook')}
                className="cursor-pointer inline-flex items-center rounded-full bg-white/12 hover:bg-white/22 px-5 py-2.5 text-sm font-medium text-white transition-colors"
              >
                重选起点
              </button>
              <button
                type="button"
                onClick={startVoyage}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/22 px-5 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <RotateCcw className="h-4 w-4" /> 重看一生动画
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const GhibliSlider: React.FC<{
  label: string;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  dark?: boolean;
  onChange: (v: number) => void;
}> = ({ label, valueText, min, max, step = 1, value, dark = false, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-baseline justify-between gap-2">
      <span className={`text-sm ${dark ? 'text-white/75' : 'text-[#4F584D]'}`}>{label}</span>
      <span
        className={`text-sm sm:text-base font-semibold tabular-nums whitespace-nowrap ${
          dark ? 'text-[#F3D999]' : 'text-[#9E6B24]'
        }`}
      >
        {valueText}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={dark ? 'dark-slider' : 'ghibli-slider'}
    />
  </div>
);
