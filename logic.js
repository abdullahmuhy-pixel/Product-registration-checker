// Pure logic for the NAFDAC registration checker. No DOM, no network.
(function (root) {
  // Clean whatever was typed or read off a label into a standard NAFDAC number.
  function normNRN(raw) {
    if (!raw) return '';
    let s = String(raw).toUpperCase();
    s = s.replace(/NAFDAC/g, ' ').replace(/\bREG(ISTRATION)?\b\.?/g, ' ')
         .replace(/\bN(O|UMBER)\b\.?/g, ' ').replace(/\bNRN\b/g, ' ').replace(/[:#]/g, ' ');
    s = s.replace(/[‐-―−_\/\\.]/g, '-');   // odd dashes, slashes, dots -> hyphen
    s = s.trim().replace(/\s*-\s*/g, '-');                 // "A4 - 1234" -> "A4-1234"
    s = s.replace(/\s+/g, ' ');
    // "A4 1234" (space instead of hyphen) -> "A4-1234"
    let m = s.match(/^([A-Z0-9]{2}) (\d{3,6}[A-Z]{0,2})$/);
    if (m) s = m[1] + '-' + m[2];
    s = s.replace(/\s+/g, '');
    // Labels misread by eye or camera: O/I/L/S in the numeric part after the hyphen
    m = s.match(/^([A-Z0-9]{2})-([0-9OILS]{2,5}[0-9])([A-Z]{0,2})$/);
    if (m) {
      const digits = m[2].replace(/O/g, '0').replace(/[IL]/g, '1').replace(/S/g, '5');
      s = m[1] + '-' + digits + m[3];
    }
    return s.replace(/^-+|-+$/g, '');
  }

  // Shape check only. It never says a number is registered.
  function formatCheck(n) {
    if (!n) return { level: 'empty', msg: 'Enter the number printed after "NAFDAC Reg. No."' };
    if (/^[A-Z0-9]{2}-\d{3,6}[A-Z]{0,2}$/.test(n))
      return { level: 'ok', msg: 'Looks like a normal NAFDAC number. Now check it on the official register.' };
    if (!/\d/.test(n)) return { level: 'bad', msg: 'There are no digits. Real NAFDAC numbers always have digits.' };
    if (!n.includes('-')) return { level: 'warn', msg: 'No hyphen. Most NAFDAC numbers look like 03-6514 or A4-1234. Check the label again.' };
    return { level: 'warn', msg: 'Unusual shape. Check the label again before you trust it.' };
  }

  const STOP = new Set(['the','and','of','for','with','tablet','tablets','tab','tabs','capsule','capsules','cap','caps',
    'mg','ml','g','kg','l','cl','syrup','suspension','injection','inj','cream','oral','solution','bp','usp','ltd','limited',
    'plc','nig','nigeria','co','company','industries','industry','pharmaceutical','pharmaceuticals','pharma','products','product','inc','sa','pvt']);
  function tokens(s) {
    return new Set(String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ')
      .filter(t => t.length >= 2 && !STOP.has(t) && !/^\d+$/.test(t)));
  }
  // Share of the shorter name's words that also appear in the other name (0..1), or null if either is blank.
  function nameScore(a, b) {
    const A = tokens(a), B = tokens(b);
    if (!A.size || !B.size) return null;
    let hit = 0; for (const t of A) if (B.has(t)) hit++;
    return hit / Math.min(A.size, B.size);
  }

  function statusClass(s) {
    const t = String(s || '').toLowerCase();
    if (!t) return 'unknown';
    if (/(expired|suspend|cancel|revok|withdraw|reject|\bbann?ed\b|\bban\b|delist|inactive|not active|deregist|liquidat|dissolv|lapsed|struck|removed)/.test(t)) return 'bad';
    if (/renew|pending|process/.test(t)) return 'renewal';
    if (/(active|valid|approved|registered|current|in business|recorded|authori[sz]ed)/.test(t)) return 'active';
    return 'unknown';
  }

  function parseDate(s) {
    const m = String(s || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})/) || null;
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    const m2 = String(s || '').match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); // dd/mm/yyyy (Nigerian order)
    if (m2) return new Date(+m2[3], +m2[2] - 1, +m2[1]);
    return null;
  }

  // label: {nrn, name, maker}; reg: {found, nrn, name, category, status, applicant, expiry}
  function compare(label, reg, today) {
    today = today || new Date();
    const issues = [], notes = [];
    if (!reg || reg.found === false)
      return { verdict: 'not_found', title: 'Not on the register',
        text: 'No record came back for this number. Check every letter and digit. If it is still missing, do not buy or sell it, and report it to NAFDAC.',
        issues, notes, category: '' };

    const ln = normNRN(label.nrn), rn = normNRN(reg.nrn);
    const nrnMatch = ln && rn ? ln === rn : null;
    if (nrnMatch === false) issues.push(`The register shows ${rn}, but the label says ${ln}.`);

    const ns = nameScore(label.name, reg.name);
    if (ns !== null && ns < 0.34) issues.push(`This number is registered to "${reg.name}", not "${label.name}". Fakes often copy a real number from another product.`);
    else if (ns !== null && ns < 0.67) notes.push(`Product names only partly match ("${label.name}" vs "${reg.name}"). Check the brand and strength.`);
    if (ns === null) notes.push('Add the product name from the label to check it against the register.');

    const ms = nameScore(label.maker, reg.applicant);
    if (ms !== null && ms < 0.34) notes.push(`The register lists "${reg.applicant}" as the holder. The label names "${label.maker}". That can be fine (a distributor or importer), but check it.`);

    let st = statusClass(reg.status);
    const exp = parseDate(reg.expiry);
    if (exp && exp < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
      st = 'bad'; issues.push(`The registration expired on ${reg.expiry}.`);
    }
    if (st === 'bad' && !issues.some(i => i.startsWith('The registration expired')))
      issues.push(`The register status is "${reg.status}".`);

    const category = reg.category || '';
    let verdict, title, text;
    if (nrnMatch === false || (ns !== null && ns < 0.34)) {
      verdict = 'mismatch'; title = 'Does not match';
      text = 'The number and the product do not belong together. Treat this product as suspect.';
    } else if (st === 'bad') {
      verdict = 'invalid'; title = 'Registration not valid';
      text = 'The number exists, but it is not valid right now. The product should not be on sale.';
    } else if (st === 'renewal') {
      verdict = 'renewal'; title = 'Registered, renewal in progress';
      text = 'The product is on the register, and its renewal is being processed. That is normal, but check again later.';
    } else if (st === 'active' && (ns === null || ns >= 0.67)) {
      verdict = ns === null ? 'partial' : 'ok';
      title = ns === null ? 'Registered (name not compared)' : 'Registered and matches';
      text = ns === null ? 'The number is active on the register. Add the label name to confirm it is the same product.'
        : 'The number is active and belongs to this product. Keep in mind that a copied number on a fake pack would still pass. Check the seal, batch and expiry too.';
    } else {
      verdict = 'partial'; title = 'Check the details';
      text = 'The number is on the register, but some details could not be confirmed. Read the notes below.';
    }
    if (st === 'unknown' && verdict !== 'mismatch') notes.push('The register status was not shown in what you gave me.');
    return { verdict, title, text, issues, notes, category, nameScore: ns };
  }

  // Which Nigerian regulator covers a kind of product.
  const NAF_KINDS = ['food','drink','packaged water','medicine','cosmetic','chemical','disinfectant','veterinary','herbal','medical device','vaccine'];
  const SON_KINDS = ['electrical','electronics','building material','auto part','gas cylinder','textile','household','toy','industrial','other manufactured'];
  const NCC_KINDS = ['phone','tablet','router','modem','mifi','telecom','smartwatch','walkie','radio transmitter','sim'];
  function regulatorFor(kind) {
    const k = String(kind || '').toLowerCase();
    if (NCC_KINDS.some(x => k.includes(x))) return 'ncc';
    if (NAF_KINDS.some(x => k.includes(x))) return 'nafdac';
    if (SON_KINDS.some(x => k.includes(x))) return 'son';
    return '';
  }

  // Where a scanned PAM sticker QR leads. Never says the sticker is genuine.
  function qrInfo(txt) {
    const t = String(txt || '').trim();
    if (!t) return { level: 'bad', host: '', msg: 'The QR code could not be read. Try a sharper, closer photo.' };
    let u = null; try { u = new URL(t); } catch {}
    if (!u || !/^https?:$/.test(u.protocol))
      return { level: 'warn', host: '', msg: 'This QR code holds text, not a web link. Scan it with the official SONPAM app to check it.' };
    const host = u.hostname.toLowerCase();
    if (/(^|\.)son\.gov\.ng$/.test(host) || /(^|\.)sonpam\./.test(host))
      return { level: 'ok', host, msg: `It links to ${host}, which looks like SON's own system. Still confirm with the SONPAM app.` };
    if (host.endsWith('.gov.ng'))
      return { level: 'warn', host, msg: `It links to ${host}, a Nigerian government site but not SON's. Check it with the SONPAM app.` };
    return { level: 'bad', host, msg: `It links to ${host}, which is not a SON or government address. A copied or fake sticker often points somewhere else. Check it with the SONPAM app before you buy.` };
  }

  // Generic version for other regulators' QR marks. o: {hostRe, name, app}
  function qrCheckFor(txt, o) {
    const t = String(txt || '').trim(), how = o.app ? `Confirm it with ${o.app}.` : `Confirm it on ${o.name}'s website.`;
    if (!t) return { level: 'bad', host: '', msg: 'The QR code could not be read. Try a sharper, closer photo.' };
    let u = null; try { u = new URL(t); } catch {}
    if (!u || !/^https?:$/.test(u.protocol)) return { level: 'warn', host: '', msg: `This QR code holds text, not a web link. ${how}` };
    const host = u.hostname.toLowerCase();
    if (o.hostRe.test(host)) return { level: 'ok', host, msg: `It links to ${host}, which is ${o.name}'s own address. Check the page it opens matches this product.` };
    return { level: 'bad', host, msg: `It links to ${host}, which is not ${o.name}'s address. Copied or fake marks often point somewhere else. ${how}` };
  }

  // ---------- Alerts ----------
  // items: [{title, product, date, ...}]; names: product names the user checked. Adds .match to items, newest first.
  function matchAlerts(items, names) {
    const list = (items || []).filter(i => i && i.title).map(i => {
      const hay = [i.product, i.title].filter(Boolean).join(' ');
      let match = '';
      for (const n of names || []) { const s = nameScore(n, hay); if (s !== null && s >= 0.6 && tokens(n).size >= 1) { match = n; break; } }
      const d = parseDate(i.date) || (/^\d{4}-\d{2}$/.test(i.date || '') ? new Date(+i.date.slice(0, 4), +i.date.slice(5) - 1, 1) : null);
      return Object.assign({}, i, { match, t: d ? d.getTime() : 0 });
    });
    return list.sort((a, b) => b.t - a.t);
  }
  const fresh = (iso, now, hours) => { const t = Date.parse(iso || ''); return !isNaN(t) && (now - t) < hours * 3600e3; };

  // ---------- Expiry dates ----------
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
  const endOfMonth = (y, m) => { const d = new Date(y, m + 1, 0); d.monthOnly = true; return d; };
  const fullYear = y => y < 100 ? 2000 + y : y;
  // Reads what a label prints after EXP / Best before. Month-only dates mean the end of that month. Day-first, as used in Nigeria, South Africa and Ghana.
  function parseExpiry(raw) {
    let s = String(raw || '').toLowerCase().replace(/(exp(iry)?(\.|\s*date)?|best\s*before(\s*end)?|use\s*by|bb[e]?)\s*[:.]?/g, ' ').replace(/,/g, ' ').trim();
    if (!s) return null;
    let m;
    const ok = d => (d && !isNaN(d) && d.getFullYear() >= 2000 && d.getFullYear() <= 2100) ? d : null;
    if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/))) { const d = new Date(+m[1], +m[2] - 1, +m[3]); return +m[2] <= 12 && d.getDate() === +m[3] ? ok(d) : null; }
    if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})$/))) return +m[2] >= 1 && +m[2] <= 12 ? ok(endOfMonth(+m[1], +m[2] - 1)) : null;
    if ((m = s.match(/^(\d{1,2})[-\/.\s](\d{1,2})[-\/.\s](\d{2}|\d{4})$/))) { const y = fullYear(+m[3]), d = new Date(y, +m[2] - 1, +m[1]); return +m[2] <= 12 && d.getDate() === +m[1] ? ok(d) : null; }
    if ((m = s.match(/^(\d{1,2})[-\/.\s](\d{4}|\d{2})$/))) return +m[1] >= 1 && +m[1] <= 12 ? ok(endOfMonth(fullYear(+m[2]), +m[1] - 1)) : null;
    if ((m = s.match(/^(\d{1,2})?\s*([a-z]{3,9})\.?\s*(\d{4}|\d{2})$/))) {
      const mo = MONTHS[m[2].slice(0, 4)] ?? MONTHS[m[2].slice(0, 3)];
      if (mo === undefined) return null;
      const y = fullYear(+m[3]);
      if (!m[1]) return ok(endOfMonth(y, mo));
      const d = new Date(y, mo, +m[1]); return d.getDate() === +m[1] ? ok(d) : null;
    }
    return null;
  }
  function expiryStatus(date, today, soonDays) {
    today = today || new Date(); soonDays = soonDays || 30;
    const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const days = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - t0) / 86400e3);
    if (days < 0) return { level: 'expired', days, text: `Expired ${-days} day${days === -1 ? '' : 's'} ago` };
    if (days === 0) return { level: 'soon', days, text: 'Expires today' };
    if (days <= soonDays) return { level: 'soon', days, text: `Expires in ${days} day${days === 1 ? '' : 's'}` };
    return { level: 'ok', days, text: days < 365 ? `${Math.round(days / 30.4)} months left` : `${(days / 365).toFixed(1)} years left` };
  }

  // ---------- Community reports ----------
  // A report: {country, product, number, issue, place, t}. Groups reports about the same product.
  function sameProduct(a, b) {
    const k = x => normId(x).replace(/[-\/.]/g, '');
    const na = k(a.number), nb = k(b.number);
    if (na && nb) return na === nb;
    const s = nameScore(a.product, b.product);
    return s !== null && s >= 0.67;
  }
  function groupReports(reports) {
    const groups = [];
    for (const r of (reports || []).slice().sort((x, y) => (y.t || 0) - (x.t || 0))) {
      if (!r || !(r.product || r.number)) continue;
      const g = groups.find(g => g.country === r.country && sameProduct(g, r));
      if (g) { g.count++; g.issues.add(r.issue); if (r.place) g.places.add(r.place); if (!g.number && r.number) g.number = r.number; }
      else groups.push({ country: r.country, product: r.product, number: r.number || '', count: 1, latest: r.t || 0, issues: new Set([r.issue]), places: new Set(r.place ? [r.place] : []) });
    }
    return groups.sort((a, b) => b.count - a.count || b.latest - a.latest);
  }
  function reportsFor(item, reports) {
    return (reports || []).filter(r => r && r.country === item.country && (r.product || r.number) && sameProduct({ product: item.product, number: item.number }, r));
  }

  // ---------- Barcodes (GTIN-8/12/13/14) ----------
  function gtinValid(d) {
    if (!/^\d{8}$|^\d{12,14}$/.test(d)) return false;
    let sum = 0;
    for (let i = d.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += +d[i] * w;
    return (10 - (sum % 10)) % 10 === +d[d.length - 1];
  }
  // From GS1's published prefix list. Ranges are inclusive, on the 3-digit prefix of the 13-digit form.
  const GS1 = [[0,19,'the USA'],[20,29,'in-store use (restricted)'],[30,39,'the USA'],[40,49,'in-company use (restricted)'],[60,139,'the USA'],
    [200,299,'in-store use (restricted)'],[300,379,'France'],[400,440,'Germany'],[450,459,'Japan'],[460,469,'Russia'],[471,471,'Taiwan'],[480,480,'the Philippines'],
    [489,489,'Hong Kong'],[490,499,'Japan'],[500,509,'the UK'],[520,521,'Greece'],[539,539,'Ireland'],[540,549,'Belgium and Luxembourg'],[560,560,'Portugal'],
    [570,579,'Denmark'],[590,590,'Poland'],[600,601,'South Africa'],[603,603,'Ghana'],[604,604,'Senegal'],[609,609,'Mauritius'],[611,611,'Morocco'],[613,613,'Algeria'],
    [615,615,'Nigeria'],[616,616,'Kenya'],[617,617,'Cameroon'],[618,618,"Côte d'Ivoire"],[619,619,'Tunisia'],[620,620,'Tanzania'],[622,622,'Egypt'],[624,624,'Libya'],
    [628,628,'Saudi Arabia'],[629,629,'the UAE'],[631,631,'Namibia'],[680,681,'China'],[690,699,'China'],[729,729,'Israel'],[730,739,'Sweden'],[750,750,'Mexico'],
    [754,755,'Canada'],[760,769,'Switzerland'],[778,779,'Argentina'],[780,780,'Chile'],[789,790,'Brazil'],[800,839,'Italy'],[840,849,'Spain'],[868,869,'Türkiye'],
    [870,879,'the Netherlands'],[880,881,'South Korea'],[885,885,'Thailand'],[888,888,'Singapore'],[890,890,'India'],[893,893,'Vietnam'],[896,896,'Pakistan'],
    [899,899,'Indonesia'],[900,919,'Austria'],[930,939,'Australia'],[940,949,'New Zealand'],[955,955,'Malaysia'],[977,977,'magazines (ISSN)'],[978,979,'books (ISBN)'],[980,980,'refund receipts']];
  const COUNTRY_ALIASES = { 'usa': 'the USA', 'united states': 'the USA', 'america': 'the USA', 'uk': 'the UK', 'united kingdom': 'the UK', 'england': 'the UK', 'britain': 'the UK',
    'uae': 'the UAE', 'dubai': 'the UAE', 'united arab emirates': 'the UAE', 'turkey': 'Türkiye', 'holland': 'the Netherlands', 'netherlands': 'the Netherlands',
    'philippines': 'the Philippines', 'korea': 'South Korea', 'ivory coast': "Côte d'Ivoire", 'prc': 'China', 'belgium': 'Belgium and Luxembourg', 'luxembourg': 'Belgium and Luxembourg' };
  function gs1Country(gtin) {
    if (gtin.length === 8) return null;
    const g13 = gtin.length === 12 ? '0' + gtin : gtin.length === 14 ? gtin.slice(1) : gtin;
    const p = +g13.slice(0, 3);
    const row = GS1.find(r => p >= r[0] && p <= r[1]);
    return row ? { prefix: g13.slice(0, 3), place: row[2], restricted: /restricted|receipts|ISBN|ISSN/.test(row[2]) } : { prefix: g13.slice(0, 3), place: '', restricted: false };
  }
  function barcodeCheck(raw, madeIn) {
    const d = String(raw || '').replace(/\D/g, '');
    const notes = [];
    if (!d) return { level: 'empty', msg: 'Scan or type the numbers under the barcode.', notes };
    if (![8, 12, 13, 14].includes(d.length)) return { level: 'bad', code: d, msg: `${d.length} digits. Product barcodes have 8, 12, 13 or 14.`, notes };
    if (!gtinValid(d)) return { level: 'bad', code: d, msg: 'The last digit (the check digit) is wrong. Either it was misread, or the barcode is fake or badly copied.', notes };
    const g = gs1Country(d);
    let msg = 'Valid barcode.';
    if (g && g.place && !g.restricted) msg += ` Number issued through GS1 ${g.place} (prefix ${g.prefix}).`;
    else if (g && g.restricted) msg += ` Prefix ${g.prefix} is for ${g.place}, not a registered brand barcode.`;
    else if (g) msg += ` Prefix ${g.prefix} is not on GS1's country list.`;
    if (g && g.place && !g.restricted && madeIn) {
      const m = String(madeIn).trim().toLowerCase().replace(/^made in\s+/, '');
      const want = COUNTRY_ALIASES[m] || m;
      const place = g.place.toLowerCase();
      if (!place.includes(want.toLowerCase().replace(/^the\s+/, '')) && !want.toLowerCase().includes(place.replace(/^the\s+/, '')))
        notes.push(`The pack says made in ${madeIn.replace(/^made in\s+/i, '')}, but the barcode was issued through GS1 ${g.place}. Brands often register barcodes where their head office is, so this alone is not proof of a fake. Check with the brand or the importer.`);
    }
    if (g && g.restricted && g.place.startsWith('in-store')) notes.push('In-store barcodes are made by the shop for weighed or loose goods. They do not identify the brand.');
    return { level: 'ok', code: d, msg, place: g && g.place, notes };
  }

  // origin: 'local' | 'imported' | ''; marks: {pam, mancap, nis}; qr: result of qrInfo or null
  function sonCheck(origin, marks, qr) {
    const issues = [], notes = [];
    const any = marks.pam || marks.mancap || marks.nis;
    if (origin === 'imported' && !marks.pam)
      issues.push('Imported products certified by SON must carry the SON Product Authentication Mark (a QR sticker) before they are sold.');
    if (origin === 'local' && !marks.mancap && !marks.nis)
      issues.push('Products made in Nigeria that SON certifies carry the MANCAP or NIS mark. Neither was found.');
    if (!origin && !any) issues.push('No SON mark was found on the pack.');
    if (qr && qr.level === 'bad') issues.push(qr.msg);
    if (qr && qr.level === 'warn') notes.push(qr.msg);
    if (qr && qr.level === 'ok') notes.push(qr.msg);
    if (marks.pam && !qr) notes.push('Scan the sticker QR here, then with the SONPAM app.');
    if (!origin) notes.push('Say whether it was made in Nigeria or imported for a clearer answer.');
    let verdict, title, text;
    if (issues.length) {
      verdict = 'mismatch'; title = 'Missing or doubtful SON marks';
      text = 'This product does not show the SON marks it should have. Treat it as suspect and report it to SON.';
    } else if (any) {
      verdict = 'partial'; title = 'SON marks present. Confirm them';
      text = 'The expected marks are on the pack. Marks can be copied, so confirm the sticker with the SONPAM app and the certification on SON\'s website.';
    } else {
      verdict = 'partial'; title = 'Check the details';
      text = 'Not enough was given to judge the SON marks.';
    }
    return { verdict, title, text, issues, notes, category: 'SON-regulated product' };
  }

  // IMEI: 15 digits, last one a Luhn check digit.
  function luhnOk(d) {
    let sum = 0;
    for (let i = 0; i < d.length; i++) {
      let n = +d[d.length - 1 - i];
      if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return sum % 10 === 0;
  }
  function imeiCheck(raw) {
    const d = String(raw || '').replace(/\D/g, '');
    if (!d) return { level: 'empty', imei: '', msg: 'Dial *#06# on the phone to see its IMEI.' };
    if (d.length === 14) return { level: 'warn', imei: d, msg: '14 digits: the check digit is missing. Copy all 15 digits.' };
    if (d.length !== 15) return { level: 'bad', imei: d, msg: `${d.length} digits. A phone IMEI has exactly 15.` };
    if (/^(\d)\1+$/.test(d) || d === '123456789012345' || /^0{8}/.test(d))
      return { level: 'bad', imei: d, msg: 'This is a dummy IMEI. Genuine phones never use it. That is a strong sign of a fake or tampered phone.' };
    if (!luhnOk(d)) return { level: 'bad', imei: d, msg: 'The check digit is wrong. Either a digit was mistyped or the IMEI is fake.' };
    return { level: 'ok', imei: d, msg: 'Valid IMEI format. Now check it with NCC.' };
  }
  // phoneImei: from *#06#; boxImei: from the box or sticker
  function nccCheck(phoneImei, boxImei, reg) {
    const issues = [], notes = [];
    const p = imeiCheck(phoneImei), b = imeiCheck(boxImei);
    if (p.level === 'bad') issues.push('IMEI from the phone: ' + p.msg);
    if (b.level === 'bad') issues.push('IMEI on the box: ' + b.msg);
    if (p.imei && b.imei && p.level !== 'bad' && b.level !== 'bad' && p.imei !== b.imei)
      notes.push('The IMEI on the box differs from the one the phone shows. Dual-SIM phones have two, so check the box lists this one too. Otherwise the box may not belong to this phone.');
    if (!p.imei) notes.push('Dial *#06# on the phone itself. The box alone can be swapped.');
    const t = reg ? String(reg.status || '').toLowerCase() : '';
    let ta = null;
    if (reg) {
      if (reg.found === false || /not (type.?)?approved|not verified|unverified|invalid|blocked|blacklist|stolen|fail|not found|counterfeit|clone/.test(t)) ta = false;
      else if (/approved|verified|valid|compliant|success/.test(t)) ta = true;
    }
    if (ta === false) issues.push(`NCC says: "${reg.status || 'not found'}".`);
    let verdict, title, text;
    if (issues.length) {
      verdict = 'mismatch'; title = ta === false ? 'Not approved by NCC' : 'IMEI problem';
      text = ta === false ? 'NCC did not confirm this phone. It may be refused on Nigerian networks. Don\'t pay until the seller sorts it out.'
        : 'The IMEI does not check out. Treat this phone as suspect.';
    } else if (ta === true) {
      verdict = 'ok'; title = 'Approved by NCC';
      text = 'NCC confirms this device. That shows the model is approved and the phone is allowed on Nigerian networks, not that it is new or undamaged.';
    } else if (reg) {
      verdict = 'partial'; title = 'Check the NCC result';
      text = 'The NCC result could not be read clearly. Read the message on NCC\'s page yourself.';
    } else {
      verdict = 'partial'; title = 'IMEI looks valid';
      text = 'The number is well formed. Now check it on NCC\'s Device Checker.';
    }
    return { verdict, title, text, issues, notes, category: reg && reg.model ? 'Telecom device: ' + reg.model : 'Telecom device' };
  }

  // CAC numbers: RC (company), BN (business name), IT (trustees), LP, LLP.
  function normCAC(raw) {
    let s = String(raw || '').toUpperCase().replace(/\bR\.?\s*C\.?\b/g, 'RC').replace(/\bB\.?\s*N\.?\b/g, 'BN').replace(/[^A-Z0-9]/g, ' ').trim();
    const m = s.match(/\b(LLP|LP|RC|BN|IT)\s*(?:NO|NUMBER)?\s*(\d{1,8})\b/) || s.match(/^(\d{1,8})$/);
    if (!m) return { type: '', number: '', text: '' };
    const type = m.length === 3 ? m[1] : 'RC', number = (m.length === 3 ? m[2] : m[1]).replace(/^0+(?=\d)/, '');
    return { type, number, text: type + ' ' + number };
  }
  const CAC_TYPE = { RC: 'Registered company', BN: 'Business name', IT: 'Incorporated trustees', LP: 'Limited partnership', LLP: 'Limited liability partnership' };
  // label: {name, cac}; reg: {found, name, number, type, status, address, date}
  function cacCheck(label, reg) {
    const issues = [], notes = [];
    if (!reg || reg.found === false)
      return { verdict: 'not_found', title: 'Company not found', text: 'CAC has no record for this name or number. Check the spelling and the number. A business with no CAC record should not be making or importing regulated products.', issues, notes, category: '' };
    const a = normCAC(label.cac), b = normCAC(reg.number);
    if (a.number && b.number && a.number !== b.number) issues.push(`CAC lists number ${b.text}, but the pack shows ${a.text}.`);
    if (a.type && b.type && a.number === b.number && a.type !== b.type) notes.push(`The pack says ${a.type} but CAC lists it as ${b.type}. Check you searched the right register.`);
    const ns = nameScore(label.name, reg.name);
    if (ns !== null && ns < 0.5) issues.push(`CAC's record is for "${reg.name}", not "${label.name}".`);
    else if (ns === null && !a.number) notes.push('Add the company name or RC number from the pack to compare.');
    const st = String(reg.status || '').toLowerCase();
    const inactive = /inactive|not active|dissolved|struck|deregist|wound|liquidat/.test(st);
    if (inactive) notes.push(`CAC shows the status as "${reg.status}". CAC itself warns that INACTIVE statuses may not be accurate, so ask the company for its latest annual returns.`);
    let verdict, title, text;
    if (issues.length) { verdict = 'mismatch'; title = 'Does not match CAC'; text = 'The company details on the pack do not match CAC\'s record. Be careful: fake products often name a made-up or borrowed company.'; }
    else if (inactive) { verdict = 'partial'; title = 'Registered, marked inactive'; text = 'The company exists, but CAC lists it as not active. That is a warning sign, not proof.'; }
    else if (/active/.test(st)) { verdict = 'ok'; title = 'Registered and active'; text = 'The company is on CAC\'s register and active. Registration shows the business exists, not that its products are genuine.'; }
    else { verdict = 'partial'; title = 'On the register'; text = 'The company is on CAC\'s register. Its status was not shown.'; }
    return { verdict, title, text, issues, notes, category: CAC_TYPE[b.type || a.type] || 'Company' };
  }

  // PCN premises. label: {name, address, pharmacist}; reg: {found, name, address, pharmacist, certificate, year}
  const ADDR_STOP = new Set(['road','rd','street','st','no','shop','plaza','mall','avenue','ave','close','off','opp','by','along','junction','way','state','lga']);
  function addrScore(a, b) {
    const t = s => new Set(String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(x => x.length >= 2 && !ADDR_STOP.has(x)));
    const A = t(a), B = t(b); if (!A.size || !B.size) return null;
    let hit = 0; for (const x of A) if (B.has(x)) hit++;
    return hit / Math.min(A.size, B.size);
  }
  function pcnCheck(label, reg, today) {
    today = today || new Date();
    const issues = [], notes = [];
    if (!reg || reg.found === false)
      return { verdict: 'not_found', title: 'Pharmacy not registered', text: 'PCN has no premises licence under this name. Selling prescription medicines there is illegal. Buy from a registered pharmacy instead.', issues, notes, category: '' };
    const ns = nameScore(label.name, reg.name);
    if (ns !== null && ns < 0.5) issues.push(`PCN's record is for "${reg.name}", not "${label.name}".`);
    const as = addrScore(label.address, reg.address);
    if (as !== null && as < 0.34) issues.push(`PCN lists this licence at "${reg.address}". A licence only covers that address. Other branches need their own.`);
    else if (as === null) notes.push('Add the shop\'s address. Each branch needs its own licence, so the address has to match.');
    const ps = nameScore(label.pharmacist, reg.pharmacist);
    if (ps !== null && ps < 0.5) notes.push(`PCN names "${reg.pharmacist}" as the pharmacist in charge. Ask to see that pharmacist.`);
    const y = parseInt(String(reg.year || '').match(/\d{4}/)?.[0] || '', 10);
    const cy = today.getFullYear();
    let expired = false;
    if (y && y < cy) { expired = true; issues.push(`The licence is for ${y}. Premises licences are renewed yearly, and no ${cy} licence was shown.`); }
    if (!y) notes.push('The licence year was not shown. Look for the current year.');
    let verdict, title, text;
    if (issues.length) {
      verdict = expired && issues.length === 1 ? 'invalid' : 'mismatch';
      title = expired && issues.length === 1 ? 'Licence not current' : 'Does not match PCN';
      text = expired && issues.length === 1 ? 'The pharmacy was licensed before but has no current licence on record.' : 'This shop does not match PCN\'s licence record. Be careful buying medicines here.';
    } else if (y >= cy) {
      verdict = 'ok'; title = 'Licensed pharmacy'; text = `PCN lists this pharmacy with a ${y} licence at this address. Its certificate should be on display in the shop.`;
    } else { verdict = 'partial'; title = 'On PCN\'s register'; text = 'The pharmacy is on PCN\'s register, but not every detail could be confirmed.'; }
    return { verdict, title, text, issues, notes, category: 'Registered pharmacy premises' };
  }

  // ---------- Generic register check (used by South Africa and later countries) ----------
  const normId = s => String(s || '').toUpperCase().replace(/\s+/g, '').replace(/[‐-―−]/g, '-');
  // label: {name, number, holder, address}; reg: {found, name, number, status, holder, address, expiry, issued}
  // opt: {validYears, graceYears, what}
  function registerCheck(label, reg, opt, today) {
    opt = opt || {}; today = today || new Date();
    const what = opt.what || 'record';
    const issues = [], notes = [];
    if (!reg || reg.found === false)
      return { verdict: 'not_found', title: 'Not on the register', text: `No ${what} came back for this search. Check the spelling and the number. If it is still missing, do not rely on it.`, issues, notes };
    const a = normId(label.number), b = normId(reg.number);
    if (a && b && a !== b) issues.push(`The register shows ${reg.number}, but you entered ${label.number}.`);
    const ns = nameScore(label.name, reg.name);
    if (ns !== null && ns < 0.34) issues.push(`This ${what} belongs to "${reg.name}", not "${label.name}".`);
    else if (ns !== null && ns < 0.67) notes.push(`Names only partly match ("${label.name}" vs "${reg.name}").`);
    const hs = nameScore(label.holder, reg.holder);
    if (hs !== null && hs < 0.34) notes.push(`The register names "${reg.holder}" as the holder, not "${label.holder}". That can be fine for an importer or distributor, but check it.`);
    if (label.address && reg.address) {
      const as = addrScore(label.address, reg.address);
      if (as !== null && as < 0.34) issues.push(`The register lists the address as "${reg.address}".`);
    }
    let st = statusClass(reg.status);
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let exp = parseDate(reg.expiry);
    if (!exp && opt.validYears && parseDate(reg.issued)) {
      const i = parseDate(reg.issued);
      exp = new Date(i.getFullYear() + opt.validYears, i.getMonth(), i.getDate());
      notes.push(`Valid for ${opt.validYears} years from issue, so until ${exp.toLocaleDateString('en-GB')}${opt.graceYears ? `, or ${opt.graceYears} more if extended` : ''}.`);
    }
    if (exp && exp < day) { st = 'bad'; issues.push(`It expired on ${exp.toLocaleDateString('en-GB')}.`); }
    if (st === 'bad' && !issues.some(x => x.startsWith('It expired'))) issues.push(`The register status is "${reg.status}".`);
    let verdict, title, text;
    if ((a && b && a !== b) || (ns !== null && ns < 0.34) || issues.some(x => x.startsWith('The register lists the address'))) {
      verdict = 'mismatch'; title = 'Does not match'; text = `The details you have do not match the ${what} on the register. Treat it as suspect.`;
    } else if (st === 'bad') {
      verdict = 'invalid'; title = 'Not valid'; text = `The ${what} exists but is not valid now.`;
    } else if (st === 'renewal') {
      verdict = 'renewal'; title = 'Valid, renewal in progress'; text = 'It is on the register and being renewed.';
    } else if (st === 'active' && (ns === null || ns >= 0.67)) {
      verdict = 'ok'; title = 'On the register and valid'; text = `The ${what} is on the official register and matches what you entered.`;
    } else {
      verdict = 'partial'; title = 'Check the details'; text = 'It is on the register, but not every detail could be confirmed.';
      if (st === 'unknown') notes.push('No status was shown in what you gave.');
    }
    return { verdict, title, text, issues, notes };
  }

  // CIPC (South Africa) registration number: YYYY/NNNNNN/NN, or older KYYYY/NNNNNN/NN
  const CIPC_TYPES = { '07': 'Private company (Pty) Ltd', '06': 'Public company (Ltd)', '23': 'Close corporation (CC)', '21': 'Personal liability company (Inc)', '30': 'State-owned company (SOC)', '08': 'Non-profit company (NPC)' };
  function cipcParse(raw, today) {
    today = today || new Date();
    const s = String(raw || '').toUpperCase().replace(/\s+/g, '').replace(/[-\\.]/g, '/');
    if (!s) return { level: 'empty', msg: 'Enter the registration number, like 2015/123456/07.' };
    const m = s.match(/^K?(\d{4})\/(\d{6})\/(\d{2})$/);
    if (!m) return { level: 'warn', msg: 'Unusual shape. South African company numbers look like 2015/123456/07.' };
    const y = +m[1], type = m[3], typeName = CIPC_TYPES[type] || '';
    if (y < 1900 || y > today.getFullYear()) return { level: 'bad', msg: `The year ${y} is not possible for a registration.`, year: y };
    if (+m[2] === 0) return { level: 'bad', msg: 'The middle number cannot be all zeros.' };
    return { level: 'ok', number: `${m[1]}/${m[2]}/${type}`, year: y, type, typeName,
      msg: typeName ? `${typeName}, registered in ${y}. Now check it on CIPC.` : `Registered in ${y}, entity type code ${type}. Now check it on CIPC.` };
  }

  root.NafLogic = { normNRN, formatCheck, nameScore, statusClass, parseDate, compare, regulatorFor, qrInfo, sonCheck, luhnOk, imeiCheck, nccCheck, normCAC, cacCheck, addrScore, pcnCheck, normId, registerCheck, cipcParse, qrCheckFor, gtinValid, gs1Country, barcodeCheck, matchAlerts, fresh, groupReports, reportsFor, parseExpiry, expiryStatus };
  if (typeof module !== 'undefined') module.exports = root.NafLogic;
})(typeof window !== 'undefined' ? window : globalThis);
