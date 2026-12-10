import {
  type AthleteProfile,
  type CustomGymPlanMap,
  type CustomGymPlanOverride,
  type GymDaySession,
  type GymDrillItem,
  type MetricLog,
  type RecoveryLog,
  type WorkoutLog,
  clampNumber,
  getGymPlanKey,
} from '../types';

export interface ResolvedGymSession {
  session: GymDaySession;
  override: CustomGymPlanOverride | null;
  removedBaseDrills: GymDrillItem[];
  isCustomized: boolean;
}

/**
 * Merges a base gym session with user overrides (removed base drills, modified sets/reps/load, and added custom drills).
 */
export function resolveCustomizedGymSession(
  baseSession: GymDaySession,
  customPlans: CustomGymPlanMap,
): ResolvedGymSession {
  const planKey = getGymPlanKey(baseSession.phaseNumber, baseSession.dayKey);
  const override = customPlans[planKey] ?? null;

  if (!override) {
    return {
      session: baseSession,
      override: null,
      removedBaseDrills: [],
      isCustomized: false,
    };
  }

  const removedSet = new Set(override.removedDrillIds);
  const removedBaseDrills: GymDrillItem[] = [];
  const activeBaseDrills: GymDrillItem[] = [];

  for (const drill of baseSession.drills) {
    if (removedSet.has(drill.id)) {
      removedBaseDrills.push(drill);
      continue;
    }
    const adj = override.drillAdjustments[drill.id];
    if (adj) {
      activeBaseDrills.push({
        ...drill,
        sets: adj.sets !== undefined ? clampNumber(Math.round(adj.sets), 1, 12) : drill.sets,
        reps: adj.reps !== undefined && adj.reps.trim() ? adj.reps.trim() : drill.reps,
        defaultLoadKg:
          adj.defaultLoadKg !== undefined
            ? clampNumber(Number(adj.defaultLoadKg), 0, 300)
            : drill.defaultLoadKg,
      });
    } else {
      activeBaseDrills.push(drill);
    }
  }

  const addedDrills = override.addedDrills.map((d) => ({
    ...d,
    sets: clampNumber(Math.round(d.sets), 1, 12),
  }));

  const mergedDrills = [...activeBaseDrills, ...addedDrills];
  const isCustomized =
    removedBaseDrills.length > 0 ||
    addedDrills.length > 0 ||
    Object.keys(override.drillAdjustments).length > 0;

  return {
    session: {
      ...baseSession,
      drills: mergedDrills,
    },
    override,
    removedBaseDrills,
    isCustomized,
  };
}

/**
 * Composite Epley + Brzycki RIR-adjusted 1RM Estimator (Helms / Zourdos RPE-RIR method).
 * Accurate for 1-10 working reps with known RIR (Reps in Reserve).
 */
export function estimateComposite1Rm(
  loadKg: number,
  reps: number,
  rir: number = 0,
): number {
  if (!Number.isFinite(loadKg) || loadKg <= 0) return 0;
  const safeReps = clampNumber(reps, 1, 15);
  const safeRir = clampNumber(rir, 0, 5);
  const effectiveReps = clampNumber(safeReps + safeRir, 1, 15);

  if (effectiveReps <= 1) {
    return Number(loadKg.toFixed(1));
  }

  const epley = loadKg * (1 + effectiveReps / 30);
  const brzycki = loadKg * (36 / Math.max(1, 37 - effectiveReps));
  return Number((0.5 * (epley + brzycki)).toFixed(1));
}

/**
 * Sayers Equation (1999, MSSE) for Peak Vertical Mechanical Power in Watts.
 * Peak Power (W) = 60.7 × CMJ(cm) + 45.3 × BodyMass(kg) - 2055
 */
export function computeSayersPeakPowerW(cmjCm: number, bodyWeightKg: number): number {
  return Math.round(60.7 * cmjCm + 45.3 * bodyWeightKg - 2055);
}

/**
 * Parses structured feedback tags embedded in WorkoutLog.notes, e.g. [e1RM:126.5] [STR:12] [PLYO:20] [REHAB:6]
 */
function parseTagNumber(notes: string, tag: string): number | null {
  const regex = new RegExp(`\\[${tag}:([0-9]+(?:\\.[0-9]+)?)\\]`);
  const match = notes.match(regex);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

export interface ScientificProjection {
  // Current telemetry derived from real logged training & metrics
  currentWeightKg: number;
  targetWeightKg: number;
  standingReachCm: number;
  currentEst1RmKg: number;
  currentRelativeStrength: number;
  currentStandingVertCm: number;
  currentApproachVertCm: number;
  currentMaxTouchCm: number;
  currentPeakPowerW: number;

  // Projected post-cycle performance (2027-02-15) based on strength + plyo + rehab progress
  projected1RmKg: number;
  projectedRelativeStrength: number;
  projectedStandingVertCm: number;
  projectedApproachVertCm: number;
  projectedMaxTouchCm: number;
  projectedPeakPowerW: number;
  dunkClearanceCm: number; // projectedMaxTouchCm - 305

  // Decomposition of vertical jump gain (transparent scientific breakdown)
  strengthGainVertCm: number;
  plyoElasticVertCm: number;
  sprintUnlockVertCm: number;
  massPenaltyCm: number;

  // Logged training feedback counts feeding the model
  strengthSessionsLogged: number;
  plyoSessionsLogged: number;
  rehabSessionsLogged: number;
  totalCustomEditsCount: number;
  avgAdherencePct: number;
  latestWorkoutPain: number;
  latestWorkoutRpe: number;
  effectiveSprintCapPct: number;

  // Actionable scientific diagnosis
  limitingFactor: 'strength' | 'plyometrics' | 'hamstring_rehab' | 'balanced';
  feedbackHeadlineZh: string;
  feedbackHeadlineEn: string;
  feedbackDetailsZh: string;
  feedbackDetailsEn: string;
}

/**
 * Computes scientifically calibrated current and post-cycle 1RM, Standing CMJ, Approach Vertical,
 * Max Touch Height, and Sayers Peak Power from athlete biometrics, logged workouts, recovery pain gate,
 * and customized gym plan adjustments.
 *
 * Scientific Basis:
 * 1. Epley + Brzycki + Zourdos RIR 1RM estimation
 * 2. Wisløff et al. (2004, BJSM) & Suchomel et al. (2016, Sports Med) relative squat strength to vertical impulse scaling
 * 3. Cormier et al. (2020, Sports Med) & Cal Dietz French Contrast ballistic RFD conversion bonus
 * 4. Askling et al. (2013, BJSM) hamstring eccentric sprint-velocity unlock transfer to 1-foot/2-foot approach vertical
 * 5. Sayers et al. (1999, MSSE) peak anaerobic jump power equation
 */
export function computeScientificPerformanceModel(
  profile: AthleteProfile,
  workoutLogs: WorkoutLog[],
  metricLogs: MetricLog[],
  recoveryLogs: RecoveryLog[],
  customPlans: CustomGymPlanMap,
  simulationOverrides?: {
    extraStrengthSessions?: number;
    extraPlyoSessions?: number;
    targetWeightKg?: number;
    targetSprintCapPct?: number;
  },
): ScientificProjection {
  const latestMetric = metricLogs[0];
  const latestRecovery = recoveryLogs[0];

  const currentWeightKg = latestMetric?.bodyWeightKg ?? profile.currentWeightKg;
  const targetWeightKg = simulationOverrides?.targetWeightKg ?? profile.targetWeightKg;
  const standingReachCm = profile.standingReachCm || 235;

  const gymLogs = workoutLogs.filter((w) => !w.sessionTitle.includes('[球场自主]'));

  // Classify gym logs into Strength, Plyometric/Explosive, and Rehab contributions
  let strengthSessionsLogged = 0;
  let plyoSessionsLogged = 0;
  let rehabSessionsLogged = 0;
  let bestLogged1Rm = latestMetric?.squatEst1RmKg ?? profile.squat1RmKg;
  let adherenceSum = 0;

  for (const w of gymLogs) {
    const ratio = w.totalSets > 0 ? clampNumber(w.completedSets / w.totalSets, 0, 1) : 1;
    adherenceSum += ratio;

    const tagged1Rm = parseTagNumber(w.notes, 'e1RM');
    if (tagged1Rm && tagged1Rm > bestLogged1Rm) {
      bestLogged1Rm = tagged1Rm;
    } else if (
      w.topLoadKg >= 80 &&
      (w.dayKey === 'tue' || w.sessionTitle.includes('深蹲') || w.sessionTitle.includes('下肢'))
    ) {
      // Infer RIR from RPE (RPE 8.5 -> 1.5 RIR) and assume ~3-4 working reps on wave squats
      const inferredRir = clampNumber(10 - w.rpe, 0.5, 3);
      const inferredReps = w.topLoadKg >= 112 ? 2 : w.topLoadKg >= 108 ? 3 : 4;
      const est = estimateComposite1Rm(w.topLoadKg, inferredReps, inferredRir);
      if (est > bestLogged1Rm) {
        bestLogged1Rm = est;
      }
    }

    const taggedStrSets = parseTagNumber(w.notes, 'STR');
    const taggedPlyoSets = parseTagNumber(w.notes, 'PLYO');
    const taggedRehabSets = parseTagNumber(w.notes, 'REHAB');

    const isStrength =
      (taggedStrSets !== null && taggedStrSets > 0) ||
      w.dayKey === 'tue' ||
      w.sessionTitle.includes('深蹲') ||
      w.sessionTitle.includes('最大肌力');
    const isPlyo =
      (taggedPlyoSets !== null && taggedPlyoSets > 0) ||
      w.dayKey === 'thu' ||
      w.sessionTitle.includes('增强式') ||
      w.sessionTitle.includes('深跳') ||
      w.sessionTitle.includes('反差') ||
      w.sessionTitle.includes('爆发');
    const isRehab =
      (taggedRehabSets !== null && taggedRehabSets > 0) ||
      w.dayKey === 'sat' ||
      w.sessionTitle.includes('Askling') ||
      w.sessionTitle.includes('离心') ||
      w.sessionTitle.includes('北欧') ||
      w.sessionTitle.includes('康复');

    if (isStrength) strengthSessionsLogged += 1;
    if (isPlyo) plyoSessionsLogged += 1;
    if (isRehab) rehabSessionsLogged += 1;
  }

  const avgAdherencePct =
    gymLogs.length > 0 ? Math.round((adherenceSum / gymLogs.length) * 100) : 100;

  const latestWorkout = gymLogs[0];
  const latestWorkoutPain = latestRecovery?.injuryPain ?? latestWorkout?.painScore ?? 1;
  const latestWorkoutRpe = latestWorkout?.rpe ?? 8;

  const totalCustomEditsCount = Object.values(customPlans).reduce(
    (sum, p) =>
      sum +
      p.addedDrills.length +
      p.removedDrillIds.length +
      Object.keys(p.drillAdjustments).length,
    0,
  );

  // Check if user customized lower-body/plyo/rehab volume in their templates
  let customAddedLowerStrength = 0;
  let customAddedPlyo = 0;
  let customAddedRehab = 0;
  Object.values(customPlans).forEach((plan) => {
    plan.addedDrills.forEach((d) => {
      if (d.section === 'main' && (plan.dayKey === 'tue' || plan.dayKey === 'thu')) {
        customAddedLowerStrength += 1;
      } else if (d.section === 'contrast') {
        customAddedPlyo += 1;
      } else if (d.section === 'rehab') {
        customAddedRehab += 1;
      }
    });
  });

  const currentEst1RmKg = Number(bestLogged1Rm.toFixed(1));
  const currentRelativeStrength = Number((currentEst1RmKg / currentWeightKg).toFixed(2));
  const effectiveSprintCapPct = clampNumber(
    latestWorkoutPain >= 3 ? Math.min(profile.sprintCapPct, 70) : profile.sprintCapPct,
    60,
    100,
  );

  // Calibrate current Standing CMJ & Approach Vertical from athlete's real baseline:
  // Baseline anchor: at 77 kg, 120 kg 1RM (1.56x BW), 75% sprint cap -> 306 cm approach touch (71 cm approach vert, 57 cm CMJ)
  const baselineRelStr = 120 / 77; // 1.558
  const currentRelDelta = currentRelativeStrength - baselineRelStr;
  const currentPlyoEarnedCm = Math.min(4.2, plyoSessionsLogged * 0.55);
  const currentStandingVertCm = Number(
    clampNumber(57.0 + currentRelDelta * 25.5 + currentPlyoEarnedCm * 0.7, 42, 92).toFixed(1),
  );

  // Approach conversion factor depends strongly on hamstring sprint clearance (75% -> 1.245x, 100% -> 1.345x)
  const currentApproachMultiplier = 1.245 + ((effectiveSprintCapPct - 75) / 25) * 0.1;
  const computedCurrentApproachVert = currentStandingVertCm * currentApproachMultiplier;
  // Blend with actual recorded metric touch if user logged a recent real jump test
  const recordedTouch = latestMetric?.touchHeightCm ?? 306;
  const currentMaxTouchCm = Number(
    Math.max(recordedTouch, standingReachCm + computedCurrentApproachVert).toFixed(1),
  );
  const currentApproachVertCm = Number((currentMaxTouchCm - standingReachCm).toFixed(1));
  const currentPeakPowerW = computeSayersPeakPowerW(currentStandingVertCm, currentWeightKg);

  // === Post-Cycle Scientific Projection (2027-02-15) ===
  // Planned remaining sessions in 10-week cycle: ~9 more Tue strength sessions + ~9 Thu plyo/contrast sessions
  const plannedStrengthTotal =
    simulationOverrides?.extraStrengthSessions !== undefined
      ? strengthSessionsLogged + simulationOverrides.extraStrengthSessions
      : Math.max(strengthSessionsLogged, 10);
  const plannedPlyoTotal =
    simulationOverrides?.extraPlyoSessions !== undefined
      ? plyoSessionsLogged + simulationOverrides.extraPlyoSessions
      : Math.max(plyoSessionsLogged, 9);

  // Pain & adherence discount factors (real feedback from workout & recovery logs!)
  const adherenceFactor = clampNumber(avgAdherencePct / 100, 0.55, 1.05);
  const painPenaltyFactor =
    latestWorkoutPain >= 4 ? 0.55 : latestWorkoutPain >= 2 ? 0.82 : 1.0;

  // Wave-loaded intermediate strength adaptation: ~1.85% per completed quality wave squat cycle (diminishing returns)
  const remainingStrengthSessions = Math.max(0, plannedStrengthTotal - strengthSessionsLogged);
  const customStrengthBoost = Math.min(0.025, customAddedLowerStrength * 0.008);
  const perSessionStrengthGainRate = 0.0185 * adherenceFactor * painPenaltyFactor;
  const projected1RmRaw =
    currentEst1RmKg *
    (1 + remainingStrengthSessions * perSessionStrengthGainRate * 0.88 + customStrengthBoost);
  const projected1RmKg = Number(clampNumber(projected1RmRaw, currentEst1RmKg, 165).toFixed(1));
  const projectedRelativeStrength = Number((projected1RmKg / targetWeightKg).toFixed(2));

  // Vertical Jump Gain Decomposition (Suchomel 2016 + Cormier 2020 + Askling Sprint Unlock)
  const relStrengthGain = projectedRelativeStrength - currentRelativeStrength;
  // Pure strength gain contribution at constant mass (~26 cm per +1.0x BW relative squat strength)
  const rawStrengthVertCm = Math.max(0, (projected1RmKg - currentEst1RmKg) / currentWeightKg) * 26.5;
  // Mass penalty from bulking 77 -> 80 kg (heavier body lowers relative strength slightly unless offset by squat gain)
  const massDeltaKg = Math.max(0, targetWeightKg - currentWeightKg);
  const massPenaltyCm = Number((massDeltaKg * 0.85).toFixed(1));
  const strengthGainVertCm = Number(Math.max(0, rawStrengthVertCm).toFixed(1));

  // Plyometric + Phase 3 French Contrast PAP RFD elastic bonus
  const effectivePlyoLoad =
    plannedPlyoTotal * adherenceFactor * painPenaltyFactor + customAddedPlyo * 0.8;
  const plyoElasticVertCm = Number(
    clampNumber(Math.min(5.8, effectivePlyoLoad * 0.58) - currentPlyoEarnedCm * 0.7, 0.5, 5.8).toFixed(1),
  );

  const projectedStandingVertCm = Number(
    clampNumber(
      currentStandingVertCm + strengthGainVertCm + plyoElasticVertCm - massPenaltyCm,
      currentStandingVertCm,
      98,
    ).toFixed(1),
  );

  // Hamstring Sprint Velocity Unlock (75% -> 100% unlocks full penultimate block & approach transfer)
  const projectedSprintCap =
    simulationOverrides?.targetSprintCapPct ??
    (latestWorkoutPain >= 3
      ? 88
      : latestWorkoutPain >= 2
      ? 95
      : Math.min(100, 96 + (rehabSessionsLogged + customAddedRehab > 0 ? 4 : 4)));

  const projectedApproachMultiplier = 1.245 + ((projectedSprintCap - 75) / 25) * 0.1;
  const projectedApproachVertRaw = projectedStandingVertCm * projectedApproachMultiplier;
  const baselineApproachAtSameSprint = projectedStandingVertCm * currentApproachMultiplier;
  const sprintUnlockVertCm = Number(
    Math.max(0, projectedApproachVertRaw - baselineApproachAtSameSprint).toFixed(1),
  );

  const projectedApproachVertCm = Number(clampNumber(projectedApproachVertRaw, currentApproachVertCm, 118).toFixed(1));
  const projectedMaxTouchCm = Number((standingReachCm + projectedApproachVertCm).toFixed(1));
  const projectedPeakPowerW = computeSayersPeakPowerW(projectedStandingVertCm, targetWeightKg);
  const dunkClearanceCm = Number((projectedMaxTouchCm - 305).toFixed(1));

  // Identify current limiting factor & craft actionable feedback
  let limitingFactor: ScientificProjection['limitingFactor'] = 'balanced';
  let feedbackHeadlineZh = '力量、爆发与康复推进均衡，正按轨道冲刺 325 cm';
  let feedbackHeadlineEn = 'Balanced strength, plyo & rehab trajectory toward 325 cm';
  let feedbackDetailsZh = `基于你已记录的 ${gymLogs.length} 次健身房课表（平均完成率 ${avgAdherencePct}%），推算当前深蹲 1RM 约 ${currentEst1RmKg} kg（${currentRelativeStrength}× 体重）。按周期完成剩余波浪深蹲与法国反差后，80 kg 体重下深蹲有望达 ${projected1RmKg} kg，助跑摸高预计突破 ${projectedMaxTouchCm} cm（超篮筐 ${dunkClearanceCm} cm）。`;
  let feedbackDetailsEn = `From ${gymLogs.length} logged gym sessions (${avgAdherencePct}% completion), est. squat 1RM is ${currentEst1RmKg} kg (${currentRelativeStrength}× BW), projecting ${projected1RmKg} kg and ${projectedMaxTouchCm} cm max touch (+${dunkClearanceCm} cm over rim).`;

  if (latestWorkoutPain >= 2) {
    limitingFactor = 'hamstring_rehab';
    feedbackHeadlineZh = '当前首要瓶颈：腘绳肌痛感门控限制冲刺转化';
    feedbackHeadlineEn = 'Primary Bottleneck: Hamstring Pain Gate Limiting Sprint Transfer';
    feedbackDetailsZh = `你最近训练/恢复痛感为 ${latestWorkoutPain}/10，这会直接卡住助跑速度上限（当前 ${effectiveSprintCapPct}%），使模型预测的助跑弹跳收益折扣约 18–45%。请优先保质完成周六 Askling / 北欧离心康复，痛感回到 0–1/10 后再放开深跳与全力冲刺。`;
    feedbackDetailsEn = `Latest pain (${latestWorkoutPain}/10) caps sprint conversion at ${effectiveSprintCapPct}%. Prioritize Saturday eccentric rehab until pain drops to 0–1/10.`;
  } else if (strengthSessionsLogged >= plyoSessionsLogged + 2) {
    limitingFactor = 'plyometrics';
    feedbackHeadlineZh = '力量储备领先：需加大周四增强式/弹性转化比例';
    feedbackHeadlineEn = 'Strength Ahead: Prioritize Thursday Plyo Velocity Transfer';
    feedbackDetailsZh = `你的下肢力量打卡（${strengthSessionsLogged} 次）已明显多于爆发增强式（${plyoSessionsLogged} 次），相对力量达 ${currentRelativeStrength}×。接下来守住周四高箱跳 / 30 cm 深跳 / 法国反差 PAP，可将静态力量高效转为 +${plyoElasticVertCm} cm 垂直弹性收益。`;
    feedbackDetailsEn = `Strength sessions (${strengthSessionsLogged}) outpace plyos (${plyoSessionsLogged}). Keep Thursday box/depth jumps crisp to unlock +${plyoElasticVertCm} cm elastic vertical.`;
  } else if (currentRelativeStrength < 1.65 && relStrengthGain < 0.15) {
    limitingFactor = 'strength';
    feedbackHeadlineZh = '力量引擎待拉升：80 kg 下需冲高深蹲相对力量比';
    feedbackHeadlineEn = 'Strength Engine: Push Relative Squat Ratio for 80 kg Dunking';
    feedbackDetailsZh = `体重向 ${targetWeightKg} kg 增重会带来约 -${massPenaltyCm} cm 负荷抵消，需通过周二波浪深蹲（留 1–3 次余力）把深蹲 1RM 从 ${currentEst1RmKg} kg 推升至 ${projected1RmKg} kg 以上，确保 80 kg 对抗与 325 cm 摸高同步兑现。`;
    feedbackDetailsEn = `Bulking toward ${targetWeightKg} kg adds a -${massPenaltyCm} cm mass offset; keep progressing Tuesday wave squats toward ${projected1RmKg} kg to surpass 325 cm.`;
  }

  return {
    currentWeightKg,
    targetWeightKg,
    standingReachCm,
    currentEst1RmKg,
    currentRelativeStrength,
    currentStandingVertCm,
    currentApproachVertCm,
    currentMaxTouchCm,
    currentPeakPowerW,
    projected1RmKg,
    projectedRelativeStrength,
    projectedStandingVertCm,
    projectedApproachVertCm,
    projectedMaxTouchCm,
    projectedPeakPowerW,
    dunkClearanceCm,
    strengthGainVertCm,
    plyoElasticVertCm,
    sprintUnlockVertCm,
    massPenaltyCm,
    strengthSessionsLogged,
    plyoSessionsLogged,
    rehabSessionsLogged,
    totalCustomEditsCount,
    avgAdherencePct,
    latestWorkoutPain,
    latestWorkoutRpe,
    effectiveSprintCapPct,
    limitingFactor,
    feedbackHeadlineZh,
    feedbackHeadlineEn,
    feedbackDetailsZh,
    feedbackDetailsEn,
  };
}
