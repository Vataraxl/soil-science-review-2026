import React, { useMemo, useState } from 'react';
import {
  Atom,
  CheckCircle2,
  HelpCircle,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  XCircle,
} from 'lucide-react';

type MineralType = 'kaolinite' | 'montmorillonite';
type ColloidSystem = 'montmorillonite' | 'redSoil' | 'humus';
type DoubleLayerId = 'core' | 'potential' | 'inactive' | 'diffuse' | 'bulk';

interface DoubleLayerInfo {
  id: DoubleLayerId;
  orderLabel: string;
  name: string;
  chargeRole: string;
  definition: string;
  examPoint: string;
  color: string;
}

const DOUBLE_LAYERS: DoubleLayerInfo[] = [
  {
    id: 'core',
    orderLabel: '① 最内核心',
    name: '胶核 (d < 2 μm)',
    chargeRole: '固相核心颗粒（多带负电）',
    definition:
      '直径小于 2 μm（或至少一轴 < 100 nm）的黏土矿物、铁铝氧化物或腐殖质大分子固相颗粒本身，是胶体微粒的核心骨架。',
    examPoint: '胶核通过同晶置换、断键或表面羟基解离使表面呈电负性，从而吸引外围反号离子。',
    color: '#a97c5b',
  },
  {
    id: 'potential',
    orderLabel: '② 内界面层',
    name: '决定电位离子层',
    chargeRole: '直接决定表面电位正负与大小（负电荷所在）',
    definition:
      '紧贴胶核表面、通过化学键或同晶置换产生的带电离子层（绝大多数土壤胶体此层带负电，是胶粒净电性的决定层）。',
    examPoint: '记住“决定电位离子层 + 补偿离子层 = 胶体双电层”；胶粒与决定电位离子共同构成胶体负电荷核心。',
    color: '#c64545',
  },
  {
    id: 'inactive',
    orderLabel: '③ 补偿层·内圈',
    name: '非活性层（紧密层）',
    chargeRole: '反号阳离子（静电牢牢束缚，不自由移动）',
    definition:
      '紧邻决定电位离子层的部分补偿阳离子。由于距离胶核极近、受静电引力极强，吸附极为牢固，随胶核共同运动且难以参与离子交换。',
    examPoint: '容易与扩散层混淆：非活性层受束缚太紧，通常不直接参与溶液阳离子快速交换。',
    color: '#e8a55a',
  },
  {
    id: 'diffuse',
    orderLabel: '④ 补偿层·外圈',
    name: '扩散层（交换主导层）',
    chargeRole: '反号阳离子（可与本体溶液自由扩散交换）',
    definition:
      '补偿离子层的外围部分：既受胶核静电引力吸引，又受离子热运动向溶液扩散，形成由浓到稀的梯度分布。',
    examPoint:
      '核心考点① 阳离子交换主要发生在此层！② 扩散层厚度决定胶体分散或凝聚：吸附 Na⁺ 时扩散层变厚、胶体分散；吸附 Ca²⁺/Al³⁺ 时扩散层变薄、胶体凝聚成团粒！',
    color: '#5db8a6',
  },
  {
    id: 'bulk',
    orderLabel: '⑤ 最外背景',
    name: '本体溶液（自由土壤溶液）',
    chargeRole: '电中性（游离阳离子与阴离子浓度相等）',
    definition:
      '处于胶体双电层影响范围之外的自由土壤溶液，阴阳离子自由热运动且总电荷平衡。',
    examPoint: '当外加电解质浓度升高时，本体溶液离子压缩扩散层，促进胶体凝聚沉淀。',
    color: '#4a90c2',
  },
];

interface DoubleLayerQuizItem {
  id: string;
  prompt: string;
  answerId: DoubleLayerId;
  explanation: string;
}

const DOUBLE_LAYER_QUIZ: DoubleLayerQuizItem[] = [
  {
    id: 'dlq-1',
    prompt: '土壤阳离子交换作用（CEC）中，主要与本体溶液阳离子发生可逆交换的是哪一层？',
    answerId: 'diffuse',
    explanation: '扩散层中的补偿阳离子束缚较弱、可自由热运动扩散，是土壤阳离子交换作用的主要场所（第三章2 P1）。',
  },
  {
    id: 'dlq-2',
    prompt: '胶体吸附 Na⁺ 会变厚导致分散板结、吸附 Ca²⁺ 会变薄促进团聚，这一“厚度变化决定凝聚与分散”的层是？',
    answerId: 'diffuse',
    explanation: '补偿离子层的扩散层越厚（高水化半径一价 Na⁺），双电层排斥越强导致分散；扩散层越薄（高价 Ca²⁺/Fe³⁺），越易凝聚。',
  },
  {
    id: 'dlq-3',
    prompt: '紧贴胶核表面、直接决定胶体表面电位正负与电荷量大小的离子层称为？',
    answerId: 'potential',
    explanation: '决定电位离子层位于胶核最表层，直接决定了胶体粒子表面所带电荷的性质与电位高低。',
  },
  {
    id: 'dlq-4',
    prompt: '属于补偿离子层内圈、受胶核强大静电牢牢束缚、随胶粒共动而难以参加离子交换的是？',
    answerId: 'inactive',
    explanation: '补偿离子层分为内圈“非活性层”（紧密吸附、难交换）与外圈“扩散层”（可自由交换）。',
  },
  {
    id: 'dlq-5',
    prompt: '处于双电层最中心、粒径小于 2 μm 且常由黏土矿物或腐殖质构成的固相微粒骨架是？',
    answerId: 'core',
    explanation: '最内层为胶核（d < 2 μm），外包决定电位离子层与补偿离子层（非活性层 + 扩散层）。',
  },
];

interface MineralQuizItem {
  id: string;
  prompt: string;
  answer: MineralType;
  explanation: string;
}

const MINERAL_QUIZ: MineralQuizItem[] = [
  {
    id: 'mq-1',
    prompt: '由 1 层硅氧片和 1 层水铝片组成，层间以氢键紧联，晶格间距固定为 0.72 nm 不膨胀',
    answer: 'kaolinite',
    explanation: '高岭石为 1:1 型晶层，层间强氢键将间距锁死在 0.72 nm，因此遇水不易膨胀。',
  },
  {
    id: 'mq-2',
    prompt: '晶格内普遍发生 Si⁴⁺→Al³⁺、Al³⁺→Mg²⁺ 同晶置换，CEC 高达 80~100 cmol(+)/kg',
    answer: 'montmorillonite',
    explanation: '蒙脱石为 2:1 型，普遍存在同晶置换产生大量永久负电荷，CEC 远高于高岭石（5~15）。',
  },
  {
    id: 'mq-3',
    prompt: '比表面积高达 600~800 m²/g（含内表面），湿润时晶格间距可膨胀至 2.14 nm',
    answer: 'montmorillonite',
    explanation: '蒙脱石晶层间分子力弱，水分子和阳离子可进入层间使间距从 0.96 nm 膨胀至 2.14 nm，比表面积极大。',
  },
  {
    id: 'mq-4',
    prompt: '在我国南方热带、亚热带（红壤、砖红壤）普遍存在，而在华北、东北、西北含量很少',
    answer: 'kaolinite',
    explanation: '高温多雨强淋溶环境易脱硅形成 1:1 型高岭石（南方红黄壤为主）；温带湿润半湿润则多 2:1 型蒙脱石。',
  },
  {
    id: 'mq-5',
    prompt: '在盐基饱和度完全相同时，吸附的养分主要位于晶格外表面、对植物有效度更高',
    answer: 'kaolinite',
    explanation: '第三章2 P4：高岭石在外表面吸附、结合较弱易释放，同饱和度下养分有效度 高岭石 > 蒙脱石。',
  },
  {
    id: 'mq-6',
    prompt: '在我国东北黑钙土以及华北褐土、栗钙土和西北灰钙土中含量较多',
    answer: 'montmorillonite',
    explanation: '第三章1 P6 原文：蒙脱石主要分布在东北黑钙土和华北褐色土、栗钙土、西北灰钙土中。',
  },
  {
    id: 'mq-7',
    prompt: '几乎无同晶置换，电荷主要靠边缘断键与表面羟基解离，比表面积仅 5~20 m²/g',
    answer: 'kaolinite',
    explanation: '高岭石极少同晶代换，以边缘断键等可变电荷为主，颗粒较粗（5~20 m²/g），胀缩与粘结性弱。',
  },
  {
    id: 'mq-8',
    prompt: '胀缩性极强、吸湿性强、湿粘干裂且粘结/可塑性极高，耕作性能差',
    answer: 'montmorillonite',
    explanation: '蒙脱石胀缩性强、粘结粘着性强烈，极不利于耕作（湿时成泥、干时裂缝拉断根系）。',
  },
];

interface IonToken {
  id: string;
  label: string;
  valence: string;
  note: string;
}

// 讲义第三章1 P8：阳离子引起胶体凝聚作用大小的正确顺序
const CORRECT_COAGULATION_ORDER: IonToken[] = [
  { id: 'Fe3+', label: 'Fe³⁺', valence: '+3 价', note: '三价铁离子电荷高，压缩双电层与凝聚力最强' },
  { id: 'Al3+', label: 'Al³⁺', valence: '+3 价', note: '三价铝离子紧随铁后（酸性土中常致胶体凝聚并有毒害）' },
  { id: 'Ca2+', label: 'Ca²⁺', valence: '+2 价', note: '二价钙离子是形成水稳性团粒结构最佳的“桥梁”离子' },
  { id: 'Mg2+', label: 'Mg²⁺', valence: '+2 价', note: '同为二价，水化半径大于 Ca²⁺，凝聚力略弱于 Ca²⁺' },
  { id: 'NH4+', label: 'NH₄⁺', valence: '+1 价', note: '一价离子中水化半径较小（交换序列中与 K⁺ 相近）' },
  { id: 'K+', label: 'K⁺', valence: '+1 价', note: '一价钾离子，水化半径小于 Na⁺，凝聚力大于 Na⁺' },
  { id: 'Na+', label: 'Na⁺', valence: '+1 价', note: '水化半径极大、带厚水膜，极易引起胶体分散导致碱土板结' },
];

function shuffleIons(list: IonToken[]): IonToken[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.every((item, idx) => item.id === CORRECT_COAGULATION_ORDER[idx].id)) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export const ColloidBufferLab: React.FC = () => {
  // === 0) 期中小测薄弱项急救舱状态 ===
  const [selectedLayerId, setSelectedLayerId] = useState<DoubleLayerId>('diffuse');
  const [dlAnswers, setDlAnswers] = useState<Record<string, DoubleLayerId>>({});
  const [mineralQuizIdx, setMineralQuizIdx] = useState<number>(0);
  const [mineralChoice, setMineralChoice] = useState<MineralType | null>(null);
  const [mineralScore, setMineralScore] = useState<number>(0);
  const [mineralStreak, setMineralStreak] = useState<number>(0);
  const [mineralDoneCount, setMineralDoneCount] = useState<number>(0);

  // === 1) 黏土矿物晶层切换与吸水膨胀开关 ===
  const [mineral, setMineral] = useState<MineralType>('montmorillonite');
  const [hydrated, setHydrated] = useState<boolean>(true);

  // === 2) pH 滑块与胶体电荷模型 ===
  const [ph, setPh] = useState<number>(6.5);
  const [colloidSystem, setColloidSystem] = useState<ColloidSystem>('redSoil');

  // === 3) 阳离子凝聚力排序挑战状态 ===
  const [poolIons, setPoolIons] = useState<IonToken[]>(() => shuffleIons(CORRECT_COAGULATION_ORDER));
  const [slots, setSlots] = useState<(IonToken | null)[]>(() => Array(7).fill(null));
  const [checkedOrder, setCheckedOrder] = useState<boolean>(false);
  const [dragIonId, setDragIonId] = useState<string | null>(null);

  const selectedLayer = DOUBLE_LAYERS.find((l) => l.id === selectedLayerId) ?? DOUBLE_LAYERS[3];
  const dlCorrectCount = DOUBLE_LAYER_QUIZ.filter((q) => dlAnswers[q.id] === q.answerId).length;
  const dlAnsweredCount = Object.keys(dlAnswers).length;

  const currentMineralQ = MINERAL_QUIZ[mineralQuizIdx];

  const handleAnswerMineralQ = (choice: MineralType) => {
    if (mineralChoice !== null) return;
    setMineralChoice(choice);
    setMineralDoneCount((c) => c + 1);
    if (choice === currentMineralQ.answer) {
      setMineralScore((s) => s + 1);
      setMineralStreak((st) => st + 1);
    } else {
      setMineralStreak(0);
    }
  };

  const handleNextMineralQ = () => {
    if (mineralQuizIdx + 1 < MINERAL_QUIZ.length) {
      setMineralQuizIdx((i) => i + 1);
      setMineralChoice(null);
    }
  };

  const handleRestartMineralQuiz = () => {
    setMineralQuizIdx(0);
    setMineralChoice(null);
    setMineralScore(0);
    setMineralStreak(0);
    setMineralDoneCount(0);
  };

  // 计算当前 pH 下的永久负电荷、可变负电荷、可变正电荷
  const chargeStats = useMemo(() => {
    let permanentNeg = 0;
    let variableNeg = 0;
    let variablePos = 0;
    let isoelectricPoint = 4.8;
    let title = '';
    let mechanism = '';

    if (colloidSystem === 'montmorillonite') {
      permanentNeg = 78;
      variableNeg = Number((4 + Math.max(0, ph - 3.5) * 2.2).toFixed(1));
      variablePos = ph < 4.3 ? Number(((4.3 - ph) * 2.5).toFixed(1)) : 0;
      isoelectricPoint = 2.5;
      title = '2:1 型蒙脱石体系（恒电荷主导）';
      mechanism = '电荷约 85–95% 来自晶格内同晶置换（永久负电荷，不随 pH 改变），仅边缘断键有少量可变电荷。';
    } else if (colloidSystem === 'redSoil') {
      permanentNeg = 6;
      variableNeg = Number((2 + Math.pow(Math.max(0, ph - 3.5), 1.45) * 2.1).toFixed(1));
      isoelectricPoint = 5.0;
      variablePos = ph < 5.2 ? Number((Math.pow(5.2 - ph, 1.35) * 6.5).toFixed(1)) : 0;
      title = '1:1 型高岭石 + 铁铝氧化物（可变电荷/两性胶体主导）';
      mechanism =
        ph < 5.0
          ? 'pH < 等电点（≈5.0）：铁铝胶体发生质子化 Al(OH)₃ + H⁺ → Al(OH)₂⁺ + H₂O，表面出现正电荷，可吸附 NO₃⁻、H₂PO₄⁻（甚至固磷）。'
          : 'pH 升高时表面羟基及高岭石断键（Si-O⁻、Al-O⁻）解离释放 H⁺ 增多，可变负电荷明显增加、阳离子保持能力提高。';
    } else {
      permanentNeg = 0;
      variableNeg = Number((35 + Math.pow(Math.max(0, ph - 3.0), 1.25) * 26).toFixed(1));
      isoelectricPoint = 3.2;
      variablePos = ph < 3.8 ? Number(((3.8 - ph) * 5).toFixed(1)) : 0;
      title = '土壤有机腐殖质胶体（高 CEC 可变负电荷）';
      mechanism =
        '由羧基（-COOH）、酚羟基、醇羟基解离 H⁺ 而带大量负电荷；pH 越高解离越充分，CEC 远高于矿质胶体（150–500 cmol(+)/kg）。';
    }

    const totalNeg = Number((permanentNeg + variableNeg).toFixed(1));
    const netCharge = Number((totalNeg - variablePos).toFixed(1));
    return {
      permanentNeg,
      variableNeg,
      variablePos,
      totalNeg,
      netCharge,
      isoelectricPoint,
      title,
      mechanism,
    };
  }, [ph, colloidSystem]);

  // 排序挑战交互方法
  const handlePickFromPool = (ion: IonToken) => {
    const firstEmptyIdx = slots.findIndex((s) => s === null);
    if (firstEmptyIdx === -1) return;
    const nextSlots = [...slots];
    nextSlots[firstEmptyIdx] = ion;
    setSlots(nextSlots);
    setPoolIons((prev) => prev.filter((item) => item.id !== ion.id));
    setCheckedOrder(false);
  };

  const handleRemoveFromSlot = (idx: number) => {
    const ion = slots[idx];
    if (!ion) return;
    const nextSlots = [...slots];
    nextSlots[idx] = null;
    setSlots(nextSlots);
    setPoolIons((prev) => [...prev, ion]);
    setCheckedOrder(false);
  };

  const handleDropToSlot = (targetIdx: number) => {
    if (!dragIonId) return;
    const fromPool = poolIons.find((i) => i.id === dragIonId);
    const fromSlotIdx = slots.findIndex((s) => s?.id === dragIonId);
    const existingAtTarget = slots[targetIdx];

    const nextSlots = [...slots];
    let nextPool = [...poolIons];

    if (fromPool) {
      nextPool = nextPool.filter((i) => i.id !== dragIonId);
      if (existingAtTarget) nextPool.push(existingAtTarget);
      nextSlots[targetIdx] = fromPool;
    } else if (fromSlotIdx !== -1 && fromSlotIdx !== targetIdx) {
      nextSlots[targetIdx] = slots[fromSlotIdx];
      nextSlots[fromSlotIdx] = existingAtTarget;
    }

    setSlots(nextSlots);
    setPoolIons(nextPool);
    setDragIonId(null);
    setCheckedOrder(false);
  };

  const handleResetChallenge = () => {
    setPoolIons(shuffleIons(CORRECT_COAGULATION_ORDER));
    setSlots(Array(7).fill(null));
    setCheckedOrder(false);
  };

  const correctCount = slots.filter(
    (s, idx) => s && s.id === CORRECT_COAGULATION_ORDER[idx].id,
  ).length;
  const allFilled = slots.every((s) => s !== null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
      {/* ==================== 置顶：期中小测薄弱项急救专区 ==================== */}
      <div
        className="card-soft"
        style={{
          padding: '18px',
          border: '1.5px solid var(--color-primary)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Stethoscope size={19} color="var(--color-primary)" />
            <h3 style={{ fontSize: '16.5px', fontWeight: 700, color: 'var(--color-ink)' }}>
              🩺 期中小测薄弱项急救专区
            </h3>
            <span className="badge badge-coral">靶向攻克：双电层构造 + 蒙脱石 vs 高岭石</span>
          </div>
          <span style={{ fontSize: '12.5px', color: 'var(--color-muted)' }}>
            点击交互解剖图层或完成 5+8 题快测，考前 3 分钟彻底拿下期中失分点
          </span>
        </div>

        {/* 子卡 A：土壤胶体双电层构造 SVG 交互解剖图 + 5 题层级秒认测验 */}
        <div className="card-canvas" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={16} color="var(--color-primary)" />
              <h4 style={{ fontSize: '15px', fontWeight: 600 }}>子卡 A · 土壤胶体微粒双电层构造交互解剖图</h4>
            </div>
            <span className="badge badge-cream">第三章1 P1 原图精解</span>
          </div>

          {/* 解剖图与详表自适应网格 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
              gap: '16px',
              alignItems: 'center',
            }}
          >
            {/* 同心环交互解剖图 SVG */}
            <svg
              viewBox="0 0 420 290"
              style={{
                width: '100%',
                maxWidth: '100%',
                height: 'auto',
                display: 'block',
                backgroundColor: '#faf9f5',
                borderRadius: '10px',
                border: '1px solid var(--border-hairline)',
                userSelect: 'none',
              }}
            >
              {/* 5. 本体溶液背景（可点击） */}
              <rect
                x={4}
                y={4}
                width={412}
                height={282}
                rx={10}
                fill={selectedLayerId === 'bulk' ? '#dcebf7' : '#eff5fa'}
                stroke={selectedLayerId === 'bulk' ? '#4a90c2' : 'transparent'}
                strokeWidth={2.5}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedLayerId('bulk')}
              />
              <text x={18} y={24} fontSize={11.5} fontWeight={700} fill="#1e4e79" style={{ cursor: 'pointer' }} onClick={() => setSelectedLayerId('bulk')}>
                ⑤ 本体溶液（电中性自由溶液）
              </text>
              {/* 游离阴阳离子 */}
              {[
                [38, 66, '+'], [372, 74, '−'], [42, 224, '−'], [366, 222, '+'], [352, 146, '−'], [58, 144, '+'],
              ].map(([ix, iy, sign], i) => (
                <g key={i} pointerEvents="none">
                  <circle cx={Number(ix)} cy={Number(iy)} r={9} fill={sign === '+' ? '#4a90c2' : '#7b8794'} fillOpacity={0.85} />
                  <text x={Number(ix)} y={Number(iy) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">
                    {sign}
                  </text>
                </g>
              ))}

              {/* 4. 补偿离子层·外圈（扩散层） */}
              <circle
                cx={210}
                cy={150}
                r={112}
                fill={selectedLayerId === 'diffuse' ? '#cde9e2' : '#e4f2ee'}
                stroke={selectedLayerId === 'diffuse' ? '#216b5d' : '#5db8a6'}
                strokeWidth={selectedLayerId === 'diffuse' ? 3 : 1.5}
                strokeDasharray="6,4"
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedLayerId('diffuse')}
              />
              {/* 扩散层阳离子（可自由交换） */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const cx = 210 + Math.cos(rad) * 96;
                const cy = 150 + Math.sin(rad) * 96;
                return (
                  <g key={`diff-${deg}`} pointerEvents="none">
                    <circle cx={cx} cy={cy} r={8.5} fill="#5db8a6" />
                    <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#fff">
                      +
                    </text>
                  </g>
                );
              })}

              {/* 3. 补偿离子层·内圈（非活性层/紧密层） */}
              <circle
                cx={210}
                cy={150}
                r={80}
                fill={selectedLayerId === 'inactive' ? '#fae1be' : '#f7ebd8'}
                stroke={selectedLayerId === 'inactive' ? '#b36b16' : '#e8a55a'}
                strokeWidth={selectedLayerId === 'inactive' ? 3 : 1.6}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedLayerId('inactive')}
              />
              {[18, 78, 138, 198, 258, 318].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const cx = 210 + Math.cos(rad) * 67;
                const cy = 150 + Math.sin(rad) * 67;
                return (
                  <g key={`inact-${deg}`} pointerEvents="none">
                    <circle cx={cx} cy={cy} r={8} fill="#d9822b" />
                    <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
                      +
                    </text>
                  </g>
                );
              })}

              {/* 2. 决定电位离子层 */}
              <circle
                cx={210}
                cy={150}
                r={53}
                fill={selectedLayerId === 'potential' ? '#f6d2d2' : '#fae8e8'}
                stroke={selectedLayerId === 'potential' ? '#9c2d2d' : '#c64545'}
                strokeWidth={selectedLayerId === 'potential' ? 3 : 1.8}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedLayerId('potential')}
              />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const cx = 210 + Math.cos(rad) * 44;
                const cy = 150 + Math.sin(rad) * 44;
                return (
                  <g key={`pot-${deg}`} pointerEvents="none">
                    <circle cx={cx} cy={cy} r={7.5} fill="#c64545" />
                    <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">
                      −
                    </text>
                  </g>
                );
              })}

              {/* 1. 胶核 (d < 2μm) */}
              <circle
                cx={210}
                cy={150}
                r={33}
                fill={selectedLayerId === 'core' ? '#8c5e3c' : '#a97c5b'}
                stroke={selectedLayerId === 'core' ? '#141413' : '#6b4429'}
                strokeWidth={selectedLayerId === 'core' ? 2.5 : 1.2}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedLayerId('core')}
              />
              <text x={210} y={147} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#faf9f5" pointerEvents="none">
                ① 胶核
              </text>
              <text x={210} y={162} textAnchor="middle" fontSize={9.5} fill="#f5f0e8" pointerEvents="none">
                d &lt; 2 μm
              </text>

              {/* 底部清晰指引图例 */}
              <text x={210} y={278} textAnchor="middle" fontSize={10.5} fill="#3d3d3a" fontWeight={500}>
                点击同心环高亮解析：②决定电位(−) → ③非活性层(+) → ④扩散层(+)
              </text>
            </svg>

            {/* 右侧：层级选择胶囊 + 选中详情卡 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {DOUBLE_LAYERS.map((layer) => {
                  const active = layer.id === selectedLayerId;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() => setSelectedLayerId(layer.id)}
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      style={{
                        borderColor: active ? layer.color : 'var(--border-hairline)',
                        backgroundColor: active ? layer.color : undefined,
                      }}
                    >
                      {layer.orderLabel} · {layer.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>

              <div
                className="card-dark"
                style={{
                  padding: '14px 16px',
                  borderLeft: `4px solid ${selectedLayer.color}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <strong style={{ fontSize: '15px', color: '#faf9f5' }}>
                    {selectedLayer.orderLabel}：{selectedLayer.name}
                  </strong>
                  <span className="badge badge-coral" style={{ fontSize: '11px' }}>
                    {selectedLayer.chargeRole}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#ebe6df', lineHeight: 1.55 }}>
                  {selectedLayer.definition}
                </p>
                <div
                  style={{
                    fontSize: '12.5px',
                    color: '#e8a55a',
                    backgroundColor: 'var(--bg-surface-dark-soft)',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    lineHeight: 1.5,
                  }}
                >
                  <strong>期中/期末易错点：</strong>
                  {selectedLayer.examPoint}
                </div>
              </div>
            </div>
          </div>

          {/* 5 题层级秒认互动小测 */}
          <div className="card-cream" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-ink)' }}>
                双电层 5 题秒认通关（已答 {dlAnsweredCount}/5 · 命中 {dlCorrectCount} 题）
              </span>
              {dlAnsweredCount > 0 && (
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setDlAnswers({})}>
                  <RefreshCw size={13} />
                  清空重测
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {DOUBLE_LAYER_QUIZ.map((q, qIdx) => {
                const chosen = dlAnswers[q.id];
                const answered = chosen !== undefined;
                const isRight = chosen === q.answerId;
                return (
                  <div
                    key={q.id}
                    className="card-canvas"
                    style={{
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      borderColor: answered
                        ? isRight
                          ? 'var(--color-success)'
                          : 'var(--color-error)'
                        : 'var(--border-hairline)',
                    }}
                  >
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-ink)' }}>
                      {qIdx + 1}. {q.prompt}
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
                        gap: '6px',
                      }}
                    >
                      {DOUBLE_LAYERS.map((opt) => {
                        const isPicked = chosen === opt.id;
                        const isAns = answered && opt.id === q.answerId;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDlAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            style={{
                              minHeight: '44px',
                              padding: '6px 10px',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '12.5px',
                              fontWeight: isAns || isPicked ? 600 : 500,
                              cursor: 'pointer',
                              border: `1.5px solid ${
                                isAns
                                  ? 'var(--color-success)'
                                  : isPicked && !isRight
                                    ? 'var(--color-error)'
                                    : isPicked
                                      ? 'var(--color-primary)'
                                      : 'var(--border-hairline)'
                              }`,
                              backgroundColor: isAns
                                ? 'var(--color-success-soft)'
                                : isPicked && !isRight
                                  ? 'var(--color-error-soft)'
                                  : 'var(--bg-canvas)',
                              color: 'var(--color-ink)',
                              textAlign: 'center',
                            }}
                          >
                            {opt.name.split(' ')[0]}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div
                        style={{
                          fontSize: '12.5px',
                          color: isRight ? 'var(--color-success-deep)' : 'var(--color-error-deep)',
                          lineHeight: 1.5,
                        }}
                      >
                        {isRight ? '✅ 正确！' : '❌ 选错了，'}
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 子卡 B：蒙脱石（2:1）vs 高岭石（1:1）8 维一屏对比 + 8 题秒判快测 */}
        <div className="card-canvas" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={16} color="var(--color-primary)" />
              <h4 style={{ fontSize: '15px', fontWeight: 600 }}>子卡 B · 蒙脱石（2:1）vs 高岭石（1:1）8 维速记与 8 题秒判</h4>
            </div>
            <span className="badge badge-teal">手机可左右滑表格 · 记忆口诀已附</span>
          </div>

          {/* 8 维一屏对比表 */}
          <div className="soil-table-wrap">
            <table className="soil-table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>对比维度</th>
                  <th>1:1 型 · 高岭石（Kaolinite）</th>
                  <th>2:1 型 · 蒙脱石（Montmorillonite）</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>1. 晶层结构</strong></td>
                  <td>1 层硅氧片 + 1 层水铝片</td>
                  <td>2 层硅氧片夹 1 层水铝片（夹心）</td>
                </tr>
                <tr>
                  <td><strong>2. 层间联结力</strong></td>
                  <td><strong>强（氢键紧联）</strong>，水分子进不去</td>
                  <td><strong>弱（分子间力）</strong>，水与离子易进入</td>
                </tr>
                <tr>
                  <td><strong>3. 晶格间距 (nm)</strong></td>
                  <td>固定 <strong>0.72 nm</strong></td>
                  <td>可变 <strong>0.96 ~ 2.14 nm</strong></td>
                </tr>
                <tr>
                  <td><strong>4. 同晶置换强弱</strong></td>
                  <td>极少/无（断键等可变负电荷为主）</td>
                  <td><strong>普遍强烈</strong>（永久负电荷为主）</td>
                </tr>
                <tr>
                  <td><strong>5. 比表面积 (m²/g)</strong></td>
                  <td>小（<strong>5 ~ 20</strong>，仅外表面）</td>
                  <td>极大（<strong>600 ~ 800</strong>，含巨大内表面）</td>
                </tr>
                <tr>
                  <td><strong>6. CEC (cmol(+)/kg)</strong></td>
                  <td>低（<strong>5 ~ 15</strong> / 3 ~ 15）</td>
                  <td>极高（<strong>80 ~ 100</strong> / 60 ~ 100）</td>
                </tr>
                <tr>
                  <td><strong>7. 胀缩性与耕性</strong></td>
                  <td>胀缩弱、粘结塑性弱、较易耕作</td>
                  <td><strong>胀缩极大</strong>、湿粘干裂、耕性极差</td>
                </tr>
                <tr>
                  <td><strong>8. 南北方分布</strong></td>
                  <td><strong>南方</strong>热带亚热带（红壤/砖红壤）</td>
                  <td><strong>北方</strong>温带（东北黑钙土/华北褐土/西北灰钙土）</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-surface-soft)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '12.5px',
              color: 'var(--color-ink)',
            }}
          >
            <strong>背诵口诀：</strong>
            “<strong>1:1 高岭在南方，氢键 0.72 不膨胀，断键为主 CEC 小；2:1 蒙脱在北方，分子力 2.14 爱膨胀，置换强烈 CEC 高！</strong>”
          </div>

          {/* 8 题一键双按钮秒判快测 */}
          <div className="card-dark" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <strong style={{ fontSize: '14px', color: '#faf9f5' }}>
                ⚡ 高岭石 vs 蒙脱石 · 8 题极速秒判（第 {mineralQuizIdx + 1}/8 题）
              </strong>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge badge-coral">
                  得分 {mineralScore}/{mineralDoneCount} · 连击 {mineralStreak} 🔥
                </span>
                <button type="button" className="btn btn-sm btn-dark" onClick={handleRestartMineralQuiz}>
                  <RefreshCw size={13} />
                  重开一轮
                </button>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-surface-dark-soft)',
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-dark)',
                fontSize: '14.5px',
                fontWeight: 500,
                color: '#faf9f5',
                lineHeight: 1.55,
              }}
            >
              “{currentMineralQ.prompt}” —— 这是哪一种黏土矿物？
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
                gap: '10px',
              }}
            >
              {(
                [
                  { id: 'kaolinite', title: '1:1 型 · 高岭石' },
                  { id: 'montmorillonite', title: '2:1 型 · 蒙脱石' },
                ] as const
              ).map((opt) => {
                const answered = mineralChoice !== null;
                const isRight = answered && opt.id === currentMineralQ.answer;
                const isWrong = answered && mineralChoice === opt.id && opt.id !== currentMineralQ.answer;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    onClick={() => handleAnswerMineralQ(opt.id)}
                    className="btn"
                    style={{
                      minHeight: '46px',
                      backgroundColor: isRight
                        ? 'rgba(93, 184, 114, 0.25)'
                        : isWrong
                          ? 'rgba(198, 69, 69, 0.28)'
                          : 'var(--bg-surface-dark-elevated)',
                      color: '#faf9f5',
                      border: `1.5px solid ${
                        isRight ? '#5db872' : isWrong ? '#c64545' : '#4a4640'
                      }`,
                      fontWeight: 600,
                    }}
                  >
                    {opt.title}
                    {isRight && <CheckCircle2 size={16} color="#5db872" />}
                    {isWrong && <XCircle size={16} color="#c64545" />}
                  </button>
                );
              })}
            </div>

            {mineralChoice !== null && (
              <div
                style={{
                  backgroundColor: 'var(--bg-surface-dark-elevated)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  borderLeft: `4px solid ${mineralChoice === currentMineralQ.answer ? '#5db872' : '#c64545'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div style={{ fontSize: '13px', color: '#ebe6df', flex: '1 1 220px', lineHeight: 1.5 }}>
                  <strong>{mineralChoice === currentMineralQ.answer ? '✅ 判对！' : '❌ 记混啦！'}</strong>
                  {currentMineralQ.explanation}
                </div>
                {mineralQuizIdx + 1 < MINERAL_QUIZ.length ? (
                  <button type="button" className="btn btn-sm btn-primary" onClick={handleNextMineralQ}>
                    下一题 ({mineralQuizIdx + 2}/8)
                  </button>
                ) : (
                  <button type="button" className="btn btn-sm btn-primary" onClick={handleRestartMineralQuiz}>
                    全部 8 题完成（{mineralScore}/8）· 再刷一遍
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== 第一区：1:1 高岭石 vs 2:1 蒙脱石晶体结构对比 + pH 电荷动态图 ==================== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
          gap: '20px',
          alignItems: 'stretch',
        }}
      >
        {/* 左侧：1:1 vs 2:1 晶层结构 SVG 实验室 */}
        <div className="card-canvas" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Atom size={18} color="var(--color-primary)" />
              <h3 style={{ fontSize: '15.5px', fontWeight: 600 }}>层状硅酸盐黏土矿物晶层构造</h3>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${mineral === 'kaolinite' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setMineral('kaolinite')}
              >
                1:1 型（高岭石）
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mineral === 'montmorillonite' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setMineral('montmorillonite')}
              >
                2:1 型（蒙脱石）
              </button>
            </div>
          </div>

          {/* 蒙脱石可膨胀吸水演示按钮 */}
          <div
            className="card-soft"
            style={{
              padding: '8px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              fontSize: '12.5px',
            }}
          >
            <span>
              晶格间距：
              <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-ink)' }}>
                {mineral === 'kaolinite'
                  ? '恒定 0.72 nm（不膨胀）'
                  : hydrated
                    ? '湿润膨胀 ≈ 2.14 nm（水分子进入晶层）'
                    : '干燥收缩 ≈ 0.96 nm'}
              </strong>
            </span>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              style={{ height: '30px', padding: '0 10px', fontSize: '12px' }}
              onClick={() => setHydrated((h) => !h)}
            >
              {hydrated ? '模拟失水干燥' : '模拟遇水湿润'}
            </button>
          </div>

          {/* SVG 晶体结构切片示意图 */}
          <svg
            viewBox="0 0 460 250"
            style={{
              width: '100%',
              maxWidth: '100%',
              height: 'auto',
              display: 'block',
              backgroundColor: '#faf9f5',
              borderRadius: '8px',
              border: '1px solid var(--border-hairline-soft)',
            }}
          >
            {mineral === 'kaolinite' ? (
              <g>
                <g transform="translate(55, 22)">
                  <rect x={0} y={0} width={220} height={28} rx={4} fill="#cfe0db" stroke="#2f7a44" strokeWidth={1.5} />
                  <text x={110} y={18} textAnchor="middle" fontSize={12} fontWeight={600} fill="#1f4f2d">
                    水铝片（Al³⁺ 八面体，底层 OH⁻）
                  </text>
                  <rect x={0} y={28} width={220} height={26} rx={4} fill="#f2dfc1" stroke="#b36b16" strokeWidth={1.5} />
                  <text x={110} y={45} textAnchor="middle" fontSize={12} fontWeight={600} fill="#6b3e07">
                    硅氧片（Si⁴⁺ 四面体，共用顶端氧）
                  </text>
                  <text x={232} y={31} fontSize={11} fontWeight={600} fill="#141413">
                    单位晶层 1
                  </text>
                </g>

                {[95, 135, 175, 215, 255].map((hx) => (
                  <g key={hx}>
                    <line x1={hx} y1={78} x2={hx} y2={112} stroke="#c64545" strokeWidth={1.6} strokeDasharray="3,2" />
                    <circle cx={hx} cy={95} r={3} fill="#c64545" />
                  </g>
                ))}
                <rect x={286} y={83} width={156} height={24} rx={4} fill="#fae8e8" stroke="#c64545" strokeWidth={1} />
                <text x={364} y={99} textAnchor="middle" fontSize={11} fontWeight={600} fill="#9c2d2d">
                  氢键紧联 · 固定 0.72 nm
                </text>

                <g transform="translate(55, 114)">
                  <rect x={0} y={0} width={220} height={28} rx={4} fill="#cfe0db" stroke="#2f7a44" strokeWidth={1.5} />
                  <text x={110} y={18} textAnchor="middle" fontSize={12} fontWeight={600} fill="#1f4f2d">
                    水铝片（表面 OH⁻ 与上层 O²⁻ 形成氢键）
                  </text>
                  <rect x={0} y={28} width={220} height={26} rx={4} fill="#f2dfc1" stroke="#b36b16" strokeWidth={1.5} />
                  <text x={110} y={45} textAnchor="middle" fontSize={12} fontWeight={600} fill="#6b3e07">
                    硅氧片（极少同晶代换）
                  </text>
                  <text x={232} y={31} fontSize={11} fontWeight={600} fill="#141413">
                    单位晶层 2
                  </text>
                </g>

                <text x={230} y={196} textAnchor="middle" fontSize={12} fontWeight={600} fill="#252523">
                  1:1 型（一层硅氧片 + 一层水铝片）· 外表面吸附阳离子
                </text>
                <text x={230} y={216} textAnchor="middle" fontSize={11.5} fill="#6c6a64">
                  比表面积 5–20 m²/g · CEC 5–15 cmol(+)/kg · 胀缩弱 · 南方红黄壤为主
                </text>
              </g>
            ) : (
              <g>
                <g transform="translate(45, 12)">
                  <rect x={0} y={0} width={226} height={20} rx={3} fill="#f2dfc1" stroke="#b36b16" strokeWidth={1.3} />
                  <text x={113} y={14} textAnchor="middle" fontSize={11} fontWeight={600} fill="#6b3e07">
                    硅氧片（Si⁴⁺ → 部分被 Al³⁺ 同晶置换）
                  </text>
                  <rect x={0} y={20} width={226} height={22} rx={3} fill="#cfe0db" stroke="#2f7a44" strokeWidth={1.3} />
                  <text x={113} y={35} textAnchor="middle" fontSize={11} fontWeight={600} fill="#1f4f2d">
                    水铝片（Al³⁺ → 普遍被 Mg²⁺ 置换带负电）
                  </text>
                  <rect x={0} y={42} width={226} height={20} rx={3} fill="#f2dfc1" stroke="#b36b16" strokeWidth={1.3} />
                  <text x={113} y={56} textAnchor="middle" fontSize={11} fontWeight={600} fill="#6b3e07">
                    硅氧片（共氧成 2:1 夹心单位晶层）
                  </text>
                  <circle cx={12} cy={31} r={7} fill="#cc785c" />
                  <text x={12} y={34.5} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
                    −
                  </text>
                  <circle cx={214} cy={31} r={7} fill="#cc785c" />
                  <text x={214} y={34.5} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
                    −
                  </text>
                </g>

                {(() => {
                  const gap = hydrated ? 62 : 22;
                  const lowerY = 74 + gap;
                  return (
                    <g>
                      <rect
                        x={45}
                        y={74}
                        width={226}
                        height={gap}
                        fill={hydrated ? '#e2eff8' : '#f5f0e8'}
                        stroke="#4a90c2"
                        strokeDasharray="4,3"
                        strokeWidth={1.2}
                      />
                      {hydrated ? (
                        <g>
                          <circle cx={85} cy={95} r={8} fill="#4a90c2" />
                          <text x={85} y={98} textAnchor="middle" fontSize={8.5} fill="#fff" fontWeight={600}>
                            H₂O
                          </text>
                          <circle cx={135} cy={113} r={9} fill="#cc785c" />
                          <text x={135} y={116.5} textAnchor="middle" fontSize={8.5} fill="#fff" fontWeight={600}>
                            Ca²⁺
                          </text>
                          <circle cx={185} cy={94} r={8} fill="#4a90c2" />
                          <text x={185} y={97} textAnchor="middle" fontSize={8.5} fill="#fff" fontWeight={600}>
                            H₂O
                          </text>
                          <circle cx={230} cy={113} r={9} fill="#e8a55a" />
                          <text x={230} y={116.5} textAnchor="middle" fontSize={8.5} fill="#141413" fontWeight={600}>
                            Mg²⁺
                          </text>
                        </g>
                      ) : (
                        <text x={158} y={89} textAnchor="middle" fontSize={10.5} fill="#6c6a64">
                          层间弱分子间力（干燥收缩）
                        </text>
                      )}

                      <line x1={284} y1={74} x2={284} y2={lowerY} stroke="#4a90c2" strokeWidth={1.8} />
                      <rect x={294} y={74 + gap / 2 - 14} width={152} height={28} rx={4} fill="#e2eff8" stroke="#4a90c2" strokeWidth={1} />
                      <text x={370} y={74 + gap / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill="#1e4e79">
                        {hydrated ? '吸水膨胀至 2.14 nm' : '干态间距 0.96 nm'}
                      </text>

                      <g transform={`translate(45, ${lowerY})`}>
                        <rect x={0} y={0} width={226} height={20} rx={3} fill="#f2dfc1" stroke="#b36b16" strokeWidth={1.3} />
                        <rect x={0} y={20} width={226} height={22} rx={3} fill="#cfe0db" stroke="#2f7a44" strokeWidth={1.3} />
                        <rect x={0} y={42} width={226} height={20} rx={3} fill="#f2dfc1" stroke="#b36b16" strokeWidth={1.3} />
                        <text x={113} y={35} textAnchor="middle" fontSize={11} fontWeight={600} fill="#1f4f2d">
                          下单位晶层（2:1 夹心结构，含内表面）
                        </text>
                      </g>
                    </g>
                  );
                })()}

                <text x={230} y={215} textAnchor="middle" fontSize={12} fontWeight={600} fill="#252523">
                  2:1 型（二层硅氧片 + 一层水铝片）· 同晶置换强、永久负电荷为主
                </text>
                <text x={230} y={234} textAnchor="middle" fontSize={11.5} fill="#6c6a64">
                  比表面积 600–800 m²/g · CEC 80–100 cmol(+)/kg · 胀缩强 · 北方黑钙/褐土多
                </text>
              </g>
            )}
          </svg>

          {/* 精简两类矿物速览 */}
          <div className="soil-table-wrap">
            <table className="soil-table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>黏土矿物</th>
                  <th>晶层型</th>
                  <th>间距 (nm)</th>
                  <th>联结力</th>
                  <th>CEC (cmol/kg)</th>
                  <th>同饱和度有效度</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ backgroundColor: mineral === 'kaolinite' ? 'var(--color-primary-soft)' : undefined }}>
                  <td><strong>高岭石</strong></td>
                  <td>1:1</td>
                  <td>0.72</td>
                  <td>强（氢键）</td>
                  <td>5–15</td>
                  <td><strong>较高</strong>（外表面）</td>
                </tr>
                <tr style={{ backgroundColor: mineral === 'montmorillonite' ? 'var(--color-primary-soft)' : undefined }}>
                  <td><strong>蒙脱石</strong></td>
                  <td>2:1</td>
                  <td>0.96–2.14</td>
                  <td>弱（分子力）</td>
                  <td>80–100</td>
                  <td>较低（晶层间）</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 右侧：pH 滑块与永久电荷 vs 可变电荷实时柱状图 */}
        <div className="card-canvas" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ fontSize: '15.5px', fontWeight: 600 }}>pH 调控：永久电荷 vs 可变电荷模拟</h3>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'redSoil', label: '红壤(可变主导)' },
                  { id: 'montmorillonite', label: '蒙脱石(永久主导)' },
                  { id: 'humus', label: '腐殖质胶体' },
                ] as const
              ).map((sys) => (
                <button
                  key={sys.id}
                  type="button"
                  className={`btn btn-sm ${colloidSystem === sys.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setColloidSystem(sys.id)}
                >
                  {sys.label}
                </button>
              ))}
            </div>
          </div>

          {/* pH 滑块 */}
          <div className="card-cream" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-ink)' }}>
                调节土壤悬液 pH 值（3.5 ~ 9.5）
              </span>
              <span
                className={`badge ${ph < 5.5 ? 'badge-error' : ph > 7.5 ? 'badge-amber' : 'badge-success'}`}
                style={{ fontFamily: 'var(--font-mono)', fontSize: '13px' }}
              >
                pH = {ph.toFixed(1)}（{ph < 5.5 ? '酸性' : ph < 6.5 ? '微酸' : ph <= 7.5 ? '中性' : '碱性'}）
              </span>
            </div>
            <input
              type="range"
              min={3.5}
              max={9.5}
              step={0.1}
              value={ph}
              onChange={(e) => setPh(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--color-muted)', gap: '6px', flexWrap: 'wrap' }}>
              <span>强酸性 3.5</span>
              <span>等电点参考 ≈ {chargeStats.isoelectricPoint}</span>
              <span>强碱性 9.5</span>
            </div>
          </div>

          {/* 电荷动态柱状图 SVG */}
          <svg
            viewBox="0 0 460 195"
            style={{
              width: '100%',
              maxWidth: '100%',
              height: 'auto',
              display: 'block',
              backgroundColor: '#faf9f5',
              borderRadius: '8px',
              border: '1px solid var(--border-hairline-soft)',
            }}
          >
            {(() => {
              const maxVal = colloidSystem === 'humus' ? 240 : 100;
              const bars = [
                {
                  name: '永久负电荷',
                  sub: '(同晶置换·恒定)',
                  val: chargeStats.permanentNeg,
                  color: '#2f7a44',
                },
                {
                  name: '可变负电荷',
                  sub: '(解离/断键·随pH↑)',
                  val: chargeStats.variableNeg,
                  color: '#cc785c',
                },
                {
                  name: '可变正电荷',
                  sub: '(两性质子化·pH低时↑)',
                  val: chargeStats.variablePos,
                  color: '#4a90c2',
                },
                {
                  name: '总净负电荷',
                  sub: '(有效阳离子吸附位)',
                  val: Math.max(0, chargeStats.netCharge),
                  color: '#181715',
                },
              ];

              return (
                <g>
                  {[0, 0.25, 0.5, 0.75, 1].map((r) => {
                    const y = 148 - r * 116;
                    return (
                      <g key={r}>
                        <line x1={50} y1={y} x2={440} y2={y} stroke="#e6dfd8" strokeWidth={1} strokeDasharray={r === 0 ? undefined : '3,3'} />
                        <text x={44} y={y + 4} textAnchor="end" fontSize={10} fill="#6c6a64">
                          {Math.round(r * maxVal)}
                        </text>
                      </g>
                    );
                  })}

                  {bars.map((b, i) => {
                    const bx = 70 + i * 94;
                    const bh = Math.min(116, (b.val / maxVal) * 116);
                    const by = 148 - bh;
                    return (
                      <g key={b.name}>
                        <rect x={bx} y={by} width={54} height={Math.max(2, bh)} rx={4} fill={b.color} />
                        <text x={bx + 27} y={by - 6} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={b.color}>
                          {b.val}
                        </text>
                        <text x={bx + 27} y={166} textAnchor="middle" fontSize={11} fontWeight={600} fill="#141413">
                          {b.name}
                        </text>
                        <text x={bx + 27} y={180} textAnchor="middle" fontSize={9.5} fill="#6c6a64">
                          {b.sub}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })()}
          </svg>

          <div
            className="card-soft"
            style={{
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '13px',
            }}
          >
            <div style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{chargeStats.title}</div>
            <p style={{ color: 'var(--color-body)', lineHeight: 1.55, fontSize: '12.5px' }}>
              {chargeStats.mechanism}
            </p>
            <div style={{ fontSize: '12px', color: 'var(--color-primary-active)', marginTop: '2px' }}>
              记忆关键（第三章1 P7 留白）：土壤胶体一般带<strong>负电</strong>的四大原因——同晶置换、表面羟基/羧基解离、晶格断键、吸附阴离子；CEC 测定时标准条件为 <strong>pH = 7</strong>。
            </div>
          </div>
        </div>
      </div>

      {/* ==================== 第二区：阳离子凝聚力序列互动排序挑战 ==================== */}
      <div className="card-dark" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#faf9f5' }}>
              互动闯关：阳离子引起胶体凝聚力序列排序（由强到弱）
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--color-on-dark-soft)', marginTop: '4px' }}>
              手机推荐直接<strong>点击</strong>下方待选离子依次放入 1–7 号槽位，点击槽内离子可撤回（桌面端亦支持拖拽）。
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm btn-dark" onClick={handleResetChallenge}>
              <RefreshCw size={14} />
              洗牌重排
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={!allFilled}
              onClick={() => setCheckedOrder(true)}
            >
              <CheckCircle2 size={14} />
              核对排序
            </button>
          </div>
        </div>

        {/* 7 个顺序槽位：手机端自动友好换行不撑爆宽度 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 96px), 1fr))',
            gap: '8px',
          }}
        >
          {slots.map((slot, idx) => {
            const isCorrect = checkedOrder && slot?.id === CORRECT_COAGULATION_ORDER[idx].id;
            const isWrong = checkedOrder && slot && slot.id !== CORRECT_COAGULATION_ORDER[idx].id;
            return (
              <div
                key={idx}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropToSlot(idx)}
                onClick={() => slot && handleRemoveFromSlot(idx)}
                style={{
                  minHeight: '68px',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px dashed ${
                    isCorrect ? '#5db872' : isWrong ? '#c64545' : slot ? '#cc785c' : '#4a4640'
                  }`,
                  backgroundColor: isCorrect
                    ? 'rgba(93, 184, 114, 0.16)'
                    : isWrong
                      ? 'rgba(198, 69, 69, 0.18)'
                      : 'var(--bg-surface-dark-soft)',
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  cursor: slot ? 'pointer' : 'default',
                }}
              >
                <span style={{ fontSize: '11px', color: 'var(--color-on-dark-soft)' }}>
                  第 {idx + 1} 位{idx < 6 ? ' >' : ''}
                </span>
                {slot ? (
                  <div
                    draggable
                    onDragStart={() => setDragIonId(slot.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '16px',
                      fontWeight: 700,
                      color: '#faf9f5',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    <span>{slot.label}</span>
                    {isCorrect && <CheckCircle2 size={14} color="#5db872" />}
                    {isWrong && <XCircle size={14} color="#c64545" />}
                  </div>
                ) : (
                  <span style={{ fontSize: '12px', color: '#8e8b82' }}>点选填入</span>
                )}
                {isWrong && (
                  <span style={{ fontSize: '10.5px', color: '#e8a55a' }}>
                    应为 {CORRECT_COAGULATION_ORDER[idx].label}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* 候选离子池 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '12.5px', color: 'var(--color-on-dark-soft)' }}>
            {poolIons.length > 0 ? '点击待选阳离子：' : '7 个离子已全部就位，点击「核对排序」验证！'}
          </span>
          {poolIons.map((ion) => (
            <button
              key={ion.id}
              type="button"
              draggable
              onDragStart={() => setDragIonId(ion.id)}
              onClick={() => handlePickFromPool(ion)}
              className="btn btn-sm btn-dark"
              style={{
                borderColor: '#e8a55a',
                color: '#faf9f5',
                fontFamily: 'var(--font-mono)',
                fontSize: '14px',
                fontWeight: 600,
                minHeight: '40px',
              }}
            >
              {ion.label}
            </button>
          ))}
        </div>

        {checkedOrder && (
          <div
            style={{
              backgroundColor: 'var(--bg-surface-dark-elevated)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              borderLeft: `4px solid ${correctCount === 7 ? '#5db872' : '#e8a55a'}`,
              fontSize: '13px',
              color: '#faf9f5',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>
              {correctCount === 7
                ? '全对满分！精准掌握第三章1 P8 阳离子凝聚力序列表！'
                : `当前命中 ${correctCount}/7 项。正确顺序：Fe³⁺ > Al³⁺ > Ca²⁺ > Mg²⁺ > NH₄⁺ > K⁺ > Na⁺`}
            </div>
            <div style={{ color: 'var(--color-on-dark-soft)', lineHeight: 1.55 }}>
              决定规律：① <strong>电荷价数越高</strong>，压缩扩散层能力越强（+3 &gt; +2 &gt; +1）；② <strong>同价离子水化半径越小</strong>，凝聚力越强（因此 Ca²⁺ &gt; Mg²⁺，K⁺ &gt; Na⁺）。注：交换能力序列中 H⁺ 因其水化半径极小、运动能力强且容易靠近胶核，排在 Al³⁺ 与 Ca²⁺ 之间（Fe³⁺ &gt; Al³⁺ &gt; H⁺ &gt; Ca²⁺ &gt; Mg²⁺ &gt; K⁺, NH₄⁺ &gt; Na⁺）。
            </div>
          </div>
        )}
      </div>

      {/* ==================== 第三区：南北方土壤缓冲性与酸碱改良对比面板 ==================== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
          gap: '16px',
        }}
      >
        <div className="card-cream" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HelpCircle size={17} color="var(--color-primary)" />
            <h4 style={{ fontSize: '15px', fontWeight: 600 }}>讲义经典思辨（第三章3 P5）</h4>
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-ink)' }}>
            “北方土壤比南方土壤的缓冲性强，这句话正确吗？为什么？”
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-body)', lineHeight: 1.6 }}>
            <strong>结论：不能一概而论（片面）。</strong>
            缓冲能力应按“抗酸”和“抗碱”两个方向区分：
          </p>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: 'var(--color-body)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <li>
              <strong>北方土壤（盐基饱和度大 ≥80%，且多含 CaCO₃）：</strong>对<strong>酸</strong>的缓冲能力强；
            </li>
            <li>
              <strong>南方土壤（盐基饱和度低 &lt;50%，含较多致酸离子 H⁺/Al³⁺ 与两性氧化物）：</strong>对<strong>碱</strong>的缓冲能力强；
            </li>
            <li>
              <strong>总缓冲容量大小根本取决于 CEC 与胶体类型：</strong>腐殖质土 &gt; 黏土（蒙脱石 &gt; 高岭石）&gt; 壤土 &gt; 砂土。
            </li>
          </ul>
        </div>

        <div className="card-canvas" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={17} color="var(--color-success-deep)" />
            <h4 style={{ fontSize: '15px', fontWeight: 600 }}>酸碱性土壤化学改良对比（第三章3 P4 · 重点 24/25）</h4>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
              gap: '10px',
            }}
          >
            <div className="card-soft" style={{ padding: '12px', borderLeft: '3px solid #cc785c' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-primary-active)' }}>
                南方酸性土 → 施用石灰（CaO / Ca(OH)₂）
              </div>
              <div style={{ fontSize: '12px', color: 'var(--color-body)', marginTop: '6px', lineHeight: 1.5 }}>
                以 Ca²⁺ 取代胶体的交换性致酸离子（H⁺、Al³⁺），减少潜在酸性、沉淀 Al(OH)₃↓ 并提高盐基饱和度。
              </div>
            </div>
            <div className="card-soft" style={{ padding: '12px', borderLeft: '3px solid #5db8a6' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#216b5d' }}>
                Na⁺ 饱和碱土 → 施用石膏（CaSO₄）
              </div>
              <div style={{ fontSize: '12px', color: 'var(--color-body)', marginTop: '6px', lineHeight: 1.5 }}>
                用 Ca²⁺ 取代胶体上的 Na⁺ 离子，生成的易溶性钠盐（Na₂SO₄）随水淋洗排出土体。
              </div>
            </div>
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--color-muted)' }}>
            <strong>我国地理分界口诀：</strong>“东南酸、西北碱”，大致以<strong>长江（北纬 33°）</strong>为界；全国大多数土壤 pH 在 <strong>4.5–8.5</strong>，草坪草最适 pH 为 <strong>6.0–7.0</strong>。
          </div>
        </div>
      </div>
    </div>
  );
};

export default ColloidBufferLab;
