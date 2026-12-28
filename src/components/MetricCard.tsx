import React from 'react';

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'default' | 'primary' | 'gold' | 'warn';
  badge?: string;
  icon?: React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  sublabel,
  tone = 'default',
  badge,
  icon,
}) => {
  const toneStyles: Record<NonNullable<MetricCardProps['tone']>, string> = {
    default: 'bg-white border-[#E3DFD4] text-[#1E2926]',
    primary: 'bg-[#E6F0EC] border-[#B8D4C9] text-[#1B4D3E]',
    gold: 'bg-[#FBF3E4] border-[#E8D2A6] text-[#8C5F1C]',
    warn: 'bg-[#FBECE9] border-[#EBC4BB] text-[#9E3E2A]',
  };

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 transition-shadow hover:shadow-sm ${toneStyles[tone]}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[#4A5A55]">{label}</span>
        {icon && <span className="text-[#1B4D3E] opacity-80">{icon}</span>}
        {badge && !icon && (
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#1B4D3E]">
            {badge}
          </span>
        )}
      </div>
      <div className="mt-2 text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums leading-tight">
        {value}
      </div>
      {sublabel && <p className="mt-1.5 text-xs text-[#5B6B65] leading-relaxed">{sublabel}</p>}
    </div>
  );
};
