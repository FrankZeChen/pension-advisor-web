import type { Pillar1Estimate, TaxAnalysisResult, UserProfile } from '../types/pension';
import { clamp } from '../utils/format';

/** 依据城镇在岗职工社平月工资（参考估算） */
export function getCityAvgMonthlySalary(cityTier: UserProfile['cityTier']): number {
  switch (cityTier) {
    case 'tier1':
      return 12200;
    case 'tier2':
      return 8800;
    case 'tier3':
    default:
      return 6800;
  }
}

/** 中国个人账户养老金计发月数（参考国发〔2005〕38号并向63/65平滑延展） */
export function getPensionDivisorMonths(retireAge: number): number {
  const table: Record<number, number> = {
    50: 195,
    51: 190,
    52: 185,
    53: 180,
    54: 175,
    55: 170,
    56: 164,
    57: 158,
    58: 152,
    59: 145,
    60: 139,
    61: 132,
    62: 125,
    63: 117,
    64: 109,
    65: 101,
    66: 93,
    67: 86,
    68: 79,
    69: 73,
    70: 67,
  };
  const rounded = Math.round(clamp(retireAge, 50, 70));
  return table[rounded] ?? 139;
}

/** 估算个人综合所得边际税率（含基本减除费用、五险一金与常规专项附加扣除估算） */
export function estimateMarginalTaxRate(annualTaxableIncome: number): number {
  if (annualTaxableIncome <= 0) return 0;
  if (annualTaxableIncome <= 36000) return 0.03;
  if (annualTaxableIncome <= 144000) return 0.1;
  if (annualTaxableIncome <= 300000) return 0.2;
  if (annualTaxableIncome <= 420000) return 0.25;
  if (annualTaxableIncome <= 660000) return 0.3;
  if (annualTaxableIncome <= 960000) return 0.35;
  return 0.45;
}

export function calculatePillar3TaxAnalysis(
  profile: UserProfile,
  realReturnPct = 4.0
): TaxAnalysisResult {
  const annualGrossIncome = Math.max(0, profile.monthlySalary * 12);
  const socialAndHousingDeduction = Math.min(annualGrossIncome * 0.17, 72000);
  const standardDeduction = 60000;
  const specialDeduction = profile.hasSpouse ? 24000 : 12000;
  const estimatedTaxableIncome = Math.max(
    0,
    annualGrossIncome - standardDeduction - socialAndHousingDeduction - specialDeduction
  );
  const marginalTaxRate = estimateMarginalTaxRate(estimatedTaxableIncome);

  const pillar3Contrib = clamp(profile.pillar3AnnualContrib, 0, 12000);
  const effectiveRetireAge = Math.max(profile.age, profile.retirementAge + profile.delayRetirementYears);
  const yearsToRetirement = Math.max(1, effectiveRetireAge - profile.age);
  const r = clamp(realReturnPct, 0, 12) / 100;

  // 年化等额投入终值系数
  const annuityFactor = r > 0.0001 ? ((Math.pow(1 + r, yearsToRetirement) - 1) / r) : yearsToRetirement;

  // 个人养老金 EET：当年全额税前扣除，领取时按 3% 单独计税
  const p3GrossTerminal = pillar3Contrib * annuityFactor;
  const p3NetTerminalAfter3Pct = p3GrossTerminal * (1 - 0.03);
  const annualTaxSaved = pillar3Contrib * marginalTaxRate;

  // 普通应税账户：税后剩余本金投入，假设同等收益但无 3% 领取税
  const ordinaryAnnualPrincipal = pillar3Contrib * (1 - marginalTaxRate);
  const ordinaryAfterTaxTerminal = ordinaryAnnualPrincipal * annuityFactor;

  const netTaxAdvantage = p3NetTerminalAfter3Pct - ordinaryAfterTaxTerminal;

  const tierTable = [0, 0.03, 0.1, 0.2, 0.25, 0.3, 0.35, 0.45].map((taxRate) => {
    const saved = 12000 * taxRate;
    const netPct = (taxRate - 0.03) * 100;
    return {
      rateLabel: taxRate === 0 ? '免税(0%)' : `${Math.round(taxRate * 100)}%`,
      taxRate,
      annualTaxSaved: saved,
      netGainVs3Pct: Math.round(12000 * (taxRate - 0.03)),
    };
  });

  let recommendationLevel: TaxAnalysisResult['recommendationLevel'] = 'moderate';
  let adviceSummary = '';
  if (marginalTaxRate >= 0.2) {
    recommendationLevel = 'strong';
    adviceSummary = `按您目前约 ${Math.round(
      marginalTaxRate * 100
    )}% 的税率档，存满每年 12,000 元当年就能少交约 ${Math.round(
      annualTaxSaved
    ).toLocaleString()} 元个税，远高于退休领取时的 3% 税负，非常适合优先配置低费率长期产品。`;
  } else if (marginalTaxRate >= 0.1) {
    recommendationLevel = 'moderate';
    adviceSummary = `按您目前约 10% 的税率档，存满 12,000 元当年可少交约 ${Math.round(
      annualTaxSaved
    ).toLocaleString()} 元个税。在应急活钱充足的前提下，合理缴存挺划算。`;
  } else {
    recommendationLevel = 'cautious';
    adviceSummary = `按您目前的收入档，存个人养老金当年省税空间很小，而领钱时还要扣 3% 并且资金长期封闭。建议优先留好活钱或选择取用灵活的普通低费率基金，不必勉强凑满。`;
  }

  return {
    annualGrossIncome,
    estimatedTaxableIncome,
    marginalTaxRate,
    pillar3Contrib,
    annualTaxSaved,
    yearsToRetirement,
    p3GrossTerminal,
    p3NetTerminalAfter3Pct,
    ordinaryAfterTaxTerminal,
    netTaxAdvantage,
    recommendationLevel,
    adviceSummary,
    tierTable,
  };
}

/** 估算第一支柱基本养老金（基础养老金 + 个人账户养老金），现值购买力口径 */
export function estimatePillar1Pension(
  profile: UserProfile,
  delayExtraYearsOverride?: number
): Pillar1Estimate {
  const delayYears = delayExtraYearsOverride ?? profile.delayRetirementYears;
  const effectiveRetireAge = clamp(profile.retirementAge + delayYears, profile.age, 70);
  const yearsToRetire = Math.max(0, effectiveRetireAge - profile.age);
  const yearsAtRetire = Math.max(15, profile.pillar1YearsPaid + yearsToRetire);

  const cityAvg = getCityAvgMonthlySalary(profile.cityTier);
  const avgIndex = clamp(profile.pillar1ContributionIndex, 0.6, 3.0);

  // 基础养老金 = 社平工资 * (1 + 平均缴费指数) / 2 * 缴费年限 * 1%
  // 采用保守现值购买力口径：基本养老金随社平同步调整，剔除过度乐观的额外实际增速外推
  const basicPensionMonthly = cityAvg * ((1 + Math.min(avgIndex, 2.2)) / 2) * yearsAtRetire * 0.01 * 0.72;

  // 个人账户积累（8% 个人缴费比例，实际记账利率大致跑平通胀+小幅正收益）
  const realCreditingRate = 0.004;
  let projectedAccount = Math.max(0, profile.pillar1Balance);
  const cappedContribBase = Math.min(cityAvg * 2.2, Math.max(cityAvg * 0.6, profile.monthlySalary));
  const monthlyContribToPersonal = cappedContribBase * 0.08;
  for (let y = 0; y < yearsToRetire; y++) {
    projectedAccount = projectedAccount * (1 + realCreditingRate) + monthlyContribToPersonal * 12;
  }

  const divisorMonths = getPensionDivisorMonths(effectiveRetireAge);
  const personalAccountMonthly = projectedAccount / divisorMonths;
  const totalMonthly = basicPensionMonthly + personalAccountMonthly;
  const replacementRatePct =
    profile.monthlySalary > 0 ? clamp((totalMonthly / profile.monthlySalary) * 100, 0, 120) : 0;

  // 计算延迟 1 年退休带来的基本养老金月领增幅
  let delay1YrBoostPct = 8.4;
  if (delayExtraYearsOverride === undefined) {
    const plus1 = estimatePillar1Pension(profile, delayYears + 1);
    if (totalMonthly > 0) {
      delay1YrBoostPct = clamp(((plus1.totalMonthly - totalMonthly) / totalMonthly) * 100, 5, 16);
    }
  }

  return {
    effectiveRetireAge,
    divisorMonths,
    yearsAtRetire,
    basicPensionMonthly,
    personalAccountMonthly,
    totalMonthly,
    replacementRatePct,
    delay1YrBoostPct,
  };
}
