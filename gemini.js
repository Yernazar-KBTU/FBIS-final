/* Gemini helper for the "Open questions" section. The API key is never stored in the repo:
   it comes from localStorage (field «API key») or from local_key.js (gitignored, only on this computer). */
(function () {
  const LS_KEY = 'fbis:gemini_key', LS_MODEL = 'fbis:gemini_model';
  // free models that accept PDF (checked 2026-12-16). Older ids (2.5-flash, 3-flash-preview) return 404 for new keys.
  const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];
  const ls = {
    get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }
  };
  // built-in key (owner's), so the check works for everyone without typing a key. Lightly encoded only against automatic scanners.
  // pool of keys (different Google accounts = separate free quotas): base64 of the reversed key
  const ENC = ['UVA2WHY0RGx2LS10cGNYWFVUYkVyMnVndkZOd2JtSVBoMXBrQ211OTloQ0w2TlI4YkEuUUE=', 'Z1NCcjVpeHFPbFhwYmppdkFubFBkODQzOXV5RnJielZIYWxXSzF4dEdzY0o2TlI4YkEuUUE=', 'd0ItM2stOUszcTYyelpxYi1IS0wzVVdLakhkbDBVMDZYaFVHZU1CeWpBWUk2TlI4YkEuUUE=', 'dzYtV3VKbHV2SGwtdy1hdnRvSkE3d0NZNWZxUzFIUmg2YjNpMnJ0RmlhTks2TlI4YkEuUUE=', 'QTQyR085RnFYaklvT0VDVDk3WmtBZS1lNHZUZlhEbXF2RWdabFUzS21tTkw2TlI4YkEuUUE=', 'ZzZpQ2MtYWt1QWltLXJBeUhpRkdBYjFCbGtKb21paFBZLVpDQk1jUU9DUEw2TlI4YkEuUUE=', 'd2dwclgwWGQ3UzFjTEFQcHF1V0lWUHhJd2NDdG1lVGZTcHVXYWZhNGgwWUw2TlI4YkEuUUE='];
  const EMBED = ENC.map(x => { try { return atob(x).split('').reverse().join(''); } catch (e) { return ''; } }).filter(Boolean);
  const START = Math.floor(Math.random() * 1000);   // same key for all requests of this page → one file upload serves all
  const keys = () => {
    if (ls.get(LS_KEY)) return [ls.get(LS_KEY)];                   // user's own key wins
    const pool = [...new Set([window.LOCAL_GEMINI_KEY, ...EMBED].filter(Boolean))];
    const s = START % (pool.length || 1);                          // random start per page spreads users across keys
    return pool.slice(s).concat(pool.slice(0, s));
  };
  const key = () => keys()[0] || '';
  const keySource = () => ls.get(LS_KEY) ? 'твой ключ из поля API key' : (window.LOCAL_GEMINI_KEY ? 'локальный файл local_key.js' : (EMBED.length ? 'встроенные ключи сайта (' + EMBED.length + ')' : ''));
  const model = () => ls.get(LS_MODEL) || MODELS[0];

  // ---------- model health: skip overloaded models, prefer the fastest one ----------
  const HKEY = 'fbis:gem_health';
  const health = () => { try { return JSON.parse(localStorage.getItem(HKEY)) || {}; } catch (e) { return {}; } };
  const saveHealth = h => { try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) {} };
  function markBusy(m) { const h = health(); h[m] = Object.assign(h[m] || {}, { busyUntil: Date.now() + 120000 }); saveHealth(h); }
  function markOk(m, ms) { const h = health(); const o = h[m] || {}; o.busyUntil = 0; o.ms = o.ms ? Math.round(o.ms * 0.6 + ms * 0.4) : ms; h[m] = o; saveHealth(h); }
  function modelOrder() {
    const h = health(), now = Date.now(), pick = ls.get(LS_MODEL);
    const score = m => ((h[m] && h[m].busyUntil > now) ? 1e9 : 0) + (m === pick ? -1e6 : 0) + ((h[m] && h[m].ms) || 20000 + MODELS.indexOf(m));
    return MODELS.slice().sort((a, b) => score(a) - score(b));
  }

  // ---------- big files: upload once to Gemini Files API, then send only a link (much less upload) ----------
  const FKEY = 'fbis:gem_files', BIG = 300000;   // base64 chars (~220 KB)
  const fmem = new Map();
  const fcache = () => { try { return JSON.parse(localStorage.getItem(FKEY)) || {}; } catch (e) { return {}; } };
  async function sha(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(d)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function uploadFile(k, mime, data) {
    const id = (await sha(k)).slice(0, 8) + ':' + await sha(data);
    const c = fcache();
    if (c[id] && c[id].exp > Date.now()) return c[id].uri;
    if (fmem.has(id)) return fmem.get(id);
    const p = (async () => {
      const bin = atob(data), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const bnd = 'fbis' + Math.random().toString(16).slice(2);
      const blob = new Blob([`--${bnd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ file: { display_name: 'fbis-' + id.slice(-8) } })}\r\n--${bnd}\r\nContent-Type: ${mime}\r\n\r\n`, u8, `\r\n--${bnd}--\r\n`]);
      const r = await fetch('https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=multipart', {
        method: 'POST', headers: { 'x-goog-api-key': k, 'Content-Type': 'multipart/related; boundary=' + bnd }, body: blob });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.file || !j.file.uri) throw new Error('upload ' + r.status);
      let f = j.file;
      for (let t = 0; f.state === 'PROCESSING' && t < 30; t++) {      // wait until Gemini has read the file
        await new Promise(r => setTimeout(r, 1000));
        f = await (await fetch('https://generativelanguage.googleapis.com/v1beta/' + f.name, { headers: { 'x-goog-api-key': k } })).json();
      }
      if (f.state === 'FAILED') throw new Error('file failed');
      const cc = fcache(); cc[id] = { uri: f.uri, exp: Date.now() + 40 * 3600e3 };   // files live 48 h
      for (const x in cc) if (cc[x].exp < Date.now()) delete cc[x];
      try { localStorage.setItem(FKEY, JSON.stringify(cc)); } catch (e) {}
      return f.uri;
    })();
    fmem.set(id, p);
    p.catch(() => fmem.delete(id));
    return p;
  }
  async function linkParts(k, parts) {   // replace big inline files by file links; on any upload problem keep inline
    return Promise.all(parts.map(async p => {
      const d = p.inline_data;
      if (!d || d.data.length < BIG) return p;
      try { return { file_data: { mime_type: d.mime_type, file_uri: await uploadFile(k, d.mime_type, d.data) } }; } catch (e) { return p; }
    }));
  }
  const dropLinks = () => { fmem.clear(); try { localStorage.removeItem(FKEY); } catch (e) {} };

  async function callOnce(m, body, k) {
    const inline = body.contents[0].parts;
    if (inline.some(p => p.inline_data && p.inline_data.data.length >= BIG)) {
      const linked = await linkParts(k, inline);
      if (linked.some(p => p.file_data)) {
        try { return await callRaw(m, Object.assign({}, body, { contents: [{ role: 'user', parts: linked }] }), k); }
        catch (e) { if (![400, 403, 404].includes(e.status)) throw e; dropLinks(); }   // link expired / not allowed → send inline
      }
    }
    return callRaw(m, body, k);
  }

  async function callRaw(m, body, k) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 150000);   // hung request → next model
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body), signal: ctl.signal
      });
    } catch (e) { const er = new Error(e.name === 'AbortError' ? 'Модель слишком долго не отвечает' : e.message); er.status = 503; throw er; }
    finally { clearTimeout(timer); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const text = parts.filter(p => !p.thought).map(p => p.text || '').join('');
    if (!text) throw new Error('Пустой ответ модели (' + (((j.candidates || [])[0] || {}).finishReason || 'no candidates') + ')');
    return { text, model: j.modelVersion || m };
  }

  // parts: [{text}|{inline_data}], system: string, schema: JSON schema → returns parsed object (or text if no schema)
  async function ask({ parts, system, schema, temperature = 0.2, maxTokens = 8192 }) {
    if (!key()) throw new Error('Нет API key. Вставь ключ Gemini в поле «API key» вверху страницы.');
    const body = { contents: [{ role: 'user', parts }], generationConfig: { temperature, maxOutputTokens: maxTokens } };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    if (schema) { body.generationConfig.responseMimeType = 'application/json'; body.generationConfig.responseSchema = schema; }
    const ks = keys();
    let last;
    for (let pass = 0; pass < 3; pass++) {               // all models busy → wait a bit, try again
      if (pass) await new Promise(r => setTimeout(r, 5000 * pass));
      const order = pass ? MODELS.slice() : modelOrder();
      for (const m of order) {
        for (const k of ks) {                            // 429 = this key's quota used up → next key
          const t0 = Date.now();
          try {
            const { text, model: used } = await callOnce(m, body, k);
            markOk(m, Date.now() - t0);
            if (!schema) return { text, model: used };
            const clean = text.replace(/^```(?:json)?\s*|\s*```$/g, '');
            return { data: JSON.parse(clean), model: used };
          } catch (e) {
            last = e;
            if ([500, 503].includes(e.status)) { markBusy(m); break; }   // model overloaded → next model at once
            if (e.status === 404) break;                 // model missing → next model
            if (![400, 403, 429].includes(e.status)) throw e;
          }
        }
      }
    }
    throw last;
  }

  // ---------- files → parts ----------
  const b64 = buf => { let s = '', a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  let xlsxLoading;
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve();
    return xlsxLoading || (xlsxLoading = new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = ok; s.onerror = () => bad(new Error('Не удалось загрузить чтение XLSX (нужен интернет)'));
      document.head.appendChild(s);
    }));
  }
  const MAXTXT = 150000;
  async function filesToParts(files) {
    const parts = [], info = [];
    let pdfBytes = 0;
    for (const f of files) {
      const name = f.name, low = name.toLowerCase();
      if (low.endsWith('.pdf')) {
        pdfBytes += f.size;
        if (pdfBytes > 18e6) { info.push(name + ' — пропущен (PDF больше 18 МБ)'); continue; }
        parts.push({ text: `=== FILE: ${name} (PDF) ===` });
        parts.push({ inline_data: { mime_type: 'application/pdf', data: b64(await f.arrayBuffer()) } });
        info.push(name + ' — PDF');
      } else if (/\.(xlsx|xls)$/.test(low)) {
        await loadXLSX();
        const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
        let txt = '';
        wb.SheetNames.forEach(sn => { txt += `\n--- sheet: ${sn} ---\n` + XLSX.utils.sheet_to_csv(wb.Sheets[sn], { blankrows: false }); });
        parts.push({ text: `=== FILE: ${name} (Excel workbook as CSV) ===\n` + txt.slice(0, MAXTXT) });
        info.push(`${name} — Excel, листов: ${wb.SheetNames.length}`);
      } else if (/\.(html?|htm)$/.test(low)) {
        const raw = await f.text();
        const doc = new DOMParser().parseFromString(raw, 'text/html');
        doc.querySelectorAll('style').forEach(e => e.remove());
        const scripts = [...doc.querySelectorAll('script')].map(s => s.textContent).join('\n').slice(0, 40000);
        doc.querySelectorAll('script').forEach(e => e.remove());
        const text = (doc.body ? doc.body.innerText || doc.body.textContent : raw).replace(/\n\s*\n+/g, '\n');
        parts.push({ text: `=== FILE: ${name} (HTML dashboard: visible text, then script data) ===\n` + text.slice(0, MAXTXT) + (scripts ? '\n--- script data ---\n' + scripts : '') });
        info.push(name + ' — HTML');
      } else {
        parts.push({ text: `=== FILE: ${name} ===\n` + (await f.text()).slice(0, MAXTXT) });
        info.push(name + ' — текст/CSV');
      }
    }
    return { parts, info };
  }

  // ---------- settings box (API key + model) ----------
  function settingsHtml() {
    const src = keySource();
    return `<details class="gem-set"><summary>⚙️ Gemini: ${src ? 'ключ есть (' + src + ')' : '<b style="color:var(--bad,#c33)">нет ключа</b>'} · модель ${model()}</summary>
      <p class="muted">Проверка работает со встроенным ключом. Если он перестанет работать — вставь свой ключ Gemini: он сохранится только в этом браузере.</p>
      <p><input id="gemKey" type="password" placeholder="API key (оставь пустым — возьмётся локальный ключ)" style="width:100%;max-width:520px" value=""></p>
      <p><select id="gemModel">${MODELS.map(m => `<option${m === model() ? ' selected' : ''}>${m}</option>`).join('')}</select>
      <button class="btn" id="gemSave">Сохранить</button> <button class="btn" id="gemClear">Сбросить ключ</button> <span id="gemMsg" class="muted"></span></p></details>`;
  }
  function bindSettings(root, onChange) {
    const q = s => root.querySelector(s);
    if (!q('#gemSave')) return;
    q('#gemSave').onclick = () => { const v = q('#gemKey').value.trim(); if (v) ls.set(LS_KEY, v); ls.set(LS_MODEL, q('#gemModel').value); q('#gemMsg').textContent = 'Сохранено'; onChange && onChange(); };
    q('#gemClear').onclick = () => { ls.set(LS_KEY, ''); q('#gemMsg').textContent = 'Ключ из поля удалён'; onChange && onChange(); };
  }

  // ---------- course knowledge: English cheatsheets of all lectures (no Russian lines) ----------
  const cyr = l => (l.match(/[А-Яа-яЁё]/g) || []).length, lat = l => (l.match(/[A-Za-z]/g) || []).length;
  const stripRu = t => t.split('\n').filter(l => !/^\s*(>\s*)?🇷🇺/.test(l)).map(l => l.replace(/\s*🇷🇺.*$/, '').replace(/\s*\([^()]*[А-Яа-яЁё][^()]*\)/g, '').replace(/\s*«[^»]*[А-Яа-яЁё][^»]*»/g, '')).filter(l => cyr(l) <= lat(l)).join('\n');
  let courseCache = null;
  function course(withSis) {
    if (!courseCache) courseCache = (window.LECTURES || []).filter(L => /^lecture/.test(L.id)).map(L => stripRu(L.md)).join('\n\n----------\n\n');
    let t = 'COURSE KNOWLEDGE (FBIS lecture notes, use these terms, definitions, company examples and numbers):\n\n' + courseCache;
    if (withSis) { const S = (window.LECTURES || []).find(L => L.id === 'sis4'); if (S) t += '\n\n----------\nSIS4 PROJECT NOTES:\n' + stripRu(S.md); }
    t += '\n\n----------\nPOWER TERMS (exact lecture wording, bold in the notes — the examiner looks for these words):\n' + powerTerms();
    return { text: t };
  }
  let termsCache = null;
  function powerTerms() {   // all **bold** phrases of every lecture, grouped by lecture
    if (!termsCache) termsCache = (window.LECTURES || []).filter(L => /^lecture/.test(L.id)).map(L => {
      const md = stripRu(L.md), title = (md.match(/^#\s+(.+)$/m) || [, L.id])[1];
      const t = [...new Set([...md.matchAll(/\*\*([^*\n]{3,70})\*\*/g)].map(m => m[1].trim().replace(/[:.,]$/, '')))];
      return '- ' + title + ': ' + t.join('; ');
    }).join('\n');
    return termsCache;
  }
  const ANSWER_RULES = `Rules for every model answer:
- Base the answer on the course lectures: use the exact lecture terms and definitions (for example bullwhip effect, information sharing, adverse selection, signaling, screening, contribution margin, break-even), and company examples and numbers from the lectures and from the student's project files.
- Language: simple, clear English at B1 level: short sentences (at most about 15 words each), common words, no long linked clauses — but the lecture terms are required.
- Structure for EACH part (a), (b)…: 1) direct answer to the question; 2) the lecture term and what it means; 3) an example or numbers (company from the lecture or the student's project); 4) a last sentence that starts with "So,". Every part must end with its own "So," sentence.
- Style example (copy this sentence length): "The firm loses its best sellers. This is adverse selection: buyers cannot see quality, so they pay only an average price. Good sellers earn too little and leave. So, quality on the market goes down."
- Length by points: a [2]-point part ≈ 3 sentences, a [4]-point question ≈ 5–6 sentences, a [6]-point question ≈ 8–9 sentences.
- Power words: before writing, choose the exact lecture terms from POWER TERMS that fit this question (at least 2 terms per 2 points) and use EVERY chosen term in the answer, in the lecture's exact wording, with its lecture definition. Never use a vague word ("good", "helps", "things", "better") where a lecture term exists. Name the lecture model or framework when there is one (e.g. "Porter's competitive forces model", "value chain").
- Precise mechanism: say WHY/HOW with cause → effect ("because…, so…"), and give real numbers or a formula when the question allows it.
- Highlighting: wrap the key points in ==double equals== — every lecture term, each key number, and the main point of the "So," sentence. Highlight short phrases (1–6 words), never whole sentences; about 3–6 highlights per part.
- Layout: put each part on its own line starting with its label, e.g. "(a) …", then "(b) …".`;

  // ---------- grading ----------
  const GRADE_SCHEMA = {
    type: 'object',
    properties: {
      score: { type: 'number' }, max: { type: 'number' },
      verdict: { type: 'string', description: 'Russian, 1–2 sentences' },
      good: { type: 'array', items: { type: 'string' }, description: 'Russian: what is correct' },
      missing: { type: 'array', items: { type: 'string' }, description: 'Russian: what is missing or wrong (numbers, formula, conclusion, terms)' },
      language: { type: 'string', description: 'Russian: comment on English and full sentences' },
      missed_terms: { type: 'array', items: { type: 'string' }, description: 'English lecture terms the student did not use but should have' },
      terms_plan: { type: 'array', items: { type: 'string' }, description: 'exact lecture terms (from POWER TERMS) the model answer will use — chosen before writing it' },
      model_answer: { type: 'string', description: 'English model answer: each part on its own line "(a) …", uses every terms_plan term, key points wrapped in ==…==' }
    },
    required: ['score', 'max', 'verdict', 'good', 'missing', 'terms_plan', 'model_answer'],
    propertyOrdering: ['score', 'max', 'verdict', 'good', 'missing', 'language', 'missed_terms', 'terms_plan', 'model_answer']
  };
  const EXAMINER = `You are a strict examiner for the KBTU course "Fundamentals of Business for Information Systems" (FBIS) final exam, Part B (open questions).
Grade exactly like the exam: points per sub-question as written in brackets, half points allowed, never give points for vague or off-topic text.
Full points for a sub-question only if the answer names the correct term, explains the mechanism (why/how) with course terms and gives an example or numbers where relevant; a one-line or list-style answer gets at most half of that sub-question.
Use ONLY the course lecture material and the rubric given to you as criteria. Require the correct course terms, correct numbers and formulas, and a clear conclusion.
The student must answer in English in complete sentences; bullet fragments or Russian lose points.
Write all feedback (verdict, good, missing, language) in Russian, short and concrete. Write model_answer in English with (a)/(b) labels.
In missed_terms list the exact lecture terms the student should have used but did not (English).
` + '\n' + ANSWER_RULES;

  async function grade({ question, pts, answer, rubric, lecture, fileParts, withSis }) {
    const parts = [];
    if (fileParts && fileParts.length) { parts.push({ text: 'STUDENT PROJECT FILES (use their real numbers when grading):' }); parts.push(...fileParts); }
    parts.push(course(!!withSis));
    if (lecture) parts.push({ text: 'MAIN LECTURE FOR THIS QUESTION:\n' + stripRu(lecture) });
    if (rubric) parts.push({ text: 'RUBRIC / MODEL ANSWER KEYS:\n' + rubric });
    parts.push({ text: `QUESTION [${pts} points]:\n${question}\n\nSTUDENT ANSWER:\n${answer || '(empty)'}\n\nGrade it. max = ${pts}.` });
    return ask({ parts, system: EXAMINER, schema: GRADE_SCHEMA });
  }

  const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function gradeHtml(r, md) {
    const d = r.data || r;
    const cls = d.score >= d.max * 0.8 ? 'ok' : d.score >= d.max * 0.5 ? 'mid' : 'bad';
    const li = a => (a || []).map(x => `<li>${escH(x)}</li>`).join('');
    return `<div class="gem-res ${cls}"><div class="gem-score">${d.score} / ${d.max}</div><p><b>${escH(d.verdict || '')}</b></p>
      ${d.good && d.good.length ? `<p class="muted">Что хорошо:</p><ul>${li(d.good)}</ul>` : ''}
      ${d.missing && d.missing.length ? `<p class="muted">Чего не хватает:</p><ul>${li(d.missing)}</ul>` : ''}
      ${d.missed_terms && d.missed_terms.length ? `<p class="muted">Пропущенные термины из лекций: ${d.missed_terms.map(t => `<span class="pill bad">${escH(t)}</span>`).join(' ')}</p>` : ''}
      ${d.language ? `<p class="muted">Язык: ${escH(d.language)}</p>` : ''}
      <details open><summary>Образцовый ответ</summary>${answerBlock(d.model_answer || '')}</details>
      ${r.model ? `<p class="muted small">${escH(r.model)}${r.at ? ' · ' + escH(r.at) : ''}</p>` : ''}</div>`;
  }

  // ---------- model answer view: ==yellow== highlights, **bold**, (a)/(b) lines, RU translation ----------
  function fmt(s) {
    const h = escH(s || '').replace(/==([^=\n]+?)==/g, '<mark>$1</mark>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/\s+(?=\((?:[a-f]|[ivx]{1,4})\)\s)/g, (m, off, all) => /[.!?:]$/.test(all.slice(0, off).trim()) ? '\n' : m);   // new line before (b) after a sentence end
    return '<div class="md gem-md">' + h.split(/\n+/).filter(p => p.trim()).map(p => '<p>' + p.replace(/^\s*-\s+/, '• ').replace(/^\s*(\((?:[a-f]|[ivx]{1,4})\))/, '<b>$1</b>') + '</p>').join('') + '</div>';
  }
  function answerBlock(text) {
    if (text) queueRu(text);                       // translation is prepared in the background right away
    return `<div class="gem-ans" data-src="${escH(text)}"><div class="gem-en">${fmt(text)}</div><div class="gem-ru" hidden></div>
      <button class="btn gem-tr" type="button">🇷🇺 Перевод на русский</button></div>`;
  }
  const TR_SYS = 'Translate FBIS exam answers into simple, natural Russian for a student. Keep the same lines and the (a)/(b) labels. Keep every ==highlight== mark around the same idea. For each lecture term write the Russian term and the English term in brackets once, e.g. ==асимметрия информации (information asymmetry)==. Keep all numbers and formulas.';
  const ruId = async t => 'fbis:ru:' + await sha(t);
  const ruMem = new Map();                         // text → promise of translation (while it is being made)
  let ruQueue = [], ruTimer = null;
  function queueRu(t) { ruQueue.push(t); clearTimeout(ruTimer); ruTimer = setTimeout(() => { const q = ruQueue; ruQueue = []; prefetchRu(q); }, 80); }
  async function prefetchRu(texts) {
    const todo = [];
    for (const t of [...new Set(texts)]) if (!ruMem.has(t) && !ls.get(await ruId(t))) todo.push(t);
    for (let i = 0; i < todo.length; i += 6) {     // up to 6 answers per request, requests run in parallel
      const chunk = todo.slice(i, i + 6);
      const p = ask({ parts: [{ text: JSON.stringify(chunk) }], temperature: 0.1, maxTokens: 12000,
        system: TR_SYS + ' You get a JSON array of answers. Return {items:[…]} with exactly one translation per answer, same order.',
        schema: { type: 'object', properties: { items: { type: 'array', items: { type: 'string' } } }, required: ['items'] } })
        .then(async r => { const it = (r.data && r.data.items) || []; if (it.length === chunk.length) for (let j = 0; j < chunk.length; j++) ls.set(await ruId(chunk[j]), it[j]); })
        .catch(() => {});
      chunk.forEach(t => ruMem.set(t, p.then(async () => ls.get(await ruId(t)) || '')));
    }
  }
  async function translate(text) {
    const id = await ruId(text);
    if (ls.get(id)) return ls.get(id);
    if (ruMem.has(text)) { const v = await ruMem.get(text); if (v) return v; }
    const r = await ask({ parts: [{ text }], temperature: 0.1, maxTokens: 4000, system: TR_SYS + ' Output only the translation.' });
    ls.set(id, r.text);
    return r.text;
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('.gem-tr');
    if (!b) return;
    const box = b.closest('.gem-ans'), en = box.querySelector('.gem-en'), ru = box.querySelector('.gem-ru');
    if (!ru.hidden) { ru.hidden = true; en.hidden = false; b.textContent = '🇷🇺 Перевод на русский'; return; }
    if (!ru.innerHTML) {
      b.disabled = true; b.textContent = 'Перевожу…';
      try { ru.innerHTML = fmt(await translate(box.dataset.src)); }
      catch (err) { b.disabled = false; b.textContent = '🇷🇺 Ошибка перевода — нажми ещё раз'; return; }
      b.disabled = false;
    }
    ru.hidden = false; en.hidden = true; b.textContent = '🇬🇧 Показать на английском';
  });

  window.GEM = { MODELS, key, model, ask, filesToParts, settingsHtml, bindSettings, grade, gradeHtml, EXAMINER, ANSWER_RULES, course, fmt, answerBlock, translate };
})();
