/**
 * DATA.JS - Word Tetris
 * =======================
 * Nội dung Gap-fill activity (Verbs & Adjectives).
 * 12 câu điền từ, mỗi câu có sentence, answer, definition.
 */

const QUESTIONS = [
  // Verbs
  { sentence: "People ______ in the park for a picnic.", answer: "gather", def: "come together in one place" },
  { sentence: "He ______ his little sister when she cries.", answer: "supports", def: "helps or encourages someone" },
  { sentence: "Sleep ______ in good health.", answer: "plays a part", def: "has a role or contributes to something" },
  { sentence: "Children ______ their parents for help.", answer: "depend on", def: "rely on someone for support" },
  // Adjectives
  { sentence: "The land grows many plants easily. It is ______.", answer: "fertile", def: "able to produce many plants or crops" },
  { sentence: "He has many tasks to do today. It is ______.", answer: "considerable", def: "large in amount or degree" },
  { sentence: "She goes to pray every day. She is ______.", answer: "religious", def: "believing in and practising a religion" },
  { sentence: "We see an old building from long ago. It is ______.", answer: "historical", def: "relating to or from the past" },
  { sentence: "They dig in the ground for old things. It is ______.", answer: "archaeological", def: "relating to the study of ancient objects and buildings" },
  { sentence: "He is the head teacher in school. He is ______.", answer: "principal", def: "most important; the main one" },
  { sentence: "The baby needs help to eat. It is ______.", answer: "dependent", def: "needing someone or something for support" },
  { sentence: "The city builds new houses and roads. It is ______.", answer: "developing", def: "growing and becoming more advanced" }
];

/** Danh sách tất cả 14 từ vựng — dùng để tạo distractors */
const ALL_WORDS = QUESTIONS.map(q => q.answer);

/**
 * Tốc độ rơi theo số câu đã hoàn thành (ms).
 * 0-4: 6s, 5-9: 4.5s, 10+: 3.5s
 */
function getFallDuration(completed) {
  if (completed < 5)  return 6000;
  if (completed < 10) return 4500;
  return 3500;
}
