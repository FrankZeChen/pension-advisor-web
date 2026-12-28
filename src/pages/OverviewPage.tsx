import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, FileText, RotateCcw, Sparkles } from 'lucide-react';
import { usePension } from '../context/PensionContext';
import { PRESET_PROFILES } from '../data/presets';
import type { LifePathId } from '../types/pension';
import { formatPct, formatWan, formatYuan } from '../utils/format';

const PATH_LABEL: Record<LifePathId, string> = {
  freedom: '自由远行',
  steady: '稳步安澜',
  guardian: '家族守护',
};

export const OverviewPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    selectPreset,
    resetToMyPlan,
    chosenPath,
    replayPrologue,
    setRoute,
    summary,
    monteCarlo,
    milestone,
    actionChecklist,
    readinessScore,
    setReportOpen,
  } = usePension();

  const [showTips, setShowTips] = useState(false);

  const isCustomOrDefault = profile.id === 'my_plan';
  const targetDisplayAge = profile.lifeExpectancy + (profile.planningMode === 'couple' ? 4 : 0);
  const isFullyCovered = summary.depletionAge === null && summary.firstRetireMonthGap >= -1;

  return (
    <div className="fade-up mx-auto max-w-[1220px] px-5 sm:px-6 pt-10 sm:pt-14 pb-6 space-y-9">
      {/* 顶部清爽状态条 */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            {chosenPath && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF4E6] px-3.5 py-1 text-sm font-medium text-[#9E7223]">
                <Sparkles className="h-3.5 w-3.5" />
                当前方向：{PATH_LABEL[chosenPath]}
              </span>
            )}
            <button
              type="button"
              onClick={replayPrologue}
              className="cursor-pointer inline-flex items-center gap-1 text-sm text-[#6E6E73] hover:text-[#9E7223] transition-colors"
            >
              重温沉浸人生推演 →
            </button>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#1D1D1F] leading-tight">
            把你选择的未来，落成可执行方案
          </h1>
        </div>
      </section>

      {/* 3 滑块实时互动算盘 */}
      <section className="apple-card p-7 sm:p-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-7">
            <QuickSlider
              label="我现在"
              valueText={`${profile.age} 岁`}
              min={22}
              max={65}
              value={profile.age}
              onChange={(v) =>
                updateProfile({
                  age: v,
                  retirementAge: Math.max(profile.retirementAge, v),
                })
              }
            />
            <QuickSlider
              label="当前月薪"
              valueText={formatYuan(profile.monthlySalary)}
              min={4000}
              max={60000}
              step={1000}
              value={profile.monthlySalary}
              onChange={(v) => updateProfile({ monthlySalary: v })}
            />
            <QuickSlider
              label="每月愿存"
              valueText={formatYuan(profile.extraMonthlySaving)}
              min={0}
              max={15000}
              step={500}
              value={profile.extraMonthlySaving}
              onChange={(v) => updateProfile({ extraMonthlySaving: v })}
            />
          </div>

          <div className="lg:col-span-6 lg:border-l lg:border-black/[0.06] lg:pl-10 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#6E6E73]">
                预计 {summary.effectiveRetireAge} 岁起，每月可领
              </p>
              <div className="mt-2 text-5xl sm:text-6xl font-bold tracking-[-0.03em] text-[#9E7223] tabular-nums leading-none">
                {formatYuan(summary.firstRetireMonthIncome)}
              </div>
              <p className="mt-2.5 text-sm text-[#6E6E73]">
                {isFullyCovered
                  ? `按当前节奏，${targetDisplayAge} 岁仍余 ${formatWan(summary.terminalWealth, 0)}`
                  : `约 ${summary.depletionAge} 岁左右开始吃紧，可多存或延退`}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="rounded-full bg-[#FAF4E6] px-4 py-1.5 text-sm font-medium text-[#9E7223] tabular-nums">
                安心指数 {readinessScore}
              </span>
              <span className="rounded-full bg-[#F5F5F7] px-4 py-1.5 text-sm font-medium text-[#1D1D1F] tabular-nums">
                达成率 {formatPct(monteCarlo.successRatePct, 0)}
              </span>
              <span className="rounded-full bg-[#F5F5F7] px-4 py-1.5 text-sm font-medium text-[#1D1D1F] tabular-nums">
                已攒 {milestone.currentMultiple} 倍年薪
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setRoute('plan')}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F] px-7 py-3.5 text-base font-medium text-white hover:bg-[#9E7223] transition-colors shadow-[0_4px_14px_rgba(0,0,0,0.12)]"
              >
                细化我的规划
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-5 py-3.5 text-base font-medium text-[#515154] hover:text-[#9E7223] hover:bg-[#FAF4E6] transition-colors"
              >
                <FileText className="h-4 w-4" />
                一页纸报告
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 三列极简入口轻卡 */}
      <section className="grid gap-5 md:grid-cols-3">
        <button
          type="button"
          onClick={() => setRoute('plan')}
          className="cursor-pointer apple-card apple-card-interactive p-7 text-left space-y-2.5"
        >
          <span className="text-sm font-semibold text-[#9E7223]">01</span>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">定制规划</h2>
          <p className="text-base text-[#6E6E73]">细调退休年龄、房贷与家庭大事</p>
          <div className="pt-2 inline-flex items-center text-sm font-medium text-[#9E7223]">
            进入 <ArrowRight className="ml-1 h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setRoute('invest')}
          className="cursor-pointer apple-card apple-card-interactive p-7 text-left space-y-2.5"
        >
          <span className="text-sm font-semibold text-[#9E7223]">02</span>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">配置与产品</h2>
          <p className="text-base text-[#6E6E73]">看懂省税、配比与 16 类国内产品</p>
          <div className="pt-2 inline-flex items-center text-sm font-medium text-[#9E7223]">
            进入 <ArrowRight className="ml-1 h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setRoute('retire')}
          className="cursor-pointer apple-card apple-card-interactive p-7 text-left space-y-2.5"
        >
          <span className="text-sm font-semibold text-[#9E7223]">03</span>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">退休工资单</h2>
          <p className="text-base text-[#6E6E73]">模拟终身月薪与三笔钱取用法</p>
          <div className="pt-2 inline-flex items-center text-sm font-medium text-[#9E7223]">
            进入 <ArrowRight className="ml-1 h-4 w-4" />
          </div>
        </button>
      </section>

      {/* 可折叠的 3 项下一步建议 */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={() => setShowTips((v) => !v)}
          className="cursor-pointer w-full apple-card px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF4E6]/50 transition-colors"
        >
          <span className="text-base font-medium text-[#1D1D1F]">
            查看当前最值得先做的 3 件事
          </span>
          <ChevronDown
            className={`h-5 w-5 text-[#6E6E73] transition-transform ${showTips ? 'rotate-180' : ''}`}
          />
        </button>
        {showTips && (
          <div className="grid gap-3 md:grid-cols-3">
            {actionChecklist.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.route)}
                className="cursor-pointer text-left apple-card p-5 hover:bg-[#FAF4E6]/60 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#9E7223]">0{idx + 1}</span>
                  <span className="rounded-full bg-[#FAF4E6] px-2.5 py-0.5 text-sm font-medium text-[#9E7223] tabular-nums">
                    {item.impactLabel}
                  </span>
                </div>
                <div className="text-base font-semibold text-[#1D1D1F]">{item.title}</div>
                <p className="text-sm text-[#6E6E73] leading-relaxed">{item.detail}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 底部角落：单行极简参考案例胶囊 */}
      <section className="flex flex-wrap items-center justify-center gap-2.5 pt-2 text-sm text-[#6E6E73]">
        <span>想先参考别人？</span>
        {PRESET_PROFILES.map((p) => {
          const active = profile.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 transition-all ${
                active
                  ? 'bg-[#FAF4E6] text-[#9E7223] font-medium border border-[#DFC286]'
                  : 'bg-white/80 hover:bg-white text-[#515154] border border-black/[0.05]'
              }`}
            >
              {p.age}岁{p.id === 'lin_chen' ? '上班族' : p.id === 'chen_mingyuan' ? '高薪家庭' : '临近退休'}
            </button>
          );
        })}
        {!isCustomOrDefault && (
          <button
            type="button"
            onClick={resetToMyPlan}
            className="cursor-pointer inline-flex items-center gap-1 px-2 text-[#9E7223] hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" /> 恢复默认
          </button>
        )}
      </section>
    </div>
  );
};

const QuickSlider: React.FC<{
  label: string;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (v: number) => void;
}> = ({ label, valueText, min, max, step = 1, value, onChange }) => (
  <div className="space-y-3">
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-base font-medium text-[#515154]">{label}</span>
      <span className="text-2xl font-semibold text-[#1D1D1F] tabular-nums">{valueText}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="apple-slider"
    />
  </div>
);
