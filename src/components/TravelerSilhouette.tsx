import React from 'react';
import type { LifePathId } from '../types/pension';

export interface TravelerSilhouetteProps {
  age: number;
  daylightPhase: number;
  pathId: LifePathId;
  walking?: boolean;
  rainy?: boolean;
  scale?: number;
  className?: string;
}

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t);
}

function lerpRGB(a: [number, number, number], b: [number, number, number], t: number): string {
  const k = clamp(t);
  return `rgb(${Math.round(lerp(a[0], b[0], k))}, ${Math.round(lerp(a[1], b[1], k))}, ${Math.round(lerp(a[2], b[2], k))})`;
}

/**
 * 大师级写实动画比例（约 1:7.5 头身）· 100% 无性别行者背影：
 * 告别大头Q版与粗描边，采用自然肩颈曲线、多层折光亚麻披风、随风飘动的赤陶长围巾与低饱和逆光轮廓；
 * 65 岁起手持纤细木杖与暖光提灯（光芒轻柔反射到披风侧缘）；家族守护模式并肩同行第二位纤细中性旅人。
 */
export const TravelerSilhouette: React.FC<TravelerSilhouetteProps> = ({
  age,
  daylightPhase,
  pathId,
  walking = false,
  rainy = false,
  scale = 1,
  className = '',
}) => {
  const p = clamp(daylightPhase);
  const sunsetT = clamp(1 - Math.abs(p - 0.74) / 0.22);
  const nightT = clamp((p - 0.76) / 0.2);

  // 电影光影阶（无生硬黑色描边，全靠冷暖受光面塑形）
  const cloakLit = rainy
    ? '#8D9BA6'
    : nightT > 0.2
      ? lerpRGB([236, 224, 202], [116, 134, 168], nightT)
      : lerpRGB([236, 226, 206], [248, 200, 152], sunsetT);
  const cloakMid = rainy
    ? '#5C6975'
    : nightT > 0.2
      ? lerpRGB([176, 164, 146], [56, 70, 102], nightT)
      : lerpRGB([184, 172, 150], [186, 128, 98], sunsetT);
  const cloakDeep = rainy
    ? '#2E3742'
    : nightT > 0.2
      ? lerpRGB([96, 86, 76], [24, 32, 54], nightT)
      : lerpRGB([102, 92, 78], [94, 58, 48], sunsetT);

  const rimColor = rainy
    ? 'rgba(220,232,242,0.55)'
    : nightT > 0.35
      ? 'rgba(255,222,158,0.62)'
      : sunsetT > 0.25
        ? 'rgba(255,232,188,0.88)'
        : 'rgba(255,252,238,0.82)';

  const scarfLit = rainy ? '#9A6C5E' : sunsetT > 0.2 ? '#F29D62' : '#DF7F52';
  const scarfDark = rainy ? '#583A33' : nightT > 0.3 ? '#6E3224' : '#9E472A';
  const bootColor = rainy ? '#262C33' : nightT > 0.3 ? '#1C1E28' : '#332820';

  const hasStaff = age >= 65;
  const isGuardian = pathId === 'guardian';
  const isFreedom = pathId === 'freedom';

  // 自然身高成长（幼年 0.72 -> 成年 1.0）
  const bodyScale = age < 18 ? lerp(0.72, 0.99, Math.max(0, age) / 18) : 1;
  const uid = `cin_${pathId}_${rainy ? 'r' : 's'}`;

  return (
    <svg
      width={Math.round(220 * scale)}
      height={Math.round(310 * scale)}
      viewBox="0 0 220 310"
      fill="none"
      className={`select-none overflow-visible ${className}`}
      aria-label="无性别行者背影"
    >
      <defs>
        <linearGradient id={`${uid}_cloak`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={cloakLit} />
          <stop offset="44%" stopColor={cloakMid} />
          <stop offset="100%" stopColor={cloakDeep} />
        </linearGradient>
        <linearGradient id={`${uid}_scarf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={scarfLit} />
          <stop offset="100%" stopColor={scarfDark} />
        </linearGradient>
        <linearGradient id={`${uid}_satchel`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={rainy ? '#594F46' : '#7D5C40'} />
          <stop offset="100%" stopColor={rainy ? '#2D2823' : '#3B281B'} />
        </linearGradient>
        <radialGradient id={`${uid}_ao`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0E1410" stopOpacity={nightT > 0.4 ? 0.62 : 0.42} />
          <stop offset="100%" stopColor="#0E1410" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}_lantern`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7CC" stopOpacity="0.96" />
          <stop offset="32%" stopColor="#F8BC54" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#F8BC54" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 地面柔和接触阴影（Ambient Occlusion） */}
      <ellipse cx="110" cy="292" rx="44" ry="8" fill={`url(#${uid}_ao)`} />

      {/* 家族守护模式：并肩同行的纤细无性别旅人（同比例柔和配色） */}
      {isGuardian && (
        <g
          transform="translate(152 292) scale(0.86) translate(-110 -292)"
          className={walking ? 'traveler-walk' : ''}
          opacity="0.95"
        >
          <path d="M97 220 L107 220 L105 284 L99 284 Z" fill={bootColor} />
          <path d="M113 220 L123 220 L121 284 L115 284 Z" fill={bootColor} />
          <path
            d="M94 94 C78 106 70 144 68 232 C92 239 128 239 152 232 C150 144 142 106 126 94 C118 98 102 98 94 94 Z"
            fill={rainy ? '#546460' : nightT > 0.35 ? '#2C4042' : '#587464'}
          />
          <path
            d="M94 96 C80 108 73 144 71 226"
            stroke={rimColor}
            strokeWidth="1.4"
            strokeOpacity="0.55"
            fill="none"
          />
          <path
            d="M96 86 C95 66 102 58 110 58 C118 58 125 66 124 86 C122 95 116 97 110 97 C104 97 98 95 96 86 Z"
            fill={rainy ? '#475451' : nightT > 0.35 ? '#243436' : '#4C6658'}
          />
          <path
            d="M99 92 Q110 98 121 92 L138 104 Q122 112 106 100 Z"
            fill="#C88B4D"
            opacity="0.88"
          />
        </g>
      )}

      {/* 主角：写实 1:7.5 头身比无性别行者背影 */}
      <g transform={`translate(110 292) scale(${bodyScale}) translate(-110 -292)`}>
        <g className={walking ? 'traveler-walk' : ''}>
          {/* 纤细中性长裤与修长皮靴 */}
          <g className={walking ? 'traveler-leg-l' : ''}>
            <path d="M96 206 L108 206 L105 276 L98 276 Z" fill={bootColor} />
            <path d="M97 272 L106 272 L106 289 C104 292 97 292 95 289 Z" fill="#211A14" />
          </g>
          <g className={walking ? 'traveler-leg-r' : ''}>
            <path d="M112 206 L124 206 L122 276 L115 276 Z" fill={bootColor} />
            <path d="M114 272 L123 272 L125 289 C123 292 116 292 114 289 Z" fill="#211A14" />
          </g>

          {/* 随风翻飞的长款亚麻旅人斗篷（自然垂坠与层次折影） */}
          <g className={walking ? 'coat-sway' : 'mantle-wave'}>
            <path
              d="M90 92 C72 104 61 142 54 226 C74 236 93 238 110 236 C127 238 146 236 166 226 C159 142 148 104 130 92 C121 97 99 97 90 92 Z"
              fill={`url(#${uid}_cloak)`}
            />
            {/* 柔和衣褶背光面 */}
            <path
              d="M84 126 Q74 176 68 231 M136 126 Q146 176 152 231 M110 154 Q112 198 110 235"
              stroke={cloakDeep}
              strokeWidth="2.4"
              strokeOpacity="0.28"
              strokeLinecap="round"
              fill="none"
            />
            {/* 细腻迎光面高光边（无粗黑边） */}
            <path
              d="M90 94 C73 106 63 144 56 222"
              stroke={rimColor}
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M130 94 C147 106 157 144 164 222"
              stroke={rimColor}
              strokeWidth="1.1"
              strokeOpacity="0.42"
              strokeLinecap="round"
              fill="none"
            />
          </g>

          {/* 写实纤薄斜背帆布行囊（贴合脊背） */}
          <g>
            <path
              d="M94 96 L96 128 M126 96 L124 128"
              stroke="#3B2B1E"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <rect x="92" y="122" width="36" height="44" rx="8" fill={`url(#${uid}_satchel)`} />
            <path
              d="M92 130 C92 123 98 122 110 122 C122 122 128 123 128 130 L126 142 Q110 147 94 142 Z"
              fill={rainy ? '#423B34' : '#5E422C'}
            />
            <rect x="108" y="140" width="4" height="7" rx="1" fill="#D9B166" opacity="0.88" />
          </g>

          {/* 飘逸长条赤陶织布围巾（写实丝带弧线） */}
          <g className="scarf-flutter">
            <path
              d={
                isFreedom
                  ? 'M116 90 C142 84 176 96 208 84 C192 104 160 108 118 100 Z'
                  : 'M116 90 C138 88 164 102 190 96 C174 111 146 112 118 100 Z'
              }
              fill={`url(#${uid}_scarf)`}
            />
            <path
              d={
                isFreedom
                  ? 'M122 93 C148 89 174 99 200 90'
                  : 'M122 94 C142 94 162 104 182 100'
              }
              stroke={rimColor}
              strokeWidth="0.9"
              strokeOpacity="0.6"
              fill="none"
            />
          </g>

          {/* 围巾颈部自然堆积 */}
          <path
            d="M94 86 C100 95 120 95 126 86 C128 94 123 100 110 101 C97 100 92 94 94 86 Z"
            fill={`url(#${uid}_scarf)`}
          />

          {/* 写实比例无性别软垂兜帽头部（自然肩颈比例，零卡通圆球感） */}
          <path
            d="M96 81 C95 62 101 54 110 54 C119 54 125 62 124 81 C122 89 116 91 110 91 C104 91 98 89 96 81 Z"
            fill={`url(#${uid}_cloak)`}
          />
          <path
            d="M99 61 Q110 53 121 61"
            stroke={rimColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* 65 岁+ 纤细手雕木杖与暖光玻璃提灯（真实环境反光晕） */}
          {hasStaff && (
            <g>
              <line
                x1="158"
                y1="96"
                x2="165"
                y2="290"
                stroke="#4D3624"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <line
                x1="158"
                y1="96"
                x2="165"
                y2="290"
                stroke="#8F6A4A"
                strokeWidth="1"
                strokeLinecap="round"
                opacity="0.65"
              />
              <circle
                cx="158"
                cy="110"
                r={nightT > 0.2 ? 32 : 18}
                fill={`url(#${uid}_lantern)`}
                opacity={nightT > 0.2 ? 0.92 : 0.45}
              />
              <line x1="158" y1="98" x2="158" y2="105" stroke="#3D2B1D" strokeWidth="1.4" />
              <rect x="154" y="105" width="8" height="10" rx="2.5" fill="#FFF3BC" />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
};
