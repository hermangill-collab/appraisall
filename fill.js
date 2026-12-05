/* AppraisALL Fill: puts an AppraisALL inspection into the report open in Titan.
   Loaded by the "AppraisALL Fill" bookmark. Reads the inspection file you pick on this computer;
   nothing is sent anywhere. Changes show in a list and can be undone; save in Titan with Ctrl+S when it looks right. */
(() => {
  if (window.__apfill) { window.__apfill.show(); return; }
  const host = location.hostname, isTitan = /titanappraisal\.com$/.test(host), isAz = /appraiz\.biz$/.test(host);
  const css = `#apf{position:fixed;top:14px;right:14px;z-index:2147483647;width:380px;max-height:86vh;display:flex;flex-direction:column;background:#0b0c0d;color:#f2f4f6;border:2px solid #9aa1a8;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:14px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
#apf *{box-sizing:border-box;font:inherit;color:inherit}
#apf .hd{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #2b2f34}
#apf .hd b{flex:1;font-size:16px;font-weight:800;letter-spacing:.02em}
#apf .hd button{background:none;border:0;font-size:20px;cursor:pointer;padding:0 4px}
#apf .bd{padding:12px 14px;overflow:auto}
#apf .btn{display:block;width:100%;margin:8px 0;padding:11px;border:0;border-radius:12px;background:linear-gradient(180deg,#f2f4f6,#c9ced3);color:#0b0c0d;font-weight:800;cursor:pointer;text-align:center}
#apf .btn.gh{background:#1d2024;color:#f2f4f6;border:1px solid #3a3f45}
#apf .btn[disabled]{opacity:.45;cursor:default}
#apf small{display:block;color:#aeb4ba;font-size:12.5px}
#apf .st{margin:8px 0;padding:10px;border-radius:10px;background:#16191c}
#apf ul{list-style:none;margin:6px 0 0;padding:0;max-height:38vh;overflow:auto}
#apf li{padding:5px 0;border-bottom:1px solid #22262a;font-size:12.5px}
#apf li i{font-style:normal;color:#aeb4ba}
#apf .ok{color:#8fe3a8}#apf .warn{color:#ffb4c6}
#apf input[type=file]{display:none}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'apf'; document.body.appendChild(box);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  let insp = null, undo = [];
  const show = () => { box.style.display = 'flex'; };
  const ui = (body) => { box.innerHTML = `<div class="hd"><b>AppraisALL Fill</b><button id="apfx" title="Close">✕</button></div><div class="bd">${body}</div>`; box.querySelector('#apfx').onclick = () => { box.style.display = 'none'; }; };
  const home = (msg) => {
    if (!isTitan && !isAz) return ui(`<div class="st warn">Open the report in Titan first, then click the AppraisALL Fill bookmark again.</div>`);
    if (isAz) return ui(`<div class="st warn">apprAIz fill is the next step and isn't ready yet. For now this works in Titan.</div>`);
    if (!/\/Forms/i.test(location.pathname)) return ui(`<div class="st warn">Open the report in Titan (so you see the form pages), then click the bookmark again.</div>`);
    ui(`${msg ? `<div class="st">${msg}</div>` : ''}<small>Pick the inspection file you sent from the phone (the AppraisALL .zip, or its inspection.json).</small>
      <label class="btn">Choose inspection file<input type="file" id="apff" accept=".zip,.json,application/zip,application/json"></label>
      ${insp ? `<div class="st"><b>${esc(insp.answers.address || 'Inspection')}</b><small>${esc([insp.answers.city, insp.answers.inspDate, insp.form && insp.form.name].filter(Boolean).join(' · '))} · ${insp.titan ? insp.titan.fields.length : 0} boxes to fill</small></div>
      <button class="btn" id="apfgo">Fill this report</button>` : ''}
      ${undo.length ? `<button class="btn gh" id="apfundo">Undo the fill</button>` : ''}
      <small>Boxes that already have your typing in comments are left alone. Nothing is saved until you press Ctrl+S in Titan.</small>`);
    box.querySelector('#apff').onchange = e => load(e.target.files[0]);
    const go = box.querySelector('#apfgo'); if (go) go.onclick = fill;
    const un = box.querySelector('#apfundo'); if (un) un.onclick = doUndo;
  };
  /* zip reading (the app stores files uncompressed; deflate handled too) */
  async function unzip(file) {
    const tail = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer()); let eo = -1;
    for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eo = i; break; }
    if (eo < 0) throw new Error('not a zip');
    const cnt = tail.getUint16(eo + 10, true), cdSize = tail.getUint32(eo + 12, true), cdOff = tail.getUint32(eo + 16, true), cdv = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()), dec = new TextDecoder(), out = {};
    for (let i = 0, q = 0; i < cnt; i++) {
      const method = cdv.getUint16(q + 10, true), csz = cdv.getUint32(q + 20, true), nl = cdv.getUint16(q + 28, true), xl = cdv.getUint16(q + 30, true), cl = cdv.getUint16(q + 32, true), lo = cdv.getUint32(q + 42, true);
      const name = dec.decode(new Uint8Array(cdv.buffer, q + 46, nl)); q += 46 + nl + xl + cl;
      const lh = new DataView(await file.slice(lo, lo + 30).arrayBuffer()), start = lo + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      out[name] = {method, blob: file.slice(start, start + csz)};
    }
    return out;
  }
  const text = async en => en.method === 8 ? await new Response(en.blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : await en.blob.text();
  async function load(file) {
    if (!file) return;
    try {
      let j;
      if (/\.json$/i.test(file.name)) j = JSON.parse(await file.text());
      else { const z = await unzip(file), k = Object.keys(z).find(n => /(^|\/)inspection\.json$/.test(n)); if (!k) throw new Error('no inspection.json'); j = JSON.parse(await text(z[k])); }
      if (j.app !== 'AppraisALL') throw new Error('not AppraisALL');
      if (!j.titan || !j.titan.fields) return home(`<span class="warn">This inspection was sent from an older AppraisALL. Update the app on the phone (swipe it closed and reopen), then send it again.</span>`);
      insp = j; home();
    } catch (e) { home(`<span class="warn">That file isn't an AppraisALL inspection (${esc(e.message)}).</span>`); }
  }
  /* finding a box: Titan field ids look like 1004UAD_1_1-EXTEXTWALLS */
  const mainPrefix = () => { const g = document.querySelector('[id$="-RMSAGSQFTGLA"]') || document.querySelector('[id$="-EXTEXTWALLS"]'); return g ? g.id.split('-')[0] : ''; };
  const find = (f, pre) => { const all = [...document.querySelectorAll('[id$="-' + CSS.escape(f) + '"]')]; return all.find(e => e.id === pre + '-' + f) || all[0] || null; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const mouse = (el, t) => el.dispatchEvent(new MouseEvent(t, {bubbles: true, cancelable: true, view: window, button: 0, buttons: t === 'mousedown' ? 1 : 0}));
  const getText = el => el.isContentEditable ? el.textContent : el.value;
  function setText(el, v) {
    el.scrollIntoView({block: 'center'}); el.focus();
    if (el.isContentEditable) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); if (v === '') document.execCommand('delete'); else document.execCommand('insertText', false, v); }
    else { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }
    el.blur();
  }
  async function setCombo(el, list, v) {
    el.focus(); mouse(el, 'mousedown'); mouse(el, 'mouseup'); mouse(el, 'click'); await wait(120);
    const li = [...list.children].find(x => x.textContent.trim().toLowerCase() === String(v).toLowerCase()); if (!li) { document.body.click(); return false; }
    for (const t of ['mouseover', 'mouseenter', 'mousemove', 'mousedown', 'mouseup', 'click']) mouse(li, t); await wait(150);
    return el.value === li.textContent.trim();
  }
  async function fill() {
    const ops = insp.titan.fields, pre = mainPrefix(), done = [], kept = [], miss = [], same = [], long = []; undo = [];
    ui(`<div class="st">Filling… <span id="apfp">0</span> of ${ops.length}</div>`);
    for (let i = 0; i < ops.length; i++) {
      const o = ops[i], el = find(o.f, pre); box.querySelector('#apfp').textContent = i + 1;
      if (!el) { miss.push(o); continue; }
      try {
        if (o.t === 'text') {
          const old = getText(el).trim(), over = el.scrollWidth > el.clientWidth + 1;
          if ((old === o.v || (o.alts || []).includes(old)) && !(over && (o.alts || []).length && old !== o.alts[o.alts.length - 1])) { same.push(o); continue; }
          if (o.mode === 'ifEmpty' && old) { kept.push(o); continue; }
          setText(el, o.v); let used = o.v;
          /* too long for the box: use the shorter wording the phone sent */
          for (const a of o.alts || []) { if (el.scrollWidth <= el.clientWidth + 1) break; setText(el, a); used = a; }
          if (el.scrollWidth > el.clientWidth + 1) long.push(o);
          undo.push({o, el, old}); done.push({o: {...o, v: used}, old});
        } else if (o.t === 'check') {
          if (el.checked === o.v) { same.push(o); continue; }
          el.scrollIntoView({block: 'center'}); el.click(); undo.push({o, el, old: !o.v}); done.push({o, old: o.v ? 'unchecked' : 'checked'});
        } else if (o.t === 'combo') {
          const list = find(o.f + 'list', pre); if (!list) { miss.push(o); continue; }
          if (el.value === o.v) { same.push(o); continue; }
          const old = el.value; if (await setCombo(el, list, o.v)) { undo.push({o, el, list, old}); done.push({o, old}); } else miss.push(o);
        }
      } catch (e) { miss.push(o); }
    }
    document.body.click(); window.scrollTo(0, 0);
    const shown = done.filter(x => x.o.t !== 'check' || x.o.v);
    ui(`<div class="st ok"><b>Filled ${done.length} box${done.length === 1 ? '' : 'es'}.</b><small>${same.length} already matched${kept.length ? ' · ' + kept.length + ' comment box' + (kept.length > 1 ? 'es' : '') + ' kept as you had them' : ''}${miss.length ? ' · ' + miss.length + ' not on this form' : ''}</small></div>
      <small>Look it over, then press <b>Ctrl+S</b> in Titan to save.</small>
      <ul>${shown.map(x => `<li>${esc(x.o.l || x.o.f)}: <b>${esc(x.o.t === 'check' ? '✓' : x.o.v)}</b>${x.old && x.o.t !== 'check' ? ` <i>(was ${esc(x.old)})</i>` : ''}</li>`).join('')}</ul>
      ${kept.length ? `<small style="margin-top:8px">Kept your existing text in: ${esc(kept.map(x => x.o.l).join(', '))}</small>` : ''}
      ${long.length ? `<small class="warn" style="margin-top:6px">Still too long for its box, shorten by hand: ${esc(long.map(x => x.l).join(', '))}</small>` : ''}
      ${miss.length ? `<small class="warn" style="margin-top:6px">Not on this form: ${esc([...new Set(miss.map(x => x.o.l || x.o.f))].join(', '))}</small>` : ''}
      <button class="btn gh" id="apfundo">Undo the fill</button><button class="btn gh" id="apfagain">Pick another file</button>`);
    box.querySelector('#apfundo').onclick = doUndo; box.querySelector('#apfagain').onclick = () => home();
  }
  async function doUndo() {
    ui(`<div class="st">Putting it back…</div>`);
    for (const u of undo.reverse()) {
      try {
        if (u.o.t === 'text') setText(u.el, u.old);
        else if (u.o.t === 'check') { if (u.el.checked !== u.old) u.el.click(); }
        else if (u.o.t === 'combo') await setCombo(u.el, u.list, u.old || '-None Selected-');
      } catch (e) {}
    }
    undo = []; document.body.click(); home('<span class="ok">The report is back the way it was.</span>');
  }
  window.__apfill = {show: () => { show(); }, loadJSON: j => { insp = j; show(); home(); }};
  home();
})();
