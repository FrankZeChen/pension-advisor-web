import type { GlossaryItem, LifeEventTemplate, QuizQuestion } from '../types/pension';

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1_compound',
    category: '复利常识',
    question:
      '假设养老账户存入 100 元，年利率 2%，一直不取也不追加。5 年后账户里的钱是多少？',
    options: [
      { id: 'a', label: '超过 110 元' },
      { id: 'b', label: '刚好 110 元' },
      { id: 'c', label: '少于 110 元' },
      { id: 'd', label: '不确定' },
    ],
    correctId: 'a',
    explanation:
      '答对了！从第 2 年起利息也会跟着生息，5 年后大约 110.41 元。养老通常要攒二三十年，时间越长，“利滚利”的力量越大。',
  },
  {
    id: 'q2_inflation',
    category: '物价与购买力',
    question:
      '如果存款年利率是 1%，而当年物价上涨（通胀）了 2%。一年后，这笔钱能买到的东西比今天多还是少？',
    options: [
      { id: 'a', label: '比今天多' },
      { id: 'b', label: '差不多' },
      { id: 'c', label: '比今天少' },
      { id: 'd', label: '不确定' },
    ],
    correctId: 'c',
    explanation:
      '答对了！即使每年物价温和上涨 2%~3%，30 年后同一笔钱的购买力也会缩水将近一半。所以长期养老钱不能全趴在低息活期里。',
  },
  {
    id: 'q3_diversify',
    category: '分散风险',
    question:
      '对大多数普通人来说，“只买一家公司的股票”和“买一篮子几百家公司的宽基基金”，哪一种通常更稳？',
    options: [
      { id: 'a', label: '单买一家公司更稳' },
      { id: 'b', label: '买一篮子宽基基金更稳' },
      { id: 'c', label: '风险一样' },
      { id: 'd', label: '不确定' },
    ],
    correctId: 'b',
    explanation:
      '答对了！不把鸡蛋放在一个篮子里，能大大降低单一公司出问题带来的损失。养老投资看重的是大比例配得稳，而不是猜哪只股票涨得快。',
  },
  {
    id: 'q4_eet',
    category: '个人养老金省税',
    question:
      '个人养老金缴存时可以抵税，但未来领钱时要交 3% 个税。如果目前年收入适用 3% 最低税率或免税，还值得硬凑满 12,000 元吗？',
    options: [
      { id: 'a', label: '当然，人人都该存满' },
      { id: 'b', label: '先算清再定：当下省得少、未来扣 3%，未必划算' },
      { id: 'c', label: '领钱时完全不用交税' },
      { id: 'd', label: '不确定' },
    ],
    correctId: 'b',
    explanation:
      '答对了！如果当前边际税率在 10% 以上（尤其 20%+），存个人养老金省税非常明显；但如果处于 3% 或免税档，保留取用灵活的普通低费率投资往往更自在。',
  },
  {
    id: 'q5_sequence',
    category: '退休领钱技巧',
    question:
      '两位刚退休的老人都有 100 万，每年固定取 5 万生活费。10 年平均回报都是 5%，但甲在退休第 1 年遇大跌，乙在第 10 年遇大跌。谁的钱更容易先花完？',
    options: [
      { id: 'a', label: '甲（刚退休就遇大跌）更容易花完' },
      { id: 'b', label: '乙（晚年才遇大跌）更容易花完' },
      { id: 'c', label: '平均值一样，剩下一样多' },
      { id: 'd', label: '不确定' },
    ],
    correctId: 'a',
    explanation:
      '答对了！边取钱边遇下跌时，不得不在低价卖出更多份额换生活费，后面涨回来也补不回本金。因此临近退休一定要提前留出 2~3 年的稳健生活费。',
  },
];

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: '替代率',
    plainTitle: '退休后每个月花的钱，占退休前工资的几成',
    explanation:
      '大多数家庭退休后把日常支出保持在退休前工资的 60%~80%，生活品质基本不会有落差。基本养老金通常覆盖其中一部分，剩下的需要企业年金和个人积蓄补上。',
    tag: '账户与省税',
  },
  {
    term: '个人养老金（第三支柱）',
    plainTitle: '国家给的专属省税养老小账户',
    explanation:
      '每年最多存 12,000 元，存进去的钱当年抵扣个税、中间收益暂不扣税，退休领取时按 3% 计税。对平时交税比例在 10% 及以上的上班族尤为划算。',
    tag: '账户与省税',
  },
  {
    term: '工作稳定度怎么影响投资',
    plainTitle: '铁饭碗更能扛波动，高波动行业宜稳一点',
    explanation:
      '如果您的工资很稳、不受股市影响，平时投资可以稍微积极一点；如果您的收入和奖金本身跟科技股或大环境同起同落，养老组合就要稳一些，避免双重打击。',
    tag: '风险与保障',
  },
  {
    term: '退休初期大跌风险',
    plainTitle: '刚退休遇到熊市，比年轻时遇到更伤人',
    explanation:
      '年轻时不取钱，跌下去还能慢慢等回来；刚退休要靠它发生活费，遇大跌容易被迫低价变现。提前留好 2~3 年的稳健现金桶是最实用的防护垫。',
    tag: '风险与保障',
  },
  {
    term: '费率差的力量',
    plainTitle: '每年少交 1% 手续费，30 年多留下一大笔',
    explanation:
      '就像温水煮青蛙，每年 1% 的管理费差在 30 年复利下可能少赚近四分之一。选宽基指数 Y 份额和国债等低费率工具，是最稳妥的“省出来就是赚到”。',
    tag: '配置与领取',
  },
  {
    term: '三笔钱分桶法',
    plainTitle: '短期生活费放活钱，长期钱安心去增值',
    explanation:
      '把退休资产分成“近 2~3 年的稳健生活费”和“中长期增值的成长仓”。股市不好时先花稳健池里的钱，等行情回暖再补满，心里踏实、资产也更耐花。',
    tag: '配置与领取',
  },
  {
    term: '涨薪多存',
    plainTitle: '今天不降生活品质，等明年涨薪再自动多存一点',
    explanation:
      '很多人觉得现在省钱太难，那就提前约定：以后每次加薪，先拿 20%~30% 自动划进养老账户，剩下的依然用来改善生活，不知不觉就能攒下很大一笔。',
    tag: '心态习惯',
  },
  {
    term: '少看盘、设冷静期',
    plainTitle: '越天天盯着涨跌，越容易在低点忍不住割肉',
    explanation:
      '人天生对亏钱的痛感远强于赚钱的快乐。把养老账户改成每个季度或每年看一次，遇大跌给自己定一个 48 小时冷静期，是守护长期收益最简单也最有效的办法。',
    tag: '心态习惯',
  },
];

export const LIFE_EVENT_TEMPLATES: LifeEventTemplate[] = [
  {
    id: 'evt_raise',
    title: '升职加薪（+20%）',
    iconName: 'TrendingUp',
    shortDesc: '月薪涨两成，顺势把加薪的一部分存进养老金',
    impactSummary: '更新月薪并同步提高每月定投，若适用中高税率可同时存满个人养老金。',
    apply: (p) => {
      const nextSalary = Math.round(p.monthlySalary * 1.2);
      const raise = nextSalary - p.monthlySalary;
      const autoBoost = Math.round((raise * (p.saveMoreTomorrowPct || 25)) / 100);
      return {
        monthlySalary: nextSalary,
        extraMonthlySaving: p.extraMonthlySaving + autoBoost,
        pillar3AnnualContrib: Math.min(12000, Math.max(p.pillar3AnnualContrib, 12000)),
      };
    },
  },
  {
    id: 'evt_child',
    title: '家里添丁 / 教育开支增加',
    iconName: 'Heart',
    shortDesc: '手头开销变多，先加厚应急金并略微放缓定投',
    impactSummary: '适当下调 15% 额外养老定投并补充应急备用金，保证眼前生活不吃紧。',
    apply: (p) => ({
      extraMonthlySaving: Math.max(500, Math.round(p.extraMonthlySaving * 0.85)),
      emergencyCash: p.emergencyCash + 50000,
      bequestIntent: Math.min(5, p.bequestIntent + 1),
    }),
  },
  {
    id: 'evt_job_change',
    title: '换工作或创业',
    iconName: 'Briefcase',
    shortDesc: '收入波动变大，组合自动更稳一点',
    impactSummary: '调高应急金安全垫，并适度降低权益仓位，防住工作与投资双重波动。',
    apply: (p) => ({
      occupationStability: 'stock_like',
      occupationLabel: '创业 / 高波动行业',
      emergencyCash: p.emergencyCash + 80000,
    }),
  },
  {
    id: 'evt_payoff_mortgage',
    title: '房贷还清了',
    iconName: 'Home',
    shortDesc: '少了月供压力，可以把一部分钱转成养老储蓄',
    impactSummary: '房贷清零后，将原月供的 40% 自动转为养老定投，退休底气大幅提升。',
    apply: (p) => {
      const converted = Math.round(p.monthlyMortgagePayment * 0.4);
      return {
        mortgageDebt: 0,
        monthlyMortgagePayment: 0,
        mortgageYearsLeft: 0,
        extraMonthlySaving: p.extraMonthlySaving + converted,
      };
    },
  },
  {
    id: 'evt_delay_retire',
    title: '多工作两年（+2年）',
    iconName: 'Clock',
    shortDesc: '多攒两年钱、少花两年积蓄，每月领得更多',
    impactSummary: '养老金叠加复利与更长缴费年限，未来每月可支配收入明显提高。',
    apply: (p) => ({
      delayRetirementYears: Math.min(5, p.delayRetirementYears + 2),
    }),
  },
  {
    id: 'evt_medical',
    title: '健康 / 照护需求上升',
    iconName: 'ShieldAlert',
    shortDesc: '提前调高医疗照护预算，让稳健底仓更扎实',
    impactSummary: '每月医疗照护预留增加 800 元，同时提高稳健低波资产比重。',
    apply: (p) => ({
      goals: {
        ...p.goals,
        medicalCareMonthly: p.goals.medicalCareMonthly + 800,
      },
      lossAversion: Math.min(5, p.lossAversion + 1),
    }),
  },
];
