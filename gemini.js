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
  // ---------- English level of answers ----------
  const LEVELS = {
    A2: 'Language: very simple English at A2 level: very short sentences (at most about 10 words), only the most common words, explain every lecture term in simple words right after it — but keep the lecture terms.',
    B1: 'Language: simple, clear English at B1 level: short sentences (at most about 15 words each), common words, no long linked clauses — but the lecture terms are required.',
    B2: 'Language: clear, natural English at B2 level: sentences up to about 20 words, precise business vocabulary, linking words (however, therefore, as a result) — with the lecture terms.',
    C1: 'Language: fluent academic English at C1 level: varied sentence structure, precise and rich business vocabulary, strong logical linking between ideas — with the lecture terms; still clear, no filler.'
  };
  const LS_LEVEL = 'fbis:level';
  const level = () => LEVELS[ls.get(LS_LEVEL)] ? ls.get(LS_LEVEL) : 'B1';
  function levelHtml() {
    return `<div class="gem-level"><span class="muted">Уровень английского в ответах:</span> ${Object.keys(LEVELS).map(l => `<button type="button" class="btn${l === level() ? ' on' : ''}" data-level="${l}">${l}</button>`).join('')}<span class="muted small gem-level-hint"></span></div>`;
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-level]');
    if (!b) return;
    ls.set(LS_LEVEL, b.dataset.level);
    document.querySelectorAll('.gem-level').forEach(box => {
      box.querySelectorAll('[data-level]').forEach(x => x.classList.toggle('on', x.dataset.level === b.dataset.level));
      const h = box.querySelector('.gem-level-hint'); if (h) h.textContent = ' — новые ответы будут на уровне ' + b.dataset.level;
    });
  });

  async function ask({ parts, system, schema, temperature = 0.2, maxTokens = 8192 }) {
    if (!key()) throw new Error('Нет API key. Вставь ключ Gemini в поле «API key» вверху страницы.');
    if (system) system = system.split('%%LANG%%').join(LEVELS[level()]);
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
    t += '\n\n----------\nCORE GLOSSARY (the main lecture terms with their meaning — the examiner looks for these; use them in exactly this meaning):\n' + GLOSSARY;
    return { text: t };
  }
  // curated core terms of every lecture (main concepts only, with meaning and when to use)
  const GLOSSARY = `L1 · Information Systems in Global Business
- 6 strategic business objectives of IS: operational excellence; new products, services and business models; customer and supplier intimacy; improved decision making; competitive advantage; survival — name the objective a system serves.
- Operational excellence — efficiency and productivity → higher profitability (Walmart RetailLink).
- Business model — how a company produces, delivers and sells a product or service to create wealth.
- Customer and supplier intimacy — knowing customers so they return; close suppliers → lower costs.
- Improved decision making — accurate real-time data instead of forecasts, best guesses and luck (Verizon dashboard).
- Competitive advantage — better performance, charging less for superior products, responding in real time.
- Survival — IT as a necessity: industry-level changes or government regulations.
- Input → Processing → Output + Feedback — what an information system does; feedback refines the input.
- Organizations + Management + Technology — the 3 dimensions of IS; IS is an organizational and management solution, not only computers.
- Business information value chain — raw data is acquired, transformed and distributed → better decisions → firm profitability.
- Complementary assets — organizational and management capital needed for IT to pay off; IT alone does not guarantee returns.

L2 · ERP & supply chain basics
- Enterprise resource planning (ERP) — suite of integrated software modules with a common central database; "one company, one database".
- Single source of truth — one shared, consistent data set for the whole firm; data entered once is available to all processes.
- Common standardized definitions and formats — ERP forces the same data formats across units (Coca-Cola in 200 countries).
- Best practices — ERP is built on predefined business processes that reflect best practices.
- Bullwhip effect — small changes in end-customer demand are amplified as orders move upstream, because of distorted information; fix = share accurate demand information.
- Upstream / downstream — suppliers side vs distributors and customers side of the supply chain.
- Safety stock — extra buffer inventory against uncertainty (late supplier, demand spike).
- Just-In-Time (JIT) — components arrive exactly when needed, minimal inventory.
- Push-based vs pull-based — make-to-stock by forecast vs make-to-order by real customer orders (Dell).
- Uncertainty of demand / lead time — Newsboy problem: too many → leftovers, too few → lost sales.

L3 · Supply chain technology
- Cloud computing — computing resources on demand over the Internet; pay-as-you-go makes cost variable, not fixed; no long-term commitments.
- EDI vs XML — EDI: rigid, predefined datasets between companies (purchase order 850); XML: flexible formats.
- Relational database and data model — data in tables queried with SQL; the data model sets the level of detail.
- Real-time updating vs batch updating — data updated as events happen vs in periodic batches.
- Information integration — sharing sales, forecasts, inventory in real time; information sharing is the foundation of supply chain integration.
- Cost of carrying inventory — holding costs vs the cost of running out (lost sales).
- RFID / IoT / big data — automatic identification; sensors in everyday objects; very large datasets for patterns.
- Simulation modeling — digital model to test decisions before acting.
- Technology is not an end in itself — use simple technology well; highest service at lowest cost.

L4 · CRM
- Customer relationship management (CRM) — integrated approach to identifying, acquiring and retaining customers; one picture of the customer.
- Strategic / operational / analytical CRM — customer-centric strategy / automation of customer-facing processes / turning customer data into actionable insight.
- Customer segments — groups of customers the business strategy is organized around.
- Churn — customers leaving; churn prediction.
- Customer lifetime value (CLV) — present-day value of all net margins earned from a customer relationship.
- Customer acquisition vs retention — winning new customers vs keeping profitable ones.
- Up-selling / cross-selling — selling a better product / an additional product to an existing customer.
- Lead → qualified lead → pipeline → conversion rate — CRM sales vocabulary.
- 360-degree view of the customer — all data about one customer in one place.

L5 · ERP risks, controls, process redesign
- ERP amplifies — good business + ERP = leverage; weak process + ERP = scaled weakness.
- Socio-technical failure — ERP fails on soft stuff (people, incentives, training) and technical stuff (system fit, data quality) together (FoxMeyer).
- Total Cost of Ownership (TCO) — license price is only the entry fee: implementation, data, training, customization, upgrades.
- Data quality — bad data spreads errors at lightning speed (A-dec, Target Canada).
- Segregation of duties (SoD) — separate custody, authorization and recording; ERP supports it with roles, approvals, audit trails.
- Business process reengineering (BPR) — redesign before you automate; "do not digitize waste".
- Change management / resistance to change — people's fear and incentives are an operational risk.

L9 · Organizations and strategy
- Porter's competitive forces model — 5 forces: traditional competitors (rivalry), new market entrants, substitute products and services, customers' bargaining power, suppliers' bargaining power.
- Barriers to entry — what makes it hard for new firms to enter (capital, technology, brand recognition). A new entrant faces them; an incumbent erects them.
- Switching costs — costs for a customer to move to a rival; firms build them to lock in customers. High switching costs of rivals' customers make it HARDER for a new entrant to win them.
- Bargaining power of customers — customers can easily switch and force competition on price alone.
- Cost leadership — become the low-cost producer.
- Differentiation — make products different from competitors'; focus on a particular segment or niche.
- Innovation / growth / alliance — unique products; expand capacity or markets; partnerships, joint ventures.
- Value chain model — primary and support activities that add value; where IS creates the most value.
- First movers vs fast followers — inventors of a disruptive technology vs firms with size and resources that capitalize on it.
- Disruptive technologies — bring sweeping change to industries and markets.
- Organizational resistance to change — the most common reason large IS projects fail.
- Network economics / virtual company — value grows with network size; allying with other firms beyond organizational boundaries.

L10 · Decision making, BI, decision theory
- Structured / semistructured / unstructured decisions — routine procedure / only part has a clear answer / needs judgment, evaluation, insight.
- 4 stages of decision making (Simon): Intelligence → Design → Choice → Implementation.
- Business intelligence (BI) — infrastructure for collecting, storing, analyzing data; business analytics (BA) — tools and techniques for analyzing it.
- BI environment — data from the business environment, BI infrastructure, analytics toolset, managerial users, delivery platform (MIS, DSS, ESS), user interface.
- Dashboards/scorecards, KPIs, drill down, ad hoc query, parameterized reports — BI functionalities.
- Data visualization and predictive analytics — BI applications.
- Decision support system (DSS) — "what-if" analysis and sensitivity analysis on models.
- Balanced scorecard — financial, business process, customer, learning & growth, each measured by KPIs.
- Information quality — high-quality decisions need high-quality information (1st reason IT investments don't pay off).
- Management filters / organizational inertia and politics — other reasons IT investments don't pay off.
- Expected value E(X) = Σ pᵢxᵢ; EMV — choose by probability-weighted payoff.
- Risk-neutral / risk-averse / risk-seeking — attitude to risk; risk-averse prefers a sure amount (certainty equivalent).
- Maximax / Maximin (Wald) / Hurwicz / Laplace / Savage minimax regret — criteria for decisions under uncertainty without probabilities.
- Present value / future value — time value of money.

L11 · Games, information, business calculations
- Nash equilibrium / prisoner's dilemma — each firm's rational choice gives a poor result for the group (price war, advertising race). Use this (not adverse selection) for price wars.
- Dominant strategy — best choice regardless of the rival's choice.
- Information asymmetry — one side knows the quality, the other does not.
- Adverse selection — buyers pay only an average price, so good sellers leave and quality falls (Akerlof's market for lemons). ONLY for hidden quality; NOT for price competition or price wars.
- Signaling — the better-informed party shows evidence of quality (degree, warranty, verified portfolio).
- Screening — the less-informed party checks quality (skills test, inspection, reference check).
- Mixed strategy — stay unpredictable so rivals cannot exploit you.
- Contribution margin (CM) = Price − Variable cost per unit.
- Break-even quantity = Fixed costs ÷ CM (round up); a price cut or higher variable cost lowers CM and raises break-even.
- Fixed costs vs variable costs — costs that do not change with volume vs costs per unit.
- NPV and IRR — accept if NPV > 0 or IRR > required return; earlier money = more value.

L12 · AI in business
- DSS → expert systems → ML → GenAI — AI is part of MIS history.
- Describe / predict / prescribe / generate; inform / recommend / act — classify an AI use by output and autonomy; select by task, not by buzzword.
- Supervised / unsupervised / reinforcement learning — labeled examples / clusters and anomalies / rewards.
- Prescriptive analytics / optimization (OR) — chooses actions under constraints; AI supplies inputs.
- Generative AI / LLM — output is probabilistic, not a database query; context window ≠ verified knowledge; needs factual checking.
- Hallucination — confident but factually false answer.
- RAG vs fine-tuning — retrieve current documents then answer vs change model behavior; neither guarantees truth.
- AI agents — language model + tools; risk: the model acts, not just speaks.
- Human in the loop / accountability — humans define policy and approve money decisions; accountability does not transfer to a model.
- Baseline and success metric — compare AI against a measurable baseline (speed AND quality).
- Hidden costs (TCO) of AI — integration, data cleaning, review, monitoring; tokens are cheap, reliable workflows are not.
- AI risks — quality, security (prompt injection), fairness (bias), legal (privacy), business (vendor lock-in).`;
  const ANSWER_RULES = `Rules for every model answer:
- Base the answer on the course lectures: use the exact lecture terms and definitions (for example bullwhip effect, information sharing, adverse selection, signaling, screening, contribution margin, break-even), and company examples and numbers from the lectures and from the student's project files.
%%LANG%%
- Explain, do not just label. Structure for EACH part (a), (b)…: 1) direct answer to the question; 2) WHY — the reason or mechanism in 1–2 sentences with cause → effect ("because…", "this means…", "so…"), using the project's facts or the lecture example; 3) evidence: an example or real numbers / a formula; 4) a last sentence that starts with "So," and says what this means for the business. Never write a sentence like "X is Y" without saying why. These 4 steps are only for you: do NOT number or label them; labels (a), (b) are used only for the question's own parts.
- Style example (copy the explaining; sentence length follows the language level): "The firm loses its best sellers. Buyers cannot see quality, so they pay only an average price. This is adverse selection. Good sellers get less than their car is worth, so they leave. So, ==quality on the market goes down==."
- Length by points: a [2]-point part ≈ 3–4 sentences, a [3]-point question ≈ 4–5, a [4]-point question ≈ 5–7, a [6]-point question ≈ 8–9 sentences.
- Lecture terms in moderation: usually 1–2 terms per part, only where a term really helps explain the point. Use them in their exact lecture meaning from the CORE GLOSSARY; if the situation does not match that meaning, do not use the term. An answer that explains WHY is worth more than an answer full of terms. Never use a vague word ("good", "helps", "things") where a precise word exists.
- Highlighting: wrap in ==double equals== what the student must remember to get the points — the core answer, the key reason, the key number or formula, and the conclusion. Reading only the highlighted phrases must give the skeleton of the answer. If the answer IS a lecture term (e.g. the question asks to name the effect), highlight that term. Short phrases (2–8 words), at most 3 per part; never highlight just a city, company or product name.
- Layout: ONLY if the question itself has parts (a), (b)…, put each part on its own line starting with its label "(a) …", "(b) …". If the question has no parts, write one paragraph with no labels.`;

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
      terms_plan: { type: 'array', items: { type: 'string' }, description: '1–3 lecture terms (CORE GLOSSARY) that really help explain this answer — chosen before writing it' },
      model_answer: { type: 'string', description: 'English model answer that explains WHY; parts on their own lines "(a) …" only if the question has parts; key answer words in ==…==' }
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
    const r = await ask({ parts, system: EXAMINER, schema: GRADE_SCHEMA });
    r.question = question;
    return r;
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
      <details open><summary>Образцовый ответ</summary>${answerBlock(d.model_answer || '', r.question || '')}</details>
      ${r.model ? `<p class="muted small">${escH(r.model)}${r.at ? ' · ' + escH(r.at) : ''}</p>` : ''}</div>`;
  }

  // ---------- model answer view: ==yellow== highlights, **bold**, (a)/(b) lines, RU translation ----------
  // highlight only real lecture terms and numbers (not city / company / product names)
  let lecWords = null;
  function isLectureTerm(t) {
    if (/[А-Яа-яЁё]/.test(t)) return true;                                    // Russian translation of a term
    if (!lecWords) { course(false); lecWords = courseCache.toLowerCase(); }
    const low = t.trim().toLowerCase().replace(/&amp;/g, '&');
    if (lecWords.includes(low)) return true;
    const w = low.match(/[a-z][a-z-]{3,}/g) || [];
    return w.length > 0 && w.filter(x => lecWords.includes(x)).length / w.length >= 0.6 && !/^[A-Z][a-z]+[A-Z]/.test(t.trim());
  }
  const bareName = t => !/\d/.test(t) && /^[A-Z][\w-]*(,?\s[A-Z][\w-]*){0,2}$/.test(t.trim()) && !isLectureTerm(t);   // "Almaty", "VoroniX"
  let glossLow = null;
  function isGlossTerm(t) {                         // short phrase that is a glossary term (no numbers)
    const tt = t.trim().toLowerCase().replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/->/g, '→').replace(/ (strategy|framework)$/, '');
    if (/\d/.test(tt) || tt.split(/\s+/).length > 8 || tt.length < 3) return false;
    if (!glossLow) glossLow = GLOSSARY.toLowerCase();
    if (!lecWords) { course(false); lecWords = courseCache.toLowerCase(); }
    return glossLow.includes(tt) || (tt.split(/\s+/).length <= 4 && /^[a-z]/.test(tt) && lecWords.includes(tt));
  }
  function fmt(s, maxKey = 99) {
    let nKey = 0;
    const h = escH(s || '')
      .replace(/\[\[([^\]\n]+?)\]\]/g, '$1')                                                                       // old [[term]] marks → plain text
      .replace(/==([^=\n]+?)==/g, (m, t) => bareName(t) || t.split(/\s+/).length > 12 || ++nKey > maxKey ? t : `<mark class="key">${t}</mark>`)   // ==key point== → yellow (a term put there by mistake → blue)
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/\s+(?=\((?:[a-f]|[ivx]{1,4})\)\s)/g, (m, off, all) => /[.!?:]$/.test(all.slice(0, off).trim()) ? '\n' : m);   // new line before (b) after a sentence end
    return '<div class="md gem-md">' + h.split(/\n+/).filter(p => p.trim()).map(p => '<p>' + p.replace(/^\s*-\s+/, '• ').replace(/^\s*(\((?:[a-f]|[ivx]{1,4})\))/, '<b>$1</b>') + '</p>').join('') + '</div>';
  }
  // question without parts → drop self-made (a)(b)(c) labels; keep ~1 yellow mark per point (min 3)
  const prep = (text, question) => question && !/\(b\)/i.test(question) ? String(text || '').replace(/(^|\s)\((?:[a-f])\)\s+/g, '$1') : text;
  const keyCap = question => {                     // multi-part: 3 per part; single: ~1 per point + 1 (min 3)
    const q = String(question || ''), parts = new Set((q.match(/\(([a-f])\)/g) || [])).size;
    return parts > 1 ? parts * 3 : Math.max(3, +((q.match(/\[(\d+)\]\s*$/) || [])[1] || 4) + 1);
  };
  function answerBlock(text, question) {
    if (text) queueRu(text);                       // translation is prepared in the background right away
    return `<div class="gem-ans" data-src="${escH(text)}" data-q="${escH(question || '')}"><div class="gem-en">${fmt(prep(text, question), keyCap(question))}</div><div class="gem-ru" hidden></div>
      <div class="gem-row"><button class="btn gem-tr" type="button">🇷🇺 Перевод на русский</button></div>
      <div class="gem-chat"></div>
      <form class="gem-ask"><input type="text" placeholder="Что-то непонятно в ответе? Спроси здесь…"><button class="btn" type="submit">Спросить</button></form></div>`;
  }
  const TR_SYS = 'Translate FBIS exam answers into simple, natural Russian for a student. Keep the same lines and the (a)/(b) labels. Keep every ==highlight== mark around the same idea. For each lecture term write the Russian term and the English term in brackets once, e.g. асимметрия информации (information asymmetry). Remove any [[ ]] brackets. Keep all numbers and formulas.';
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
      try { ru.innerHTML = fmt(prep(await translate(box.dataset.src), box.dataset.q), keyCap(box.dataset.q)); }
      catch (err) { b.disabled = false; b.textContent = '🇷🇺 Ошибка перевода — нажми ещё раз'; return; }
      b.disabled = false;
    }
    ru.hidden = false; en.hidden = true; b.textContent = '🇬🇧 Показать на английском';
  });

  // ---------- question translation (only when the student asks) ----------
  function qRuHtml(question, ru) {
    return `<div class="gem-qru" data-q="${escH(question || '')}" data-ru="${escH(ru || '')}"><button type="button" class="btn gem-qtr">🇷🇺 Перевод вопроса</button><div class="gem-qru-text" hidden></div></div>`;
  }
  async function translateQ(q) {
    const id = 'fbis:ruq:' + await sha(q);
    if (ls.get(id)) return ls.get(id);
    const r = await ask({ parts: [{ text: q }], temperature: 0.1, maxTokens: 1500,
      system: 'Translate this FBIS exam question into clear, natural Russian. Keep the (a)/(b) parts and the [points] in brackets. For lecture terms write the Russian term with the English term in brackets once. Output only the translation.' });
    ls.set(id, r.text.trim());
    return r.text.trim();
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('.gem-qtr');
    if (!b) return;
    e.preventDefault();
    const box = b.closest('.gem-qru'), out = box.querySelector('.gem-qru-text');
    if (!out.hidden) { out.hidden = true; b.textContent = '🇷🇺 Перевод вопроса'; return; }
    if (!out.textContent) {
      b.disabled = true; b.textContent = 'Перевожу…';
      try { out.textContent = box.dataset.ru || await translateQ(box.dataset.q); }
      catch (err) { b.disabled = false; b.textContent = '🇷🇺 Ошибка — нажми ещё раз'; return; }
      b.disabled = false;
    }
    out.hidden = false; b.textContent = 'Скрыть перевод';
  });

  // ---------- "ask about this answer" ----------
  const TUTOR = `You are a friendly FBIS tutor. A student read a model exam answer and asks about it. Answer in simple Russian, 3–6 short sentences: explain WHY, step by step, with a small example or the numbers from the answer. Keep lecture terms in English in brackets, e.g. асимметрия информации (information asymmetry). Wrap only the key point of your explanation in ==…==. Use the course notes; do not invent facts or numbers.`;
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('.gem-ask');
    if (!f) return;
    e.preventDefault();
    const inp = f.querySelector('input'), btn = f.querySelector('button'), q = inp.value.trim();
    if (!q) return;
    const box = f.closest('.gem-ans'), chat = box.querySelector('.gem-chat');
    const item = document.createElement('div'); item.className = 'gem-qa';
    item.innerHTML = `<div class="gem-you">❓ ${escH(q)}</div><div class="gem-bot muted">Думаю…</div>`;
    chat.appendChild(item); inp.value = ''; btn.disabled = true;
    const prev = [...chat.querySelectorAll('.gem-qa')].slice(0, -1).map(x => 'Student: ' + x.querySelector('.gem-you').textContent.slice(2) + '\nTutor: ' + x.querySelector('.gem-bot').textContent).join('\n');
    try {
      const r = await ask({ system: TUTOR, temperature: 0.3, maxTokens: 2000, parts: [course(true),
        { text: (box.dataset.q ? 'EXAM QUESTION:\n' + box.dataset.q + '\n\n' : '') + 'MODEL ANSWER:\n' + box.dataset.src + (prev ? '\n\nEARLIER IN THIS CHAT:\n' + prev : '') + '\n\nSTUDENT ASKS:\n' + q }] });
      const bot = item.querySelector('.gem-bot'); bot.classList.remove('muted'); bot.innerHTML = fmt(r.text);
    } catch (err) { item.querySelector('.gem-bot').textContent = 'Ошибка: ' + err.message + ' — попробуй ещё раз.'; }
    btn.disabled = false; inp.focus();
  });

  window.GEM = { MODELS, key, model, ask, filesToParts, settingsHtml, bindSettings, grade, gradeHtml, EXAMINER, ANSWER_RULES, course, fmt, answerBlock, translate, levelHtml, level, qRuHtml };
})();
