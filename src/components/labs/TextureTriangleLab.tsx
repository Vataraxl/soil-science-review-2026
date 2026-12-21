import React, { useMemo, useRef, useState } from 'react';
import { Compass, Info, RotateCcw, Sparkles } from 'lucide-react';

type ParticleKey = 'sand' | 'silt' | 'clay';

interface TextureRegion {
  id: string;
  name: string;
  category: '砂土类' | '壤土类' | '黏壤土类' | '黏土类';
  fill: string;
  /** 以 (sand, silt, clay) 三元百分比定义多边形顶点（顺序顺时针或逆时针） */
  vertices: [number, number, number][];
  /** 标签放置中心三元百分比 */
  labelPos: [number, number, number];
  labelFontSize?: number;
}

interface TextureProfile {
  category: '砂土类' | '壤土类' | '黏壤土类' | '黏土类';
  permeability: { score: number; label: string };
  retention: { score: number; label: string };
  tillability: { score: number; label: string };
  thermal: string;
  seedlingTrait: string;
  improvement: string[];
}

// 国际制（ISSS）13 个细分质地多边形（严格对应讲义第二章1 P4 表 2.3 与 P5 图 2.2）
// 注：左下角砂土类（砂 85-100%, 粉 0-15%, 黏 0-15%）依据图 2.2 划分为砂土与壤砂土两区
const ISSS_REGIONS: TextureRegion[] = [
  {
    id: 'sand',
    name: '砂土',
    category: '砂土类',
    fill: '#f6ead4',
    vertices: [
      [100, 0, 0],
      [90, 10, 0],
      [90, 0, 10],
    ],
    labelPos: [93.5, 3.2, 3.3],
    labelFontSize: 10,
  },
  {
    id: 'loamy-sand',
    name: '壤砂土',
    category: '砂土类',
    fill: '#f1dfbe',
    vertices: [
      [90, 10, 0],
      [85, 15, 0],
      [85, 0, 15],
      [90, 0, 10],
    ],
    labelPos: [87.4, 6.3, 6.3],
    labelFontSize: 10,
  },
  {
    id: 'sandy-loam',
    name: '砂壤土',
    category: '壤土类',
    fill: '#efe6cf',
    vertices: [
      [85, 15, 0],
      [55, 45, 0],
      [55, 30, 15],
      [85, 0, 15],
    ],
    labelPos: [70, 22.5, 7.5],
  },
  {
    id: 'loam',
    name: '壤土',
    category: '壤土类',
    fill: '#e6ebd6',
    vertices: [
      [55, 45, 0],
      [40, 45, 15],
      [55, 30, 15],
    ],
    labelPos: [50, 40, 10],
  },
  {
    id: 'silty-loam',
    name: '粉砂壤土',
    category: '壤土类',
    fill: '#dde9e2',
    vertices: [
      [55, 45, 0],
      [0, 100, 0],
      [0, 85, 15],
      [40, 45, 15],
    ],
    labelPos: [24, 68.5, 7.5],
  },
  {
    id: 'sandy-clay-loam',
    name: '砂质黏壤土',
    category: '黏壤土类',
    fill: '#f2dac6',
    vertices: [
      [85, 0, 15],
      [55, 30, 15],
      [55, 20, 25],
      [75, 0, 25],
    ],
    labelPos: [68, 12, 20],
  },
  {
    id: 'clay-loam',
    name: '黏壤土',
    category: '黏壤土类',
    fill: '#ebd4be',
    vertices: [
      [55, 30, 15],
      [40, 45, 15],
      [30, 45, 25],
      [55, 20, 25],
    ],
    labelPos: [45, 35, 20],
  },
  {
    id: 'silty-clay-loam',
    name: '粉砂质黏壤土',
    category: '黏壤土类',
    fill: '#d9e3dd',
    vertices: [
      [40, 45, 15],
      [0, 85, 15],
      [0, 75, 25],
      [30, 45, 25],
    ],
    labelPos: [17, 63, 20],
  },
  {
    id: 'sandy-clay',
    name: '砂质黏土',
    category: '黏土类',
    fill: '#ecc7b2',
    vertices: [
      [75, 0, 25],
      [55, 20, 25],
      [55, 0, 45],
    ],
    labelPos: [62, 6, 32],
    labelFontSize: 10.5,
  },
  {
    id: 'loamy-clay',
    name: '壤质黏土',
    category: '黏土类',
    fill: '#e6bfa9',
    vertices: [
      [55, 20, 25],
      [30, 45, 25],
      [10, 45, 45],
      [55, 0, 45],
    ],
    labelPos: [38, 27, 35],
  },
  {
    id: 'silty-clay',
    name: '粉砂质黏土',
    category: '黏土类',
    fill: '#cfe0db',
    vertices: [
      [30, 45, 25],
      [0, 75, 25],
      [0, 55, 45],
      [10, 45, 45],
    ],
    labelPos: [13, 52, 35],
  },
  {
    id: 'clay',
    name: '黏土',
    category: '黏土类',
    fill: '#dfab94',
    vertices: [
      [55, 0, 45],
      [0, 55, 45],
      [0, 35, 65],
      [35, 0, 65],
    ],
    labelPos: [23, 23, 54],
  },
  {
    id: 'heavy-clay',
    name: '重黏土',
    category: '黏土类',
    fill: '#d4957c',
    vertices: [
      [35, 0, 65],
      [0, 35, 65],
      [0, 0, 100],
    ],
    labelPos: [11, 11, 78],
  },
];

// 各质地大类的肥力特性与改良方案（源自第二章1 P6）
const CATEGORY_PROFILES: Record<TextureRegion['category'], TextureProfile> = {
  砂土类: {
    category: '砂土类',
    permeability: { score: 92, label: '极强（孔隙大、透水透气快）' },
    retention: { score: 20, label: '弱（易漏水漏肥、养分贫瘠）' },
    tillability: { score: 90, label: '宜耕期长、阻力极小' },
    thermal: '热性土（比热小、升温快、昼夜温差大）',
    seedlingTrait: '发小苗不发老苗（前期速效易出苗，后期脱肥早衰）',
    improvement: [
      '掺黏客土：混入黏土或河塘泥增加细粒，抑制漏水漏肥',
      '增施有机肥/泥炭（草坪覆盖 3–5 cm 可提高粗质土保水保肥力）',
      '种植绿肥、培肥改土，少量多次追施水肥防淋失',
    ],
  },
  壤土类: {
    category: '壤土类',
    permeability: { score: 72, label: '良好（大小孔隙比例协调）' },
    retention: { score: 72, label: '较强（兼顾保蓄与供肥）' },
    tillability: { score: 85, label: '宜耕期较长、耕作省力易碎土' },
    thermal: '温性土（水热比例适中，土温平缓稳定）',
    seedlingTrait: '水肥气热协调，兼发小苗与老苗（农业生产最理想质地）',
    improvement: [
      '维持有机质水平与合理轮作，防止过度机械碾压形成犁底层',
      '草坪建设中当砂粒 >50% 需注意保水，砂粒 <30% 需兼顾排水',
    ],
  },
  黏壤土类: {
    category: '黏壤土类',
    permeability: { score: 52, label: '中等（微孔与毛管孔较丰富）' },
    retention: { score: 82, label: '强（养分储量高、供肥稳）' },
    tillability: { score: 58, label: '中等（干时偏硬、湿时微黏）' },
    thermal: '偏温凉（热容量相对较大，春季回暖略缓）',
    seedlingTrait: '保蓄稳健，注意适墒耕作避免板结即可稳产',
    improvement: [
      '把握宜耕期翻耕晒垡，促进团粒结构形成',
      '增施腐熟有机肥并合理深松，提升通气孔隙度',
    ],
  },
  黏土类: {
    category: '黏土类',
    permeability: { score: 22, label: '差（非活性微孔多、易积水滞气）' },
    retention: { score: 94, label: '极强（养分丰富、肥效持久）' },
    tillability: { score: 25, label: '耕作性差（湿黏成泥、干硬成块，宜耕期极窄）' },
    thermal: '冷性土（含水多热容量大、升温慢、温度变幅小）',
    seedlingTrait: '发老苗不发小苗（早春低温难出苗，中后期养分充足且易产生还原性毒害物质）',
    improvement: [
      '掺砂调剂：合理掺入粗砂或炉渣，改善通气透水性',
      '施用泥炭/腐熟有机肥：泥炭覆盖 3–5 cm 可显著分散土粒、降低黏性',
      '秋耕冬灌与冻融晒垡，配合开沟排水防渍害',
    ],
  },
};

// 讲义原题与典型教学预设
const PRESETS = [
  { label: '讲义例题（黏壤土）', sand: 35, silt: 40, clay: 25, note: '第二章1 P5 查询举例：砂35% 黏25% 粉40%' },
  { label: '典型砂土', sand: 92, silt: 5, clay: 3, note: '热性土 · 发小苗不发老苗' },
  { label: '理想壤土', sand: 45, silt: 42, clay: 13, note: '水肥气热协调 · 农业理想质地' },
  { label: '粉砂壤土（黄土特征）', sand: 20, silt: 68, clay: 12, note: '黄土地区常见，毛管作用明显' },
  { label: '重黏土', sand: 12, silt: 18, clay: 70, note: '冷性土 · 发老苗不发小苗' },
];

// SVG 等边三角形几何常数
const SVG_W = 680;
const SVG_H = 560;
const TRI_LEN = 430;
const LEFT_X = 125;
const BASE_Y = 475;
const RIGHT_X = LEFT_X + TRI_LEN;
const TOP_X = (LEFT_X + RIGHT_X) / 2;
const TOP_Y = BASE_Y - (TRI_LEN * Math.sqrt(3)) / 2;

/** 将 (sand, silt, clay) 三元百分比（和为100）映射为 SVG 二维坐标 */
function ternaryToXY(sand: number, silt: number, clay: number): [number, number] {
  const x = (sand * LEFT_X + silt * RIGHT_X + clay * TOP_X) / 100;
  const y = (sand * BASE_Y + silt * BASE_Y + clay * TOP_Y) / 100;
  return [x, y];
}

/** 将 SVG 内部坐标反算为合法的整数三元百分比（和严格为 100） */
function xyToTernary(x: number, y: number): { sand: number; silt: number; clay: number } {
  const denom = (BASE_Y - TOP_Y) * (LEFT_X - RIGHT_X) + (RIGHT_X - TOP_X) * (BASE_Y - BASE_Y);
  // 简化重心公式：因底边水平(y = BASE_Y)
  let clayFrac = (BASE_Y - y) / (BASE_Y - TOP_Y);
  clayFrac = Math.max(0, Math.min(1, clayFrac));

  const xAtHeight = TOP_X + ((1 - clayFrac) * (LEFT_X - RIGHT_X)) / 2;
  const rightAtHeight = TOP_X + ((1 - clayFrac) * (RIGHT_X - LEFT_X)) / 2;
  const span = rightAtHeight - xAtHeight;

  let siltFrac = 0;
  if (span > 1e-6) {
    siltFrac = ((x - xAtHeight) / span) * (1 - clayFrac);
  }
  siltFrac = Math.max(0, Math.min(1 - clayFrac, siltFrac));
  const sandFrac = Math.max(0, 1 - clayFrac - siltFrac);

  const clay = Math.round(clayFrac * 100);
  const silt = Math.round(siltFrac * 100);
  const sand = 100 - clay - silt;

  // 防止负零或溢出
  if (sand < 0) {
    return { sand: 0, silt: 100 - clay, clay };
  }
  void denom;
  return { sand, silt, clay };
}

/** 严格按照表 2.3 与图 2.2 判定国际制（ISSS）土壤质地级别 */
function classifyISSS(sand: number, silt: number, clay: number): TextureRegion {
  if (clay > 65) return ISSS_REGIONS.find((r) => r.id === 'heavy-clay')!;
  if (clay > 45) return ISSS_REGIONS.find((r) => r.id === 'clay')!;
  if (clay > 25) {
    if (sand >= 55) return ISSS_REGIONS.find((r) => r.id === 'sandy-clay')!;
    if (silt >= 45) return ISSS_REGIONS.find((r) => r.id === 'silty-clay')!;
    return ISSS_REGIONS.find((r) => r.id === 'loamy-clay')!;
  }
  // 讲义例题“砂35% 黏25% 粉40% → 黏壤土”，因此 clay === 25 归入黏壤土类
  if (clay > 15) {
    if (sand >= 55) return ISSS_REGIONS.find((r) => r.id === 'sandy-clay-loam')!;
    if (silt >= 45) return ISSS_REGIONS.find((r) => r.id === 'silty-clay-loam')!;
    return ISSS_REGIONS.find((r) => r.id === 'clay-loam')!;
  }
  // clay <= 15
  if (sand >= 90) return ISSS_REGIONS.find((r) => r.id === 'sand')!;
  if (sand >= 85) return ISSS_REGIONS.find((r) => r.id === 'loamy-sand')!;
  if (sand >= 55) return ISSS_REGIONS.find((r) => r.id === 'sandy-loam')!;
  if (silt >= 45) return ISSS_REGIONS.find((r) => r.id === 'silty-loam')!;
  return ISSS_REGIONS.find((r) => r.id === 'loam')!;
}

export const TextureTriangleLab: React.FC = () => {
  // 默认加载讲义例题（砂35% 粉40% 黏25%）
  const [composition, setComposition] = useState({ sand: 35, silt: 40, clay: 25 });
  const [lockedKey, setLockedKey] = useState<ParticleKey | null>(null);
  const [showGuideLines, setShowGuideLines] = useState(true);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const isDraggingRef = useRef(false);

  const { sand, silt, clay } = composition;
  const activeRegion = useMemo(() => classifyISSS(sand, silt, clay), [sand, silt, clay]);
  const profile = CATEGORY_PROFILES[activeRegion.category];

  /** 三元联动调参：保证三者之和恒为 100% */
  const handleParticleChange = (target: ParticleKey, nextRaw: number) => {
    const keys: ParticleKey[] = ['sand', 'silt', 'clay'];
    const otherKeys = keys.filter((k) => k !== target);

    // 若锁定了某一其他粒级，则该粒级保持不变，仅调整第三个粒级
    if (lockedKey && lockedKey !== target) {
      const fixedVal = composition[lockedKey];
      const maxAllow = 100 - fixedVal;
      const clampedTarget = Math.max(0, Math.min(maxAllow, Math.round(nextRaw)));
      const thirdKey = otherKeys.find((k) => k !== lockedKey)!;
      setComposition({
        ...composition,
        [target]: clampedTarget,
        [thirdKey]: 100 - fixedVal - clampedTarget,
      });
      return;
    }

    const clamped = Math.max(0, Math.min(100, Math.round(nextRaw)));
    const remain = 100 - clamped;
    const [k1, k2] = otherKeys;
    const prevSum = composition[k1] + composition[k2];

    let v1: number;
    let v2: number;
    if (prevSum === 0) {
      v1 = Math.floor(remain / 2);
      v2 = remain - v1;
    } else {
      v1 = Math.round((composition[k1] / prevSum) * remain);
      v1 = Math.max(0, Math.min(remain, v1));
      v2 = remain - v1;
    }

    setComposition({
      ...composition,
      [target]: clamped,
      [k1]: v1,
      [k2]: v2,
    });
  };

  /** 点击或拖拽三角图内部直接取点 */
  const updateFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = SVG_W / rect.width;
    const scaleY = SVG_H / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    setComposition(xyToTernary(x, y));
  };

  // 计算当前交点及三条平行辅助线的端点坐标
  const [px, py] = ternaryToXY(sand, silt, clay);
  // 1) 黏粒轴（左斜边）到交点：固定 clay，平行底边
  const clayAxisPt = ternaryToXY(100 - clay, 0, clay);
  const clayOppPt = ternaryToXY(0, 100 - clay, clay);
  // 2) 粉粒轴（右斜边）到交点：固定 silt，平行左斜边
  const siltAxisPt = ternaryToXY(0, silt, 100 - silt);
  const siltOppPt = ternaryToXY(100 - silt, silt, 0);
  // 3) 砂粒轴（底边）到交点：固定 sand，平行右斜边
  const sandAxisPt = ternaryToXY(sand, 100 - sand, 0);
  const sandOppPt = ternaryToXY(sand, 0, 100 - sand);

  // 10% 步长网格刻度
  const ticks = [10, 20, 30, 40, 50, 60, 70, 80, 90];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 顶部控制说明栏 */}
      <div
        className="card-soft"
        style={{
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={18} color="var(--color-primary)" />
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>国际制（ISSS）土壤质地三角图交互沙盒</h3>
            <span className="badge badge-cream">第二章1 P4–P5 表2.3 &amp; 图2.2</span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
            拖动右侧三元滑块或直接在三角形内点击拖拽定位，观察三条平行辅助线交点与 12 级质地实时判定。
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {PRESETS.map((p) => {
            const isCurrent = sand === p.sand && silt === p.silt && clay === p.clay;
            return (
              <button
                key={p.label}
                type="button"
                className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                title={p.note}
                onClick={() => {
                  setLockedKey(null);
                  setComposition({ sand: p.sand, silt: p.silt, clay: p.clay });
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 主工作区：左 SVG 三角图 + 右侧滑块与诊断面板 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        {/* 左侧高精度 SVG 三角坐标图 */}
        <div className="card-canvas" style={{ padding: '16px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-ink)' }}>
              三轴粒径分级：砂粒 2–0.02 mm · 粉砂粒 0.02–0.002 mm · 黏粒 &lt;0.002 mm
            </span>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: 'var(--color-muted)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={showGuideLines}
                onChange={(e) => setShowGuideLines(e.target.checked)}
              />
              显示查图辅助平行线
            </label>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            style={{
              width: '100%',
              maxWidth: '100%',
              height: 'auto',
              display: 'block',
              cursor: 'crosshair',
              userSelect: 'none',
              touchAction: 'none',
            }}
            onPointerDown={(e) => {
              isDraggingRef.current = true;
              (e.target as Element).setPointerCapture?.(e.pointerId);
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!isDraggingRef.current) return;
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              isDraggingRef.current = false;
            }}
            onPointerCancel={() => {
              isDraggingRef.current = false;
            }}
          >
            {/* 背景 13 个质地分区多边形 */}
            {ISSS_REGIONS.map((region) => {
              const pts = region.vertices
                .map(([s, si, c]) => {
                  const [vx, vy] = ternaryToXY(s, si, c);
                  return `${vx.toFixed(2)},${vy.toFixed(2)}`;
                })
                .join(' ');
              const isSelected = region.id === activeRegion.id;
              return (
                <polygon
                  key={region.id}
                  points={pts}
                  fill={region.fill}
                  fillOpacity={isSelected ? 0.98 : 0.68}
                  stroke={isSelected ? '#cc785c' : '#6c6a64'}
                  strokeWidth={isSelected ? 2.2 : 1}
                  style={{ transition: 'fill-opacity 150ms ease, stroke-width 150ms ease' }}
                />
              );
            })}

            {/* 10% 间距内部参考淡虚线网 */}
            {ticks.map((t) => {
              const c1 = ternaryToXY(100 - t, 0, t);
              const c2 = ternaryToXY(0, 100 - t, t);
              const si1 = ternaryToXY(0, t, 100 - t);
              const si2 = ternaryToXY(100 - t, t, 0);
              const s1 = ternaryToXY(t, 100 - t, 0);
              const s2 = ternaryToXY(t, 0, 100 - t);
              return (
                <g key={t} stroke="#141413" strokeOpacity={0.1} strokeWidth={0.6} strokeDasharray="2,3">
                  <line x1={c1[0]} y1={c1[1]} x2={c2[0]} y2={c2[1]} />
                  <line x1={si1[0]} y1={si1[1]} x2={si2[0]} y2={si2[1]} />
                  <line x1={s1[0]} y1={s1[1]} x2={s2[0]} y2={s2[1]} />
                </g>
              );
            })}

            {/* 再次高亮当前选中多边形边框，使其压在淡网格上 */}
            {(() => {
              const pts = activeRegion.vertices
                .map(([s, si, c]) => {
                  const [vx, vy] = ternaryToXY(s, si, c);
                  return `${vx.toFixed(2)},${vy.toFixed(2)}`;
                })
                .join(' ');
              return (
                <polygon
                  points={pts}
                  fill="none"
                  stroke="#cc785c"
                  strokeWidth={2.4}
                  pointerEvents="none"
                />
              );
            })()}

            {/* 三条查图平行辅助线（实线从轴读数到交点，虚线延伸到对边） */}
            {showGuideLines && (
              <g pointerEvents="none">
                {/* 黏粒水平线 */}
                <line
                  x1={clayAxisPt[0]}
                  y1={clayAxisPt[1]}
                  x2={clayOppPt[0]}
                  y2={clayOppPt[1]}
                  stroke="#c64545"
                  strokeWidth={1.1}
                  strokeOpacity={0.35}
                  strokeDasharray="4,4"
                />
                <line
                  x1={clayAxisPt[0]}
                  y1={clayAxisPt[1]}
                  x2={px}
                  y2={py}
                  stroke="#c64545"
                  strokeWidth={2.2}
                />

                {/* 粉粒左斜平行线 */}
                <line
                  x1={siltAxisPt[0]}
                  y1={siltAxisPt[1]}
                  x2={siltOppPt[0]}
                  y2={siltOppPt[1]}
                  stroke="#2f7a44"
                  strokeWidth={1.1}
                  strokeOpacity={0.35}
                  strokeDasharray="4,4"
                />
                <line
                  x1={siltAxisPt[0]}
                  y1={siltAxisPt[1]}
                  x2={px}
                  y2={py}
                  stroke="#2f7a44"
                  strokeWidth={2.2}
                />

                {/* 砂粒右斜平行线 */}
                <line
                  x1={sandAxisPt[0]}
                  y1={sandAxisPt[1]}
                  x2={sandOppPt[0]}
                  y2={sandOppPt[1]}
                  stroke="#b36b16"
                  strokeWidth={1.1}
                  strokeOpacity={0.35}
                  strokeDasharray="4,4"
                />
                <line
                  x1={sandAxisPt[0]}
                  y1={sandAxisPt[1]}
                  x2={px}
                  y2={py}
                  stroke="#b36b16"
                  strokeWidth={2.2}
                />

                {/* 轴边读数标注小圆点 */}
                <circle cx={clayAxisPt[0]} cy={clayAxisPt[1]} r={4.5} fill="#c64545" />
                <circle cx={siltAxisPt[0]} cy={siltAxisPt[1]} r={4.5} fill="#2f7a44" />
                <circle cx={sandAxisPt[0]} cy={sandAxisPt[1]} r={4.5} fill="#b36b16" />
              </g>
            )}

            {/* 各区中文名称标签 */}
            {ISSS_REGIONS.map((region) => {
              const [lx, ly] = ternaryToXY(...region.labelPos);
              const isSelected = region.id === activeRegion.id;
              return (
                <text
                  key={`lbl-${region.id}`}
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={region.labelFontSize ?? 11.5}
                  fontWeight={isSelected ? 700 : 500}
                  fill={isSelected ? '#a9583e' : '#252523'}
                  pointerEvents="none"
                >
                  {region.name}
                </text>
              );
            })}

            {/* 外框三角形粗边 */}
            <polygon
              points={`${LEFT_X},${BASE_Y} ${RIGHT_X},${BASE_Y} ${TOP_X},${TOP_Y}`}
              fill="none"
              stroke="#141413"
              strokeWidth={2}
              pointerEvents="none"
            />

            {/* 三边刻度线与数值（严格还原图 2.2 方向） */}
            {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((val) => {
              // 1. 左斜边：黏粒 0(左下) -> 100(顶)
              const [clx, cly] = ternaryToXY(100 - val, 0, val);
              // 2. 右斜边：粉粒 0(顶) -> 100(右下)
              const [slx, sly] = ternaryToXY(0, val, 100 - val);
              // 3. 底边：砂粒 100(左下) -> 0(右下)
              const [sax, say] = ternaryToXY(val, 100 - val, 0);

              return (
                <g key={`tick-${val}`} fontSize={10.5} fill="#3d3d3a" pointerEvents="none">
                  {/* 黏粒刻度（左斜边外侧） */}
                  <line x1={clx} y1={cly} x2={clx - 6} y2={cly} stroke="#141413" strokeWidth={1} />
                  {val > 0 && val < 100 && (
                    <text x={clx - 10} y={cly + 3} textAnchor="end">
                      {val}
                    </text>
                  )}

                  {/* 粉粒刻度（右斜边外侧） */}
                  <line x1={slx} y1={sly} x2={slx + 6} y2={sly} stroke="#141413" strokeWidth={1} />
                  {val > 0 && val < 100 && (
                    <text x={slx + 10} y={sly + 3} textAnchor="start">
                      {val}
                    </text>
                  )}

                  {/* 砂粒刻度（底边外侧） */}
                  <line x1={sax} y1={say} x2={sax} y2={say + 6} stroke="#141413" strokeWidth={1} />
                  <text x={sax} y={say + 19} textAnchor="middle">
                    {val}
                  </text>
                </g>
              );
            })}

            {/* 顶点及三轴中文标题 */}
            <g pointerEvents="none" fill="#141413">
              <text x={TOP_X} y={TOP_Y - 36} textAnchor="middle" fontSize={13} fontWeight={600}>
                黏粒 (&lt;0.002 mm)
              </text>
              <text x={TOP_X} y={TOP_Y - 18} textAnchor="middle" fontSize={12} fill="#6c6a64">
                100%
              </text>

              <text x={LEFT_X - 40} y={BASE_Y + 34} textAnchor="middle" fontSize={13} fontWeight={600}>
                砂粒 100%
              </text>
              <text x={LEFT_X - 40} y={BASE_Y + 50} textAnchor="middle" fontSize={11} fill="#6c6a64">
                (2–0.02 mm)
              </text>

              <text x={RIGHT_X + 40} y={BASE_Y + 34} textAnchor="middle" fontSize={13} fontWeight={600}>
                粉砂粒 100%
              </text>
              <text x={RIGHT_X + 40} y={BASE_Y + 50} textAnchor="middle" fontSize={11} fill="#6c6a64">
                (0.02–0.002 mm)
              </text>

              {/* 轴方向文字 */}
              <text
                x={(LEFT_X + TOP_X) / 2 - 58}
                y={(BASE_Y + TOP_Y) / 2 - 8}
                textAnchor="middle"
                fontSize={12}
                fontWeight={600}
                fill="#c64545"
                transform={`rotate(-60, ${(LEFT_X + TOP_X) / 2 - 58}, ${(BASE_Y + TOP_Y) / 2 - 8})`}
              >
                黏粒含量 0 → 100%
              </text>
              <text
                x={(RIGHT_X + TOP_X) / 2 + 58}
                y={(BASE_Y + TOP_Y) / 2 - 8}
                textAnchor="middle"
                fontSize={12}
                fontWeight={600}
                fill="#2f7a44"
                transform={`rotate(60, ${(RIGHT_X + TOP_X) / 2 + 58}, ${(BASE_Y + TOP_Y) / 2 - 8})`}
              >
                粉砂粒含量 0 → 100%
              </text>
              <text
                x={(LEFT_X + RIGHT_X) / 2}
                y={BASE_Y + 42}
                textAnchor="middle"
                fontSize={12}
                fontWeight={600}
                fill="#b36b16"
              >
                ← 砂粒含量 0 → 100%
              </text>
            </g>

            {/* 交点红点与光环 */}
            <g pointerEvents="none">
              <circle cx={px} cy={py} r={11} fill="#c64545" fillOpacity={0.22} />
              <circle cx={px} cy={py} r={5.5} fill="#c64545" stroke="#ffffff" strokeWidth={2} />
              {/* 悬停读数标签 */}
              <rect
                x={Math.min(SVG_W - 148, Math.max(8, px + 12))}
                y={Math.max(12, py - 30)}
                width={136}
                height={24}
                rx={6}
                fill="#181715"
                fillOpacity={0.9}
              />
              <text
                x={Math.min(SVG_W - 148, Math.max(8, px + 12)) + 68}
                y={Math.max(12, py - 30) + 15}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="#faf9f5"
              >
                砂{sand}% · 粉{silt}% · 黏{clay}%
              </text>
            </g>
          </svg>
        </div>

        {/* 右侧：三元联动控制器 + 诊断与肥力建议卡片 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* 当前判定大卡片（深炭褐产品展窗风格） */}
          <div className="card-dark" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--color-on-dark-soft)', letterSpacing: '0.06em' }}>
                  国际制（ISSS）质地实时判定
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '4px' }}>
                  <span className="font-display" style={{ fontSize: '30px', color: '#faf9f5' }}>
                    {activeRegion.name}
                  </span>
                  <span className="badge badge-coral">{activeRegion.category}</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-dark"
                onClick={() => {
                  setLockedKey(null);
                  setComposition({ sand: 35, silt: 40, clay: 25 });
                }}
              >
                <RotateCcw size={13} />
                还原例题
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 90px), 1fr))',
                gap: '10px',
                marginTop: '14px',
                paddingTop: '14px',
                borderTop: '1px solid var(--border-dark)',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', color: 'var(--color-on-dark-soft)' }}>砂粒 (2–0.02mm)</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: '#e8a55a' }}>{sand}%</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--color-on-dark-soft)' }}>粉砂粒 (0.02–0.002mm)</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: '#5db8a6' }}>{silt}%</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--color-on-dark-soft)' }}>黏粒 (&lt;0.002mm)</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: '#cc785c' }}>{clay}%</div>
              </div>
            </div>
          </div>

          {/* 三元联动滑块控制区 */}
          <div className="card-cream" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-ink)' }}>
                机械组成比例调节（恒定总和 = 100%）
              </span>
              <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                {lockedKey ? `已锁定：${lockedKey === 'sand' ? '砂粒' : lockedKey === 'silt' ? '粉砂粒' : '黏粒'}` : '自由按比例联动'}
              </span>
            </div>

            {(
              [
                { key: 'sand', name: '砂粒 (2–0.02 mm)', value: sand, accent: '#b36b16' },
                { key: 'silt', name: '粉砂粒 (0.02–0.002 mm)', value: silt, accent: '#2f7a44' },
                { key: 'clay', name: '黏粒 (<0.002 mm)', value: clay, accent: '#c64545' },
              ] as const
            ).map((item) => {
              const isLocked = lockedKey === item.key;
              return (
                <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', fontWeight: 500, color: item.accent }}>
                      {item.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '14px', fontFamily: 'var(--font-mono)' }}>{item.value}%</strong>
                      <button
                        type="button"
                        className={`btn btn-sm ${isLocked ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ height: '24px', padding: '0 8px', fontSize: '11px' }}
                        onClick={() => setLockedKey(isLocked ? null : item.key)}
                      >
                        {isLocked ? '已锁' : '锁定'}
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={lockedKey && lockedKey !== item.key ? 100 - composition[lockedKey] : 100}
                    value={item.value}
                    onChange={(e) => handleParticleChange(item.key, Number(e.target.value))}
                    style={{ width: '100%', accentColor: item.accent, cursor: 'pointer' }}
                  />
                </div>
              );
            })}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: 'var(--color-muted)',
                backgroundColor: 'var(--bg-canvas)',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Info size={14} color="var(--color-primary)" style={{ flexShrink: 0 }} />
              <span>
                查图口诀：先找各粒级 100% 顶点，按含量在对应底边作 3 条平行线，交点即为所属质地。
              </span>
            </div>
          </div>

          {/* 肥力特性与改良措施诊断卡 */}
          <div className="card-canvas" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={16} color="var(--color-primary)" />
              <h4 style={{ fontSize: '15px', fontWeight: 600 }}>肥力性状评估与农林改良对策</h4>
            </div>

            {[
              { label: '通透性与孔隙', bar: profile.permeability.score, text: profile.permeability.label, color: '#5db8a6' },
              { label: '保水保肥力', bar: profile.retention.score, text: profile.retention.label, color: '#cc785c' },
              { label: '耕作适宜性', bar: profile.tillability.score, text: profile.tillability.label, color: '#e8a55a' },
            ].map((m) => (
              <div key={m.label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                  <span style={{ fontWeight: 500, color: 'var(--color-ink)' }}>{m.label}</span>
                  <span style={{ color: 'var(--color-muted)' }}>{m.text}</span>
                </div>
                <div
                  style={{
                    height: '7px',
                    backgroundColor: 'var(--bg-surface-card)',
                    borderRadius: 'var(--radius-pill)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${m.bar}%`,
                      height: '100%',
                      backgroundColor: m.color,
                      transition: 'width 200ms ease',
                    }}
                  />
                </div>
              </div>
            ))}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr',
                gap: '6px',
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface-soft)',
                fontSize: '13px',
              }}
            >
              <div>
                <strong style={{ color: 'var(--color-ink)' }}>热性/冷性判断：</strong>
                <span>{profile.thermal}</span>
              </div>
              <div>
                <strong style={{ color: 'var(--color-ink)' }}>农谚发苗规律：</strong>
                <span>{profile.seedlingTrait}</span>
              </div>
              <div>
                <strong style={{ color: 'var(--color-ink)' }}>草坪建植提示：</strong>
                <span>
                  {sand >= 50
                    ? '砂粒 ≥ 50%，保水保肥偏弱，需配施有机肥或表施泥炭。'
                    : sand < 30
                      ? '砂粒 < 30%，排水通气偏弱，建植草坪需掺砂改良并设暗管排水。'
                      : '砂粒占 30%–50% 区间，适合多数草坪草根系呼吸与水分持留。'}
                </span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '6px' }}>
                改良建议：
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: 'var(--color-body)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {profile.improvement.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TextureTriangleLab;
