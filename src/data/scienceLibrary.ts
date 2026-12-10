import { type LibraryDrill, type SciencePaper } from '../types';

export const SCIENCE_PAPERS: SciencePaper[] = [
  {
    id: 'suchomel_2016',
    authors: 'Suchomel, T. J., Nimphius, S., & Stone, M. H.',
    year: 2016,
    journal: 'Sports Medicine',
    title: {
      zh: '最大肌力在竞技运动表现中的核心作用（相对力量三阶段模型）',
      en: 'The Importance of Muscular Strength in Athletic Performance',
    },
    coreMechanism: {
      zh: '系统论证了下肢最大相对力量（深蹲 1RM / 体重）是发力率（RFD）、起跳高度与预防软组织损伤的底层引擎；在达到约 1.8–2.0× 体重深蹲前，提升最大力量带来的弹跳与加速收益最高。',
      en: 'Demonstrates that lower-body relative strength (Squat 1RM / BW) underpins RFD, vertical jump, and soft-tissue resilience up through the ~1.8–2.0× BW threshold.',
    },
    applicationToYou: {
      zh: '你当前 77 kg、深蹲 110 kg 3×3 / 100 kg 5×5（推算 1RM ≈ 122 kg，即 1.58× 体重），正处于“力量关联红利期”。体重增至 80 kg 同时将深蹲推向 140–150 kg（1.75–1.88× 体重），才能确保增重 10 kg（对比 70 kg 时期）依然跳出 325 cm！',
      en: 'At 77 kg with ~122 kg est. 1RM (1.58× BW), you sit squarely in the Strength Association phase. Pushing squat toward 140–150 kg while growing to 80 kg guarantees higher bounce even +10 kg heavier than your old 70 kg dunk weight.',
    },
    appliedCycles: 'Cycle 1–2 (W1–W6)',
  },
  {
    id: 'cormie_2011',
    authors: 'Cormie, P., McGuigan, M. R., & Newton, R. U.',
    year: 2011,
    journal: 'Sports Medicine',
    title: {
      zh: '发展最大神经肌肉功率（两部曲）：复合训练与后激活增强效应（PAP）',
      en: 'Developing Maximal Neuromuscular Power (Parts I & II)',
    },
    coreMechanism: {
      zh: '阐明单纯重蹲会变强但起跳时间窗口仅 <200 ms，必须通过复合训练（大重量后 3–4 分钟接爆发跳）利用肌球蛋白轻链磷酸化与快肌募集（PAP），把静态力量转化为高速度弹跳功率。',
      en: 'Shows that vertical takeoff lasts <200 ms, so heavy strength must be paired via PAP complex sets (3–4 min post-heavy lift) and ballistic power to shift the early force-time curve upward.',
    },
    applicationToYou: {
      zh: '第 4–6 周周四启用重深蹲 + 箱跳/栏架跳 PAP 复合组，第 7–8 周周二升级为完整法国对比四连组，打通“深蹲上涨 → 实战弹跳暴涨”的最后一公里。',
      en: 'Drives Thursday PAP complexes in Weeks 4–6 and Tuesday full French Contrast clusters in Weeks 7–8 so squat gains directly raise rim clearance.',
    },
    appliedCycles: 'Cycle 2–3 (W4–W8)',
  },
  {
    id: 'morin_samozino_2016',
    authors: 'Morin, J. B., & Samozino, P.',
    year: 2016,
    journal: 'Int. J. Sports Physiol. Perform. (IJSPP)',
    title: {
      zh: '垂直纵跳与冲刺的力-速-功率曲线个体化诊断与训练处方',
      en: 'Interpreting Power-Force-Velocity Profiles for Individualized Training',
    },
    coreMechanism: {
      zh: '证明纵跳高度取决于最大功率（Pmax）与力-速失衡度（FVimb）。偏“速度/弹性型”选手需补足重负荷 F0，偏“力量型”选手需补足轻负荷跳蹲与反应跳 V0，双轨平衡即可在不增加过多疲劳下显著提弹跳。',
      en: 'Proves jump height depends on both Pmax and minimizing Force-Velocity Imbalance (FVimb)—pairing heavy force work (F0) with 20–30% BW ballistic jump squats (V0).',
    },
    applicationToYou: {
      zh: '你曾 70 kg 摸高 315 cm 且伤后仍可单脚抓框，说明具备优秀先天弹性，但增重至 80 kg 后必须同步覆盖周二/周四高力端（F0）与周六单侧/轻负重跳蹲高速度端（V0）。',
      en: 'Your prior 315 cm touch at 70 kg and current 1-foot rim grab show strong elasticity; balancing Tue/Thu force (F0) with Sat 20–25% BW jump squats (V0) optimizes your curve at 80 kg.',
    },
    appliedCycles: 'All Cycles (Tue/Thu/Sat Split)',
  },
  {
    id: 'askling_2013',
    authors: 'Askling, C. M., Tengvar, M., & Thorstensson, A.',
    year: 2013,
    journal: 'British Journal of Sports Medicine (BJSM)',
    title: {
      zh: '精英运动员肌肉急性拉伤的随机对照试验：Askling L-Protocol 离心拉长康复法',
      en: 'Acute Hamstring Injuries RCT: Lengthening-Focused L-Protocol vs Conventional Rehab',
    },
    coreMechanism: {
      zh: '对比传统向心康复（平均 51 天重返赛场），以长肌长度离心收缩为核心的 L-Protocol（Extender / Diver / Glider）将重返全速运动时间缩短至 28 天且大幅降低再撕裂率。',
      en: 'Lengthening-focused eccentric loading (Extender, Diver, Glider) cut return-to-full-sprint timelines from 51 days to 28 days with minimal re-injury.',
    },
    applicationToYou: {
      zh: '针对你“两月前撕裂、能单脚起跳抓框但不敢全力冲刺”的状态，采用离心拉长重塑 + 疼痛 ≤2/10 门控下的分级冲刺（75%→80%→85%→90%→95%→100%），在 2.15 前彻底消除心理与组织恐惧。',
      en: 'Directly resolves your 2-month post-tear hesitation at top sprint speed via progressive eccentric remodeling and pain-gated sprint caps (75%→100%).',
    },
    appliedCycles: 'Cycle 1–4 (Continuous Pain Gate)',
  },
  {
    id: 'dietz_pjf_thp',
    authors: 'Cal Dietz · Paul Fabritz (PJF) · THP Strength',
    year: 2024,
    journal: 'Elite S&C & Vertical Jump Systems',
    title: {
      zh: '三向训练周期（离心→等长→向心）+ 法国对比法 + 低量高质扣篮法则',
      en: 'Triphasic Periodization, French Contrast & High-Intent Dunk Programming',
    },
    coreMechanism: {
      zh: 'Cal Dietz 将下肢周期拆分为离心制动→等长刚度→法国对比转化；NBA 训练师 Paul Fabritz 与 THP Strength 强调：每次扣篮训练绝不靠堆次数疲劳，必须 100% 助跑意图 + 3 分钟满休，并配合髌腱等长止痛保护膝盖。',
      en: 'Combines Dietz’s eccentric-isometric-contrast sequence with PJF & THP’s strict low-volume, max-intent dunk sessions and patellar isometric care.',
    },
    applicationToYou: {
      zh: '直接构筑本系统的 10 周 4 阶段时间轴（W1–3 三向离心/等长 → W4–6 PAP 力量峰 → W7–8 法国对比与高质量扣篮日 → W9–10 减量超量恢复冲刺 325 cm）。',
      en: 'Directly structures your 10-week progression from Triphasic base through PAP and French Contrast into a supercompensated Feb 15 325 cm peak.',
    },
    appliedCycles: 'Full 10-Week Architecture',
  },
];

export const DRILL_LIBRARY: LibraryDrill[] = [
  {
    id: 'lib_triphasic_squat',
    name: { zh: '三向控制后蹲（3s 离心 / 2s 底停 / 极速起）', en: 'Triphasic Back Squat (3s Ecc / 2s Pause / Explosive)' },
    pillar: 'strength',
    environment: 'gym',
    targetAdaptation: { zh: '下肢最大肌力（F0）与急停起跳制动吸收能力', en: 'Maximal lower-limb force (F0) & eccentric braking stiffness' },
    protocol: { zh: '4×3–4 · 80–88% 1RM · 组休 3–3.5 分钟', en: '4×3–4 · 80–88% 1RM · 3–3.5 min rest' },
    biomechanicalCues: {
      zh: '下蹲全程保持核心 360° 腹压与足底三点抓地，到达最低点瞬间像弹簧受压般全力加速推起，切忌慢悠悠磨杠。',
      en: '360° core brace, tripod foot stability, zero bounce out of the hole, accelerate upward with maximal intent.',
    },
    commonMistake: {
      zh: '为了追重量出现膝盖内扣、屁股先抬或向心速度过慢，反而降低神经发力率（RFD）。',
      en: 'Knee valgus, hips shooting up early, or grinding slow reps that blunt RFD.',
    },
    sourceFramework: 'Cal Dietz / Suchomel (2016)',
  },
  {
    id: 'lib_french_contrast',
    name: { zh: '法国对比四连组（重蹲 → 跳深 → 跳蹲 → 最大纵跳）', en: 'French Contrast Cluster (Squat → Depth Jump → Jump Squat → Max Vert)' },
    pillar: 'dunk',
    environment: 'gym',
    targetAdaptation: { zh: '全谱力量向弹跳高度的极限转化（RFD + SSC + RSI）', en: 'Peak strength-to-vertical conversion across the full F-V curve' },
    protocol: { zh: '3 轮 · 动作间休 20 秒 · 轮间满休 4 分钟', en: '3 clusters · 20s intra-rest · 4 min inter-cluster rest' },
    biomechanicalCues: {
      zh: 'A1 重蹲不力竭（留 2 次余力），A2 跳深追求 <200 ms 闪电触地，A3 用 20–25% 体重哑铃跳蹲，A4 全力冲击摸高标尺。',
      en: 'Keep A1 crisp (2 RIR), snap off the floor in <200 ms on A2, hit peak power on A3, express max air on A4.',
    },
    commonMistake: {
      zh: '轮间休息不足 3 分钟导致变成“有氧燃脂循环”，彻底丢失爆发神经激活效果。',
      en: 'Cutting inter-set rest below 3 minutes turns a neural power complex into fatiguing cardio.',
    },
    sourceFramework: 'Gilles Cometti / Cal Dietz',
  },
  {
    id: 'lib_bulgarian_split',
    name: { zh: '爆发保加利亚单腿分腿蹲', en: 'Explosive Bulgarian Split Squat' },
    pillar: 'strength',
    environment: 'gym',
    targetAdaptation: { zh: '单脚起跳发力、左右腿均衡与低脊柱疲劳下肢强化', en: 'Single-leg takeoff force & bilateral symmetry with low spinal load' },
    protocol: { zh: '3×6/腿 · 24–44 kg 总负重 · 组休 2 分钟', en: '3×6/leg · 24–44 kg total · 2 min rest' },
    biomechanicalCues: {
      zh: '前脚掌与全脚掌稳压地面、躯干微前倾 15° 让臀股联合发力，起立瞬间垂直加速顶髋。',
      en: 'Slight 15° forward torso lean engages glutes & quads together; drive explosively through mid-foot.',
    },
    commonMistake: {
      zh: '后脚蹬地借力过多，或后凳过高导致腰椎过度反弓。',
      en: 'Pushing too hard off the rear foot or setting the bench too high causing lumbar hyperextension.',
    },
    sourceFramework: 'Week 1–10 Saturday Leg Blueprint',
  },
  {
    id: 'lib_penultimate',
    name: { zh: '倒数第二步（Penultimate Step）长-短节奏助跑起跳', en: 'Penultimate-Step Long-Short Approach Mechanics' },
    pillar: 'dunk',
    environment: 'court',
    targetAdaptation: { zh: '将水平助跑冲速无损转化为垂直摸高高度（+5–10 cm 立竿见影）', en: 'Converts horizontal sprint momentum into vertical lift (+5–10 cm technique gain)' },
    protocol: { zh: '6–12 跳高质助跑 · 每次起跳休 90–180 秒', en: '6–12 quality jumps · 90–180 s full rest' },
    biomechanicalCues: {
      zh: '倒数第二步主动拉长、重心迅速下沉并把双臂后摆蓄力；起跳脚（制动脚）快速前插“刹住”水平冲势，顺势猛甩双臂冲向篮筐。',
      en: 'Lengthen penultimate stride to drop COM and cock arms back; plant takeoff foot aggressively ahead to block horizontal speed into vertical pop.',
    },
    commonMistake: {
      zh: '最后一步减速碎步过多，或起跳前低头看地导致躯干前冲越过篮筐下方。',
      en: 'Chopping steps before takeoff or looking down, causing horizontal drift instead of vertical rise.',
    },
    sourceFramework: 'PJF Performance / THP Strength',
  },
  {
    id: 'lib_five_spot_shoot',
    name: { zh: '比赛节奏 5 点接球跳投 & 无球绕切三分', en: 'Game-Speed 5-Spot Catch & Shoot / Relocation 3s' },
    pillar: 'shooting',
    environment: 'court',
    targetAdaptation: { zh: '提高有效命中率（eFG%）与高心率下出手一致性', en: 'Raises eFG% and repeatable release mechanics under game pace' },
    protocol: { zh: '5 点 × 10 球（50 球）· 配合 6 区投篮图实时记录', en: '5 spots × 10 shots (50 total) tracked on 6-Zone Court Map' },
    biomechanicalCues: {
      zh: '脚步采用垫步（Hop）或 1-2 步提前沉髋，接球瞬间即起跳（零停顿），出手最高点压腕定型至球进网。',
      en: 'Pre-load hips on the hop/1-2 gather, rise in one fluid motion with zero dip delay, hold gooseneck follow-through.',
    },
    commonMistake: {
      zh: '接球后再弯腰二次下蹲，错过空位窗口且导致下肢传导断节。',
      en: 'Catching upright then dipping late—destroys rhythm and invites defender closeouts.',
    },
    sourceFramework: 'Modern Efficiency Shooting Lab',
  },
  {
    id: 'lib_off_dribble_pullup',
    name: { zh: '一运/二运急停干拔中远投', en: '1- & 2-Dribble Hard-Brake Pull-Up Jumper' },
    pillar: 'shooting',
    environment: 'court',
    targetAdaptation: { zh: '自主创造高效率得分机会与突破急停平衡力', en: 'Self-created scoring efficiency & abrupt deceleration balance' },
    protocol: { zh: '4 组 × 12 球（左右手各半）· 追踪 eFG% ≥ 58%', en: '4×12 shots (both hands) · Target eFG% ≥ 58%' },
    biomechanicalCues: {
      zh: '重拍砸球配合内侧脚猛力刹车，顺势合球直上直下起跳，杜绝漂移后仰。',
      en: 'Pound dribble into a firm inside-foot brake; rise straight up vertically without drifting.',
    },
    commonMistake: {
      zh: '急停脚未刹住导致身体前飘，弧度变平打铁。',
      en: 'Drifting forward off-balance, flattening shot arc.',
    },
    sourceFramework: 'NBA Guard Shot Creation',
  },
  {
    id: 'lib_contact_bump',
    name: { zh: '迎撞造空间（Bump-and-Create）篮下对抗终结', en: 'Bump-and-Create Contact Rim Finishing' },
    pillar: 'contact',
    environment: 'court',
    targetAdaptation: { zh: '在 80 kg 体重下吸收防守碰撞并保持高篮下命中率', en: 'Absorbing paint contact at 80 kg while maintaining high rim FG%' },
    protocol: { zh: '4 组 × 6 次/侧 · 垫步/单脚延迟出手打板', en: '4×6/side · Pro-hop & delayed off-glass finishes' },
    biomechanicalCues: {
      zh: '双脚起跳前主动用内侧肩与髋部撞开防守重心，球护在外侧高位，碰撞发生后再延展手臂柔和打板。',
      en: 'Initiate shoulder/hip bump before elevation, shield ball on outside hip, extend softly off glass after impact.',
    },
    commonMistake: {
      zh: '害怕对抗主动躲避导致动作变形、重心后仰失衡。',
      en: 'Fading away from contact instead of initiating it first, causing off-balance misses.',
    },
    sourceFramework: 'Guard Physicality & Finishing System',
  },
  {
    id: 'lib_weighted_pullup_bench',
    name: { zh: '对抗双核：杠铃卧推 + 负重标准引体', en: 'Contact Twin Engine: Barbell Bench + Weighted Pull-Ups' },
    pillar: 'contact',
    environment: 'gym',
    targetAdaptation: { zh: '从 60→75 kg 卧推与 +15 kg 引体构建 80 kg 实战上肢护甲', en: 'Progressing Bench 60→75 kg & Pull-Ups to +15 kg for 80 kg court armor' },
    protocol: { zh: '卧推 5×5 + 负重引体 4×6–8 · 组休 2–2.5 分钟', en: 'Bench 5×5 + Weighted Pull-Ups 4×6–8 · 2–2.5 min rest' },
    biomechanicalCues: {
      zh: '推拉容量 1:1 平衡保护肩关节健康；引体全程肩胛下压不借惯性摆腿。',
      en: '1:1 push-pull volume balances shoulder health; strict pull-ups with zero kipping.',
    },
    commonMistake: {
      zh: '只练卧推忽视背部拉力和旋转核心，导致圆肩影响投篮手型与空中对抗。',
      en: 'Over-indexing bench without pulling or rotational core—harms shooting mechanics and aerial balance.',
    },
    sourceFramework: '77→80 kg Lean Confrontation Block',
  },
  {
    id: 'lib_askling_l',
    name: { zh: 'Askling L-Protocol 拉伤离心康复（伸展/俯冲/滑行）', en: 'Askling L-Protocol Eccentric Rehab (Extender / Diver / Glider)' },
    pillar: 'recovery',
    environment: 'recovery',
    targetAdaptation: { zh: '重塑撕裂后肌束离心长度，安全解锁 100% 全速冲刺', en: 'Restores injured fascicle eccentric length for safe 100% max-speed sprinting' },
    protocol: { zh: '俯冲 3×6/腿 + 滑行 3×6/腿（疼痛严格 ≤2/10）', en: 'Diver 3×6/leg + Glider 3×6/leg (pain strictly ≤2/10)' },
    biomechanicalCues: {
      zh: '“滑行”时重心压在伤腿脚跟向后缓慢滑出至轻度牵拉感，收回时完全靠手臂撑起，只让伤腿承担高质量离心负荷！',
      en: 'On the Glider, load the heel of the recovering leg during the backward slide, then use arms to return—pure eccentric remodeling.',
    },
    commonMistake: {
      zh: '忍痛硬拉（痛感 >3/10）或过早取消离心训练直接 100% 冲刺导致二次拉伤。',
      en: 'Pushing past 3/10 pain or jumping straight to 100% sprinting without eccentric length prep.',
    },
    sourceFramework: 'Askling et al. (BJSM 2013)',
  },
  {
    id: 'lib_patellar_iso',
    name: { zh: '髌腱 & 比目鱼肌等长止痛与刚度重塑', en: 'Patellar & Soleus Heavy Isometric Tendon Shield' },
    pillar: 'recovery',
    environment: 'recovery',
    targetAdaptation: { zh: '降低跳跃膝疼痛、提升高频扣篮期肌腱承重上限', en: 'Reduces jumper’s knee pain and fortifies tendon load capacity during dunk cycles' },
    protocol: { zh: '4 组 × 40 秒（60° 靠墙静蹲 / 屈膝提踵等长）· 休 60 秒', en: '4×40 s (60° wall sit / bent-knee soleus iso) · 60 s rest' },
    biomechanicalCues: {
      zh: '保持稳定 70% 等长张力，呼吸平稳不憋气；在高强度跳跃前后均适用。',
      en: 'Steady 70% isometric tension with calm breathing; effective pre-jump analgesic and recovery-day shield.',
    },
    commonMistake: {
      zh: '角度过深导致关节挤压痛，或时间不足 30 秒未达到肌腱应力遮蔽止痛阈值。',
      en: 'Dropping too deep into joint compression pain or cutting holds short of 30 seconds.',
    },
    sourceFramework: 'Rio et al. (BJSM 2015)',
  },
];
