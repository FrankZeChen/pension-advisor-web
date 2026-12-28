import type { DecumulationAnalysis, DecumulationStrategyPoint, PaycheckBreakdown, UserProfile } from '../types/pension';
import { clamp } from '../utils/format';
import { estimatePillar1Pension } from './taxAndPolicy';

export function runDecumulationAnalysis(
  profile: UserProfile,
  wealthAtRetirement: number,
  annuitySharePct: number,
  earlyBearShock = false
): DecumulationAnalysis {
  const pillar1Est = estimatePillar1Pension(profile);
  const essentialMonthlyNeed = profile.goals.basicLivingMonthly + profile.goals.medicalCareMonthly;
  const safeWealth = Math.max(0, wealthAtRetirement);

  // 年金化模拟（假设 60 岁左右按约 5.6% 年化终身给付率估算，现值购买力口径，随性别与退休年龄微调）
  const ageFactor = clamp((pillar1Est.effectiveRetireAge - 55) * 0.0022, -0.005, 0.025);
  const genderAdj = profile.gender === 'female' ? -0.003 : profile.gender === 'male' ? 0.002 : 0;
  const annualPayoutRate = clamp(0.052 + ageFactor + genderAdj, 0.042, 0.075);

  const annuityPurchaseAmount = safeWealth * (clamp(annuitySharePct, 0, 70) / 100);
  const annuityAnnualPayout = annuityPurchaseAmount * annualPayoutRate;
  const annuityMonthlyPayout = annuityAnnualPayout / 12;
  const remainingLiquidAfterAnnuity = Math.max(0, safeWealth - annuityPurchaseAmount);
  const annuityBreakEvenAge =
    annuityAnnualPayout > 0
      ? Math.round(pillar1Est.effectiveRetireAge + annuityPurchaseAmount / annuityAnnualPayout)
      : pillar1Est.effectiveRetireAge + 20;

  const guaranteedMonthlyIncome = pillar1Est.totalMonthly + annuityMonthlyPayout;
  const floorCoveragePct =
    essentialMonthlyNeed > 0 ? clamp((guaranteedMonthlyIncome / essentialMonthlyNeed) * 100, 0, 150) : 100;

  // 三种领取策略对比（从退休年龄跑到 95 岁或用户预期寿命最大值）
  const startAge = pillar1Est.effectiveRetireAge;
  const endAge = Math.max(95, profile.lifeExpectancy);
  const span = Math.max(10, endAge - startAge);

  // 基准实际回报序列（如果开启退休首年熊市冲击，测试收益顺序风险）
  const baseReturns: number[] = Array.from({ length: span + 1 }, (_, i) => {
    if (earlyBearShock) {
      if (i === 0) return -0.18;
      if (i === 1) return -0.09;
      if (i === 2) return 0.06;
      if (i === 3) return 0.09;
    }
    return 0.032 + Math.sin(i * 0.9) * 0.022;
  });

  // 策略 1: Bengen 4% 固定实际额法则
  let wBengen = remainingLiquidAfterAnnuity;
  const fixedBengenAnnual = remainingLiquidAfterAnnuity * 0.04;
  let bengenDepleteAge: number | null = null;

  // 策略 2: Guyton-Klinger 动态护栏（提领率 > 5.0% 降提 10%；< 3.2% 增提 10%；熊市当年不涨）
  let wGuard = remainingLiquidAfterAnnuity;
  let guardAnnual = remainingLiquidAfterAnnuity * 0.043;
  let guardrailDepleteAge: number | null = null;

  // 策略 3: 三资金桶策略（保留 3 年现金桶缓冲，避免熊市低位卖权益）
  let bucketCash = Math.min(remainingLiquidAfterAnnuity * 0.2, essentialMonthlyNeed * 12 * 2.5);
  let bucketGrowth = Math.max(0, remainingLiquidAfterAnnuity - bucketCash);
  const bucketTargetAnnual = remainingLiquidAfterAnnuity * 0.042;
  let bucketDepleteAge: number | null = null;

  const comparison: DecumulationStrategyPoint[] = [];

  for (let i = 0; i <= span; i++) {
    const age = startAge + i;
    const ret = baseReturns[i] ?? 0.032;

    // 1) Bengen 4%
    const drawB = Math.min(wBengen, fixedBengenAnnual);
    wBengen = Math.max(0, (wBengen - drawB) * (1 + ret));
    if (wBengen <= 100 && bengenDepleteAge === null && remainingLiquidAfterAnnuity > 0) {
      bengenDepleteAge = age;
    }

    // 2) Guyton-Klinger 动态护栏
    const curRate = wGuard > 0 ? guardAnnual / wGuard : 0;
    if (curRate > 0.052) {
      guardAnnual *= 0.9;
    } else if (curRate < 0.03 && i > 0 && ret > 0) {
      guardAnnual *= 1.08;
    }
    const drawG = Math.min(wGuard, guardAnnual);
    wGuard = Math.max(0, (wGuard - drawG) * (1 + ret));
    if (wGuard <= 100 && guardrailDepleteAge === null && remainingLiquidAfterAnnuity > 0) {
      guardrailDepleteAge = age;
    }

    // 3) 三资金桶（熊市年先花现金桶，牛市/正收益年补满现金桶）
    const totalBucketBefore = bucketCash + bucketGrowth;
    const drawK = Math.min(totalBucketBefore, bucketTargetAnnual);
    if (bucketCash >= drawK) {
      bucketCash -= drawK;
    } else {
      const spill = drawK - bucketCash;
      bucketCash = 0;
      bucketGrowth = Math.max(0, bucketGrowth - spill);
    }
    // 增长桶收益更高（长期留仓权益更多），现金桶保值
    bucketCash *= 1.005;
    bucketGrowth *= 1 + (ret > 0 ? ret + 0.012 : ret * 0.78);

    // 非熊市年份回补现金桶
    if (ret > 0.01 && bucketCash < bucketTargetAnnual * 2 && bucketGrowth > bucketTargetAnnual) {
      const refill = Math.min(bucketGrowth * 0.25, bucketTargetAnnual * 2 - bucketCash);
      bucketGrowth -= refill;
      bucketCash += refill;
    }
    const totalBucketAfter = bucketCash + bucketGrowth;
    if (totalBucketAfter <= 100 && bucketDepleteAge === null && remainingLiquidAfterAnnuity > 0) {
      bucketDepleteAge = age;
    }

    comparison.push({
      age,
      bengen4Income: Math.round((drawB + guaranteedMonthlyIncome * 12) / 12),
      bengen4Wealth: Math.round(wBengen),
      guardrailIncome: Math.round((drawG + guaranteedMonthlyIncome * 12) / 12),
      guardrailWealth: Math.round(wGuard),
      bucketIncome: Math.round((drawK + guaranteedMonthlyIncome * 12) / 12),
      bucketWealth: Math.round(totalBucketAfter),
    });
  }

  const withdrawalOrder = [
    {
      step: 1,
      account: '基本养老金 + 终身养老年金',
      taxRule: '按月稳定发放',
      strategy: '作为每个月固定的“生活底薪”，稳稳盖住吃饭、水电和基础医疗。',
    },
    {
      step: 2,
      account: '企业年金 & 普通活钱桶',
      taxRule: '灵活支取 / 缓冲波动',
      strategy: '遇到股市低迷时优先花这两笔钱，不用被迫在低价卖长期投资。',
    },
    {
      step: 3,
      account: '个人养老金账户',
      taxRule: '领钱按 3% 单独计税',
      strategy: '账户里可以继续稳健增值，建议退休后按月或分期慢慢领，更划算。',
    },
  ];

  const earlyWithdrawalRules = [
    '正常退休后，您可以自由选择按月、分次或者一次性领取个人养老金。',
    '若完全丧失劳动能力或出国（境）定居，可按规定申请提前领取。',
    '遇到重大疾病、失业满一定条件或正在领取低保等特殊困难情形时，也支持提前支取应急。',
  ];

  const firstBucketDrawMonthly = Math.round(bucketTargetAnnual / 12);
  const paycheckTotal = pillar1Est.totalMonthly + annuityMonthlyPayout + firstBucketDrawMonthly;
  const essentialMonthly = profile.goals.basicLivingMonthly + profile.goals.medicalCareMonthly;
  const lifestyleMonthly = profile.goals.lifestyleMonthly;
  const totalGoal = Math.max(1, essentialMonthly + lifestyleMonthly);
  const paycheck: PaycheckBreakdown = {
    totalMonthly: Math.round(paycheckTotal),
    pillar1Monthly: Math.round(pillar1Est.totalMonthly),
    annuityMonthly: Math.round(annuityMonthlyPayout),
    autoDrawdownMonthly: firstBucketDrawMonthly,
    essentialMonthly: Math.round(essentialMonthly),
    lifestyleMonthly: Math.round(lifestyleMonthly),
    essentialCoveragePct: Math.min(100, Math.round((guaranteedMonthlyIncome / Math.max(1, essentialMonthly)) * 100)),
    totalCoveragePct: Math.min(150, Math.round((paycheckTotal / totalGoal) * 100)),
    guaranteedSharePct: paycheckTotal > 0 ? Math.round((guaranteedMonthlyIncome / paycheckTotal) * 100) : 0,
  };

  return {
    essentialMonthlyNeed,
    guaranteedMonthlyIncome,
    floorCoveragePct,
    paycheck,
    annuityPurchaseAmount,
    annuityMonthlyPayout,
    remainingLiquidAfterAnnuity,
    annuityBreakEvenAge,
    comparison,
    bengenDepleteAge,
    guardrailDepleteAge,
    bucketDepleteAge,
    bengenTerminalWealth: Math.round(wBengen),
    guardrailTerminalWealth: Math.round(wGuard),
    bucketTerminalWealth: Math.round(bucketCash + bucketGrowth),
    withdrawalOrder,
    earlyWithdrawalRules,
  };
}
