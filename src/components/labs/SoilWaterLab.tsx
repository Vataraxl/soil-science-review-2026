import React, { useMemo, useState } from 'react';
import { Droplets, Gauge, Layers, Scale } from 'lucide-react';

type SoilTextureType = 'sand' | 'loam' | 'clay';

interface WaterPreset {
  id: SoilTextureType;
  name: string;
  desc: string;
  defaultBD: number;
  bdMin: number;
  bdMax: number;
  pd: number;
  hygroscopic: number; // 吸湿系数（%）
  maxMolecular: number; // 最大分子持水量（%）
  wilting: number; // 凋萎系数（%）—— 第二章3 P9 表
  fieldCapacity: number; // 田间持水量（%）—— 第二章3 P9 表
  capillaryCapacity: number; // 毛管持水量（%）—— 恒大于田间持水量
  nonActiveRatio: number; // 非活性孔隙占总孔隙比例参考
  capillaryRatio: number; // 毛管孔隙占总孔隙比例参考
  infiltrationRate: string; // 稳定入渗速率（第二章3 P6 表）
}

const TEXTURE_PRESETS: Record<SoilTextureType, WaterPreset> = {
  sand: {
    id: 'sand',
    name: '砂土',
    desc: '粗粒骨架为主，大孔隙多、通气透水快但有效水贮存较少',
    defaultBD: 1.58,
    bdMin: 1.4,
    bdMax: 1.75,
    pd: 2.65,
    hygroscopic: 2.0,
    maxMolecular: 4.0,
    wilting: 3.0,
    fieldCapacity: 12.0,
    capillaryCapacity: 18.0,
    nonActiveRatio: 0.1,
    capillaryRatio: 0.35,
    infiltrationRate: '> 20 mm/h',
  },
  loam: {
    id: 'loam',
    name: '壤土（中壤土）',
    desc: '大小孔隙搭配协调（旱地总孔度≈55%），有效水贮量与通气兼优',
    defaultBD: 1.3,
    bdMin: 1.1,
    bdMax: 1.5,
    pd: 2.65,
    hygroscopic: 5.5,
    maxMolecular: 11.0,
    wilting: 9.0,
    fieldCapacity: 24.0,
    capillaryCapacity: 33.0,
    nonActiveRatio: 0.18,
    capillaryRatio: 0.56,
    infiltrationRate: '5–10 mm/h',
  },
  clay: {
    id: 'clay',
    name: '黏土',
    desc: '比表面积大、微孔极多，吸湿与凋萎点高，有效水虽多但易滞水',
    defaultBD: 1.12,
    bdMin: 0.98,
    bdMax: 1.45,
    pd: 2.65,
    hygroscopic: 9.5,
    maxMolecular: 19.0,
    wilting: 15.0,
    fieldCapacity: 30.0,
    capillaryCapacity: 42.0,
    nonActiveRatio: 0.35,
    capillaryRatio: 0.5,
    infiltrationRate: '1–5 mm/h',
  },
};

export const SoilWaterLab: React.FC = () => {
  const [textureKey, setTextureKey] = useState<SoilTextureType>('loam');
  const preset = TEXTURE_PRESETS[textureKey];

  const [bulkDensity, setBulkDensity] = useState<number>(preset.defaultBD);
  const [waterVol, setWaterVol] = useState<number>(18.5);
  const [salinityStress, setSalinityStress] = useState<boolean>(false);
  const [elevationCm, setElevationCm] = useState<number>(10); // 距地下水面/参比面高度 (cm)

  // 切换质地时同步默认容重与典型有效水含水量
  const handleSelectTexture = (key: SoilTextureType) => {
    const next = TEXTURE_PRESETS[key];
    setTextureKey(key);
    setBulkDensity(next.defaultBD);
    // 预设放在有效水区间偏中上位置
    const targetWater = Number(((next.wilting + next.fieldCapacity) * 0.55).toFixed(1));
    setWaterVol(targetWater);
  };

  // 核心物理参数计算
  const metrics = useMemo(() => {
    const pd = preset.pd;
    const bd = bulkDensity;
    // 总孔隙度 (%) = (1 - BD/PD) * 100
    const totalPorosity = Math.max(20, Math.min(70, (1 - bd / pd) * 100));
    const solidVol = 100 - totalPorosity;
    const saturatedVol = Number(totalPorosity.toFixed(1));

    // 当容重变大导致总孔隙小于原水分常数时做物理上限钳位，以保持物理自洽
    const clampedWater = Math.min(waterVol, saturatedVol);
    const liquidVol = clampedWater;
    const gasVol = Math.max(0, totalPorosity - liquidVol); // 通气充气孔隙占比

    // 质量含水量 θm = θv / BD
    const gravimetricWater = (liquidVol / bd).toFixed(1);
    // 相对含水量 = 实际含水量 / 田间持水量 * 100%
    const relativeToFC = Math.round((liquidVol / preset.fieldCapacity) * 100);
    // 最大有效贮水量 = 田间持水量 - 凋萎系数
    const maxAvailableWater = Number((preset.fieldCapacity - preset.wilting).toFixed(1));
    // 当前有效持水量（旱地）
    const currentAvailableWater = Number(
      Math.max(0, Math.min(liquidVol, preset.fieldCapacity) - preset.wilting).toFixed(1),
    );

    // 判定当前土壤水分形态与有效性
    let moistureStage = '';
    let suctionText = '';
    let availabilityLabel = '';
    let stageBadgeClass = 'badge-teal';

    if (liquidVol <= preset.hygroscopic) {
      moistureStage = '吸湿水（干土表面吸附水膜）';
      suctionText = '3–1000 MPa（远超根系吸力 1.5 MPa）';
      availabilityLabel = '无效水 · 植物无法吸收';
      stageBadgeClass = 'badge-error';
    } else if (liquidVol <= preset.wilting) {
      moistureStage = '内层膜状水（未达凋萎系数）';
      suctionText = '1.5–3 MPa（粘滞度大、移动极慢）';
      availabilityLabel = '无效水 · 植物将发生永久萎蔫';
      stageBadgeClass = 'badge-error';
    } else if (liquidVol <= preset.maxMolecular && preset.maxMolecular < preset.fieldCapacity) {
      moistureStage = '外层膜状水 / 过渡毛管水';
      suctionText = '0.6–1.5 MPa（接近根系吸力极限）';
      availabilityLabel = '部分有效水 · 供水较慢';
      stageBadgeClass = 'badge-amber';
    } else if (liquidVol <= preset.fieldCapacity) {
      moistureStage = '毛管悬着水（旱地理想有效水）';
      suctionText = '0.03–0.6 MPa（远小于根系吸力 1.5 MPa）';
      availabilityLabel = '速效有效水 · 兼顾通气与供水';
      stageBadgeClass = 'badge-success';
    } else if (liquidVol <= Math.min(preset.capillaryCapacity, saturatedVol - 0.5)) {
      moistureStage = '毛管上升水 / 近饱和过渡带';
      suctionText = '0.0008–0.03 MPa（高水分低吸力）';
      availabilityLabel = '充足但需注意旱地通气孔隙（≥10%）';
      stageBadgeClass = 'badge-teal';
    } else {
      moistureStage = '重力水 / 饱和状态（孔隙近乎充满水）';
      suctionText = '≈ 0 MPa（受重力下渗，通气受阻）';
      availabilityLabel = '旱地多余水（易渍害烂根）；水田需排水换气';
      stageBadgeClass = 'badge-amber';
    }

    // 土壤松紧度判别（第二章2 P2 表）
    let compactness = '适度';
    if (bd < 1.0) compactness = '极松';
    else if (bd <= 1.14) compactness = '疏松';
    else if (bd <= 1.26) compactness = '适度';
    else if (bd <= 1.3) compactness = '稍紧';
    else compactness = '紧密';

    // 土水势四分势估算（单位：kPa；1 cm 水柱 ≈ 0.098 kPa）
    const isSaturated = liquidVol >= saturatedVol - 0.15;
    let psiM = 0; // 基质势 <= 0
    if (!isSaturated) {
      if (liquidVol <= preset.hygroscopic) {
        psiM = -3000 - Math.round((1 - liquidVol / Math.max(0.5, preset.hygroscopic)) * 5000);
      } else if (liquidVol <= preset.wilting) {
        const t = (liquidVol - preset.hygroscopic) / Math.max(0.5, preset.wilting - preset.hygroscopic);
        psiM = Math.round(-3000 + t * 1500); // -3000 -> -1500 kPa
      } else if (liquidVol <= preset.fieldCapacity) {
        const t = (liquidVol - preset.wilting) / Math.max(1, preset.fieldCapacity - preset.wilting);
        psiM = Math.round(-1500 * Math.pow(1 - t * 0.96, 2) - 30 * t); // 至 -33 kPa 附近
      } else {
        const t = (liquidVol - preset.fieldCapacity) / Math.max(1, saturatedVol - preset.fieldCapacity);
        psiM = Math.round(-33 * (1 - t));
      }
    }
    const psiP = isSaturated ? Number((Math.max(2, Math.abs(Math.min(0, elevationCm))) * 0.098 + 1.5).toFixed(2)) : 0;
    const psiS = salinityStress ? -420 : -15;
    const psiG = Number((elevationCm * 0.098).toFixed(2));
    const psiTotal = Number((psiM + psiP + psiS + psiG).toFixed(1));

    return {
      pd,
      bd,
      totalPorosity: Number(totalPorosity.toFixed(1)),
      solidVol: Number(solidVol.toFixed(1)),
      saturatedVol,
      liquidVol: Number(liquidVol.toFixed(1)),
      gasVol: Number(gasVol.toFixed(1)),
      gravimetricWater,
      relativeToFC,
      maxAvailableWater,
      currentAvailableWater,
      moistureStage,
      suctionText,
      availabilityLabel,
      stageBadgeClass,
      compactness,
      isSaturated,
      psiM,
      psiP,
      psiS,
      psiG,
      psiTotal,
    };
  }, [preset, bulkDensity, waterVol, salinityStress, elevationCm]);

  // 标尺坐标系设置（0 ~ 60%）
  const scaleMax = Math.max(58, Math.ceil(metrics.saturatedVol / 5) * 5);
  const toScalePct = (v: number) => Math.min(100, Math.max(0, (v / scaleMax) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 顶部质地切换与参数控制栏 */}
      <div
        className="card-soft"
        style={{
          padding: '16px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Droplets size={18} color="var(--color-primary)" />
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>土壤水分常数、三相与土水势标尺实验室</h3>
            <span className="badge badge-cream">第二章2 P1–P3 · 第二章3 P2–P9</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(['sand', 'loam', 'clay'] as SoilTextureType[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${textureKey === key ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleSelectTexture(key)}
              >
                {TEXTURE_PRESETS[key].name}
              </button>
            ))}
          </div>
        </div>

        {/* 两个核心滑块：含水量 + 容重（演示孔隙上限） */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: '14px',
            backgroundColor: 'var(--bg-canvas)',
            padding: '14px 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>
                土壤体积含水量 θv（上限为饱和孔隙度）
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#2b6cb0' }}>
                {metrics.liquidVol}%（质量含水 {metrics.gravimetricWater}%）
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={metrics.saturatedVol}
              step={0.5}
              value={metrics.liquidVol}
              onChange={(e) => setWaterVol(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#3182ce', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--color-muted)' }}>
              <span>风干土 (0.5%)</span>
              <span>凋萎 {preset.wilting}% · 田持 {preset.fieldCapacity}%</span>
              <span>饱和 {metrics.saturatedVol}%</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>
                土壤容重 BD（恒小于比重 PD = {preset.pd} g/cm³）
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-primary-active)' }}>
                {bulkDensity.toFixed(2)} g/cm³（{metrics.compactness}）
              </span>
            </div>
            <input
              type="range"
              min={preset.bdMin}
              max={preset.bdMax}
              step={0.02}
              value={bulkDensity}
              onChange={(e) => setBulkDensity(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--color-muted)' }}>
              <span>疏松 {preset.bdMin}</span>
              <span>总孔隙度 P = (1 - BD/PD)×100% = {metrics.totalPorosity}%</span>
              <span>紧实 {preset.bdMax}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 主体：左三相体积图 + 右水分常数标尺与旱地有效水 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
          gap: '18px',
          alignItems: 'stretch',
        }}
      >
        {/* 土壤三相体积柱状图 & 孔隙度/容重比重对比 */}
        <div className="card-canvas" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={16} color="var(--color-primary)" />
              <h4 style={{ fontSize: '15px', fontWeight: 600 }}>土壤三相体积组成与通气孔隙</h4>
            </div>
            <span className="badge badge-cream">总孔隙 {metrics.totalPorosity}%</span>
          </div>

          {/* 堆叠柱状 SVG 对比（当前土体 vs 理想肥沃旱地 50/25/25） */}
          <svg viewBox="0 0 420 230" style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}>
            {/* Y 轴网格线 0%~100% */}
            {[0, 25, 50, 75, 100].map((pct) => {
              const y = 195 - (pct / 100) * 165;
              return (
                <g key={pct}>
                  <line x1={48} y1={y} x2={400} y2={y} stroke="#e6dfd8" strokeWidth={1} strokeDasharray={pct === 0 ? undefined : '3,3'} />
                  <text x={40} y={y + 4} textAnchor="end" fontSize={11} fill="#6c6a64">
                    {pct}%
                  </text>
                </g>
              );
            })}

            {/* 当前土壤三相柱 (x=95, w=90) */}
            {(() => {
              const hTotal = 165;
              const solidH = (metrics.solidVol / 100) * hTotal;
              const liquidH = (metrics.liquidVol / 100) * hTotal;
              const gasH = Math.max(0, hTotal - solidH - liquidH);

              const ySolid = 195 - solidH;
              const yLiquid = ySolid - liquidH;
              const yGas = yLiquid - gasH;

              return (
                <g>
                  {/* 固相 */}
                  <rect x={95} y={ySolid} width={96} height={solidH} fill="#a97c5b" rx={2} />
                  {/* 液相 */}
                  <rect x={95} y={yLiquid} width={96} height={liquidH} fill="#4a90c2" />
                  {/* 气相 */}
                  <rect x={95} y={yGas} width={96} height={gasH} fill="#dcebe7" stroke="#5db8a6" strokeWidth={1} />
                  {/* 总边框 */}
                  <rect x={95} y={30} width={96} height={165} fill="none" stroke="#141413" strokeWidth={1.2} rx={2} />

                  {/* 内部百分比标注 */}
                  <text x={143} y={ySolid + solidH / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill="#ffffff">
                    固 {metrics.solidVol}%
                  </text>
                  {liquidH > 18 && (
                    <text x={143} y={yLiquid + liquidH / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill="#ffffff">
                      液 {metrics.liquidVol}%
                    </text>
                  )}
                  {gasH > 18 && (
                    <text x={143} y={yGas + gasH / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill="#216b5d">
                      气 {metrics.gasVol}%
                    </text>
                  )}

                  {/* 孔隙大括号标注 */}
                  <line x1={199} y1={32} x2={205} y2={32} stroke="#cc785c" strokeWidth={1.5} />
                  <line x1={205} y1={32} x2={205} y2={ySolid - 2} stroke="#cc785c" strokeWidth={1.5} />
                  <line x1={199} y1={ySolid - 2} x2={205} y2={ySolid - 2} stroke="#cc785c" strokeWidth={1.5} />
                  <text x={212} y={(30 + ySolid) / 2 + 4} fontSize={11} fontWeight={600} fill="#a9583e">
                    孔隙 {metrics.totalPorosity}%
                  </text>

                  <text x={143} y={215} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="#141413">
                    当前 {preset.name}
                  </text>
                </g>
              );
            })()}

            {/* 讲义理想三相柱 (固50% / 液25% / 气25%) 作为对照 */}
            <g opacity={0.82}>
              <rect x={285} y={195 - 0.5 * 165} width={76} height={0.5 * 165} fill="#a97c5b" />
              <rect x={285} y={195 - 0.75 * 165} width={76} height={0.25 * 165} fill="#4a90c2" />
              <rect x={285} y={30} width={76} height={0.25 * 165} fill="#dcebe7" stroke="#5db8a6" strokeWidth={1} />
              <rect x={285} y={30} width={76} height={165} fill="none" stroke="#6c6a64" strokeWidth={1} strokeDasharray="3,2" />

              <text x={323} y={158} textAnchor="middle" fontSize={11} fill="#ffffff">
                固 50%
              </text>
              <text x={323} y={96} textAnchor="middle" fontSize={11} fill="#ffffff">
                液 25%
              </text>
              <text x={323} y={55} textAnchor="middle" fontSize={11} fill="#216b5d">
                气 25%
              </text>
              <text x={323} y={215} textAnchor="middle" fontSize={12} fill="#6c6a64">
                讲义参考（第二章1 P1）
              </text>
            </g>
          </svg>

          {/* 容重与比重规律卡（第二章2 P1 留白与思考题） */}
          <div
            className="card-soft"
            style={{
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              fontSize: '13px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: 'var(--color-ink)' }}>
                <Scale size={14} style={{ verticalAlign: 'text-bottom', marginRight: '5px' }} />
                课堂留白：土壤容重（{'<'}）土壤比重（密度）
              </strong>
              <span className="badge badge-coral-soft">
                {metrics.bd.toFixed(2)} &lt; {metrics.pd} g/cm³
              </span>
            </div>
            <p style={{ color: 'var(--color-body)', fontSize: '12.5px', lineHeight: 1.55 }}>
              容重含孔隙体积而比重仅计土粒本身，故容重<strong>恒小于</strong>比重（≈2.65 g/cm³）。
              砂土虽然单孔大但孔隙<strong>总容积较小</strong>（总孔度 30–40%），黏土微孔多、总孔度大（45–60%），故常规容重：砂土(1.6) &gt; 壤土(1.3) &gt; 黏土(1.0) &gt; 有机土(0.2)；通常下层压实容重高于表层。
            </p>
            <div style={{ fontSize: '12.5px', color: metrics.gasVol < 8 ? 'var(--color-error-deep)' : 'var(--color-success-deep)', fontWeight: 500 }}>
              通气空隙监测：当前充气孔隙占比 {metrics.gasVol}%{' '}
              {metrics.gasVol < 8
                ? '（低于旱/水田通气阈值 8–10%，根系呼吸将受阻！）'
                : '（满足作物根系呼吸需氧，水田要求总孔度 50–60%、通气孔度 8–10%）'}
            </div>
          </div>
        </div>

        {/* 右侧：土壤水分常数标尺 & 旱地有效水范围 */}
        <div className="card-canvas" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Gauge size={16} color="var(--color-primary)" />
              <h4 style={{ fontSize: '15px', fontWeight: 600 }}>水分常数标尺与旱地有效水范围</h4>
            </div>
            <span className={`badge ${metrics.stageBadgeClass}`}>{metrics.availabilityLabel}</span>
          </div>

          {/* 水平动态水分常数标尺 SVG */}
          <svg viewBox="0 0 540 165" style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}>
            {/* 背景区间色带（y=56, h=28） */}
            {/* 0 -> 吸湿系数 */}
            <rect
              x={20}
              y={56}
              width={(toScalePct(preset.hygroscopic) / 100) * 500}
              height={28}
              fill="#e4c2b8"
              rx={2}
            />
            {/* 吸湿系数 -> 凋萎系数（膜状无效水） */}
            <rect
              x={20 + (toScalePct(preset.hygroscopic) / 100) * 500}
              y={56}
              width={((toScalePct(preset.wilting) - toScalePct(preset.hygroscopic)) / 100) * 500}
              height={28}
              fill="#ecc8a5"
            />
            {/* 凋萎系数 -> 田间持水量（旱地有效水！） */}
            <rect
              x={20 + (toScalePct(preset.wilting) / 100) * 500}
              y={56}
              width={((toScalePct(preset.fieldCapacity) - toScalePct(preset.wilting)) / 100) * 500}
              height={28}
              fill="#84cfa0"
            />
            {/* 田间持水量 -> 饱和含水量（重力水/多余水） */}
            <rect
              x={20 + (toScalePct(preset.fieldCapacity) / 100) * 500}
              y={56}
              width={Math.max(0, ((toScalePct(metrics.saturatedVol) - toScalePct(preset.fieldCapacity)) / 100) * 500)}
              height={28}
              fill="#a2c6e6"
              rx={2}
            />

            {/* 有效水区间高亮双箭头标注（上方） */}
            {(() => {
              const x1 = 20 + (toScalePct(preset.wilting) / 100) * 500;
              const x2 = 20 + (toScalePct(preset.fieldCapacity) / 100) * 500;
              return (
                <g>
                  <line x1={x1} y1={34} x2={x2} y2={34} stroke="#2f7a44" strokeWidth={2} />
                  <line x1={x1} y1={28} x2={x1} y2={56} stroke="#2f7a44" strokeWidth={1.5} />
                  <line x1={x2} y1={28} x2={x2} y2={56} stroke="#2f7a44" strokeWidth={1.5} />
                  <text x={(x1 + x2) / 2} y={24} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="#2f7a44">
                    旱地有效水 {metrics.maxAvailableWater}%（当前占 {metrics.currentAvailableWater}%）
                  </text>
                </g>
              );
            })()}

            {/* 五大水分常数刻度标牌（交错排布防重叠） */}
            {[
              { label: '吸湿系数', val: preset.hygroscopic, yText: 112 },
              { label: '凋萎系数', val: preset.wilting, yText: 130 },
              { label: '田间持水量', val: preset.fieldCapacity, yText: 112 },
              { label: '毛管持水量', val: Math.min(preset.capillaryCapacity, metrics.saturatedVol - 0.5), yText: 130 },
              { label: '饱和含水量', val: metrics.saturatedVol, yText: 112 },
            ].map((mark) => {
              const mx = 20 + (toScalePct(mark.val) / 100) * 500;
              return (
                <g key={mark.label}>
                  <line x1={mx} y1={54} x2={mx} y2={mark.yText - 12} stroke="#3d3d3a" strokeWidth={1} strokeDasharray="2,2" />
                  <circle cx={mx} cy={70} r={3} fill="#141413" />
                  <text x={mx} y={mark.yText} textAnchor="middle" fontSize={10.5} fontWeight={500} fill="#252523">
                    {mark.label}
                  </text>
                  <text x={mx} y={mark.yText + 13} textAnchor="middle" fontSize={10} fill="#6c6a64">
                    {mark.val}%
                  </text>
                </g>
              );
            })}

            {/* 当前含水量指示游标 */}
            {(() => {
              const cx = 20 + (toScalePct(metrics.liquidVol) / 100) * 500;
              return (
                <g>
                  <line x1={cx} y1={46} x2={cx} y2={92} stroke="#c64545" strokeWidth={2.5} />
                  <polygon points={`${cx - 6},46 ${cx + 6},46 ${cx},55`} fill="#c64545" />
                  <rect x={Math.max(4, Math.min(436, cx - 48))} y={89} width={96} height={20} rx={4} fill="#c64545" />
                  <text
                    x={Math.max(4, Math.min(436, cx - 48)) + 48}
                    y={102}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={600}
                    fill="#ffffff"
                  >
                    当前 {metrics.liquidVol}%
                  </text>
                </g>
              );
            })()}
          </svg>

          {/* 当前状态细节卡片 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
              gap: '10px',
            }}
          >
            <div className="card-cream" style={{ padding: '10px 12px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--color-muted)' }}>当前水分形态</div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                {metrics.moistureStage}
              </div>
            </div>
            <div className="card-cream" style={{ padding: '10px 12px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--color-muted)' }}>对应水吸力 vs 根系(1.5 MPa)</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                {metrics.suctionText}
              </div>
            </div>
            <div className="card-cream" style={{ padding: '10px 12px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--color-muted)' }}>相对含水量 / 稳定入渗</div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-ink)', marginTop: '2px' }}>
                占田持 {metrics.relativeToFC}% · 入渗 {preset.infiltrationRate}
              </div>
            </div>
          </div>

          <div style={{ fontSize: '12.5px', color: 'var(--color-muted)', lineHeight: 1.55 }}>
            <strong>记忆考点（第二章3 P8–P9）：</strong>
            毛管持水量（地下毛管上升水最大量）<strong>恒大于</strong>田间持水量（悬着水最大量）；
            有效水下限 = 凋萎系数，上限 = 田间持水量。沙土→黏土有效水最大含量依次为：砂土 9%、轻壤 16%、中壤/重壤/粘土 15%。
          </div>
        </div>
      </div>

      {/* 底部：土水势四分势实时计算仪表盘（深炭褐展窗） */}
      <div className="card-dark" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', color: 'var(--color-on-dark-soft)', fontFamily: 'var(--font-mono)' }}>
              总土水势方程：ψt = ψm（基质势） + ψp（压力势） + ψs（溶质势） + ψg（重力势）
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginTop: '4px' }}>
              <span className="font-display" style={{ fontSize: '26px', color: '#faf9f5' }}>
                ψt = {metrics.psiTotal} kPa
              </span>
              <span style={{ fontSize: '13px', color: '#e8a55a' }}>
                {metrics.isSaturated
                  ? '饱和态：基质势 ψm = 0，存在正静水压力势 ψp > 0'
                  : '非饱和态：压力势 ψp 严格为 0，由负的基质势 ψm 主导'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer', color: '#faf9f5' }}>
              <input
                type="checkbox"
                checked={salinityStress}
                onChange={(e) => setSalinityStress(e.target.checked)}
              />
              模拟盐渍化高溶质浓度（压低 ψs）
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'var(--color-on-dark-soft)' }}>
              <span>位置高程 z:</span>
              <input
                type="range"
                min={-30}
                max={40}
                step={5}
                value={elevationCm}
                onChange={(e) => setElevationCm(Number(e.target.value))}
                style={{ width: '100px', accentColor: '#e8a55a' }}
              />
              <span style={{ fontFamily: 'var(--font-mono)', color: '#faf9f5', minWidth: '52px' }}>
                {elevationCm > 0 ? `+${elevationCm}` : elevationCm} cm
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
            gap: '12px',
          }}
        >
          {[
            {
              name: '基质势 ψm',
              val: `${metrics.psiM} kPa`,
              rule: '参照：自由水（≤ 0）',
              note: metrics.isSaturated ? '已达饱和，ψm 升至最大值 0' : '吸附与毛管力导致势能低于自由水',
              color: '#cc785c',
            },
            {
              name: '压力势 ψp',
              val: `${metrics.psiP > 0 ? `+${metrics.psiP}` : '0'} kPa`,
              rule: '参照：自由水面（≥ 0）',
              note: metrics.isSaturated ? '饱和层静水压力产生正值' : '非饱和土壤中恒为 0',
              color: '#5db8a6',
            },
            {
              name: '溶质势 ψs（渗透势）',
              val: `${metrics.psiS} kPa`,
              rule: '参照：纯水（≤ 0）',
              note: salinityStress ? '高盐降低 ψs，迫使根系吸水困难（生理干旱）' : '正常淡溶液溶质势微弱，仅对半透膜起作用',
              color: '#e8a55a',
            },
            {
              name: '重力势 ψg',
              val: `${metrics.psiG > 0 ? `+${metrics.psiG}` : metrics.psiG} kPa`,
              rule: '参照：参比面（+, 0, -）',
              note: elevationCm > 0 ? '高于参比面为正，随高度增加' : elevationCm === 0 ? '位于参比面处为 0' : '低于参比面为负',
              color: '#5db872',
            },
          ].map((pot) => (
            <div
              key={pot.name}
              style={{
                backgroundColor: 'var(--bg-surface-dark-soft)',
                border: '1px solid var(--border-dark)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#faf9f5' }}>{pot.name}</span>
                <span style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: pot.color }}>
                  {pot.val}
                </span>
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-on-dark-soft)' }}>{pot.rule}</div>
              <div style={{ fontSize: '12px', color: '#d7d3cb', lineHeight: 1.45, marginTop: '2px' }}>{pot.note}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SoilWaterLab;
