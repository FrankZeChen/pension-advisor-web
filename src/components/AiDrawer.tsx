import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Sparkles, X } from 'lucide-react';
import { usePension } from '../context/PensionContext';

const QUICK_PROMPTS = [
  '我的养老金够不够？',
  '今年存个人养老金省多少税？',
  '房子占比高怎么配？',
  '市场跌了我有点慌',
  '退休后怎么领钱更划算？',
];

function renderRichText(text: string) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={i} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold text-[#9E7223]">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    );
  });
}

export const AiDrawer: React.FC = () => {
  const { aiDrawerOpen, setAiDrawerOpen, chatMessages, sendAdvisorMessage, profile } = usePension();
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (aiDrawerOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, aiDrawerOpen]);

  if (!aiDrawerOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendAdvisorMessage(input);
    setInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[2px]"
      onClick={() => setAiDrawerOpen(false)}
    >
      <aside
        className="flex h-full w-full max-w-[460px] flex-col bg-white/95 backdrop-blur-xl shadow-[-16px_0_48px_rgba(0,0,0,0.1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#DFBA6A] to-[#9E7223] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1D1D1F]">AI养老顾问</h3>
              <p className="text-sm text-[#6E6E73]">
                {profile.id === 'my_plan' ? '已同步您的最新测算数据' : `当前参考：${profile.name}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAiDrawerOpen(false)}
            className="cursor-pointer rounded-full bg-[#F5F5F7] p-2.5 text-[#6E6E73] hover:bg-[#E8E8ED] hover:text-[#1D1D1F] transition-colors"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-[20px] px-4 py-3.5 text-base ${
                  msg.role === 'user'
                    ? 'bg-[#1D1D1F] text-white rounded-br-md'
                    : 'bg-[#F5F5F7] text-[#1D1D1F] rounded-bl-md'
                }`}
              >
                <div className="space-y-1">
                  {msg.role === 'user' ? msg.content : renderRichText(msg.content)}
                </div>
                {msg.dataAnchors && msg.dataAnchors.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-black/[0.06] pt-2.5">
                    {msg.dataAnchors.map((anc) => (
                      <span
                        key={anc.label}
                        className="rounded-full bg-white px-3 py-1 text-sm text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.05)] tabular-nums"
                      >
                        <span className="text-[#6E6E73]">{anc.label} </span>
                        <strong className="font-semibold text-[#9E7223]">{anc.value}</strong>
                      </span>
                    ))}
                  </div>
                )}
                {msg.supervisionNote && (
                  <p className="mt-2.5 text-sm text-[#6E6E73]">{msg.supervisionNote}</p>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="border-t border-black/[0.06] bg-white px-4 py-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendAdvisorMessage(q)}
                className="cursor-pointer rounded-full bg-[#F5F5F7] px-3.5 py-2 text-sm text-[#1D1D1F] hover:bg-[#FAF4E6] hover:text-[#9E7223] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="输入您想问的…"
              className="w-full rounded-full bg-[#F5F5F7] py-3.5 pl-5 pr-14 text-base text-[#1D1D1F] placeholder:text-[#6E6E73] focus:bg-[#EBEBEF] focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="cursor-pointer absolute right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#1D1D1F] text-white hover:bg-[#9E7223] transition-colors"
              aria-label="发送"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
};
