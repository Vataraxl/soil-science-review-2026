import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Flame,
  Mountain,
  RefreshCw,
  Sprout,
  XCircle,
} from 'lucide-react';

interface SoilZoneNode {
  id: string;
  name: string;
  sub: string;
  color: string;
  textColor: string;
  process: string;
  feature: string;
}

interface ZonalityTrack {
  id: 'lat' | 'lon' | 'qinling' | 'himalaya';
  title: string;
  directionHint: string;
  kind: 'horizontal' | 'vertical';
  sourceRef: string;
  nodes: SoilZoneNode[];
  mnemonic: string;
}

// 严格对应第五章2 P6–P7 原图与正文描述
const ZONALITY_TRACKS: Record<ZonalityTrack['id'], ZonalityTrack> = {
  lat: {
    id: 'lat',
    title: '东部湿润区纬度地带性（自北向南）',
    directionHint: '请按「自北向南（黑龙江 → 海南）」顺序点击排列',
    kind: 'horizontal',
    sourceRef: '第五章2 P6 纬度地带性图',
    mnemonic: '北暗棕、鲁棕、苏黄棕，南红黄壤到海南砖红壤（热量递增，脱硅富铁铝增强）。',
    nodes: [
      {
        id: 'lat-1',
        name: '暗棕壤',
        sub: '黑龙江 · 寒温带针阔混交林',
        color: '#4e4138',
        textColor: '#faf9f5',
        process: '腐殖质积累 + 弱淋溶淀积',
        feature: '分布于东北大小兴安岭等地，表层富腐殖质、微酸性',
      },
      {
        id: 'lat-2',
        name: '棕壤',
        sub: '山东 · 暖温带落叶阔叶林',
        color: '#8b5e3c',
        textColor: '#faf9f5',
        process: '淀积黏化 + 淋溶作用',
        feature: '代表地区山东、辽东半岛，具明显棕色黏化 B 层，无石灰反应',
      },
      {
        id: 'lat-3',
        name: '黄棕壤',
        sub: '江苏 · 北亚热带常绿落叶混交林',
        color: '#c98a40',
        textColor: '#141413',
        process: '黏化过程与弱富铝化过渡',
        feature: '北亚热带过渡土类，呈微酸性，兼有黄化与棕化特征',
      },
      {
        id: 'lat-4',
        name: '红壤 · 黄壤',
        sub: '江西等 · 中亚热带常绿阔叶林',
        color: '#c45b41',
        textColor: '#faf9f5',
        process: '脱硅富铁铝过程 + 生物富集',
        feature: '高岭石等 1:1 黏土矿物为主，酸性、盐基高度不饱和',
      },
      {
        id: 'lat-5',
        name: '砖红壤',
        sub: '海南 · 热带雨林/季雨林',
        color: '#9c2d2d',
        textColor: '#faf9f5',
        process: '强烈脱硅富铁铝化过程',
        feature: '风化度极高，铁铝氧化物高度富集、呈砖红色强酸性',
      },
    ],
  },
  lon: {
    id: 'lon',
    title: '北方干旱带经度地带性（自东向西）',
    directionHint: '请按「自东向西（湿润 → 极端干旱）」顺序点击排列',
    kind: 'horizontal',
    sourceRef: '第五章2 P6 经度地带性图',
    mnemonic: '暗棕 → 黑土 → 黑钙 → 栗钙 → 灰钙 → 灰漠 → 灰棕漠（降水递减，淋溶减弱、钙积/积盐增强）。',
    nodes: [
      {
        id: 'lon-1',
        name: '暗棕壤',
        sub: '东部湿润森林带',
        color: '#4e4138',
        textColor: '#faf9f5',
        process: '淋溶淀积、酸性森林成土',
        feature: '降水充沛，通体无钙积层',
      },
      {
        id: 'lon-2',
        name: '黑土',
        sub: '松嫩/三江平原 · 半湿润草甸',
        color: '#252320',
        textColor: '#faf9f5',
        process: '强烈腐殖质积累 + 淋溶',
        feature: '深厚黑土层，通体无石灰反应、中性肥沃',
      },
      {
        id: 'lon-3',
        name: '黑钙土',
        sub: '温带半干润草甸草原',
        color: '#524b44',
        textColor: '#faf9f5',
        process: '腐殖质积累 + 碳酸钙淋溶淀积',
        feature: '表层黑土深厚，剖面中下部出现明显钙积层',
      },
      {
        id: 'lon-4',
        name: '栗钙土',
        sub: '西北/内蒙古半干旱草原',
        color: '#8e6f4e',
        textColor: '#faf9f5',
        process: '腐殖质积累 + 显著钙积过程',
        feature: '栗色腐殖质层较薄，钙积层位置上移（年降水 100–300 mm 附近过渡）',
      },
      {
        id: 'lon-5',
        name: '灰钙土',
        sub: '干旱荒漠草原过渡区',
        color: '#a89f8d',
        textColor: '#141413',
        process: '弱腐殖质化 + 浅位钙积与微弱盐化',
        feature: '有机质低，表层常呈灰黄褐色且含碳酸钙',
      },
      {
        id: 'lon-6',
        name: '灰漠土',
        sub: '温带荒漠区',
        color: '#c7beae',
        textColor: '#141413',
        process: '钙积 + 石膏与易溶盐积聚',
        feature: '年降水量多低于 100 mm，地表常具多孔结皮与荒漠漆皮',
      },
      {
        id: 'lon-7',
        name: '灰棕漠土',
        sub: '极端干旱戈壁荒漠',
        color: '#dfd4be',
        textColor: '#141413',
        process: '强烈物理风化与现代积盐过程',
        feature: '上行水流占绝对优势，多砾石、石膏盘与盐霜',
      },
    ],
  },
  qinling: {
    id: 'qinling',
    title: '秦岭北坡山地垂直带谱（自山麓向山顶）',
    directionHint: '请按「自低海拔山麓 → 高海拔山顶」顺序点击排列',
    kind: 'vertical',
    sourceRef: '第五章2 P6 垂直地带性剖面图（左北坡）',
    mnemonic: '塿土打底，褐土(500m)→淋溶褐土(820m)→山地棕壤(1300m)→山地暗棕壤(2200m)→山地草甸土(3000m)→原始土壤(3700m)。',
    nodes: [
      {
        id: 'ql-1',
        name: '塿土',
        sub: '山麓基带（< 500 m）',
        color: '#c49b6c',
        textColor: '#141413',
        process: '熟化耕作叠加褐土底基',
        feature: '关中平原典型耕作基带土壤',
      },
      {
        id: 'ql-2',
        name: '褐土',
        sub: '500–820 m 低山丘陵',
        color: '#9c7149',
        textColor: '#faf9f5',
        process: '黏化过程 + 钙积化',
        feature: '微碱性至中性，具碳酸钙淀积特征',
      },
      {
        id: 'ql-3',
        name: '山地淋溶褐土',
        sub: '820–1300 m 坡麓带',
        color: '#886043',
        textColor: '#faf9f5',
        process: '随降水增加碳酸钙被淋溶',
        feature: '介于褐土与棕壤之间的垂直过渡类型',
      },
      {
        id: 'ql-4',
        name: '山地棕壤',
        sub: '1300–2200 m 阔叶林带',
        color: '#734b34',
        textColor: '#faf9f5',
        process: '黏化与酸性淋溶增强',
        feature: '暖温带山地典型森林土壤',
      },
      {
        id: 'ql-5',
        name: '山地暗棕壤',
        sub: '2200–3000 m 针阔混交/暗针叶林',
        color: '#4e3c32',
        textColor: '#faf9f5',
        process: '低温潮湿下腐殖质强烈累积',
        feature: '表层暗色有机质丰富，酸性明显',
      },
      {
        id: 'ql-6',
        name: '山地草甸土',
        sub: '3000–3700 m 亚高山草甸带',
        color: '#5a7247',
        textColor: '#faf9f5',
        process: '草根盘结与腐殖质积累',
        feature: '冷湿高山草甸植被下发育的草毡状土层',
      },
      {
        id: 'ql-7',
        name: '原始土壤',
        sub: '> 3700 m 顶峰寒漠碎屑带',
        color: '#9e9b95',
        textColor: '#141413',
        process: '原始成土过程（冻融风化）',
        feature: '碎石坡与地衣苔藓为主，土层极浅薄',
      },
    ],
  },
  himalaya: {
    id: 'himalaya',
    title: '喜马拉雅山（珠峰）南坡垂直带谱',
    directionHint: '请按「自山麓（500m）→ 雪线以下（5500m）」顺序点击排列',
    kind: 'vertical',
    sourceRef: '第五章2 P7 喜马拉雅山南坡土壤垂直分布图',
    mnemonic: '红黄壤 → 山地黄棕壤 → 山地酸性棕壤 → 山地漂灰土 → 棕毡土 → 草毡土 → 高山寒漠土。',
    nodes: [
      {
        id: 'hm-1',
        name: '红黄壤',
        sub: '500–1500 m 亚热带湿润山麓',
        color: '#c45b41',
        textColor: '#faf9f5',
        process: '脱硅富铁铝过程',
        feature: '印度洋暖湿气流迎风坡基带，水热充沛',
      },
      {
        id: 'hm-2',
        name: '山地黄棕壤',
        sub: '1500–2500 m 山地常绿阔叶林',
        color: '#c98a40',
        textColor: '#141413',
        process: '过渡性黏化与富铝弱淋溶',
        feature: '气温随海拔升高而降低，呈黄棕色酸性反应',
      },
      {
        id: 'hm-3',
        name: '山地酸性棕壤',
        sub: '2500–3500 m 针阔混交林',
        color: '#7c5338',
        textColor: '#faf9f5',
        process: '酸性淋溶与腐殖质表聚',
        feature: '有机质积累增加，盐基强烈淋失',
      },
      {
        id: 'hm-4',
        name: '山地漂灰土',
        sub: '3500–4000 m 亚高山暗针叶林',
        color: '#989a9c',
        textColor: '#141413',
        process: '灰化/漂灰过程（富里酸螯合铁锰淋溶）',
        feature: '寒温潮湿针叶林下形成亚表层二氧化硅富集的漂白层',
      },
      {
        id: 'hm-5',
        name: '棕毡土',
        sub: '4000–4500 m 高山灌丛草甸',
        color: '#6b533e',
        textColor: '#faf9f5',
        process: '生草成土 + 有机质粗腐殖积累',
        feature: '根系密集形成棕褐色毡状草皮层',
      },
      {
        id: 'hm-6',
        name: '草毡土',
        sub: '4500–5000 m 高山草甸',
        color: '#5a7247',
        textColor: '#faf9f5',
        process: '低温草甸生草化过程',
        feature: '草皮厚韧耐踏，青藏高原典型高山草甸土',
      },
      {
        id: 'hm-7',
        name: '高山寒漠土',
        sub: '5000–5500 m 冰雪雪线之下',
        color: '#aba8a1',
        textColor: '#141413',
        process: '原始成土过程（强寒冻风化）',
        feature: '接近雪线，低等植物与微生物微弱成土',
      },
    ],
  },
};

function shuffleNodes(nodes: SoilZoneNode[]): SoilZoneNode[] {
  const arr = [...nodes];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.every((n, i) => n.id === nodes[i].id) && arr.length > 1) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

const CN_PRESETS = [
  { label: '豆科绿肥 (C/N=12)', val: 12 },
  { label: '腐熟厩肥 (C/N=20)', val: 20 },
  { label: '临界平衡 (C/N=25)', val: 25 },
  { label: '玉米秸秆 (C/N=60)', val: 60 },
  { label: '木屑稻壳 (C/N=80)', val: 80 },
];

export const NitrogenZonalityLab: React.FC = () => {
  // === 左/上模块状态：C/N 比与 Eh 氮素转化 ===
  const [cnRatio, setCnRatio] = useState<number>(45);
  const [eh, setEh] = useState<number>(460); // -100 ~ 700 mV
  const [soilPhMode, setSoilPhMode] = useState<'acid' | 'neutral' | 'calcareous'>('neutral');

  // 计算 C/N 矿化/固持与 Eh 路径强度
  const nModel = useMemo(() => {
    // 微生物需 5 份细胞 C + 20 份能量 C = 25 份 C / 1 份 N
    const netBalance = 25 - cnRatio; // >0 为净矿化释放 N，<0 为净生物固持夺氮
    const isImmobilization = cnRatio > 25;
    const isMineralization = cnRatio < 25;

    // 曲线参数：绘制 0~100 天内 a(矿化释放速率/累积) 与 b(同化消耗)
    // 注意：当 C/N > 25 时，前期同化曲线 b > a（固氮区）；当 C/N < 25 时，a > b（供氮区）
    const cnStatus = isImmobilization
      ? {
          title: '净生物固持区（C/N > 25:1，短期夺氮导致作物黄化）',
          badgeClass: 'badge-error',
          summary:
            '能源碳相对过剩而氮素相对不足：微生物大量繁殖时需夺取土壤原有无机氮（NH₄⁺/NO₃⁻）用于合成菌体蛋白，导致作物与微生物争氮！秸秆直接还田时必须配施矿质氮肥补偿。',
        }
      : isMineralization
        ? {
            title: '净矿化释放区（C/N < 25:1，有效氮净增加）',
            badgeClass: 'badge-success',
            summary:
              '有机物料含氮丰富，微生物满足自身 1:25 需求后将多余氮素转化为无机铵态氮（NH₄⁺）释放到土壤中，能直接补充植物速效氮库。',
          }
        : {
            title: 'C/N = 25:1 临界动态平衡点（矿化量 = 同化量）',
            badgeClass: 'badge-amber',
            summary:
              '微生物每吸收 1 份 N 恰好匹配 5 份细胞构成 C + 20 份呼吸耗能 C，此时矿化释放与同化固持基本抵消，整体分解速率最稳定彻底。',
          };

    // Eh 与通气路径强度（0~100）
    const isAerobic = eh >= 340;
    const isTransition = eh >= 200 && eh < 340;
    const isAnaerobic = eh < 200;

    // 氨化作用：好氧较强，嫌氧仍可缓慢进行
    const ammonificationRate = isAerobic ? 85 : isTransition ? 62 : 42;
    // 硝化作用：O₂ < 5% (约 Eh<300) 受抑制，pH<4.5 受抑制（第四章4 P3）
    let nitrificationRate = isAerobic ? 92 : isTransition ? 38 : 8;
    if (soilPhMode === 'acid') nitrificationRate = Math.round(nitrificationRate * 0.45);
    // 反硝化作用（无效化）：嫌氧 Eh < 344 mV 显著开启，酸性(pH<5.2)减弱（第四章4 P4）
    let denitrificationRate = eh < 344 ? Math.min(96, Math.round(((344 - eh) / 444) * 95 + 15)) : 8;
    if (soilPhMode === 'acid') denitrificationRate = Math.round(denitrificationRate * 0.5);
    // 氨挥发风险：石灰性碱性土表施铵态氮肥损失可达 30%+
    const volatilizationRate = soilPhMode === 'calcareous' ? (isAnaerobic ? 55 : 80) : 10;

    // 讲义第三章3 P7：土壤中 N 的氧还体系主导形态
    let dominantNForm = 'NO₃⁻（硝态氮为主，旱地常规）';
    if (eh >= 480) dominantNForm = 'NO₃⁻（强氧化状态，硝化>亚硝化>氨化，注意随水淋失）';
    else if (eh >= 340) dominantNForm = 'NO₃⁻、NO₂⁻ 共存过渡区';
    else if (eh >= 200) dominantNForm = 'NO₂⁻ 与 NH₄⁺（次生亚硝态氮积累，反硝化启动）';
    else dominantNForm = 'NH₄⁺ 与气态 NO / N₂O / N₂ 逸失（水田以铵态氮保存为主，切忌施硝态氮）';

    return {
      netBalance,
      isImmobilization,
      isMineralization,
      cnStatus,
      isAerobic,
      isTransition,
      isAnaerobic,
      ammonificationRate,
      nitrificationRate,
      denitrificationRate,
      volatilizationRate,
      dominantNForm,
    };
  }, [cnRatio, eh, soilPhMode]);

  // === 右/下模块状态：双地带性与山地垂直带谱 ===
  const [trackId, setTrackId] = useState<ZonalityTrack['id']>('lat');
  const track = ZONALITY_TRACKS[trackId];
  const [mode, setMode] = useState<'explore' | 'challenge'>('explore');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(track.nodes[0].id);

  // 挑战模式状态
  const [poolNodes, setPoolNodes] = useState<SoilZoneNode[]>(() => shuffleNodes(track.nodes));
  const [placedNodes, setPlacedNodes] = useState<(SoilZoneNode | null)[]>(() =>
    Array(track.nodes.length).fill(null),
  );
  const [checkedTrack, setCheckedTrack] = useState<boolean>(false);

  const handleChangeTrack = (nextId: ZonalityTrack['id']) => {
    const nextTrack = ZONALITY_TRACKS[nextId];
    setTrackId(nextId);
    setSelectedNodeId(nextTrack.nodes[0].id);
    setPoolNodes(shuffleNodes(nextTrack.nodes));
    setPlacedNodes(Array(nextTrack.nodes.length).fill(null));
    setCheckedTrack(false);
  };

  const handlePlaceNode = (node: SoilZoneNode) => {
    const idx = placedNodes.findIndex((x) => x === null);
    if (idx === -1) return;
    const next = [...placedNodes];
    next[idx] = node;
    setPlacedNodes(next);
    setPoolNodes((prev) => prev.filter((p) => p.id !== node.id));
    setCheckedTrack(false);
  };

  const handleRemovePlaced = (idx: number) => {
    const node = placedNodes[idx];
    if (!node) return;
    const next = [...placedNodes];
    next[idx] = null;
    setPlacedNodes(next);
    setPoolNodes((prev) => [...prev, node]);
    setCheckedTrack(false);
  };

  const handleResetTrackChallenge = () => {
    setPoolNodes(shuffleNodes(track.nodes));
    setPlacedNodes(Array(track.nodes.length).fill(null));
    setCheckedTrack(false);
  };

  const selectedNode = track.nodes.find((n) => n.id === selectedNodeId) ?? track.nodes[0];
  const challengeReady = placedNodes.every((n) => n !== null);
  const challengeScore = placedNodes.filter((n, idx) => n?.id === track.nodes[idx].id).length;

  // 生成 C/N 曲线 SVG 路径（模拟讲义第四章3 P1：b=微生物同化量曲线，a=氮矿化量曲线）
  const cnCurvePaths = useMemo(() => {
    const pts = 24;
    const w = 360;
    const h = 140;
    const x0 = 42;
    const y0 = 165;

    // 矿化量曲线 a：C/N 越低矿化越快；C/N 极高时微生物把有限的矿化 N 也锁住，随时间推移到后期才缓慢回升
    const aPoints: [number, number][] = [];
    const bPoints: [number, number][] = [];

    for (let i = 0; i <= pts; i++) {
      const t = i / pts; // 0..1 时间进程
      const x = x0 + t * w;

      // a: 随时间稳定单调/趋稳释放；C/N越低高度越高
      const aNorm =
        cnRatio <= 25
          ? 0.25 + (1 - cnRatio / 50) * 0.55 * (1 - Math.exp(-3 * t))
          : 0.12 + 0.38 * Math.pow(t, 1.35);

      // b: 微生物同化需求在施入早期迅速冲顶然后衰退（C/N越大峰越高且越宽）
      const peakAmp = Math.min(0.95, 0.2 + ((cnRatio - 10) / 70) * 0.72);
      const bNorm = peakAmp * (t * 4.2 * Math.exp(1 - t * 3.1));

      aPoints.push([x, y0 - Math.min(0.96, Math.max(0.05, aNorm)) * h]);
      bPoints.push([x, y0 - Math.min(0.96, Math.max(0.05, bNorm)) * h]);
    }

    const toLine = (arr: [number, number][]) =>
      arr.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

    // 填充两条曲线间面积（直观体现 有效氮供应区 vs 微生物固定区）
    const areaPath =
      aPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') +
      ' ' +
      [...bPoints]
        .reverse()
        .map((p) => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
        .join(' ') +
      ' Z';

    return {
      aLine: toLine(aPoints),
      bLine: toLine(bPoints),
      areaPath,
    };
  }, [cnRatio]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* === 模块一：C/N 比氮素转化与 Eh 路径模拟器 === */}
      <div className="card-canvas" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Sprout size={18} color="var(--color-primary)" />
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>有机物料 C/N 比与 Eh 氮素转化路径实验室</h3>
            <span className="badge badge-cream">第四章3 P1 · 第四章4 P3–P4 · 第三章3 P7</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {CN_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className={`btn btn-sm ${cnRatio === p.val ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCnRatio(p.val)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          {/* 左侧：C/N 比滑块与讲义动态双曲线图 */}
          <div className="card-soft" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-ink)' }}>
                有机残体 C/N 比（临界点 25 : 1）
              </span>
              <span className={`badge ${nModel.cnStatus.badgeClass}`} style={{ fontFamily: 'var(--font-mono)' }}>
                C/N = {cnRatio} : 1
              </span>
            </div>

            <input
              type="range"
              min={10}
              max={80}
              step={1}
              value={cnRatio}
              onChange={(e) => setCnRatio(Number(e.target.value))}
              style={{ width: '100%', accentColor: cnRatio > 25 ? '#c64545' : '#2f7a44', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--color-muted)' }}>
              <span>10:1（净矿化供氮）</span>
              <strong style={{ color: 'var(--color-primary-active)' }}>25:1（5 份细胞 C + 20 份能量 C）</strong>
              <span>80:1（强烈微生物固持）</span>
            </div>

            {/* SVG 曲线图：矿化量 a vs 同化量 b */}
            <svg viewBox="0 0 430 198" style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block', backgroundColor: '#faf9f5', borderRadius: '8px', border: '1px solid var(--border-hairline)' }}>
              {/* 坐标轴 */}
              <line x1={42} y1={20} x2={42} y2={165} stroke="#141413" strokeWidth={1.5} />
              <line x1={42} y1={165} x2={410} y2={165} stroke="#141413" strokeWidth={1.5} />
              <text x={225} y={185} textAnchor="middle" fontSize={11.5} fill="#3d3d3a">
                还田后分解时间 (t) →
              </text>
              <text
                x={16}
                y={95}
                textAnchor="middle"
                fontSize={11}
                fill="#3d3d3a"
                transform="rotate(-90, 16, 95)"
              >
                同化量与矿化释放量
              </text>

              {/* 区域填色 */}
              <path
                d={cnCurvePaths.areaPath}
                fill={cnRatio > 25 ? 'rgba(198, 69, 69, 0.18)' : 'rgba(93, 184, 114, 0.22)'}
              />

              {/* 矿化量曲线 a（蓝绿） */}
              <path d={cnCurvePaths.aLine} fill="none" stroke="#2f7a44" strokeWidth={2.5} />
              {/* 同化量曲线 b（珊瑚红） */}
              <path d={cnCurvePaths.bLine} fill="none" stroke="#c64545" strokeWidth={2.5} strokeDasharray="5,3" />

              {/* 图例 */}
              <g transform="translate(220, 22)">
                <rect x={0} y={0} width={186} height={48} rx={6} fill="#ffffff" fillOpacity={0.92} stroke="#e6dfd8" />
                <line x1={10} y1={15} x2={34} y2={15} stroke="#2f7a44" strokeWidth={2.5} />
                <text x={40} y={19} fontSize={11} fontWeight={600} fill="#141413">
                  a: 氮的矿化释放量
                </text>
                <line x1={10} y1={34} x2={34} y2={34} stroke="#c64545" strokeWidth={2.5} strokeDasharray="5,3" />
                <text x={40} y={38} fontSize={11} fontWeight={600} fill="#141413">
                  b: 微生物同化固定量
                </text>
              </g>
            </svg>

            <div style={{ fontSize: '12.5px', lineHeight: 1.55, color: 'var(--color-body)' }}>
              <strong>{nModel.cnStatus.title}：</strong>
              {nModel.cnStatus.summary}
            </div>
          </div>

          {/* 右侧：Eh 通气/淹水滑块与氮素转化路径强度监测 */}
          <div className="card-dark" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Flame size={16} color="#e8a55a" />
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#faf9f5' }}>
                  土壤通气/淹水状况（Eh）与酸碱环境
                </span>
              </div>
              <span className="badge badge-coral" style={{ fontFamily: 'var(--font-mono)' }}>
                Eh = {eh} mV
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <input
                type="range"
                min={-100}
                max={700}
                step={20}
                value={eh}
                onChange={(e) => setEh(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#e8a55a', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--color-on-dark-soft)' }}>
                <span>-100 mV 长期淹水水田</span>
                <span>200–340 mV 过渡/亚硝态氮区</span>
                <span>400–700 mV 好气旱地</span>
              </div>
            </div>

            {/* 土壤酸碱背景切换 */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: 'var(--color-on-dark-soft)' }}>土壤反应条件：</span>
              {(
                [
                  { id: 'acid', label: '强酸性 (pH<4.5)' },
                  { id: 'neutral', label: '中性适宜 (pH 6–7.5)' },
                  { id: 'calcareous', label: '石灰性碱性 (pH>8)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`btn btn-sm ${soilPhMode === m.id ? 'btn-primary' : 'btn-dark'}`}
                  style={{ height: '28px', fontSize: '12px' }}
                  onClick={() => setSoilPhMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* 四大氮素转化路径强度条 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '2px' }}>
              {[
                {
                  label: '有效化 · 氨化过程（有机 N → NH₄⁺）',
                  val: nModel.ammonificationRate,
                  color: '#5db8a6',
                  desc: '好氧/嫌气菌均可参与，通气湿润时最旺盛',
                },
                {
                  label: '有效化 · 硝化过程（NH₄⁺ → NO₂⁻ → NO₃⁻）',
                  val: nModel.nitrificationRate,
                  color: '#5db872',
                  desc: '需自养型硝化菌、O₂>5%；pH<4.5 或淹水受强烈抑制',
                },
                {
                  label: '无效化 · 反硝化损失（NO₃⁻ → NO/N₂O/N₂↑）',
                  val: nModel.denitrificationRate,
                  color: '#cc785c',
                  desc: 'Eh < 344 mV 厌氧条件下加剧，不宜在水田施硝态氮',
                },
                {
                  label: '无效化 · 氨挥发损失（NH₄⁺ + OH⁻ → NH₃↑）',
                  val: nModel.volatilizationRate,
                  color: '#e8a55a',
                  desc: '石灰性碱性土表施铵态氮肥损失可达施氮量 30% 以上',
                },
              ].map((bar) => (
                <div key={bar.label} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                    <span style={{ color: '#faf9f5', fontWeight: 500 }}>{bar.label}</span>
                    <span style={{ color: bar.color, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      {bar.val}%
                    </span>
                  </div>
                  <div style={{ height: '7px', backgroundColor: 'var(--bg-surface-dark-soft)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${bar.val}%`,
                        height: '100%',
                        backgroundColor: bar.color,
                        transition: 'width 200ms ease',
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--color-on-dark-soft)' }}>{bar.desc}</div>
                </div>
              ))}
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-surface-dark-elevated)',
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                fontSize: '12.5px',
                color: '#faf9f5',
                borderLeft: '3px solid #e8a55a',
              }}
            >
              <strong>当前主导氮形态：</strong>
              {nModel.dominantNForm}
            </div>
          </div>
        </div>
      </div>

      {/* === 模块二：中国土壤水平地带性与山地垂直带谱 SVG + 顺序点击默写挑战 === */}
      <div className="card-canvas" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {track.kind === 'horizontal' ? (
              <Compass size={18} color="var(--color-primary)" />
            ) : (
              <Mountain size={18} color="var(--color-primary)" />
            )}
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>双地带性图谱与顺序点击默写挑战</h3>
            <span className="badge badge-cream">{track.sourceRef}</span>
          </div>

          {/* 精讲 vs 挑战模式切换 */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'explore' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('explore')}
            >
              图谱精讲浏览
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'challenge' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setMode('challenge');
                handleResetTrackChallenge();
              }}
            >
              顺序默写排列挑战
            </button>
          </div>
        </div>

        {/* 4 套地带性带谱选择 Tab */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {(Object.keys(ZONALITY_TRACKS) as ZonalityTrack['id'][]).map((id) => (
            <button
              key={id}
              type="button"
              className={`tab-pill ${trackId === id ? 'active' : ''}`}
              onClick={() => handleChangeTrack(id)}
            >
              {ZONALITY_TRACKS[id].title}
            </button>
          ))}
        </div>

        {mode === 'explore' ? (
          /* 图谱精讲模式：SVG 梯度图 / 山地垂直带谱图 + 右侧土类精讲卡 */
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
              gap: '20px',
              alignItems: 'start',
            }}
          >
            <div className="card-soft" style={{ padding: '14px' }}>
              {track.kind === 'horizontal' ? (
                <svg viewBox="0 0 540 245" style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}>
                  <text x={270} y={22} textAnchor="middle" fontSize={13} fontWeight={600} fill="#141413">
                    {track.title}（点击任意土带查看剖面与成土特点）
                  </text>
                  {/* 方向大箭头 */}
                  <line x1={35} y1={42} x2={500} y2={42} stroke="#cc785c" strokeWidth={2} />
                  <polygon points="505,42 494,37 494,47" fill="#cc785c" />
                  <text x={270} y={37} textAnchor="middle" fontSize={11} fill="#a9583e" fontWeight={600}>
                    {track.id === 'lat'
                      ? '北方低温（暗棕壤） ─────── 热量与降水递增 ───────▶ 南方高温湿润（砖红壤）'
                      : '东部湿润森林（暗棕壤） ───── 降水递减、蒸发递增 ─────▶ 西北极端干旱（灰棕漠土）'}
                  </text>

                  {/* 色带卡片阵 */}
                  {track.nodes.map((node, idx) => {
                    const count = track.nodes.length;
                    const gap = 8;
                    const totalW = 500;
                    const cardW = (totalW - gap * (count - 1)) / count;
                    const x = 20 + idx * (cardW + gap);
                    const isSel = node.id === selectedNode.id;

                    return (
                      <g
                        key={node.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedNodeId(node.id)}
                      >
                        <rect
                          x={x}
                          y={60}
                          width={cardW}
                          height={145}
                          rx={8}
                          fill={node.color}
                          stroke={isSel ? '#cc785c' : '#e6dfd8'}
                          strokeWidth={isSel ? 3.5 : 1}
                        />
                        <text
                          x={x + cardW / 2}
                          y={98}
                          textAnchor="middle"
                          fontSize={count > 5 ? 11.5 : 13.5}
                          fontWeight={700}
                          fill={node.textColor}
                        >
                          {node.name}
                        </text>
                        <text
                          x={x + cardW / 2}
                          y={124}
                          textAnchor="middle"
                          fontSize={10}
                          fill={node.textColor}
                          fillOpacity={0.86}
                        >
                          {node.sub.split('·')[0]}
                        </text>
                        <text
                          x={x + cardW / 2}
                          y={184}
                          textAnchor="middle"
                          fontSize={11}
                          fontWeight={600}
                          fill={node.textColor}
                          fillOpacity={0.9}
                        >
                          #{idx + 1}
                        </text>
                      </g>
                    );
                  })}

                  <text x={270} y={230} textAnchor="middle" fontSize={11.5} fill="#6c6a64">
                    口诀：{track.mnemonic}
                  </text>
                </svg>
              ) : (
                /* 山地垂直带谱阶梯斜坡 SVG（自下而上） */
                <svg viewBox="0 0 540 280" style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}>
                  <text x={270} y={20} textAnchor="middle" fontSize={13} fontWeight={600} fill="#141413">
                    {track.title}（自下而上点击查看海拔土壤带）
                  </text>

                  {/* 山体轮廓背景 */}
                  <polygon points="40,252 210,44 370,252" fill="#efe9de" stroke="#c7beae" strokeWidth={1.5} />
                  {trackId === 'himalaya' && (
                    <polygon points="187,72 210,44 231,72" fill="#ffffff" stroke="#a2c6e6" strokeWidth={1} />
                  )}

                  {/* 从下到上绘制 7 层横向带谱条 */}
                  {track.nodes.map((node, idx) => {
                    const bandH = 26;
                    const y = 224 - idx * (bandH + 2);
                    const isSel = node.id === selectedNode.id;
                    // 山坡梯形左端x随高度收窄
                    const ratio = idx / track.nodes.length;
                    const slopeLeftX = 52 + ratio * 120;
                    const barW = 240 - ratio * 95;

                    return (
                      <g
                        key={node.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedNodeId(node.id)}
                      >
                        <rect
                          x={slopeLeftX}
                          y={y}
                          width={barW}
                          height={bandH}
                          rx={4}
                          fill={node.color}
                          stroke={isSel ? '#cc785c' : '#ffffff'}
                          strokeWidth={isSel ? 2.8 : 1}
                        />
                        <text
                          x={slopeLeftX + barW / 2}
                          y={y + 17}
                          textAnchor="middle"
                          fontSize={12}
                          fontWeight={700}
                          fill={node.textColor}
                        >
                          {node.name}
                        </text>
                        <text x={326} y={y + 16} fontSize={11} fontWeight={isSel ? 700 : 500} fill={isSel ? '#a9583e' : '#3d3d3a'}>
                          {node.sub}
                        </text>
                      </g>
                    );
                  })}

                  <text x={270} y={272} textAnchor="middle" fontSize={11} fill="#6c6a64">
                    口诀：{track.mnemonic}
                  </text>
                </svg>
              )}
            </div>

            {/* 选中土带详情卡 */}
            <div className="card-cream" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '6px',
                    backgroundColor: selectedNode.color,
                    border: '1px solid rgba(0,0,0,0.18)',
                    display: 'inline-block',
                  }}
                />
                <h4 className="font-display" style={{ fontSize: '24px' }}>
                  {selectedNode.name}
                </h4>
                <span className="badge badge-coral-soft">{selectedNode.sub}</span>
              </div>

              <div className="card-canvas" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>主导成土过程</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                  {selectedNode.process}
                </div>
              </div>

              <div className="card-canvas" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>典型诊断特征与分布要点</div>
                <div style={{ fontSize: '13.5px', color: 'var(--color-body)', marginTop: '2px', lineHeight: 1.55 }}>
                  {selectedNode.feature}
                </div>
              </div>

              <div style={{ fontSize: '12.5px', color: 'var(--color-muted)', lineHeight: 1.55 }}>
                <strong>非地带性提醒（第五章2 P7）：</strong>
                除上述纬度、经度、垂直三大地带性外，受局部地形、水文、母质、人为影响失去地带性特征的土壤称为<strong>非地带性土（区域性土）</strong>，代表土类包括：磷质石灰土（鸟粪土）、紫色土、水稻土、沼泽土、菜园土。
              </div>
            </div>
          </div>
        ) : (
          /* 顺序点击默写排列挑战模式 */
          <div className="card-soft" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--color-ink)' }}>
                  {track.directionHint}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--color-muted)', marginTop: '2px' }}>
                  依次点击下方打乱的土类胶囊填入顺序槽位（点击已填槽位可撤回）。
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className="btn btn-sm btn-secondary" onClick={handleResetTrackChallenge}>
                  <RefreshCw size={13} />
                  重置洗牌
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={!challengeReady}
                  onClick={() => setCheckedTrack(true)}
                >
                  <CheckCircle2 size={13} />
                  核对带谱顺序
                </button>
              </div>
            </div>

            {/* 目标靶位槽位阵 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  track.kind === 'vertical'
                    ? 'minmax(0, 520px)'
                    : 'repeat(auto-fit, minmax(min(100%, 120px), 1fr))',
                gap: '8px',
              }}
            >
              {(track.kind === 'vertical' ? [...placedNodes].reverse() : placedNodes).map((slot, renderIdx) => {
                // 垂直带谱在界面上“山顶在上、山麓在下”显示更符合直觉，故需要还原真实下标
                const realIdx = track.kind === 'vertical' ? placedNodes.length - 1 - renderIdx : renderIdx;
                const expected = track.nodes[realIdx];
                const isOk = checkedTrack && slot?.id === expected.id;
                const isBad = checkedTrack && slot && slot.id !== expected.id;

                return (
                  <button
                    key={realIdx}
                    type="button"
                    onClick={() => handleRemovePlaced(realIdx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: isOk
                        ? 'var(--color-success-soft)'
                        : isBad
                          ? 'var(--color-error-soft)'
                          : 'var(--bg-canvas)',
                      border: `1.5px ${slot ? 'solid' : 'dashed'} ${
                        isOk
                          ? 'var(--color-success)'
                          : isBad
                            ? 'var(--color-error)'
                            : slot
                              ? 'var(--color-primary)'
                              : 'var(--border-hairline)'
                      }`,
                      cursor: slot ? 'pointer' : 'default',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="badge badge-cream" style={{ fontSize: '11px' }}>
                        {track.kind === 'vertical'
                          ? realIdx === 0
                            ? '山麓第 1 级'
                            : realIdx === track.nodes.length - 1
                              ? `山顶第 ${realIdx + 1} 级`
                              : `第 ${realIdx + 1} 级`
                          : `#${realIdx + 1}`}
                      </span>
                      <span style={{ fontWeight: 600, fontSize: '13.5px', color: slot ? 'var(--color-ink)' : 'var(--color-muted-soft)' }}>
                        {slot ? slot.name : '待填入'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px' }}>
                      {isOk && <CheckCircle2 size={15} color="var(--color-success-deep)" />}
                      {isBad && (
                        <>
                          <span style={{ color: 'var(--color-error-deep)' }}>应为 {expected.name}</span>
                          <XCircle size={15} color="var(--color-error-deep)" />
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 待选土类胶囊池 */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--color-muted)' }}>
                {poolNodes.length > 0 ? '点击土类填入下一空位：' : '所有土类已归位，点击「核对带谱顺序」！'}
              </span>
              {poolNodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => handlePlaceNode(n)}
                  style={{ borderColor: 'var(--color-primary)', color: 'var(--color-ink)' }}
                >
                  {n.name}
                </button>
              ))}
            </div>

            {checkedTrack && (
              <div
                className="card-canvas"
                style={{
                  padding: '12px 16px',
                  borderLeft: `4px solid ${challengeScore === track.nodes.length ? 'var(--color-success)' : 'var(--color-primary)'}`,
                  fontSize: '13px',
                }}
              >
                <strong>
                  {challengeScore === track.nodes.length
                    ? `全对满分（${challengeScore}/${track.nodes.length}）！带谱顺序牢记无误。`
                    : `得分：${challengeScore}/${track.nodes.length}。`}
                </strong>
                <div style={{ color: 'var(--color-body)', marginTop: '4px' }}>
                  <strong>标准顺序与口诀：</strong>
                  {track.mnemonic}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NitrogenZonalityLab;
