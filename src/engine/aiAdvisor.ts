import type {
  ActuarialSummary,
  AllocationPlan,
  ChatMessage,
  DecumulationAnalysis,
  MonteCarloResult,
  TaxAnalysisResult,
  UserProfile,
} from '../types/pension';
import { formatPct, formatWan, formatYuan } from '../utils/format';

export interface AdvisorContextBundle {
  profile: UserProfile;
  summary: ActuarialSummary;
  monteCarlo: MonteCarloResult;
  allocation: AllocationPlan;
  tax: TaxAnalysisResult;
  decumulation: DecumulationAnalysis;
}

const SUPERVISION_NOTE = '以下数据按您当前填写的情况实时测算，仅供参考，不构成正式投资或税务建议。';

export function generateAdvisorReply(question: string, ctx: AdvisorContextBundle): ChatMessage {
  const q = question.toLowerCase();
  const { profile, summary, monteCarlo, allocation, tax, decumulation } = ctx;
  const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

  let content = '';
  let anchors: { label: string; value: string }[] = [];

  if (q.includes('税') || q.includes('个人养老金') || q.includes('12000')) {
    content = `按您目前税前月薪 ${formatYuan(profile.monthlySalary)} 估算，适用税率档位大约在 **${Math.round(
      tax.marginalTaxRate * 100
    )}%**：\n\n• 每年存入 **${formatYuan(tax.pillar3Contrib)}**，今年预计可以少交 **${formatYuan(
      tax.annualTaxSaved
    )}** 个税。\n• 长期算下来，扣掉领取时的 3% 个税，到退休时比普通账户大约多留 **${formatWan(
      tax.netTaxAdvantage
    )}**。\n\n**给您的建议**：${tax.adviceSummary}`;
    anchors = [
      { label: '当前税率档', value: `${Math.round(tax.marginalTaxRate * 100)}%` },
      { label: '今年预计省税', value: formatYuan(tax.annualTaxSaved) },
      { label: '退休预计多留', value: formatWan(tax.netTaxAdvantage) },
    ];
  } else if (q.includes('缺口') || q.includes('够不够') || q.includes('退休') || q.includes('多少钱')) {
    const gapText =
      summary.depletionAge === null && summary.firstRetireMonthGap >= -1
        ? `预计可以**全额覆盖**您的目标支出，到 ${profile.lifeExpectancy} 岁还能留有约 **${formatWan(
            summary.terminalWealth
          )}**。`
        : `可能在 **${summary.depletionAge ?? summary.effectiveRetireAge} 岁**左右开始吃紧，首年每月大约差 **${formatYuan(
            Math.abs(summary.firstRetireMonthGap)
          )}**。`;

    content = `帮您算好了：\n\n• ${summary.effectiveRetireAge} 岁退休后，每月大约能领到 **${formatYuan(
      summary.firstRetireMonthIncome
    )}**（按今天的物价水平看），${gapText}\n• 综合各种行情波动看，**安心达成率约为 ${formatPct(
      monteCarlo.successRatePct
    )}**。\n\n**两个最轻松的改善办法**：多工作 1 年，基本养老金每月大约能多领 **${formatPct(
      summary.pillar1Estimate.delay1YrBoostPct
    )}**；或者打开「涨薪自动多存」，以后每次涨薪顺手存一点，几乎不费力。`;
    anchors = [
      { label: '安心达成率', value: formatPct(monteCarlo.successRatePct) },
      { label: '预计首年月领', value: formatYuan(summary.firstRetireMonthIncome) },
      { label: '多干1年多领', value: `+${formatPct(summary.pillar1Estimate.delay1YrBoostPct)}` },
    ];
  } else if (q.includes('跌') || q.includes('亏') || q.includes('害怕') || q.includes('卖')) {
    content = `看到账户变绿心里发慌，这太正常了。\n\n不过在决定卖掉前，先看三个定心丸：\n1. **时间站在您这边**：您离退休还有 **${summary.yearsToRetirement} 年**，现在下跌反而能用同样的钱买到更便宜的份额。\n2. **您的仓位已经留好了缓冲**：当前给您建议的成长资产比例是 **${allocation.recommendedEquityPct}%**，另外留有 **${allocation.recommendedCashPct}%** 活钱和应急金，不用靠低价卖基金应急。\n3. **先缓缓再做决定**：不妨把账户改成每季度看一次，给自己 48 小时冷静期，往往心态就平顺了。`;
    anchors = [
      { label: '距离退休', value: `${summary.yearsToRetirement}年` },
      { label: '成长资产比例', value: `${allocation.recommendedEquityPct}%` },
      { label: '应急活钱', value: formatWan(profile.emergencyCash) },
    ];
  } else if (q.includes('房') || q.includes('比例') || q.includes('配置') || q.includes('怎么买')) {
    const adjLines = allocation.adjustments
      .map((a) => `• **${a.factor}**：${a.deltaPct >= 0 ? '+' : ''}${a.deltaPct}%（${a.reason}）`)
      .join('\n');
    content = `结合您的整体情况，我们建议把长期成长资产控制在 **${allocation.recommendedEquityPct}%**，其余放在更稳健的债券和活钱里：\n\n${adjLines}\n\n目前房子占您家庭总资产的 **${formatPct(
      allocation.housingShareOfTotalAssetsPct
    )}**，我们已经帮您把这一点考虑进去了，不用再额外担心。`;
    anchors = [
      { label: '建议成长仓位', value: `${allocation.recommendedEquityPct}%` },
      { label: '稳健与活钱', value: `${100 - allocation.recommendedEquityPct}%` },
      { label: '房产占总资产', value: formatPct(allocation.housingShareOfTotalAssetsPct) },
    ];
  } else if (q.includes('年金') || q.includes('领取') || q.includes('怎么花') || q.includes('长寿') || q.includes('工资单')) {
    content = `退休后领钱，可以把零散账户变成一份**每月 15 日自动到账的模拟工资单**：\n\n• 预计每月合计到账 **${formatYuan(
      decumulation.paycheck.totalMonthly
    )}**（基本养老金 ${formatYuan(decumulation.paycheck.pillar1Monthly)} + 终身年金 ${formatYuan(
      decumulation.paycheck.annuityMonthly
    )} + 账户自动划转 ${formatYuan(decumulation.paycheck.autoDrawdownMonthly)}）。\n• 您的必须花（生活+医疗）为 **${formatYuan(
      decumulation.essentialMonthlyNeed
    )}/月**，目前固定到账部分已覆盖 **${formatPct(decumulation.floorCoveragePct, 0)}**。\n• 取钱顺序建议：先领基本养老金和年金 → 再花灵活活钱池 → 个人养老金按月慢领。`;
    anchors = [
      { label: '模拟月度工资单', value: formatYuan(decumulation.paycheck.totalMonthly) },
      { label: '固定覆盖刚需', value: formatPct(decumulation.floorCoveragePct, 0) },
      { label: '年金模拟月领', value: formatYuan(decumulation.annuityMonthlyPayout) },
    ];
  } else if (q.includes('够吗') || q.includes('攒') || q.includes('同龄') || q.includes('里程碑') || q.includes('应急')) {
    const annualSal = Math.max(1, profile.monthlySalary * 12);
    const saved = profile.pillar2Balance + profile.pillar3Balance + profile.liquidAssets;
    const mult = (saved / annualSal).toFixed(1);
    const emergencyM = (profile.emergencyCash / Math.max(3000, profile.goals.basicLivingMonthly + (profile.mortgageDebt > 0 ? profile.monthlyMortgagePayment : 0))).toFixed(1);
    content = `按目前的积蓄和收入比算：\n\n• 您当前已攒下约 **${mult} 倍年薪**（不含房产与基本养老金），应急活钱约够 **${emergencyM} 个月** 基础开销。\n• 建议平时保持 **6 个月以上** 的应急活钱，避免遇到突发情况被迫卖掉长期投资。\n• 您可以点进「总览」页查看不同年龄段的储蓄里程碑刻度。`;
    anchors = [
      { label: '当前积蓄倍数', value: `${mult} 倍年薪` },
      { label: '应急活钱', value: `${emergencyM} 个月` },
      { label: '家庭净资产', value: formatWan(allocation.totalNetWorth, 0) },
    ];
  } else if (q.includes('教育') || q.includes('换房') || q.includes('大事') || q.includes('父母')) {
    const me = profile.majorEvents;
    const totalMajor = (me?.educationWan ?? 0) + (me?.housingUpgradeWan ?? 0) + (me?.parentCareWan ?? 0);
    content = `把家庭大事提前放进计划里，算出来的退休数字才更靠谱：\n\n• 您目前预留的家庭重大支出合计 **${totalMajor} 万元**（子女教育 ${
      me?.educationWan ?? 0
    } 万 / 换房装修 ${me?.housingUpgradeWan ?? 0} 万 / 父母医疗 ${me?.parentCareWan ?? 0} 万）。\n• 可以在「定制规划 → 补充更多细节」里随时增减这些金额，右侧曲线会立刻重算影响。`;
    anchors = [
      { label: '大事支出合计', value: `${totalMajor} 万元` },
      { label: '安心达成率', value: formatPct(monteCarlo.successRatePct, 0) },
    ];
  } else {
    const greeting = profile.id === 'my_plan' ? '你好！' : `你好，${profile.name}！`;
    content = `${greeting}我已经实时算好了您的最新情况，您可以直接点下面的快捷问题，或用大白话问我：\n\n• “**我的养老金够不够？**”\n• “**今年存 12,000 元个人养老金能省多少税？**”\n• “**房子占比这么高，我该怎么配？**”\n• “**行情跌了我有点慌，怎么办？**”\n• “**退休后怎么领钱更划算？**”`;
    anchors = [
      { label: '安心达成率', value: formatPct(monteCarlo.successRatePct) },
      { label: '建议成长仓位', value: `${allocation.recommendedEquityPct}%` },
      { label: '预计首年月领', value: formatYuan(summary.firstRetireMonthIncome) },
    ];
  }

  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    role: 'assistant',
    content,
    timestamp: now,
    dataAnchors: anchors,
    supervisionNote: SUPERVISION_NOTE,
  };
}

/** 一句话自动更新用户画像 */
export function parseConversationalProfileUpdate(
  input: string,
  profile: UserProfile
): { patch: Partial<UserProfile>; feedback: string } {
  const patch: Partial<UserProfile> = {};
  const notes: string[] = [];

  const ageMatch = input.match(/(?:今年|我|年龄)?\s*(\d{2})\s*岁/);
  if (ageMatch) {
    const a = Number(ageMatch[1]);
    if (a >= 20 && a <= 75) {
      patch.age = a;
      notes.push(`年龄设为 ${a} 岁`);
    }
  }

  const salaryWanMatch = input.match(/(?:月薪|工资|月收入|收入)\D{0,4}(\d+(?:\.\d+)?)\s*万/);
  const salaryYuanMatch = input.match(/(?:月薪|工资|月收入|收入)\D{0,4}(\d{4,6})\s*元?/);
  if (salaryWanMatch) {
    const s = Math.round(Number(salaryWanMatch[1]) * 10000);
    patch.monthlySalary = s;
    notes.push(`税前月薪设为 ¥${s.toLocaleString()}`);
  } else if (salaryYuanMatch) {
    const s = Math.round(Number(salaryYuanMatch[1]));
    patch.monthlySalary = s;
    notes.push(`税前月薪设为 ¥${s.toLocaleString()}`);
  }

  const houseMatch = input.match(/(?:房|房产|住房)\D{0,6}(\d+(?:\.\d+)?)\s*万/);
  if (houseMatch) {
    const hv = Math.round(Number(houseMatch[1]) * 10000);
    patch.housingValue = hv;
    notes.push(`房子估值设为 ${houseMatch[1]} 万元`);
  }

  if (/(国企|央企|公务员|事业编|教师|医生|公立|体制内)/.test(input)) {
    patch.occupationStability = 'bond_like';
    patch.occupationLabel = '国企 / 事业单位（收入稳定）';
    notes.push('工作类型更新为「稳定型」');
  } else if (/(互联网|科技|金融|券商|创业|大厂|销售)/.test(input)) {
    patch.occupationStability = 'stock_like';
    patch.occupationLabel = '科技互联网 / 金融（收入随行情波动）';
    notes.push('工作类型更新为「波动型」');
  } else if (/(自由职业|灵活就业|自媒体|个体)/.test(input)) {
    patch.occupationStability = 'flexible';
    patch.occupationLabel = '自由职业 / 灵活就业';
    notes.push('工作类型更新为「自由职业」');
  }

  const retireMatch = input.match(/(\d{2})\s*岁?\s*退休/);
  if (retireMatch) {
    const r = Number(retireMatch[1]);
    if (r >= 50 && r <= 70) {
      patch.retirementAge = r;
      notes.push(`预计退休年龄设为 ${r} 岁`);
    }
  }

  if (/(怕亏|保守|不想亏|稳健|保本|慌)/.test(input)) {
    patch.lossAversion = Math.min(5, Math.max(4, profile.lossAversion));
    notes.push('偏好调整为「更稳妥」');
  } else if (/(能扛|激进|不怕波动|长期)/.test(input)) {
    patch.lossAversion = 2;
    notes.push('偏好调整为「更积极」');
  }

  const spendMatch = input.match(/(?:退休后|以后|养老)[^，。]{0,6}(\d{4,5})\s*(?:元|块)/);
  if (spendMatch) {
    const sp = Number(spendMatch[1]);
    patch.goals = {
      ...profile.goals,
      basicLivingMonthly: Math.round(sp * 0.65),
      medicalCareMonthly: Math.round(sp * 0.2),
      lifestyleMonthly: Math.round(sp * 0.15),
    };
    notes.push(`理想退休月开销设为 ¥${sp.toLocaleString()}`);
  }

  if (notes.length === 0) {
    return {
      patch: {},
      feedback:
        '可以试着说得再具体一点，比如：“我今年35岁，在国企上班，月薪2万，房子300万，想62岁退休，退休后每月花10000元。”',
    };
  }

  return {
    patch,
    feedback: `已帮您更新：\n${notes.map((n) => `• ${n}`).join('\n')}\n\n右侧数字和曲线已经同步刷新好了。`,
  };
}
