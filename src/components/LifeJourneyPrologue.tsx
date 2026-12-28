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
import {
  blendPalette,
  clamp01,
  createAlpineRange,
  createCloudBankSprites,
  createCrescentMoonSprite,
  createFilmGrainPattern,
  drawTintedCloud,
  lerp,
  lerpRGB,
  rgba,
  sampleCinematicPalette,
  type AlpineRange,
} from '../utils/ghibliPainter';
import { SoundscapeEngine } from '../utils/soundscape';
import { TravelerSilhouette } from './TravelerSilhouette';

type PrologueStage = 'intro' | 'overlook' | 'voyage' | 'reveal';

const PATH_OPTIONS: {
  id: LifePathId;
  title: string;
  sub: string;
  icon: React.ReactNode;
}[] = [
  { id: 'freedom', title: '自由远行', sub: '55岁提前转身', icon: <Compass className="h-4 w-4" /> },
  { id: 'steady', title: '稳步安澜', sub: '60岁细水长流', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'guardian', title: '家族守护', sub: '双人长寿缓冲', icon: <Shield className="h-4 w-4" /> },
];

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function windowFade(t: number, in0: number, in1: number, out0: number, out1: number): number {
  if (t <= in0 || t >= out1) return 0;
  if (t < in1) return easeOutCubic((t - in0) / Math.max(0.001, in1 - in0));
  if (t > out0) return easeOutCubic((out1 - t) / Math.max(0.001, out1 - out0));
  return 1;
}

interface CloudInstance {
  spriteIdx: number;
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
}

interface GrassBlade {
  x: number;
  h: number;
  lean: number;
  phase: number;
  w: number;
  layer: 0 | 1 | 2; // 0远草 1中景 2近景虚化前景草
  flower?: 'white' | 'gold' | 'coral';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  depth: number;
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

  const effectiveSimAge =
    stage === 'voyage' ? simAge : stage === 'reveal' ? targetLifeAge : profile.age;

  const lifeT = clamp01(effectiveSimAge / Math.max(1, targetLifeAge));
  const isInShortfallNow =
    (stage === 'voyage' || stage === 'reveal') &&
    summary.depletionAge !== null &&
    effectiveSimAge >= summary.depletionAge;
  const isDarkSky = lifeT > 0.7 || isInShortfallNow;

  const displayAgeInt = Math.round(effectiveSimAge);
  const livePoint = useMemo(() => {
    const pts = summary.points;
    if (!pts.length) return null;
    if (displayAgeInt <= pts[0].age) return pts[0];
    return pts.find((p) => p.age === displayAgeInt) ?? pts[pts.length - 1];
  }, [summary.points, displayAgeInt]);

  const narrative = useMemo(() => {
    const retireAge = summary.effectiveRetireAge;
    if (isInShortfallNow) {
      return {
        season: '风雨警醒',
        line: '风起云暗——若此刻多留一份底气，这段路本不必走进阴雨里。',
        stat: `资金约于 ${summary.depletionAge} 岁开始吃紧`,
      };
    }
    if (effectiveSimAge < profile.age - 0.5) {
      return {
        season: effectiveSimAge < 12 ? '破晓春原' : '晴空盛夏',
        line:
          effectiveSimAge < 12
            ? '最初的晨风拂过山谷，你带着好奇踏入这片辽阔世界。'
            : '少年时的奔跑与光影，正悄然汇成今日的你。',
        stat: '已走过的成长岁月',
      };
    }
    if (effectiveSimAge < retireAge - 12) {
      return {
        season: '晴空盛夏',
        line: '云影掠过青翠草场，你一边远行，一边为未来埋下绿荫。',
        stat: `累计储备约 ${formatWan(livePoint?.totalFinancialWealth ?? profile.liquidAssets, 0)}`,
      };
    }
    if (effectiveSimAge < retireAge) {
      return {
        season: '鎏金盛年',
        line: '原野渐染暖金，多年前留下的坚持，正沿时间生长成林。',
        stat: `累计储备约 ${formatWan(livePoint?.totalFinancialWealth ?? 0, 0)}`,
      };
    }
    if (effectiveSimAge < 74) {
      return {
        season: '山海晚晴',
        line: '卸下赶路的疲惫，晚霞、海岸与灯塔正在前方缓缓展开。',
        stat: `退休月领约 ${formatYuan((livePoint?.totalRetirementIncome ?? 0) / 12)}`,
      };
    }
    return {
      season: '星夜安澜',
      line: '萤火与水灯点亮宁静湖湾，你提灯回望，整片世界依然温暖明亮。',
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

  useEffect(() => {
    const engine = new SoundscapeEngine();
    soundRef.current = engine;
    return () => {
      engine.dispose();
      soundRef.current = null;
    };
  }, []);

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

  const mortgageFreeT =
    profile.mortgageDebt > 0 && profile.mortgageYearsLeft > 0
      ? clamp01((profile.age + profile.mortgageYearsLeft) / Math.max(1, targetLifeAge))
      : 0;

  const stateRef = useRef({
    stage: 'intro' as PrologueStage,
    introProgress: 0,
    lifeT: 0.35,
    paused: false,
    rainy: false,
    mortgageFreeT: 0,
  });

  useEffect(() => {
    stateRef.current = {
      stage,
      introProgress,
      lifeT,
      paused,
      rainy: isInShortfallNow,
      mortgageFreeT,
    };
  }, [stage, introProgress, lifeT, paused, isInShortfallNow, mortgageFreeT]);

  // 2 秒电影级云端降落开场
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

  // 连续一生动画推进器
  useEffect(() => {
    if (stage !== 'voyage' || paused) return;
    let raf = 0;
    let last = performance.now();
    const yearsPerSec = Math.max(
      2.6,
      (targetLifeAge - Math.min(profile.age, targetLifeAge - 10)) / 12
    );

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

  // ============ 大师级 60fps 电影写实动画背景引擎 ============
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

    // 离线预生成高精体积云精灵、干净弯月、分形雪山轮廓、胶片纹理
    const cloudSprites = createCloudBankSprites();
    const cloudScratch = document.createElement('canvas');
    const moonSprite = createCrescentMoonSprite();
    const grainPattern = createFilmGrainPattern(ctx);
    const alpineFar = createAlpineRange(17, 56, 1.08);
    const alpineMid = createAlpineRange(43, 44, 0.72);

    const cloudInstances: CloudInstance[] = [
      { spriteIdx: 0, x: 0.14, y: 0.28, scale: 0.88, speed: 0.000018, alpha: 0.94 },
      { spriteIdx: 1, x: 0.86, y: 0.24, scale: 0.98, speed: 0.000014, alpha: 0.96 },
      { spriteIdx: 2, x: 0.48, y: 0.34, scale: 0.72, speed: 0.000022, alpha: 0.82 },
      { spriteIdx: 3, x: 0.28, y: 0.38, scale: 0.62, speed: 0.000026, alpha: 0.78 },
      { spriteIdx: 4, x: 0.72, y: 0.39, scale: 0.66, speed: 0.000024, alpha: 0.76 },
      { spriteIdx: 1, x: 1.08, y: 0.31, scale: 0.8, speed: 0.000019, alpha: 0.85 },
    ];

    // 140 株三层景深微风草叶（含底部镜头虚化前景草）
    const grasses: GrassBlade[] = Array.from({ length: 140 }, (_, i) => {
      const layer: 0 | 1 | 2 = i < 65 ? 0 : i < 118 ? 1 : 2;
      const r = Math.random();
      return {
        x: Math.random(),
        h: layer === 0 ? 18 + Math.random() * 26 : layer === 1 ? 30 + Math.random() * 44 : 58 + Math.random() * 72,
        lean: (Math.random() - 0.3) * (layer === 2 ? 32 : 16),
        phase: Math.random() * Math.PI * 2,
        w: layer === 0 ? 1.1 : layer === 1 ? 1.8 : 4.2,
        layer,
        flower:
          layer === 1 && r > 0.89 ? 'white' : layer === 1 && r > 0.8 ? 'gold' : layer === 1 && r > 0.75 ? 'coral' : undefined,
      };
    });

    const particles: Particle[] = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0.00045 + Math.random() * 0.00055,
      vy: 0.0002 + Math.random() * 0.0004,
      size: 2 + Math.random() * 3.8,
      phase: Math.random() * Math.PI * 2,
      depth: 0.4 + Math.random() * 0.9,
    }));

    const birds: BirdDef[] = Array.from({ length: 7 }, (_, i) => ({
      x: 0.1 + i * 0.06,
      y: 0.24 + (i % 3) * 0.04,
      speed: 0.00018 + Math.random() * 0.00012,
      span: 5 + Math.random() * 4,
      phase: Math.random() * Math.PI * 2,
    }));

    const stars: StarDef[] = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.5,
      r: 0.55 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));

    const steamPuffs = Array.from({ length: 14 }, () => ({
      active: false,
      x: 0,
      y: 0,
      r: 2.5,
      alpha: 0,
    }));
    let steamTimer = 0;
    let steamIdx = 0;

    const chimneyPuffs = Array.from({ length: 8 }, (_, i) => ({
      u: i / 8,
      sway: Math.random() * Math.PI * 2,
    }));

    const waterLanterns = Array.from({ length: 10 }, (_, i) => ({
      x: 0.12 + (i / 10) * 0.76 + (Math.random() - 0.5) * 0.03,
      yOff: 22 + (i % 4) * 16,
      phase: Math.random() * Math.PI * 2,
      size: 1.8 + (i % 3) * 0.7,
    }));

    const shootingStar = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      nextAt: 2.8,
    };

    const drawAlpine = (
      range: AlpineRange,
      baseY: number,
      maxH: number,
      shiftX: number,
      bodyColor: string,
      litColor: string,
      alpha = 1
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(-60, height);
      range.points.forEach((pt, idx) => {
        const px = pt.x * (width + 120) - 60 + shiftX;
        const py = baseY - pt.y * maxH;
        if (idx === 0) ctx.lineTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.lineTo(width + 60, height);
      ctx.closePath();
      ctx.fillStyle = bodyColor;
      ctx.fill();

      // 棱面迎光雪坡（左/右上受光）
      ctx.fillStyle = litColor;
      for (const f of range.ridgeFacets) {
        const x0 = f.x0 * (width + 120) - 60 + shiftX;
        const y0 = baseY - f.y0 * maxH;
        const x1 = f.x1 * (width + 120) - 60 + shiftX;
        const y1 = baseY - f.y1 * maxH;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x0, y0);
        ctx.lineTo(x0 + (x1 - x0) * 0.9, baseY - f.y0 * maxH * 0.45);
        ctx.closePath();
        ctx.globalAlpha = alpha * 0.48;
        ctx.fill();
      }
      ctx.restore();
    };

    const drawCypress = (x: number, y: number, h: number, dark: string, lit: string) => {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.quadraticCurveTo(x + h * 0.26, y - h * 0.35, x + h * 0.14, y);
      ctx.lineTo(x - h * 0.14, y);
      ctx.quadraticCurveTo(x - h * 0.26, y - h * 0.35, x, y - h);
      ctx.fill();
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.quadraticCurveTo(x - h * 0.18, y - h * 0.42, x - h * 0.08, y - h * 0.08);
      ctx.lineTo(x, y - h * 0.12);
      ctx.closePath();
      ctx.fill();
    };

    let curPal = sampleCinematicPalette(stateRef.current.lifeT, false);
    let curPX = 0;
    let curPY = 0;
    let trainPos = 0.24;
    let windmillAngle = 0;
    let cloudShadowShift = 0;
    let balloonDrift = 0;
    let raf = 0;

    const render = (t: number) => {
      const s = stateRef.current;
      const timeSec = t * 0.001;
      const targetPal = sampleCinematicPalette(s.lifeT, s.rainy);
      curPal = blendPalette(curPal, targetPal, 0.06);
      curPX = lerp(curPX, pointerTargetRef.current.x, 0.045);
      curPY = lerp(curPY, pointerTargetRef.current.y, 0.045);

      const introEase = s.stage === 'intro' ? easeOutCubic(s.introProgress) : 1;
      const horizonY =
        (s.stage === 'intro' ? lerp(height * 0.78, height * 0.5, introEase) : height * 0.5) +
        curPY * 9;

      windmillAngle += s.rainy ? 0.024 : 0.012;
      cloudShadowShift = (cloudShadowShift + 0.00035) % 1;

      // 1. 多段电影调色天空渐变
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
      skyGrad.addColorStop(0, rgba(curPal.skyTop));
      skyGrad.addColorStop(0.36, rgba(curPal.skyUpper));
      skyGrad.addColorStop(0.72, rgba(curPal.skyMid));
      skyGrad.addColorStop(1, rgba(curPal.skyHorizon));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 繁星与温柔流星
      if (curPal.starAlpha > 0.02) {
        for (const st of stars) {
          const tw = 0.5 + 0.5 * Math.sin(timeSec * 1.9 + st.phase);
          ctx.fillStyle = `rgba(255, 248, 224, ${curPal.starAlpha * tw})`;
          ctx.beginPath();
          ctx.arc(st.x * width - curPX * 6, st.y * height - curPY * 4, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (curPal.starAlpha > 0.45 && !s.rainy) {
          if (!shootingStar.active && timeSec >= shootingStar.nextAt) {
            shootingStar.active = true;
            shootingStar.x = width * (0.28 + Math.random() * 0.52);
            shootingStar.y = height * (0.06 + Math.random() * 0.16);
            shootingStar.vx = -7.2 - Math.random() * 2.5;
            shootingStar.vy = 2.8 + Math.random() * 1.5;
            shootingStar.life = 1;
          }
          if (shootingStar.active) {
            shootingStar.x += shootingStar.vx;
            shootingStar.y += shootingStar.vy;
            shootingStar.life -= 0.022;
            const mg = ctx.createLinearGradient(
              shootingStar.x,
              shootingStar.y,
              shootingStar.x - shootingStar.vx * 16,
              shootingStar.y - shootingStar.vy * 16
            );
            mg.addColorStop(0, `rgba(255,250,226,${shootingStar.life * 0.92})`);
            mg.addColorStop(1, 'rgba(255,250,226,0)');
            ctx.strokeStyle = mg;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(shootingStar.x, shootingStar.y);
            ctx.lineTo(
              shootingStar.x - shootingStar.vx * 16,
              shootingStar.y - shootingStar.vy * 16
            );
            ctx.stroke();
            if (shootingStar.life <= 0) {
              shootingStar.active = false;
              shootingStar.nextAt = timeSec + 3.6 + Math.random() * 2.4;
            }
          }
        }
      }

      // 2. 偏移避开中央标题区的自然太阳弧 / 无瑕疵弯月
      const sunFrac = clamp01(s.lifeT / 0.84);
      const sunX = lerp(width * 0.11, width * 0.87, sunFrac) + curPX * 8;
      const sunY = horizonY - Math.sin(sunFrac * Math.PI) * (height * 0.28) - height * 0.05;
      if (s.lifeT < 0.84 && !s.rainy) {
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, Math.max(width, height) * 0.34);
        sunGrad.addColorStop(0, rgba(curPal.sunCore, 0.92));
        sunGrad.addColorStop(0.18, rgba(curPal.sunHalo, 0.42));
        sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, width, horizonY + 80);

        // 柔和耶稣光束（Crepuscular Rays）
        if (curPal.godRayAlpha > 0.02) {
          ctx.save();
          for (let r = 0; r < 5; r++) {
            const ang = -Math.PI * 0.15 + r * 0.36 + Math.sin(timeSec * 0.18 + r) * 0.04;
            const len = Math.max(width, height) * 0.72;
            const rg = ctx.createLinearGradient(
              sunX,
              sunY,
              sunX + Math.cos(ang) * len,
              sunY + Math.sin(ang) * len
            );
            rg.addColorStop(0, rgba(curPal.sunCore, curPal.godRayAlpha));
            rg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.moveTo(sunX, sunY);
            ctx.lineTo(sunX + Math.cos(ang - 0.05) * len, sunY + Math.sin(ang - 0.05) * len);
            ctx.lineTo(sunX + Math.cos(ang + 0.05) * len, sunY + Math.sin(ang + 0.05) * len);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        ctx.fillStyle = '#FFFBEF';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 18, 0, Math.PI * 2);
        ctx.fill();
      } else if (curPal.starAlpha > 0.25 && !s.rainy) {
        // 离屏 destination-out 弯月：绝对干净，绝不抠蓝背景云朵！
        ctx.save();
        ctx.globalAlpha = curPal.starAlpha * 0.94;
        ctx.drawImage(moonSprite, width * 0.8 - 70 - curPX * 8, height * 0.18 - 70 - curPY * 4);
        ctx.restore();
      }

      // 3. 电影级离屏笔触体积积云（65+ 柔边团簇 + 实时冷暖逆光染色）
      const cloudScaleUnit = Math.max(0.68, Math.min(1.18, width / 1380));
      for (const c of cloudInstances) {
        c.x = (c.x + c.speed * (s.rainy ? 3.2 : 1)) % 1.32;
        const cx = (c.x - 0.16) * width - curPX * 12;
        const cy = c.y * height + (horizonY - height * 0.5) * 0.55;
        drawTintedCloud(
          ctx,
          cloudScratch,
          cloudSprites[c.spriteIdx],
          cx,
          cy,
          c.scale * cloudScaleUnit,
          curPal,
          c.alpha
        );
      }

      // 天际细节点缀（飞鸟 / 春风纸鸢 / 盛夏热气球 / 金秋雁阵）
      if (!s.rainy && curPal.starAlpha < 0.35) {
        ctx.strokeStyle = rgba(curPal.cloudLit, 0.72);
        ctx.lineWidth = 1.25;
        for (const b of birds) {
          b.x = (b.x + b.speed) % 1.15;
          const bx = (b.x - 0.08) * width - curPX * 15;
          const by = b.y * height + Math.sin(timeSec * 1.4 + b.phase) * 4;
          const flap = Math.sin(timeSec * 5 + b.phase) * (b.span * 0.42);
          ctx.beginPath();
          ctx.moveTo(bx - b.span, by + flap);
          ctx.quadraticCurveTo(bx - b.span * 0.35, by - 2, bx, by);
          ctx.quadraticCurveTo(bx + b.span * 0.35, by - 2, bx + b.span, by + flap);
          ctx.stroke();
        }
      }

      const kiteAlpha = windowFade(s.lifeT, 0, 0.03, 0.19, 0.27);
      if (kiteAlpha > 0.02 && !s.rainy) {
        const kx = width * 0.73 + Math.sin(timeSec * 1.1) * 16 - curPX * 14;
        const ky = height * 0.28 + Math.cos(timeSec * 1.4) * 9;
        ctx.save();
        ctx.globalAlpha = kiteAlpha * 0.85;
        ctx.strokeStyle = 'rgba(255,248,236,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 4);
        ctx.quadraticCurveTo(kx + 20, ky + 80, width * 0.79, horizonY + 86);
        ctx.stroke();
        ctx.strokeStyle = '#DE7A60';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 9);
        ctx.quadraticCurveTo(kx - 12 + Math.sin(timeSec * 3.5) * 5, ky + 24, kx - 22, ky + 32);
        ctx.stroke();
        ctx.translate(kx, ky);
        ctx.rotate(-0.2 + Math.sin(timeSec * 1.5) * 0.1);
        ctx.fillStyle = '#F7EFE0';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 9);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#D97254';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const balloonAlpha = windowFade(s.lifeT, 0.18, 0.25, 0.5, 0.6);
      if (balloonAlpha > 0.02 && !s.rainy) {
        balloonDrift = (balloonDrift + 0.00006) % 1;
        ctx.save();
        ctx.globalAlpha = balloonAlpha * 0.82;
        [
          { baseX: 0.18, y: 0.23, s: 0.82, c: '#C86446' },
          { baseX: 0.82, y: 0.29, s: 0.62, c: '#5B88A2' },
        ].forEach((bl, i) => {
          const bx = ((bl.baseX + balloonDrift * (i === 0 ? 1 : -0.6) + 1) % 1.1 - 0.05) * width - curPX * 13;
          const by = bl.y * height + Math.sin(timeSec * 0.6 + i) * 6;
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(bl.s, bl.s);
          ctx.fillStyle = '#6A4D35';
          ctx.fillRect(-3.5, 19, 7, 5);
          ctx.fillStyle = '#F4EADC';
          ctx.beginPath();
          ctx.arc(0, 0, 12, Math.PI, 0);
          ctx.quadraticCurveTo(12, 10, 4, 13);
          ctx.lineTo(-4, 13);
          ctx.quadraticCurveTo(-12, 10, -12, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = bl.c;
          ctx.beginPath();
          ctx.ellipse(0, 1, 5, 11.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      }

      const geeseAlpha = windowFade(s.lifeT, 0.44, 0.5, 0.68, 0.75);
      if (geeseAlpha > 0.02 && !s.rainy) {
        const gHeadX = ((0.16 + timeSec * 0.015) % 1.24 - 0.12) * width - curPX * 14;
        const gHeadY = height * 0.26 + Math.sin(timeSec * 0.8) * 5;
        ctx.save();
        ctx.globalAlpha = geeseAlpha * 0.68;
        ctx.strokeStyle = '#332C28';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 7; i++) {
          const rank = Math.ceil(i / 2);
          const side = i === 0 ? 0 : i % 2 === 1 ? -1 : 1;
          const gx = gHeadX - rank * 14;
          const gy = gHeadY + side * rank * 7;
          const flap = Math.sin(timeSec * 4.5 + i * 0.5) * 2.5;
          ctx.beginPath();
          ctx.moveTo(gx - 5, gy + flap);
          ctx.quadraticCurveTo(gx - 2, gy - 2, gx, gy);
          ctx.quadraticCurveTo(gx + 2, gy - 2, gx + 5, gy + flap);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. 双层棱角分形阿尔卑斯雪山与山谷大气薄雾
      drawAlpine(alpineFar, horizonY + 18, height * 0.18, -curPX * 8, rgba(curPal.alpineFar), rgba(curPal.alpineFarLit), 0.96);

      // 远中景空气透视薄雾
      const farMist = ctx.createLinearGradient(0, horizonY - 40, 0, horizonY + 28);
      farMist.addColorStop(0, rgba(curPal.mist, 0));
      farMist.addColorStop(0.65, rgba(curPal.mist, s.rainy ? 0.35 : 0.42));
      farMist.addColorStop(1, rgba(curPal.mist, 0));
      ctx.fillStyle = farMist;
      ctx.fillRect(0, horizonY - 40, width, 68);

      drawAlpine(alpineMid, horizonY + 26, height * 0.11, -curPX * 12, rgba(curPal.alpineMid), rgba(curPal.alpineMidLit), 0.94);

      // 5. 镜面天空倒影湖海 + 90 道透视碎金波光
      const seaTop = horizonY + 12;
      const seaBot = horizonY + lerp(110, height * 0.25, clamp01((s.lifeT - 0.5) / 0.28));
      const waterGrad = ctx.createLinearGradient(0, seaTop, 0, seaBot);
      waterGrad.addColorStop(0, rgba(curPal.waterHorizon, 0.95));
      waterGrad.addColorStop(0.55, rgba(lerpRGB(curPal.waterHorizon, curPal.waterZenith, 0.55), 0.98));
      waterGrad.addColorStop(1, rgba(curPal.waterZenith, 1));
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, seaTop, width, Math.max(90, seaBot - seaTop + 30));

      // 细密透视波光反光路径
      const glitterX = s.lifeT < 0.84 ? sunX : width * 0.8;
      for (let i = 0; i < 88; i++) {
        const depth = (i / 88) ** 1.35;
        const wy = seaTop + 4 + depth * 86;
        const wave = Math.sin(timeSec * 1.4 + i * 2.1);
        const spread = lerp(180, 520, depth);
        const wx =
          lerp(glitterX + wave * 24, ((i * 73) % width), 0.55) +
          Math.sin(timeSec * 0.8 + i) * 14 -
          spread * 0;
        const distFromSun = Math.abs(wx - glitterX) / Math.max(1, width * 0.35);
        const specAlpha = Math.max(0.05, (1 - distFromSun) * (s.rainy ? 0.14 : 0.42)) * (0.5 + 0.5 * wave);
        ctx.fillStyle = rgba(curPal.sunCore, specAlpha);
        ctx.fillRect(wx - 12, wy, lerp(6, 36, depth), lerp(0.8, 1.8, depth));
      }

      // 横跨整片海湾的远方石拱桥（彻底修复断头桥bug！）+ 蒸汽火车
      const trainAlpha = windowFade(s.lifeT, 0.12, 0.2, 0.58, 0.67);
      if (trainAlpha > 0.02) {
        const bridgeY = seaTop + 26;
        const bridgeH = 17;
        ctx.save();
        ctx.globalAlpha = trainAlpha * 0.88;
        ctx.fillStyle = rgba(lerpRGB(curPal.alpineMid, [186, 174, 154], 0.42));
        ctx.fillRect(-20, bridgeY, width + 40, bridgeH);
        const archCount = Math.max(14, Math.floor(width / 82));
        const stepW = (width + 40) / archCount;
        ctx.fillStyle = rgba(curPal.waterZenith, 0.92);
        for (let i = 0; i < archCount; i++) {
          const ax = -20 + i * stepW + stepW * 0.5;
          ctx.beginPath();
          ctx.arc(ax, bridgeY + bridgeH, stepW * 0.32, Math.PI, 0, false);
          ctx.fill();
        }

        // 匀速行驶的写实微缩火车（柔和暖车窗 + 细腻白蒸汽）
        if (!s.paused) {
          trainPos = (trainPos + 0.00095) % 1.25;
        }
        const locoX = (trainPos - 0.12) * width;
        const carY = bridgeY - 5.5;
        const winGlow = clamp01(curPal.windowGlow + (s.lifeT > 0.46 ? 0.35 : 0));
        for (let c = 4; c >= 0; c--) {
          const cx = locoX - c * 18;
          if (c === 0) {
            ctx.fillStyle = '#2B2420';
            ctx.fillRect(cx, carY - 1, 13, 6.5);
            ctx.fillStyle = '#9E3E30';
            ctx.fillRect(cx, carY + 2.5, 13, 3);
            ctx.fillRect(cx + 9, carY - 6, 2.6, 5);
            ctx.fillStyle = '#FFF4C2';
            ctx.beginPath();
            ctx.arc(cx + 13.5, carY + 1, 1.3, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#EFE6D6';
            ctx.fillRect(cx, carY, 15, 5.5);
            ctx.fillStyle = '#A84234';
            ctx.fillRect(cx, carY + 3, 15, 2.5);
            ctx.fillStyle = winGlow > 0.15 ? `rgba(255,222,130,${0.55 + winGlow * 0.45})` : '#445866';
            ctx.fillRect(cx + 2, carY + 1, 2.5, 1.6);
            ctx.fillRect(cx + 6.2, carY + 1, 2.5, 1.6);
            ctx.fillRect(cx + 10.4, carY + 1, 2.5, 1.6);
          }
        }

        steamTimer += 1;
        if (steamTimer >= 10) {
          steamTimer = 0;
          const pf = steamPuffs[steamIdx % steamPuffs.length];
          steamIdx += 1;
          pf.active = true;
          pf.x = locoX + 10;
          pf.y = carY - 7;
          pf.r = 2.2;
          pf.alpha = 0.56;
        }
        ctx.fillStyle = rgba(curPal.cloudLit, 0.85);
        for (const pf of steamPuffs) {
          if (!pf.active) continue;
          pf.x -= 0.45;
          pf.y -= 0.28;
          pf.r += 0.11;
          pf.alpha -= 0.01;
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

      // 海湾双帆船 + 旋转体积灯塔光束（晚晴渐显）
      const seaReveal = clamp01((s.lifeT - 0.52) / 0.24);
      if (seaReveal > 0.12) {
        ctx.save();
        ctx.globalAlpha = seaReveal;
        const drawSail = (sx: number, sy: number, sc: number, sailColor: string) => {
          ctx.fillStyle = 'rgba(255,244,214,0.18)';
          ctx.fillRect(sx - 7 * sc, sy + 4 * sc, 14 * sc, 1.6 * sc);
          ctx.fillStyle = '#3B2B1F';
          ctx.beginPath();
          ctx.moveTo(sx - 9 * sc, sy);
          ctx.lineTo(sx + 9 * sc, sy);
          ctx.lineTo(sx + 5 * sc, sy + 4 * sc);
          ctx.lineTo(sx - 6 * sc, sy + 4 * sc);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = sailColor;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 1);
          ctx.lineTo(sx, sy - 17 * sc);
          ctx.lineTo(sx + 10 * sc, sy - 2.5 * sc);
          ctx.closePath();
          ctx.fill();
        };
        drawSail(width * (0.31 + Math.sin(timeSec * 0.1) * 0.02) - curPX * 14, seaTop + 36, 0.92, '#FAF3E4');
        drawSail(width * (0.64 - Math.sin(timeSec * 0.08) * 0.02) - curPX * 12, seaTop + 28, 0.65, '#CE6F56');

        // 远岸岬角灯塔与柔光光束
        const lx = width * 0.81 - curPX * 16;
        const ly = seaTop + 38;
        ctx.fillStyle = rgba(curPal.hillMid, 0.96);
        ctx.beginPath();
        ctx.ellipse(lx, ly + 8, 48, 12, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#F2EBE0';
        ctx.fillRect(lx - 3, ly - 28, 6, 30);
        ctx.fillStyle = '#B84F3A';
        ctx.fillRect(lx - 3.1, ly - 21, 6.2, 5.5);
        ctx.fillRect(lx - 3.1, ly - 8, 6.2, 5.5);
        if (curPal.windowGlow > 0.12) {
          const ang = -Math.PI * 0.86 + Math.sin(timeSec * 0.45) * 0.25;
          const bLen = width * 0.34;
          const bg = ctx.createLinearGradient(lx, ly - 28, lx + Math.cos(ang) * bLen, ly - 28 + Math.sin(ang) * bLen);
          bg.addColorStop(0, `rgba(255,240,182,${curPal.windowGlow * 0.34})`);
          bg.addColorStop(1, 'rgba(255,240,182,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(lx, ly - 28);
          ctx.lineTo(lx + Math.cos(ang - 0.065) * bLen, ly - 28 + Math.sin(ang - 0.065) * bLen);
          ctx.lineTo(lx + Math.cos(ang + 0.065) * bLen, ly - 28 + Math.sin(ang + 0.065) * bLen);
          ctx.closePath();
          ctx.fill();
          const corona = ctx.createRadialGradient(lx, ly - 28, 1, lx, ly - 28, 44);
          corona.addColorStop(0, `rgba(255,246,198,${curPal.windowGlow * 0.85})`);
          corona.addColorStop(1, 'rgba(255,246,198,0)');
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(lx, ly - 28, 44, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 星夜温暖漂浮水灯
      if (curPal.starAlpha > 0.25 && !s.rainy) {
        for (const wl of waterLanterns) {
          const wx = wl.x * width + Math.sin(timeSec * 0.55 + wl.phase) * 9 - curPX * 14;
          const wy = seaTop + wl.yOff;
          const glow = (0.55 + 0.45 * Math.sin(timeSec * 2 + wl.phase)) * curPal.starAlpha;
          ctx.fillStyle = `rgba(255,222,128,${glow * 0.26})`;
          ctx.beginPath();
          ctx.arc(wx, wy, wl.size * 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,244,198,${glow * 0.92})`;
          ctx.beginPath();
          ctx.arc(wx, wy, wl.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. 中景绵延阳光草丘（使用统一数学高度函数，保证风车、村舍、柏树、樱树、茶亭 100% 严丝合缝扎根草坡！）
      const leftHillY = (nx: number): number => {
        const crest = Math.sin(clamp01((nx + 0.08) / 0.72) * Math.PI);
        return horizonY + 196 - crest * 88;
      };
      const rightHillY = (nx: number): number => {
        const crest = Math.sin(clamp01((nx - 0.36) / 0.78) * Math.PI);
        return horizonY + 192 - crest * 82;
      };

      // 左丘
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-60, height + 20);
      for (let x = -60; x <= width * 0.68; x += 24) {
        const nx = (x + curPX * 18) / width;
        ctx.lineTo(x, leftHillY(nx));
      }
      ctx.lineTo(width * 0.68, height + 20);
      ctx.closePath();
      ctx.fillStyle = rgba(curPal.hillMid);
      ctx.fill();
      ctx.clip();
      if (!s.rainy) {
        const shX = (cloudShadowShift * 1.4 - 0.2) * width;
        ctx.fillStyle = rgba(curPal.grassDeep, 0.2);
        ctx.beginPath();
        ctx.ellipse(shX, horizonY + 150, width * 0.22, 65, -0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 右丘
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(width * 0.34, height + 20);
      for (let x = width * 0.34; x <= width + 60; x += 24) {
        const nx = (x + curPX * 20) / width;
        ctx.lineTo(x, rightHillY(nx));
      }
      ctx.lineTo(width + 60, height + 20);
      ctx.closePath();
      ctx.fillStyle = rgba(curPal.hillNear);
      ctx.fill();
      ctx.clip();
      if (!s.rainy) {
        const shX2 = ((cloudShadowShift + 0.48) % 1) * 1.4 * width - width * 0.2;
        ctx.fillStyle = rgba(curPal.grassDeep, 0.22);
        ctx.beginPath();
        ctx.ellipse(shX2, horizonY + 154, width * 0.24, 70, 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 金秋麦浪梯田光泽与草垛（44–75%，紧贴 rightHillY）
      const wheatAlpha = windowFade(s.lifeT, 0.42, 0.5, 0.68, 0.76);
      if (wheatAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = wheatAlpha * 0.62;
        ctx.strokeStyle = rgba(curPal.grassSunlit, 0.92);
        ctx.lineWidth = 2.4;
        for (let r = 0; r < 4; r++) {
          ctx.beginPath();
          for (let f = 0.68; f <= 0.94; f += 0.04) {
            const wx = f * width - curPX * 20;
            const wy = rightHillY(f) + 20 + r * 12 + Math.sin(timeSec * 1.4 + r + f * 6) * 2.5;
            if (f === 0.68) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        }
        ctx.fillStyle = '#C9963C';
        ctx.beginPath();
        ctx.arc(width * 0.77 - curPX * 20, rightHillY(0.77) + 22, 6.2, Math.PI, 0);
        ctx.arc(width * 0.83 - curPX * 20, rightHillY(0.83) + 28, 5.2, Math.PI, 0);
        ctx.fill();
        ctx.restore();
      }

      // 细腻比例的远山风车村舍（使用 leftHillY 数学贴地！）
      const vnx = 0.24;
      const vx = width * vnx - curPX * 18;
      const vy = leftHillY(vnx) + 18;
      // 柔和地面接触阴影
      ctx.fillStyle = rgba(curPal.grassDeep, 0.35);
      ctx.beginPath();
      ctx.ellipse(vx - 16, vy + 9, 46, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawCottage = (cx: number, cy: number, w: number, h: number, roofCol: string) => {
        ctx.fillStyle = rgba(lerpRGB(curPal.grassDeep, [238, 228, 210], 0.76));
        ctx.fillRect(cx, cy - h, w, h);
        ctx.fillStyle = roofCol;
        ctx.beginPath();
        ctx.moveTo(cx - 2.5, cy - h);
        ctx.lineTo(cx + w * 0.5, cy - h - h * 0.68);
        ctx.lineTo(cx + w + 2.5, cy - h);
        ctx.closePath();
        ctx.fill();
        if (curPal.windowGlow > 0.1) {
          ctx.fillStyle = `rgba(255,220,126,${curPal.windowGlow})`;
          ctx.fillRect(cx + w * 0.3, cy - h * 0.56, 3.5, 3.5);
        }
      };
      drawCottage(vx - 54, vy + 9, 14, 10, '#AE743B');
      drawCottage(vx - 34, vy + 8, 19, 12, '#A84E38');
      drawCottage(vx + 16, vy + 10, 13, 9, '#9C4D3B');

      // 炊烟
      if (!s.rainy) {
        for (const cp of chimneyPuffs) {
          cp.u = (cp.u + 0.004) % 1;
          const sx = vx - 18 + Math.sin(timeSec + cp.sway + cp.u * 4) * 4 + cp.u * 7;
          const sy = vy - 14 - cp.u * 24;
          ctx.fillStyle = rgba(curPal.cloudLit, (1 - cp.u) * 0.36);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8 + cp.u * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 精致风车塔
      ctx.fillStyle = rgba(lerpRGB(curPal.grassDeep, [242, 234, 220], 0.8));
      ctx.beginPath();
      ctx.moveTo(vx - 4, vy - 24);
      ctx.lineTo(vx + 4, vy - 24);
      ctx.lineTo(vx + 7.5, vy + 8);
      ctx.lineTo(vx - 7.5, vy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9E4B36';
      ctx.beginPath();
      ctx.arc(vx, vy - 24, 5.2, Math.PI, 0);
      ctx.fill();
      ctx.save();
      ctx.translate(vx, vy - 22);
      ctx.rotate(windmillAngle);
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#4A3626';
        ctx.fillRect(-0.9, 0, 1.8, 22);
        ctx.fillStyle = rgba(curPal.cloudLit, 0.9);
        ctx.fillRect(0.9, 5, 5.5, 16);
      }
      ctx.restore();

      // 春日粉樱树与微风秋千（0–28%，数学贴合 rightHillY）
      const cherryAlpha = windowFade(s.lifeT, 0, 0.02, 0.21, 0.29);
      if (cherryAlpha > 0.02) {
        const tnx = 0.78;
        const tx = width * tnx - curPX * 20;
        const ty = rightHillY(tnx) + 4;
        ctx.save();
        ctx.globalAlpha = cherryAlpha;
        ctx.strokeStyle = '#4B3627';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty + 14);
        ctx.quadraticCurveTo(tx - 2, ty - 8, tx + 2, ty - 24);
        ctx.moveTo(tx + 2, ty - 14);
        ctx.lineTo(tx + 16, ty - 20);
        ctx.stroke();
        const sw = Math.sin(timeSec * 1.4) * 0.2;
        ctx.save();
        ctx.translate(tx + 14, ty - 18);
        ctx.rotate(sw);
        ctx.strokeStyle = '#5E4634';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-2.5, 0);
        ctx.lineTo(-2.5, 19);
        ctx.moveTo(2.5, 0);
        ctx.lineTo(2.5, 19);
        ctx.stroke();
        ctx.fillStyle = '#8C6240';
        ctx.fillRect(-4.5, 18.5, 9, 2.2);
        ctx.restore();
        ctx.fillStyle = '#EEB4C0';
        ctx.beginPath();
        ctx.arc(tx - 5, ty - 25, 14, 0, Math.PI * 2);
        ctx.arc(tx + 9, ty - 31, 16, 0, Math.PI * 2);
        ctx.arc(tx + 20, ty - 24, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE2E8';
        ctx.beginPath();
        ctx.arc(tx + 6, ty - 35, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 星夜湖畔暖灯茶亭（74–100%，非雨夜，数学贴合 rightHillY）
      const pavAlpha = windowFade(s.lifeT, 0.72, 0.8, 1.1, 1.2);
      if (pavAlpha > 0.02 && !s.rainy) {
        const pnx = 0.79;
        const px = width * pnx - curPX * 20;
        const py = rightHillY(pnx) + 12;
        ctx.save();
        ctx.globalAlpha = pavAlpha;
        const pg = ctx.createRadialGradient(px, py - 10, 2, px, py - 10, 48);
        pg.addColorStop(0, 'rgba(255,220,126,0.52)');
        pg.addColorStop(1, 'rgba(255,220,126,0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py - 10, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2B2018';
        ctx.fillRect(px - 16, py - 15, 2.4, 17);
        ctx.fillRect(px + 13.6, py - 15, 2.4, 17);
        ctx.fillRect(px - 20, py + 1, 40, 3);
        ctx.fillStyle = '#3F2E22';
        ctx.beginPath();
        ctx.moveTo(px - 25, py - 14);
        ctx.quadraticCurveTo(px, py - 29, px + 25, py - 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFF0B2';
        ctx.beginPath();
        ctx.arc(px, py - 11, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 牢牢扎根左右草丘坡面的柏树群（直接使用同一高度函数，100% 不漂浮）
      const tDark = rgba(curPal.grassDeep, 0.94);
      const tLit = rgba(curPal.grassMid, 0.82);
      [
        { x: 0.13, side: 'L' as const, h: 28, dy: 20 },
        { x: 0.155, side: 'L' as const, h: 22, dy: 24 },
        { x: 0.305, side: 'L' as const, h: 26, dy: 22 },
        { x: 0.33, side: 'L' as const, h: 20, dy: 26 },
        { x: 0.69, side: 'R' as const, h: 24, dy: 18 },
        { x: 0.72, side: 'R' as const, h: 30, dy: 22 },
        { x: 0.85, side: 'R' as const, h: 24, dy: 18 },
      ].forEach((tr) => {
        const by = (tr.side === 'L' ? leftHillY(tr.x) : rightHillY(tr.x)) + tr.dy;
        const px = width * tr.x - (tr.side === 'L' ? curPX * 18 : curPX * 20);
        drawCypress(px, by, tr.h, tDark, tLit);
      });

      // 7. 自然透视弯曲土径（无生硬断续漂浮线）
      const pathGrad = ctx.createLinearGradient(0, horizonY + 94, 0, height);
      pathGrad.addColorStop(0, rgba(curPal.pathLit, 0.68));
      pathGrad.addColorStop(0.55, rgba(curPal.pathLit, 0.94));
      pathGrad.addColorStop(1, rgba(curPal.pathShade, 0.98));
      ctx.beginPath();
      ctx.moveTo(width * 0.44 - curPX * 16 - 4, horizonY + 104);
      ctx.bezierCurveTo(width * 0.56, horizonY + 165, width * 0.52, height * 0.82, width * 0.5 - 92, height);
      ctx.lineTo(width * 0.5 + 92, height);
      ctx.bezierCurveTo(width * 0.55, height * 0.82, width * 0.6, horizonY + 165, width * 0.44 - curPX * 16 + 7, horizonY + 104);
      ctx.closePath();
      ctx.fillStyle = pathGrad;
      ctx.fill();

      // 8. 前景观察草坡 + 三层景深风吹草叶（底部柔和虚化前景镜头草！）
      const cliffY = s.stage === 'reveal' ? height * 0.56 : height - 92;
      const cliffGrad = ctx.createLinearGradient(0, cliffY - 22, 0, height);
      cliffGrad.addColorStop(0, rgba(curPal.grassMid));
      cliffGrad.addColorStop(0.42, rgba(curPal.grassDeep));
      cliffGrad.addColorStop(1, rgba(lerpRGB(curPal.grassDeep, [6, 10, 8], 0.65)));

      ctx.beginPath();
      ctx.moveTo(-20, height + 20);
      ctx.lineTo(-20, cliffY + 12);
      ctx.quadraticCurveTo(width * 0.25, cliffY - 22, width * 0.5, cliffY + 2);
      ctx.quadraticCurveTo(width * 0.75, cliffY - 18, width + 20, cliffY + 16);
      ctx.lineTo(width + 20, height + 20);
      ctx.closePath();
      ctx.fillStyle = cliffGrad;
      ctx.fill();

      // 草坡受光弧缘
      ctx.beginPath();
      ctx.moveTo(-20, cliffY + 12);
      ctx.quadraticCurveTo(width * 0.25, cliffY - 22, width * 0.5, cliffY + 2);
      ctx.quadraticCurveTo(width * 0.75, cliffY - 18, width + 20, cliffY + 16);
      ctx.strokeStyle = rgba(curPal.grassSunlit, s.rainy ? 0.22 : 0.55);
      ctx.lineWidth = 3;
      ctx.stroke();

      // 细腻三层草叶
      ctx.lineCap = 'round';
      for (const g of grasses) {
        const pxFactor = g.layer === 0 ? 22 : g.layer === 1 ? 28 : 44;
        const gx = g.x * width - curPX * pxFactor;
        const gy =
          cliffY +
          (g.layer === 0 ? 12 : g.layer === 1 ? 28 : height - cliffY + 16) +
          Math.sin(g.x * Math.PI) * 5;
        const sway =
          Math.sin(timeSec * 2.1 + g.phase + g.x * 9) * (s.rainy ? 16 : 9) + g.lean * 0.4;
        ctx.strokeStyle =
          g.layer === 2
            ? rgba(lerpRGB(curPal.grassDeep, [4, 8, 6], 0.55), 0.72)
            : g.layer === 1
              ? rgba(curPal.grassSunlit, curPal.starAlpha > 0.5 ? 0.35 : 0.72)
              : rgba(curPal.grassMid, 0.75);
        ctx.lineWidth = g.w;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + sway * 0.4, gy - g.h * 0.48, gx + sway, gy - g.h);
        ctx.stroke();

        if (g.flower && !s.rainy && curPal.starAlpha < 0.65) {
          ctx.fillStyle =
            g.flower === 'white' ? '#FFFBF0' : g.flower === 'gold' ? '#F2C450' : '#DE7B60';
          ctx.beginPath();
          ctx.arc(gx + sway, gy - g.h, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 9. 景深氛围粒子（春瓣 / 蒲公英 / 秋叶 / 萤火虫 / 写实细雨）
      if (s.rainy) {
        ctx.strokeStyle = 'rgba(216,228,238,0.34)';
        ctx.lineWidth = 1.1;
        for (const pt of particles) {
          pt.x = (pt.x - 0.009 + 1) % 1;
          pt.y = (pt.y + 0.036) % 1;
          const rx = pt.x * width;
          const ry = pt.y * height;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 12, ry + 32);
          ctx.stroke();
        }
      } else if (curPal.starAlpha > 0.35) {
        for (const pt of particles) {
          pt.x = (pt.x + Math.sin(timeSec * 0.9 + pt.phase) * 0.0004 + 1) % 1;
          pt.y = (pt.y - 0.00025 + 1) % 1;
          const fx = pt.x * width;
          const fy = lerp(height * 0.42, height * 0.96, pt.y);
          const glow = 0.42 + 0.58 * Math.sin(timeSec * 2.8 + pt.phase);
          ctx.fillStyle = `rgba(255,228,128,${glow * 0.24 * pt.depth})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 11 * pt.depth, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,248,200,${glow * 0.92})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.9 * pt.depth, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const col =
          s.lifeT < 0.22
            ? 'rgba(255,210,218,0.82)'
            : s.lifeT < 0.48
              ? 'rgba(255,252,240,0.75)'
              : 'rgba(228,162,72,0.82)';
        ctx.fillStyle = col;
        for (const pt of particles) {
          pt.x = (pt.x + pt.vx * pt.depth) % 1;
          pt.y = (pt.y + pt.vy * pt.depth + Math.sin(timeSec * 1.4 + pt.phase) * 0.00018) % 1;
          ctx.save();
          ctx.translate(pt.x * width, pt.y * height);
          ctx.rotate(timeSec + pt.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * pt.depth, pt.size * 0.48 * pt.depth, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 10. 细微胶片颗粒 + 柔和电影暗角
      if (grainPattern) {
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
      }
      const vig = ctx.createRadialGradient(width * 0.5, height * 0.48, width * 0.32, width * 0.5, height * 0.5, width * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(10,16,24,0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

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

  const startRatio = clamp01(profile.age / Math.max(1, targetLifeAge));
  const simRatio = clamp01(simAge / Math.max(1, targetLifeAge));

  return (
    <div
      className={`select-none relative min-h-screen w-full overflow-x-hidden overflow-y-auto flex flex-col justify-between transition-colors duration-700 ${
        isDarkSky ? 'text-white bg-[#101830]' : 'text-[#1E2620] bg-[#4E8FC9]'
      }`}
    >
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full pointer-events-none" />

      {/* 顶部极简自适应浮栏 */}
      <header className="relative z-30 flex items-center justify-between gap-3 px-5 sm:px-9 py-4">
        <div
          className={`flex items-center gap-2.5 rounded-full px-3.5 py-1.5 backdrop-blur-md border transition-colors ${
            isDarkSky
              ? 'bg-black/38 border-white/16 text-white'
              : 'bg-[#FFFBF2]/74 border-white/75 text-[#223026] shadow-sm'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <defs>
              <linearGradient id="cinLogo" x1="0" y1="0" x2="24" y2="24">
                <stop offset="0%" stopColor="#F3D999" />
                <stop offset="100%" stopColor="#B87A28" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="11" fill="url(#cinLogo)" />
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
                  ? 'bg-black/38 border-white/20 text-white/90 hover:bg-black/52'
                  : 'bg-[#FFFBF2]/76 border-white/75 text-[#2C362D] hover:bg-white shadow-sm'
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
                ? 'bg-black/38 border-white/20 text-white/85 hover:bg-black/52'
                : 'bg-[#FFFBF2]/76 border-white/75 text-[#2C362D] hover:bg-white shadow-sm'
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
                  ? 'bg-black/38 border-white/20 text-white/85 hover:bg-black/52'
                  : 'bg-[#FFFBF2]/76 border-white/75 text-[#2C362D] hover:bg-white shadow-sm'
            }`}
          >
            {elderMode ? '大字版已开' : '大字版'}
          </button>

          <button
            type="button"
            onClick={() => enterWorkspace('overview')}
            className={`cursor-pointer rounded-full backdrop-blur-md border px-4 py-1.5 text-sm font-medium transition-all whitespace-nowrap ${
              isDarkSky
                ? 'bg-black/42 border-white/25 text-white hover:bg-black/62'
                : 'bg-[#1F2D24]/84 border-[#1F2D24]/20 text-white hover:bg-[#141E17] shadow-sm'
            }`}
          >
            跳过，直接规划 →
          </button>
        </div>
      </header>

      {/* ============ STAGE 0: 2 秒电影级云端降落开场 ============ */}
      {stage === 'intro' && (
        <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-6 pb-8 pt-6 text-center">
          <div
            className="space-y-2.5"
            style={{
              opacity: introProgress > 0.12 ? Math.min(1, (introProgress - 0.12) / 0.55) : 0,
              transform: `translateY(${Math.round((1 - easeOutCubic(introProgress)) * 20)}px)`,
            }}
          >
            <p className="text-sm font-semibold tracking-[0.26em] text-white drop-shadow-[0_2px_14px_rgba(18,38,68,0.55)]">
              AI 时代 · 踏入新大陆
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.02em] text-white drop-shadow-[0_3px_22px_rgba(16,34,62,0.58)] leading-tight">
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
            <TravelerSilhouette age={profile.age} daylightPhase={lifeT} pathId={activePath} scale={1.06} />
          </div>
        </div>
      )}

      {/* ============ STAGE 1: 开放世界眺望与选择起点 ============ */}
      {stage === 'overlook' && (
        <div className="relative z-20 flex-1 flex flex-col justify-end w-full max-w-[1060px] mx-auto px-4 sm:px-6 pb-5 sm:pb-6 pt-2 gap-2">
          <div className="fixed left-1/2 -translate-x-1/2 top-[13%] z-10 text-center pointer-events-none px-4 w-full max-w-3xl">
            <h1
              className={`text-3xl sm:text-5xl font-bold tracking-[-0.02em] leading-tight transition-colors duration-500 ${
                isDarkSky
                  ? 'text-white drop-shadow-[0_3px_20px_rgba(0,0,0,0.6)]'
                  : 'text-white drop-shadow-[0_3px_22px_rgba(16,42,78,0.58)]'
              }`}
            >
              选定你的起点，看这一生去向何方
            </h1>
          </div>

          <div className="flex justify-center -mb-7 pointer-events-none">
            <TravelerSilhouette age={profile.age} daylightPhase={lifeT} pathId={activePath} scale={0.98} />
          </div>

          <div
            className={`chapter-fade rounded-[26px] backdrop-blur-xl border p-4 sm:p-5 shadow-[0_18px_48px_rgba(16,28,24,0.28)] space-y-4 transition-colors duration-500 ${
              isDarkSky
                ? 'bg-[#0F172A]/80 border-white/18 text-white'
                : 'bg-[#FBF8F1]/86 border-white/80 text-[#222B24]'
            }`}
          >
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
                            : 'bg-[#223026] border-[#223026] text-white shadow-sm'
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
        <div className="relative z-20 flex-1 flex flex-col justify-between w-full max-w-[1160px] mx-auto px-5 sm:px-8 pb-6 pt-2">
          <div className="text-center space-y-2 pt-2 sm:pt-3 pointer-events-none">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs sm:text-sm font-medium backdrop-blur-md border ${
                isDarkSky
                  ? 'bg-black/38 border-white/20 text-[#F6DF9F]'
                  : 'bg-[#FFFBF2]/78 border-white/75 text-[#8A5B1A]'
              }`}
            >
              <span>{narrative.season}</span>
              <span className="opacity-45">·</span>
              <span className="tabular-nums">{narrative.stat}</span>
            </div>

            <div className="text-5xl sm:text-7xl font-bold tracking-tight tabular-nums leading-none text-white drop-shadow-[0_4px_24px_rgba(14,30,54,0.55)]">
              {Math.round(simAge)} 岁
            </div>

            <p className="mx-auto max-w-2xl text-base sm:text-xl leading-relaxed text-white drop-shadow-[0_2px_16px_rgba(12,26,48,0.62)]">
              {narrative.line}
            </p>
          </div>

          <div className="flex flex-col items-center justify-end gap-3 mt-auto">
            <TravelerSilhouette
              age={simAge}
              daylightPhase={lifeT}
              pathId={activePath}
              walking={!paused && simAge < targetLifeAge}
              rainy={isInShortfallNow}
              scale={1.06}
            />

            <div
              className={`w-full max-w-[920px] rounded-full backdrop-blur-xl border px-5 py-3 shadow-[0_12px_34px_rgba(14,22,18,0.28)] flex flex-col sm:flex-row items-center gap-3 sm:gap-4 transition-colors duration-500 ${
                isDarkSky
                  ? 'bg-[#0F172A]/76 border-white/18 text-white'
                  : 'bg-[#FBF8F1]/84 border-white/80 text-[#222B24]'
              }`}
            >
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium shrink-0 transition-colors ${
                  isDarkSky
                    ? 'bg-white/14 hover:bg-white/24 text-white'
                    : 'bg-[#223026] hover:bg-[#162019] text-white'
                }`}
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {paused ? '继续' : '暂停'}
              </button>

              <div className="flex-1 w-full space-y-1">
                <div className="relative h-5 flex items-center">
                  <div className="absolute left-0 right-0 h-1.5 rounded-full bg-current/15" />
                  <div
                    className="absolute left-0 h-1.5 rounded-full bg-[#C98C3A]/35"
                    style={{ width: `${startRatio * 100}%` }}
                  />
                  <div
                    className="absolute left-0 h-1.5 rounded-full bg-gradient-to-r from-[#E6B866] to-[#C98C3A]"
                    style={{ width: `${simRatio * 100}%` }}
                  />
                  <div
                    className="absolute -translate-x-1/2 h-3 w-3 rounded-full bg-white border-2 border-[#C98C3A] pointer-events-none"
                    style={{ left: `${startRatio * 100}%` }}
                    title={`你的起点 ${profile.age} 岁`}
                  />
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

      {/* ============ STAGE 3: 星夜终章（稳立于真实抬升草丘上） ============ */}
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
            <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-white drop-shadow-[0_3px_20px_rgba(0,0,0,0.55)] leading-tight">
              {summary.depletionAge !== null
                ? '若此刻多留一点晴朗，阴云便会散去。'
                : '整片星夜与萤火，都在温柔照亮这一生。'}
            </h1>
          </div>

          <div className="flex justify-center -mb-6 pointer-events-none">
            <TravelerSilhouette
              age={targetLifeAge}
              daylightPhase={lifeT}
              pathId={activePath}
              rainy={summary.depletionAge !== null}
              scale={0.8}
            />
          </div>

          <div className="chapter-fade rounded-[26px] bg-[#0B1222]/84 backdrop-blur-2xl border border-white/16 p-4 sm:p-5 text-white shadow-[0_22px_60px_rgba(0,0,0,0.5)] space-y-3.5">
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
