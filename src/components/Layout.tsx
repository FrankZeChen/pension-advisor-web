import React, { useState } from 'react';
import { Menu, Sparkles, X } from 'lucide-react';
import { usePension } from '../context/PensionContext';
import type { NavRoute } from '../types/pension';
import { AiDrawer } from './AiDrawer';
import { FiduciaryModal } from './FiduciaryModal';
import { ReportModal } from './ReportModal';

const NAV_ITEMS: { id: NavRoute; label: string }[] = [
  { id: 'overview', label: '总览' },
  { id: 'plan', label: '定制规划' },
  { id: 'invest', label: '资产配置' },
  { id: 'retire', label: '退休领取' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    replayPrologue,
    elderMode,
    setElderMode,
    setFiduciaryOpen,
    setAiDrawerOpen,
  } = usePension();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F7] text-[#1D1D1F]">
      {/* 苹果毛玻璃导航栏 */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="mx-auto max-w-[1220px] px-5 sm:px-6 min-h-[64px] py-2 flex items-center justify-between gap-4">
          {/* 极简流金品牌标志 */}
          <button
            type="button"
            onClick={() => setRoute('overview')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" className="shrink-0">
              <defs>
                <linearGradient id="goldBrand" x1="0" y1="0" x2="24" y2="24">
                  <stop offset="0%" stopColor="#DFBA6A" />
                  <stop offset="55%" stopColor="#B88933" />
                  <stop offset="100%" stopColor="#8F651D" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="11" fill="url(#goldBrand)" />
              <path
                d="M12 6.2L13.6 10.4L17.8 12L13.6 13.6L12 17.8L10.4 13.6L6.2 12L10.4 10.4L12 6.2Z"
                fill="white"
              />
            </svg>
            <span className="text-lg font-semibold tracking-tight text-[#1D1D1F] whitespace-nowrap">
              AI养老投顾
            </span>
          </button>

          {/* 中央极简 4 入口导航 */}
          <nav className="hidden md:flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-[0.95rem] font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#1D1D1F] text-white'
                      : 'text-[#515154] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* 右侧：重温推演 + 大字版开关 */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={replayPrologue}
              className="cursor-pointer hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#FAF4E6] text-[#9E7223] hover:bg-[#F3E5C2] px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              人生推演
            </button>
            <button
              type="button"
              onClick={() => setElderMode(!elderMode)}
              className={`cursor-pointer hidden sm:inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                elderMode
                  ? 'bg-[#9E7223] text-white shadow-sm'
                  : 'bg-black/[0.05] text-[#515154] hover:text-[#1D1D1F] hover:bg-black/[0.09]'
              }`}
            >
              {elderMode ? '大字版已开' : '大字版'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex items-center justify-center rounded-full bg-black/[0.05] p-2.5 text-[#1D1D1F]"
              aria-label="打开菜单"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* 移动端菜单 */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-black/[0.06] bg-white px-5 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setRoute(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-full px-4 py-2.5 text-base font-medium ${
                    route === item.id ? 'bg-[#1D1D1F] text-white' : 'bg-[#F5F5F7] text-[#1D1D1F]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  replayPrologue();
                  setMobileMenuOpen(false);
                }}
                className="rounded-full bg-[#FAF4E6] py-2.5 text-sm font-medium text-[#9E7223]"
              >
                人生推演
              </button>
              <button
                type="button"
                onClick={() => {
                  setElderMode(!elderMode);
                  setMobileMenuOpen(false);
                }}
                className="rounded-full bg-[#F5F5F7] py-2.5 text-sm font-medium text-[#1D1D1F]"
              >
                {elderMode ? '关闭大字版' : '开启大字版'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 主体内容区 */}
      <main className="flex-1">{children}</main>

      {/* 极简苹果页脚 */}
      <footer className="border-t border-black/[0.06] bg-[#F5F5F7] py-9 pb-28 sm:pb-9 mt-16">
        <div className="mx-auto max-w-[1220px] px-5 sm:px-6 sm:pr-52 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[#6E6E73]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="font-medium text-[#515154]">AI养老投顾</span>
            <button
              type="button"
              onClick={() => setFiduciaryOpen(true)}
              className="cursor-pointer hover:text-[#1D1D1F] transition-colors underline underline-offset-4 decoration-black/20"
            >
              安心承诺与隐私说明
            </button>
          </div>
          <span>数据仅在本地测算，不上传服务器，仅供参考。</span>
        </div>
      </footer>

      {/* 右下角悬浮深墨毛玻璃胶囊按钮 */}
      <button
        type="button"
        onClick={() => setAiDrawerOpen(true)}
        className="cursor-pointer fixed bottom-5 right-5 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F]/92 backdrop-blur-md px-4 py-2.5 text-sm font-medium text-white shadow-[0_10px_28px_rgba(0,0,0,0.2)] hover:bg-[#9E7223] hover:scale-[1.03] transition-all whitespace-nowrap"
      >
        <Sparkles className="h-4 w-4 text-[#F3D999]" />
        <span>问问 AI 顾问</span>
      </button>

      <FiduciaryModal />
      <ReportModal />
      <AiDrawer />
    </div>
  );
};
