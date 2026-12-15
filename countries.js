// Countries other than Nigeria, built from one generic register-check flow.
// To add a country: add an entry to COUNTRIES and a button to the country switch.
{
const L = window.NafLogic;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const COUNTRIES = {
  za: {
    name: 'South Africa',
    hero: 'Check South African medicines with SAHPRA, electrical goods with the NRCS, phones with ICASA, pharmacies with the SAPC and companies with CIPC.',
    regulators: 'SAHPRA, NRCS, ICASA or the National Consumer Commission',
    report: 'Report suspect medicines to SAHPRA, unsafe goods to the NRCS, and unregistered pharmacies to the South African Pharmacy Council.',
    regs: [
      { id: 'sahpra', name: 'SAHPRA', small: 'Medicines, devices', what: 'registration', fallbackCat: 'Registered health product',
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
      { id: 'nrcs', name: 'NRCS', small: 'Electrical, vehicles', what: 'Letter of Authority', validYears: 3, graceYears: 2, fallbackCat: 'Product under compulsory specification',
        register: 'the NRCS Letter of Authority (LoA) certificate', certOnly: true,
        intro: 'Electrical goods, vehicles and other products under compulsory specifications need an NRCS Letter of Authority before they are sold. There is no public search, so ask the seller for a copy of the LoA and photograph it.',
        fields: [
          { k: 'name', label: 'Product and model', ph: 'e.g. Defy 1.7L kettle, model K17' },
          { k: 'holder', label: 'Importer or manufacturer on the pack', ph: 'Company name' },
          { k: 'number', label: 'LoA number, if you have it', ph: 'From the certificate', mono: true } ],
        links: [ { href: 'https://www.nrcs.org.za', title: 'NRCS website', text: 'Lists the products that need a Letter of Authority and takes complaints about unsafe goods.' } ],
        resultLabel: "The seller's LoA certificate",
        hint: 'This is a Letter of Authority certificate, not a search result. "found" is false only if it is clearly not an NRCS LoA. Put the issue date in "issued" and any expiry date in "expiry". Put the product scope in "category".' },
      { id: 'icasa', name: 'ICASA', small: 'Phones, radios', what: 'type approval', fallbackCat: 'Type-approved equipment',
        register: "ICASA's database of type-approved equipment",
        intro: 'Phones, routers, radios and other wireless or telecom equipment must be type-approved by ICASA. The label usually shows an ICASA approval number.',
        fields: [
          { k: 'name', label: 'Brand and model', ph: 'e.g. Samsung SM-A155F' },
          { k: 'number', label: 'ICASA approval number on the label', ph: 'e.g. TA-2023/1234', mono: true },
          { k: 'imei', label: 'IMEI, for phones (dial *#06#)', ph: '15 digits', num: true, v: 'imei' } ],
        links: [ { href: 'https://icasa.org.za/legislation-and-regulations/equipment-type-approval/database-of-type-approved-equipment', title: 'ICASA type-approved equipment', text: 'ICASA publishes its approvals as downloadable lists. Open the latest one and search for the model.' } ],
        hint: 'The result may be a row from a spreadsheet or list. Put the model in "name", the approval number in "number" and the supplier in "holder".' },
      { id: 'sapc', name: 'SAPC', small: 'Pharmacies', what: 'pharmacy recording', fallbackCat: 'Recorded pharmacy', holderLabel: 'Pharmacist',
        register: "the South African Pharmacy Council's register search",
        intro: 'Every pharmacy must be recorded with the South African Pharmacy Council before it trades, and must have a responsible pharmacist.',
        fields: [
          { k: 'name', label: 'Pharmacy name', ph: 'e.g. Dis-Chem Menlyn' },
          { k: 'address', label: 'Pharmacy address', ph: 'Street and suburb' },
          { k: 'holder', label: 'Responsible pharmacist (optional)', ph: 'Name on the display' } ],
        links: [ { href: 'https://interns.pharma.mm3.co.za/SearchRegister', title: 'SAPC register search', text: 'Search for a pharmacy or pharmacist. This is the search linked from the SAPC website.' } ],
        hint: 'Put the responsible pharmacist in "holder" and the pharmacy registration number in "number".', noScan: true },
      { id: 'cipc', name: 'CIPC', small: 'Companies', what: 'company registration', fallbackCat: 'Company',
        register: "CIPC's company records (via BizPortal or CIPC's search)",
        intro: 'Check that the company on a pack, invoice or website really exists. The registration number itself tells you the company type and year.',
        fields: [
          { k: 'number', label: 'Company registration number', ph: 'e.g. 2015/123456/07', mono: true, v: 'cipc' },
          { k: 'name', label: 'Company name', ph: 'e.g. Sunshine Foods (Pty) Ltd' } ],
        links: [
          { href: 'https://www.bizportal.gov.za', title: 'BizPortal', text: "The government's business portal, run with CIPC. Search by company name or number." },
          { href: 'https://www.cipc.co.za', title: 'CIPC website', text: "CIPC's own services for company searches and disclosures." } ],
        hint: 'Put the company status (e.g. In Business, Deregistered) in "status" and the company type in "category".' }
    ]
  },
  gh: {
    name: 'Ghana',
    hero: "Check Ghanaian products with the FDA, certification marks with the GSA, phones with the NCA, pharmacies with the Pharmacy Council and companies with the ORC.",
    regulators: 'FDA Ghana, the Ghana Standards Authority or the NCA',
    report: 'Report suspect food, medicines or cosmetics to FDA Ghana, fake certification marks to the GSA, and unlicensed drug sellers to the Pharmacy Council.',
    regs: [
      { id: 'fdagh', name: 'FDA', small: 'Food, drugs, cosmetics', what: 'registration', fallbackCat: 'FDA-registered product',
        register: "FDA Ghana's product registry",
        intro: 'Food, medicines, herbal products, cosmetics and supplements sold in Ghana must be registered with the Food and Drugs Authority. The FDA registration number is printed on the pack.',
        fields: [
          { k: 'number', label: 'FDA registration number on the pack', ph: 'As printed after "FDA Reg. No."', mono: true },
          { k: 'name', label: 'Product name', ph: 'e.g. Voltic Natural Mineral Water' },
          { k: 'holder', label: 'Company on the pack', ph: 'Manufacturer or importer' } ],
        links: [
          { href: 'https://fdaghana.gov.gh/programmes/product-registry/', title: 'FDA Ghana product registry', text: 'Search the registered products list by name. If the page fails to load, try again later or call the FDA.' },
          { href: 'https://fdaghana.gov.gh/recall-products.php', title: 'FDA Ghana recalls', text: 'Products the FDA has recalled, with batch numbers and dates.' } ],
        hint: 'Put the product category in "category", the company or client in "holder", the registration date in "issued" and the expiry date in "expiry".' },
      { id: 'gsa', name: 'GSA', small: 'Standards marks', what: 'certification', fallbackCat: 'GSA-certified product',
        register: "the Ghana Standards Authority's list of certified products",
        qr: { hostRe: /(^|\.)gsa\.gov\.gh$/, name: 'the Ghana Standards Authority' },
        intro: 'Locally made products need a licence to carry the Ghana Standards Authority certification mark before they are sold. The GSA publishes its certified products, and newer marks carry a QR code to scan.',
        fields: [
          { k: 'name', label: 'Product', ph: 'e.g. Natural mineral water' },
          { k: 'holder', label: 'Company', ph: 'e.g. Voltic Ghana Limited' },
          { k: 'number', label: 'Licence number on the mark, if shown', ph: 'Optional', mono: true } ],
        links: [ { href: 'https://gsa.gov.gh/product-certification/', title: 'GSA product certification', text: 'Find the latest list of certified products and search it for the company and product.' } ],
        hint: 'The list shows company, product, standard, licence number, issue date and expiry date. Put the standard in "category".' },
      { id: 'nca', name: 'NCA', small: 'Phones, radios', what: 'type approval', fallbackCat: 'Type-approved equipment',
        register: "the NCA's database of type-approved equipment",
        intro: 'Phones, routers and other communications equipment sold in Ghana must be type-approved by the National Communications Authority. Approved devices carry an "NCA APPROVED" mark.',
        fields: [
          { k: 'name', label: 'Brand and model', ph: 'e.g. Tecno Spark 20' },
          { k: 'number', label: 'NCA approval number on the device', ph: 'After "NCA APPROVED:"', mono: true },
          { k: 'imei', label: 'IMEI, for phones (dial *#06#)', ph: '15 digits', num: true, v: 'imei' } ],
        links: [
          { href: 'https://portal.nca.org.gh', title: 'NCA type approval portal', text: 'Search approved equipment by brand or model.' },
          { href: 'https://nca.org.gh/type-approval-conformance/', title: 'NCA type approval', text: 'How type approval works and how approved devices are marked.' } ],
        hint: 'Put the model in "name", the approval number in "number" and the brand owner or dealer in "holder".' },
      { id: 'pcgh', name: 'Pharmacy Council', small: 'Pharmacies', what: 'pharmacy licence', fallbackCat: 'Licensed pharmacy', holderLabel: 'Superintendent',
        register: "the Pharmacy Council of Ghana's list of licensed facilities",
        intro: 'Pharmacies and over-the-counter medicine sellers must be licensed by the Pharmacy Council, which publishes licensed facilities every year.',
        fields: [
          { k: 'name', label: 'Pharmacy or medicine seller', ph: 'Name on the signboard' },
          { k: 'address', label: 'Location', ph: 'Town and area' },
          { k: 'number', label: 'Licence number, if displayed', ph: 'Optional', mono: true } ],
        links: [ { href: 'https://pcghana.org/', title: 'Pharmacy Council Ghana', text: 'Find the yearly list of licensed facilities and search it for the pharmacy.' } ],
        hint: 'Put the licence year or validity in "expiry" if shown, and the superintendent pharmacist in "holder".', noScan: true },
      { id: 'orc', name: 'ORC', small: 'Companies', what: 'company registration', fallbackCat: 'Company',
        register: "the Office of the Registrar of Companies' entity search",
        intro: 'Check that the company on a pack, invoice or website is registered with the Office of the Registrar of Companies.',
        fields: [
          { k: 'name', label: 'Company name', ph: 'e.g. Voltic Ghana Limited' },
          { k: 'number', label: 'Registration number, if you have it', ph: 'From the certificate or invoice', mono: true } ],
        links: [
          { href: 'https://orc.gov.gh/service/entity-information-search/', title: 'ORC entity information search', text: 'Look up a company, business name or partnership in the ORC database.' } ],
        hint: 'Put the entity type in "category" and the status in "status".' }
    ]
  }
};

let country = null, regs = [];
const ui = {};
const find = id => regs.find(r => r.id === id);

function build(cc) {
  country = COUNTRIES[cc]; regs = country.regs;
  const tabs = $('#genTabs'), host = $('#genPanels');
  tabs.innerHTML = regs.map((r, i) => `<button type="button" role="tab" data-g="${r.id}" aria-selected="${i === 0}">${esc(r.name)}<small>${esc(r.small)}</small></button>`).join('');
  host.innerHTML = regs.map((r, i) => `
  <div class="zap${i === 0 ? ' on' : ''}" data-p="${r.id}">
  <section>
    <div class="wrap">
      <div class="step"><b>1</b><h2>${esc(r.name)}: what you have</h2></div>
      <p class="lede">${esc(r.intro)}</p>
      ${r.noScan ? '' : `<div class="row"><label class="btn scanbtn zscan" for="zs-${r.id}" style="margin:0">Scan the label</label><input type="file" id="zs-${r.id}" accept="image/*" capture="environment" class="hide"></div><div class="fmt hide" id="zss-${r.id}" style="margin-top:12px"></div>`}
      ${r.fields.map(f => `<label for="zf-${r.id}-${f.k}">${esc(f.label)}</label>
        <input id="zf-${r.id}-${f.k}" autocomplete="off" placeholder="${esc(f.ph)}" ${f.num ? 'inputmode="numeric"' : ''} ${f.mono ? 'autocapitalize="characters"' : ''} ${f.v ? `data-v="${f.v}"` : ''}>
        ${f.v ? `<div class="fmt" id="zv-${r.id}-${f.k}" data-l="empty"><span class="dot"></span><span></span></div>` : ''}`).join('')}
      ${r.qr ? `<label>Scan the QR code on the mark</label><div class="row" style="margin-top:0"><label class="btn ghost" for="zq-${r.id}" style="margin:0;color:var(--ink)">Photograph the QR code</label><input type="file" id="zq-${r.id}" accept="image/*" capture="environment" class="hide"></div><div class="fmt hide" id="zqs-${r.id}" style="margin-top:12px"></div>` : ''}
    </div>
  </section>
  <section>
    <div class="wrap">
      <div class="step"><b>2</b><h2>${r.certOnly ? 'Ask for the certificate' : 'Look it up officially'}</h2></div>
      <div class="row"><button type="button" class="ghost zcopy" data-r="${r.id}">Copy what to search</button></div>
      <div class="grid2">${r.links.map(l => `<a class="src" href="${l.href}" target="_blank" rel="noopener"><strong>${esc(l.title)}</strong><span>${esc(l.text)}</span><em>Open ↗</em></a>`).join('')}</div>
      <label>${esc(r.resultLabel || 'The result: screenshot or text')}</label>
      <div class="drop" style="margin-top:0">
        <label class="btn ghost" for="zr-${r.id}" style="margin:0;color:var(--ink)">Add ${r.certOnly ? 'photo' : 'screenshot'}</label>
        <input type="file" id="zr-${r.id}" accept="image/*" class="hide">
        <div class="thumbs" id="zt-${r.id}"></div>
      </div>
      <textarea id="zx-${r.id}" rows="3" style="margin-top:10px" placeholder="Or paste the text"></textarea>
      <div class="row">
        <button type="button" class="zcheck" data-r="${r.id}">Check it</button>
        ${r.certOnly ? '' : `<button type="button" class="ghost znone" data-r="${r.id}">Nothing was found</button>`}
      </div>
      <div class="msg" id="zm-${r.id}"></div>
    </div>
  </section>
  </div>`).join('');
  for (const r of regs) ui[r.id] = { img: null, qr: null };
  validateAll();
  if (window.App && App.noScan) for (const l of document.querySelectorAll('.zscan')) l.classList.add('hide');
  $('#genReport').textContent = country.report;
  return country;
}

function wire() {
  const tabs = $('#genTabs'), host = $('#genPanels');
  tabs.addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (b) setTab(b.dataset.g); });
  host.addEventListener('input', e => { if (e.target.dataset.v) validate(e.target); });
  host.addEventListener('blur', e => { if (e.target.dataset.v === 'cipc') { const c = L.cipcParse(e.target.value); if (c.number) e.target.value = c.number; } }, true);
  host.addEventListener('change', async e => {
    const t = e.target; if (t.type !== 'file' || !t.files[0]) return;
    const f = t.files[0]; t.value = '';
    if (t.id.startsWith('zr-')) {
      const id = t.id.slice(3); ui[id].img = await App.shrink(f);
      const th = $('#zt-' + id); th.textContent = ''; const i = new Image(); i.src = URL.createObjectURL(ui[id].img); i.alt = 'Result'; th.appendChild(i);
    } else if (t.id.startsWith('zs-')) scan(t.id.slice(3), f);
    else if (t.id.startsWith('zq-')) qr(t.id.slice(3), f);
  });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('zcheck')) check(b.dataset.r, b);
    if (b.classList.contains('znone')) none(b.dataset.r);
    if (b.classList.contains('zcopy')) copy(b.dataset.r, b);
  });
}
function val(id, k) { const el = $(`#zf-${id}-${k}`); return el ? el.value.trim() : ''; }
function setV(id, k, v) { const el = $(`#zf-${id}-${k}`); if (el && v && !el.value) el.value = v; }
function validate(input) {
  const out = $('#zv-' + input.id.slice(3)); if (!out) return;
  const c = input.dataset.v === 'cipc' ? L.cipcParse(input.value) : L.imeiCheck(input.value);
  out.dataset.l = c.level;
  out.lastChild.textContent = input.dataset.v === 'imei' && c.level === 'empty' ? 'Optional. Dial *#06# to see it.' : c.msg;
}
function validateAll() { for (const i of document.querySelectorAll('#genPanels input[data-v]')) validate(i); }
function setTab(id) {
  for (const b of document.querySelectorAll('#genTabs button')) b.setAttribute('aria-selected', b.dataset.g === id);
  for (const p of document.querySelectorAll('#genPanels .zap')) p.classList.toggle('on', p.dataset.p === id);
  $('#result').classList.add('hide');
}
async function copy(id, b) {
  const q = val(id, 'number') || val(id, 'name') || val(id, 'holder');
  if (!q) { $(`#zf-${id}-${find(id).fields[0].k}`).focus(); return; }
  try { await navigator.clipboard.writeText(q); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; }
  setTimeout(() => b.textContent = 'Copy what to search', 2500);
}
function status(el, txt, lvl) { el.classList.remove('hide'); el.dataset.l = lvl || ''; el.innerHTML = '<span class="dot"></span><span></span>'; el.lastChild.textContent = txt; }

async function qr(id, file) {
  const st = $('#zqs-' + id); status(st, 'Reading the QR code…', '');
  try { const txt = await App.decodeQR(file); const q = L.qrCheckFor(txt, find(id).qr); q.raw = txt; ui[id].qr = q; status(st, q.msg, q.level); }
  catch { ui[id].qr = null; status(st, 'Could not read that photo. Try again.', 'bad'); }
}

async function scan(id, file) {
  const st = $('#zss-' + id), sample = App.sample();
  if (!sample || !(await App.canImages())) { status(st, 'Scanning isn\'t available here. Type the details instead.', 'warn'); return; }
  status(st, 'Reading the label…', '');
  const r = find(id);
  try {
    const img = await App.shrink(file);
    const v = await sample.json(
`You read photos of products, labels and packaging sold in ${country.name}. Extract what is printed; never guess.
Return JSON only: {"number": the ${r.name} ${r.what} number printed on it${r.fields.find(f => f.v === 'cipc') ? ', like 2015/123456/07' : ''}, or null,
"name": ${id === 'cipc' || id === 'orc' ? 'company name' : 'brand, product and model or strength'} or null, "holder": company named as manufacturer, importer or registration holder, or null, "imei": 15-digit IMEI if printed, or null, "problem": short note if something is missing or blurred, else null}`,
      { images: [img], modelTier: 'default' });
    setV(id, 'number', r.fields.find(f => f.v === 'cipc') ? (L.cipcParse(v.number).number || v.number) : v.number);
    setV(id, 'name', v.name); setV(id, 'holder', v.holder);
    if (v.imei) setV(id, 'imei', String(v.imei).replace(/\D/g, ''));
    validateAll();
    status(st, v.problem ? 'Label read: ' + v.problem : 'Label read. Check the details below match the pack.', v.problem ? 'warn' : 'ok');
  } catch (err) { status(st, err && err.code === 'rate_limited' ? 'Too many scans just now. Wait a minute.' : 'Could not read the label. Type the details instead.', 'bad'); }
}

function finish(r, label, reg, res) {
  const cipc = r.fields.find(f => f.v === 'cipc'), imei = r.fields.find(f => f.v === 'imei');
  if (cipc) { const c = L.cipcParse(label.number || reg.number || ''); res.category = reg.category || c.typeName || r.fallbackCat; if (c.level === 'bad') res.issues.unshift(c.msg); }
  else res.category = reg.category || r.fallbackCat;
  if (imei) { const c = L.imeiCheck(val(r.id, 'imei')); if (c.level === 'bad') { res.issues.unshift('IMEI: ' + c.msg); res.verdict = 'mismatch'; res.title = 'IMEI problem'; } }
  const q = ui[r.id].qr;
  if (q) { if (q.level === 'bad') { res.issues.unshift('QR code: ' + q.msg); if (res.verdict === 'ok' || res.verdict === 'partial') { res.verdict = 'mismatch'; res.title = 'Suspect mark'; } } else res.notes.push('QR code: ' + q.msg); }
  if (reg.found === false) res.category = '';
  const lab = { nrn: label.number || label.name, name: label.name, maker: label.holder || '' };
  App.setLast(lab, { name: reg.name || label.name });
  App.render(lab, null, res,
    reg.found === false ? [['Searched for', [label.name, label.number].filter(Boolean).join(' · ')]]
      : [['Name', reg.name], ['Number', reg.number], ['Category', reg.category], ['Status', reg.status], [r.holderLabel || 'Holder', reg.holder], ['Address', reg.address], ['Issued', reg.issued], ['Expires', reg.expiry], ['IMEI', imei ? L.imeiCheck(val(r.id, 'imei')).imei : ''], ['QR links to', q ? (q.host || 'Not a web link') : '']],
    `What ${r.name} shows`);
}
function labelOf(id) { return { number: val(id, 'number'), name: val(id, 'name'), holder: val(id, 'holder'), address: val(id, 'address') }; }
function none(id) {
  const r = find(id), label = labelOf(id);
  if (!label.number && !label.name && !label.holder) { $('#zm-' + id).className = 'msg err'; $('#zm-' + id).textContent = 'Enter what you searched for first.'; return; }
  finish(r, label, { found: false }, L.registerCheck(label, { found: false }, { what: r.what }));
}
async function check(id, btn) {
  const r = find(id), msg = $('#zm-' + id), label = labelOf(id), img = ui[id].img, text = $('#zx-' + id).value.trim(), sample = App.sample();
  msg.className = 'msg'; msg.textContent = '';
  if (!label.number && !label.name && !label.holder) { msg.className = 'msg err'; msg.textContent = 'Enter the details in step 1 first.'; return; }
  if (!img && !text) { msg.className = 'msg err'; msg.textContent = 'Add a screenshot or photo, or paste the text.'; return; }
  if (!sample || (img && !(await App.canImages()))) { msg.className = 'msg err'; msg.textContent = img ? 'Pictures can\'t be read here. Paste the text instead.' : 'Reading results needs the Claude version of this app.'; return; }
  btn.disabled = true; msg.textContent = 'Reading it…';
  let v;
  try {
    v = await sample.json(
`The user is checking a product or business in ${country.name} against ${r.register}. They are looking for ${[label.name && `"${label.name}"`, label.holder && `from "${label.holder}"`, label.number && `number ${label.number}`].filter(Boolean).join(', ')}. Below is ${img ? 'a picture' : 'text'} of what they found. Read only what is shown; never guess or fill in.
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
function reset() { if (country) build(Object.keys(COUNTRIES).find(k => COUNTRIES[k] === country)); }

window.Countries = { list: COUNTRIES, build, wire, reset, current: () => country };
}
