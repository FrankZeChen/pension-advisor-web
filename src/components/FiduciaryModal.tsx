import React from 'react';
import { ShieldCheck, Lock, HeartHandshake, X } from 'lucide-react';
import { usePension } from '../context/PensionContext';

export const FiduciaryModal: React.FC = () => {
  const { fiduciaryOpen, setFiduciaryOpen } = usePension();
  if (!fiduciaryOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm"
      onClick={() => setFiduciaryOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="promise-modal-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-white p-7 sm:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.16)] border border-black/[0.04] fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="promise-modal-title" className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
              AI养老投顾 · 安心承诺
            </h2>
            <p className="mt-1.5 text-base text-[#6E6E73]">简单、透明，始终站在您这边。</p>
          </div>
          <button
            type="button"
            onClick={() => setFiduciaryOpen(false)}
            className="cursor-pointer rounded-full bg-[#F5F5F7] p-2.5 text-[#6E6E73] hover:bg-[#E8E8ED] hover:text-[#1D1D1F] transition-colors"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div className="flex gap-4 rounded-2xl bg-[#F5F5F7] p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FAF4E6] text-[#9E7223]">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1D1D1F]">中立客观，零销售佣金</h3>
              <p className="mt-1 text-sm text-[#515154] leading-relaxed">
                全面呈现国内可用的低费率养老工具与透明费用，不推销高佣金产品，不收取任何返佣。
              </p>
            </div>
          </div>

          <div className="flex gap-4 rounded-2xl bg-[#F5F5F7] p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FAF4E6] text-[#9E7223]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1D1D1F]">所有决定，始终由您掌控</h3>
              <p className="mt-1 text-sm text-[#515154] leading-relaxed">
                每一项调仓建议与资金安排都会给出清楚理由和留痕记录，重大变化均需您本人确认。
              </p>
            </div>
          </div>

          <div className="flex gap-4 rounded-2xl bg-[#F5F5F7] p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FAF4E6] text-[#9E7223]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1D1D1F]">隐私留在本机，不上传云端</h3>
              <p className="mt-1 text-sm text-[#515154] leading-relaxed">
                您填写的收入、房产和积蓄仅保存在当前浏览器本地，测算实时完成，不向第三方泄露。
              </p>
            </div>
          </div>
        </div>

        <p className="mt-5 text-sm text-[#6E6E73] leading-relaxed">
          温馨提示：本站测算基于您输入的数据与常规假设，仅供个人退休规划参考，不构成正式投资、税务或法律建议。
        </p>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setFiduciaryOpen(false)}
            className="cursor-pointer rounded-full bg-[#1D1D1F] px-7 py-3 text-base font-medium text-white hover:bg-[#9E7223] transition-colors"
          >
            好的，知道了
          </button>
        </div>
      </div>
    </div>
  );
};
