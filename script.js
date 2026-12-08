// ── State ──
let batchSize = 25, rangeIdx = 0, shuffleQ = false, shuffleA = false, randomMode = false;
let activeQuestions = QUESTIONS;
let quizQs = [], cur = 0, answered = false, okCount = 0, badCount = 0;
let history = [];


// ── Utils ──
function $(id) { return document.getElementById(id); }
function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getRanges(bs) {
  if (bs >= activeQuestions.length) return [{
    start: 0, end: activeQuestions.length,
    label: `Tất cả — Câu 1 → ${activeQuestions[activeQuestions.length - 1].num} (${activeQuestions.length} câu)`
  }];
  const r = [];
  for (let i = 0; i < activeQuestions.length; i += bs) {
    const end = Math.min(i + bs, activeQuestions.length);
    r.push({ start: i, end, label: `Câu ${activeQuestions[i].num} → ${activeQuestions[end - 1].num}  (${end - i} câu)` });
  }
  return r;
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  $('theme-toggle').style.display = id === 'home' ? '' : 'none';
  window.scrollTo(0, 0);
}

// ── Home: batch + range ──
function updateRangeVisibility() {
  $('range-row').style.display = (randomMode || batchSize >= activeQuestions.length) ? 'none' : 'block';
}

function buildRanges() {
  const sel = $('range-sel');
  const ranges = getRanges(batchSize);
  sel.innerHTML = ranges.map((r, i) => `<option value="${i}">${r.label}</option>`).join('');
  rangeIdx = 0;
  updateRangeVisibility();
}
buildRanges();

document.querySelectorAll('.subject-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.subject-tab').forEach(t => t.classList.toggle('active', t === tab));
    const subjects = {
      tthcm: { questions: QUESTIONS, title: 'Tư Tưởng<br><em>Hồ Chí Minh</em>', note: '' },
      lsd: { questions: LSD_QUESTIONS, title: 'Lịch Sử<br><em>Đảng</em>', note: 'Bộ 241 câu từ tài liệu Word; câu điền từ được ôn bằng cách tự đánh giá.' },
      lsd700: { questions: LSD_700_QUESTIONS, title: 'Lịch Sử<br><em>Đảng</em>', note: 'Bộ 700 câu trắc nghiệm; 30 câu có giải thích chi tiết từ tài liệu nguồn.' },
      onthiptit: { questions: ONTHIPTIT_QUESTIONS, title: 'Lịch Sử<br><em>Đảng</em>', note: 'Bộ Onthiptit gồm 190 câu theo 4 phần; 184 câu có giải thích.' }
    };
    const subject = subjects[tab.dataset.subject];
    activeQuestions = subject.questions;
    $('subject-title').innerHTML = subject.title;
    $('subject-count').textContent = `${activeQuestions.length} CÂU`;
    $('subject-note').textContent = subject.note;
    document.querySelectorAll('.count-btn').forEach(btn => {
      btn.hidden = btn.dataset.count !== 'all' && Number(btn.dataset.count) > activeQuestions.length;
    });
    if (document.querySelector('.count-btn.active').hidden) {
      document.querySelectorAll('.count-btn').forEach(btn => btn.classList.remove('active'));
      document.querySelector('.count-btn[data-count="25"]').classList.add('active');
      batchSize = 25;
    }
    buildRanges();
  });
});

document.querySelectorAll('.mode-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    randomMode = tab.dataset.mode === 'rand';
    if (randomMode) {
      shuffleQ = true; shuffleA = true;
      $('shuf-q').checked = true;
      $('shuf-a').checked = true;
      updateRangeVisibility();
    } else {
      shuffleQ = false; shuffleA = false;
      $('shuf-q').checked = false;
      $('shuf-a').checked = false;
      buildRanges();
    }
  });
});

document.querySelectorAll('.count-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.count-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    batchSize = btn.dataset.count === 'all' ? Infinity : Number(btn.dataset.count);
    if (randomMode) {
      updateRangeVisibility();
    } else {
      buildRanges();
    }
  });
});

$('range-sel').addEventListener('change', e => { rangeIdx = parseInt(e.target.value); });
$('shuf-q').addEventListener('change', e => { shuffleQ = e.target.checked; });
$('shuf-a').addEventListener('change', e => { shuffleA = e.target.checked; });

// ── Start ──
function startQuiz() {
  let batch;
  if (randomMode) {
    batch = shuffle(activeQuestions).slice(0, batchSize);
  } else {
    rangeIdx = parseInt($('range-sel').value || 0);
    const ranges = getRanges(batchSize);
    const range = ranges[Math.min(rangeIdx, ranges.length - 1)];
    batch = activeQuestions.slice(range.start, range.end);
    if (shuffleQ) batch = shuffle(batch);
  }

  quizQs = batch.map(q => {
    let opts = q.options
      ? Object.entries(q.options).map(([key, text]) => ({ key, text }))
      : q.answerText ? [] : [{ key: 'a', text: q.a }, { key: 'b', text: q.b }, { key: 'c', text: q.c }, { key: 'd', text: q.d }];
    if (shuffleA) opts = shuffle(opts);
    return { num: q.num, question: q.q, opts, ans: q.ans, answerText: q.answerText, explanation: q.explanation };
  });

  cur = 0; okCount = 0; badCount = 0; answered = false; history = [];
  showScreen('quiz');
  renderQ();
}

$('btn-start').addEventListener('click', startQuiz);
$('btn-back').addEventListener('click', () => showScreen('home'));
$('btn-home2').addEventListener('click', () => showScreen('home'));
$('btn-retry').addEventListener('click', startQuiz);

// ── Render question ──
function renderQ() {
  const q = quizQs[cur];
  const total = quizQs.length;
  const pos = cur + 1;

  $('qc-cur').textContent = pos;
  $('qc-tot').textContent = total;
  $('sc-ok').textContent = okCount;
  $('sc-bad').textContent = badCount;
  $('pbar').style.width = ((pos - 1) / total * 100) + '%';
  $('q-text').textContent = q.question;
  $('q-explanation').hidden = true;
  $('q-explanation').textContent = '';
  $('fill-controls').hidden = !q.answerText;
  $('fill-answer').hidden = true;
  $('fill-grade').hidden = true;
  $('btn-reveal').hidden = false;
  if (q.answerText) $('fill-answer').textContent = q.answerText;

  const posLabels = ['A', 'B', 'C', 'D'];
  const container = $('options');
  container.innerHTML = '';
  q.opts.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.dataset.key = opt.key;
    btn.style.animationDelay = (i * 0.06) + 's';
    const key = document.createElement('span');
    key.className = 'opt-key';
    key.textContent = posLabels[i];
    const text = document.createElement('span');
    text.className = 'opt-text';
    text.textContent = opt.text;
    btn.append(key, text);
    btn.addEventListener('click', () => answer(opt.key, q));
    container.appendChild(btn);
  });

  $('btn-next').className = 'next-btn';
  $('btn-next').textContent = 'Câu tiếp theo →';
  answered = false;
}

$('btn-reveal').addEventListener('click', () => {
  $('btn-reveal').hidden = true;
  $('fill-answer').hidden = false;
  $('fill-grade').hidden = false;
});

function gradeFill(isOk) {
  if (answered) return;
  answered = true;
  const q = quizQs[cur];
  if (isOk) okCount++; else badCount++;
  $('sc-ok').textContent = okCount;
  $('sc-bad').textContent = badCount;
  history.push({ num: q.num, question: q.question,
    selectedText: isOk ? 'Đã nhớ' : 'Chưa nhớ', correctText: q.answerText,
    isOk, isFill: true });
  $('fill-grade').hidden = true;
  $('btn-next').classList.add('show');
  if (cur === quizQs.length - 1) $('btn-next').textContent = 'Xem kết quả →';
}

$('btn-remembered').addEventListener('click', () => gradeFill(true));
$('btn-forgot').addEventListener('click', () => gradeFill(false));

// ── Answer ──
function answer(selected, q) {
  if (answered) return;
  answered = true;

  const isOk = selected === q.ans;
  if (isOk) okCount++; else badCount++;
  $('sc-ok').textContent = okCount;
  $('sc-bad').textContent = badCount;

  const selectedOpt = q.opts.find(o => o.key === selected);
  const correctOpt = q.opts.find(o => o.key === q.ans);

  history.push({
    num: q.num,
    question: q.question,
    selectedKey: selected,
    selectedText: selectedOpt ? selectedOpt.text : '',
    correctKey: q.ans,
    correctText: correctOpt ? correctOpt.text : '',
    isOk,
    explanation: q.explanation
  });

  if (q.explanation) {
    $('q-explanation').textContent = q.explanation;
    $('q-explanation').hidden = false;
  }

  $('options').querySelectorAll('.opt-btn').forEach(btn => {
    btn.disabled = true;
    const keyEl = btn.querySelector('.opt-key');
    const key = btn.dataset.key;
    if (key === q.ans) {
      btn.classList.add('state-correct');
      keyEl.textContent = '✓';
    } else if (key === selected && !isOk) {
      btn.classList.add('state-wrong');
      keyEl.textContent = '✗';
    }
  });

  const nextBtn = $('btn-next');
  nextBtn.classList.add('show');
  if (cur === quizQs.length - 1) nextBtn.textContent = 'Xem kết quả →';
}

$('btn-next').addEventListener('click', () => {
  if (cur < quizQs.length - 1) {
    cur++;
    renderQ();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    showResult();
  }
});

// ── Result / Summary ──
let activeFilter = 'all';

function escHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildReviewList(filter) {
  activeFilter = filter;
  document.querySelectorAll('.f-tab').forEach(t => t.classList.toggle('active', t.dataset.filter === filter));

  const items = filter === 'all' ? history : filter === 'ok' ? history.filter(h => h.isOk) : history.filter(h => !h.isOk);
  const container = $('review-list');
  container.innerHTML = '';

  if (items.length === 0) {
    container.innerHTML = `<div style="text-align:center;color:var(--text-muted);padding:40px 0;font-size:14px">Không có câu nào</div>`;
    return;
  }

  items.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'rev-item ' + (item.isOk ? 'item-ok' : 'item-bad');
    div.style.animationDelay = (idx * 0.03) + 's';
    div.style.animation = 'fadeUp .25s ease both';

    let answersHtml = `
      <div class="rev-ans-row ${item.isOk ? 'row-ok' : 'row-bad'}">
        <span class="rev-text">${escHtml(item.selectedText)}</span>
        <span class="rev-icon">${item.isOk ? '✓' : '✗'}</span>
      </div>`;

    if (!item.isOk || item.isFill) {
      answersHtml += `
      <div class="rev-ans-row row-ok">
        <span class="rev-text">${escHtml(item.correctText)}</span>
        <span class="rev-icon">✓</span>
      </div>`;
    }

    div.innerHTML = `
      <div class="rev-top">
        <span class="rev-num">Câu ${item.num}</span>
        <span class="rev-status ${item.isOk ? 'sok' : 'sbad'}">${item.isOk ? '✓ Đúng' : '✗ Sai'}</span>
      </div>
      <div class="rev-q">${escHtml(item.question)}</div>
      <div class="rev-answers">${answersHtml}</div>
      ${item.explanation ? `<div class="rev-explanation"><strong>Giải thích:</strong> ${escHtml(item.explanation)}</div>` : ''}`;

    container.appendChild(div);
  });
}

document.querySelectorAll('.f-tab').forEach(tab => {
  tab.addEventListener('click', () => buildReviewList(tab.dataset.filter));
});

// ── Theme ──
(function() {
  const html = document.documentElement;
  const saved = localStorage.getItem('theme');

  function applyTheme(theme) {
    if (theme === 'light') {
      html.setAttribute('data-theme', 'light');
    } else {
      html.removeAttribute('data-theme');
    }
  }

  applyTheme(saved || 'dark');

  $('theme-toggle').addEventListener('click', () => {
    const isLight = html.getAttribute('data-theme') === 'light';
    const next = isLight ? 'dark' : 'light';
    localStorage.setItem('theme', next);
    applyTheme(next);
  });
})();

function showResult() {
  const total = quizQs.length;
  const pct = Math.round(okCount / total * 100);
  const emoji = pct >= 90 ? '🏆' : pct >= 75 ? '🎯' : pct >= 60 ? '📖' : pct >= 40 ? '💪' : '🔄';
  const title = pct >= 90 ? 'Xuất sắc!' : pct >= 75 ? 'Hoàn thành tốt!' : pct >= 60 ? 'Khá tốt!' : pct >= 40 ? 'Cần cố gắng thêm!' : 'Tiếp tục ôn luyện!';

  $('res-emoji').textContent = emoji;
  $('res-title').textContent = title;
  $('res-desc').textContent = `Hoàn thành ${total} câu · ${okCount} đúng, ${badCount} sai`;
  $('res-ok').textContent = okCount;
  $('res-bad').textContent = badCount;
  $('res-pct').textContent = pct + '%';

  const wrongCount = history.filter(h => !h.isOk).length;
  $('rh-counts').textContent = `${total} câu · ${wrongCount} câu sai`;

  buildReviewList('all');
  showScreen('result');
}
