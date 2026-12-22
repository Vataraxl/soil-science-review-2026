import React, { useCallback, useState } from 'react';
import { AtlasView } from './components/AtlasView';
import { BlanksStudioView } from './components/BlanksStudioView';
import { DashboardView } from './components/DashboardView';
import { DrillsView } from './components/DrillsView';
import { ExamView } from './components/ExamView';
import { FlashcardsView } from './components/FlashcardsView';
import { LabsView, LabTabKey } from './components/LabsView';
import { Layout } from './components/Layout';
import { MistakesView } from './components/MistakesView';
import { PrintSheetView } from './components/PrintSheetView';
import {
  ChapterId,
  ExamAttemptRecord,
  MistakeRecord,
  TabId,
  UserProgressState,
} from './types/soil';
import { clearProgress, loadProgress, saveProgress } from './utils/storage';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const App: React.FC = () => {
  const [progress, setProgress] = useState<UserProgressState>(() => loadProgress());
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [atlasChapterId, setAtlasChapterId] = useState<ChapterId | undefined>(undefined);
  const [atlasSearch, setAtlasSearch] = useState<string>('');
  const [atlasVisitSeq, setAtlasVisitSeq] = useState<number>(0);
  const [targetBlankId, setTargetBlankId] = useState<string | undefined>(undefined);
  const [onlyUserNotes, setOnlyUserNotes] = useState<boolean>(false);
  const [blankVisitSeq, setBlankVisitSeq] = useState<number>(0);
  const [targetLab, setTargetLab] = useState<LabTabKey>('texture');
  const [labVisitSeq, setLabVisitSeq] = useState<number>(0);

  const updateProgress = useCallback(
    (updater: (prev: UserProgressState) => UserProgressState) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    [],
  );

  // 统一页面跳转调度
  const handleNavigate = useCallback(
    (
      tab: TabId,
      opts?: {
        chapterId?: ChapterId;
        search?: string;
        blankId?: string;
        onlyUserNotes?: boolean;
        lab?: LabTabKey;
      },
    ) => {
      if (tab === 'atlas') {
        setAtlasChapterId(opts?.chapterId);
        setAtlasSearch(opts?.search ?? '');
        setAtlasVisitSeq((n) => n + 1);
      }

      if (tab === 'blanks') {
        setTargetBlankId(opts?.blankId);
        setOnlyUserNotes(Boolean(opts?.onlyUserNotes));
        setBlankVisitSeq((n) => n + 1);
      }

      if (tab === 'labs' && opts?.lab) {
        setTargetLab(opts.lab);
        setLabVisitSeq((n) => n + 1);
      }

      setActiveTab(tab);

      if (!(tab === 'blanks' && opts?.blankId)) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [],
  );

  const handleSearchSubmit = useCallback(
    (keyword: string) => {
      setAtlasChapterId(undefined);
      setAtlasSearch(keyword);
      setAtlasVisitSeq((n) => n + 1);
      setActiveTab('atlas');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  const handleToggleMastered = useCallback(
    (kpId: string) => {
      updateProgress((prev) => {
        const exists = prev.masteredKpIds.includes(kpId);
        return {
          ...prev,
          masteredKpIds: exists
            ? prev.masteredKpIds.filter((id) => id !== kpId)
            : [...prev.masteredKpIds, kpId],
        };
      });
    },
    [updateProgress],
  );

  const handleSaveBlankNote = useCallback(
    (blankId: string, note: string) => {
      updateProgress((prev) => ({
        ...prev,
        blankRecords: {
          ...prev.blankRecords,
          [blankId]: {
            ...prev.blankRecords[blankId],
            note,
          },
        },
      }));
    },
    [updateProgress],
  );

  const handleToggleBlankMastered = useCallback(
    (blankId: string, mastered: boolean) => {
      updateProgress((prev) => ({
        ...prev,
        blankRecords: {
          ...prev.blankRecords,
          [blankId]: {
            ...prev.blankRecords[blankId],
            mastered,
          },
        },
      }));
    },
    [updateProgress],
  );

  const handleRecordBlankPractice = useCallback(
    (blankId: string, scorePct: number) => {
      updateProgress((prev) => {
        const old = prev.blankRecords[blankId];
        const bestScorePct =
          old?.bestScorePct !== undefined ? Math.max(old.bestScorePct, scorePct) : scorePct;
        return {
          ...prev,
          blankRecords: {
            ...prev.blankRecords,
            [blankId]: {
              ...old,
              bestScorePct,
              lastPracticedAt: Date.now(),
            },
          },
        };
      });
    },
    [updateProgress],
  );

  // SM-2 记忆调度评分更新
  const handleRateCard = useCallback(
    (cardId: string, quality: 1 | 2 | 3 | 4) => {
      updateProgress((prev) => {
        const now = Date.now();
        const old = prev.sm2[cardId] ?? {
          interval: 0,
          ease: 2.5,
          reps: 0,
          nextReview: now,
        };

        let reps = old.reps;
        let interval = old.interval;
        let ease = old.ease;
        let nextReview = now;

        if (quality === 1) {
          reps = 0;
          interval = 0;
          ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
          nextReview = now;
        } else if (quality === 2) {
          reps = Math.max(1, reps);
          interval = 1;
          ease = Math.max(1.3, Number((ease - 0.14).toFixed(2)));
          nextReview = now + 0.5 * ONE_DAY_MS;
        } else if (quality === 3) {
          reps += 1;
          interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(1, Math.round(interval * ease));
          nextReview = now + interval * ONE_DAY_MS;
        } else {
          reps += 1;
          interval =
            reps === 1 ? 3 : reps === 2 ? 6 : Math.max(2, Math.round(interval * ease * 1.3));
          ease = Math.min(2.8, Number((ease + 0.1).toFixed(2)));
          nextReview = now + interval * ONE_DAY_MS;
        }

        return {
          ...prev,
          sm2: {
            ...prev.sm2,
            [cardId]: {
              interval,
              ease,
              reps,
              nextReview,
              lastRatedAt: now,
            },
          },
        };
      });
    },
    [updateProgress],
  );

  const handleRecordMistake = useCallback(
    (item: Omit<MistakeRecord, 'wrongCount' | 'lastWrongAt'>) => {
      updateProgress((prev) => {
        const existing = prev.mistakes[item.questionId];
        return {
          ...prev,
          mistakes: {
            ...prev.mistakes,
            [item.questionId]: {
              ...item,
              wrongCount: (existing?.wrongCount ?? 0) + 1,
              lastWrongAt: Date.now(),
            },
          },
        };
      });
    },
    [updateProgress],
  );

  const handleSubmitExam = useCallback(
    (
      attempt: ExamAttemptRecord,
      newMistakes: Omit<MistakeRecord, 'wrongCount' | 'lastWrongAt'>[],
    ) => {
      updateProgress((prev) => {
        const updatedMistakes = { ...prev.mistakes };
        const now = Date.now();
        for (const item of newMistakes) {
          const existing = updatedMistakes[item.questionId];
          updatedMistakes[item.questionId] = {
            ...item,
            wrongCount: (existing?.wrongCount ?? 0) + 1,
            lastWrongAt: now,
          };
        }

        return {
          ...prev,
          examHistory: [...prev.examHistory, attempt],
          mistakes: updatedMistakes,
        };
      });
    },
    [updateProgress],
  );

  const handleResolveMistake = useCallback(
    (questionId: string) => {
      updateProgress((prev) => {
        const nextMistakes = { ...prev.mistakes };
        delete nextMistakes[questionId];
        return {
          ...prev,
          mistakes: nextMistakes,
        };
      });
    },
    [updateProgress],
  );

  const handleIncrementMistake = useCallback(
    (questionId: string) => {
      updateProgress((prev) => {
        const existing = prev.mistakes[questionId];
        if (!existing) return prev;
        return {
          ...prev,
          mistakes: {
            ...prev.mistakes,
            [questionId]: {
              ...existing,
              wrongCount: existing.wrongCount + 1,
              lastWrongAt: Date.now(),
            },
          },
        };
      });
    },
    [updateProgress],
  );

  const handleImportProgress = useCallback((next: UserProgressState) => {
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleResetProgress = useCallback(() => {
    const empty = clearProgress();
    setProgress(empty);
  }, []);

  return (
    <Layout
      activeTab={activeTab}
      activeChapterId={atlasChapterId}
      searchQuery={atlasSearch}
      progress={progress}
      onSelectTab={handleNavigate}
      onSearchSubmit={handleSearchSubmit}
      onImportProgress={handleImportProgress}
      onResetProgress={handleResetProgress}
    >
      {activeTab === 'dashboard' && (
        <DashboardView progress={progress} onNavigate={handleNavigate} />
      )}

      {activeTab === 'atlas' && (
        <AtlasView
          key={`atlas-${atlasVisitSeq}`}
          progress={progress}
          initialChapterId={atlasChapterId}
          initialSearch={atlasSearch}
          onToggleMastered={handleToggleMastered}
          onJumpToBlank={(blankId) => handleNavigate('blanks', { blankId })}
        />
      )}

      {activeTab === 'blanks' && (
        <BlanksStudioView
          key={`blanks-${blankVisitSeq}`}
          progress={progress}
          initialBlankId={targetBlankId}
          initialOnlyUserNotes={onlyUserNotes}
          onSaveBlankNote={handleSaveBlankNote}
          onToggleBlankMastered={handleToggleBlankMastered}
          onRecordBlankPractice={handleRecordBlankPractice}
        />
      )}

      {activeTab === 'labs' && <LabsView key={`labs-${labVisitSeq}`} initialLab={targetLab} />}

      {activeTab === 'flashcards' && (
        <FlashcardsView progress={progress} onRateCard={handleRateCard} />
      )}

      {activeTab === 'drills' && (
        <DrillsView progress={progress} onRecordMistake={handleRecordMistake} />
      )}

      {activeTab === 'exam' && (
        <ExamView
          progress={progress}
          onSubmitExam={handleSubmitExam}
          onRecordMistake={handleRecordMistake}
        />
      )}

      {activeTab === 'mistakes' && (
        <MistakesView
          progress={progress}
          onResolveMistake={handleResolveMistake}
          onIncrementMistake={handleIncrementMistake}
        />
      )}

      {activeTab === 'print' && <PrintSheetView progress={progress} />}
    </Layout>
  );
};

export default App;
