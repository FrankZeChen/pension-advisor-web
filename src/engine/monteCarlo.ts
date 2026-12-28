import type { MonteCarloBandPoint, MonteCarloResult, StressScenarioId, UserProfile } from '../types/pension';
import { clamp } from '../utils/format';
import { getScenarioConfig } from './actuarial';
import { estimatePillar1Pension } from './taxAndPolicy';

/** 确定性伪随机数生成器 (Mulberry32)，保证相同输入得到一致可复现的模拟结果 */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = clamp(Math.floor((sorted.length - 1) * p), 0, sorted.length - 1);
  return sorted[idx];
}

export function runMonteCarloSimulation(
  profile: UserProfile,
  scenarioId: StressScenarioId,
  expectedRealReturnPct: number,
  expectedVolatilityPct: number,
  runs = 400
): MonteCarloResult {
  const scenario = getScenarioConfig(scenarioId);
  const seed =
    profile.age * 97 +
    Math.round(profile.liquidAssets / 1000) +
    Math.round(profile.monthlySalary) +
    profile.delayRetirementYears * 31 +
    scenarioId.length * 17;
  const rng = createSeededRng(seed);

  const effectiveRetireAge = clamp(profile.retirementAge + profile.delayRetirementYears, profile.age, 70);
  const coupleBufferYears = profile.planningMode === 'couple' ? 4 : 0;
  const targetLifeExp = Math.max(
    effectiveRetireAge + 5,
    scenario.lifeExpectancyOverride ?? (profile.lifeExpectancy + coupleBufferYears)
  );
  const totalYears = Math.max(1, targetLifeExp - profile.age);

  const muAccum = clamp(expectedRealReturnPct + scenario.returnDeltaPct, -2, 10) / 100;
  const muRetire = Math.max(-0.01, muAccum - 0.012);
  const volAccum = clamp(expectedVolatilityPct, 4, 24) / 100;
  const volRetire = Math.max(0.035, volAccum * 0.65);

  const realSalaryGrowth = clamp(profile.salaryGrowthRate - profile.inflationRate, -2, 6) / 100;
  const pillar1Est = estimatePillar1Pension(profile, profile.delayRetirementYears);
  const p1Annual = pillar1Est.totalMonthly * 12;

  const wealthByAge: number[][] = Array.from({ length: totalYears + 1 }, () => []);
  let successCount = 0;
  const depletionAges: number[] = [];

  for (let r = 0; r < runs; r++) {
    let wealth = Math.max(0, profile.pillar2Balance + profile.pillar3Balance + profile.liquidAssets);
    let salaryAnnual = Math.max(0, profile.monthlySalary * 12);
    let extraAnnual = Math.max(0, (profile.extraMonthlySaving + profile.plannedExtraSavingBoost) * 12);
    let depletedAt: number | null = null;

    wealthByAge[0].push(wealth);

    for (let step = 1; step <= totalYears; step++) {
      const age = profile.age + step;
      const isRetired = age > effectiveRetireAge;
      const z = sampleNormal(rng);
      const ret = isRetired ? muRetire + volRetire * z : muAccum + volAccum * z;

      wealth = Math.max(0, wealth * (1 + clamp(ret, -0.45, 0.55)));

      if (!isRetired) {
        const earlyStopped =
          scenario.earlyStopYears !== undefined &&
          effectiveRetireAge - age < scenario.earlyStopYears;
        if (!earlyStopped) {
          const p2Add = profile.pillar2MonthlyContrib * 12;
          const p3Add = clamp(profile.pillar3AnnualContrib, 0, 12000);
          wealth += p2Add + p3Add + extraAnnual;
        }
        const nextSalary = salaryAnnual * (1 + realSalaryGrowth);
        if (nextSalary > salaryAnnual && profile.saveMoreTomorrowPct > 0) {
          extraAnnual += (nextSalary - salaryAnnual) * (profile.saveMoreTomorrowPct / 100);
        }
        salaryAnnual = nextSalary;
      } else {
        const medicalAgeFactor = age >= 80 ? 1.45 : age >= 70 ? 1.2 : 1.0;
        const shock =
          scenario.medicalShockAmount &&
          scenario.medicalShockAge &&
          age >= scenario.medicalShockAge &&
          age < scenario.medicalShockAge + 5
            ? scenario.medicalShockAmount
            : 0;
        const mortgage = step <= profile.mortgageYearsLeft && profile.mortgageDebt > 0
          ? profile.monthlyMortgagePayment * 12
          : 0;
        const totalNeed =
          profile.goals.basicLivingMonthly * 12 +
          profile.goals.medicalCareMonthly * 12 * medicalAgeFactor +
          profile.goals.lifestyleMonthly * 12 * (1 - clamp(profile.lifestyleTrimPct, 0, 50) / 100) +
          mortgage +
          shock;
        const draw = Math.max(0, totalNeed - p1Annual);
        if (wealth >= draw) {
          wealth -= draw;
        } else {
          wealth = 0;
          if (depletedAt === null) depletedAt = age;
        }
      }

      wealthByAge[step].push(wealth);
    }

    if (depletedAt === null) {
      successCount++;
    } else {
      depletionAges.push(depletedAt);
    }
  }

  const bands: MonteCarloBandPoint[] = wealthByAge.map((arr, step) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return {
      age: profile.age + step,
      p10: percentile(sorted, 0.1),
      p25: percentile(sorted, 0.25),
      p50: percentile(sorted, 0.5),
      p75: percentile(sorted, 0.75),
      p90: percentile(sorted, 0.9),
    };
  });

  const terminalSorted = [...wealthByAge[totalYears]].sort((a, b) => a - b);
  const depSorted = [...depletionAges].sort((a, b) => a - b);

  return {
    runs,
    successRatePct: Math.round((successCount / runs) * 1000) / 10,
    medianTerminalWealth: percentile(terminalSorted, 0.5),
    p10TerminalWealth: percentile(terminalSorted, 0.1),
    p90TerminalWealth: percentile(terminalSorted, 0.9),
    depletionRiskAgeMedian: depSorted.length > 0 ? depSorted[Math.floor(depSorted.length / 2)] : null,
    bands,
  };
}
