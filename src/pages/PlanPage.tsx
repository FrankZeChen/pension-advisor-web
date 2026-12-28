import React, { useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ChevronDown, ChevronUp, Send, Sparkles } from 'lucide-react';
import { usePension } from '../context/PensionContext';
import { STRESS_SCENARIOS, getScenarioConfig } from '../engine/actuarial';
import { parseConversationalProfileUpdate } from '../engine/aiAdvisor';
import type { OccupationStability } from '../types/pension';
import { formatPct, formatWan, formatYuan } from '../utils/format';

const QUICK_SCENARIOS = ['baseline', 'longevity_100', 'high_inflation', 'medical_shock'] as const;

export const PlanPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    scenarioId,
    setScenarioId,
    nominalMode,
    setNominalMode,
    elderMode,
    summary,
    baselineNoLeversSummary,
    monteCarlo,
    taxAnalysis,
    setRoute,
  } = usePension();

  const [inputMode, setInputMode] = useState<'sliders' | 'sentence'>('sliders');
  const [showMore, setShowMore] = useState(false);
  const [sentence, setSentence] = useState('');
  const [sentenceFeedback, setSentenceFeedback] = useState<string | null>(null);

  const axisFont = elderMode ? 15 : 13;

  const handleSentenceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sentence.trim()) return;
    const { patch, feedback } = parseConversationalProfileUpdate(sentence, profile);
    if (Object.keys(patch).length > 0) updateProfile(patch);
    setSentenceFeedback(feedback);
    setSentence('');
  };

  const totalMonthlyGoal =
    profile.goals.basicLivingMonthly +
    profile.goals.medicalCareMonthly +
    profile.goals.lifestyleMonthly;

  const chartData = summary.points
    .filter((p) => p.isRetired)
    .map((p) => ({
      age: `${p.age}岁`,
      养老收入: Math.round((p.totalRetirementIncome / 10000) * 10) / 10,
      生活需要: Math.round((p.totalRetirementNeed / 10000) * 10) / 10,
      基本养老金: Math.round((p.pillar1Income / 10000) * 10) / 10,
    }));

  const currentInflation = (
    profile.inflationRate + getScenarioConfig(scenarioId).inflationDeltaPct
  ).toFixed(1);

  const fundingGain = summary.fundingRatioPct - baselineNoLeversSummary.fundingRatioPct;
  const targetDisplayAge = profile.lifeExpectancy + (profile.planningMode === 'couple' ? 4 : 0);

  return (
    <div className="fade-up mx-auto max-w-[1220px] px-5 sm:px-6 pt-12 sm:pt-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#1D1D1F] leading-tight">
            定制你的退休计划
          </h1>
          <p className="mt-2 text-lg text-[#6E6E73]">
            拖动滑块，右侧立即算出结果。
          </p>
        </div>

        <div className="inline-flex rounded-full bg-black/[0.05] p-1 self-start">
          <button
            type="button"
            onClick={() => setInputMode('sliders')}
            className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium transition-all ${
              inputMode === 'sliders'
                ? 'bg-white text-[#1D1D1F] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                : 'text-[#515154]'
            }`}
          >
            滑块调整
          </button>
          <button
            type="button"
            onClick={() => setInputMode('sentence')}
            className={`cursor-pointer inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-medium transition-all ${
              inputMode === 'sentence'
                ? 'bg-white text-[#1D1D1F] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                : 'text-[#515154]'
            }`}
          >
            <Sparkles className="h-4 w-4 text-[#9E7223]" />
            一句话录入
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* 左侧控制区 */}
        <div className="lg:col-span-5 space-y-5">
          {inputMode === 'sentence' ? (
            <div className="apple-card p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-[#1D1D1F]">说说你的基本情况</h2>
                <p className="mt-1.5 text-base text-[#515154]">
                  不用填表，像发微信一样发一句话，我来帮你更新。
                </p>
              </div>
              <form onSubmit={handleSentenceSubmit} className="space-y-4">
                <textarea
                  rows={3}
                  value={sentence}
                  onChange={(e) => setSentence(e.target.value)}
                  placeholder="例如：我今年35岁，在国企上班，月薪2万，房子300万，想62岁退休，退休后每月想花10000元。"
                  className="w-full rounded-2xl bg-[#F5F5F7] p-4 text-base text-[#1D1D1F] placeholder:text-[#6E6E73] focus:bg-[#EBEBEF] focus:outline-none resize-none"
                />
                <div className="flex flex-wrap gap-2">
                  {[
                    '我今年36岁，互联网上班，月薪3万，房子400万',
                    '我在事业单位，比较怕亏，想62岁退休',
                    '退休后每月想花12000元',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setSentence(sample)}
                      className="cursor-pointer rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-sm text-[#515154] hover:text-[#1D1D1F]"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="cursor-pointer w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-3.5 text-base font-medium text-white hover:bg-[#9E7223] transition-colors"
                >
                  <Send className="h-4 w-4" /> 更新我的方案
                </button>
              </form>
              {sentenceFeedback && (
                <div className="rounded-2xl bg-[#FAF4E6] p-4 text-base text-[#845D1A] whitespace-pre-line leading-relaxed">
                  {sentenceFeedback}
                </div>
              )}
            </div>
          ) : (
            <div className="apple-card p-6 sm:p-8 space-y-6">
              {/* 个人 / 夫妻共同规划双态开关 */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5 rounded-full bg-[#F5F5F7] p-1">
                  <button
                    type="button"
                    onClick={() => updateProfile({ planningMode: 'individual' })}
                    className={`cursor-pointer rounded-full py-2.5 text-sm font-medium transition-all ${
                      profile.planningMode === 'individual'
                        ? 'bg-white text-[#1D1D1F] shadow-sm'
                        : 'text-[#515154]'
                    }`}
                  >
                    个人规划
                  </button>
                  <button
                    type="button"
                    onClick={() => updateProfile({ planningMode: 'couple', hasSpouse: true })}
                    className={`cursor-pointer rounded-full py-2.5 text-sm font-medium transition-all ${
                      profile.planningMode === 'couple'
                        ? 'bg-white text-[#9E7223] shadow-sm'
                        : 'text-[#515154]'
                    }`}
                  >
                    夫妻共同规划
                  </button>
                </div>
                {profile.planningMode === 'couple' && (
                  <p className="text-sm text-[#9E7223] text-center">
                    已自动多预留 4 年长寿缓冲，保障家庭中更长寿的一方
                  </p>
                )}
              </div>

              <div className="space-y-5">
                <SliderRow
                  label="我现在"
                  valueText={`${profile.age} 岁`}
                  min={22}
                  max={68}
                  value={profile.age}
                  onChange={(v) =>
                    updateProfile({
                      age: v,
                      retirementAge: Math.max(profile.retirementAge, v),
                    })
                  }
                />
                <SliderRow
                  label="打算退休年龄"
                  valueText={`${profile.retirementAge} 岁`}
                  min={Math.max(50, profile.age)}
                  max={68}
                  value={profile.retirementAge}
                  onChange={(v) => updateProfile({ retirementAge: v })}
                />
              </div>

              <Divider />

              <div className="space-y-5">
                <SliderRow
                  label="当前税前月薪"
                  valueText={formatYuan(profile.monthlySalary)}
                  min={3000}
                  max={80000}
                  step={500}
                  value={profile.monthlySalary}
                  onChange={(v) => updateProfile({ monthlySalary: v })}
                />
                <div className="space-y-2.5">
                  <span className="text-base font-medium text-[#1D1D1F]">收入稳定程度</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'bond_like', label: '很稳定' },
                        { id: 'balanced', label: '较均衡' },
                        { id: 'stock_like', label: '有波动' },
                      ] as { id: OccupationStability; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateProfile({
                            occupationStability: opt.id,
                            occupationLabel:
                              opt.id === 'bond_like'
                                ? '国企 / 事业单位（收入稳定）'
                                : opt.id === 'stock_like'
                                ? '科技互联网 / 金融（收入随行情波动）'
                                : '常规企业（收入较均衡）',
                          })
                        }
                        className={`cursor-pointer rounded-full py-2.5 text-sm font-medium transition-all ${
                          profile.occupationStability === opt.id
                            ? 'bg-[#1D1D1F] text-white'
                            : 'bg-[#F5F5F7] text-[#515154] hover:text-[#1D1D1F]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Divider />

              <div className="space-y-5">
                <SliderRow
                  label="现有金融积蓄"
                  valueText={formatWan(profile.liquidAssets, 0)}
                  min={0}
                  max={3000000}
                  step={20000}
                  value={profile.liquidAssets}
                  onChange={(v) => updateProfile({ liquidAssets: v })}
                />
                <SliderRow
                  label="每月额外定投"
                  valueText={formatYuan(profile.extraMonthlySaving)}
                  min={0}
                  max={20000}
                  step={500}
                  value={profile.extraMonthlySaving}
                  onChange={(v) => updateProfile({ extraMonthlySaving: v })}
                />
              </div>

              <Divider />

              <div className="space-y-5">
                <SliderRow
                  label="房子大致估值"
                  valueText={formatWan(profile.housingValue, 0)}
                  min={0}
                  max={10000000}
                  step={100000}
                  value={profile.housingValue}
                  onChange={(v) => updateProfile({ housingValue: v })}
                />
                <SliderRow
                  label="理想退休月花销"
                  valueText={formatYuan(totalMonthlyGoal)}
                  min={3000}
                  max={30000}
                  step={500}
                  value={totalMonthlyGoal}
                  onChange={(v) =>
                    updateProfile({
                      goals: {
                        ...profile.goals,
                        basicLivingMonthly: Math.round(v * 0.56),
                        medicalCareMonthly: Math.round(v * 0.2),
                        lifestyleMonthly: Math.max(0, v - Math.round(v * 0.56) - Math.round(v * 0.2)),
                      },
                    })
                  }
                />
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  className="cursor-pointer w-full flex items-center justify-between gap-2 rounded-2xl bg-[#F5F5F7] px-4 py-3.5 text-base font-medium text-[#1D1D1F] hover:bg-[#EBEBEF] transition-colors"
                >
                  <span>补充更多细节（房贷、年金、家庭大事）</span>
                  {showMore ? <ChevronUp className="h-5 w-5 shrink-0" /> : <ChevronDown className="h-5 w-5 shrink-0" />}
                </button>

                {showMore && (
                  <div className="mt-5 space-y-5 px-1">
                    <div className="rounded-2xl bg-[#FAF4E6]/65 p-4 space-y-4">
                      <p className="text-sm font-semibold text-[#9E7223]">
                        家庭大事支出预留（提前从积蓄里留出来）
                      </p>
                      <SliderRow
                        label={`子女教育（${profile.majorEvents.educationInYears} 年后）`}
                        valueText={profile.majorEvents.educationWan === 0 ? '不预留' : `${profile.majorEvents.educationWan} 万元`}
                        min={0}
                        max={100}
                        step={5}
                        value={profile.majorEvents.educationWan}
                        onChange={(v) =>
                          updateProfile({
                            majorEvents: { ...profile.majorEvents, educationWan: v },
                          })
                        }
                      />
                      <SliderRow
                        label={`换房 / 装修（${profile.majorEvents.housingInYears} 年后）`}
                        valueText={profile.majorEvents.housingUpgradeWan === 0 ? '不预留' : `${profile.majorEvents.housingUpgradeWan} 万元`}
                        min={0}
                        max={150}
                        step={5}
                        value={profile.majorEvents.housingUpgradeWan}
                        onChange={(v) =>
                          updateProfile({
                            majorEvents: { ...profile.majorEvents, housingUpgradeWan: v },
                          })
                        }
                      />
                      <SliderRow
                        label={`父母医疗照护（${profile.majorEvents.parentCareInYears} 年后）`}
                        valueText={profile.majorEvents.parentCareWan === 0 ? '不预留' : `${profile.majorEvents.parentCareWan} 万元`}
                        min={0}
                        max={80}
                        step={5}
                        value={profile.majorEvents.parentCareWan}
                        onChange={(v) =>
                          updateProfile({
                            majorEvents: { ...profile.majorEvents, parentCareWan: v },
                          })
                        }
                      />
                    </div>
                    <SliderRow
                      label="剩余房贷"
                      valueText={formatWan(profile.mortgageDebt, 0)}
                      min={0}
                      max={5000000}
                      step={50000}
                      value={profile.mortgageDebt}
                      onChange={(v) => updateProfile({ mortgageDebt: v })}
                    />
                    <SliderRow
                      label="企业/职业年金余额"
                      valueText={formatWan(profile.pillar2Balance, 0)}
                      min={0}
                      max={1000000}
                      step={10000}
                      value={profile.pillar2Balance}
                      onChange={(v) => updateProfile({ pillar2Balance: v })}
                    />
                    <SliderRow
                      label="个人养老金年存额"
                      valueText={formatYuan(profile.pillar3AnnualContrib)}
                      min={0}
                      max={12000}
                      step={1000}
                      value={profile.pillar3AnnualContrib}
                      onChange={(v) => updateProfile({ pillar3AnnualContrib: v })}
                    />
                    <SliderRow
                      label="波动心理承受（越高越求稳）"
                      valueText={`${profile.lossAversion} / 5`}
                      min={1}
                      max={5}
                      value={profile.lossAversion}
                      onChange={(v) => updateProfile({ lossAversion: v })}
                    />
                    <div className="flex flex-wrap gap-4 text-sm text-[#1D1D1F] pt-1">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={profile.hasCriticalIllnessOrHuiminbao}
                          onChange={(e) =>
                            updateProfile({ hasCriticalIllnessOrHuiminbao: e.target.checked })
                          }
                          className="accent-[#9E7223] h-5 w-5"
                        />
                        已有医疗/惠民保
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={profile.hasLongTermCareInsurance}
                          onChange={(e) =>
                            updateProfile({ hasLongTermCareInsurance: e.target.checked })
                          }
                          className="accent-[#9E7223] h-5 w-5"
                        />
                        已有长期护理险
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 右侧 Sticky 实时结果区 */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-5">
          <div className="apple-card p-7 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <p className="text-sm text-[#6E6E73]">退休预计月领</p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#1D1D1F]">
                  {formatYuan(summary.firstRetireMonthIncome)}
                </p>
              </div>
              <div>
                <p className="text-sm text-[#6E6E73]">安心达成率</p>
                <p
                  className={`mt-1 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                    monteCarlo.successRatePct >= 80
                      ? 'text-[#9E7223]'
                      : monteCarlo.successRatePct >= 55
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]'
                  }`}
                >
                  {formatPct(monteCarlo.successRatePct, 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-[#6E6E73]">
                  {summary.depletionAge ? '首次吃紧年龄' : `${targetDisplayAge}岁结余`}
                </p>
                <p
                  className={`mt-1 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                    summary.depletionAge ? 'text-[#B91C1C]' : 'text-[#1D1D1F]'
                  }`}
                >
                  {summary.depletionAge ? `${summary.depletionAge}岁` : formatWan(summary.terminalWealth, 0)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-black/[0.05]">
              <div className="flex flex-wrap gap-2">
                {QUICK_SCENARIOS.map((id) => {
                  const sc = STRESS_SCENARIOS.find((s) => s.id === id)!;
                  const active = scenarioId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setScenarioId(id)}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${
                        active
                          ? 'bg-[#9E7223] text-white'
                          : 'bg-[#F5F5F7] text-[#515154] hover:text-[#1D1D1F]'
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setNominalMode(!nominalMode)}
                className="cursor-pointer text-sm text-[#515154] hover:text-[#1D1D1F] underline underline-offset-4 decoration-black/20"
              >
                {nominalMode ? `含通胀(${currentInflation}%) · 切回今天物价` : '按今天物价 · 含通胀查看'}
              </button>
            </div>

            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="goldIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C99A42" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#C99A42" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#EBEBEF" strokeDasharray="3 3" />
                  <XAxis dataKey="age" minTickGap={22} tick={{ fontSize: axisFont, fill: '#6E6E73' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: axisFont, fill: '#6E6E73' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number) => `${v} 万元/年`}
                    contentStyle={{
                      borderRadius: 14,
                      border: '1px solid rgba(0,0,0,0.06)',
                      boxShadow: '0 8px 28px rgba(0,0,0,0.08)',
                      fontSize: 14,
                    }}
                  />
                  <Bar dataKey="基本养老金" fill="#EBD8AE" radius={[4, 4, 0, 0]} barSize={10} />
                  <Area
                    type="monotone"
                    dataKey="养老收入"
                    stroke="#9E7223"
                    strokeWidth={2.4}
                    fill="url(#goldIncomeGrad)"
                  />
                  <Line
                    type="monotone"
                    dataKey="生活需要"
                    stroke="#1D1D1F"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#6E6E73]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#9E7223]" /> 总养老收入
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#EBD8AE]" /> 基本养老金
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3.5 bg-[#1D1D1F]" /> 预计生活需要
                </span>
              </div>
              <span>个人养老金今年可省约 {formatYuan(taxAnalysis.annualTaxSaved)} 税</span>
            </div>
          </div>

          <div className="apple-card p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-[#1D1D1F]">试试这三个小改变</h2>
              {fundingGain > 0.2 && (
                <span className="rounded-full bg-[#FAF4E6] px-3.5 py-1 text-sm font-medium text-[#9E7223] tabular-nums">
                  资金充足度 +{fundingGain.toFixed(1)}%
                </span>
              )}
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              <SliderRow
                label="多工作几年"
                valueText={profile.delayRetirementYears === 0 ? '不延后' : `+${profile.delayRetirementYears} 年`}
                min={0}
                max={5}
                value={profile.delayRetirementYears}
                onChange={(v) => updateProfile({ delayRetirementYears: v })}
              />
              <SliderRow
                label="以后涨薪多存"
                valueText={`${profile.saveMoreTomorrowPct}%`}
                min={0}
                max={50}
                step={5}
                value={profile.saveMoreTomorrowPct}
                onChange={(v) => updateProfile({ saveMoreTomorrowPct: v })}
              />
              <SliderRow
                label="每月多攒一点"
                valueText={`+${formatYuan(profile.plannedExtraSavingBoost)}`}
                min={0}
                max={5000}
                step={500}
                value={profile.plannedExtraSavingBoost}
                onChange={(v) => updateProfile({ plannedExtraSavingBoost: v })}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-black/[0.05] pt-4">
              <span
                className={`self-start rounded-full px-3.5 py-1 text-sm font-medium ${
                  summary.depletionAge
                    ? 'bg-[#FEF3EC] text-[#B45309]'
                    : 'bg-[#FAF4E6] text-[#9E7223]'
                }`}
              >
                {summary.depletionAge
                  ? `约 ${summary.depletionAge} 岁吃紧，建议延退或增储`
                  : '全程覆盖，当前节奏很稳'}
              </span>
              <button
                type="button"
                onClick={() => setRoute('invest')}
                className="cursor-pointer shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F] px-6 py-2.5 text-base font-medium text-white hover:bg-[#9E7223] transition-colors"
              >
                看资产配置 <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Divider = () => <div className="h-px w-full bg-black/[0.06]" />;

const SliderRow: React.FC<{
  label: string;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (val: number) => void;
}> = ({ label, valueText, min, max, step = 1, value, onChange }) => (
  <div className="space-y-2.5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <span className="text-base font-medium text-[#1D1D1F]">{label}</span>
      <span className="text-lg font-semibold text-[#9E7223] tabular-nums">{valueText}</span>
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
