import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_USER_PROFILE, PRESET_PROFILES } from '../data/presets';
import { buildActionChecklist, computeSavingsMilestone, runActuarialProjection } from '../engine/actuarial';
import { generateAdvisorReply } from '../engine/aiAdvisor';
import { buildAllocationPlan } from '../engine/allocation';
import { runDecumulationAnalysis } from '../engine/decumulation';
import { runMonteCarloSimulation } from '../engine/monteCarlo';
import { calculatePillar3TaxAnalysis } from '../engine/taxAndPolicy';
import type {
  ActionChecklistItem,
  ActuarialSummary,
  AllocationPlan,
  AuthorizationLevel,
  BehavioralPledge,
  ChatMessage,
  DecumulationAnalysis,
  GlidePathStyle,
  LifePathId,
  MonteCarloResult,
  NavRoute,
  RebalanceRecord,
  SavingsMilestone,
  StressScenarioId,
  TaxAnalysisResult,
  UserProfile,
} from '../types/pension';

const STORAGE_KEY = 'ai_pension_advisor_v6';

interface PersistedState {
  profile: UserProfile;
  scenarioId: StressScenarioId;
  glideStyle: GlidePathStyle;
  elderMode: boolean;
  authLevel: AuthorizationLevel;
  annuitySharePct: number;
  earlyBearShock: boolean;
  rebalanceLogs: RebalanceRecord[];
  pledge: BehavioralPledge;
  quizAnswers: Record<string, string>;
  chosenPath?: LifePathId | null;
  prologueSeen?: boolean;
}

const DEFAULT_LOGS: RebalanceRecord[] = [
  {
    id: 'log_init_1',
    timestamp: '2026-12-01 09:30',
    triggerType: 'annual_review',
    title: '年度组合健康检查',
    detail: '已核对各项养老资产占比与费率水平，目前处于均衡低费区间。',
    maxDriftPct: 1.8,
    actionSummary: '维持原定月度定投节奏，无需额外卖出操作。',
    authorizedBy: '本人确认',
  },
];

const DEFAULT_PLEDGE: BehavioralPledge = {
  signed: false,
  signedAt: null,
  maxDrawdownToleranceText: '遇到阶段性下跌时保持冷静，不因短期消息匆忙卖出长期底仓',
  coolDownHours: 48,
  saveMoreTomorrowEnabled: true,
  saveMoreTomorrowRatePct: 25,
  userNote: '这是我留给未来几十年从容生活的钱，慢就是快。',
};

interface PensionContextValue {
  route: NavRoute;
  setRoute: (r: NavRoute) => void;
  prologueActive: boolean;
  enterWorkspace: (target?: NavRoute) => void;
  replayPrologue: () => void;
  chosenPath: LifePathId | null;
  chooseLifePath: (id: LifePathId) => void;
  clearChosenPath: () => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  selectPreset: (presetId: string) => void;
  resetToMyPlan: () => void;
  resetAll: () => void;

  scenarioId: StressScenarioId;
  setScenarioId: (id: StressScenarioId) => void;
  nominalMode: boolean;
  setNominalMode: (v: boolean) => void;

  glideStyle: GlidePathStyle;
  setGlideStyle: (s: GlidePathStyle) => void;

  elderMode: boolean;
  setElderMode: (v: boolean) => void;

  fiduciaryOpen: boolean;
  setFiduciaryOpen: (v: boolean) => void;

  reportOpen: boolean;
  setReportOpen: (v: boolean) => void;

  aiDrawerOpen: boolean;
  setAiDrawerOpen: (v: boolean) => void;

  authLevel: AuthorizationLevel;
  setAuthLevel: (level: AuthorizationLevel) => void;

  rebalanceLogs: RebalanceRecord[];
  addRebalanceLog: (entry: Omit<RebalanceRecord, 'id' | 'timestamp'>) => void;

  annuitySharePct: number;
  setAnnuitySharePct: (v: number) => void;
  earlyBearShock: boolean;
  setEarlyBearShock: (v: boolean) => void;

  pledge: BehavioralPledge;
  updatePledge: (patch: Partial<BehavioralPledge>) => void;

  quizAnswers: Record<string, string>;
  setQuizAnswer: (qId: string, optionId: string) => void;
  resetQuiz: () => void;

  chatMessages: ChatMessage[];
  sendAdvisorMessage: (text: string) => void;

  allocation: AllocationPlan;
  summary: ActuarialSummary;
  baselineNoLeversSummary: ActuarialSummary;
  monteCarlo: MonteCarloResult;
  taxAnalysis: TaxAnalysisResult;
  decumulation: DecumulationAnalysis;
  milestone: SavingsMilestone;
  actionChecklist: ActionChecklistItem[];
  readinessScore: number;
}

const PensionContext = createContext<PensionContextValue | null>(null);

function loadInitialState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

export const PensionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);

  const [route, setRouteRaw] = useState<NavRoute>('overview');
  const [prologueActive, setPrologueActive] = useState<boolean>(!(initial.prologueSeen ?? false));
  const [prologueSeen, setPrologueSeen] = useState<boolean>(initial.prologueSeen ?? false);
  const setRoute = (r: NavRoute) => {
    setRouteRaw(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const enterWorkspace = (target: NavRoute = 'overview') => {
    setPrologueSeen(true);
    setPrologueActive(false);
    setRouteRaw(target);
    window.scrollTo({ top: 0 });
  };

  const replayPrologue = () => {
    setPrologueActive(true);
    window.scrollTo({ top: 0 });
  };

  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = initial.profile;
    if (!saved) return DEFAULT_USER_PROFILE;
    return {
      ...DEFAULT_USER_PROFILE,
      ...saved,
      planningMode: saved.planningMode ?? DEFAULT_USER_PROFILE.planningMode,
      majorEvents: saved.majorEvents
        ? { ...DEFAULT_USER_PROFILE.majorEvents, ...saved.majorEvents }
        : DEFAULT_USER_PROFILE.majorEvents,
      goals: saved.goals ? { ...DEFAULT_USER_PROFILE.goals, ...saved.goals } : DEFAULT_USER_PROFILE.goals,
    };
  });
  const [scenarioId, setScenarioId] = useState<StressScenarioId>(initial.scenarioId ?? 'baseline');
  const [nominalMode, setNominalMode] = useState(false);
  const [glideStyle, setGlideStyle] = useState<GlidePathStyle>(initial.glideStyle ?? 'classic');
  const [elderMode, setElderMode] = useState<boolean>(initial.elderMode ?? false);
  const [fiduciaryOpen, setFiduciaryOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [authLevel, setAuthLevelState] = useState<AuthorizationLevel>(
    initial.authLevel ?? 'threshold_auto'
  );
  const [rebalanceLogs, setRebalanceLogs] = useState<RebalanceRecord[]>(
    initial.rebalanceLogs ?? DEFAULT_LOGS
  );
  const [annuitySharePct, setAnnuitySharePct] = useState<number>(initial.annuitySharePct ?? 20);
  const [earlyBearShock, setEarlyBearShock] = useState<boolean>(initial.earlyBearShock ?? false);
  const [pledge, setPledge] = useState<BehavioralPledge>(initial.pledge ?? DEFAULT_PLEDGE);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>(initial.quizAnswers ?? {});
  const [chosenPath, setChosenPath] = useState<LifePathId | null>(initial.chosenPath ?? 'steady');

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_ai',
      role: 'assistant',
      timestamp: '在线',
      content:
        '你好，我是 AI养老顾问。不管您想知道退休能领多少钱、今年个人养老金省多少税、选哪类国内养老金融产品，还是行情波动时该怎么办，都可以直接问我。',
      supervisionNote: '回答实时基于您的测算数据，仅供规划参考。',
    },
  ]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        profile,
        scenarioId,
        glideStyle,
        elderMode,
        authLevel,
        annuitySharePct,
        earlyBearShock,
        rebalanceLogs,
        pledge,
        quizAnswers,
        chosenPath,
        prologueSeen,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    profile,
    scenarioId,
    glideStyle,
    elderMode,
    authLevel,
    annuitySharePct,
    earlyBearShock,
    rebalanceLogs,
    pledge,
    quizAnswers,
    chosenPath,
    prologueSeen,
  ]);

  useEffect(() => {
    if (elderMode) {
      document.documentElement.classList.add('elder-mode');
    } else {
      document.documentElement.classList.remove('elder-mode');
    }
  }, [elderMode]);

  const allocation = useMemo(() => buildAllocationPlan(profile, glideStyle), [profile, glideStyle]);

  const summary = useMemo(
    () =>
      runActuarialProjection(profile, scenarioId, allocation.expectedAnnualRealReturnPct, {
        nominalMode,
      }),
    [profile, scenarioId, allocation.expectedAnnualRealReturnPct, nominalMode]
  );

  const baselineNoLeversSummary = useMemo(
    () =>
      runActuarialProjection(profile, scenarioId, allocation.expectedAnnualRealReturnPct, {
        nominalMode: false,
        ignoreLevers: true,
      }),
    [profile, scenarioId, allocation.expectedAnnualRealReturnPct]
  );

  const monteCarlo = useMemo(
    () =>
      runMonteCarloSimulation(
        profile,
        scenarioId,
        allocation.expectedAnnualRealReturnPct,
        allocation.expectedAnnualVolatilityPct,
        400
      ),
    [profile, scenarioId, allocation.expectedAnnualRealReturnPct, allocation.expectedAnnualVolatilityPct]
  );

  const taxAnalysis = useMemo(
    () => calculatePillar3TaxAnalysis(profile, Math.max(2.5, allocation.expectedAnnualRealReturnPct)),
    [profile, allocation.expectedAnnualRealReturnPct]
  );

  const decumulation = useMemo(
    () =>
      runDecumulationAnalysis(profile, summary.wealthAtRetirement, annuitySharePct, earlyBearShock),
    [profile, summary.wealthAtRetirement, annuitySharePct, earlyBearShock]
  );

  const milestone = useMemo(() => computeSavingsMilestone(profile), [profile]);

  const actionChecklist = useMemo(
    () => buildActionChecklist(profile, summary, taxAnalysis, allocation, decumulation),
    [profile, summary, taxAnalysis, allocation, decumulation]
  );

  const readinessScore = useMemo(() => {
    const fundingPart = Math.min(45, (summary.fundingRatioPct / 100) * 45);
    const mcPart = Math.min(25, (monteCarlo.successRatePct / 100) * 25);
    const pillarPart =
      (profile.pillar1YearsPaid > 0 ? 6 : 0) +
      (profile.pillar2MonthlyContrib > 0 || profile.pillar2Balance > 0 ? 6 : 0) +
      (profile.pillar3AnnualContrib > 0 ? 4 : 0);
    const protectionPart =
      (profile.hasBasicMedical ? 3 : 0) +
      (profile.hasCriticalIllnessOrHuiminbao ? 3 : 0) +
      (profile.hasLongTermCareInsurance ? 4 : 0);
    const pledgePart = pledge.signed ? 4 : 2;
    return Math.round(Math.min(100, fundingPart + mcPart + pillarPart + protectionPart + pledgePart));
  }, [summary.fundingRatioPct, monteCarlo.successRatePct, profile, pledge.signed]);

  const updateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...patch,
      goals: patch.goals ? { ...prev.goals, ...patch.goals } : prev.goals,
    }));
  };

  const selectPreset = (presetId: string) => {
    const found = PRESET_PROFILES.find((p) => p.id === presetId);
    if (found) {
      setProfile({ ...found, goals: { ...found.goals } });
      setScenarioId('baseline');
      setAnnuitySharePct(found.id === 'zhang_shufen' ? 30 : 20);
      setEarlyBearShock(found.id === 'zhang_shufen');
    }
  };

  const chooseLifePath = (id: LifePathId) => {
    setChosenPath(id);
    if (id === 'freedom') {
      setProfile((prev) => ({
        ...prev,
        planningMode: 'individual',
        retirementAge: prev.age < 55 ? 55 : Math.max(prev.age, prev.retirementAge),
        extraMonthlySaving: Math.max(prev.extraMonthlySaving, 4500),
        saveMoreTomorrowPct: Math.max(prev.saveMoreTomorrowPct, 35),
      }));
      setAnnuitySharePct(15);
    } else if (id === 'guardian') {
      setProfile((prev) => ({
        ...prev,
        planningMode: 'couple',
        hasSpouse: true,
        retirementAge: prev.id === 'my_plan' ? Math.max(prev.age, 60) : prev.retirementAge,
        lossAversion: Math.min(5, Math.max(prev.lossAversion, 4)),
      }));
      setAnnuitySharePct(30);
    } else {
      setProfile((prev) => ({
        ...prev,
        planningMode: 'individual',
        retirementAge: prev.id === 'my_plan' ? Math.max(prev.age, 60) : prev.retirementAge,
        lossAversion: 3,
      }));
      setAnnuitySharePct(20);
    }
  };

  const clearChosenPath = () => {
    setChosenPath(null);
    setProfile((prev) =>
      prev.id === 'my_plan'
        ? {
            ...prev,
            planningMode: 'individual',
            retirementAge: Math.max(prev.age, DEFAULT_USER_PROFILE.retirementAge),
          }
        : prev
    );
  };

  const resetToMyPlan = () => {
    setChosenPath(null);
    setProfile({ ...DEFAULT_USER_PROFILE, goals: { ...DEFAULT_USER_PROFILE.goals } });
    setScenarioId('baseline');
    setAnnuitySharePct(20);
    setEarlyBearShock(false);
  };

  const resetAll = () => {
    localStorage.removeItem(STORAGE_KEY);
    setProfile({ ...DEFAULT_USER_PROFILE, goals: { ...DEFAULT_USER_PROFILE.goals } });
    setScenarioId('baseline');
    setGlideStyle('classic');
    setRebalanceLogs(DEFAULT_LOGS);
    setPledge(DEFAULT_PLEDGE);
    setQuizAnswers({});
    setAnnuitySharePct(20);
    setEarlyBearShock(false);
  };

  const addRebalanceLog = (entry: Omit<RebalanceRecord, 'id' | 'timestamp'>) => {
    const newRec: RebalanceRecord = {
      ...entry,
      id: `log_${Date.now()}`,
      timestamp: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16),
    };
    setRebalanceLogs((prev) => [newRec, ...prev].slice(0, 30));
  };

  const setAuthLevel = (level: AuthorizationLevel) => {
    setAuthLevelState(level);
    const labelMap: Record<AuthorizationLevel, string> = {
      advisory_only: '仅提醒，全部自己决定',
      threshold_auto: '偏离超过 5% 自动给出定投调整建议',
      dual_confirm: '大额调整前必须二次确认',
    };
    addRebalanceLog({
      triggerType: 'authorization_change',
      title: '更新守护方式',
      detail: `已切换为：${labelMap[level]}`,
      maxDriftPct: 0,
      actionSummary: '设置已生效并留存记录。',
      authorizedBy: profile.name,
    });
  };

  const updatePledge = (patch: Partial<BehavioralPledge>) => {
    setPledge((prev) => ({ ...prev, ...patch }));
  };

  const setQuizAnswer = (qId: string, optionId: string) => {
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionId }));
  };

  const resetQuiz = () => setQuizAnswers({});

  const sendAdvisorMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };
    const reply = generateAdvisorReply(trimmed, {
      profile,
      summary,
      monteCarlo,
      allocation,
      tax: taxAnalysis,
      decumulation,
    });
    setChatMessages((prev) => [...prev, userMsg, reply]);
  };

  return (
    <PensionContext.Provider
      value={{
        route,
        setRoute,
        prologueActive,
        enterWorkspace,
        replayPrologue,
        chosenPath,
        chooseLifePath,
        clearChosenPath,
        profile,
        updateProfile,
        selectPreset,
        resetToMyPlan,
        resetAll,
        scenarioId,
        setScenarioId,
        nominalMode,
        setNominalMode,
        glideStyle,
        setGlideStyle,
        elderMode,
        setElderMode,
        fiduciaryOpen,
        setFiduciaryOpen,
        reportOpen,
        setReportOpen,
        aiDrawerOpen,
        setAiDrawerOpen,
        authLevel,
        setAuthLevel,
        rebalanceLogs,
        addRebalanceLog,
        annuitySharePct,
        setAnnuitySharePct,
        earlyBearShock,
        setEarlyBearShock,
        pledge,
        updatePledge,
        quizAnswers,
        setQuizAnswer,
        resetQuiz,
        chatMessages,
        sendAdvisorMessage,
        allocation,
        summary,
        baselineNoLeversSummary,
        monteCarlo,
        taxAnalysis,
        decumulation,
        milestone,
        actionChecklist,
        readinessScore,
      }}
    >
      {children}
    </PensionContext.Provider>
  );
};

export function usePension(): PensionContextValue {
  const ctx = useContext(PensionContext);
  if (!ctx) throw new Error('usePension must be used inside PensionProvider');
  return ctx;
}
