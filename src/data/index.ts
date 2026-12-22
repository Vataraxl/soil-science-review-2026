import { ChapterData, ChapterId, ClassroomBlank, FlashcardItem } from '../types/soil';
import { ch1Data } from './ch1';
import { ch2Data } from './ch2';
import { ch3Data } from './ch3';
import { ch4Data } from './ch4';
import { ch5Data } from './ch5';
import { ch6Data } from './ch6';
import { compareDrills, numberDrills } from './drills';
import { examPapers } from './exams';
import { pastMockPapers } from './pastMocks';

export {
  ch1Data,
  ch2Data,
  ch3Data,
  ch4Data,
  ch5Data,
  ch6Data,
  numberDrills,
  compareDrills,
  examPapers,
  pastMockPapers,
};

export const allChapters: ChapterData[] = [
  ch1Data,
  ch2Data,
  ch3Data,
  ch4Data,
  ch5Data,
  ch6Data,
];

export const chapterMap: Record<ChapterId, ChapterData> = {
  ch1: ch1Data,
  ch2: ch2Data,
  ch3: ch3Data,
  ch4: ch4Data,
  ch5: ch5Data,
  ch6: ch6Data,
};

export const allBlanks: ClassroomBlank[] = allChapters.flatMap((ch) => ch.blanks);

export const allFlashcards: FlashcardItem[] = allChapters.flatMap((ch) => ch.flashcards);
