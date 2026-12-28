import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { usePension } from '../context/PensionContext';
import { LIFE_EVENT_TEMPLATES } from '../data/education';
import { PRODUCT_CATEGORIES, PRODUCT_POOL } from '../data/presets';
import { buildFeeDragSeries } from '../engine/allocation';
import { formatPct, formatWan, formatYuan } from '../utils/format';

export const InvestPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    allocation,
    taxAnalysis,
    glideStyle,
    setGlideStyle,
    elderMode,
    rebalanceLogs,
    addRebalanceLog,
    setRoute,
  } = usePension();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [onlyPillar3, setOnlyPillar3] = useState(false);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [careTab, setCareTab] = useState<'drift' | 'events'>('drift');
  const [marketShift, setMarketShift] = useState<'none' | 'bull' | 'bear'>('bull');
  const [toast, setToast] = useState<string | null>(null);

  const axisFont = elderMode ? 15 : 13;
  const stableBondPct = allocation.recommendedBondPct + allocation.recommendedInflationPct;
  const cashPct = allocation.recommendedCashPct;

  const glideData = allocation.glidePath.map((p) => ({
    age: p.age,
    推荐方案: glideStyle === 'estrada_u' ? p.estradaUEquityPct : p.personalizedEquityPct,
    常规按年龄: p.traditionalEquityPct,
  }));

  const currentMarkerAge = glideData.reduce((best, p) =>
    Math.abs(p.age - profile.age) < Math.abs(best.age - profile.age) ? p : best
  ).age;

  const feeDrag = useMemo(
    () =>
      buildFeeDragSeries(
        Math.max(100000, profile.liquidAssets + profile.pillar3Balance),
        Math.max(12000, profile.extraMonthlySaving * 12 + profile.pillar3AnnualContrib),
        30,
        6.2,
        0.25,
        1.25
      ),
    [profile.liquidAssets, profile.pillar3Balance, profile.extraMonthlySaving, profile.pillar3AnnualContrib]
  );

  const feeData = feeDrag.series
    .filter((s) => s.year % 2 === 0 || s.year === 30)
    .map((s) => ({
      year: `${s.year}年`,
      低费率: Math.round((s.lowFeeWealth / 10000) * 10) / 10,
      高费率: Math.round((s.highFeeWealth / 10000) * 10) / 10,
    }));

  const products = useMemo(() => {
    return PRODUCT_POOL.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (onlyPillar3 && !p.isPillar3Eligible) return false;
      return true;
    });
  }, [categoryFilter, onlyPillar3]);

  const displayedProducts =
    categoryFilter === 'all' && !onlyPillar3 && !showAllProducts
      ? products.slice(0, 6)
      : products;

  const weights = useMemo(() => {
    const raw = allocation.defaultTargetWeights.map((w) => {
      let mult = 1;
      if (marketShift === 'bull') mult = w.key === 'cn_equity' || w.key === 'global_equity' ? 1.24 : 0.96;
      if (marketShift === 'bear') mult = w.key === 'cn_equity' || w.key === 'global_equity' ? 0.78 : 1.08;
      return { ...w, rawVal: w.targetPct * mult };
    });
    const sum = raw.reduce((a, b) => a + b.rawVal, 0) || 100;
    return raw.map((r) => {
      const currentPct = Math.round((r.rawVal / sum) * 1000) / 10;
      const driftPct = Math.round((currentPct - r.targetPct) * 10) / 10;
      return { ...r, currentPct, driftPct };
    });
  }, [allocation.defaultTargetWeights, marketShift]);

  const maxDrift = Math.max(...weights.map((w) => Math.abs(w.driftPct)));
  const needAdjust = maxDrift >= 5;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  return (
    <div className="fade-up mx-auto max-w-[1220px] px-5 sm:px-6 pt-12 sm:pt-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#1D1D1F] leading-tight">
            为你量身匹配的配比
          </h1>
          <p className="mt-2.5 text-lg text-[#515154]">
            综合工作稳定度、房子占比和心态偏好，配得稳，才拿得久。
          </p>
        </div>
        {toast && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#9E7223] px-5 py-2.5 text-sm font-medium text-white shadow-sm">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </div>
        )}
      </div>

      {/* 主卡：专属比例条 + 随年龄自动变稳曲线 */}
      <section className="apple-card p-7 sm:p-10 space-y-8">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#6E6E73]">当前建议配比</p>
              <p className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-[#1D1D1F]">
                {allocation.recommendedEquityPct}% 成长 · {stableBondPct + cashPct}% 稳健
              </p>
            </div>

            <div className="space-y-3.5">
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#F2F2F7] gap-0.5">
                <div
                  className="bg-[#9E7223] transition-all duration-500 rounded-l-full"
                  style={{ width: `${allocation.recommendedEquityPct}%` }}
                />
                <div
                  className="bg-[#C99A42] transition-all duration-500"
                  style={{ width: `${stableBondPct}%` }}
                />
                <div
                  className="bg-[#E5CE9A] transition-all duration-500 rounded-r-full"
                  style={{ width: `${cashPct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-base text-[#515154]">
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#9E7223]" />
                  成长权益 <strong className="text-[#1D1D1F] tabular-nums">{allocation.recommendedEquityPct}%</strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#C99A42]" />
                  稳健债券 <strong className="text-[#1D1D1F] tabular-nums">{stableBondPct}%</strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#E5CE9A]" />
                  应急活钱 <strong className="text-[#1D1D1F] tabular-nums">{cashPct}%</strong>
                </span>
              </div>
            </div>

            <div className="space-y-3 border-t border-black/[0.06] pt-5">
              <p className="text-sm font-medium text-[#6E6E73]">配比微调依据</p>
              <div className="flex flex-wrap gap-2">
                {allocation.adjustments.map((adj) => (
                  <span
                    key={adj.factor}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium tabular-nums ${
                      adj.deltaPct > 0
                        ? 'bg-[#FAF4E6] text-[#9E7223]'
                        : 'bg-[#F5F5F7] text-[#515154]'
                    }`}
                  >
                    {adj.factor} {adj.deltaPct > 0 ? `+${adj.deltaPct}%` : `${adj.deltaPct}%`}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-base font-medium text-[#1D1D1F]">随年龄自动变稳轨迹</span>
              <button
                type="button"
                onClick={() => setGlideStyle(glideStyle === 'classic' ? 'estrada_u' : 'classic')}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${
                  glideStyle === 'estrada_u'
                    ? 'bg-[#9E7223] text-white'
                    : 'bg-[#F5F5F7] text-[#515154] hover:text-[#1D1D1F]'
                }`}
              >
                {glideStyle === 'estrada_u' ? '已开启：临退休加强保护' : '开启临退休加强保护'}
              </button>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={glideData} margin={{ top: 28, right: 16, left: -8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#EBEBEF" strokeDasharray="3 3" />
                  <XAxis dataKey="age" tick={{ fontSize: axisFont, fill: '#6E6E73' }} tickFormatter={(v) => `${v}岁`} axisLine={false} tickLine={false} />
                  <YAxis domain={[10, 90]} tick={{ fontSize: axisFont, fill: '#6E6E73' }} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number) => `${v}%`}
                    labelFormatter={(v) => `${v}岁`}
                    contentStyle={{
                      borderRadius: 14,
                      border: '1px solid rgba(0,0,0,0.06)',
                      boxShadow: '0 8px 28px rgba(0,0,0,0.08)',
                      fontSize: 14,
                    }}
                  />
                  <ReferenceLine
                    x={currentMarkerAge}
                    stroke="#9E7223"
                    strokeDasharray="4 4"
                    label={{ value: '现在', position: 'top', fill: '#9E7223', fontSize: axisFont, offset: 6 }}
                  />
                  <Line type="monotone" dataKey="常规按年龄" stroke="#C7C7CC" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                  <Line type="monotone" dataKey="推荐方案" stroke="#9E7223" strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* 三类账户怎么放最划算 + 科学规划多留下的价值 */}
      <section className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          {allocation.assetLocationTips.map((tip) => (
            <div key={tip.account} className="apple-card p-6 space-y-1.5">
              <p className="text-sm font-medium text-[#6E6E73]">{tip.account}</p>
              <h3 className="text-lg font-semibold text-[#9E7223] leading-snug">
                {tip.recommendedAsset}
              </h3>
            </div>
          ))}
        </div>

        <div className="apple-card p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-gradient-to-r from-[#FFFFFF] via-[#FFFFFF] to-[#FAF4E6]">
          <h3 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">
            长期好习惯 · 预计多留
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8 shrink-0">
            <div>
              <div className="text-sm text-[#6E6E73]">省税复利</div>
              <div className="mt-0.5 text-2xl font-bold text-[#9E7223] tabular-nums">
                +{formatWan(Math.max(0, taxAnalysis.netTaxAdvantage), 1)}
              </div>
            </div>
            <div>
              <div className="text-sm text-[#6E6E73]">低费率30年</div>
              <div className="mt-0.5 text-2xl font-bold text-[#9E7223] tabular-nums">
                +{formatWan(feeDrag.totalFeeLostYuan, 0)}
              </div>
            </div>
            <div>
              <div className="text-sm text-[#6E6E73]">稳住心态</div>
              <div className="mt-0.5 text-2xl font-bold text-[#1D1D1F]">少踩坑</div>
            </div>
          </div>
        </div>
      </section>

      {/* 双列亮点卡：省税 + 低费率 */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="apple-card p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-[#9E7223]">个人养老金</p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
              今年大约能省下{' '}
              <span className="text-[#9E7223] tabular-nums">{formatYuan(taxAnalysis.annualTaxSaved)}</span> 税
            </h2>
            <p className="mt-2.5 text-base text-[#515154] leading-relaxed">
              {taxAnalysis.adviceSummary}
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap justify-between gap-2 text-base">
              <span className="text-[#515154]">每年存入金额</span>
              <strong className="text-[#1D1D1F] tabular-nums">{formatYuan(profile.pillar3AnnualContrib)}</strong>
            </div>
            <input
              type="range"
              min={0}
              max={12000}
              step={1000}
              value={profile.pillar3AnnualContrib}
              onChange={(e) => updateProfile({ pillar3AnnualContrib: Number(e.target.value) })}
              className="apple-slider"
            />
            <div className="flex flex-wrap justify-between gap-2 text-sm text-[#6E6E73] pt-1">
              <span>当前估算税率约 {Math.round(taxAnalysis.marginalTaxRate * 100)}%</span>
              <span>退休累计多留约 {formatWan(taxAnalysis.netTaxAdvantage)}</span>
            </div>
          </div>
        </div>

        <div className="apple-card p-8 space-y-5">
          <div>
            <p className="text-sm font-medium text-[#9E7223]">少交费就是多赚钱</p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
              30 年多留{' '}
              <span className="text-[#9E7223] tabular-nums">{formatWan(feeDrag.totalFeeLostYuan)}</span>
            </h2>
            <p className="mt-1.5 text-base text-[#515154]">
              同样回报下，0.25% 低费率比 1.25% 传统高费率多拿 {formatPct(feeDrag.erosionPct)}。
            </p>
          </div>
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={feeData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="lowFeeGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C99A42" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#C99A42" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#EBEBEF" strokeDasharray="3 3" />
                <XAxis dataKey="year" minTickGap={22} tick={{ fontSize: axisFont, fill: '#6E6E73' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: axisFont, fill: '#6E6E73' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => `${v} 万元`}
                  contentStyle={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.06)', fontSize: 14 }}
                />
                <Area type="monotone" dataKey="低费率" stroke="#9E7223" strokeWidth={2.4} fill="url(#lowFeeGold)" />
                <Area type="monotone" dataKey="高费率" stroke="#C7C7CC" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 国内可用全品类养老金融产品 */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F]">
              国内可用养老金融产品全景
            </h2>
            <p className="mt-1.5 text-base text-[#515154]">
              覆盖国内 {PRODUCT_POOL.length} 类养老金融工具，零佣金中立展示。
            </p>
          </div>
          <label className="cursor-pointer self-start shrink-0 whitespace-nowrap inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium text-[#1D1D1F] shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
            <input
              type="checkbox"
              checked={onlyPillar3}
              onChange={(e) => setOnlyPillar3(e.target.checked)}
              className="accent-[#9E7223] h-4 w-4 shrink-0"
            />
            只看个人养老金可买
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRODUCT_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            const count =
              cat.id === 'all'
                ? PRODUCT_POOL.filter((p) => !onlyPillar3 || p.isPillar3Eligible).length
                : PRODUCT_POOL.filter(
                    (p) => p.category === cat.id && (!onlyPillar3 || p.isPillar3Eligible)
                  ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#1D1D1F] text-white'
                    : 'bg-white text-[#515154] hover:text-[#1D1D1F] shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
                }`}
              >
                {cat.label}
                <span className={`ml-1.5 tabular-nums ${active ? 'text-white/75' : 'text-[#6E6E73]'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {products.length === 0 ? (
          <div className="apple-card p-10 text-center text-base text-[#6E6E73]">
            该分类下暂无可抵税产品，请切换其他分类。
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {displayedProducts.map((p) => (
                <div key={p.id} className="apple-card p-6 flex flex-col justify-between gap-3.5">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-[#FAF4E6] px-3 py-1 text-sm font-medium text-[#9E7223]">
                          {p.categoryLabel}
                        </span>
                        {p.isPillar3Eligible && (
                          <span className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-sm font-medium text-[#515154]">
                            可抵税
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-[#1D1D1F] tabular-nums">
                        {p.annualFeePct === 0 ? '0费用' : `${p.annualFeePct.toFixed(2)}%/年`}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-[#1D1D1F] leading-snug">
                      {p.name}
                    </h3>
                    <p className="mt-1.5 text-base text-[#515154] leading-relaxed">
                      {p.roleDescription}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-3 text-sm text-[#6E6E73]">
                    <span>波动：{p.expectedVolatility}</span>
                    <span>{p.transparencyNote}</span>
                  </div>
                </div>
              ))}
            </div>
            {categoryFilter === 'all' && !onlyPillar3 && products.length > 6 && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setShowAllProducts((v) => !v)}
                  className="cursor-pointer rounded-full bg-white px-6 py-2.5 text-sm font-medium text-[#1D1D1F] shadow-[0_2px_8px_rgba(0,0,0,0.05)] hover:bg-[#FAF4E6] hover:text-[#9E7223] transition-colors"
                >
                  {showAllProducts ? '收起部分产品' : `展开全部 ${products.length} 类产品`}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 省心守护 */}
      <section className="apple-card p-7 sm:p-9 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">长期省心守护</h2>
            <p className="mt-1 text-base text-[#515154]">
              平时不用盯盘，偏离超过 5% 或生活有大变化时再来点一下。
            </p>
          </div>
          <div className="inline-flex rounded-full bg-[#F5F5F7] p-1 self-start">
            <button
              type="button"
              onClick={() => setCareTab('drift')}
              className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium transition-all ${
                careTab === 'drift' ? 'bg-white text-[#1D1D1F] shadow-sm' : 'text-[#515154]'
              }`}
            >
              仓位偏离检查
            </button>
            <button
              type="button"
              onClick={() => setCareTab('events')}
              className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium transition-all ${
                careTab === 'events' ? 'bg-white text-[#1D1D1F] shadow-sm' : 'text-[#515154]'
              }`}
            >
              生活有变化
            </button>
          </div>
        </div>

        {careTab === 'drift' ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'bull', label: '模拟大涨' },
                  { id: 'bear', label: '模拟大跌' },
                  { id: 'none', label: '已均衡' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setMarketShift(b.id as 'none' | 'bull' | 'bear')}
                    className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-all ${
                      marketShift === b.id ? 'bg-[#1D1D1F] text-white' : 'bg-[#F5F5F7] text-[#515154]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  addRebalanceLog({
                    triggerType: 'drift',
                    title: needAdjust ? '已确认调回均衡比例' : '例行检查正常',
                    detail: `最大偏离 ${maxDrift.toFixed(1)}%，优先用新增定投慢慢补齐低配部分。`,
                    maxDriftPct: maxDrift,
                    actionSummary: '记录已保存。',
                    authorizedBy: profile.name,
                  });
                  setMarketShift('none');
                  showToast('已记录此次调整');
                }}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-[#9E7223] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#845D1A]"
              >
                <RefreshCw className="h-4 w-4" />
                {needAdjust ? `最大偏离 ${maxDrift.toFixed(1)}% · 一键纠偏` : '已均衡 · 记录检查'}
              </button>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
              {weights.map((w) => (
                <div key={w.key} className="rounded-2xl bg-[#F5F5F7] p-4 space-y-1">
                  <div className="text-sm text-[#515154]">{w.label}</div>
                  <div className="text-2xl font-semibold tabular-nums text-[#1D1D1F]">
                    {w.currentPct.toFixed(1)}%
                  </div>
                  <div
                    className={`text-sm font-medium tabular-nums ${
                      Math.abs(w.driftPct) >= 5 ? 'text-[#B91C1C]' : 'text-[#9E7223]'
                    }`}
                  >
                    目标 {w.targetPct}% ({w.driftPct >= 0 ? `+${w.driftPct.toFixed(1)}` : w.driftPct.toFixed(1)}%)
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LIFE_EVENT_TEMPLATES.map((evt) => (
              <button
                key={evt.id}
                type="button"
                onClick={() => {
                  updateProfile(evt.apply(profile));
                  addRebalanceLog({
                    triggerType: 'life_event',
                    title: `生活更新：${evt.title}`,
                    detail: evt.impactSummary,
                    maxDriftPct: 0,
                    actionSummary: '全站测算已同步刷新。',
                    authorizedBy: profile.name,
                  });
                  showToast(`已更新「${evt.title}」`);
                }}
                className="cursor-pointer text-left rounded-2xl bg-[#F5F5F7] hover:bg-[#FAF4E6] p-5 transition-colors space-y-1.5"
              >
                <div className="text-base font-semibold text-[#1D1D1F]">{evt.title}</div>
                <p className="text-sm text-[#515154] leading-relaxed">{evt.shortDesc}</p>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-4 text-sm text-[#6E6E73]">
          <span>最近记录：{rebalanceLogs[0]?.title}（{rebalanceLogs[0]?.timestamp}）· 共 {rebalanceLogs.length} 条</span>
          <button
            type="button"
            onClick={() => setRoute('retire')}
            className="cursor-pointer inline-flex items-center gap-1.5 font-medium text-[#9E7223] hover:underline"
          >
            去看看退休后怎么领钱 <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
