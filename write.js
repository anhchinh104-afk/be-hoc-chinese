// ===== Luyện viết chữ Hán =====
// Dùng thư viện Hanzi Writer (hanziwriter.org) để vẽ thứ tự nét và chấm từng nét người học viết.
// Khi không tải được thư viện/dữ liệu nét (mất mạng), chuyển sang bảng viết tự do có chữ mờ để tô.

const HAN = /\p{Script=Han}/u;
const hanChars = s => [...s].filter(c => HAN.test(c));

// Tra nghĩa & pinyin của từng chữ
const CHAR_INFO = {};
WRITE_SETS.forEach(g => g.chars.forEach(([c, py, vi]) => { if (!CHAR_INFO[c]) CHAR_INFO[c] = { py, vi }; }));
ALL_WORDS.forEach(w => { if ([...w.zh].length === 1 && !CHAR_INFO[w.zh]) CHAR_INFO[w.zh] = { py: w.py, vi: w.vi }; });

// Một từ (vd 苹果) → các mục luyện viết từng chữ, kèm ngữ cảnh là cả từ
function wordItems(w) {
  const chars = [...w.zh], sy = w.py.split(" ");
  return chars.map((c, i) => ({
    c, py: sy.length === chars.length ? sy[i] : CHAR_INFO[c]?.py || "",
    vi: CHAR_INFO[c]?.vi || (chars.length === 1 ? w.vi : ""),
    ctx: chars.length > 1 ? { zh: w.zh, py: w.py, vi: w.vi } : null,
  }));
}
// Chuỗi bất kỳ → các mục luyện viết (nếu là một từ có trong bài học thì kèm ngữ cảnh)
function textItems(text) {
  const w = ALL_WORDS.find(x => x.zh === text);
  if (w) return wordItems(w);
  return hanChars(text).map(c => ({ c, py: CHAR_INFO[c]?.py || "", vi: CHAR_INFO[c]?.vi || "", ctx: null }));
}

const writeBest = () => load("zhWrite", {});
function saveWriteBest(c, st) {
  const m = writeBest();
  m[c] = Math.max(m[c] || 0, st);
  save("zhWrite", m);
}

// Ô chữ điền (米字格): khung đỏ, đường kẻ chéo và chữ thập nét đứt
const tzgSvg = () => `<svg class="tzg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <rect x="0.75" y="0.75" width="98.5" height="98.5" class="frame"/>
  <line x1="0" y1="50" x2="100" y2="50"/><line x1="50" y1="0" x2="50" y2="100"/>
  <line x1="0" y1="0" x2="100" y2="100"/><line x1="100" y1="0" x2="0" y2="100"/></svg>`;

// ---------- Màn hình luyện viết: một hoặc nhiều chữ ----------
// items: [{ c, py, vi, ctx? }], key: khóa lưu sao (có thể null), back: trang quay lại
function viewWriter({ items, title, key, back }) {
  if (!items.length) { toast("Không có chữ Hán nào để luyện."); return go("#/write"); }
  let idx = 0;
  const results = new Array(items.length).fill(0);
  let token = 0; // mỗi lần vẽ lại sẽ tăng, để bỏ qua callback của chữ cũ

  const render = () => {
    const my = ++token, vid = viewId;
    const alive = () => my === token && vid === viewId;
    const it = items[idx];
    const size = Math.round(Math.max(220, Math.min(340, app.clientWidth - 8)));
    const best = writeBest()[it.c] || 0;
    app.innerHTML = `
      ${items.length > 1 ? progressBar(idx, items.length) : ""}
      <h2>✍️ ${title}</h2>
      <div class="write-wrap">
        <div class="write-info">
          ${it.ctx ? `<button class="ctx" id="ctx" title="Nghe cả từ">
              <span class="hz">${[...it.ctx.zh].map(ch => `<span class="${ch === it.c ? "cur" : ""}">${ch}</span>`).join("")}</span>
              <span class="py">${it.ctx.py}</span><span class="muted">${it.ctx.vi}</span></button>` : ""}
          <div class="char-meta">
            <span class="hz cm-c">${it.c}</span>
            <span class="cm-txt">${it.py ? `<b class="py-keep">${it.py}</b>` : ""}${it.vi ? `<span>${it.vi}</span>` : ""}
              <span class="muted" id="strokeInfo"></span><span class="muted">Tốt nhất: ${starStr(best)}</span></span>
          </div>
        </div>
        <div class="pad" id="pad" style="width:${size}px;height:${size}px">${tzgSvg()}<div id="hw" class="hw"></div></div>
        <div class="wstatus" id="wstatus">⏳ Đang tải nét chữ…</div>
        <div class="row wmodes">
          <button class="btn speak" id="say" aria-label="Nghe">🔊</button>
          <button class="btn alt" data-mode="anim">▶️ Xem cách viết</button>
          <button class="btn alt" data-mode="trace">✍️ Tô theo mẫu</button>
          <button class="btn alt" data-mode="recall">🧠 Viết thuộc lòng</button>
        </div>
        <div class="row" style="margin-top:14px">
          ${idx > 0 ? `<button class="btn alt" id="prev">⬅️</button>` : ""}
          <button class="btn" id="next">${idx === items.length - 1 ? "✅ Xong" : "Chữ tiếp ▶"}</button>
        </div>
      </div>`;

    const status = html => { if (alive()) app.querySelector("#wstatus").innerHTML = html; };
    const setMode = m => app.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    app.querySelector("#say").onclick = () => speak(it.c, 0.7);
    const ctxBtn = app.querySelector("#ctx");
    if (ctxBtn) ctxBtn.onclick = () => speak(it.ctx.zh);
    if (idx > 0) app.querySelector("#prev").onclick = () => { idx--; render(); };
    app.querySelector("#next").onclick = () => {
      idx++;
      if (idx < items.length) return render();
      const done = results.filter(Boolean).length;
      const avg = results.reduce((a, b) => a + b, 0) / items.length;
      showResult({ key, stars: Math.round(avg), line: `Viết xong ${done}/${items.length} chữ`, back });
    };

    // Ghi nhận khi viết xong một chữ
    const finishChar = st => {
      if (!results[idx]) addXp(XP_PER_CORRECT);
      results[idx] = Math.max(results[idx], st);
      saveWriteBest(it.c, st);
      beep(st >= 2);
      later(() => speak(it.ctx ? it.ctx.zh : it.c), 300);
    };

    // ---- Dự phòng: bảng viết tự do có chữ mờ ----
    const freeDraw = reason => {
      if (!alive()) return;
      const pad = app.querySelector("#pad");
      const dpr = window.devicePixelRatio || 1;
      pad.innerHTML = `${tzgSvg()}<div class="ghost hz" style="font-size:${size * 0.78}px">${it.c}</div>
        <canvas width="${size * dpr}" height="${size * dpr}"></canvas>`;
      app.querySelector(".wmodes").innerHTML = `<button class="btn speak" id="say2">🔊</button><button class="btn alt" id="clear">🧽 Xóa</button>`;
      app.querySelector("#say2").onclick = () => speak(it.c, 0.7);
      status(`⚠️ ${reason}<br>Bạn vẫn có thể tô theo chữ mờ bên trên.`);
      const cv = pad.querySelector("canvas"), g = cv.getContext("2d");
      g.scale(dpr, dpr);
      g.lineCap = g.lineJoin = "round";
      g.lineWidth = Math.max(6, size / 28);
      g.strokeStyle = "#2E7BD8";
      let drawing = false;
      const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.onpointerdown = e => { drawing = true; cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...pos(e)); };
      cv.onpointermove = e => { if (!drawing) return; g.lineTo(...pos(e)); g.stroke(); };
      cv.onpointerup = cv.onpointercancel = () => {
        if (drawing && !results[idx]) { results[idx] = 1; addXp(XP_PER_CORRECT); }
        drawing = false;
      };
      app.querySelector("#clear").onclick = () => g.clearRect(0, 0, size, size);
    };

    if (!window.HanziWriter) return freeDraw("Không tải được thư viện viết chữ (cần kết nối mạng).");

    let strokes = 0, ready = false;
    const writer = HanziWriter.create(app.querySelector("#hw"), it.c, {
      width: size, height: size, padding: Math.round(size * 0.05),
      showCharacter: false, showOutline: true,
      strokeColor: "#3B2F63", radicalColor: "#E85D3C", outlineColor: "#E6DFF7",
      highlightColor: "#4F9CF9", drawingColor: "#2E7BD8", drawingWidth: Math.max(14, size / 18),
      strokeAnimationSpeed: 1, delayBetweenStrokes: 220,
      showHintAfterMisses: 2, highlightOnComplete: true,
      onLoadCharDataSuccess: data => {
        if (!alive()) return;
        ready = true;
        strokes = data.strokes.length;
        app.querySelector("#strokeInfo").textContent = `${strokes} nét`;
        animate(true);
      },
      onLoadCharDataError: () => freeDraw("Chưa có dữ liệu nét cho chữ này, hoặc đang mất mạng."),
    });
    onLeave(() => { try { writer.cancelQuiz(); } catch {} });

    const animate = thenTrace => {
      if (!ready) return;
      setMode("anim");
      writer.cancelQuiz();
      writer.hideCharacter({ duration: 0 });
      writer.showOutline();
      status("👀 Xem thứ tự các nét. <span class='muted'>Nét màu cam là bộ thủ.</span>");
      writer.animateCharacter({
        onComplete: () => {
          if (!alive()) return;
          if (thenTrace) later(() => alive() && quiz(true), 700);
          else status("Giờ bạn thử viết nhé! Bấm <b>✍️ Tô theo mẫu</b> hoặc <b>🧠 Viết thuộc lòng</b>.");
        },
      });
    };

    // outline = true: tô theo nét mờ (tối đa 2 sao); false: viết thuộc lòng (tối đa 3 sao)
    const quiz = outline => {
      if (!ready) return;
      setMode(outline ? "trace" : "recall");
      writer.cancelQuiz();
      writer.hideCharacter({ duration: 0 });
      outline ? writer.showOutline() : writer.hideOutline();
      status(outline
        ? `✍️ Dùng chuột hoặc ngón tay tô lên nét mờ, viết <b>đúng thứ tự nét</b>. (${strokes} nét)`
        : `🧠 Tự viết theo trí nhớ. Sai 2 lần một nét sẽ có gợi ý. (${strokes} nét)`);
      writer.quiz({
        onCorrectStroke: d => status(`✅ Đúng nét ${d.strokeNum + 1}/${strokes}${d.strokesRemaining ? "" : ""}`),
        onMistake: d => status(`❌ Chưa đúng nét ${d.strokeNum + 1}. ${d.mistakesOnStroke >= 2 ? "Nhìn nét nhấp nháy để biết cách viết." : "Thử lại nhé!"}`),
        onComplete: d => {
          if (!alive()) return;
          const m = d.totalMistakes;
          const st = outline ? (m === 0 ? 2 : 1) : (m === 0 ? 3 : m <= 2 ? 2 : 1);
          finishChar(st);
          if (st >= 2) celebrate();
          status(`🎉 Viết xong! Sai ${m} lần · ${starStr(st)}${outline ? "<br>Thử <b>🧠 Viết thuộc lòng</b> để được 3 sao!" : ""}`);
        },
      });
    };

    app.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => {
      const m = b.dataset.mode;
      if (m === "anim") animate(false); else quiz(m === "trace");
    });
  };
  render();
}

// ---------- Trang chính luyện viết ----------
function viewWriteHub() {
  const best = writeBest();
  const tile = ([c, py, vi]) => `<button class="hz-tile ${best[c] ? "done" : ""}" data-c="${c}" title="${vi}">
      <span class="hz">${c}</span><span class="py">${py}</span>${best[c] ? `<span class="tst">${"★".repeat(best[c])}</span>` : ""}</button>`;
  app.innerHTML = `
    <div class="talk-hero write-hero">
      <div class="talk-hero-ic">✍️</div>
      <div>
        <h2>Luyện viết chữ Hán</h2>
        <p>Xem máy viết mẫu từng nét → tô theo nét mờ → tự viết theo trí nhớ. Máy chấm đúng/sai từng nét và nhắc khi viết sai thứ tự.</p>
      </div>
    </div>
    <div class="write-search">
      <input id="hzIn" type="text" placeholder="Gõ chữ Hán muốn luyện, ví dụ: 中国" autocomplete="off" />
      <button class="btn" id="hzGo">✍️ Luyện</button>
    </div>

    <h3 class="center">📏 Quy tắc viết đúng thứ tự nét (bút thuận)</h3>
    <div class="rules">
      ${STROKE_RULES.map((r, i) => `<button class="rule" data-c="${r.zh}"><span class="num">${i + 1}</span><span class="hz">${r.zh}</span><span>${r.rule}</span></button>`).join("")}
    </div>

    ${WRITE_SETS.map(g => {
      const n = g.chars.filter(([c]) => best[c]).length;
      return `<div class="set-head"><h3>${g.icon} ${g.name} <small class="muted">${n}/${g.chars.length}</small></h3>
        <button class="btn alt" data-set="${g.id}">Luyện cả nhóm ▶</button></div>
        <div class="hz-grid">${g.chars.map(tile).join("")}</div>`;
    }).join("")}
    <div class="tip" style="margin-top:20px">💡 Muốn luyện viết từ vựng theo chủ đề? Vào một chủ đề cho bé và chọn <b>✍️ Luyện viết chữ</b>. Người lớn có thể vào từng bài giao tiếp để luyện các chữ quan trọng.</div>`;

  app.querySelectorAll("[data-c]").forEach(b => b.onclick = () => go(`#/hz/${encodeURIComponent(b.dataset.c)}`));
  app.querySelectorAll("[data-set]").forEach(b => b.onclick = () => go(`#/wset/${b.dataset.set}`));
  const input = app.querySelector("#hzIn");
  const submit = () => {
    const chars = hanChars(input.value);
    if (!chars.length) { toast("Hãy gõ ít nhất một chữ Hán (bật bộ gõ tiếng Trung)."); return input.focus(); }
    go(`#/hz/${encodeURIComponent(chars.slice(0, 20).join(""))}`);
  };
  app.querySelector("#hzGo").onclick = submit;
  input.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) submit(); };
}

// ---------- Điều hướng phần luyện viết ----------
function writeRoute(page, id) {
  if (page === "write" && !id) { viewWriteHub(); return true; }
  if (page === "hz" && id) {
    const text = hanChars(id).join("");
    viewWriter({ items: textItems(text), title: text.length > 1 ? `Luyện viết “${text}”` : "Luyện viết", key: null, back: "#/write" });
    return true;
  }
  if (page === "wset") {
    const g = WRITE_SETS.find(x => x.id === id);
    if (!g) return false;
    viewWriter({
      items: g.chars.map(([c, py, vi]) => ({ c, py, vi, ctx: null })),
      title: `${g.icon} ${g.name}`, key: `write:${g.id}`, back: "#/write",
    });
    return true;
  }
  return false;
}
