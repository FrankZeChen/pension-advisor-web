import React from 'react';
import type { LifePathId } from '../types/pension';

export interface TravelerSilhouetteProps {
  age: number;
  daylightPhase: number; // 0 (dawn) -> 0.5 (golden afternoon) -> 0.76 (sunset) -> 1 (starry twilight)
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
 * 宫崎骏手绘风 · 100% 无性别第三视角行者背影：
 * 温润亚麻兜帽披风、陶土琥珀色飘逸围巾、帆布行囊与卷毯、棕革短靴；
 * 零性别发型或服饰暗示；随连续年龄柔和成长并在 65+ 岁伴随温润木制提灯行杖。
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

  // 动态环境光色阶（晴朗奶油 -> 夕照桃金 -> 星夜靛蓝）
  const ponchoLight = rainy
    ? '#A6B0B8'
    : nightT > 0.2
      ? lerpRGB([236, 224, 200], [168, 178, 202], nightT)
      : lerpRGB([242, 234, 214], [250, 216, 174], sunsetT);
  const ponchoMid = rainy
    ? '#76828D'
    : nightT > 0.2
      ? lerpRGB([206, 190, 162], [116, 128, 158], nightT)
      : lerpRGB([212, 198, 172], [218, 164, 122], sunsetT);
  const ponchoShadow = rainy
    ? '#4D5863'
    : nightT > 0.2
      ? lerpRGB([154, 136, 110], [68, 78, 108], nightT)
      : lerpRGB([156, 138, 112], [156, 102, 74], sunsetT);

  const scarfMain = rainy
    ? '#8B5A4C'
    : nightT > 0.3
      ? lerpRGB([208, 104, 62], [168, 86, 62], nightT)
      : lerpRGB([208, 104, 62], [228, 118, 66], sunsetT);
  const scarfEdge = rainy ? '#A87969' : '#F2B87E';
  const rimStroke = rainy
    ? '#D4DEE6'
    : nightT > 0.35
      ? '#FCE7B2'
      : '#FFF7E0';
  const inkLine = rainy ? '#2A333D' : nightT > 0.4 ? '#23283B' : '#4E3F31';

  const hasStaff = age >= 65;
  const isGuardian = pathId === 'guardian';
  const isFreedom = pathId === 'freedom';

  // 年龄连续缩放体型比例（幼童 -> 少年 -> 成人）
  const ageBodyScale = age < 18 ? lerp(0.76, 0.98, Math.max(0, age) / 18) : 1;
  const showLanternGlow = nightT > 0.15 || rainy || hasStaff;
  const uid = `gh_${pathId}_${rainy ? 'r' : 's'}`;

  return (
    <svg
      width={Math.round(220 * scale)}
      height={Math.round(270 * scale)}
      viewBox="0 0 220 270"
      fill="none"
      className={`select-none overflow-visible ${className}`}
      aria-label="无性别行者背影"
    >
      <defs>
        <linearGradient id={`${uid}_poncho`} x1="18%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stopColor={ponchoLight} />
          <stop offset="52%" stopColor={ponchoMid} />
          <stop offset="100%" stopColor={ponchoShadow} />
        </linearGradient>
        <linearGradient id={`${uid}_scarf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={scarfEdge} />
          <stop offset="48%" stopColor={scarfMain} />
          <stop offset="100%" stopColor="#8E4226" />
        </linearGradient>
        <linearGradient id={`${uid}_pack`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={rainy ? '#6C5D4F' : '#A9784E'} />
          <stop offset="100%" stopColor={rainy ? '#423930' : '#6A462B'} />
        </linearGradient>
        <radialGradient id={`${uid}_shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#26291A" stopOpacity={nightT > 0.4 ? 0.55 : 0.36} />
          <stop offset="100%" stopColor="#26291A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}_lantern`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7CC" stopOpacity="1" />
          <stop offset="40%" stopColor="#F6B955" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#F6B955" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 地面柔和草地投影 */}
      <ellipse cx="110" cy="242" rx="46" ry="11" fill={`url(#${uid}_shadow)`} />

      {/* 家族守护模式：并肩同行的第二位小号无性别旅人 */}
      {isGuardian && (
        <g
          transform="translate(154 242) scale(0.76) translate(-110 -242)"
          className={walking ? 'traveler-walk' : ''}
          opacity="0.96"
        >
          <path
            d="M93 196 L105 196 L104 235 L95 235 Z M115 196 L127 196 L125 235 L116 235 Z"
            fill="#4B3C31"
            stroke={inkLine}
            strokeWidth="1.2"
          />
          <path
            d="M84 102 C68 112 60 144 58 198 C86 206 134 206 162 198 C160 144 152 112 136 102 Z"
            fill={rainy ? '#7D897E' : nightT > 0.35 ? '#5E726B' : '#8FA68B'}
            stroke={inkLine}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M88 94 C88 64 98 52 110 52 C122 52 132 64 132 94 Z"
            fill={rainy ? '#6B776C' : nightT > 0.35 ? '#4E605A' : '#7B9377'}
            stroke={inkLine}
            strokeWidth="1.4"
          />
          <path
            d="M92 98 Q110 108 128 98 L148 112 Q126 122 104 108 Z"
            fill="#D89A54"
            stroke={inkLine}
            strokeWidth="1.1"
          />
        </g>
      )}

      {/* 主角：100% 无性别宫崎骏风行者背影 */}
      <g transform={`translate(110 242) scale(${ageBodyScale}) translate(-110 -242)`}>
        <g className={walking ? 'traveler-walk' : ''}>
          {/* 双腿中性长裤与旧革短靴 */}
          <g className={walking ? 'traveler-leg-l' : ''}>
            <path
              d="M90 190 L106 190 L104 226 L92 226 Z"
              fill={rainy ? '#3C434A' : '#4C4338'}
              stroke={inkLine}
              strokeWidth="1.4"
            />
            <path
              d="M91 224 L105 224 L106 238 C104 242 92 242 89 239 Z"
              fill="#4E3524"
              stroke={inkLine}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </g>
          <g className={walking ? 'traveler-leg-r' : ''}>
            <path
              d="M114 190 L130 190 L128 226 L116 226 Z"
              fill={rainy ? '#3C434A' : '#4C4338'}
              stroke={inkLine}
              strokeWidth="1.4"
            />
            <path
              d="M115 224 L129 224 L131 239 C128 242 116 242 114 238 Z"
              fill="#4E3524"
              stroke={inkLine}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </g>

          {/* 温润亚麻兜帽披风（斗篷下摆柔和随风晃动） */}
          <g className={walking ? 'coat-sway' : 'mantle-wave'}>
            <path
              d="M84 98 C62 112 49 144 46 194 C68 202 90 205 110 205 C130 205 152 202 174 194 C171 144 158 112 136 98 Z"
              fill={`url(#${uid}_poncho)`}
              stroke={inkLine}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* 柔和衣褶笔触 */}
            <path
              d="M72 136 Q66 168 62 195 M148 136 Q154 168 158 195 M92 174 Q91 188 89 201 M128 174 Q129 188 131 201"
              stroke={inkLine}
              strokeWidth="1.1"
              strokeOpacity="0.34"
              strokeLinecap="round"
            />
            {/* 阳光轮廓受光边 */}
            <path
              d="M83 102 C65 115 54 143 51 188"
              stroke={rimStroke}
              strokeWidth="2.1"
              strokeOpacity="0.68"
              strokeLinecap="round"
            />
            <path
              d="M137 102 C155 115 166 143 169 188"
              stroke={rimStroke}
              strokeWidth="1.3"
              strokeOpacity="0.4"
              strokeLinecap="round"
            />
            {/* 披风底部朴素织纹细边 */}
            <path
              d="M52 186 Q110 200 168 186"
              stroke="#B57D4C"
              strokeWidth="2"
              strokeOpacity="0.6"
              fill="none"
            />
          </g>

          {/* 随风飘扬的陶土红织布围巾 */}
          <g className="scarf-flutter">
            <path
              d={
                isFreedom
                  ? 'M122 96 C146 92 176 102 204 94 C188 112 162 116 124 110 Z'
                  : 'M122 96 C140 96 162 108 182 106 C168 120 146 120 122 111 Z'
              }
              fill={`url(#${uid}_scarf)`}
              stroke={inkLine}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d={
                isFreedom
                  ? 'M126 101 C148 99 172 106 196 100'
                  : 'M126 102 C142 103 158 111 174 110'
              }
              stroke={scarfEdge}
              strokeWidth="1.2"
              strokeOpacity="0.72"
              strokeLinecap="round"
            />
          </g>

          {/* 背面皮扣帆布行囊与露营卷毯 */}
          <g>
            {/* 顶部卷毯 */}
            <rect
              x="81"
              y="108"
              width="58"
              height="16"
              rx="8"
              fill={rainy ? '#5F6C64' : '#7E916F'}
              stroke={inkLine}
              strokeWidth="1.4"
            />
            <line x1="94" y1="108" x2="94" y2="124" stroke="#5A3C26" strokeWidth="2.4" />
            <line x1="126" y1="108" x2="126" y2="124" stroke="#5A3C26" strokeWidth="2.4" />
            {/* 主背包 */}
            <rect
              x="82"
              y="121"
              width="56"
              height="52"
              rx="13"
              fill={`url(#${uid}_pack)`}
              stroke={inkLine}
              strokeWidth="1.5"
            />
            {/* 包盖 */}
            <path
              d="M82 132 C82 123 90 121 110 121 C130 121 138 123 138 132 L134 146 Q110 152 86 146 Z"
              fill={rainy ? '#584B3F' : '#8B5F3B'}
              stroke={inkLine}
              strokeWidth="1.3"
            />
            {/* 黄铜皮扣 */}
            <rect x="93" y="139" width="5" height="12" rx="2" fill="#4A301D" />
            <rect x="122" y="139" width="5" height="12" rx="2" fill="#4A301D" />
            <rect x="92" y="148" width="7" height="4" rx="1" fill="#E3B867" />
            <rect x="121" y="148" width="7" height="4" rx="1" fill="#E3B867" />
          </g>

          {/* 围巾颈环 */}
          <path
            d="M86 92 C92 104 128 104 134 92 C136 102 132 108 110 110 C88 108 84 102 86 92 Z"
            fill={`url(#${uid}_scarf)`}
            stroke={inkLine}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* 无性别圆融兜帽头部（完全中性、无发型性别暗示） */}
          <path
            d="M84 82 C83 56 94 42 110 42 C126 42 137 56 136 82 C134 92 124 97 110 97 C96 97 86 92 84 82 Z"
            fill={`url(#${uid}_poncho)`}
            stroke={inkLine}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* 兜帽柔和光边与褶皱 */}
          <path
            d="M92 54 Q110 43 128 54"
            stroke={rimStroke}
            strokeWidth="2.2"
            strokeOpacity="0.72"
            strokeLinecap="round"
          />
          <path
            d="M110 44 Q112 72 110 96"
            stroke={inkLine}
            strokeWidth="1"
            strokeOpacity="0.22"
          />

          {/* 65 岁+ 柔和伴行的手雕木杖与温润玻璃提灯 */}
          {hasStaff && (
            <g>
              <path
                d="M174 104 L182 238"
                stroke="#6C492B"
                strokeWidth="4.6"
                strokeLinecap="round"
              />
              <path
                d="M174 104 L182 238"
                stroke="#A87A4D"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />
              {/* 提灯柔光 */}
              {showLanternGlow && (
                <circle cx="174" cy="116" r="24" fill={`url(#${uid}_lantern)`} opacity={nightT > 0.25 ? 0.9 : 0.45} />
              )}
              <path d="M174 104 L179 112" stroke="#5A3C26" strokeWidth="1.8" />
              <rect
                x="169"
                y="111"
                width="10"
                height="13"
                rx="3"
                fill="#FFEFA8"
                stroke="#5A3C26"
                strokeWidth="1.4"
              />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
};
