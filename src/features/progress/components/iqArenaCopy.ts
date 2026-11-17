import type { Language } from '@/types/common';

export interface IqArenaLocalizedCopy {
  title: string;
  subtitle: string;
  speedMathTitle: string;
  speedMathSub: string;
  timeAttackLabel: string;
  timeAttackLimitBadge: string;
  timeAttackDesc: string;
  startTimeAttackBtn: string;
  endlessSurvivalLabel: string;
  endlessSurvivalLimitBadge: string;
  endlessSurvivalDesc: string;
  startEndlessSurvivalBtn: string;
  selectTopicsHeading: string;
  resetTopicsBtn: string;
  answerFormatLabel: string;
  numericInputLabel: string;
  mcqInputLabel: string;
  selectAtLeastOneTopicWarning: string;
  moreGamesHeading: string;
  patternForgeTitle: string;
  patternForgeDesc: string;
  gridRecallTitle: string;
  gridRecallDesc: string;
  wordHuntTitle: string;
  wordHuntDesc: string;
  playGameBtn: string;
  myBestSectionTitle: string;
  myBestSectionSub: string;
  noRecordYet: string;
  recordTimeAttackTitle: string;
  recordEndlessTitle: string;
  recordPatternForgeTitle: string;
  recordGridRecallTitle: string;
  recordWordHuntTitle: string;
  bestScoreLabel: string;
  bestStreakLabel: string;
  bestRoundLabel: string;
  bestLevelLabel: string;
  bestAccuracyLabel: string;
  newPersonalBestBadge: string;
  personalBestMatchedOrKept: string;
  playAgainBtn: string;
  changeTopicsBtn: string;
  switchModeBtn: string;
  backToArenaBtn: string;
  exitGameBtn: string;
  restartGameBtn: string;
  submitAnswerBtn: string;
  clearInputBtn: string;
  stageLabel: string;
  streakLabel: string;
  scoreLabel: string;
  accuracyLabel: string;
  roundLabel: string;
  levelLabel: string;
  wordsFoundLabel: string;
  memorizeGridMsg: string;
  recallGridMsg: string;
  selectRemainingCellsMsg: string;
  wordHuntInstructionMsg: string;
  nextLevelBtn: string;
  finishRunBtn: string;
  correctFeedback: string;
  wrongFeedback: string;
  explanationHeading: string;
}

const EN_COPY: IqArenaLocalizedCopy = {
  title: 'IQ Arena',
  subtitle: 'Challenge your mind. Beat your best.',
  speedMathTitle: 'Speed Math Sprint',
  speedMathSub: 'Fast calculations. Sharper thinking.',
  timeAttackLabel: 'Time Attack',
  timeAttackLimitBadge: 'Time limit: 02:00',
  timeAttackDesc: 'Answer as many questions as you can in 2 minutes.',
  startTimeAttackBtn: 'Start Time Attack',
  endlessSurvivalLabel: 'Endless Survival',
  endlessSurvivalLimitBadge: 'No timer',
  endlessSurvivalDesc: 'Keep going. One wrong answer ends your run.',
  startEndlessSurvivalBtn: 'Start Endless Survival',
  selectTopicsHeading: 'Topics',
  resetTopicsBtn: 'Reset all 10 topics',
  answerFormatLabel: 'Answer Format',
  numericInputLabel: 'Numeric Input',
  mcqInputLabel: 'Multiple Choice (4)',
  selectAtLeastOneTopicWarning: 'Select at least one topic to start.',
  moreGamesHeading: 'More Games',
  patternForgeTitle: 'Pattern Forge',
  patternForgeDesc: 'Find the rule. Complete the pattern.',
  gridRecallTitle: 'Grid Recall',
  gridRecallDesc: 'Memorize the grid. Recreate the pattern.',
  wordHuntTitle: 'Word Hunt',
  wordHuntDesc: 'Spot hidden words. Race through the grid.',
  playGameBtn: 'Play',
  myBestSectionTitle: 'My Best Records',
  myBestSectionSub: 'Your personal bests in IQ Arena.',
  noRecordYet: 'No record yet.',
  recordTimeAttackTitle: 'Speed Math: Time Attack',
  recordEndlessTitle: 'Speed Math: Endless Survival',
  recordPatternForgeTitle: 'Pattern Forge',
  recordGridRecallTitle: 'Grid Recall',
  recordWordHuntTitle: 'Word Hunt',
  bestScoreLabel: 'Best Score',
  bestStreakLabel: 'Best Streak',
  bestRoundLabel: 'Highest Round',
  bestLevelLabel: 'Highest Level',
  bestAccuracyLabel: 'Accuracy',
  newPersonalBestBadge: 'New Personal Best!',
  personalBestMatchedOrKept: 'Personal Best Preserved',
  playAgainBtn: 'Play Again',
  changeTopicsBtn: 'Customize Topics',
  switchModeBtn: 'Switch Mode',
  backToArenaBtn: 'Back to IQ Arena',
  exitGameBtn: 'Exit',
  restartGameBtn: 'Restart',
  submitAnswerBtn: 'Submit',
  clearInputBtn: 'Clear',
  stageLabel: 'Stage',
  streakLabel: 'Streak',
  scoreLabel: 'Score',
  accuracyLabel: 'Accuracy',
  roundLabel: 'Round',
  levelLabel: 'Level',
  wordsFoundLabel: 'Words Found',
  memorizeGridMsg: 'Memorize the highlighted cells...',
  recallGridMsg: 'Recreate the highlighted pattern!',
  selectRemainingCellsMsg: 'cells left',
  wordHuntInstructionMsg:
    'Drag across connected letters or tap the first and last letter of a word.',
  nextLevelBtn: 'Next Level',
  finishRunBtn: 'Save & Finish',
  correctFeedback: 'Correct!',
  wrongFeedback: 'Run Ended',
  explanationHeading: 'Solution & Rule',
};

const HI_COPY: IqArenaLocalizedCopy = {
  title: 'IQ Arena',
  subtitle: 'दिमाग को चुनौती दें। अपना सर्वश्रेष्ठ रिकॉर्ड तोड़ें।',
  speedMathTitle: 'Speed Math Sprint',
  speedMathSub: 'तेज़ गणना। प्रखर सोच।',
  timeAttackLabel: 'Time Attack',
  timeAttackLimitBadge: 'समय सीमा: 02:00',
  timeAttackDesc: '2 मिनट में जितने हो सकें उतने प्रश्नों के उत्तर दें।',
  startTimeAttackBtn: 'Time Attack शुरू करें',
  endlessSurvivalLabel: 'Endless Survival',
  endlessSurvivalLimitBadge: 'कोई टाइमर नहीं',
  endlessSurvivalDesc: 'लगातार आगे बढ़ें। एक गलत उत्तर पर खेल समाप्त होगा।',
  startEndlessSurvivalBtn: 'Endless Survival शुरू करें',
  selectTopicsHeading: 'विषय (Topics)',
  resetTopicsBtn: 'सभी 10 विषय रीसेट करें',
  answerFormatLabel: 'उत्तर प्रारूप',
  numericInputLabel: 'Numeric Input',
  mcqInputLabel: 'Multiple Choice (4)',
  selectAtLeastOneTopicWarning: 'शुरू करने के लिए कम से कम एक विषय चुनें।',
  moreGamesHeading: 'More Games',
  patternForgeTitle: 'Pattern Forge',
  patternForgeDesc: 'नियम पहचानें। पैटर्न पूरा करें।',
  gridRecallTitle: 'Grid Recall',
  gridRecallDesc: 'ग्रिड याद रखें। पैटर्न फिर से बनाएँ।',
  wordHuntTitle: 'Word Hunt',
  wordHuntDesc: 'छिपे हुए शब्द खोजें। ग्रिड में तेज़ी से आगे बढ़ें।',
  playGameBtn: 'खेलें',
  myBestSectionTitle: 'My Best Records',
  myBestSectionSub: 'IQ Arena में आपके व्यक्तिगत सर्वश्रेष्ठ रिकॉर्ड।',
  noRecordYet: 'No record yet.',
  recordTimeAttackTitle: 'Speed Math: Time Attack',
  recordEndlessTitle: 'Speed Math: Endless Survival',
  recordPatternForgeTitle: 'Pattern Forge',
  recordGridRecallTitle: 'Grid Recall',
  recordWordHuntTitle: 'Word Hunt',
  bestScoreLabel: 'सर्वश्रेष्ठ स्कोर',
  bestStreakLabel: 'सर्वश्रेष्ठ स्ट्रीक',
  bestRoundLabel: 'उच्चतम राउंड',
  bestLevelLabel: 'उच्चतम लेवल',
  bestAccuracyLabel: 'सटीकता',
  newPersonalBestBadge: 'नया व्यक्तिगत सर्वश्रेष्ठ रिकॉर्ड!',
  personalBestMatchedOrKept: 'सर्वश्रेष्ठ रिकॉर्ड सुरक्षित',
  playAgainBtn: 'फिर से खेलें',
  changeTopicsBtn: 'विषय बदलें',
  switchModeBtn: 'मोड बदलें',
  backToArenaBtn: 'IQ Arena पर लौटें',
  exitGameBtn: 'बाहर निकलें',
  restartGameBtn: 'पुनः आरंभ करें',
  submitAnswerBtn: 'जमा करें',
  clearInputBtn: 'साफ़ करें',
  stageLabel: 'स्तर',
  streakLabel: 'स्ट्रीक',
  scoreLabel: 'स्कोर',
  accuracyLabel: 'सटीकता',
  roundLabel: 'राउंड',
  levelLabel: 'लेवल',
  wordsFoundLabel: 'मिले शब्द',
  memorizeGridMsg: 'चमकते हुए सेल्स को याद रखें...',
  recallGridMsg: 'पैटर्न को फिर से बनाएँ!',
  selectRemainingCellsMsg: 'सेल्स बाकी',
  wordHuntInstructionMsg:
    'जुड़े हुए अक्षरों पर ड्रैग करें या शब्द के पहले और अंतिम अक्षर को टैप करें।',
  nextLevelBtn: 'अगला लेवल',
  finishRunBtn: 'सेव और समाप्त करें',
  correctFeedback: 'सही!',
  wrongFeedback: 'खेल समाप्त',
  explanationHeading: 'हल और नियम',
};

const HINGLISH_COPY: IqArenaLocalizedCopy = {
  ...EN_COPY,
  subtitle: 'Challenge your mind. Beat your best.',
  speedMathSub: 'Fast calculations. Sharper thinking.',
};

export function getIqArenaCopy(language: Language): IqArenaLocalizedCopy {
  if (language === 'hi') return HI_COPY;
  if (language === 'hinglish') return HINGLISH_COPY;
  return EN_COPY;
}
