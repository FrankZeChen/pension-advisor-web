export type OccupationStability = 'bond_like' | 'balanced' | 'stock_like' | 'flexible';

export type Gender = 'neutral' | 'male' | 'female';

export type ViewFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type StressScenarioId =
  | 'baseline'
  | 'low_return'
  | 'high_inflation'
  | 'longevity_100'
  | 'medical_shock'
  | 'early_stop';

export type NavRoute = 'overview' | 'plan' | 'invest' | 'retire';

export type AuthorizationLevel = 'advisory_only' | 'threshold_auto' | 'dual_confirm';

export type GlidePathStyle = 'classic' | 'estrada_u';

export type PlanningMode = 'individual' | 'couple';

export type LifePathId = 'freedom' | 'steady' | 'guardian';

export interface MajorLifeEvents {
  /** 子女教育预留（万元）与距今年数 */
  educationWan: number;
  educationInYears: number;
  /** 换房/装修预留（万元）与距今年数 */
  housingUpgradeWan: number;
  housingInYears: number;
  /** 父母医疗/照护预留（万元）与距今年数 */
  parentCareWan: number;
  parentCareInYears: number;
}

export interface FourTierGoals {
  /** 1. 基本生活支出（元/月，现值购买力） */
  basicLivingMonthly: number;
  /** 2. 医疗与照护储备（元/月，现值购买力） */
  medicalCareMonthly: number;
  /** 3. 可选品质消费（元/月，现值购买力） */
  lifestyleMonthly: number;
  /** 4. 家庭赠与/遗赠目标（万元，现值购买力） */
  bequestTargetWan: number;
}

export interface UserProfile {
  id: string;
  name: string;
  tagline: string;
  personaSummary: string;
  age: number;
  gender: Gender;
  /** 预期退休年龄 */
  retirementAge: number;
  /** 预期寿命 */
  lifeExpectancy: number;
  /** 人力资本稳定性（对应论文二 Bodie, Merton & Samuelson 1992） */
  occupationStability: OccupationStability;
  occupationLabel: string;
  /** 税前月薪（元） */
  monthlySalary: number;
  /** 预期名义薪资年增长率（%） */
  salaryGrowthRate: number;
  /** 通胀假设（%） */
  inflationRate: number;
  /** 规划模式：个人 / 夫妻共同（夫妻模式自动多预留 4 年联合长寿缓冲） */
  planningMode: PlanningMode;
  /** 家庭重大支出预留（纳入生命周期资金统筹） */
  majorEvents: MajorLifeEvents;
  /** 是否已有配偶/家庭合并规划 */
  hasSpouse: boolean;
  /** 家庭抚养/赡养压力备注 */
  familyResponsibility: string;
  /** 所在城市层级（影响社平工资基数估算） */
  cityTier: 'tier1' | 'tier2' | 'tier3';

  // 三支柱与家庭资产（单位：元）
  /** 第一支柱：基本养老保险个人账户累计余额 */
  pillar1Balance: number;
  /** 第一支柱：已缴费年限 */
  pillar1YearsPaid: number;
  /** 第一支柱：缴费基数比例（如 1.0 代表社平 100%，范围 0.6~3.0） */
  pillar1ContributionIndex: number;

  /** 第二支柱：企业/职业年金余额 */
  pillar2Balance: number;
  /** 第二支柱：月缴存总额（个人+单位） */
  pillar2MonthlyContrib: number;

  /** 第三支柱：个人养老金账户余额 */
  pillar3Balance: number;
  /** 第三支柱：个人养老金年度缴存（上限 12,000 元） */
  pillar3AnnualContrib: number;

  /** 个人可投资金融资产（基金/存款/理财/国债等） */
  liquidAssets: number;
  /** 个人额外月度养老定投金额 */
  extraMonthlySaving: number;
  /** 应急备用金（独立于长期养老组合） */
  emergencyCash: number;

  // 住房与负债（论文二：我国城镇居民住房占总资产约70%，Cocco 2005 / Yao & Zhang 2005）
  /** 房产市场估值（元） */
  housingValue: number;
  /** 剩余房贷余额（元） */
  mortgageDebt: number;
  /** 每月房贷支出（元） */
  monthlyMortgagePayment: number;
  /** 房贷剩余年数 */
  mortgageYearsLeft: number;

  // 保障状况
  hasBasicMedical: boolean;
  hasCriticalIllnessOrHuiminbao: boolean;
  hasLongTermCareInsurance: boolean;

  // 行为与认知偏好（论文二 行为认知维度）
  /** 损失厌恶程度 1(高风险承受) ~ 5(极度厌恶亏损) */
  lossAversion: number;
  /** 账户查看频率（论文二 Benartzi & Thaler 1995 短视损失厌恶） */
  viewFrequency: ViewFrequency;
  /** 遗赠意愿 1(优先自身消费) ~ 5(强烈希望留给子女) */
  bequestIntent: number;
  /** 投资经验描述 */
  investmentExperience: 'novice' | 'intermediate' | 'experienced';

  // 目标设置
  /** 目标替代率（退休后支出 / 退休前税前收入，%） */
  targetReplacementRate: number;
  /** 四层目标拆分 */
  goals: FourTierGoals;

  // 规划调节杠杆（用于缺口敏感性对比与 Save More Tomorrow）
  /** 延迟退休调整年数（0~5年） */
  delayRetirementYears: number;
  /** 加薪多存比例 Save More Tomorrow（% of raise） */
  saveMoreTomorrowPct: number;
  /** 计划额外月增储（元） */
  plannedExtraSavingBoost: number;
  /** 非必要消费适度调减（%） */
  lifestyleTrimPct: number;
}

export interface TaxAnalysisResult {
  annualGrossIncome: number;
  estimatedTaxableIncome: number;
  marginalTaxRate: number;
  pillar3Contrib: number;
  annualTaxSaved: number;
  yearsToRetirement: number;
  /** 假设年化税前回报下的退休时账户终值（个人养老金 vs 普通应税账户同额投入） */
  p3GrossTerminal: number;
  p3NetTerminalAfter3Pct: number;
  ordinaryAfterTaxTerminal: number;
  netTaxAdvantage: number;
  /** 按月领或按年领估算 */
  recommendationLevel: 'strong' | 'moderate' | 'cautious';
  adviceSummary: string;
  tierTable: {
    rateLabel: string;
    taxRate: number;
    annualTaxSaved: number;
    netGainVs3Pct: number;
  }[];
}

export interface Pillar1Estimate {
  effectiveRetireAge: number;
  divisorMonths: number;
  yearsAtRetire: number;
  basicPensionMonthly: number;
  personalAccountMonthly: number;
  totalMonthly: number;
  replacementRatePct: number;
  /** 延迟1年退休带来的养老金增幅（%） */
  delay1YrBoostPct: number;
}

export interface CashflowPoint {
  age: number;
  year: number;
  isRetired: boolean;
  /** 收入端（年度，单位：元） */
  salaryIncome: number;
  pillar1Income: number;
  pillar2Income: number;
  pillar3Income: number;
  financialDrawdown: number;
  totalRetirementIncome: number;
  /** 支出端 */
  basicLivingExpense: number;
  medicalExpense: number;
  lifestyleExpense: number;
  mortgageExpense: number;
  totalRetirementNeed: number;
  /** 缺口/盈余（正为盈余，负为缺口） */
  annualGap: number;
  /** 各账户年末余额 */
  pillar1Balance: number;
  pillar2Balance: number;
  pillar3Balance: number;
  liquidBalance: number;
  totalFinancialWealth: number;
}

export interface ActuarialSummary {
  scenarioId: StressScenarioId;
  scenarioLabel: string;
  points: CashflowPoint[];
  effectiveRetireAge: number;
  yearsToRetirement: number;
  retirementYears: number;
  /** 退休首年总月收入 vs 总月需求（现值购买力） */
  firstRetireMonthIncome: number;
  firstRetireMonthNeed: number;
  firstRetireMonthGap: number;
  /** 全退休期累计缺口（负）或盈余（正），现值购买力 */
  cumulativeGap: number;
  /** 资金充足度（退休期总覆盖比例，%） */
  fundingRatioPct: number;
  /** 资产首次耗尽年龄（null 表示全程未耗尽） */
  depletionAge: number | null;
  /** 退休时总金融资产（含二三支柱和可投资产） */
  wealthAtRetirement: number;
  /** 预期寿命终点剩余资产（可用于遗赠） */
  terminalWealth: number;
  /** 第一支柱估算明细 */
  pillar1Estimate: Pillar1Estimate;
  /** 三支柱退休首年收入占比（%） */
  pillarIncomeMix: {
    pillar1Pct: number;
    pillar2Pct: number;
    pillar3Pct: number;
    liquidPct: number;
  };
  /** 风险脆弱点诊断文案 */
  vulnerabilities: string[];
}

export interface MonteCarloBandPoint {
  age: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
}

export interface MonteCarloResult {
  runs: number;
  successRatePct: number;
  medianTerminalWealth: number;
  p10TerminalWealth: number;
  p90TerminalWealth: number;
  depletionRiskAgeMedian: number | null;
  bands: MonteCarloBandPoint[];
}

export interface GlidePathAdjustment {
  factor: string;
  deltaPct: number;
  reason: string;
}

export interface GlidePathPoint {
  age: number;
  traditionalEquityPct: number;
  personalizedEquityPct: number;
  estradaUEquityPct: number;
}

export interface FunctionalBucket {
  id: 'equity' | 'fixed_inflation' | 'liquidity_medical' | 'protection';
  name: string;
  weightPct: number;
  role: string;
  targetVehicles: string;
  color: string;
}

export interface AllocationPlan {
  recommendedEquityPct: number;
  recommendedBondPct: number;
  recommendedInflationPct: number;
  recommendedCashPct: number;
  traditionalEquityPct: number;
  housingShareOfTotalAssetsPct: number;
  totalGrossAssets: number;
  totalNetWorth: number;
  expectedAnnualRealReturnPct: number;
  expectedAnnualVolatilityPct: number;
  adjustments: GlidePathAdjustment[];
  glidePath: GlidePathPoint[];
  buckets: FunctionalBucket[];
  /** 资产位置建议（三支柱税优账户摆放） */
  assetLocationTips: {
    account: string;
    recommendedAsset: string;
    reason: string;
  }[];
  /** 当前模拟持仓权重（用于再平衡模块对比） */
  defaultTargetWeights: {
    key: 'cn_equity' | 'global_equity' | 'inflation_bond' | 'short_bond' | 'cash';
    label: string;
    targetPct: number;
    color: string;
  }[];
}

export interface ProductCandidate {
  id: string;
  name: string;
  code: string;
  category: 'fund' | 'bank' | 'bond' | 'insurance' | 'health' | 'annuity_p2';
  categoryLabel: string;
  isPillar3Eligible: boolean;
  annualFeePct: number;
  expectedVolatility: '低' | '中低' | '中' | '中高' | '高';
  lockPeriod: string;
  minAmount: string;
  roleDescription: string;
  transparencyNote: string;
  highlightTag: string;
}

export interface RebalanceRecord {
  id: string;
  timestamp: string;
  triggerType: 'drift' | 'life_event' | 'annual_review' | 'authorization_change';
  title: string;
  detail: string;
  maxDriftPct: number;
  actionSummary: string;
  authorizedBy: string;
}

export interface DecumulationStrategyPoint {
  age: number;
  bengen4Income: number;
  bengen4Wealth: number;
  guardrailIncome: number;
  guardrailWealth: number;
  bucketIncome: number;
  bucketWealth: number;
}

export interface SavingsMilestone {
  currentMultiple: number;
  targetMultiple: number;
  currentSavedTotal: number;
  annualSalary: number;
  status: 'ahead' | 'on_track' | 'catch_up';
  gapAmount: number;
  emergencyMonthsCovered: number;
  emergencyHealthy: boolean;
  benchmarks: { age: number; multiple: number }[];
}

export interface ActionChecklistItem {
  id: string;
  title: string;
  detail: string;
  impactLabel: string;
  priority: 'high' | 'medium' | 'good';
  route: NavRoute;
}

export interface PaycheckBreakdown {
  totalMonthly: number;
  pillar1Monthly: number;
  annuityMonthly: number;
  autoDrawdownMonthly: number;
  essentialMonthly: number;
  lifestyleMonthly: number;
  essentialCoveragePct: number;
  totalCoveragePct: number;
  guaranteedSharePct: number;
}

export interface DecumulationAnalysis {
  /** 刚性基本+医疗月支出 */
  essentialMonthlyNeed: number;
  /** 稳定终身收入（第一支柱+可选年金） */
  guaranteedMonthlyIncome: number;
  /** 刚性底线覆盖率（%） */
  floorCoveragePct: number;
  /** 模拟月度工资单拆解 */
  paycheck: PaycheckBreakdown;
  /** 年金化模拟结果 */
  annuityPurchaseAmount: number;
  annuityMonthlyPayout: number;
  remainingLiquidAfterAnnuity: number;
  annuityBreakEvenAge: number;
  /** 三策略比较 */
  comparison: DecumulationStrategyPoint[];
  bengenDepleteAge: number | null;
  guardrailDepleteAge: number | null;
  bucketDepleteAge: number | null;
  bengenTerminalWealth: number;
  guardrailTerminalWealth: number;
  bucketTerminalWealth: number;
  /** 跨账户税优领取顺序 */
  withdrawalOrder: {
    step: number;
    account: string;
    taxRule: string;
    strategy: string;
  }[];
  earlyWithdrawalRules: string[];
}

export interface BehavioralPledge {
  signed: boolean;
  signedAt: string | null;
  maxDrawdownToleranceText: string;
  coolDownHours: number;
  saveMoreTomorrowEnabled: boolean;
  saveMoreTomorrowRatePct: number;
  userNote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  dataAnchors?: { label: string; value: string }[];
  supervisionNote?: string;
}

export interface LifeEventTemplate {
  id: string;
  title: string;
  iconName: string;
  shortDesc: string;
  impactSummary: string;
  apply: (profile: UserProfile) => Partial<UserProfile>;
}

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: { id: string; label: string }[];
  correctId: string;
  explanation: string;
}

export interface GlossaryItem {
  term: string;
  plainTitle: string;
  explanation: string;
  tag: '账户与省税' | '风险与保障' | '配置与领取' | '心态习惯';
}
