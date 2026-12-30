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
import { World3DEngine, type WorldStage } from '../engine/scene3d/World3DEngine';
import type { LifePathId } from '../types/pension';
import { formatPct, formatWan, formatYuan } from '../utils/format';
import { SoundscapeEngine } from '../utils/soundscape';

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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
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

  const [stage, setStage] = useState<WorldStage>('intro');
  const [introProgress, setIntroProgress] = useState<number>(0);
  const [simAge, setSimAge] = useState<number>(profile.age);
  const [paused, setPaused] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);

  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<World3DEngine | null>(null);
  const soundRef = useRef<SoundscapeEngine | null>(null);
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
        line: '云影掠过青翠草场，你一边前行，一边为未来种下绿荫。',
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

  // 挂载 Three.js 实时 3D 渲染引擎
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new World3DEngine();
    const ok = engine.mount(el);
    if (!ok) {
      setWebglError(true);
      return;
    }
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // 同步 React 状态给 3D 引擎
  useEffect(() => {
    engineRef.current?.setState({
      stage,
      introProgress,
      simAge: effectiveSimAge,
      targetLifeAge,
      lifeT,
      paused,
      isGuardian: activePath === 'guardian',
      isRainy: isInShortfallNow,
    });
  }, [stage, introProgress, effectiveSimAge, targetLifeAge, lifeT, paused, activePath, isInShortfallNow]);

  // 鼠标平滑驱动 3D 相机视差
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      engineRef.current?.setPointer(
        (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2,
        (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
      );
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  // 生成式环境配乐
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

  const toggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      soundRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  // 2.2 秒 3D 摇臂俯降开场
  useEffect(() => {
    if (stage !== 'intro') return;
    let raf = 0;
    const start = performance.now();
    const duration = 2200;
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

  // 连续一生推进器（0 岁 -> 终点）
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
        isDarkSky ? 'text-white bg-[#101830]' : 'text-[#1E2620] bg-[#4682C0]'
      }`}
    >
      {/* 实时 Three.js 3D WebGL 全屏场景 */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full pointer-events-none" />

      {webglError && (
        <div className="fixed inset-0 bg-gradient-to-b from-[#1E5698] via-[#6AA8D8] to-[#D8E8E6] pointer-events-none" />
      )}

      {/* 顶部极简自适应浮栏 */}
      <header className="relative z-30 flex items-center justify-between gap-3 px-5 sm:px-9 py-4">
        <div
          className={`flex items-center gap-2.5 rounded-full px-3.5 py-1.5 backdrop-blur-md border transition-colors ${
            isDarkSky
              ? 'bg-black/40 border-white/16 text-white'
              : 'bg-[#FFFBF2]/78 border-white/80 text-[#223026] shadow-sm'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <defs>
              <linearGradient id="v8Logo" x1="0" y1="0" x2="24" y2="24">
                <stop offset="0%" stopColor="#F3D999" />
                <stop offset="100%" stopColor="#B87A28" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="11" fill="url(#v8Logo)" />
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
                  ? 'bg-black/40 border-white/20 text-white/90 hover:bg-black/55'
                  : 'bg-[#FFFBF2]/78 border-white/80 text-[#2C362D] hover:bg-white shadow-sm'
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
                ? 'bg-black/40 border-white/20 text-white/85 hover:bg-black/55'
                : 'bg-[#FFFBF2]/78 border-white/80 text-[#2C362D] hover:bg-white shadow-sm'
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
                  ? 'bg-black/40 border-white/20 text-white/85 hover:bg-black/55'
                  : 'bg-[#FFFBF2]/78 border-white/80 text-[#2C362D] hover:bg-white shadow-sm'
            }`}
          >
            {elderMode ? '大字版已开' : '大字版'}
          </button>

          <button
            type="button"
            onClick={() => enterWorkspace('overview')}
            className={`cursor-pointer rounded-full backdrop-blur-md border px-4 py-1.5 text-sm font-medium transition-all whitespace-nowrap ${
              isDarkSky
                ? 'bg-black/44 border-white/25 text-white hover:bg-black/62'
                : 'bg-[#1F2D24]/86 border-[#1F2D24]/20 text-white hover:bg-[#141E17] shadow-sm'
            }`}
          >
            跳过，直接规划 →
          </button>
        </div>
      </header>

      {/* ============ STAGE 0: 2.2 秒 3D 摇臂俯降开场 ============ */}
      {stage === 'intro' && (
        <div className="relative z-20 flex-1 flex flex-col items-center justify-start pt-10 sm:pt-14 px-6 text-center pointer-events-none">
          <div
            className="space-y-2.5"
            style={{
              opacity: introProgress > 0.14 ? Math.min(1, (introProgress - 0.14) / 0.5) : 0,
              transform: `translateY(${Math.round((1 - easeOutCubic(introProgress)) * 18)}px)`,
            }}
          >
            <p className="text-sm font-semibold tracking-[0.26em] text-white drop-shadow-[0_2px_16px_rgba(14,32,62,0.65)]">
              AI 时代 · 踏入新大陆
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.02em] text-white drop-shadow-[0_3px_24px_rgba(12,28,56,0.65)] leading-tight">
              前方，是你尚未走完的新大陆
            </h1>
          </div>
        </div>
      )}

      {/* ============ STAGE 1: 3D 开放世界眺望与选择起点（完全无遮挡 3D 主角） ============ */}
      {stage === 'overlook' && (
        <div className="relative z-20 flex-1 flex flex-col justify-between w-full max-w-[1060px] mx-auto px-4 sm:px-6 pb-5 sm:pb-6 pt-2">
          <div className="text-center pointer-events-none pt-1 sm:pt-3">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.02em] text-white drop-shadow-[0_3px_24px_rgba(12,32,62,0.62)] leading-tight">
              选定你的起点，看这一生去向何方
            </h1>
          </div>

          <div
            className={`chapter-fade rounded-[26px] backdrop-blur-xl border p-4 sm:p-5 shadow-[0_18px_48px_rgba(12,22,20,0.3)] space-y-4 transition-colors duration-500 ${
              isDarkSky
                ? 'bg-[#0F172A]/82 border-white/18 text-white'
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
              <WorldSlider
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
              <WorldSlider
                label="当前月薪"
                valueText={formatYuan(profile.monthlySalary)}
                min={4000}
                max={60000}
                step={1000}
                value={profile.monthlySalary}
                dark={isDarkSky}
                onChange={(v) => updateProfile({ monthlySalary: v })}
              />
              <WorldSlider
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
                        soundRef.current?.playSculptChime(
                          opt.id === 'freedom' ? 0 : opt.id === 'steady' ? 1 : 2
                        );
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

      {/* ============ STAGE 2: 3D 连续漫步一生（0 岁 -> 生命终点） ============ */}
      {stage === 'voyage' && (
        <div className="relative z-20 flex-1 flex flex-col justify-between w-full max-w-[1160px] mx-auto px-5 sm:px-8 pb-6 pt-2">
          <div className="text-center space-y-2 pt-2 sm:pt-3 pointer-events-none">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs sm:text-sm font-medium backdrop-blur-md border ${
                isDarkSky
                  ? 'bg-black/40 border-white/20 text-[#F6DF9F]'
                  : 'bg-[#FFFBF2]/78 border-white/75 text-[#8A5B1A]'
              }`}
            >
              <span>{narrative.season}</span>
              <span className="opacity-45">·</span>
              <span className="tabular-nums">{narrative.stat}</span>
            </div>

            <div className="text-5xl sm:text-7xl font-bold tracking-tight tabular-nums leading-none text-white drop-shadow-[0_4px_24px_rgba(12,26,50,0.6)]">
              {Math.round(simAge)} 岁
            </div>

            <p className="mx-auto max-w-2xl text-base sm:text-xl leading-relaxed text-white drop-shadow-[0_2px_16px_rgba(10,22,44,0.68)]">
              {narrative.line}
            </p>
          </div>

          <div className="flex justify-center">
            <div
              className={`w-full max-w-[920px] rounded-full backdrop-blur-xl border px-5 py-3 shadow-[0_12px_34px_rgba(14,22,18,0.28)] flex flex-col sm:flex-row items-center gap-3 sm:gap-4 transition-colors duration-500 ${
                isDarkSky
                  ? 'bg-[#0F172A]/78 border-white/18 text-white'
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

      {/* ============ STAGE 3: 3D 星夜终章与当场改写未来 ============ */}
      {stage === 'reveal' && (
        <div className="relative z-20 flex-1 flex flex-col justify-between w-full max-w-[1040px] mx-auto px-4 sm:px-6 pb-5 pt-1">
          <div className="text-center space-y-1.5 chapter-fade pt-2 pointer-events-none">
            <p
              className={`text-sm font-medium tracking-[0.2em] ${
                summary.depletionAge !== null ? 'text-slate-200' : 'text-[#F3D999]'
              }`}
            >
              {targetLifeAge} 岁 · 走到大陆尽头回望
            </p>
            <h1
              className={`font-bold tracking-[-0.02em] text-white drop-shadow-[0_3px_22px_rgba(0,0,0,0.6)] leading-tight ${
                elderMode ? 'text-2xl sm:text-3xl max-w-4xl mx-auto' : 'text-2xl sm:text-4xl'
              }`}
            >
              {summary.depletionAge !== null
                ? '若此刻多留一点晴朗，阴云便会散去。'
                : '整片星夜与萤火，都在温柔照亮这一生。'}
            </h1>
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
              <WorldSlider
                label="试着改写 · 每月为未来留存"
                valueText={formatYuan(profile.extraMonthlySaving)}
                min={0}
                max={15000}
                step={500}
                value={profile.extraMonthlySaving}
                dark
                onChange={(v) => updateProfile({ extraMonthlySaving: v })}
              />
              <WorldSlider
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

const WorldSlider: React.FC<{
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
