/* FBIS study site — no build step, works from file:// */
(function () {
  const $app = document.getElementById('app');
  const LET = 'ABCDEF';
  const store = {
    get(k, d) { try { const v = localStorage.getItem('fbis:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('fbis:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const RU = window.RU_MCQ || {}, RUO = window.RU_OPEN || {};
  const lang = () => store.get('lang', 'both');
  const stripRu = t => t.split('\n').filter(l => !/^\s*(>\s*)?🇷🇺/.test(l)).map(l => l.replace(/\s*🇷🇺.*$/, '')).join('\n');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- tiny markdown ----------
  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    return s;
  }
  function md(src) {
    const lines = src.replace(/\r/g, '').split('\n');
    let out = [], i = 0, listStack = [];
    const closeLists = (lvl) => { while (listStack.length > lvl) out.push('</' + listStack.pop() + '>'); };
    while (i < lines.length) {
      let L = lines[i];
      if (/^\s*$/.test(L)) { closeLists(0); i++; continue; }
      let m;
      if ((m = L.match(/^(#{1,4})\s+(.*)$/))) {
        closeLists(0);
        const lvl = m[1].length, txt = m[2], id = 'h' + i;
        out.push(`<h${lvl} id="${id}">${inline(txt)}</h${lvl}>`); i++; continue;
      }
      if (/^\s*\|/.test(L)) {
        closeLists(0);
        const rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        let html = '<table>';
        rows.forEach((r, ri) => {
          if (/^[\s|:-]+$/.test(r)) return;
          const tag = ri === 0 ? 'th' : 'td';
          html += '<tr>' + cells(r).map(c => `<${tag}>${inline(c)}</${tag}>`).join('') + '</tr>';
        });
        out.push(html + '</table>'); continue;
      }
      if (/^>\s?/.test(L)) {
        closeLists(0);
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
        out.push('<blockquote>' + inline(buf.join(' ')) + '</blockquote>'); continue;
      }
      if ((m = L.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/))) {
        const lvl = Math.floor(m[1].length / 2) + 1, type = /\d/.test(m[2]) ? 'ol' : 'ul';
        if (listStack.length < lvl) { while (listStack.length < lvl) { out.push('<' + type + '>'); listStack.push(type); } }
        else closeLists(lvl);
        out.push('<li>' + inline(m[3]) + '</li>'); i++; continue;
      }
      closeLists(0);
      const buf = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#|\s*\||>|\s*([-*]|\d+\.)\s)/.test(lines[i])) { buf.push(lines[i]); i++; }
      out.push('<p>' + inline(buf.join(' ')) + '</p>');
    }
    closeLists(0);
    return '<div class="md">' + out.join('\n') + '</div>';
  }

  // ---------- data ----------
  const byId = {}; MCQ.forEach(q => byId[q.id] = q);
  const openById = {}; OPEN.forEach(q => openById[q.id] = q);
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // returns {opts:[text], answer:index}
  function view(q) {
    if (q.a !== null && q.a !== undefined) return { opts: q.o, answer: q.a };
    const r = rng(hash(q.id)), idx = q.o.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return { opts: idx.map(i => q.o[i]), answer: idx.indexOf(0) };
  }
  const slotQs = s => MCQ.filter(q => q.slot === s && q.id.startsWith('S'));
  const pick = letter => Array.from({ length: 20 }, (_, k) => 'S' + (k + 1) + letter);
  const LEC_NAMES = { 1: 'L1 Digital firm & IS', 2: 'L2 ERP & supply chain', 3: 'L3 SC technology', 4: 'L4 CRM', 5: 'L5 ERP challenges', 9: 'L9 Strategy', 10: 'L10 Decisions + DT1', 11: 'L11 DT2 + finance', 12: 'L12 AI', sis4: 'SIS4 project' };
  const VARIANTS = [
    { id: 'zero', title: '0 вариант (оригинал)', sub: 'Точная копия BIS_FINAL_SAMPLE: 20 тестов + 4 open', mcq: MCQ.filter(q => q.id.startsWith('Z')).map(q => q.id), open: ['ZO1', 'ZO2', 'ZO3', 'ZO4'] },
    { id: 'v1', title: 'Вариант 1', sub: 'Та же структура, новые вопросы', mcq: pick('a'), open: ['S1', 'S5', 'I1', 'H1'] },
    { id: 'v2', title: 'Вариант 2', sub: 'Та же структура, новые вопросы', mcq: pick('b'), open: ['S2', 'S6', 'I2', 'H2'] },
    { id: 'v3', title: 'Вариант 3', sub: 'Та же структура, новые вопросы', mcq: pick('c'), open: ['S3', 'S7', 'I3', 'H3'] },
    { id: 'midend', title: 'Мидка и ендка', sub: `${(window.MIDEND || []).length} настоящих вопросов с мидтерма и эндтерма, без повторов.`, mcq: window.MIDEND || [], open: [], big: true },
    { id: 'all', title: 'Все возможные тесты', sub: `Все ${MCQ.length} тестов банка по всем лекциям, по порядку лекций (только Part A).`, mcq: MCQ.map((q, i) => [q, i]).sort((x, y) => { const o = l => { const k = [1, 2, 3, 4, 5, 9, 10, 11, 12].indexOf(l); return k < 0 ? 99 : k; }; return o(x[0].lec) - o(y[0].lec) || x[1] - y[1]; }).map(x => x[0].id), open: [], big: true },
    { id: 'full', title: 'Полный вариант — ВСЁ', sub: `Все ${MCQ.length} тестов + все ${OPEN.length} open. Ничего не остаётся.`, mcq: MCQ.map(q => q.id), open: OPEN.map(q => q.id), big: true }
  ];

  // ---------- views ----------
  function setTab(t) { document.querySelectorAll('.top nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === t)); }

  function home() {
    setTab('');
    const wrong = Object.keys(store.get('wrong', {})).length;
    $app.innerHTML = `<h1>Подготовка к FBIS Final</h1>
      <p class="muted">Шпаргалки по всем лекциям, видео-уроки и тесты в формате экзамена (Part A — 20 тестов, Part B — 4 open).</p>
      <div class="grid">
        <a class="card" href="#/lectures"><div class="k">1</div><div class="t">Шпаргалки</div><div class="s">${LECTURES.length} конспектов: кратко, но всё из лекций</div></a>
        <a class="card" href="#/videos"><div class="k">2</div><div class="t">Видео</div><div class="s">${VIDEOS.filter(v => v.file).length} из ${VIDEOS.length} готово</div></a>
        <a class="card" href="#/tests"><div class="k">3</div><div class="t">Тесты</div><div class="s">0 вариант и все возможные тесты</div></a>
        <a class="card" href="#/open"><div class="k">4</div><div class="t">Open questions</div><div class="s">Пишешь ответ — Gemini проверяет как на экзамене</div></a>
      </div>`;
  }

  function lectures() {
    setTab('lectures');
    $app.innerHTML = `<h1>Шпаргалки</h1><p class="muted">Термины — как в лекциях (на английском), пояснения 🇷🇺 по-русски. В конце каждой — «🎯 На экзамене».</p>
      <div class="grid">${LECTURES.map((l, i) => `<a class="card" href="#/lecture/${l.id}"><div class="k">${l.id === 'sis4' ? 'Проект' : 'Лекция'}</div><div class="t">${esc(l.title.replace(/^Lecture \d+ — /, ''))}</div><div class="s">${esc(l.title.split(' — ')[0])}</div></a>`).join('')}</div>`;
  }

  function lecture(id) {
    setTab('lectures');
    const i = LECTURES.findIndex(l => l.id === id); const l = LECTURES[i];
    if (!l) return lectures();
    const L = lang(), en = stripRu(l.md), ru = l.md_ru;
    let html;
    if (L === 'ru' && ru) html = md(ru);
    else if (L === 'both' && ru) {
      const split = t => t.split(/\n(?=## )/);
      const a = split(en), b = split(ru);
      html = a.map((sec, k) => `<div class="bi"><div>${md(sec)}</div><div>${md(b[k] || '')}</div></div>`).join('');
    } else html = md(en);
    const heads = [...(L === 'ru' && ru ? ru : l.md).matchAll(/^##\s+(.*)$/gm)].map(m => m[1]);
    const prev = LECTURES[i - 1], next = LECTURES[i + 1];
    const lecNum = id === 'sis4' ? 'sis4' : parseInt(id.replace('lecture', ''), 10);
    const n = MCQ.filter(q => q.lec === lecNum).length;
    $app.innerHTML = `<div class="toc">${heads.map((h, k) => `<a href="javascript:void(0)" data-h="${k}">${esc(h.replace(/\*\*/g, ''))}</a>`).join('')}</div>${html}
      <p class="bar">${n ? `<a class="btn primary" href="#/practice/${lecNum}">Тесты по этой лекции (${n})</a>` : ''}${VIDEOS.some(v => v.lec === id && v.file) ? '<a class="btn" href="#/videos">▶ Видео-урок и квиз</a>' : ''}</p>
      <div class="pager">${prev ? `<a class="btn" href="#/lecture/${prev.id}">← ${esc(prev.title.split(' — ')[0])}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/lecture/${next.id}">${esc(next.title.split(' — ')[0])} →</a>` : ''}</div>`;
    const h2s = [...$app.querySelectorAll('.md h2')].filter((h, k, arr) => L !== 'both' || !ru || h.closest('.bi > div:first-child'));
    $app.querySelectorAll('.toc a').forEach(a => a.onclick = () => h2s[+a.dataset.h] && h2s[+a.dataset.h].scrollIntoView({ behavior: 'smooth', block: 'start' }));
    window.scrollTo(0, 0);
  }

  function videos() {
    setTab('videos');
    const st = { pending: 'ещё не начато', in_progress: 'делается', review: 'ждёт проверки', done: 'готово' };
    $app.innerHTML = `<h1>Видео-уроки</h1><p class="muted">Мультик-уроки по лекциям. После урока — квиз: видео само встаёт на паузу на каждом вопросе, нажми ответ прямо на видео. Ошибки попадают в «Мои ошибки» во вкладке Тесты.</p>
      ${VIDEOS.length ? '' : '<div class="empty">Видео пока нет</div>'}
      ${VIDEOS.map(v => `<div class="card" style="margin:14px 0"><div class="bar" style="margin:0 0 8px;justify-content:space-between"><div class="t">${esc(v.title)}</div>
        ${v.file ? '' : `<span class="pill wait">${st[v.status] || v.status}</span>`}</div>
        ${!v.file ? `<div class="empty">Видео пока нет</div>` : v.quiz ? quizHtml(v) : `<video controls preload="metadata" src="${esc(v.file)}"></video>`}</div>`).join('')}`;
    VIDEOS.forEach(v => { if (v.file && v.quiz) quizPlayer(v, document.getElementById('qv-' + v.id)); });
  }

  // ---------- video quiz: pause on each question, click the option drawn on the video ----------
  function quizHtml(v) {
    return `<div class="qv" id="qv-${esc(v.id)}"><div class="qv-box">
      <video controls preload="metadata" playsinline controlslist="nofullscreen nodownload" disablepictureinpicture src="${esc(v.file)}"></video>
      ${v.quiz.boxes.map((r, i) => `<button class="qv-opt" data-i="${i}" aria-label="Вариант ${LET[i]}" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%"></button>`).join('')}
      <div class="qv-toast"></div></div>
      <div class="bar qv-info"><span class="qv-stat"></span><span style="flex:1"></span><span class="muted" style="font-size:13px">можно и клавишами 1–4</span><button class="btn small qv-fs">⛶ Во весь экран</button></div></div>`;
  }
  let activeQuiz = null, actx = null;
  document.addEventListener('keydown', e => {
    if (!activeQuiz || !document.body.contains(activeQuiz.root) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('textarea,input')) return;
    const i = '1234'.indexOf(e.key);
    if (e.key.length === 1 && i >= 0 && activeQuiz.answer(i)) e.preventDefault();
  });
  function beep(ok) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime;
      (ok ? [[660, 0], [990, 0.11]] : [[210, 0], [150, 0.15]]).forEach(([hz, dt]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = ok ? 'sine' : 'square'; o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(ok ? 0.25 : 0.08, t0 + dt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.24);
        o.connect(g); g.connect(actx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.26);
      });
    } catch (e) {}
  }
  function quizPlayer(v, root) {
    const Q = v.quiz.questions, last = Q[Q.length - 1], vid = root.querySelector('video');
    const btns = [...root.querySelectorAll('.qv-opt')], toast = root.querySelector('.qv-toast'), stat = root.querySelector('.qv-stat');
    const ans = {};                       // question index -> chosen option (this viewing)
    let prevT = 0, waiting = -1, internal = false, raf = 0, toastT = 0, resumeT = 0;
    const active = t => Q.findIndex(q => t >= q.open && t < q.reveal);   // options on screen, answer not shown yet
    const inScene = t => Q.findIndex(q => t >= q.open && t < q.next);
    const score = () => Q.filter((q, k) => ans[k] === q.c).length;
    function paint() {
      const t = vid.currentTime, k = active(t), s = inScene(t), a = s >= 0 ? ans[s] : undefined;
      root.classList.toggle('on', k >= 0 && ans[k] === undefined);
      btns.forEach((b, i) => { b.classList.toggle('right', a === i && a === Q[s].c); b.classList.toggle('wrong', a === i && a !== Q[s].c); });
      const done = Object.keys(ans).length, end = t >= last.next - 0.05;
      const html = `Вопрос <b>${s >= 0 ? s + 1 : end ? Q.length : 0}/${Q.length}</b> · отвечено <b>${done}</b> · верно <b>${score()}</b>`
        + (end && done ? ` · ${done - score() ? '<a href="#/mistakes">повторить ошибки →</a>' : 'без ошибок 🎉'}` : '');
      if (stat.dataset.h !== html) { stat.dataset.h = html; stat.innerHTML = html; }
    }
    function check() {                    // pause when playback crosses a question's pause point
      const t = vid.currentTime;
      if (!vid.paused && !internal) {
        const k = Q.findIndex((q, j) => prevT < q.pause && t >= q.pause && ans[j] === undefined);
        if (k >= 0) {
          vid.pause(); waiting = k;
          if (t - Q[k].pause > 0.06) { internal = true; vid.currentTime = Q[k].pause; }
          prevT = Q[k].pause; paint(); return;
        }
      }
      prevT = t; paint();
    }
    function loop() { check(); if (!vid.paused) raf = requestAnimationFrame(loop); }
    function say(text, ok) {
      toast.textContent = text; toast.className = 'qv-toast show ' + (ok ? 'ok' : 'bad');
      clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 1800);
    }
    function answer(i) {
      const k = active(vid.currentTime);
      if (k < 0 || ans[k] !== undefined) return false;
      const q = Q[k], ok = i === q.c;
      ans[k] = i;
      const w = store.get('wrong', {}); if (ok) delete w[q.id]; else w[q.id] = 1; store.set('wrong', w);
      beep(ok); say(ok ? '✅ Верно!' : `❌ Неверно · ответ ${LET[q.c]}`, ok);
      if (Object.keys(ans).length === Q.length) store.set('res:' + v.id, { ok: score(), total: Q.length });
      if (vid.paused && waiting === k) { clearTimeout(resumeT); resumeT = setTimeout(() => vid.play(), 900); }
      paint(); return true;
    }
    btns.forEach(b => b.onclick = e => { e.stopPropagation(); answer(+b.dataset.i); });
    vid.addEventListener('play', () => {   // play pressed while waiting = skip this question
      clearTimeout(resumeT); prevT = Math.max(vid.currentTime, waiting >= 0 ? Q[waiting].pause : 0); waiting = -1;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    });
    vid.addEventListener('pause', paint);
    vid.addEventListener('timeupdate', () => { if (!vid.paused) check(); });   // still works when rAF sleeps (hidden tab)
    vid.addEventListener('seeking', () => {
      if (internal) return;
      const t = vid.currentTime; waiting = -1; clearTimeout(resumeT);
      Q.forEach((q, k) => { if (q.pause > t + 0.05) delete ans[k]; });       // rewound before a question -> ask it again
      prevT = t; paint();
    });
    vid.addEventListener('seeked', () => { internal = false; prevT = vid.currentTime; paint(); });
    vid.addEventListener('ended', () => { const d = Object.keys(ans).length; if (d) say(`Итог: ${score()} из ${Q.length}`, score() === d); paint(); });
    root.querySelector('.qv-fs').onclick = () => {
      const d = document;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    };
    activeQuiz = { root, answer };
    paint();
  }

  function tests() {
    setTab('tests');
    const wrong = store.get('wrong', {});
    const lecs = Object.keys(LEC_NAMES).filter(k => MCQ.some(q => String(q.lec) === k));
    $app.innerHTML = `<h1>Тесты</h1><p class="muted">Режим «Учёба» — ответ сразу. Режим «Экзамен» — ответы после проверки. Прогресс сохраняется в браузере.</p>
      <div class="grid">${VARIANTS.filter(v => ['zero', 'midend', 'all'].includes(v.id)).map(v => {
        const res = store.get('res:' + v.id, null);
        return `<a class="card" href="#/test/${v.id}"><div class="t">${v.title}</div><div class="s">${v.sub}</div>${res ? `<div class="s"><span class="pill">${res.ok}/${res.total}</span></div>` : ''}</a>`; }).join('')}</div>
      <h2>По лекциям</h2><div class="grid">${lecs.filter(k => k !== 'sis4').map(k => { const res = store.get('res:lec' + k, null); return `<a class="card" href="#/practice/${k}"><div class="t">${LEC_NAMES[k]}</div><div class="s">${MCQ.filter(q => String(q.lec) === k).length} тестов</div>${res ? `<div class="s"><span class="pill">${res.ok}/${res.total}</span></div>` : ''}</a>`; }).join('')}</div>`;
  }

  function quiz(key, title, sub, mcqIds, openIds) {
    setTab('tests');
    const mode = store.get('mode', 'learn');
    const ans = store.get('ans:' + key, {});
    const checked = store.get('checked:' + key, false);
    const qs = mcqIds.map(id => byId[id]).filter(Boolean);
    const os = openIds.map(id => openById[id]).filter(Boolean);
    const show = q => mode === 'learn' ? ans[q.id] !== undefined : checked;
    let html = `<a href="#/tests">← Тесты</a><h1>${esc(title)}</h1><p class="muted">${esc(sub)}</p>
      <div class="bar"><span class="seg"><button data-mode="learn" class="${mode === 'learn' ? 'on' : ''}">Учёба</button><button data-mode="exam" class="${mode === 'exam' ? 'on' : ''}">Экзамен</button></span>
      <button class="btn" id="reset">Начать заново</button>${os.length ? `<a class="btn" href="javascript:void(0)" id="toOpen">К Part B ↓</a>` : ''}</div>
      <div class="score" id="score"></div>`;
    if (qs.length) html += `<h2>Part A — тесты (${qs.length})</h2>`;
    qs.forEach((q, n) => {
      const v = view(q), chosen = ans[q.id], reveal = show(q);
      html += `<div class="q" data-id="${q.id}"><div class="qh"><span>${n + 1}.</span><span>${LEC_NAMES[q.lec] || ''}</span></div><div class="qt">${T(q.q, RU[q.id] && RU[q.id].q)}</div>
        ${v.opts.map((o, i) => { let c = ''; if (chosen === i) c = 'sel'; if (reveal) { if (i === v.answer) c = 'right'; else if (chosen === i) c = 'wrong'; }
          return `<button class="opt ${c}" data-i="${i}"><b>${LET[i]}</b><span>${T(o, RU[q.id] && RU[q.id].o[q.o.indexOf(o)])}</span></button>`; }).join('')}
        ${reveal ? `<div class="ex">${chosen === v.answer ? '✅' : (chosen === undefined ? '➖' : '❌')} Ответ: <b>${LET[v.answer]}</b>. ${esc(q.ex)}</div>` : ''}</div>`;
    });
    if (os.length) {
      html += `<h2 id="partB">Part B — open (${os.length})</h2><p class="muted">Пиши ответ на английском полными предложениями, потом сравни с образцом.</p>`;
      os.forEach((o, n) => {
        const txt = store.get('open:' + o.id, ''), shown = store.get('openShown:' + o.id, false), mark = store.get('openMark:' + o.id, null);
        html += `<div class="q" data-open="${o.id}"><div class="qh"><span>Question ${n + 1} [${o.pts} points]</span><span>${LEC_NAMES[o.lec] || ''}</span></div>
          <div class="qt">${T(o.q, RUO[o.id] && RUO[o.id].q)}</div><textarea placeholder="Твой ответ...">${esc(txt)}</textarea>
          <div class="bar"><button class="btn small" data-act="show">${shown ? 'Скрыть образец' : 'Показать образец'}</button>
          <span class="muted">Я ответил:</span><span class="seg"><button data-mark="ok" class="${mark === 'ok' ? 'on' : ''}">полностью</button><button data-mark="half" class="${mark === 'half' ? 'on' : ''}">частично</button><button data-mark="no" class="${mark === 'no' ? 'on' : ''}">не знал</button></span></div>
          ${shown ? `<div class="model">${lang() !== 'ru' ? md(o.a) : ''}${lang() !== 'en' && RUO[o.id] ? (lang() === 'both' ? '<hr>' : '') + md(RUO[o.id].a) : ''}${lang() === 'ru' && !RUO[o.id] ? md(o.a) : ''}</div>${o.tip ? `<div class="tip">💡 ${esc(o.tip)}</div>` : ''}` : ''}</div>`;
      });
    }
    if (mode === 'exam' && qs.length) html += `<p><button class="btn primary" id="check">${checked ? 'Скрыть ответы' : 'Проверить ответы'}</button></p>`;
    $app.innerHTML = html;

    function updateScore() {
      const done = qs.filter(q => ans[q.id] !== undefined).length;
      const ok = qs.filter(q => ans[q.id] === view(q).answer).length;
      const visible = mode === 'learn' || checked;
      const openDone = os.filter(o => store.get('openMark:' + o.id, null)).length;
      document.getElementById('score').innerHTML = `<span>Отвечено: <b>${done}/${qs.length}</b></span><div class="progress"><i style="width:${qs.length ? done / qs.length * 100 : 0}%"></i></div>
        <span>${visible ? `Верно: <b>${ok}</b> (${done ? Math.round(ok / done * 100) : 0}%)` : 'Результат после проверки'}</span>${os.length ? `<span class="muted">Open: ${openDone}/${os.length}</span>` : ''}`;
      if (visible && done) store.set('res:' + key, { ok, total: qs.length });
    }
    updateScore();

    $app.querySelectorAll('.seg button[data-mode]').forEach(b => b.onclick = () => { store.set('mode', b.dataset.mode); route(); });
    const reset = document.getElementById('reset');
    reset.onclick = () => { if (!confirm('Стереть ответы этого варианта?')) return; store.set('ans:' + key, {}); store.set('checked:' + key, false); store.set('res:' + key, null); os.forEach(o => { store.set('openShown:' + o.id, false); store.set('openMark:' + o.id, null); }); route(); };
    const toOpen = document.getElementById('toOpen'); if (toOpen) toOpen.onclick = () => document.getElementById('partB').scrollIntoView({ behavior: 'smooth' });
    const check = document.getElementById('check');
    if (check) check.onclick = () => { store.set('checked:' + key, !checked); recordWrong(); route(true); };

    function recordWrong() {
      const w = store.get('wrong', {});
      qs.forEach(q => { if (ans[q.id] === undefined) return; if (ans[q.id] !== view(q).answer) w[q.id] = 1; else delete w[q.id]; });
      store.set('wrong', w);
    }
    $app.querySelectorAll('.q[data-id]').forEach(card => {
      const q = byId[card.dataset.id];
      card.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (mode === 'learn' && ans[q.id] !== undefined) return;
        if (mode === 'exam' && checked) return;
        ans[q.id] = +b.dataset.i; store.set('ans:' + key, ans);
        if (mode === 'learn') recordWrong();
        const y = window.scrollY; route(true); window.scrollTo(0, y);
      });
    });
    $app.querySelectorAll('.q[data-open]').forEach(card => {
      const id = card.dataset.open;
      card.querySelector('textarea').oninput = e => store.set('open:' + id, e.target.value);
      card.querySelector('[data-act=show]').onclick = () => { store.set('openShown:' + id, !store.get('openShown:' + id, false)); const y = window.scrollY; route(true); window.scrollTo(0, y); };
      card.querySelectorAll('[data-mark]').forEach(b => b.onclick = () => { store.set('openMark:' + id, b.dataset.mark); const y = window.scrollY; route(true); window.scrollTo(0, y); });
    });
  }

  function T(en, ru) {
    const L = lang();
    if (!ru || L === 'en') return esc(en);
    if (L === 'ru') return esc(ru);
    return esc(en) + `<span class="ru">${esc(ru)}</span>`;
  }
  function paintLang() { document.querySelectorAll('#lang button').forEach(b => b.classList.toggle('on', b.dataset.l === lang())); }
  document.querySelectorAll('#lang button').forEach(b => b.onclick = () => { store.set('lang', b.dataset.l); paintLang(); if (/^#\/videos/.test(location.hash)) return; const y = window.scrollY; route(true); window.scrollTo(0, y); });
  paintLang();

  // ---------- Open questions (Gemini check) ----------
  const LOCAL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function lecText(lec) {
    const id = lec === 'sis4' ? 'sis4' : 'lecture' + String(lec).padStart(2, '0');
    const L = (window.LECTURES || []).find(x => x.id === id);
    return L ? L.md : '';
  }
  function openList() {
    const bank = OPEN.filter(o => o.kind !== 'sisP' && o.kind !== 'sisN')
      .map(o => ({ id: o.id, lec: o.lec, kind: o.kind, pts: o.pts, q: o.q, keys: (o.a || '') + (o.tip ? '\nGrading hint: ' + o.tip : '') }));
    return bank.concat((window.OPEN_EXTRA || []).map(o => Object.assign({}, o)));
  }
  function openCard(o) {
    const txt = store.get('gopen:' + o.id, ''), res = store.get('gres:' + o.id, null);
    const short = o.q.length > 150 ? o.q.slice(0, 150) + '…' : o.q;
    return `<details class="gq" data-gq="${o.id}"${txt || res ? ' open' : ''}>
      <summary><span class="pill">${esc(o.id)}</span> <span class="muted">${esc(LEC_NAMES[o.lec] || '')} · ${o.pts} pts${res ? ' · ✔ ' + res.data.score + '/' + res.data.max : ''}</span><br>${esc(short)}</summary>
      <div class="gq-body"><p class="gq-q">${esc(o.q)}</p>
      <textarea rows="8" placeholder="Answer in English, in full sentences. (a) … (b) …">${esc(txt)}</textarea>
      <p><button class="btn primary" data-act="grade">Проверить (Gemini)</button> <span class="muted" data-st></span></p>
      <div data-res>${res ? GEM.gradeHtml(res, md) : ''}</div></div></details>`;
  }
  function openPage() {
    setTab('open');
    const all = openList();
    const groups = [['info', 'Q3 — Information sharing и supply chain'], ['hidden', 'Q4 — Hidden quality: adverse selection, signaling, screening'], ['other', 'Другие опены по лекциям']];
    let html = `<h1>Open questions</h1><p class="muted">Пиши ответ на английском полными предложениями. Gemini проверяет как экзаменатор: балл, чего не хватает, образцовый ответ. Отзыв — на русском. Ответы и оценки сохраняются в этом браузере.</p>${window.GEM ? GEM.settingsHtml() : ''}
      <h2>Q1–Q2: мой проект (SIS4)</h2>` +
      (LOCAL ? `<div class="grid"><a class="card" href="sis4open.html"><div class="t">Мой проект — ответы и проверка</div><div class="s">Загрузи файлы SIS4: Gemini напишет ответы на все вопросы Part 1–6 или проверит твои</div></a></div>`
             : `<p class="muted">Личный раздел — открывается только на твоём компьютере.</p>`) +
      `<h2>Q3–Q4 и все возможные опены (${all.length})</h2>`;
    groups.forEach(([k, t]) => { const qs = all.filter(o => o.kind === k); html += `<h3>${t} (${qs.length})</h3>` + qs.map(openCard).join(''); });
    $app.innerHTML = html;
    if (!window.GEM) return;
    GEM.bindSettings($app, () => { const y = window.scrollY; route(true); window.scrollTo(0, y); });
    const byGid = {}; all.forEach(o => byGid[o.id] = o);
    $app.querySelectorAll('[data-gq]').forEach(card => {
      const o = byGid[card.dataset.gq], ta = card.querySelector('textarea'), st = card.querySelector('[data-st]'), out = card.querySelector('[data-res]');
      ta.oninput = () => store.set('gopen:' + o.id, ta.value);
      card.querySelector('[data-act=grade]').onclick = async e => {
        const btn = e.target;
        if (ta.value.trim().length < 20) { st.textContent = 'Сначала напиши ответ (на английском).'; return; }
        btn.disabled = true; st.textContent = 'Gemini проверяет… (5–30 сек)';
        try {
          const r = await GEM.grade({ question: o.q, pts: o.pts, answer: ta.value, rubric: o.keys, lecture: lecText(o.lec) });
          r.at = new Date().toLocaleString('ru-RU');
          store.set('gres:' + o.id, r);
          out.innerHTML = GEM.gradeHtml(r, md); st.textContent = '';
        } catch (err) { st.textContent = 'Ошибка: ' + err.message; }
        btn.disabled = false;
      };
    });
  }

  // ---------- router ----------
  function route(keepScroll) {
    const h = location.hash.replace(/^#\/?/, '');
    const [a, b] = h.split('/');
    if (!keepScroll) window.scrollTo(0, 0);
    if (a === 'lectures') return lectures();
    if (a === 'lecture') return lecture(b);
    if (a === 'videos') return videos();
    if (a === 'tests') return tests();
    if (a === 'open') return openPage();
    if (a === 'test') { const v = VARIANTS.find(x => x.id === b); if (v) return quiz(v.id, v.title, v.sub, v.mcq, v.open); return tests(); }
    if (a === 'practice') { const lec = b === 'sis4' ? 'sis4' : +b; return quiz('lec' + b, 'Тесты: ' + (LEC_NAMES[b] || b), 'Все тесты банка по этой лекции (Part A)', MCQ.filter(q => q.lec === lec).map(q => q.id), []); }
    if (a === 'mistakes') { const w = Object.keys(store.get('wrong', {})); return quiz('mistakes', 'Мои ошибки', w.length ? 'Вопросы, где ты ошибся. Ответь верно — и вопрос уйдёт из списка.' : 'Ошибок пока нет 🎉', w, []); }
    return home();
  }
  window.addEventListener('hashchange', () => route());
  route();
})();
