import React from 'react';
import { Printer, X } from 'lucide-react';
import { usePension } from '../context/PensionContext';
import { formatPct, formatWan, formatYuan } from '../utils/format';

export const ReportModal: React.FC = () => {
  const {
    reportOpen,
    setReportOpen,
    profile,
    summary,
    monteCarlo,
    allocation,
    taxAnalysis,
    decumulation,
    milestone,
    actionChecklist,
    readinessScore,
  } = usePension();

  if (!reportOpen) return null;

  const today = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const stablePct = allocation.recommendedBondPct + allocation.recommendedInflationPct;
  const totalSaved =
    profile.pillar1Balance + profile.pillar2Balance + profile.pillar3Balance + profile.liquidAssets;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm report-backdrop"
      onClick={() => setReportOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        className="report-sheet max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[28px] bg-white p-7 sm:p-10 shadow-[0_24px_70px_rgba(0,0,0,0.2)] border border-black/[0.04] fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.06] pb-5">
          <div>
            <p className="text-sm font-semibold text-[#9E7223] tracking-wide">
              AI养老投顾 · 个人退休规划一页纸
            </p>
            <h2 id="report-modal-title" className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F]">
              {profile.id === 'my_plan' ? '我的专属退休方案' : `${profile.name} · 退休规划摘要`}
            </h2>
            <p className="mt-1.5 text-sm text-[#6E6E73]">
              生成日期：{today} · {profile.planningMode === 'couple' ? '夫妻共同规划（已多预留 4 年长寿缓冲）' : '个人规划'}
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#9E7223] transition-colors"
            >
              <Printer className="h-4 w-4" /> 打印 / 存为 PDF
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="cursor-pointer rounded-full bg-[#F5F5F7] p-2.5 text-[#6E6E73] hover:bg-[#E8E8ED] hover:text-[#1D1D1F]"
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-[#FAF4E6] p-4">
            <div className="text-sm text-[#845D1A]">安心指数</div>
            <div className="mt-1 text-3xl font-bold text-[#9E7223] tabular-nums">{readinessScore}</div>
          </div>
          <div className="rounded-2xl bg-[#F5F5F7] p-4">
            <div className="text-sm text-[#515154]">达成概率</div>
            <div className="mt-1 text-3xl font-bold text-[#1D1D1F] tabular-nums">
              {formatPct(monteCarlo.successRatePct, 0)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#F5F5F7] p-4">
            <div className="text-sm text-[#515154]">当前储蓄进度</div>
            <div className="mt-1 text-2xl font-bold text-[#1D1D1F] tabular-nums">
              {milestone.currentMultiple} 倍年薪
            </div>
            <div className="text-sm text-[#6E6E73]">同龄参考 {milestone.targetMultiple} 倍</div>
          </div>
          <div className="rounded-2xl bg-[#F5F5F7] p-4">
            <div className="text-sm text-[#515154]">预计每月可持续领</div>
            <div className="mt-1 text-2xl font-bold text-[#1D1D1F] tabular-nums">
              {formatYuan(decumulation.paycheck.totalMonthly)}
            </div>
            <div className="text-sm text-[#6E6E73]">{summary.effectiveRetireAge} 岁起领</div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 text-base">
          <div className="rounded-2xl border border-black/[0.06] p-5 space-y-2.5">
            <h3 className="text-lg font-semibold text-[#1D1D1F]">一、三支柱与家庭资产</h3>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">基本养老金账户</span>
              <span className="font-medium tabular-nums shrink-0">{formatWan(profile.pillar1Balance)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">企业 / 职业年金</span>
              <span className="font-medium tabular-nums shrink-0">{formatWan(profile.pillar2Balance)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">个人养老金（省税 {formatYuan(taxAnalysis.annualTaxSaved)}）</span>
              <span className="font-medium tabular-nums shrink-0">{formatWan(profile.pillar3Balance)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">日常金融积蓄</span>
              <span className="font-medium tabular-nums shrink-0">{formatWan(profile.liquidAssets)}</span>
            </div>
            <div className="flex justify-between border-t border-black/[0.06] pt-2.5 font-semibold">
              <span>合计</span>
              <span className="text-[#9E7223] tabular-nums">{formatWan(totalSaved)}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-black/[0.06] p-5 space-y-2.5">
            <h3 className="text-lg font-semibold text-[#1D1D1F]">二、专属配比与退休工资单</h3>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">建议资产比例</span>
              <span className="font-medium tabular-nums text-right">
                成长 {allocation.recommendedEquityPct}% / 稳健 {stablePct}% / 活钱 {allocation.recommendedCashPct}%
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">基本养老金月领</span>
              <span className="font-medium tabular-nums shrink-0">{formatYuan(decumulation.paycheck.pillar1Monthly)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">终身年金月领（模拟）</span>
              <span className="font-medium tabular-nums shrink-0">{formatYuan(decumulation.paycheck.annuityMonthly)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#515154]">账户自动划转（模拟）</span>
              <span className="font-medium tabular-nums shrink-0">{formatYuan(decumulation.paycheck.autoDrawdownMonthly)}</span>
            </div>
            <div className="flex justify-between border-t border-black/[0.06] pt-2.5 font-semibold">
              <span>固定月领覆盖刚需</span>
              <span className="text-[#9E7223] tabular-nums">{decumulation.paycheck.essentialCoveragePct}%</span>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-black/[0.06] p-5 space-y-3">
          <h3 className="text-lg font-semibold text-[#1D1D1F]">三、三类账户怎么放更划算</h3>
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            {allocation.assetLocationTips.map((tip) => (
              <div key={tip.account} className="rounded-xl bg-[#F5F5F7] p-4">
                <div className="font-semibold text-[#1D1D1F]">{tip.account}</div>
                <div className="mt-1.5 text-[#9E7223] font-medium leading-relaxed">{tip.recommendedAsset}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-[#FAF4E6]/75 border border-[#EBD8AE] p-5 space-y-3">
          <h3 className="text-lg font-semibold text-[#1D1D1F]">四、接下来最值得先做的 3 件事</h3>
          <div className="space-y-2.5 text-sm">
            {actionChecklist.map((item, idx) => (
              <div key={item.id} className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <span className="text-[#1D1D1F] leading-relaxed">
                  <strong className="text-[#9E7223] mr-1.5">{idx + 1}.</strong>
                  <strong>{item.title}：</strong>
                  {item.detail}
                </span>
                <span className="shrink-0 self-start rounded-full bg-white px-3 py-1 text-sm font-medium text-[#9E7223]">
                  {item.impactLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-5 text-sm text-[#6E6E73] leading-relaxed">
          温馨提示：以上测算基于您当前填写的数据与常规假设在本地生成，仅供个人退休规划参考，不构成正式投资、税务或法律建议。数据不会上传服务器。
        </p>
      </div>
    </div>
  );
};
