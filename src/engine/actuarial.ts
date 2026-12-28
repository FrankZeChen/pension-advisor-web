import type {
  ActionChecklistItem,
  ActuarialSummary,
  AllocationPlan,
  CashflowPoint,
  DecumulationAnalysis,
  SavingsMilestone,
  StressScenarioId,
  TaxAnalysisResult,
  UserProfile,
} from '../types/pension';
import { clamp } from '../utils/format';
import { estimatePillar1Pension } from './taxAndPolicy';

export interface ScenarioConfig {
  id: StressScenarioId;
  label: string;
  shortTag: string;
  description: string;
  returnDeltaPct: number;
  inflationDeltaPct: number;
  lifeExpectancyOverride?: number;
  medicalShockAmount?: number;
  medicalShockAge?: number;
  earlyStopYears?: number;
}

export const STRESS_SCENARIOS: ScenarioConfig[] = [
  {
    id: 'baseline',
    label: '常规预期',
    shortTag: '常规',
    description: '按您当前收入、储蓄节奏与温和通胀估算。',
    returnDeltaPct: 0,
    inflationDeltaPct: 0,
  },
  {
    id: 'low_return',
    label: '收益偏低 (-2%)',
    shortTag: '偏低',
    description: '如果未来投资回报长期偏低，看看是否依然够用。',
    returnDeltaPct: -2.0,
    inflationDeltaPct: 0,
  },
  {
    id: 'high_inflation',
    label: '物价大涨 (4.5%)',
    shortTag: '通胀',
    description: '如果未来物价涨得更快，检验生活水平会受多大影响。',
    returnDeltaPct: -0.5,
    inflationDeltaPct: 2.0,
  },
  {
    id: 'longevity_100',
    label: '活到 100 岁',
    shortTag: '长寿',
    description: '长命百岁是件好事，提前看看钱够不够花到 100 岁。',
    returnDeltaPct: 0,
    inflationDeltaPct: 0,
    lifeExpectancyOverride: 100,
  },
  {
    id: 'medical_shock',
    label: '大病照护冲击',
    shortTag: '健康',
    description: '假设 75 岁后连续 5 年每年额外支出 8 万元照护费。',
    returnDeltaPct: 0,
    inflationDeltaPct: 0,
    medicalShockAmount: 80000,
    medicalShockAge: 75,
  },
  {
    id: 'early_stop',
    label: '提前 3 年停薪',
    shortTag: '变动',
    description: '如果临退休前 3 年工作有变动，提前看看影响。',
    returnDeltaPct: 0,
    inflationDeltaPct: 0,
    earlyStopYears: 3,
  },
];

export function getScenarioConfig(id: StressScenarioId): ScenarioConfig {
  return STRESS_SCENARIOS.find((s) => s.id === id) ?? STRESS_SCENARIOS[0];
}

export function runActuarialProjection(
  profile: UserProfile,
  scenarioId: StressScenarioId,
  expectedRealReturnPct: number,
  options?: {
    nominalMode?: boolean;
    ignoreLevers?: boolean;
  }
): ActuarialSummary {
  const scenario = getScenarioConfig(scenarioId);
  const ignoreLevers = options?.ignoreLevers ?? false;
  const nominalMode = options?.nominalMode ?? false;

  const delayYears = ignoreLevers ? 0 : profile.delayRetirementYears;
  const saveMorePct = ignoreLevers ? 0 : profile.saveMoreTomorrowPct;
  const extraBoost = ignoreLevers ? 0 : profile.plannedExtraSavingBoost;
  const lifestyleTrimPct = ignoreLevers ? 0 : profile.lifestyleTrimPct;

  const currentYear = new Date().getFullYear();
  const effectiveRetireAge = clamp(profile.retirementAge + delayYears, profile.age, 70);
  const coupleBufferYears = profile.planningMode === 'couple' ? 4 : 0;
  const baseLifeTarget = profile.lifeExpectancy + coupleBufferYears;
  const targetLifeExp = Math.max(
    effectiveRetireAge + 5,
    scenario.lifeExpectancyOverride ?? baseLifeTarget
  );
  const yearsToRetirement = Math.max(0, effectiveRetireAge - profile.age);
  const retirementYears = Math.max(1, targetLifeExp - effectiveRetireAge);

  const baseInflation = clamp(profile.inflationRate + scenario.inflationDeltaPct, 0.5, 8) / 100;
  const realSalaryGrowth = clamp(profile.salaryGrowthRate - profile.inflationRate, -2, 6) / 100;

  // 真实投资收益率（扣除通胀）
  const baseRealReturn = clamp(expectedRealReturnPct + scenario.returnDeltaPct, -2.5, 9) / 100;
  // 退休后更为稳健保守，降低 1.2% 预期真实收益
  const retiredRealReturn = Math.max(-1.0, baseRealReturn - 0.012);

  const pillar1Estimate = estimatePillar1Pension(profile, delayYears);

  let p1Bal = Math.max(0, profile.pillar1Balance);
  let p2Bal = Math.max(0, profile.pillar2Balance);
  let p3Bal = Math.max(0, profile.pillar3Balance);
  let liquidBal = Math.max(0, profile.liquidAssets);

  let salaryAnnual = Math.max(0, profile.monthlySalary * 12);
  let extraAnnualSaving = Math.max(0, (profile.extraMonthlySaving + extraBoost) * 12);

  const points: CashflowPoint[] = [];
  let depletionAge: number | null = null;
  let wealthAtRetirement = p2Bal + p3Bal + liquidBal;
  let cumulativeGap = 0;
  let totalRetireNeedSum = 0;
  let totalRetireCoveredSum = 0;
  let firstRetirePoint: CashflowPoint | null = null;

  for (let age = profile.age; age <= targetLifeExp; age++) {
    const idx = age - profile.age;
    const year = currentYear + idx;
    const isRetired = age >= effectiveRetireAge;
    const inflFactor = nominalMode ? Math.pow(1 + baseInflation, idx) : 1;

    // 房贷剩余年数判断
    const hasMortgage = idx < profile.mortgageYearsLeft && profile.mortgageDebt > 0;
    const mortgageExpenseReal = hasMortgage ? profile.monthlyMortgagePayment * 12 : 0;

    if (!isRetired) {
      const earlyStopped =
        scenario.earlyStopYears !== undefined &&
        effectiveRetireAge - age <= scenario.earlyStopYears;

      const curSalary = earlyStopped ? 0 : salaryAnnual;
      const p1Contrib = earlyStopped ? 0 : Math.min(curSalary, 360000) * 0.08;
      const p2Contrib = earlyStopped ? 0 : profile.pillar2MonthlyContrib * 12;
      const p3Contrib = earlyStopped ? 0 : clamp(profile.pillar3AnnualContrib, 0, 12000);
      const liqContrib = earlyStopped ? 0 : extraAnnualSaving;

      p1Bal = p1Bal * (1 + 0.012) + p1Contrib;
      p2Bal = p2Bal * (1 + baseRealReturn) + p2Contrib;
      p3Bal = p3Bal * (1 + baseRealReturn) + p3Contrib;
      liquidBal = liquidBal * (1 + baseRealReturn) + liqContrib;

      // 扣除规划中的家庭重大支出（子女教育 / 换房装修 / 父母医疗照护）
      const me = profile.majorEvents;
      if (me) {
        let majorSpend = 0;
        if (me.educationWan > 0 && idx === me.educationInYears) majorSpend += me.educationWan * 10000;
        if (me.housingUpgradeWan > 0 && idx === me.housingInYears) majorSpend += me.housingUpgradeWan * 10000;
        if (me.parentCareWan > 0 && idx === me.parentCareInYears) majorSpend += me.parentCareWan * 10000;
        if (majorSpend > 0) {
          liquidBal = Math.max(0, liquidBal - majorSpend);
        }
      }

      // Save More Tomorrow：加薪增量按比例自动增加养老定投
      const nextSalary = salaryAnnual * (1 + realSalaryGrowth);
      if (nextSalary > salaryAnnual && saveMorePct > 0) {
        extraAnnualSaving += (nextSalary - salaryAnnual) * (saveMorePct / 100);
      }
      salaryAnnual = nextSalary;

      const point: CashflowPoint = {
        age,
        year,
        isRetired: false,
        salaryIncome: curSalary * inflFactor,
        pillar1Income: 0,
        pillar2Income: 0,
        pillar3Income: 0,
        financialDrawdown: 0,
        totalRetirementIncome: 0,
        basicLivingExpense: profile.goals.basicLivingMonthly * 12 * inflFactor,
        medicalExpense: profile.goals.medicalCareMonthly * 12 * inflFactor,
        lifestyleExpense: profile.goals.lifestyleMonthly * 12 * inflFactor,
        mortgageExpense: mortgageExpenseReal * inflFactor,
        totalRetirementNeed: 0,
        annualGap: 0,
        pillar1Balance: p1Bal * inflFactor,
        pillar2Balance: p2Bal * inflFactor,
        pillar3Balance: p3Bal * inflFactor,
        liquidBalance: liquidBal * inflFactor,
        totalFinancialWealth: (p2Bal + p3Bal + liquidBal) * inflFactor,
      };
      points.push(point);

      if (age === effectiveRetireAge - 1) {
        wealthAtRetirement = p2Bal + p3Bal + liquidBal;
      }
    } else {
      if (age === effectiveRetireAge && yearsToRetirement === 0) {
        wealthAtRetirement = p2Bal + p3Bal + liquidBal;
      }

      const yearsInRetirement = age - effectiveRetireAge;
      const remainYears = Math.max(1, targetLifeExp - age + 1);

      // 支出端（医疗照护随高龄自然递增 + 压力情景冲击）
      const basicAnnual = profile.goals.basicLivingMonthly * 12;
      const medicalAgeFactor = age >= 80 ? 1.45 : age >= 70 ? 1.2 : 1.0;
      const shock =
        scenario.medicalShockAmount &&
        scenario.medicalShockAge &&
        age >= scenario.medicalShockAge &&
        age < scenario.medicalShockAge + 5
          ? scenario.medicalShockAmount
          : 0;
      const medicalAnnual = profile.goals.medicalCareMonthly * 12 * medicalAgeFactor + shock;
      const lifestyleAnnual =
        profile.goals.lifestyleMonthly * 12 * (1 - clamp(lifestyleTrimPct, 0, 50) / 100);
      const totalNeedReal = basicAnnual + medicalAnnual + lifestyleAnnual + mortgageExpenseReal;

      // 第一支柱终身稳定收入
      const p1Annual = pillar1Estimate.totalMonthly * 12;

      // 投资收益（退休期更稳健）
      p2Bal = p2Bal * (1 + retiredRealReturn);
      p3Bal = p3Bal * (1 + retiredRealReturn);
      liquidBal = liquidBal * (1 + retiredRealReturn);

      // 计算需从二、三支柱及金融资产支取的金额
      const needFromPortfolio = Math.max(0, totalNeedReal - p1Annual);

      // 计划内支取顺序：先按剩余年限平滑领取第二支柱 -> 普通金融资产 -> 第三支柱（税率3%尽量延后复利）
      let remaining = needFromPortfolio;
      const p2Draw = Math.min(p2Bal, Math.min(remaining, p2Bal / remainYears * 1.15));
      p2Bal -= p2Draw;
      remaining -= p2Draw;

      const liqDraw = Math.min(liquidBal, remaining);
      liquidBal -= liqDraw;
      remaining -= liqDraw;

      // 第三支柱领取扣除 3% 个人所得税
      const p3GrossNeeded = remaining / 0.97;
      const p3GrossDraw = Math.min(p3Bal, p3GrossNeeded);
      const p3NetDraw = p3GrossDraw * 0.97;
      p3Bal -= p3GrossDraw;
      remaining -= p3NetDraw;

      // 如第二支柱仍有余额可兜底剩余缺口
      let p2Extra = 0;
      if (remaining > 0 && p2Bal > 0) {
        p2Extra = Math.min(p2Bal, remaining);
        p2Bal -= p2Extra;
        remaining -= p2Extra;
      }

      const totalPortfolioCovered = p2Draw + p2Extra + p3NetDraw + liqDraw;
      const totalIncomeReal = p1Annual + totalPortfolioCovered;
      const annualGapReal = totalIncomeReal - totalNeedReal;

      if (annualGapReal < -100 && depletionAge === null) {
        depletionAge = age;
      }

      cumulativeGap += annualGapReal;
      totalRetireNeedSum += totalNeedReal;
      totalRetireCoveredSum += Math.min(totalIncomeReal, totalNeedReal);

      const point: CashflowPoint = {
        age,
        year,
        isRetired: true,
        salaryIncome: 0,
        pillar1Income: p1Annual * inflFactor,
        pillar2Income: (p2Draw + p2Extra) * inflFactor,
        pillar3Income: p3NetDraw * inflFactor,
        financialDrawdown: liqDraw * inflFactor,
        totalRetirementIncome: totalIncomeReal * inflFactor,
        basicLivingExpense: basicAnnual * inflFactor,
        medicalExpense: medicalAnnual * inflFactor,
        lifestyleExpense: lifestyleAnnual * inflFactor,
        mortgageExpense: mortgageExpenseReal * inflFactor,
        totalRetirementNeed: totalNeedReal * inflFactor,
        annualGap: annualGapReal * inflFactor,
        pillar1Balance: Math.max(0, p1Bal * (1 - yearsInRetirement / 40)) * inflFactor,
        pillar2Balance: p2Bal * inflFactor,
        pillar3Balance: p3Bal * inflFactor,
        liquidBalance: liquidBal * inflFactor,
        totalFinancialWealth: (p2Bal + p3Bal + liquidBal) * inflFactor,
      };
      points.push(point);

      if (firstRetirePoint === null) {
        firstRetirePoint = {
          ...point,
          pillar1Income: p1Annual,
          pillar2Income: p2Draw + p2Extra,
          pillar3Income: p3NetDraw,
          financialDrawdown: liqDraw,
          totalRetirementIncome: totalIncomeReal,
          totalRetirementNeed: totalNeedReal,
          annualGap: annualGapReal,
        };
      }
    }
  }

  const firstIncome = firstRetirePoint?.totalRetirementIncome ?? 0;
  const firstNeed = firstRetirePoint?.totalRetirementNeed ?? 1;
  const fundingRatioPct =
    totalRetireNeedSum > 0 ? clamp((totalRetireCoveredSum / totalRetireNeedSum) * 100, 0, 100) : 100;

  const terminalWealth = Math.max(0, p2Bal + p3Bal + liquidBal);

  const p1Share = firstIncome > 0 ? ((firstRetirePoint?.pillar1Income ?? 0) / firstIncome) * 100 : 0;
  const p2Share = firstIncome > 0 ? ((firstRetirePoint?.pillar2Income ?? 0) / firstIncome) * 100 : 0;
  const p3Share = firstIncome > 0 ? ((firstRetirePoint?.pillar3Income ?? 0) / firstIncome) * 100 : 0;
  const liqShare = Math.max(0, 100 - p1Share - p2Share - p3Share);

  const vulnerabilities: string[] = [];
  if (depletionAge !== null) {
    vulnerabilities.push(`按当前条件，资金可能在 ${depletionAge} 岁左右开始不够用，试试多工作 1~2 年或每月多存一点。`);
  }
  if (!profile.hasLongTermCareInsurance) {
    vulnerabilities.push('尚未配置长期护理保障，建议顺手留意当地的惠民保或长护险，防住大额照护开销。');
  }
  if (profile.pillar2Balance === 0 && profile.pillar2MonthlyContrib === 0) {
    vulnerabilities.push('您目前没有企业/职业年金，退休收入会更依赖基本养老金和个人储蓄。');
  }
  if (yearsToRetirement <= 5) {
    vulnerabilities.push('离退休已经不远，建议提前把近 2~3 年要用的生活费挪到更稳健的资产里。');
  }
  if (terminalWealth < profile.goals.bequestTargetWan * 10000) {
    vulnerabilities.push(`预计留给家人的余额低于您设定的心愿目标（${profile.goals.bequestTargetWan} 万元）。`);
  }
  if (vulnerabilities.length === 0) {
    vulnerabilities.push('当前安排很稳健，只要保持低费用、不折腾，每年复核一次就足够安心。');
  }

  return {
    scenarioId,
    scenarioLabel: scenario.label,
    points,
    effectiveRetireAge,
    yearsToRetirement,
    retirementYears,
    firstRetireMonthIncome: firstIncome / 12,
    firstRetireMonthNeed: firstNeed / 12,
    firstRetireMonthGap: (firstIncome - firstNeed) / 12,
    cumulativeGap,
    fundingRatioPct,
    depletionAge,
    wealthAtRetirement,
    terminalWealth,
    pillar1Estimate,
    pillarIncomeMix: {
      pillar1Pct: Math.round(p1Share),
      pillar2Pct: Math.round(p2Share),
      pillar3Pct: Math.round(p3Share),
      liquidPct: Math.round(liqShare),
    },
    vulnerabilities,
  };
}

/** 计算与年龄匹配的储蓄年薪倍数里程碑及应急金体检 */
export function computeSavingsMilestone(profile: UserProfile): SavingsMilestone {
  const benchmarks = [
    { age: 30, multiple: 1.0 },
    { age: 40, multiple: 2.5 },
    { age: 50, multiple: 5.0 },
    { age: 60, multiple: 7.5 },
  ];
  const age = clamp(profile.age, 22, 70);
  let targetMultiple = 1.0;
  if (age <= 30) {
    targetMultiple = Math.max(0.3, (age - 22) * (1.0 / 8));
  } else if (age <= 40) {
    targetMultiple = 1.0 + ((age - 30) / 10) * 1.5;
  } else if (age <= 50) {
    targetMultiple = 2.5 + ((age - 40) / 10) * 2.5;
  } else if (age <= 60) {
    targetMultiple = 5.0 + ((age - 50) / 10) * 2.5;
  } else {
    targetMultiple = 7.5 + Math.min(2.0, (age - 60) * 0.2);
  }
  targetMultiple = Math.round(targetMultiple * 10) / 10;

  const annualSalary = Math.max(1, profile.monthlySalary * 12);
  const currentSavedTotal =
    Math.max(0, profile.pillar2Balance) +
    Math.max(0, profile.pillar3Balance) +
    Math.max(0, profile.liquidAssets);
  const currentMultiple = Math.round((currentSavedTotal / annualSalary) * 10) / 10;
  const targetAmount = targetMultiple * annualSalary;
  const gapAmount = currentSavedTotal - targetAmount;

  let status: SavingsMilestone['status'] = 'on_track';
  if (currentMultiple >= targetMultiple * 1.05) status = 'ahead';
  else if (currentMultiple < targetMultiple * 0.8) status = 'catch_up';

  const monthlyCoreNeed = Math.max(
    3000,
    profile.goals.basicLivingMonthly + (profile.mortgageDebt > 0 ? profile.monthlyMortgagePayment : 0)
  );
  const emergencyMonthsCovered =
    Math.round((Math.max(0, profile.emergencyCash) / monthlyCoreNeed) * 10) / 10;
  const emergencyHealthy = emergencyMonthsCovered >= 6;

  return {
    currentMultiple,
    targetMultiple,
    currentSavedTotal,
    annualSalary,
    status,
    gapAmount,
    emergencyMonthsCovered,
    emergencyHealthy,
    benchmarks,
  };
}

/** 生成当前最值得用户优先做的 3 件具体小事 */
export function buildActionChecklist(
  profile: UserProfile,
  summary: ActuarialSummary,
  tax: TaxAnalysisResult,
  allocation: AllocationPlan,
  decumulation: DecumulationAnalysis
): ActionChecklistItem[] {
  const items: ActionChecklistItem[] = [];
  const milestone = computeSavingsMilestone(profile);

  if (!milestone.emergencyHealthy) {
    items.push({
      id: 'act_emergency',
      title: '先补厚家庭应急活钱',
      detail: `当前应急金约够 ${milestone.emergencyMonthsCovered} 个月开销，建议先攒到 6 个月以上，遇事不慌。`,
      impactLabel: '守住底线',
      priority: 'high',
      route: 'plan',
    });
  }

  if (summary.depletionAge !== null) {
    items.push({
      id: 'act_gap',
      title: '微调储蓄或退休时间',
      detail: `当前测算约 ${summary.depletionAge} 岁开始吃紧，多干 1~2 年或涨薪多存 25% 就能明显改善。`,
      impactLabel: '补足缺口',
      priority: 'high',
      route: 'plan',
    });
  }

  if (tax.marginalTaxRate >= 0.1 && profile.pillar3AnnualContrib < 12000) {
    const extra = 12000 - profile.pillar3AnnualContrib;
    const moreSaved = Math.round(extra * tax.marginalTaxRate);
    items.push({
      id: 'act_tax',
      title: '用足个人养老金抵税额度',
      detail: `今年还剩 ¥${extra.toLocaleString()} 额度未用，补齐大约可多省 ¥${moreSaved.toLocaleString()} 个税。`,
      impactLabel: `多省 ¥${moreSaved.toLocaleString()}`,
      priority: 'medium',
      route: 'invest',
    });
  }

  if (!profile.hasLongTermCareInsurance) {
    items.push({
      id: 'act_ltc',
      title: '留意长期护理保障',
      detail: '防住晚年大额照护开销，还能额外享每年最高 ¥2,400 税前扣除。',
      impactLabel: '健康兜底',
      priority: 'medium',
      route: 'invest',
    });
  }

  if (summary.yearsToRetirement <= 6 && decumulation.floorCoveragePct < 90) {
    items.push({
      id: 'act_paycheck',
      title: '提前安排退休月度工资单',
      detail: `目前固定月领覆盖刚需 ${Math.round(decumulation.floorCoveragePct)}%，可评估把部分积蓄转成终身月薪。`,
      impactLabel: '稳健领取',
      priority: 'high',
      route: 'retire',
    });
  }

  if (items.length < 3) {
    items.push({
      id: 'act_low_fee',
      title: '坚持低费率与定期检查',
      detail: `保持当前 ${allocation.recommendedEquityPct}% 成长比例，优先选 Y 份额指数与国债等透明低费工具。`,
      impactLabel: '长期多留钱',
      priority: 'good',
      route: 'invest',
    });
  }

  if (items.length < 3) {
    items.push({
      id: 'act_retire_preview',
      title: '预演退休后的每月工资单',
      detail: `预计退休后每月自动到账约 ¥${Math.round(decumulation.paycheck.totalMonthly).toLocaleString()}，提前心中有数。`,
      impactLabel: '提前安心',
      priority: 'good',
      route: 'retire',
    });
  }

  return items.slice(0, 3);
}
