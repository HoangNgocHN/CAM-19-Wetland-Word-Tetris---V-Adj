/**
 * GAME.JS - Word Tetris Logic
 * ==============================
 * Gạch chứa từ vựng rơi từ trên xuống. Học sinh click đúng gạch.
 * Queue-based retry: sai/hết giờ → câu quay lại sau.
 *
 * Phụ thuộc: data.js
 */

// ══════════════════════════════════
//  GAME STATE
// ══════════════════════════════════
let queue = [];
let completed = 0;
let totalAnswered = 0;
let mistakes = 0;
let mistakeMap = {};
let answered = false;
let activeBlocks = [];     // Các block đang rơi (DOM elements)
let fallTimeout = null;    // Timeout khi tất cả block rơi hết

// ══════════════════════════════════
//  UTILITY
// ══════════════════════════════════

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Lấy 3 từ nhiễu (distractors) khác với đáp án đúng.
 */
function getDistractors(correctAnswer, count) {
  const pool = ALL_WORDS.filter(w => w !== correctAnswer);
  const shuffled = shuffle(pool);
  return shuffled.slice(0, count);
}

// ══════════════════════════════════
//  GAME FLOW
// ══════════════════════════════════

function startGame() {
  queue = [];
  for (let i = 0; i < QUESTIONS.length; i++) queue.push(i);
  completed = 0;
  totalAnswered = 0;
  mistakes = 0;
  mistakeMap = {};
  answered = false;

  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('end-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';

  updateProgress();
  showRound();
}

function updateProgress() {
  document.getElementById('progress-label').textContent = `${completed} / ${QUESTIONS.length}`;
  document.getElementById('mistakes-label').textContent = `Mistakes: ${mistakes}`;
  document.getElementById('progress-fill').style.width =
    `${(completed / QUESTIONS.length) * 100}%`;
}

// ══════════════════════════════════
//  ROUND RENDERING
// ══════════════════════════════════

function showRound() {
  answered = false;
  updateProgress();
  clearDropZone();

  const qIdx = queue[0];
  const q = QUESTIONS[qIdx];

  // Render sentence with blank
  const sentenceEl = document.getElementById('sentence-text');
  sentenceEl.innerHTML = q.sentence.replace('______',
    '<span class="blank" id="blank-slot">______</span>');

  document.getElementById('sentence-def').textContent = q.def;

  // Reset feedback
  document.getElementById('feedback').className = 'feedback';
  document.getElementById('feedback').innerHTML = '';
  document.getElementById('next-btn').className = 'next-btn';

  // Create falling blocks after a short delay
  setTimeout(() => {
    if (answered) return;
    spawnBlocks(qIdx);
  }, 500);
}

// ══════════════════════════════════
//  FALLING BLOCKS
// ══════════════════════════════════

function spawnBlocks(qIdx) {
  const q = QUESTIONS[qIdx];
  const distractors = getDistractors(q.answer, 3);
  const words = shuffle([q.answer, ...distractors]);
  const dropZone = document.getElementById('drop-zone');
  const duration = getFallDuration(completed);

  activeBlocks = [];
  let landedCount = 0;
  const totalBlocks = words.length;

  // Spawn each block in a different column with slight delay
  words.forEach((word, i) => {
    const block = document.createElement('button');
    block.className = `block color-${i} falling`;
    block.textContent = word;
    block.style.setProperty('--fall-time', (duration / 1000) + 's');

    // Position in columns (4 lanes)
    const laneWidth = 100 / totalBlocks;
    const leftPercent = laneWidth * i + (laneWidth - 20) / 2; // Center within lane
    block.style.left = Math.max(2, Math.min(leftPercent, 78)) + '%';

    // Stagger start: each block starts 0-400ms apart
    block.style.animationDelay = (i * 150) + 'ms';

    // Click handler
    block.addEventListener('click', () => handleBlockClick(block, word, qIdx));

    // Track when block finishes falling (animation end)
    block.addEventListener('animationend', (e) => {
      if (e.animationName === 'fall' && !answered) {
        block.classList.add('gone');
        landedCount++;
        // All blocks landed without correct click → missed
        if (landedCount >= totalBlocks && !answered) {
          handleMissed(qIdx);
        }
      }
    });

    dropZone.appendChild(block);
    activeBlocks.push(block);
  });

  // Safety timeout: if animation events don't fire
  fallTimeout = setTimeout(() => {
    if (!answered) handleMissed(qIdx);
  }, duration + 1000);
}

function clearDropZone() {
  if (fallTimeout) { clearTimeout(fallTimeout); fallTimeout = null; }
  const dropZone = document.getElementById('drop-zone');
  dropZone.querySelectorAll('.block').forEach(b => b.remove());
  activeBlocks = [];
}

// ══════════════════════════════════
//  CLICK HANDLER
// ══════════════════════════════════

function handleBlockClick(block, word, qIdx) {
  if (answered) return;

  const q = QUESTIONS[qIdx];
  const isCorrect = (word === q.answer);

  if (isCorrect) {
    // ── CORRECT ──
    answered = true;
    totalAnswered++;
    if (fallTimeout) { clearTimeout(fallTimeout); fallTimeout = null; }

    // Stop all blocks
    activeBlocks.forEach(b => {
      if (b !== block) {
        b.style.animationPlayState = 'paused';
        b.style.opacity = '0.3';
        b.style.pointerEvents = 'none';
      }
    });

    block.classList.remove('falling');
    block.classList.add('correct-hit');

    // Fill the blank
    const blank = document.getElementById('blank-slot');
    if (blank) {
      blank.textContent = q.answer;
      blank.classList.add('filled');
    }

    // Remove from queue
    queue.shift();
    completed++;

    showFeedback(true, qIdx);
  } else {
    // ── WRONG (don't end round — just flash the block) ──
    block.classList.add('wrong-hit');
    block.style.pointerEvents = 'none';
    mistakes++;
    mistakeMap[q.answer] = (mistakeMap[q.answer] || 0) + 1;
    updateProgress();
  }
}

function handleMissed(qIdx) {
  if (answered) return;
  answered = true;
  totalAnswered++;
  if (fallTimeout) { clearTimeout(fallTimeout); fallTimeout = null; }

  const q = QUESTIONS[qIdx];
  mistakes++;
  mistakeMap[q.answer] = (mistakeMap[q.answer] || 0) + 1;

  // Remove from queue, reinsert
  queue.shift();
  reinsertQuestion(qIdx);

  showFeedback(false, qIdx);
}

// ══════════════════════════════════
//  RETRY: Chèn lại câu sai
// ══════════════════════════════════

function reinsertQuestion(qIdx) {
  const minPos = Math.min(2, queue.length);
  const maxPos = queue.length;
  const insertAt = minPos + Math.floor(Math.random() * (maxPos - minPos + 1));
  queue.splice(insertAt, 0, qIdx);
}

// ══════════════════════════════════
//  FEEDBACK
// ══════════════════════════════════

function showFeedback(isCorrect, qIdx) {
  const q = QUESTIONS[qIdx];
  const fb = document.getElementById('feedback');

  if (isCorrect) {
    fb.className = 'feedback show correct-fb';
    fb.innerHTML = `
      <div class="fb-title">&#10003; Correct!</div>
      <div class="fb-definition">
        <strong>${q.answer}</strong> = ${q.def}
      </div>
    `;
  } else {
    // Sai: chèn lại queue + thông báo
    fb.className = 'feedback show wrong-fb';
    fb.innerHTML = `
      <div class="fb-title">&#10007; Missed!</div>
      <div class="fb-definition">
        The answer was: <strong>${q.answer}</strong> = ${q.def}
      </div>
      <div class="fb-retry">This word will come back later!</div>
    `;
  }

  updateProgress();
  document.getElementById('next-btn').className = 'next-btn show';
}

// ══════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════

function nextRound() {
  clearDropZone();
  if (queue.length === 0) {
    endGame();
  } else {
    showRound();
  }
}

// ══════════════════════════════════
//  END GAME
// ══════════════════════════════════

function endGame() {
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('end-screen').style.display = 'flex';

  const accuracy = Math.round(((totalAnswered - mistakes) / totalAnswered) * 100);
  document.getElementById('final-completed').textContent = QUESTIONS.length;
  document.getElementById('final-mistakes').textContent = mistakes;
  document.getElementById('final-accuracy').textContent = accuracy + '%';

  let emoji = '\uD83C\uDFC6';
  if (accuracy >= 90) emoji = '\uD83C\uDF1F';
  else if (accuracy >= 70) emoji = '\uD83D\uDCAA';
  else if (accuracy >= 50) emoji = '\uD83D\uDE0A';
  else emoji = '\uD83D\uDCAD';
  document.getElementById('end-emoji').textContent = emoji;

  renderVocabReview();
}

function renderVocabReview() {
  const tbody = document.getElementById('vocab-tbody');
  tbody.innerHTML = '';

  QUESTIONS.forEach(q => {
    const mc = mistakeMap[q.answer] || 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="vt-word">${q.answer}</td>
      <td>${q.def}</td>
      <td class="vt-sentence">${q.sentence.replace('______', '<strong>' + q.answer + '</strong>')}</td>
      ${mc > 0
        ? `<td style="color:#FF8A65;">${mc}x</td>`
        : `<td style="color:#66BB6A;">&#10003;</td>`}
    `;
    tbody.appendChild(tr);
  });
}
