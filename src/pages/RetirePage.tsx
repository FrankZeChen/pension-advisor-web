import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, ChevronDown, XCircle } from 'lucide-react';
import { usePension } from '../context/PensionContext';
import { QUIZ_QUESTIONS } from '../data/education';
import { formatWan, formatYuan } from '../utils/format';

export const RetirePage: React.FC = () => {
  const {
    profile,
    updateProfile,
    elderMode,
    decumulation,
    annuitySharePct,
    setAnnuitySharePct,
    earlyBearShock,
    setEarlyBearShock,
    pledge,
    updatePledge,
    quizAnswers,
    setQuizAnswer,
    resetQuiz,
  } = usePension();

  const [toolsOpen, setToolsOpen] = useState(false);
  const [extraTab, setExtraTab] = useState<'mindset' | 'quiz'>('mindset');
  const axisFont = elderMode ? 15 : 13;

  const wealthChart = decumulation.comparison.map((c) => ({
    age: `${c.age}岁`,
    固定取钱: Math.round((c.bengen4Wealth / 10000) * 10) / 10,
    按行情微调: Math.round((c.guardrailWealth / 10000) * 10) / 10,
    三笔钱分桶: Math.round((c.bucketWealth / 10000) * 10) / 10,
  }));

  const panicSim = useMemo(() => {
    const startWealth = Math.max(200000, profile.liquidAssets + profile.pillar3Balance);
    const annualSave = Math.max(12000, profile.extraMonthlySaving * 12 + profile.pillar3AnnualContrib);
    let wPanic = startWealth * 0.85;
    let wStay = startWealth * 0.85;
    for (let y = 1; y <= 20; y++) {
      wPanic = wPanic * (1 + (y <= 3 ? 0.02 : 0.055)) + annualSave;
      wStay = wStay * (1 + (y === 1 ? 0.14 : 0.065)) + annualSave;
    }
    return { wPanic, wStay, diff: Math.max(0, wStay - wPanic) };
  }, [profile.liquidAssets, profile.pillar3Balance, profile.extraMonthlySaving, profile.pillar3AnnualContrib]);

  const answered = Object.keys(quizAnswers).length;
  const correct = QUIZ_QUESTIONS.filter((q) => quizAnswers[q.id] === q.correctId).length;

  return (
    <div className="fade-up mx-auto max-w-[1160px] px-5 sm:px-6 pt-12 sm:pt-16 space-y-10">
      <div>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#1D1D1F] leading-tight">
          退休模拟工资单
        </h1>
        <p className="mt-2 text-lg text-[#6E6E73]">
          拖动下方滑块，调出最安心的月领组合。
        </p>
      </div>

      {/* 合二为一超级互动卡：工资单 + 终身年金滑块 */}
      <section className="apple-card overflow-hidden">
        <div className="bg-gradient-to-br from-[#1D1D1F] via-[#262523] to-[#3B3120] p-7 sm:p-10 text-white space-y-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-2">
              <p className="text-sm font-medium text-[#DFBA6A]">每月可持续领到</p>
              <div className="text-5xl sm:text-6xl font-bold tracking-[-0.03em] leading-none tabular-nums">
                {formatYuan(decumulation.paycheck.totalMonthly)}
              </div>
              <p className="pt-1 text-sm text-white/75">
                固定收入占比 <strong className="text-[#F3D999]">{decumulation.paycheck.guaranteedSharePct}%</strong> · 活钱池剩余 <strong className="text-white">{formatWan(decumulation.remainingLiquidAfterAnnuity, 0)}</strong>
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10">
                <div className="text-sm text-white/75">基本养老金</div>
                <div className="mt-1.5 text-2xl font-semibold tabular-nums whitespace-nowrap">
                  {formatYuan(decumulation.paycheck.pillar1Monthly)}
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10">
                <div className="text-sm text-white/75">终身养老年金</div>
                <div className="mt-1.5 text-2xl font-semibold tabular-nums whitespace-nowrap">
                  {formatYuan(decumulation.paycheck.annuityMonthly)}
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 border border-white/10">
                <div className="text-sm text-white/75">账户自动划转</div>
                <div className="mt-1.5 text-2xl font-semibold tabular-nums whitespace-nowrap">
                  {formatYuan(decumulation.paycheck.autoDrawdownMonthly)}
                </div>
              </div>
            </div>
          </div>

          {/* 覆盖条 */}
          <div className="grid gap-5 sm:grid-cols-2 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-white/80">必须花 {formatYuan(decumulation.paycheck.essentialMonthly)}/月</span>
                <span className="font-semibold text-[#F3D999] tabular-nums">
                  固定覆盖 {decumulation.paycheck.essentialCoveragePct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#DFBA6A] transition-all duration-300"
                  style={{ width: `${Math.min(100, decumulation.paycheck.essentialCoveragePct)}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-white/80">总目标 {formatYuan(decumulation.paycheck.essentialMonthly + decumulation.paycheck.lifestyleMonthly)}/月</span>
                <span className="font-semibold text-white tabular-nums">
                  覆盖 {Math.min(150, decumulation.paycheck.totalCoveragePct)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all duration-300"
                  style={{ width: `${Math.min(100, decumulation.paycheck.totalCoveragePct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 内嵌终身月薪滑块 */}
        <div className="bg-white px-7 py-6 sm:px-10 sm:py-7 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="sm:w-64 shrink-0">
            <div className="text-sm text-[#6E6E73]">换成终身月薪的比例</div>
            <div className="text-2xl font-bold text-[#9E7223] tabular-nums">{annuitySharePct}%</div>
          </div>
          <div className="flex-1 space-y-2">
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={annuitySharePct}
              onChange={(e) => setAnnuitySharePct(Number(e.target.value))}
              className="apple-slider"
            />
            <div className="flex justify-between text-sm text-[#6E6E73]">
              <span>0% 自管</span>
              <span>30% 推荐</span>
              <span>60% 极稳</span>
            </div>
          </div>
        </div>
      </section>

      {/* 三种花法对比图 */}
      <section className="apple-card p-7 sm:p-9 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
            怎么取钱更耐花？
          </h2>
          <button
            type="button"
            onClick={() => setEarlyBearShock(!earlyBearShock)}
            className={`cursor-pointer rounded-full px-5 py-2.5 text-sm font-medium transition-all ${
              earlyBearShock
                ? 'bg-[#9E7223] text-white'
                : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#EBEBEF]'
            }`}
          >
            {earlyBearShock ? '已模拟：刚退休遇大跌' : '假设刚退休遇大跌'}
          </button>
        </div>

        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={wealthChart} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#EBEBEF" strokeDasharray="3 3" />
              <XAxis dataKey="age" minTickGap={26} tick={{ fontSize: axisFont, fill: '#6E6E73' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: axisFont, fill: '#6E6E73' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v: number) => `${v} 万元`}
                contentStyle={{
                  borderRadius: 14,
                  border: '1px solid rgba(0,0,0,0.06)',
                  boxShadow: '0 8px 28px rgba(0,0,0,0.08)',
                  fontSize: 14,
                }}
              />
              <Line type="monotone" dataKey="固定取钱" stroke="#C7C7CC" strokeWidth={2.2} dot={false} />
              <Line type="monotone" dataKey="按行情微调" stroke="#DFBA6A" strokeWidth={2.6} dot={false} />
              <Line type="monotone" dataKey="三笔钱分桶" stroke="#9E7223" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3 text-base">
          <div className="rounded-2xl bg-[#F5F5F7] p-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[#515154]">
              <span className="h-3 w-3 rounded-full bg-[#C7C7CC]" /> 固定取
            </span>
            <strong className="tabular-nums text-[#1D1D1F]">
              {decumulation.bengenDepleteAge
                ? `${decumulation.bengenDepleteAge}岁完`
                : `余 ${formatWan(decumulation.bengenTerminalWealth, 0)}`}
            </strong>
          </div>
          <div className="rounded-2xl bg-[#FBF6EA] p-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[#845D1A]">
              <span className="h-3 w-3 rounded-full bg-[#DFBA6A]" /> 微调取
            </span>
            <strong className="tabular-nums text-[#845D1A]">
              {decumulation.guardrailDepleteAge
                ? `${decumulation.guardrailDepleteAge}岁完`
                : `余 ${formatWan(decumulation.guardrailTerminalWealth, 0)}`}
            </strong>
          </div>
          <div className="rounded-2xl bg-[#FAF4E6] p-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[#9E7223]">
              <span className="h-3 w-3 rounded-full bg-[#9E7223]" /> 分桶取
            </span>
            <strong className="tabular-nums text-[#9E7223]">
              {decumulation.bucketDepleteAge
                ? `${decumulation.bucketDepleteAge}岁完`
                : `余 ${formatWan(decumulation.bucketTerminalWealth, 0)}`}
            </strong>
          </div>
        </div>
      </section>

      {/* 3 步领钱顺序（极简三卡） */}
      <section className="grid gap-4 md:grid-cols-3">
        {decumulation.withdrawalOrder.map((w) => (
          <div key={w.step} className="apple-card p-6 space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1D1D1F] text-sm font-semibold text-white">
                {w.step}
              </span>
              <h3 className="text-base font-semibold text-[#1D1D1F]">{w.account}</h3>
            </div>
            <p className="text-sm font-medium text-[#9E7223]">{w.taxRule}</p>
          </div>
        ))}
      </section>

      {/* 默认折叠的实用小工具 */}
      <section className="space-y-4">
        <button
          type="button"
          onClick={() => setToolsOpen((v) => !v)}
          className="cursor-pointer w-full apple-card px-6 py-4 flex items-center justify-between gap-3 hover:bg-[#FAF4E6]/50 transition-colors"
        >
          <span className="text-base font-medium text-[#1D1D1F]">
            实用小工具：大跌模拟 · 涨薪约定 · 5题自测
          </span>
          <ChevronDown
            className={`h-5 w-5 text-[#6E6E73] transition-transform ${toolsOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {toolsOpen && (
          <div className="apple-card p-7 space-y-6">
            <div className="inline-flex rounded-full bg-[#F5F5F7] p-1">
              <button
                type="button"
                onClick={() => setExtraTab('mindset')}
                className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium ${
                  extraTab === 'mindset' ? 'bg-white text-[#1D1D1F] shadow-sm' : 'text-[#515154]'
                }`}
              >
                大跌模拟与约定
              </button>
              <button
                type="button"
                onClick={() => setExtraTab('quiz')}
                className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium ${
                  extraTab === 'quiz' ? 'bg-white text-[#1D1D1F] shadow-sm' : 'text-[#515154]'
                }`}
              >
                5 题小自测
              </button>
            </div>

            {extraTab === 'mindset' ? (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl bg-[#F5F5F7] p-6 space-y-4">
                  <h3 className="text-lg font-semibold text-[#1D1D1F]">若明天大跌 15%</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-white p-4">
                      <div className="text-sm text-[#6E6E73]">割肉转活期</div>
                      <div className="mt-1 text-2xl font-semibold tabular-nums text-[#515154]">
                        {formatWan(panicSim.wPanic, 0)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF4E6] p-4">
                      <div className="text-sm text-[#9E7223]">稳住继续存</div>
                      <div className="mt-1 text-2xl font-semibold tabular-nums text-[#9E7223]">
                        {formatWan(panicSim.wStay, 0)}
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-[#515154]">
                    20 年差额约 <strong className="text-[#1D1D1F] tabular-nums">{formatWan(panicSim.diff, 0)}</strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F5F5F7] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#1D1D1F]">涨薪多存约定</h3>
                    <strong className="text-xl text-[#9E7223] tabular-nums">{pledge.saveMoreTomorrowRatePct}%</strong>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    step={5}
                    value={pledge.saveMoreTomorrowRatePct}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      updatePledge({ saveMoreTomorrowRatePct: v, saveMoreTomorrowEnabled: true });
                      updateProfile({ saveMoreTomorrowPct: v });
                    }}
                    className="apple-slider"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updatePledge({
                        signed: true,
                        signedAt: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16),
                      })
                    }
                    className="cursor-pointer w-full rounded-full bg-[#1D1D1F] py-3 text-base font-medium text-white hover:bg-[#9E7223] transition-colors"
                  >
                    {pledge.signed ? `已约定（${pledge.signedAt}）` : '保存约定'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-base">
                  <span className="text-[#515154]">
                    答对 <strong className="text-[#9E7223]">{correct}</strong> / {answered} 题
                  </span>
                  {answered > 0 && (
                    <button type="button" onClick={resetQuiz} className="cursor-pointer text-[#9E7223] underline">
                      重测
                    </button>
                  )}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {QUIZ_QUESTIONS.map((q, idx) => {
                    const picked = quizAnswers[q.id];
                    const isRight = picked === q.correctId;
                    return (
                      <div key={q.id} className="rounded-2xl bg-[#F5F5F7] p-5 space-y-3">
                        <p className="text-base font-medium text-[#1D1D1F] leading-relaxed">
                          {idx + 1}. {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt) => {
                            const selected = picked === opt.id;
                            const rightOpt = opt.id === q.correctId;
                            let cls = 'bg-white text-[#1D1D1F] hover:bg-[#FAF4E6]';
                            if (picked) {
                              if (rightOpt) cls = 'bg-[#FAF4E6] text-[#9E7223] font-medium';
                              else if (selected) cls = 'bg-[#FEECEC] text-[#B91C1C]';
                            }
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setQuizAnswer(q.id, opt.id)}
                                className={`cursor-pointer w-full rounded-xl px-4 py-2.5 text-left text-base flex items-center justify-between gap-2 transition-colors ${cls}`}
                              >
                                <span>{opt.label}</span>
                                {picked && rightOpt && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                                {picked && selected && !rightOpt && <XCircle className="h-4 w-4 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                        {picked && (
                          <p className={`text-sm leading-relaxed ${isRight ? 'text-[#9E7223]' : 'text-[#845D1A]'}`}>
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
