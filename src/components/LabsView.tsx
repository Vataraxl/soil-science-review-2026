import React, { useEffect, useState } from 'react';
import { Atom, Compass, Droplets, FlaskConical, Sprout } from 'lucide-react';
import { TextureTriangleLab } from './labs/TextureTriangleLab';
import { SoilWaterLab } from './labs/SoilWaterLab';
import { ColloidBufferLab } from './labs/ColloidBufferLab';
import { NitrogenZonalityLab } from './labs/NitrogenZonalityLab';

export type LabTabKey = 'texture' | 'water' | 'colloid' | 'nitrogen';

export interface LabsViewProps {
  initialLab?: LabTabKey;
}

const LAB_ITEMS: {
  id: LabTabKey;
  title: string;
  subtitle: string;
  chapterBadge: string;
  icon: React.FC<{ size?: number }>;
}[] = [
  {
    id: 'texture',
    title: '国际制质地三角图',
    subtitle: 'ISSS 12级分区实时判定 · 三元联动',
    chapterBadge: '第二章1',
    icon: Compass,
  },
  {
    id: 'water',
    title: '水分常数与土水势',
    subtitle: '三相体积 · 旱地有效水 · 四分势',
    chapterBadge: '第二章2–3',
    icon: Droplets,
  },
  {
    id: 'colloid',
    title: '胶体电荷与缓冲性',
    subtitle: '1:1 vs 2:1 晶层 · pH电荷 · 凝聚序',
    chapterBadge: '第三章',
    icon: Atom,
  },
  {
    id: 'nitrogen',
    title: 'C/N 氮转化与地带性',
    subtitle: '25:1 临界 · Eh 路径 · 双地带性默写',
    chapterBadge: '第四/五章',
    icon: Sprout,
  },
];

export const LabsView: React.FC<LabsViewProps> = ({ initialLab = 'texture' }) => {
  const [activeLab, setActiveLab] = useState<LabTabKey>(initialLab);

  useEffect(() => {
    if (initialLab) {
      setActiveLab(initialLab);
    }
  }, [initialLab]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 页面抬头与实验台说明 */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <FlaskConical size={22} color="var(--color-primary)" />
            <h1 className="font-display" style={{ fontSize: 'clamp(22px, 5vw, 28px)', lineHeight: 1.2 }}>
              土壤学交互实验室
            </h1>
            <span className="badge badge-coral-soft">四大动态沙盒</span>
          </div>
          <p style={{ fontSize: '14px', color: 'var(--color-muted)', marginTop: '6px' }}>
            围绕 2026 讲义核心计算与图表难点打造：支持实时参数联动、矢量图解与互动排序默写闯关。
          </p>
        </div>
      </div>

      {/* 4 大实验室切换选项卡 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))',
          gap: '10px',
        }}
      >
        {LAB_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeLab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveLab(item.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '6px',
                padding: '14px 16px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: isActive ? 'var(--bg-surface-dark)' : 'var(--bg-canvas)',
                color: isActive ? 'var(--color-on-dark)' : 'var(--color-ink)',
                border: `1.5px solid ${isActive ? 'var(--bg-surface-dark)' : 'var(--border-hairline)'}`,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all var(--transition-fast)',
              }}
            >
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isActive ? 'rgba(204, 120, 92, 0.22)' : 'var(--bg-surface-card)',
                    color: isActive ? '#e8a55a' : 'var(--color-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={17} />
                </div>
                <span
                  className={isActive ? 'badge badge-coral' : 'badge badge-cream'}
                  style={{ fontSize: '11px' }}
                >
                  {item.chapterBadge}
                </span>
              </div>
              <div style={{ fontSize: '15px', fontWeight: 600, marginTop: '2px' }}>{item.title}</div>
              <div
                style={{
                  fontSize: '12px',
                  color: isActive ? 'var(--color-on-dark-soft)' : 'var(--color-muted)',
                  lineHeight: 1.4,
                }}
              >
                {item.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* 实验室主体工作区 */}
      <div>
        {activeLab === 'texture' && <TextureTriangleLab />}
        {activeLab === 'water' && <SoilWaterLab />}
        {activeLab === 'colloid' && <ColloidBufferLab />}
        {activeLab === 'nitrogen' && <NitrogenZonalityLab />}
      </div>
    </div>
  );
};

export default LabsView;
