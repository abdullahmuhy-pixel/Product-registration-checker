// South Africa: regulators built from one generic register-check flow.
{
const L = window.NafLogic;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ZA = [
  { id: 'sahpra', name: 'SAHPRA', small: 'Medicines, devices', what: 'registration',
    register: "SAHPRA's Registered Health Products Database or its Online Medicines Directory",
    intro: 'SAHPRA registers medicines, complementary medicines, medical devices and veterinary medicines. The registration number ("Reg. No.") is printed on the box and leaflet.',
    fields: [
      { k: 'number', label: 'Registration number on the pack', ph: 'e.g. A40/2.8/0123', mono: true },
      { k: 'name', label: 'Product name and strength', ph: 'e.g. Panado 500 mg tablets' },
      { k: 'holder', label: 'Company on the pack', ph: 'Holder of the registration' } ],
    links: [
      { href: 'https://medapps.sahpra.org.za:6006/', title: 'Registered Health Products Database', text: 'Search by product name or registration number. Shows the holder, status and category.' },
      { href: 'https://medsinfo.sahpra.org.za', title: 'Online Medicines Directory', text: 'Patient information for over-the-counter medicines, searchable by name.' } ],
    hint: 'The category is the schedule, pharmacological classification or product type shown.' },
  { id: 'nrcs', name: 'NRCS', small: 'Electrical, vehicles', what: 'Letter of Authority', validYears: 3, graceYears: 2,
    register: "the NRCS Letter of Authority (LoA) certificate",
    intro: 'Electrical goods, vehicles and other products under compulsory specifications need an NRCS Letter of Authority before they are sold. There is no public search, so ask the seller for a copy of the LoA and photograph it.',
    fields: [
      { k: 'name', label: 'Product and model', ph: 'e.g. Defy 1.7L kettle, model K17' },
      { k: 'holder', label: 'Importer or manufacturer on the pack', ph: 'Company name' },
      { k: 'number', label: 'LoA number, if you have it', ph: 'From the certificate', mono: true } ],
    links: [ { href: 'https://www.nrcs.org.za', title: 'NRCS website', text: 'Lists the products that need a Letter of Authority and takes complaints about unsafe goods.' } ],
    resultLabel: "The seller's LoA certificate",
    hint: 'This is a Letter of Authority certificate, not a search result. "found" is false only if it is clearly not an NRCS LoA. Put the issue date in "issued" and any expiry date in "expiry". Put the product scope in "category".' },
  { id: 'icasa', name: 'ICASA', small: 'Phones, radios', what: 'type approval',
    register: "ICASA's database of type-approved equipment",
    intro: 'Phones, routers, radios and other wireless or telecom equipment must be type-approved by ICASA. The label usually shows an ICASA approval number.',
    fields: [
      { k: 'name', label: 'Brand and model', ph: 'e.g. Samsung SM-A155F' },
      { k: 'number', label: 'ICASA approval number on the label', ph: 'e.g. TA-2023/1234', mono: true },
      { k: 'imei', label: 'IMEI, for phones (dial *#06#)', ph: '15 digits', num: true } ],
    links: [ { href: 'https://icasa.org.za/legislation-and-regulations/equipment-type-approval/database-of-type-approved-equipment', title: 'ICASA type-approved equipment', text: 'ICASA publishes its approvals as downloadable lists. Open the latest one and search for the model.' } ],
    hint: 'The result may be a row from a spreadsheet or list. Put the model in "name", the approval number in "number" and the supplier in "holder".' },
  { id: 'sapc', name: 'SAPC', small: 'Pharmacies', what: 'pharmacy recording',
    register: "the South African Pharmacy Council's register search",
    intro: 'Every pharmacy must be recorded with the South African Pharmacy Council before it trades, and must have a responsible pharmacist.',
    fields: [
      { k: 'name', label: 'Pharmacy name', ph: 'e.g. Dis-Chem Menlyn' },
      { k: 'address', label: 'Pharmacy address', ph: 'Street and suburb' },
      { k: 'holder', label: 'Responsible pharmacist (optional)', ph: 'Name on the display' } ],
    links: [ { href: 'https://interns.pharma.mm3.co.za/SearchRegister', title: 'SAPC register search', text: 'Search for a pharmacy or pharmacist. This is the search linked from the SAPC website.' } ],
    hint: 'Put the responsible pharmacist in "holder" and the pharmacy registration number in "number".', noScan: true },
  { id: 'cipc', name: 'CIPC', small: 'Companies', what: 'company registration',
    register: "CIPC's company records (via BizPortal or CIPC's search)",
    intro: 'Check that the company on a pack, invoice or website really exists. The registration number itself tells you the company type and year.',
    fields: [
      { k: 'number', label: 'Company registration number', ph: 'e.g. 2015/123456/07', mono: true },
      { k: 'name', label: 'Company name', ph: 'e.g. Sunshine Foods (Pty) Ltd' } ],
    links: [
      { href: 'https://www.bizportal.gov.za', title: 'BizPortal', text: "The government's business portal, run with CIPC. Search by company name or number." },
      { href: 'https://www.cipc.co.za', title: 'CIPC website', text: 'CIPC\'s own services for company searches and disclosures.' } ],
    hint: 'Put the company status (e.g. In Business, Deregistered) in "status" and the company type in "category".' }
];

const ui = {};
function cur() { return document.body.dataset.zareg || 'sahpra'; }

function build() {
  const tabs = $('#zaTabs'), host = $('#zaPanels');
  tabs.innerHTML = ZA.map(r => `<button type="button" role="tab" data-za="${r.id}" aria-selected="${r.id === 'sahpra'}">${esc(r.name)}<small>${esc(r.small)}</small></button>`).join('');
  host.innerHTML = ZA.map(r => `
  <section class="zap" data-p="${r.id}">
    <div class="wrap">
      <div class="step"><b>1</b><h2>${esc(r.name)}: what you have</h2></div>
      <p class="lede">${esc(r.intro)}</p>
      ${r.noScan ? '' : `<div class="row"><label class="btn scanbtn zscan" for="zs-${r.id}" style="margin:0">Scan the label</label><input type="file" id="zs-${r.id}" accept="image/*" capture="environment" class="hide"></div><div class="fmt hide" id="zss-${r.id}" style="margin-top:12px"></div>`}
      ${r.fields.map(f => `<label for="zf-${r.id}-${f.k}">${esc(f.label)}</label>
        <input id="zf-${r.id}-${f.k}" autocomplete="off" placeholder="${esc(f.ph)}" ${f.num ? 'inputmode="numeric"' : ''} ${f.mono ? 'autocapitalize="characters"' : ''}>
        ${(r.id === 'cipc' && f.k === 'number') || f.k === 'imei' ? `<div class="fmt" id="zv-${r.id}-${f.k}" data-l="empty"><span class="dot"></span><span></span></div>` : ''}`).join('')}
    </div>
  </section>
  <section class="zap" data-p="${r.id}">
    <div class="wrap">
      <div class="step"><b>2</b><h2>${r.id === 'nrcs' ? 'Ask for the LoA' : 'Look it up officially'}</h2></div>
      <div class="row"><button type="button" class="ghost zcopy" data-r="${r.id}">Copy what to search</button></div>
      <div class="grid2">${r.links.map(l => `<a class="src" href="${l.href}" target="_blank" rel="noopener"><strong>${esc(l.title)}</strong><span>${esc(l.text)}</span><em>Open ↗</em></a>`).join('')}</div>
      <label>${esc(r.resultLabel || 'The result: screenshot or text')}</label>
      <div class="drop" style="margin-top:0">
        <label class="btn ghost" for="zr-${r.id}" style="margin:0;color:var(--ink)">Add ${r.id === 'nrcs' ? 'photo' : 'screenshot'}</label>
        <input type="file" id="zr-${r.id}" accept="image/*" class="hide">
        <div class="thumbs" id="zt-${r.id}"></div>
      </div>
      <textarea id="zx-${r.id}" rows="3" style="margin-top:10px" placeholder="Or paste the text"></textarea>
      <div class="row">
        <button type="button" class="zcheck" data-r="${r.id}">Check it</button>
        ${r.id === 'nrcs' ? '' : `<button type="button" class="ghost znone" data-r="${r.id}">Nothing was found</button>`}
      </div>
      <div class="msg" id="zm-${r.id}"></div>
    </div>
  </section>`).join('');
  for (const r of ZA) ui[r.id] = { img: null };
  tabs.addEventListener('click', e => { const b = e.target.closest('button[data-za]'); if (b) setZa(b.dataset.za); });
  host.addEventListener('input', e => { if (e.target.id === 'zf-cipc-number') showCipc(); if (e.target.id === 'zf-icasa-imei') showImei(); });
  host.addEventListener('blur', e => { if (e.target.id === 'zf-cipc-number') { const c = L.cipcParse(e.target.value); if (c.number) e.target.value = c.number; } }, true);
  host.addEventListener('change', async e => {
    const t = e.target; if (t.type !== 'file' || !t.files[0]) return;
    const f = t.files[0]; t.value = '';
    if (t.id.startsWith('zr-')) {
      const id = t.id.slice(3); ui[id].img = await App.shrink(f);
      const th = $('#zt-' + id); th.textContent = ''; const i = new Image(); i.src = URL.createObjectURL(ui[id].img); i.alt = 'Result'; th.appendChild(i);
    } else if (t.id.startsWith('zs-')) scan(t.id.slice(3), f);
  });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('zcheck')) check(b.dataset.r, b);
    if (b.classList.contains('znone')) none(b.dataset.r);
    if (b.classList.contains('zcopy')) copy(b.dataset.r, b);
  });
  showCipc(); showImei();
}
function val(id, k) { const el = $(`#zf-${id}-${k}`); return el ? el.value.trim() : ''; }
function setV(id, k, v) { const el = $(`#zf-${id}-${k}`); if (el && v && !el.value) el.value = v; }
function fmt(el, level, msg) { el.dataset.l = level; el.lastChild.textContent = msg; }
function showCipc() { const c = L.cipcParse(val('cipc', 'number')); fmt($('#zv-cipc-number'), c.level, c.msg); }
function showImei() { const c = L.imeiCheck(val('icasa', 'imei')); fmt($('#zv-icasa-imei'), c.level, c.level === 'empty' ? 'Optional. Dial *#06# to see it.' : c.msg); }

function setZa(id) {
  document.body.dataset.zareg = id;
  for (const b of document.querySelectorAll('#zaTabs button')) b.setAttribute('aria-selected', b.dataset.za === id);
  $('#result').classList.add('hide');
}
async function copy(id, b) {
  const q = val(id, 'number') || val(id, 'name'); if (!q) { $(`#zf-${id}-${ZA.find(r => r.id === id).fields[0].k}`).focus(); return; }
  try { await navigator.clipboard.writeText(q); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; }
  setTimeout(() => b.textContent = 'Copy what to search', 2500);
}
function status(el, txt, lvl) { el.classList.remove('hide'); el.dataset.l = lvl || ''; el.innerHTML = '<span class="dot"></span><span></span>'; el.lastChild.textContent = txt; }

async function scan(id, file) {
  const r = ZA.find(x => x.id === id), st = $('#zss-' + id), sample = App.sample();
  if (!sample || !(await App.canImages())) { status(st, 'Scanning isn\'t available here. Type the details instead.', 'warn'); return; }
  status(st, 'Reading the label…', '');
  try {
    const img = await App.shrink(file);
    const v = await sample.json(
`You read photos of products, labels and packaging sold in South Africa. Extract what is printed; never guess.
Return JSON only: {"number": ${id === 'sahpra' ? 'the SAHPRA registration number printed after "Reg. No."' : id === 'icasa' ? 'the ICASA type-approval number' : id === 'cipc' ? 'a company registration number like 2015/123456/07' : 'any certificate or authority number'} or null,
"name": ${id === 'cipc' ? 'company name' : 'brand, product and model or strength'} or null, "holder": company named as manufacturer, importer or registration holder, or null, "imei": 15-digit IMEI if printed, or null, "problem": short note if something is missing or blurred, else null}`,
      { images: [img], modelTier: 'default' });
    setV(id, 'number', id === 'cipc' ? (L.cipcParse(v.number).number || v.number) : v.number);
    setV(id, 'name', v.name); setV(id, 'holder', v.holder);
    if (v.imei) setV(id, 'imei', String(v.imei).replace(/\D/g, ''));
    showCipc(); showImei();
    status(st, v.problem ? 'Label read: ' + v.problem : 'Label read. Check the details below match the pack.', v.problem ? 'warn' : 'ok');
  } catch (err) { status(st, err && err.code === 'rate_limited' ? 'Too many scans just now. Wait a minute.' : 'Could not read the label. Type the details instead.', 'bad'); }
}

function finish(r, label, reg, res) {
  if (r.id === 'cipc') { const c = L.cipcParse(label.number || reg.number || ''); res.category = reg.category || c.typeName || 'Company'; if (c.level === 'bad') res.issues.unshift(c.msg); }
  else res.category = reg.category || ({ sahpra: 'Registered health product', nrcs: 'Product under compulsory specification', icasa: 'Type-approved equipment', sapc: 'Recorded pharmacy' })[r.id];
  if (r.id === 'icasa') { const c = L.imeiCheck(val('icasa', 'imei')); if (c.level === 'bad') { res.issues.unshift('IMEI: ' + c.msg); res.verdict = 'mismatch'; res.title = 'IMEI problem'; } }
  if (reg.found === false) res.category = '';
  App.setLast({ nrn: label.number || label.name, name: label.name, maker: label.holder || '' }, { name: reg.name || label.name });
  App.render({ nrn: label.number || label.name, name: label.name, maker: label.holder || '' }, null, res,
    reg.found === false ? [['Searched for', [label.name, label.number].filter(Boolean).join(' · ')]]
      : [['Name', reg.name], ['Number', reg.number], ['Category', reg.category], ['Status', reg.status], [r.id === 'sapc' ? 'Pharmacist' : 'Holder', reg.holder], ['Address', reg.address], ['Issued', reg.issued], ['Expires', reg.expiry], ['IMEI', r.id === 'icasa' ? L.imeiCheck(val('icasa', 'imei')).imei : '']],
    `What ${r.name} shows`);
}
function labelOf(id) { return { number: val(id, 'number'), name: val(id, 'name'), holder: val(id, 'holder'), address: val(id, 'address') }; }
function none(id) {
  const r = ZA.find(x => x.id === id), label = labelOf(id);
  if (!label.number && !label.name) { $('#zm-' + id).className = 'msg err'; $('#zm-' + id).textContent = 'Enter what you searched for first.'; return; }
  finish(r, label, { found: false }, L.registerCheck(label, { found: false }, { what: r.what }));
}
async function check(id, btn) {
  const r = ZA.find(x => x.id === id), msg = $('#zm-' + id), label = labelOf(id), img = ui[id].img, text = $('#zx-' + id).value.trim(), sample = App.sample();
  msg.className = 'msg'; msg.textContent = '';
  if (!label.number && !label.name) { msg.className = 'msg err'; msg.textContent = 'Enter the details in step 1 first.'; return; }
  if (!img && !text) { msg.className = 'msg err'; msg.textContent = 'Add a screenshot or photo, or paste the text.'; return; }
  if (!sample || (img && !(await App.canImages()))) { msg.className = 'msg err'; msg.textContent = img ? 'Pictures can\'t be read here. Paste the text instead.' : 'Reading results isn\'t available here.'; return; }
  btn.disabled = true; msg.textContent = 'Reading it…';
  let v;
  try {
    v = await sample.json(
`The user is checking a product or business in South Africa against ${r.register}. They are looking for ${[label.name && `"${label.name}"`, label.number && `number ${label.number}`].filter(Boolean).join(', ')}. Below is ${img ? 'a picture' : 'text'} of what they found. Read only what is shown; never guess or fill in.
If several entries are listed, pick the one that matches best. "found" is false if nothing matching is shown.
"looks_official" is false if this does not look like it comes from ${r.name}.
${r.hint || ''}
Return JSON only: {"found": boolean, "looks_official": boolean, "name": string|null, "number": string|null, "category": string|null, "status": string|null, "holder": string|null, "address": string|null, "issued": string|null, "expiry": string|null}
${text ? '\nText:\n"""\n' + text.slice(0, 6000) + '\n"""' : ''}`, { images: img ? [img] : [], modelTier: 'default' });
  } catch (err) { msg.className = 'msg err'; msg.textContent = err && err.code === 'rate_limited' ? 'Too many checks just now. Wait a minute.' : 'Could not read that. Try a clearer picture or paste the text.'; btn.disabled = false; return; }
  btn.disabled = false; msg.textContent = '';
  const reg = { found: v.found !== false, name: v.name || '', number: v.number || '', category: v.category || '', status: v.status || '', holder: v.holder || '', address: v.address || '', issued: v.issued || '', expiry: v.expiry || '' };
  const res = L.registerCheck(label, reg, { what: r.what, validYears: r.validYears, graceYears: r.graceYears });
  if (v.looks_official === false) { res.issues.unshift(`This does not look like it comes from ${r.name}.`); if (res.verdict === 'ok') { res.verdict = 'partial'; res.title = 'Check the source'; } }
  finish(r, label, reg, res);
}

function resetZa() {
  for (const el of document.querySelectorAll('#zaPanels input:not([type=file]), #zaPanels textarea')) el.value = '';
  for (const r of ZA) { ui[r.id].img = null; const t = $('#zt-' + r.id); if (t) t.textContent = ''; }
  showCipc(); showImei();
}
window.ZaApp = { build, setZa, resetZa };
}
