import React, { useMemo, useState } from 'react';
import { CheckSquare, Printer, Square } from 'lucide-react';
import { allBlanks, allChapters } from '../data';
import { ChapterId, KnowledgeFormula, KnowledgeTable, UserProgressState } from '../types/soil';
import RichText from './RichText';

export interface PrintSheetViewProps {
  progress: UserProgressState;
}

export const PrintSheetView: React.FC<PrintSheetViewProps> = ({ progress }) => {
  const [selectedChapters, setSelectedChapters] = useState<ChapterId[]>([
    'ch1',
    'ch2',
    'ch3',
    'ch4',
    'ch5',
    'ch6',
  ]);
  const [includeBlanks, setIncludeBlanks] = useState(true);
  const [includeUserNotes, setIncludeUserNotes] = useState(true);
  const [includeRemedial, setIncludeRemedial] = useState(true);
  const [includeFormulas, setIncludeFormulas] = useState(true);
  const [includeTables, setIncludeTables] = useState(true);
  const [includeMistakes, setIncludeMistakes] = useState(true);
  const [onlyUnmasteredBlanks, setOnlyUnmasteredBlanks] = useState(false);

  const toggleChapter = (id: ChapterId) => {
    setSelectedChapters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filteredData = useMemo(() => {
    const chapters = allChapters.filter((ch) => selectedChapters.includes(ch.id));

    const formulas: Array<{ chapterNum: number; kpTitle: string; formula: KnowledgeFormula; ref: string }> =
      [];
    const tables: Array<{ chapterNum: number; kpTitle: string; table: KnowledgeTable; ref: string }> = [];

    for (const ch of chapters) {
      for (const sec of ch.sections) {
        for (const kp of sec.points) {
          if (kp.formula) {
            formulas.push({
              chapterNum: ch.number,
              kpTitle: kp.title,
              formula: kp.formula,
              ref: `${kp.sourcePdf} P${kp.sourcePage}`,
            });
          }
          if (kp.table) {
            tables.push({
              chapterNum: ch.number,
              kpTitle: kp.title,
              table: kp.table,
              ref: `${kp.sourcePdf} P${kp.sourcePage}`,
            });
          }
        }
      }
    }

    const mistakes = Object.values(progress.mistakes)
      .filter((m) => selectedChapters.includes(m.chapterId))
      .sort((a, b) => b.wrongCount - a.wrongCount);

    const userClassNotes = allBlanks
      .filter((b) => b.isUserClassNote && selectedChapters.includes(b.chapterId))
      .sort((a, b) => (a.classNoteIndex ?? 999) - (b.classNoteIndex ?? 999));

    return { chapters, formulas, tables, mistakes, userClassNotes };
  }, [selectedChapters, progress.mistakes]);

  const totalSelectedBlanks = filteredData.chapters.reduce(
    (s, ch) =>
      s +
      ch.blanks.filter((b) =>
        onlyUnmasteredBlanks ? !progress.blankRecords[b.id]?.mastered : true,
      ).length,
    0,
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* 打印控制面板（打印时自动隐藏） */}
      <section className="card-cream no-print mobile-card-pad" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h1 style={{ fontSize: 28 }}>考前 A4 救命小抄生成器</h1>
            <p style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 4 }}>
              按需勾选章节与专题区块，系统自动排版为紧凑 A4 纸面，点击打印即可直接输出纸质小抄或 PDF。
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.print()}
          >
            <Printer size={16} />
            <span>打印 / 导出 A4 PDF</span>
          </button>
        </div>

        {/* 章节勾选 */}
        <div className="scroll-pills" style={{ alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>包含章节：</span>
          {allChapters.map((ch) => {
            const active = selectedChapters.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                className={`tab-pill${active ? ' active' : ''}`}
                style={{
                  border: active
                    ? '1px solid var(--color-primary)'
                    : '1px solid var(--border-hairline)',
                  backgroundColor: active ? 'var(--bg-canvas)' : 'transparent',
                }}
                onClick={() => toggleChapter(ch.id)}
              >
                {active ? <CheckSquare size={14} color="var(--color-primary)" /> : <Square size={14} />}
                <span>第{ch.number}章 · {ch.shortTitle}</span>
              </button>
            );
          })}
        </div>

        {/* 内容区块勾选 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={includeUserNotes}
              onChange={(e) => setIncludeUserNotes(e.target.checked)}
            />
            <span>课堂原版重点 ({filteredData.userClassNotes.length}条)</span>
          </label>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={includeRemedial}
              onChange={(e) => setIncludeRemedial(e.target.checked)}
            />
            <span>期中薄弱点速查</span>
          </label>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={includeBlanks}
              onChange={(e) => setIncludeBlanks(e.target.checked)}
            />
            <span>课堂留白重点 ({totalSelectedBlanks}条)</span>
          </label>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={onlyUnmasteredBlanks}
              onChange={(e) => setOnlyUnmasteredBlanks(e.target.checked)}
            />
            <span>仅导未掌握留白</span>
          </label>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={includeFormulas}
              onChange={(e) => setIncludeFormulas(e.target.checked)}
            />
            <span>核心公式速查 ({filteredData.formulas.length}个)</span>
          </label>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={includeTables}
              onChange={(e) => setIncludeTables(e.target.checked)}
            />
            <span>高频对比表 ({filteredData.tables.length}张)</span>
          </label>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={includeMistakes}
              onChange={(e) => setIncludeMistakes(e.target.checked)}
            />
            <span>个人薄弱错题 ({filteredData.mistakes.length}道)</span>
          </label>
        </div>
      </section>

      {/* A4 纸质小抄主体 */}
      <article
        className="card-canvas print-sheet-page mobile-card-pad"
        style={{
          padding: '28px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <header
          style={{
            borderBottom: '2px solid var(--color-ink)',
            paddingBottom: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ fontSize: 22 }}>2026 基础土壤学期末复习 · 考前核心小抄</h2>
            <div style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 4 }}>
              涵盖章节：
              {filteredData.chapters.map((c) => `第${c.number}章(${c.shortTitle})`).join(' · ') || '未选择章节'}
            </div>
          </div>
          <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>
            生成日期：{new Date().toLocaleDateString('zh-CN')}
          </div>
        </header>

        {/* 零、课堂原版重点速览 & 期中薄弱点急救速查 */}
        {includeUserNotes && filteredData.userClassNotes.length > 0 && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3
              style={{
                fontSize: 16,
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              ⭐ 课堂原版重点 {filteredData.userClassNotes.length} 条速览
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: 8,
              }}
            >
              {filteredData.userClassNotes.map((b) => (
                <div
                  key={b.id}
                  className="print-card"
                  style={{
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px 10px',
                    backgroundColor: 'var(--bg-surface-soft)',
                    fontSize: 12,
                    lineHeight: 1.5,
                  }}
                >
                  <span
                    style={{
                      fontWeight: 700,
                      color: 'var(--color-primary-active)',
                      marginRight: 6,
                    }}
                  >
                    #{b.classNoteIndex ?? '-'}
                  </span>
                  <span style={{ color: 'var(--color-ink)' }}>
                    {b.teacherNote || b.standardAnswer.replace(/\*\*/g, '')}
                  </span>
                  <span style={{ color: 'var(--color-muted)', fontSize: 11, marginLeft: 6 }}>
                    ({b.sourcePdf.replace(/\.pdf$/i, '')} P{b.sourcePage})
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {includeRemedial && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3
              style={{
                fontSize: 16,
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              🩺 期中薄弱点速查（胶体双电层 · 高岭石 vs 蒙脱石 · 成土过程迁移）
            </h3>

            <div
              className="print-card"
              style={{
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 12px',
                fontSize: 12,
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                1. 土壤胶体双电层四层构造（由内到外）
              </div>
              <div>
                <strong>① 胶核</strong>（粒径 &lt; 2μm 核心微粒） →{' '}
                <strong>② 决定电位离子层</strong>（紧密附着并决定胶粒表面电性） →{' '}
                <strong>③ 补偿离子层·内圈（非活性层/紧密层）</strong>（静电紧吸，不随水自由移动） →{' '}
                <strong>④ 补偿离子层·外圈（扩散层）</strong>（离子可自由交换，厚度越厚胶体越分散，越薄越易凝聚） →{' '}
                <strong>⑤ 本体溶液</strong>（电中性游离溶液）
              </div>
            </div>

            <div className="print-card soil-table-wrap">
              <table className="soil-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>对比维度</th>
                    <th>高岭石（1:1 型）</th>
                    <th>蒙脱石（2:1 型）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>晶层联结与间距</td>
                    <td>氢键联结，晶格间距固定约 0.72 nm，不膨胀</td>
                    <td>分子间力联结（弱），间距 0.96–2.14 nm，强胀缩</td>
                  </tr>
                  <tr>
                    <td>同晶置换与表面积</td>
                    <td>极少同晶置换；比表面积 5–20 m²/g</td>
                    <td>强同晶置换（电荷多）；比表面积 600–800 m²/g</td>
                  </tr>
                  <tr>
                    <td>CEC 与典型分布</td>
                    <td>CEC 低（5–15 cmol(+)/kg）；我国南方红黄壤多见</td>
                    <td>CEC 高（80–100 cmol(+)/kg）；北方、黑土/膨润土多见</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="print-card soil-table-wrap">
              <table className="soil-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>第 5 章成土过程</th>
                    <th>对应物质迁移类型</th>
                    <th>速记关键</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>有机质积累过程</td>
                    <td>5. 生物迁移</td>
                    <td>生物吸收富集表层养分</td>
                  </tr>
                  <tr>
                    <td>盐渍化过程</td>
                    <td>1. 溶迁（上行）</td>
                    <td>易溶盐随地下水蒸发上升积聚</td>
                  </tr>
                  <tr>
                    <td>淋溶-淀积过程</td>
                    <td>1. 溶迁（下行）</td>
                    <td>盐基离子与碳酸盐随水向下淋移</td>
                  </tr>
                  <tr>
                    <td>淀积粘化过程</td>
                    <td>4. 悬迁</td>
                    <td>粘粒以悬浮状态随水下移淀积</td>
                  </tr>
                  <tr>
                    <td>白浆化过程</td>
                    <td>2. 还原迁移</td>
                    <td>滞水还原使铁锰（Fe、Mn）低价随水迁走</td>
                  </tr>
                  <tr>
                    <td>灰化过程</td>
                    <td>3. 螯迁</td>
                    <td>有机酸螯合金属离子（Fe、Al 等）向下迁移</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 一、课堂留白重点补全与课堂手记 */}
        {includeBlanks && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3
              style={{
                fontSize: 16,
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              一、课堂留白重点补全与考场关键词（共 {totalSelectedBlanks} 条）
            </h3>
            {filteredData.chapters.map((ch) => {
              const blanks = ch.blanks.filter((b) =>
                onlyUnmasteredBlanks ? !progress.blankRecords[b.id]?.mastered : true,
              );
              if (blanks.length === 0) return null;

              return (
                <div key={ch.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--color-primary-active)',
                      marginTop: 4,
                    }}
                  >
                    第 {ch.number} 章 · {ch.title}
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                      gap: 10,
                    }}
                  >
                    {blanks.map((b, idx) => {
                      const rec = progress.blankRecords[b.id];
                      return (
                        <div
                          key={b.id}
                          className="print-card"
                          style={{
                            border: '1px solid var(--border-hairline)',
                            borderRadius: 'var(--radius-md)',
                            padding: '10px 12px',
                            backgroundColor: 'var(--bg-canvas)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: 12,
                            }}
                          >
                            <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>
                              {idx + 1}. {b.prompt}
                            </span>
                            <span style={{ color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                              P{b.sourcePage}
                            </span>
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--color-body)' }}>
                            <RichText text={b.standardAnswer} />
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--color-muted)' }}>
                            采分关键词：{b.keywords.join(' / ')}
                            {b.examTip ? ` ｜ 提示：${b.examTip}` : ''}
                          </div>
                          {rec?.note && (
                            <div
                              style={{
                                fontSize: 12,
                                padding: '5px 8px',
                                backgroundColor: 'var(--bg-surface-soft)',
                                borderRadius: 'var(--radius-xs)',
                                color: 'var(--color-body-strong)',
                              }}
                            >
                              我的课堂手记：{rec.note}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* 二、核心物理化学公式 */}
        {includeFormulas && filteredData.formulas.length > 0 && (
          <section className="print-section-break" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3
              style={{
                fontSize: 16,
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              二、核心计算公式与典型常数（共 {filteredData.formulas.length} 个）
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: 10,
              }}
            >
              {filteredData.formulas.map((item, idx) => (
                <div
                  key={idx}
                  className="formula-panel print-card"
                  style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ fontWeight: 600 }}>
                      第{item.chapterNum}章 · {item.formula.name}
                    </span>
                    <span style={{ opacity: 0.75 }}>{item.ref}</span>
                  </div>
                  <div className="formula-expr" style={{ margin: '4px 0', fontSize: 13 }}>
                    {item.formula.expression}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>
                    含义：<RichText text={item.formula.meaning} />
                  </div>
                  {item.formula.typicalValues && (
                    <div style={{ fontSize: 11, opacity: 0.8 }}>
                      典型值：<RichText text={item.formula.typicalValues} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 三、高频对比表 */}
        {includeTables && filteredData.tables.length > 0 && (
          <section className="print-section-break" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3
              style={{
                fontSize: 16,
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              三、高频对比与分级汇总表（共 {filteredData.tables.length} 张）
            </h3>
            {filteredData.tables.map((item, idx) => (
              <div
                key={idx}
                className="print-card"
                style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                  <span>
                    第{item.chapterNum}章 · {item.table.title}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--color-muted)' }}>
                    {item.ref}
                  </span>
                </div>
                <div className="soil-table-wrap">
                  <table className="soil-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        {item.table.headers.map((h, hIdx) => (
                          <th key={hIdx}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {item.table.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx}>
                              <RichText text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {item.table.note && (
                  <div style={{ fontSize: 11, color: 'var(--color-muted)' }}>
                    注：<RichText text={item.table.note} />
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {/* 四、个人错题警示清单 */}
        {includeMistakes && (
          <section className="print-section-break" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3
              style={{
                fontSize: 16,
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              四、个人薄弱错题清单（共 {filteredData.mistakes.length} 题）
            </h3>
            {filteredData.mistakes.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--color-muted)' }}>
                当前所选章节暂无未攻克的错题记录，考前可通过“考前闪电战”或“仿真考场”持续自查。
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {filteredData.mistakes.map((m, idx) => (
                  <div
                    key={m.questionId}
                    className="print-card"
                    style={{
                      border: '1px solid var(--border-hairline)',
                      borderRadius: 'var(--radius-md)',
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {idx + 1}. （错 {m.wrongCount} 次）<RichText text={m.stem} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-error-deep)' }}>
                      曾误答：{m.yourAnswer || '未作答'} ｜ 正解：<RichText text={m.correctAnswer} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-body)' }}>
                      解析：<RichText text={m.explanation} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </article>
    </div>
  );
};

export default PrintSheetView;
