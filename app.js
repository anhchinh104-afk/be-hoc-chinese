// ===== Bé Học 中文 — logic chính =====
const app = document.getElementById("app");
const DAILY_GOAL = 100; // điểm mục tiêu mỗi ngày
const XP_PER_CORRECT = 10;

// Gắn chủ đề cho từng từ, tạo danh sách "tất cả các từ" (bỏ trùng)
TOPICS.forEach(t => t.words.forEach(w => (w.tid = t.id)));
const ALL_WORDS = (() => {
  const seen = new Set();
  return TOPICS.flatMap(t => t.words).filter(w => !seen.has(w.zh) && seen.add(w.zh));
})();
const ALL_TOPIC = { id: "all", name: "Trộn tất cả", nameZh: "全部", icon: "🌈", words: ALL_WORDS };

// ---------- Lưu trữ trong trình duyệt (khóa riêng, không lẫn với web tiếng Anh) ----------
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const stars = {
  get: () => load("zhStars", {}),
  set(key, n) {
    const s = stars.get();
    s[key] = Math.max(s[key] || 0, n); // chỉ giữ điểm cao nhất
    save("zhStars", s);
    updateTopbar();
  },
};

const dayStr = d => d.toLocaleDateString("sv"); // YYYY-MM-DD
const todayXp = () => load("zhXp", {})[dayStr(new Date())] || 0;
function addXp(n) {
  const x = load("zhXp", {}), k = dayStr(new Date());
  const before = x[k] || 0;
  x[k] = before + n;
  save("zhXp", x);
  if (before < DAILY_GOAL && x[k] >= DAILY_GOAL) later(() => { celebrate(); toast("🎯 Bé đã đạt mục tiêu hôm nay!"); }, 600);
  updateTopbar();
}
function streak() {
  const x = load("zhXp", {});
  const d = new Date();
  if (!x[dayStr(d)]) d.setDate(d.getDate() - 1); // hôm nay chưa học thì tính đến hôm qua
  let n = 0;
  while (x[dayStr(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Từ hay sai: key "chủ đề|chữ" → số lần sai
const wordKey = w => `${w.tid}|${w.zh}`;
const getMistakes = () => load("zhMiss", {});
function markAnswer(w, ok) {
  const m = getMistakes(), k = wordKey(w);
  if (ok) {
    addXp(XP_PER_CORRECT);
    if (m[k]) { m[k]--; if (m[k] <= 0) delete m[k]; }
  } else {
    m[k] = (m[k] || 0) + 1;
  }
  save("zhMiss", m);
}
function mistakeWords() {
  return Object.keys(getMistakes()).map(k => {
    const [tid, zh] = k.split("|");
    return topicById(tid)?.words.find(w => w.zh === zh);
  }).filter(Boolean);
}

function updateTopbar() {
  const total = Object.values(stars.get()).reduce((a, b) => a + b, 0);
  document.getElementById("totalStars").textContent = total;
  document.getElementById("streak").textContent = streak();
}

// ---------- Bật/tắt pinyin ----------
let showPy = load("zhShowPy", true);
function applyPy() {
  document.body.classList.toggle("no-py", !showPy);
  const b = document.getElementById("pyBtn");
  b.classList.toggle("off", !showPy);
  b.title = showPy ? "Đang hiện pinyin — bấm để ẩn" : "Đang ẩn pinyin — bấm để hiện";
}

// ---------- Hẹn giờ an toàn: bỏ qua nếu đã chuyển màn hình ----------
let viewId = 0, cleanups = [];
function later(fn, ms) { const id = viewId; return setTimeout(() => { if (id === viewId) fn(); }, ms); }
function onLeave(fn) { cleanups.push(fn); }

// ---------- Phát âm tiếng Trung ----------
let zhVoice = null, zhVoiceAlt = null, voiceWarned = false;
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  const zh = voices.filter(v => /^(zh|cmn)[-_](CN|Hans)/i.test(v.lang) || /^zh$/i.test(v.lang));
  const pool = zh.length ? zh : voices.filter(v => /^zh/i.test(v.lang) && !/HK|yue/i.test(v.lang));
  zhVoice = pool.find(v => /xiaoxiao|huihui|google|ting-ting|tingting|yaoyao|female/i.test(v.name)) || pool[0] || null;
  zhVoiceAlt = pool.find(v => v !== zhVoice && /yunxi|yunyang|kangkang|male|yunjian/i.test(v.name))
    || pool.find(v => v !== zhVoice) || zhVoice;
}
if ("speechSynthesis" in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
// opts.voice = "alt" để dùng giọng thứ hai; opts.onend gọi khi đọc xong
function speak(text, rate = 0.8, opts = {}) {
  if (!("speechSynthesis" in window)) return;
  if (!zhVoice && !voiceWarned && speechSynthesis.getVoices().length) {
    voiceWarned = true;
    toast("Máy chưa có giọng đọc tiếng Trung. Hãy mở bằng Chrome hoặc Edge.");
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = rate;
  const alt = opts.voice === "alt";
  u.pitch = alt ? (zhVoiceAlt && zhVoiceAlt !== zhVoice ? 1 : 0.7) : 1.05;
  const v = alt ? zhVoiceAlt : zhVoice;
  if (v) u.voice = v;
  if (opts.onend) u.onend = opts.onend;
  speechSynthesis.speak(u);
}

// ---------- Âm thanh & hiệu ứng ----------
let actx;
function beep(good) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = good ? [523, 659, 784] : [300, 200];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = good ? "triangle" : "sawtooth";
      o.frequency.value = f;
      const t = actx.currentTime + i * 0.12;
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + 0.22);
    });
  } catch {}
}

function celebrate() {
  const box = document.getElementById("celebrate");
  box.hidden = false;
  box.innerHTML = "";
  const items = ["⭐", "🎉", "🌟", "🏮", "💖", "✨"];
  for (let i = 0; i < 30; i++) {
    const s = document.createElement("span");
    s.textContent = items[i % items.length];
    s.style.left = Math.random() * 100 + "vw";
    s.style.animationDelay = Math.random() * 0.6 + "s";
    box.appendChild(s);
  }
  setTimeout(() => { box.hidden = true; }, 2400);
}

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ---------- Tiện ích ----------
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = a => a[Math.floor(Math.random() * a.length)];
const topicById = id => (id === "all" ? ALL_TOPIC : TOPICS.find(t => t.id === id));
const pic = (w, cls = "pic", small = false) =>
  w.color ? `<span class="swatch ${small ? "sm" : ""}" style="background:${w.color}"></span>`
          : `<div class="${cls}">${w.icon}</div>`;
// Chữ Hán kèm pinyin bên dưới
const hz = (w, cls = "") => `<span class="hzw ${cls}"><span class="hz">${w.zh}</span><span class="py">${w.py}</span></span>`;
const ratioStars = (correct, total) => { const r = correct / total; return r >= 0.9 ? 3 : r >= 0.6 ? 2 : r > 0 ? 1 : 0; };
const starStr = n => "⭐".repeat(n) + "☆".repeat(3 - n);
const go = hash => { location.hash = hash; };
const noAccent = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const progressBar = (i, n) => `<div class="progress"><div style="width:${(i / n) * 100}%"></div></div>`;
const optionsFor = (w, pool) => shuffle([w, ...shuffle(pool.filter(x => x.zh !== w.zh)).slice(0, 3)]);

const MODES = [
  { m: "learn", ic: "📖", nm: "Học từ mới", ds: "Xem hình, nghe đọc" },
  { m: "quiz", ic: "👂", nm: "Nghe và chọn", star: true },
  { m: "pick", ic: "🖼️", nm: "Nhìn hình đoán chữ", star: true },
  { m: "write", ic: "✍️", nm: "Luyện viết chữ", star: true },
  { m: "balloon", ic: "🎈", nm: "Bắn bóng bay", star: true },
  { m: "memory", ic: "🃏", nm: "Lật thẻ trí nhớ", star: true },
  { m: "tf", ic: "⏱️", nm: "Thử thách 60 giây", ds: "Đúng hay sai?" },
];
const STAR_MODES = MODES.filter(x => x.star);

// ---------- Màn hình: Trang chủ ----------
function viewHome() {
  const s = stars.get();
  const xp = todayXp();
  const missCount = Object.keys(getMistakes()).length;
  const pct = Math.min(100, (xp / DAILY_GOAL) * 100);
  const written = Object.keys(load("zhWrite", {})).length;
  app.innerHTML = `
    <section class="today">
      <div class="goal">
        <div class="ring" style="--p:${pct}"><span>${Math.min(xp, DAILY_GOAL)}<small>/${DAILY_GOAL}</small></span></div>
        <div>
          <div class="goal-title">Mục tiêu hôm nay</div>
          <div class="muted">${xp >= DAILY_GOAL ? "Bé đã hoàn thành! 🎉" : `Mỗi câu đúng +${XP_PER_CORRECT} điểm`}</div>
          <div class="muted">🔥 ${streak()} ngày học liên tiếp</div>
        </div>
      </div>
      <div class="quick">
        <button class="quick-btn q1" data-go="#/tf/all"><span class="qi">⏱️</span><b>Thử thách 60 giây</b><span>Đúng hay sai? Kỷ lục: ${load("zhBest60", {}).all || 0} câu</span></button>
        <button class="quick-btn q2" data-go="#/balloon/all"><span class="qi">🎈</span><b>Bắn bóng bay</b><span>Trộn từ của mọi chủ đề</span></button>
        <button class="quick-btn q3" data-go="#/review" ${missCount ? "" : "disabled"}><span class="qi">💪</span><b>Ôn từ hay sai</b><span>${missCount ? `${missCount} từ cần ôn lại` : "Chưa có từ nào, chơi trước đã!"}</span></button>
      </div>
      <div class="search">
        <input id="q" type="search" placeholder="🔍 Tra nhanh: gõ chữ Hán, pinyin hoặc tiếng Việt…" autocomplete="off" />
        <div id="results" class="results"></div>
      </div>
    </section>

    <button class="adult-banner write-banner" data-go="#/write">
      <span class="ab-ic">✍️</span>
      <span class="ab-txt"><b>Luyện viết chữ Hán</b><span>Xem thứ tự nét, tô theo mẫu, tự viết và được chấm từng nét${written ? ` · đã viết ${written} chữ` : ""}</span></span>
      <span class="ab-go">Viết ngay ➜</span>
    </button>

    <button class="adult-banner" data-go="#/talk">
      <span class="ab-ic">🗣️</span>
      <span class="ab-txt"><b>Tiếng Trung giao tiếp cho người lớn</b><span>${TALK.length} bài: chào hỏi, gọi món, mặc cả, hỏi đường… có nhập vai và chấm phát âm</span></span>
      <span class="ab-go">Học ngay ➜</span>
    </button>

    <h2>Chọn chủ đề cho bé</h2>
    <div class="grid">
      <button class="topic-card" style="--c:#C8F0FF" data-go="#/pinyin">
        <div class="ic">🔤</div>
        <div class="nm">Pinyin</div>
        <div class="en hz">拼音</div>
        <div class="st">Thanh điệu · Âm · Vần</div>
      </button>
      ${TOPICS.map(t => {
        const st = STAR_MODES.reduce((a, m) => a + (s[`${t.id}:${m.m}`] || 0), 0);
        return `<button class="topic-card" style="--c:${t.bg}" data-go="#/topic/${t.id}">
          <div class="ic">${t.icon}</div>
          <div class="nm">${t.name}</div>
          <div class="en hz">${t.nameZh}</div>
          <div class="st">⭐ ${st}/${STAR_MODES.length * 3}</div>
        </button>`;
      }).join("")}
    </div>`;
  app.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));

  const q = app.querySelector("#q"), results = app.querySelector("#results");
  const everyWord = TOPICS.flatMap(t => t.words);
  q.oninput = () => {
    const raw = q.value.trim(), term = noAccent(raw).replace(/\s+/g, "");
    if (!raw) { results.innerHTML = ""; return; }
    const hits = everyWord.filter(w => w.zh.includes(raw) || noAccent(w.py).replace(/\s+/g, "").includes(term) || noAccent(w.vi).includes(noAccent(raw))).slice(0, 8);
    results.innerHTML = hits.length
      ? hits.map(w => `<div class="hit">${pic(w, "hpic", true)}<button class="hit-main" data-zh="${w.zh}">${hz(w)}</button><span>${w.vi}</span>
          <button class="icon-btn" data-zh="${w.zh}" aria-label="Nghe">🔊</button><button class="icon-btn" data-wr="${w.zh}" aria-label="Luyện viết">✍️</button></div>`).join("")
      : `<p class="muted">Chưa có từ này trong bài học.${[...raw].some(c => HAN.test(c)) ? ` <button class="btn alt" id="wrAny">✍️ Luyện viết “${hanChars(raw).join("")}”</button>` : ""}</p>`;
    results.querySelectorAll("[data-zh]").forEach(b => b.onclick = () => speak(b.dataset.zh));
    results.querySelectorAll("[data-wr]").forEach(b => b.onclick = () => go(`#/hz/${encodeURIComponent(b.dataset.wr)}`));
    const any = results.querySelector("#wrAny");
    if (any) any.onclick = () => go(`#/hz/${encodeURIComponent(hanChars(raw).join(""))}`);
  };
}

// ---------- Màn hình: Chọn cách học ----------
function viewTopic(t) {
  const s = stars.get();
  const best = load("zhBest60", {})[t.id] || 0;
  app.innerHTML = `
    <h2>${t.icon} ${t.name}</h2>
    <p class="sub"><span class="hz">${t.nameZh}</span> · ${t.words.length} từ</p>
    <div class="modes">
      ${MODES.map(m => `<button class="mode-btn" data-m="${m.m}">
        <div class="ic">${m.ic}</div><div class="nm">${m.nm}</div>
        <div class="ds">${m.star ? starStr(s[`${t.id}:${m.m}`] || 0) : m.m === "tf" ? `Kỷ lục: ${best} câu` : m.ds}</div>
      </button>`).join("")}
    </div>`;
  app.querySelectorAll("[data-m]").forEach(b => b.onclick = () => go(`#/${b.dataset.m}/${t.id}`));
}

// ---------- Học từ (flashcard) ----------
function viewLearn(t) {
  let i = 0;
  const render = () => {
    const w = t.words[i];
    app.innerHTML = `
      <div class="flash-wrap">
        <div class="flashcard" id="card">
          <span class="counter">${i + 1}/${t.words.length}</span>
          ${pic(w)}
          <div class="word hz">${w.zh}</div>
          <div class="py py-big">${w.py}</div>
          <div class="meaning">${w.vi}</div>
        </div>
        <div class="row">
          <button class="btn alt" id="prev" ${i === 0 ? "disabled style='opacity:.4'" : ""}>⬅️</button>
          <button class="btn speak big" id="say">🔊 Nghe</button>
          <button class="btn alt" id="next">${i === t.words.length - 1 ? "✅" : "➡️"}</button>
        </div>
        <div class="row">
          <button class="btn alt" id="slow">🐢 Đọc chậm</button>
          <button class="btn" id="write">✍️ Viết chữ này</button>
        </div>
      </div>`;
    speak(w.zh);
    app.querySelector("#say").onclick = () => speak(w.zh);
    app.querySelector("#card").onclick = () => speak(w.zh);
    app.querySelector("#slow").onclick = () => speak(w.zh, 0.45);
    app.querySelector("#write").onclick = () => go(`#/hz/${encodeURIComponent(w.zh)}`);
    app.querySelector("#prev").onclick = () => { if (i > 0) { i--; render(); } };
    app.querySelector("#next").onclick = () => {
      if (i < t.words.length - 1) { i++; render(); }
      else { window.KW && KW.complete({ stars: 3 }); celebrate(); go(`#/topic/${t.id}`); }
    };
  };
  render();
}

// ---------- Câu đố chọn đáp án (nghe & chọn hình / nhìn hình & chọn chữ / trộn) ----------
function runQuiz({ questions, pool, mode, key, back }) {
  let qi = 0, correct = 0;
  const render = () => {
    const w = questions[qi];
    const opts = optionsFor(w, pool);
    const isListen = mode === "quiz" || (mode === "mix" && Math.random() < 0.5);
    app.innerHTML = `
      ${progressBar(qi, questions.length)}
      <div class="question">
        ${isListen
          ? `<p class="sub">Bé hãy nghe và chọn hình đúng nhé!</p>
             <button class="btn speak big" id="say">🔊 Nghe lại</button>`
          : `<p class="sub">Đây là gì nhỉ?</p>${pic(w)}`}
      </div>
      <div class="options">
        ${opts.map(o => `<button class="opt" data-zh="${o.zh}"${o.zh === w.zh ? ' data-ok="1"' : ""}>${isListen ? pic(o, "pic", true) : hz(o)}</button>`).join("")}
      </div>`;
    if (isListen) {
      speak(w.zh);
      app.querySelector("#say").onclick = () => speak(w.zh);
    }
    app.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const ok = b.dataset.zh === w.zh;
      app.querySelectorAll(".opt").forEach(x => {
        x.disabled = true;
        if (x.dataset.zh === w.zh) { x.classList.add("correct"); if (isListen) x.insertAdjacentHTML("beforeend", hz(w, "under")); }
      });
      if (!ok) b.classList.add("wrong");
      if (ok) correct++;
      markAnswer(w, ok);
      beep(ok);
      later(() => speak(w.zh), 350);
      later(() => {
        qi++;
        if (qi < questions.length) render();
        else showResult({ key, stars: ratioStars(correct, questions.length), line: `Bé trả lời đúng ${correct}/${questions.length} câu`, back });
      }, ok ? 1400 : 2200);
    });
  };
  render();
}

function viewQuiz(t, mode) {
  runQuiz({
    questions: shuffle(t.words).slice(0, 8), pool: t.words, mode,
    key: `${t.id}:${mode}`, back: `#/topic/${t.id}`,
  });
}

function viewReview() {
  const words = mistakeWords();
  if (!words.length) { toast("Bé không còn từ nào cần ôn! 🎉"); return go("#/"); }
  runQuiz({ questions: shuffle(words).slice(0, 10), pool: ALL_WORDS, mode: "mix", key: null, back: "#/" });
}

// ---------- Luyện viết theo chủ đề: chọn 4 từ, viết lần lượt từng chữ ----------
function viewTopicWrite(t) {
  const words = shuffle(t.words).slice(0, 4);
  viewWriter({
    items: words.flatMap(wordItems), title: `${t.icon} ${t.name}`,
    key: `${t.id}:write`, back: `#/topic/${t.id}`,
  });
}

// ---------- Bắn bóng bay ----------
const BALLOON_COLORS = ["#FF6B6B", "#4F9CF9", "#22C55E", "#FACC15", "#A855F7", "#F472B6", "#FB923C"];
function viewBalloon(t) {
  const qs = shuffle(t.words).slice(0, 8);
  let qi = 0, correct = 0;
  const back = t.id === "all" ? "#/" : `#/topic/${t.id}`;

  const render = () => {
    const w = qs[qi];
    const opts = optionsFor(w, t.words);
    let done = false, firstTry = true;
    app.innerHTML = `
      ${progressBar(qi, qs.length)}
      <div class="balloon-head">
        <button class="btn speak" id="say">🔊</button>
        <div><div class="target">${hz(w)}</div><div class="muted">Chạm vào quả bóng có hình đúng!</div></div>
      </div>
      <div class="sky" id="sky">
        <div class="cloud c1">☁️</div><div class="cloud c2">☁️</div>
        ${opts.map((o, i) => `<button class="balloon" data-zh="${o.zh}"
            style="--x:${4 + i * 24}%;--c:${BALLOON_COLORS[(qi + i) % BALLOON_COLORS.length]};--d:${(8 + Math.random() * 2.5).toFixed(1)}s;--delay:${(Math.random() * 1.5).toFixed(1)}s">
            ${pic(o, "bpic", true)}</button>`).join("")}
        <div class="grass"></div>
      </div>`;
    speak(w.zh);
    app.querySelector("#say").onclick = () => speak(w.zh);

    const freeze = b => { b.style.bottom = getComputedStyle(b).bottom; };
    const finish = ok => {
      if (done) return;
      done = true;
      if (ok) correct++;
      later(() => {
        qi++;
        if (qi < qs.length) render();
        else showResult({ key: t.id === "all" ? null : `${t.id}:balloon`, stars: ratioStars(correct, qs.length), line: `Bé bắn trúng ngay ${correct}/${qs.length} quả bóng`, back });
      }, ok ? 1200 : 1800);
    };

    app.querySelectorAll(".balloon").forEach(b => {
      b.onclick = () => {
        if (done || b.classList.contains("missed")) return;
        freeze(b);
        if (b.dataset.zh === w.zh) {
          b.classList.add("pop");
          beep(true);
          speak(w.zh);
          markAnswer(w, firstTry);
          finish(firstTry);
        } else {
          b.classList.add("missed");
          beep(false);
          if (firstTry) { firstTry = false; markAnswer(w, false); }
        }
      };
      // Quả bóng đúng bay mất mà bé chưa bắn trúng
      b.addEventListener("animationend", e => {
        if (e.animationName !== "rise" || b.dataset.zh !== w.zh || done) return;
        if (firstTry) markAnswer(w, false);
        toast(`Ôi, bóng bay mất rồi! Đáp án là ${w.icon || ""} ${w.vi}`);
        speak(w.zh);
        finish(false);
      });
    });
  };
  render();
}

// ---------- Lật thẻ trí nhớ ----------
function viewMemory(t) {
  const words = shuffle(t.words).slice(0, 6);
  const cards = shuffle(words.flatMap(w => [{ w, face: "pic" }, { w, face: "word" }]));
  let open = [], matched = 0, moves = 0, lock = false;

  app.innerHTML = `
    <h2>🃏 Lật thẻ trí nhớ</h2>
    <p class="sub">Tìm cặp <b>hình</b> và <b>chữ</b> giống nhau · Số lượt: <b id="moves">0</b></p>
    <div class="memory">
      ${cards.map((c, i) => `<button class="mcard" data-i="${i}">
        <div class="inner">
          <div class="face front">❓</div>
          <div class="face back">${c.face === "pic" ? pic(c.w, "mpic", true) : `<span class="mword">${hz(c.w)}</span>`}</div>
        </div></button>`).join("")}
    </div>`;

  const els = [...app.querySelectorAll(".mcard")];
  els.forEach(el => el.onclick = () => {
    const i = +el.dataset.i;
    if (lock || el.classList.contains("flip")) return;
    el.classList.add("flip");
    speak(cards[i].w.zh);
    open.push(i);
    if (open.length < 2) return;

    moves++;
    app.querySelector("#moves").textContent = moves;
    const [a, b] = open;
    open = [];
    if (cards[a].w.zh === cards[b].w.zh) {
      matched++;
      addXp(XP_PER_CORRECT);
      later(() => { els[a].classList.add("done"); els[b].classList.add("done"); beep(true); }, 300);
      if (matched === words.length) {
        const st = moves <= 9 ? 3 : moves <= 14 ? 2 : 1;
        later(() => showResult({ key: `${t.id}:memory`, stars: st, line: `Bé tìm hết ${words.length} cặp trong ${moves} lượt`, back: `#/topic/${t.id}` }), 1300);
      }
    } else {
      lock = true;
      later(() => { els[a].classList.remove("flip"); els[b].classList.remove("flip"); lock = false; }, 1000);
    }
  });
}

// ---------- Thử thách 60 giây: Đúng hay sai? ----------
function viewTF(t) {
  const back = t.id === "all" ? "#/" : `#/topic/${t.id}`;
  const bestAll = load("zhBest60", {});
  app.innerHTML = `
    <div class="result">
      <h2>⏱️ Thử thách 60 giây</h2>
      <div class="big-ic">🤔</div>
      <p class="msg">Hình và chữ có khớp nhau không?</p>
      <p class="sub">Bấm ✅ <b>Đúng</b> hoặc ❌ <b>Sai</b> thật nhanh!<br>Bàn phím: ← Đúng · → Sai<br>Kỷ lục: ${bestAll[t.id] || 0} câu</p>
      <button class="btn big" id="start">▶️ Bắt đầu</button>
    </div>`;
  app.querySelector("#start").onclick = start;

  function start() {
    let score = 0, wrong = 0, time = 60, cur = null, ended = false;
    app.innerHTML = `
      <div class="tf-top"><div class="timer"><div id="bar"></div></div><b id="sec">60</b>s · ✅ <b id="score">0</b></div>
      <div class="tf-card" id="card"></div>
      <div class="row">
        <button class="btn tf-yes big" id="yes">✅ Đúng</button>
        <button class="btn tf-no big" id="no">❌ Sai</button>
      </div>`;
    const card = app.querySelector("#card");

    const next = () => {
      const w = sample(t.words);
      const isTrue = Math.random() < 0.5;
      const shown = isTrue ? w : sample(t.words.filter(x => x.zh !== w.zh));
      cur = { w, isTrue };
      card.className = "tf-card";
      card.innerHTML = `${pic(w)}<div class="word">${hz(shown)}</div>`;
    };
    const answer = saysTrue => {
      if (ended) return;
      const ok = saysTrue === cur.isTrue;
      ok ? score++ : wrong++;
      markAnswer(cur.w, ok);
      beep(ok);
      app.querySelector("#score").textContent = score;
      card.classList.add(ok ? "good" : "bad");
      later(next, 250);
    };
    const tick = setInterval(() => {
      time--;
      app.querySelector("#sec").textContent = time;
      app.querySelector("#bar").style.width = (time / 60) * 100 + "%";
      if (time <= 0) end();
    }, 1000);
    const keys = e => {
      if (e.key === "ArrowLeft") answer(true);
      if (e.key === "ArrowRight") answer(false);
    };
    document.addEventListener("keydown", keys);
    onLeave(() => { clearInterval(tick); document.removeEventListener("keydown", keys); });

    function end() {
      ended = true;
      clearInterval(tick);
      document.removeEventListener("keydown", keys);
      const best = load("zhBest60", {});
      const isRecord = score > (best[t.id] || 0);
      if (isRecord) { best[t.id] = score; save("zhBest60", best); }
      const st = score >= 20 ? 3 : score >= 12 ? 2 : score > 0 ? 1 : 0;
      showResult({
        key: null, stars: st, back,
        line: `Đúng ${score} câu · Sai ${wrong} câu${isRecord ? " · 🏆 Kỷ lục mới!" : ` · Kỷ lục: ${best[t.id] || 0}`}`,
      });
    }

    app.querySelector("#yes").onclick = () => answer(true);
    app.querySelector("#no").onclick = () => answer(false);
    next();
  }
}

// ---------- Kết quả ----------
function showResult({ key, stars: st, line, back }) {
  if (key) stars.set(key, st);
  window.KW && KW.complete({ stars: st });
  if (st >= 2) celebrate();
  const msg = st === 3 ? "Tuyệt vời! Giỏi quá! 🏆" : st === 2 ? "Giỏi lắm! Cố thêm chút nữa nhé! 💪" : "Thử lại lần nữa nhé! 🌈";
  speak(st === 3 ? "太棒了！" : st === 2 ? "很好！" : "加油！", 0.9);
  app.innerHTML = `
    <div class="result">
      <h2>Hoàn thành!</h2>
      <div class="big-stars">${starStr(st)}</div>
      <p class="msg">${msg}</p>
      <p class="sub">${line}</p>
      <div class="row">
        <button class="btn big" id="again">🔁 Làm lại</button>
        <button class="btn alt big" id="back">${back === "#/" ? "🏠 Trang chủ" : "↩️ Quay lại"}</button>
      </div>
    </div>`;
  app.querySelector("#again").onclick = () => route();
  app.querySelector("#back").onclick = () => go(back);
}

// ---------- Pinyin: thanh điệu, thanh mẫu, vận mẫu ----------
function viewPinyin() {
  const s = stars.get();
  app.innerHTML = `
    <h2>🔤 Pinyin <span class="hz">拼音</span></h2>
    <p class="sub">Pinyin là cách ghi âm tiếng Trung bằng chữ cái Latin. Bấm vào ô để nghe.</p>

    <h3 class="center">🎵 4 thanh điệu</h3>
    <div class="tones">
      ${TONES.map((t, i) => `<button class="tone-card" data-say="${t.zh}">
        ${t.path ? `<svg viewBox="0 0 100 92" class="tone-svg"><path d="${t.path}" /></svg>` : `<div class="tone-dot">•</div>`}
        <div class="tmark">${t.py}</div>
        <div class="tname">${t.name}</div>
        <div class="muted">${t.how}<br><i>${t.like}</i></div>
        <div class="tex"><span class="hz">${t.zh}</span> ${t.vi}</div>
      </button>`).join("")}
    </div>
    <div class="row" style="margin:16px 0 8px">
      <button class="btn big" id="toneGame">🎧 Nghe và chọn thanh điệu ${starStr(s["pinyin:tone"] || 0)}</button>
    </div>

    <h3 class="center">Thanh mẫu (phụ âm đầu)</h3>
    <div class="abc">
      ${INITIALS.map(([p, zh, py]) => `<button class="abc-card" data-say="${zh}"><div class="L">${p}</div><div class="p hz">${zh}</div><div class="w">${py}</div></button>`).join("")}
    </div>
    <h3 class="center">Vận mẫu (vần)</h3>
    <div class="abc">
      ${FINALS.map(([p, zh, py]) => `<button class="abc-card" data-say="${zh}"><div class="L">${p}</div><div class="p hz">${zh}</div><div class="w">${py}</div></button>`).join("")}
    </div>
    <div class="tip" style="margin-top:18px">💡 <b>Mẹo cho người Việt:</b> <b>zh, ch, sh</b> uốn lưỡi (gần giống “tr, ch, s” miền Bắc đọc uốn lưỡi); <b>z, c, s</b> không uốn lưỡi; <b>q</b> đọc gần như “ch” bật hơi; <b>x</b> gần như “x”; <b>ü</b> tròn môi như đọc “uy”.</div>`;
  app.querySelectorAll("[data-say]").forEach(b => b.onclick = () => {
    app.querySelectorAll(".on").forEach(x => x.classList.remove("on"));
    b.classList.add("on");
    speak(b.dataset.say, 0.7);
  });
  app.querySelector("#toneGame").onclick = () => go("#/tones");
}

function viewToneGame() {
  const qs = Array.from({ length: 8 }, () => { const set = sample(TONE_SETS), k = Math.floor(Math.random() * 4); return { set, k }; });
  let qi = 0, correct = 0;
  const render = () => {
    const { set, k } = qs[qi];
    const ch = [...set.zh][k];
    app.innerHTML = `
      ${progressBar(qi, qs.length)}
      <div class="question">
        <p class="sub">Nghe và chọn đúng thanh điệu</p>
        <button class="btn speak big" id="say">🔊 Nghe lại</button>
      </div>
      <div class="options">
        ${set.py.map((p, i) => `<button class="opt" data-i="${i}"${i === k ? ' data-ok="1"' : ""}><span class="tmark">${p}</span><small class="muted">Thanh ${i + 1}</small></button>`).join("")}
      </div>`;
    speak(ch, 0.7);
    app.querySelector("#say").onclick = () => speak(ch, 0.7);
    app.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const ok = +b.dataset.i === k;
      app.querySelectorAll(".opt").forEach(x => {
        x.disabled = true;
        if (+x.dataset.i === k) { x.classList.add("correct"); x.insertAdjacentHTML("beforeend", `<span class="hz">${ch}</span>`); }
      });
      if (!ok) b.classList.add("wrong");
      if (ok) { correct++; addXp(XP_PER_CORRECT); }
      beep(ok);
      later(() => speak(ch, 0.7), 350);
      later(() => {
        qi++;
        if (qi < qs.length) render();
        else showResult({ key: "pinyin:tone", stars: ratioStars(correct, qs.length), line: `Nghe đúng ${correct}/${qs.length} thanh điệu`, back: "#/pinyin" });
      }, ok ? 1400 : 2200);
    });
  };
  render();
}

// ---------- Điều hướng ----------
function route() {
  viewId++;
  cleanups.forEach(fn => fn());
  cleanups = [];
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  window.scrollTo(0, 0);
  const [, page, rawId] = location.hash.split("/");
  let id = rawId;
  try { id = rawId && decodeURIComponent(rawId); } catch {}
  const t = id && topicById(id);
  if (page === "pinyin") return viewPinyin();
  if (page === "tones") return viewToneGame();
  if (writeRoute(page, id)) return;
  if (talkRoute(page, id)) return;
  if (page === "review") return viewReview();
  if (t) {
    if (page === "tf") return viewTF(t);
    if (page === "balloon") return viewBalloon(t);
    if (t.id !== "all") {
      if (page === "topic") return viewTopic(t);
      if (page === "learn") return viewLearn(t);
      if (page === "quiz" || page === "pick") return viewQuiz(t, page);
      if (page === "write") return viewTopicWrite(t);
      if (page === "memory") return viewMemory(t);
    }
  }
  viewHome();
}

document.getElementById("homeBtn").onclick = () => go("#/");
document.getElementById("pyBtn").onclick = () => { showPy = !showPy; save("zhShowPy", showPy); applyPy(); };
window.addEventListener("hashchange", route);
applyPy();
updateTopbar();

