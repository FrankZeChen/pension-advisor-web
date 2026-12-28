import type {
  AllocationPlan,
  FunctionalBucket,
  GlidePathAdjustment,
  GlidePathPoint,
  GlidePathStyle,
  UserProfile,
} from '../types/pension';
import { clamp } from '../utils/format';
import { estimatePillar1Pension } from './taxAndPolicy';

function calcTraditionalEquityPct(age: number): number {
  return Math.round(clamp(108 - age, 18, 82));
}

export function buildAllocationPlan(
  profile: UserProfile,
  glideStyle: GlidePathStyle = 'classic'
): AllocationPlan {
  const pillar1Est = estimatePillar1Pension(profile);
  const totalGrossAssets =
    Math.max(0, profile.pillar1Balance) +
    Math.max(0, profile.pillar2Balance) +
    Math.max(0, profile.pillar3Balance) +
    Math.max(0, profile.liquidAssets) +
    Math.max(0, profile.emergencyCash) +
    Math.max(0, profile.housingValue);
  const totalNetWorth = Math.max(0, totalGrossAssets - Math.max(0, profile.mortgageDebt));
  const housingSharePct =
    totalGrossAssets > 0 ? (Math.max(0, profile.housingValue) / totalGrossAssets) * 100 : 0;
  const mortgageRatioPct =
    totalGrossAssets > 0 ? (Math.max(0, profile.mortgageDebt) / totalGrossAssets) * 100 : 0;

  const traditionalEquityPct = calcTraditionalEquityPct(profile.age);
  const adjustments: GlidePathAdjustment[] = [];

  // 1. 收入稳定程度
  let hcDelta = 0;
  let hcReason = '';
  if (profile.occupationStability === 'bond_like') {
    hcDelta = 8;
    hcReason = '您的工作收入比较稳定、受行情波动影响小，投资上可以稍微多配一点成长仓位。';
  } else if (profile.occupationStability === 'balanced') {
    hcDelta = 0;
    hcReason = '您的收入稳定性适中，按常规稳健比例配置即可。';
  } else if (profile.occupationStability === 'stock_like') {
    hcDelta = -10;
    hcReason = '您的行业收入本身容易随大环境波动，投资上主动稳一点，避免双重压力。';
  } else {
    hcDelta = -12;
    hcReason = '自由职业现金流起伏较大，主动调低高波动仓位并留足活钱。';
  }
  adjustments.push({
    factor: '工作稳定程度',
    deltaPct: hcDelta,
    reason: hcReason,
  });

  // 2. 房产占比与房贷
  let houseDelta = 0;
  if (housingSharePct >= 70) houseDelta -= 8;
  else if (housingSharePct >= 55) houseDelta -= 4;
  if (mortgageRatioPct >= 35) houseDelta -= 3;
  adjustments.push({
    factor: '房产占比与房贷',
    deltaPct: houseDelta,
    reason:
      houseDelta < 0
        ? `目前房子占家里总资产约 ${housingSharePct.toFixed(0)}%，变现没那么灵活，金融账户适当少冒一点险更踏实。`
        : `目前房产占比 ${housingSharePct.toFixed(0)}% 比较均衡，金融账户可以更从容地追求长期复利。`,
  });

  // 3. 基本养老金打底
  let ssDelta = 0;
  if (pillar1Est.replacementRatePct >= 45) ssDelta = 5;
  else if (pillar1Est.replacementRatePct >= 32) ssDelta = 2;
  else ssDelta = -4;
  adjustments.push({
    factor: '基本养老金打底',
    deltaPct: ssDelta,
    reason:
      ssDelta > 0
        ? `预计基本养老金能覆盖退休前工资的 ${pillar1Est.replacementRatePct.toFixed(0)}% 左右，底盘比较稳，其他积蓄可以更安心追求增值。`
        : `预计基本养老金覆盖退休前工资的 ${pillar1Est.replacementRatePct.toFixed(0)}%，个人积蓄担子更重，宜控制好回撤。`,
  });

  // 4. 风险心理承受度
  const behDelta = (3 - profile.lossAversion) * 4;
  adjustments.push({
    factor: '心理承受度',
    deltaPct: behDelta,
    reason:
      profile.lossAversion >= 4
        ? '您比较看重稳妥，不希望看到账户大幅缩水，适当调低波动更“拿得住”。'
        : profile.lossAversion <= 2
        ? '您能坦然看待短期起伏，适当提高成长仓位更有机会跑赢通胀。'
        : '您的风险心态比较平和均衡。',
  });

  const totalDelta = adjustments.reduce((acc, item) => acc + item.deltaPct, 0);
  const recommendedEquityPct = Math.round(clamp(traditionalEquityPct + totalDelta, 15, 85));

  // 生成 25~85 岁下滑曲线对比
  const effectiveRetireAge = profile.retirementAge + profile.delayRetirementYears;
  const glidePath: GlidePathPoint[] = [];
  for (let age = 25; age <= 85; age += 3) {
    const trad = calcTraditionalEquityPct(age);
    const pers = Math.round(clamp(trad + totalDelta * (age < 70 ? 1 : 0.5), 12, 85));
    // 临近退休保护曲线：退休前几年提前降波动，退休后再温和保留少许成长资产抵御长寿与物价上涨
    const distFromRetire = age - effectiveRetireAge;
    let estrada = pers;
    if (distFromRetire >= -6 && distFromRetire <= 2) {
      estrada = Math.max(15, pers - 12);
    } else if (distFromRetire > 2) {
      const yearsAfter = distFromRetire - 2;
      estrada = Math.round(clamp(Math.max(15, pers - 12) + yearsAfter * 1.15, 18, 48));
    }
    glidePath.push({
      age,
      traditionalEquityPct: trad,
      personalizedEquityPct: pers,
      estradaUEquityPct: estrada,
    });
  }

  const effectiveEquity =
    glideStyle === 'estrada_u'
      ? glidePath.reduce((best, p) => (Math.abs(p.age - profile.age) < Math.abs(best.age - profile.age) ? p : best))
          .estradaUEquityPct
      : recommendedEquityPct;

  const remainingPct = 100 - effectiveEquity;
  const recommendedInflationPct = Math.round(clamp(remainingPct * 0.35, 10, 30));
  const recommendedCashPct = Math.round(clamp(profile.age >= 52 ? 12 : 7, 5, 18));
  const recommendedBondPct = Math.max(5, 100 - effectiveEquity - recommendedInflationPct - recommendedCashPct);

  // 真实预期收益率（长期资产大类假设：股票5.8%真实，通胀挂钩/固收2.0%真实，现金0.3%真实，扣低费率0.25%）
  const expectedAnnualRealReturnPct =
    Math.round(
      ((effectiveEquity / 100) * 5.8 +
        ((recommendedBondPct + recommendedInflationPct) / 100) * 2.1 +
        (recommendedCashPct / 100) * 0.3 -
        0.25) *
        100
    ) / 100;

  const expectedAnnualVolatilityPct =
    Math.round(((effectiveEquity / 100) * 18.5 + ((recommendedBondPct + recommendedInflationPct) / 100) * 4.5) * 10) /
    10;

  const buckets: FunctionalBucket[] = [
    {
      id: 'equity',
      name: '长期成长资产',
      weightPct: effectiveEquity,
      role: '跑赢长期物价上涨，为几十年后的退休积累底气',
      targetVehicles: '低费率宽基指数（Y份额 / 全球宽基）',
      color: '#9E7223',
    },
    {
      id: 'fixed_inflation',
      name: '稳健固收资产',
      weightPct: recommendedBondPct + recommendedInflationPct,
      role: '组合压舱石，跌得少、心态稳',
      targetVehicles: '国债/政金债指数、储蓄国债、稳健养老组合',
      color: '#C99A42',
    },
    {
      id: 'liquidity_medical',
      name: '应急与活钱池',
      weightPct: recommendedCashPct,
      role: '遇到突发开销或市场大跌时先花这笔钱，不慌张卖出',
      targetVehicles: '货币基金、短债基金、定期养老储蓄',
      color: '#DFC286',
    },
    {
      id: 'protection',
      name: '健康与长寿兜底',
      weightPct: 0,
      role: '防止大病住院或活到百岁时掏空家底',
      targetVehicles: profile.hasLongTermCareInsurance
        ? '已配长护险，临退休可留意终身养老年金'
        : '建议留意惠民保/长护险，临退休可搭配部分终身年金',
      color: '#86868B',
    },
  ];

  const assetLocationTips = [
    {
      account: '个人养老金账户',
      recommendedAsset: '低费率宽基指数 Y份额 / 目标日期养老组合',
      reason: '本来就锁到退休，最适合放长期回报更高、不用经常折腾的资产。',
    },
    {
      account: '企业 / 职业年金',
      recommendedAsset: '均衡稳健组合',
      reason: '由单位统一委托打理，平时定期看一眼费用和风险是否适合自己年龄即可。',
    },
    {
      account: '日常储蓄与投资账户',
      recommendedAsset: '国债指数 + 应急活钱',
      reason: '随时要用钱时好取用，避免买房、看病或孩子上学时被迫亏本卖基金。',
    },
  ];

  const cnEq = Math.round(effectiveEquity * 0.72);
  const glEq = effectiveEquity - cnEq;
  const infBond = recommendedInflationPct;
  const shortBond = recommendedBondPct;
  const cash = recommendedCashPct;

  return {
    recommendedEquityPct: effectiveEquity,
    recommendedBondPct,
    recommendedInflationPct,
    recommendedCashPct,
    traditionalEquityPct,
    housingShareOfTotalAssetsPct: housingSharePct,
    totalGrossAssets,
    totalNetWorth,
    expectedAnnualRealReturnPct,
    expectedAnnualVolatilityPct,
    adjustments,
    glidePath,
    buckets,
    assetLocationTips,
    defaultTargetWeights: [
      { key: 'cn_equity', label: '国内宽基指数', targetPct: cnEq, color: '#9E7223' },
      { key: 'global_equity', label: '全球多元成长', targetPct: glEq, color: '#B88933' },
      { key: 'inflation_bond', label: '长期国债稳健', targetPct: infBond, color: '#C99A42' },
      { key: 'short_bond', label: '中短债与储蓄', targetPct: shortBond, color: '#DFC286' },
      { key: 'cash', label: '灵活活钱池', targetPct: cash, color: '#9CA3AF' },
    ],
  };
}

/** 费用对长期养老财富的复利影响模拟 */
export function buildFeeDragSeries(
  initialAmount: number,
  annualContrib: number,
  years: number,
  grossReturnPct: number,
  lowFeePct: number,
  highFeePct: number
): {
  series: { year: number; lowFeeWealth: number; highFeeWealth: number; dragLoss: number }[];
  terminalLowFee: number;
  terminalHighFee: number;
  erosionPct: number;
  totalFeeLostYuan: number;
} {
  let low = Math.max(0, initialAmount);
  let high = Math.max(0, initialAmount);
  const rLow = (grossReturnPct - lowFeePct) / 100;
  const rHigh = (grossReturnPct - highFeePct) / 100;
  const series = [];

  for (let y = 0; y <= years; y++) {
    if (y > 0) {
      low = low * (1 + rLow) + annualContrib;
      high = high * (1 + rHigh) + annualContrib;
    }
    series.push({
      year: y,
      lowFeeWealth: Math.round(low),
      highFeeWealth: Math.round(high),
      dragLoss: Math.round(Math.max(0, low - high)),
    });
  }

  const erosionPct = low > 0 ? ((low - high) / low) * 100 : 0;
  return {
    series,
    terminalLowFee: Math.round(low),
    terminalHighFee: Math.round(high),
    erosionPct: Math.round(erosionPct * 10) / 10,
    totalFeeLostYuan: Math.round(Math.max(0, low - high)),
  };
}
