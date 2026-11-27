// ===== Tiếng Trung giao tiếp cho người lớn =====
// Dùng chung các hàm tiện ích trong app.js (speak, later, addXp, showResult...) và write.js (viewWriter).

const talkById = id => TALK.find(l => l.id === id);
const TALK_MODES = [
  { m: "tphrase", ic: "📖", nm: "Mẫu câu", ds: "Nghe và đọc theo từng câu" },
  { m: "tdialog", ic: "💬", nm: "Hội thoại", ds: "Nghe cả bài hoặc nhập vai" },
  { m: "tspeak", ic: "🎤", nm: "Luyện nói", star: true },
  { m: "torder", ic: "🧩", nm: "Sắp xếp câu", star: true },
  { m: "treply", ic: "🤝", nm: "Chọn câu đáp", star: true },
  { m: "twrite", ic: "✍️", nm: "Viết chữ", star: true },
];
const TALK_STAR_MODES = TALK_MODES.filter(m => m.star);
const talkKey = (l, m) => `talk-${l.id}:${m}`;
const sentence = (p, big = false) => `<div class="pzh hz ${big ? "big" : ""}">${p.zh}</div><div class="py">${p.py}</div>`;

// ---------- Nhận giọng nói ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognizer = null;
function listenOnce(onDone) {
  if (!SR) return onDone({ error: "unsupported" });
  if (recognizer) try { recognizer.abort(); } catch {}
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  const r = new SR();
  recognizer = r;
  r.lang = "zh-CN";
  r.interimResults = false;
  r.maxAlternatives = 3;
  let got = false;
  r.onresult = e => { got = true; onDone({ texts: [...e.results[0]].map(a => a.transcript) }); };
  r.onerror = e => { if (!got) { got = true; onDone({ error: e.error }); } };
  r.onend = () => { if (!got) { got = true; onDone({ error: "no-speech" }); } recognizer = null; };
  r.start();
  onLeave(() => { try { r.abort(); } catch {} });
}
const SR_ERRORS = {
  "unsupported": "Trình duyệt này chưa hỗ trợ nhận giọng nói. Hãy mở bằng Chrome hoặc Edge.",
  "not-allowed": "Chưa được phép dùng micro. Hãy bấm vào biểu tượng 🔒 trên thanh địa chỉ để cho phép.",
  "no-speech": "Chưa nghe thấy gì. Hãy bấm 🎤 và nói lại nhé.",
  "audio-capture": "Không tìm thấy micro.",
  "network": "Cần kết nối mạng để nhận giọng nói.",
};

// So khớp câu nói với câu mẫu theo từng chữ Hán (dãy con chung dài nhất).
// Chuẩn hóa cho dễ tính: số 3 = 三, 两 = 二, 她/它 = 他, 得/地 = 的...
const CN_DIGITS = "零一二三四五六七八九";
function numToZh(s) {
  const n = +s;
  if (s.length > 3 || isNaN(n)) return [...s].map(d => CN_DIGITS[+d]).join("");
  if (n < 10) return CN_DIGITS[n];
  if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return (t === 1 ? "" : CN_DIGITS[t]) + "十" + (o ? CN_DIGITS[o] : ""); }
  const h = Math.floor(n / 100), r = n % 100;
  return CN_DIGITS[h] + "百" + (r === 0 ? "" : r < 10 ? "零" + CN_DIGITS[r] : r < 20 ? "一" + numToZh(String(r)) : numToZh(String(r)));
}
const SAME = { "两": "二", "她": "他", "它": "他", "得": "的", "地": "的", "您": "你", "哪": "那" };
const normChar = c => SAME[c] || c;
const normZh = s => [...s.replace(/\d+/g, numToZh)].filter(c => HAN.test(c)).map(normChar);
function compareSpeech(target, heard) {
  const display = [...target];
  const T = [], owner = [];
  display.forEach((c, i) => { if (HAN.test(c)) { T.push(normChar(c)); owner.push(i); } });
  const H = normZh(heard);
  const dp = Array.from({ length: T.length + 1 }, () => new Array(H.length + 1).fill(0));
  for (let i = T.length - 1; i >= 0; i--)
    for (let j = H.length - 1; j >= 0; j--)
      dp[i][j] = T[i] === H[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Array(T.length).fill(false);
  for (let i = 0, j = 0; i < T.length && j < H.length;) {
    if (T[i] === H[j]) { hit[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  const okDisplay = display.map((_, i) => { const k = owner.indexOf(i); return k < 0 ? null : hit[k]; });
  return { score: T.length ? dp[0][0] / T.length : 0, display, okDisplay };
}

// Tách câu thành các từ (dùng bộ tách từ có sẵn của trình duyệt, nếu không có thì tách từng chữ)
const zhSeg = window.Intl && Intl.Segmenter ? new Intl.Segmenter("zh", { granularity: "word" }) : null;
const zhWords = s => zhSeg ? [...zhSeg.segment(s)].filter(x => x.isWordLike).map(x => x.segment) : hanChars(s);

// Đọc một câu, xong thì gọi cb (có dự phòng khi trình duyệt không báo "đã đọc xong")
function speakThen(text, cb, opts = {}) {
  let fired = false;
  const done = () => { if (!fired) { fired = true; cb && cb(); } };
  speak(text, opts.rate || 0.85, { voice: opts.voice, onend: done });
  later(done, 1500 + [...text].length * 350);
}

// ---------- Trang danh sách bài ----------
function viewTalkHome() {
  const s = stars.get();
  app.innerHTML = `
    <div class="talk-hero">
      <div class="talk-hero-ic">🗣️</div>
      <div>
        <h2>Tiếng Trung giao tiếp</h2>
        <p>Dành cho người lớn mới bắt đầu: học mẫu câu thông dụng kèm pinyin, nghe hội thoại, nhập vai, luyện phát âm có chấm điểm và tập viết chữ.</p>
      </div>
    </div>
    <div class="tip">💡 <b>Cách học hiệu quả:</b> mỗi ngày 1 bài, khoảng 15 phút. Học <b>Mẫu câu</b> → nghe <b>Hội thoại</b> → <b>Nhập vai</b> → làm các bài luyện để lấy sao. Chưa quen thanh điệu? Xem trang <a href="#/pinyin">Pinyin</a> trước.</div>
    <div class="talk-grid">
      ${TALK.map((l, i) => {
        const st = TALK_STAR_MODES.reduce((a, m) => a + (s[talkKey(l, m.m)] || 0), 0);
        return `<button class="talk-card" style="--c:${l.bg}" data-go="#/talk/${l.id}">
          <span class="num">${i + 1}</span>
          <span class="ic">${l.icon}</span>
          <span class="txt"><b>${l.name}</b><small><span class="hz">${l.nameZh}</span> · ${l.phrases.length} mẫu câu</small></span>
          <span class="st">⭐ ${st}/${TALK_STAR_MODES.length * 3}</span>
        </button>`;
      }).join("")}
    </div>`;
  app.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
}

// ---------- Trang một bài ----------
function viewTalkLesson(l) {
  const s = stars.get();
  app.innerHTML = `
    <h2>${l.icon} ${l.name}</h2>
    <p class="sub"><span class="hz">${l.nameZh}</span> · ${l.phrases.length} mẫu câu · hội thoại ${l.dialogue.length} câu · ${[...l.write].length} chữ để viết</p>
    <div class="modes">
      ${TALK_MODES.map(m => `<button class="mode-btn" data-m="${m.m}">
        <div class="ic">${m.ic}</div><div class="nm">${m.nm}</div>
        <div class="ds">${m.star ? starStr(s[talkKey(l, m.m)] || 0) : m.ds}</div>
      </button>`).join("")}
    </div>
    <div class="row" style="margin-top:20px"><button class="btn alt" id="all">📚 Tất cả bài giao tiếp</button></div>`;
  app.querySelectorAll("[data-m]").forEach(b => b.onclick = () => go(`#/${b.dataset.m}/${l.id}`));
  app.querySelector("#all").onclick = () => go("#/talk");
}

// ---------- Mẫu câu ----------
function viewTalkPhrases(l) {
  app.innerHTML = `
    <h2>📖 ${l.name}</h2>
    <p class="sub">Bấm 🔊 để nghe, 🐢 để nghe chậm. Hãy đọc to theo sau mỗi câu.</p>
    <div class="row" style="margin-bottom:16px">
      <button class="btn speak" id="playAll">▶️ Nghe tất cả</button>
      <button class="btn alt" id="toggleVi">👁️ Ẩn/hiện tiếng Việt</button>
    </div>
    <div class="phrase-list" id="list">
      ${l.phrases.map((p, i) => `<div class="phrase" data-i="${i}">
        <div class="ptext">${sentence(p)}<div class="pvi">${p.vi}</div></div>
        <button class="icon-btn" data-say="${i}" aria-label="Nghe">🔊</button>
        <button class="icon-btn" data-slow="${i}" aria-label="Nghe chậm">🐢</button>
      </div>`).join("")}
    </div>
    <div class="row" style="margin-top:20px">
      <button class="btn" id="next">💬 Sang phần Hội thoại</button>
    </div>`;
  const rows = [...app.querySelectorAll(".phrase")];
  const mark = i => rows.forEach((r, k) => r.classList.toggle("on", k === i));
  app.querySelectorAll("[data-say]").forEach(b => b.onclick = () => { mark(+b.dataset.say); speak(l.phrases[+b.dataset.say].zh, 0.85); });
  app.querySelectorAll("[data-slow]").forEach(b => b.onclick = () => { mark(+b.dataset.slow); speak(l.phrases[+b.dataset.slow].zh, 0.5); });
  app.querySelector("#toggleVi").onclick = () => app.querySelector("#list").classList.toggle("hide-vi");
  app.querySelector("#next").onclick = () => go(`#/tdialog/${l.id}`);
  app.querySelector("#playAll").onclick = () => {
    let i = 0;
    const step = () => {
      if (i >= l.phrases.length) return mark(-1);
      mark(i);
      rows[i].scrollIntoView({ block: "nearest", behavior: "smooth" });
      // đọc câu, chờ một khoảng để người học nhắc lại
      speakThen(l.phrases[i].zh, () => { i++; later(step, 2400); });
    };
    step();
  };
}

// ---------- Hội thoại: nghe cả bài / nhập vai ----------
function viewTalkDialog(l) {
  const bubble = (line, idx, extra = "") => `
    <div class="bubble ${line.who === "A" ? "left" : "right"} ${extra}" data-i="${idx}">
      <div class="who">${l.roles[line.who]}</div>
      <div class="ben hz">${line.zh}</div>
      <div class="py">${line.py}</div>
      <div class="bvi">${line.vi}</div>
    </div>`;

  const showMenu = () => {
    app.innerHTML = `
      <h2>💬 ${l.name}</h2>
      <p class="sub">${l.roles.A} (A) và ${l.roles.B} (B)</p>
      <div class="row" style="margin-bottom:16px">
        <button class="btn speak" id="play">▶️ Nghe cả bài</button>
        <button class="btn alt" id="toggleVi">👁️ Ẩn/hiện tiếng Việt</button>
      </div>
      <div class="chat" id="chat">${l.dialogue.map((d, i) => bubble(d, i)).join("")}</div>
      <h3 class="center">🎭 Nhập vai</h3>
      <p class="sub">Máy đóng một vai, bạn nói phần của vai còn lại.</p>
      <div class="row">
        <button class="btn" data-role="A">Tôi đóng vai ${l.roles.A}</button>
        <button class="btn" data-role="B">Tôi đóng vai ${l.roles.B}</button>
      </div>`;
    const bubbles = [...app.querySelectorAll(".bubble")];
    bubbles.forEach(b => b.onclick = () => speak(l.dialogue[+b.dataset.i].zh, 0.85, { voice: l.dialogue[+b.dataset.i].who === "B" ? "alt" : null }));
    app.querySelector("#toggleVi").onclick = () => app.querySelector("#chat").classList.toggle("hide-vi");
    app.querySelector("#play").onclick = () => {
      let i = 0;
      const step = () => {
        bubbles.forEach((b, k) => b.classList.toggle("on", k === i));
        if (i >= l.dialogue.length) return;
        bubbles[i].scrollIntoView({ block: "nearest", behavior: "smooth" });
        const d = l.dialogue[i];
        speakThen(d.zh, () => { i++; later(step, 500); }, { voice: d.who === "B" ? "alt" : null });
      };
      step();
    };
    app.querySelectorAll("[data-role]").forEach(b => b.onclick = () => rolePlay(b.dataset.role));
  };

  const rolePlay = me => {
    let i = 0, hideZh = false;
    app.innerHTML = `
      <h2>🎭 Nhập vai: ${l.roles[me]}</h2>
      <p class="sub">Đến lượt bạn thì đọc to câu của mình. ${SR ? "Bấm 🎤 để máy chấm phát âm." : ""}</p>
      <label class="check"><input type="checkbox" id="hideZh"> Thử thách: ẩn câu tiếng Trung của tôi (chỉ xem nghĩa tiếng Việt)</label>
      <div class="chat" id="chat"></div>
      <div class="turn" id="turn"></div>`;
    const chat = app.querySelector("#chat"), turn = app.querySelector("#turn");
    app.querySelector("#hideZh").onchange = e => { hideZh = e.target.checked; };

    const step = () => {
      if (i >= l.dialogue.length) {
        turn.innerHTML = `<p class="msg center">🎉 Hoàn thành hội thoại!</p>
          <div class="row"><button class="btn" id="again">🔁 Nhập vai lại</button><button class="btn alt" id="swap">🔄 Đổi vai</button><button class="btn alt" id="back">↩️ Quay lại</button></div>`;
        celebrate();
        turn.querySelector("#again").onclick = () => rolePlay(me);
        turn.querySelector("#swap").onclick = () => rolePlay(me === "A" ? "B" : "A");
        turn.querySelector("#back").onclick = showMenu;
        return;
      }
      const d = l.dialogue[i];
      if (d.who !== me) {
        chat.insertAdjacentHTML("beforeend", bubble(d, i));
        chat.lastElementChild.scrollIntoView({ block: "nearest", behavior: "smooth" });
        turn.innerHTML = `<p class="muted center">🔊 ${l.roles[d.who]} đang nói…</p>`;
        speakThen(d.zh, () => { i++; later(step, 400); }, { voice: d.who === "B" ? "alt" : null });
      } else {
        turn.innerHTML = `
          <div class="my-turn">
            <div class="muted">Đến lượt bạn (${l.roles[me]}):</div>
            <div class="mvi">${d.vi}</div>
            <div class="men ${hideZh ? "blur" : ""}" id="men">${sentence(d, true)}</div>
            <div id="fb"></div>
            <div class="row">
              <button class="btn speak" id="hint">🔊 Nghe mẫu</button>
              ${SR ? `<button class="btn mic" id="mic">🎤 Nói</button>` : ""}
              <button class="btn alt" id="nextLine">Tiếp ▶</button>
            </div>
          </div>`;
        const men = turn.querySelector("#men");
        men.onclick = () => men.classList.remove("blur");
        turn.querySelector("#hint").onclick = () => { men.classList.remove("blur"); speak(d.zh, 0.8); };
        turn.querySelector("#nextLine").onclick = () => {
          chat.insertAdjacentHTML("beforeend", bubble(d, i, "mine"));
          i++;
          step();
        };
        if (SR) turn.querySelector("#mic").onclick = () => recordAndScore(d.zh, turn.querySelector("#fb"), turn.querySelector("#mic"));
      }
    };
    step();
  };

  showMenu();
}

// Ghi âm một câu, hiển thị điểm và tô màu từng chữ. Trả về điểm qua cb.
function recordAndScore(target, fbEl, micBtn, cb) {
  micBtn.classList.add("rec");
  micBtn.textContent = "🔴 Đang nghe…";
  fbEl.innerHTML = "";
  listenOnce(res => {
    micBtn.classList.remove("rec");
    micBtn.textContent = "🎤 Nói lại";
    if (res.error) {
      fbEl.innerHTML = `<p class="fb warn">${SR_ERRORS[res.error] || "Có lỗi khi nhận giọng nói, hãy thử lại."}</p>`;
      return cb && cb(null);
    }
    const best = res.texts.map(t => ({ t, ...compareSpeech(target, t) })).sort((a, b) => b.score - a.score)[0];
    const pct = Math.round(best.score * 100);
    const verdict = pct >= 85 ? "🌟 Rất tốt!" : pct >= 60 ? "👍 Khá tốt, thử nói rõ hơn các chữ màu đỏ." : "💪 Hãy nghe mẫu rồi nói lại nhé.";
    fbEl.innerHTML = `
      <div class="fb">
        <div class="score ${pct >= 85 ? "good" : pct >= 60 ? "ok" : "low"}">${pct}%</div>
        <div>
          <div class="words hz">${best.display.map((c, k) => best.okDisplay[k] === null ? c : `<span class="${best.okDisplay[k] ? "w-ok" : "w-miss"}">${c}</span>`).join("")}</div>
          <div class="muted">Máy nghe được: “${best.t}”</div>
          <div><b>${verdict}</b></div>
        </div>
      </div>`;
    beep(pct >= 60);
    cb && cb(pct);
  });
}

// ---------- Luyện nói ----------
function viewTalkSpeak(l) {
  const qs = shuffle(l.phrases).slice(0, 6);
  const best = new Array(qs.length).fill(0);
  let qi = 0;
  const render = () => {
    const p = qs[qi];
    app.innerHTML = `
      ${progressBar(qi, qs.length)}
      <div class="speak-card">
        <div class="muted">Câu ${qi + 1}/${qs.length} · Hãy nói câu này bằng tiếng Trung:</div>
        <div class="mvi">${p.vi}</div>
        <div class="men">${sentence(p, true)}</div>
        <div id="fb"></div>
        <div class="row">
          <button class="btn speak" id="hint">🔊 Nghe mẫu</button>
          <button class="btn alt" id="slow">🐢</button>
          ${SR ? `<button class="btn mic big" id="mic">🎤 Nói</button>` : ""}
        </div>
        ${SR ? "" : `<p class="fb warn">${SR_ERRORS.unsupported} Bạn vẫn có thể nghe mẫu, tự đọc to rồi bấm “Tôi đã nói được”.</p>`}
        <div class="row" style="margin-top:12px">
          ${SR ? "" : `<button class="btn" id="self">✅ Tôi đã nói được</button>`}
          <button class="btn alt" id="next">${qi === qs.length - 1 ? "Xem kết quả" : "Câu tiếp ▶"}</button>
        </div>
      </div>`;
    app.querySelector("#hint").onclick = () => speak(p.zh, 0.8);
    app.querySelector("#slow").onclick = () => speak(p.zh, 0.5);
    if (SR) {
      app.querySelector("#mic").onclick = () => recordAndScore(p.zh, app.querySelector("#fb"), app.querySelector("#mic"), pct => {
        if (pct == null) return;
        if (pct >= 60 && best[qi] < 60) addXp(XP_PER_CORRECT);
        best[qi] = Math.max(best[qi], pct);
      });
    } else {
      app.querySelector("#self").onclick = () => { if (best[qi] < 60) addXp(XP_PER_CORRECT); best[qi] = 80; next(); };
    }
    const next = () => {
      qi++;
      if (qi < qs.length) return render();
      const avg = Math.round(best.reduce((a, b) => a + b, 0) / qs.length);
      showResult({
        key: talkKey(l, "tspeak"), stars: avg >= 85 ? 3 : avg >= 65 ? 2 : avg > 0 ? 1 : 0,
        line: `Điểm phát âm trung bình: ${avg}%`, back: `#/talk/${l.id}`,
      });
    };
    app.querySelector("#next").onclick = next;
    speak(p.zh, 0.8);
  };
  render();
}

// ---------- Sắp xếp câu ----------
function viewTalkOrder(l) {
  const qs = shuffle([...l.phrases, ...l.dialogue].filter(p => { const n = zhWords(p.zh).length; return n >= 3 && n <= 9; })).slice(0, 6);
  let qi = 0, correct = 0;
  const render = () => {
    const p = qs[qi];
    const words = zhWords(p.zh);
    let tiles = shuffle(words.map((w, i) => ({ w, i })));
    if (tiles.every((t, k) => t.w === words[k])) tiles.reverse();
    let picked = [], firstTry = true;

    const draw = () => {
      app.innerHTML = `
        ${progressBar(qi, qs.length)}
        <div class="speak-card">
          <div class="muted">Sắp xếp các từ thành câu đúng:</div>
          <div class="mvi">${p.vi}</div>
          <div class="answer-line" id="line">${picked.map((t, k) => `<button class="wtile placed hz" data-k="${k}">${tiles[t].w}</button>`).join("") || `<span class="muted">Chạm vào các từ bên dưới…</span>`}</div>
          <div class="word-bank">${tiles.map((t, k) => `<button class="wtile hz ${picked.includes(k) ? "used" : ""}" data-t="${k}">${t.w}</button>`).join("")}</div>
          <div class="row"><button class="btn alt" id="clear">↩️ Làm lại</button><button class="btn speak" id="hint">🔊 Gợi ý</button></div>
        </div>`;
      app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
        picked.push(+b.dataset.t);
        speak(tiles[+b.dataset.t].w, 0.8);
        if (picked.length === tiles.length) check(); else draw();
      });
      app.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { picked.splice(+b.dataset.k, 1); draw(); });
      app.querySelector("#clear").onclick = () => { picked = []; draw(); };
      app.querySelector("#hint").onclick = () => { firstTry = false; speak(p.zh, 0.75); };
    };
    const check = () => {
      draw();
      const line = app.querySelector("#line");
      if (picked.map(k => tiles[k].w).join("") === words.join("")) {
        line.classList.add("win");
        line.insertAdjacentHTML("afterend", `<div class="center">${sentence(p)}</div>`);
        if (firstTry) { correct++; addXp(XP_PER_CORRECT); }
        beep(true);
        speak(p.zh, 0.85);
        later(() => {
          qi++;
          if (qi < qs.length) render();
          else showResult({ key: talkKey(l, "torder"), stars: ratioStars(correct, qs.length), line: `Đúng ngay lần đầu ${correct}/${qs.length} câu`, back: `#/talk/${l.id}` });
        }, 2200);
      } else {
        firstTry = false;
        line.classList.add("fail");
        beep(false);
        later(() => { picked = []; draw(); }, 900);
      }
    };
    draw();
  };
  render();
}

// ---------- Chọn câu đáp ----------
function viewTalkReply(l) {
  const pairs = l.dialogue.slice(0, -1).map((d, i) => ({ prompt: d, answer: l.dialogue[i + 1] }));
  const others = TALK.filter(x => x.id !== l.id).flatMap(x => x.dialogue);
  const qs = shuffle(pairs).slice(0, 6);
  let qi = 0, correct = 0;
  const render = () => {
    const { prompt, answer } = qs[qi];
    const opts = shuffle([answer, ...shuffle(others).slice(0, 3)]);
    app.innerHTML = `
      ${progressBar(qi, qs.length)}
      <div class="speak-card">
        <div class="muted">${l.roles[prompt.who]} nói:</div>
        <div class="chat"><div class="bubble left on"><div class="ben hz">${prompt.zh}</div><div class="py">${prompt.py}</div><div class="bvi">${prompt.vi}</div></div></div>
        <div class="muted">Bạn (${l.roles[answer.who]}) sẽ đáp lại thế nào?</div>
      </div>
      <div class="reply-opts">
        ${opts.map((o, k) => `<button class="reply" data-k="${k}"><span class="ren hz">${o.zh}</span><span class="py">${o.py}</span><span class="rvi">${o.vi}</span></button>`).join("")}
      </div>`;
    speak(prompt.zh, 0.85);
    app.querySelector(".bubble").onclick = () => speak(prompt.zh, 0.85);
    app.querySelectorAll(".reply").forEach(b => b.onclick = () => {
      const ok = opts[+b.dataset.k] === answer;
      app.querySelectorAll(".reply").forEach(x => {
        x.disabled = true;
        x.classList.add("reveal");
        if (opts[+x.dataset.k] === answer) x.classList.add("correct");
      });
      if (!ok) b.classList.add("wrong");
      if (ok) { correct++; addXp(XP_PER_CORRECT); }
      beep(ok);
      later(() => speak(answer.zh, 0.85, { voice: "alt" }), 300);
      later(() => {
        qi++;
        if (qi < qs.length) render();
        else showResult({ key: talkKey(l, "treply"), stars: ratioStars(correct, qs.length), line: `Chọn đúng ${correct}/${qs.length} câu`, back: `#/talk/${l.id}` });
      }, ok ? 2400 : 3400);
    });
  };
  render();
}

// ---------- Viết chữ: các chữ quan trọng của bài, kèm câu ví dụ ----------
function viewTalkWrite(l) {
  const lines = [...l.phrases, ...l.dialogue];
  const items = [...new Set(hanChars(l.write))].map(c => {
    const ex = lines.find(p => p.zh.includes(c));
    return { c, py: CHAR_INFO[c]?.py || "", vi: CHAR_INFO[c]?.vi || "", ctx: ex ? { zh: ex.zh, py: ex.py, vi: ex.vi } : null };
  });
  viewWriter({ items, title: `${l.icon} ${l.name}`, key: talkKey(l, "twrite"), back: `#/talk/${l.id}` });
}

// ---------- Điều hướng cho phần giao tiếp ----------
function talkRoute(page, id) {
  if (page === "talk" && !id) { viewTalkHome(); return true; }
  const l = id && talkById(id);
  if (!l) return false;
  const views = { talk: viewTalkLesson, tphrase: viewTalkPhrases, tdialog: viewTalkDialog, tspeak: viewTalkSpeak, torder: viewTalkOrder, treply: viewTalkReply, twrite: viewTalkWrite };
  if (!views[page]) return false;
  views[page](l);
  return true;
}
