'use strict';
/* ================= yardımcılar ================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const store = {
  get(k, d){ try { const v = localStorage.getItem('tv-preview:' + location.pathname + ':' + k); return v === null ? d : v; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('tv-preview:' + location.pathname + ':' + k, v); } catch(e){} },
  del(k){ try { localStorage.removeItem('tv-preview:' + location.pathname + ':' + k); } catch(e){} }
};
const GROUP_TR = {News:'Haber',Sports:'Spor',General:'Genel',Entertainment:'Eğlence',Kids:'Çocuk',Animation:'Çocuk',Music:'Müzik',Documentary:'Belgesel',Series:'Dizi',Business:'Ekonomi',Religious:'Dini',Culture:'Kültür',Education:'Eğitim',Outdoor:'Doğa',Lifestyle:'Yaşam',Undefined:'Genel',Movie:'Film',Movies:'Film',Comedy:'Komedi',Travel:'Gezi'};
const GROUP_ORDER = ['Haber','Spor','Genel','Eğlence','Çocuk','Müzik','Belgesel','Dizi','Ekonomi','Dini','Kültür','Eğitim','Yaşam','Doğa','Film','Komedi'];
const trGroup = g => GROUP_TR[(g || '').split(';')[0].trim()] || (g || 'Genel').split(';')[0].trim() || 'Genel';

/* ================= durum ================= */
let channels = [];
let favs = new Set();
try { favs = new Set(JSON.parse(store.get('tv_favs', '[]'))); } catch(e){ favs = new Set(); }
let recent = [];
try { const r = JSON.parse(store.get('tv_recent', '[]')); recent = Array.isArray(r) ? r : []; } catch(e){ recent = []; }
let activeCat = 'Tümü';
let query = '';
let current = null;
let isPlaying = false;
let hls = null;
let sourceList = [];
let sourceIdx = 0;
let sourceTries = 0;
let controlsTimer = null;
let hlsLevels = [];
let wakeLock = null;
const optProxy = () => store.get('tv_proxy', '1') !== '0';
const EPG_URL = 'https://raw.githubusercontent.com/mammadow/az-tr-iptv/main/dist/epg.xml.gz';
const EPG_CACHE_KEY = 'tv_epg_v2';
const EPG_TTL = 6 * 60 * 60 * 1000;
let epg = null;
let epgFetching = null;
const optHistory = () => store.get('tv_history', '1') !== '0';

const screensEl = $('#screens');

/* ================= kanal listesi ================= */
function embeddedChannels(){ return Array.isArray(window.TV_CHANNELS_DATA) ? window.TV_CHANNELS_DATA : []; }

function parseM3U(text){
  const out = [], seen = new Set(); let cur = null;
  for (const raw of text.split(/\r?\n/)){
    const line = raw.trim();
    if (line.startsWith('#EXTINF')){
      const logo = (line.match(/tvg-logo="([^"]*)"/) || [])[1] || '';
      const grp = (line.match(/group-title="([^"]*)"/) || [])[1] || 'Genel';
      const name = (line.slice(line.lastIndexOf(',') + 1) || 'Kanal').trim();
      cur = { name, logo, group: grp };
    } else if (line && !line.startsWith('#') && cur){
      if (!seen.has(line)){ seen.add(line); out.push({ ...cur, url: line }); }
      cur = null;
    }
  }
  return out;
}

async function loadChannels(force){
  const emb = embeddedChannels();
  loadRadios();
  const custom = store.get('tv_custom_m3u', '');
  if (!channels.length && emb.length && !custom){ channels = emb; buildChips(); render(); $('#loadingState').classList.add('hidden'); }

  $('#loadingState').classList.toggle('hidden', channels.length > 0);
  try {
    let list;
    if (custom){
      const res = await fetch(custom, { cache: force ? 'no-store' : 'default' });
      if (!res.ok) throw new Error('Liste açılamadı');
      list = parseM3U(await res.text());
      if (!list.length) throw new Error('Listede kanal bulunamadı');
      store.set('tv_custom_cache', JSON.stringify(list));
    } else {
      const res = await fetch('../assets/609011a9e796dfe8-channels.json', { cache: force ? 'no-store' : 'default' });
      if (!res.ok) throw new Error('channels.json bulunamadı');
      list = await res.json();
    }
    channels = list.filter(c => c && c.url && c.name);
    if (!channels.length) throw new Error('Liste boş');
    triedProxy = false;
  } catch(e){
    const cached = store.get('tv_custom_cache', '');
    if (cached){ channels = JSON.parse(cached); toast('İnternet yok, kayıtlı liste açılıyor'); }
    else if (emb.length){ channels = emb; if (custom) toast('Kendi listeniz yüklenemedi, varsayılan liste kullanılıyor'); }
    if (!channels.length) toast('Kanal listesi yüklenemedi: ' + e.message);
  }
  $('#loadingState').classList.add('hidden');
  buildChips();
  if (!current && channels.length) current = channels[0];
  primePanes();
  render();
}


/* ================= EPG / YAYIN AKIŞI ================= */
function normName(s){
  return String(s || '').toLocaleLowerCase('tr-TR')
    .replace(/[âàáä]/g, 'a').replace(/[îí]/g, 'i').replace(/[ûú]/g, 'u')
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '');
}
function epgAliases(name){
  const base = normName(name);
  const out = new Set([base]);
  ['turkiye','turk','hd','sd','canli','live'].forEach(suf => {
    if (base.endsWith(suf) && base.length > suf.length + 1) out.add(base.slice(0, -suf.length));
  });
  return out;
}
function parseXmltvDate(v){
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-])(\d{2})(\d{2}))?$/.exec(String(v || '').trim());
  if (!m) return 0;
  const off = m[7] ? m[7] + m[8] + ':' + m[9] : '+00:00';
  const d = Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + m[6] + off);
  return isNaN(d) ? 0 : d;
}
function applyEpg(rows, stamp){
  const byId = new Map(), byName = new Map();
  rows.forEach(r => {
    const list = (r.p || []).map(x => ({ s: x[0], e: x[1], title: x[2] || 'Program', desc: x[3] || '' })).sort((a, b) => a.s - b.s);
    if (!list.length) return;
    byId.set(String(r.id || '').toLowerCase(), list);
    (r.n || []).forEach(n => { epgAliases(n).forEach(k => { if (!byName.has(k)) byName.set(k, list); }); });
  });
  epg = { byId, byName, updated: stamp || Date.now() };
  refreshEpgUI();
}
function readEpgCache(){
  try { const v = JSON.parse(localStorage.getItem('tv-preview:' + location.pathname + ':' + EPG_CACHE_KEY) || 'null'); return v && Array.isArray(v.rows) && v.rows.length ? v : null; } catch(e){ return null; }
}
async function initEpg(){
  const c = readEpgCache();
  if (c){
    applyEpg(c.rows, c.t);
    if (Date.now() - c.t < EPG_TTL) return;
  }
  // İlk yayın açılışı EPG indirmesiyle yarışmasın: 12 sn sonra arka planda yenile
  setTimeout(fetchEpg, 12000);
}
async function parseEpgBuf(buf){
  const u8 = new Uint8Array(buf);
  let text;
  if (u8[0] === 0x1f && u8[1] === 0x8b){
    if (typeof DecompressionStream === 'undefined') throw new Error('tarayıcı gzip desteklemiyor');
    text = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  } else text = new TextDecoder().decode(buf);
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('XML çözümlenemedi');
  const names = new Map();
  doc.querySelectorAll('channel').forEach(c => {
    const id = c.getAttribute('id');
    names.set(id, [...c.querySelectorAll('display-name')].map(x => x.textContent.trim()).filter(Boolean));
  });
  const map = new Map();
  doc.querySelectorAll('programme').forEach(p => {
    const id = p.getAttribute('channel');
    const s = parseXmltvDate(p.getAttribute('start'));
    const e = parseXmltvDate(p.getAttribute('stop'));
    if (!id || !s || !e || e <= s) return;
    if (!map.has(id)) map.set(id, []);
    map.get(id).push([s, e, (p.querySelector('title')?.textContent || 'Program').trim(), (p.querySelector('desc')?.textContent || '').trim()]);
  });
  const now = Date.now(), from = now - 2 * 3600e3, to = now + 72 * 3600e3;
  const rows = [];
  for (const [id, list] of map){
    const cut = list.filter(x => x[1] > from && x[0] < to).sort((a, b) => a[0] - b[0]);
    if (cut.length) rows.push({ id, n: names.get(id) || [], p: cut.map(x => [x[0], x[1], x[2], String(x[3] || '').slice(0, 220)]) });
  }
  if (!rows.length) throw new Error('EPG boş');
  return rows;
}
function parseEpgInWorker(buf){
  return new Promise((resolve, reject) => {
    let w = null, done = false;
    const finish = (fn, val) => { if (done) return; done = true; clearTimeout(timer); try { if (w) w.terminate(); } catch(e){} fn(val); };
    const timer = setTimeout(() => finish(reject, new Error('EPG worker zaman aşımı')), 45000);
    try { w = new Worker('../assets/b0a79b455df0b047-epg-worker.js'); } catch(e){ finish(reject, e); return; }
    w.onmessage = ev => {
      const d = ev.data || {};
      if (d.ok && Array.isArray(d.rows) && d.rows.length) finish(resolve, d.rows);
      else finish(reject, new Error(d.error || 'EPG worker hatası'));
    };
    w.onerror = err => finish(reject, new Error('EPG worker: ' + (err.message || 'hata')));
    w.postMessage({ buf });
  });
}
async function fetchEpg(){
  if (epgFetching) return epgFetching;
  epgFetching = (async () => {
    try {
      const res = await fetch(EPG_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = await res.arrayBuffer();
      let rows = null;
      if (typeof Worker !== 'undefined'){
        try { rows = await parseEpgInWorker(buf); }
        catch(e){ console.warn('EPG worker atlandı:', e.message); }
      }
      if (!rows) rows = await parseEpgBuf(buf);
      applyEpg(rows, Date.now());
      try { localStorage.setItem('tv-preview:' + location.pathname + ':' + EPG_CACHE_KEY, JSON.stringify({ t: Date.now(), rows })); } catch(e){}
    } catch(e){
      console.warn('EPG yüklenemedi:', e.message);
    } finally { epgFetching = null; }
  })();
  return epgFetching;
}

const EPG_ID_ALIAS = { 'now.tr':'nowtv.tr', 'a2tv.tr':'a2.tr', 'krt.tr':'krttv.tr' };
function epgLookup(ch){
  if (!epg || !ch) return null;
  const alt = EPG_ID_ALIAS[String(ch.epg || ch.id || '').toLowerCase()];
  if (alt){ const hit = epg.byId.get(alt); if (hit) return hit; }
  if (ch.epg){ const hit = epg.byId.get(String(ch.epg).toLowerCase()); if (hit) return hit; }
  if (ch.id){ const hit = epg.byId.get(String(ch.id).toLowerCase()); if (hit) return hit; }
  for (const k of epgAliases(ch.name)){ const hit = epg.byName.get(k); if (hit) return hit; }
  return null;
}
function epgNow(ch, at){
  const list = epgLookup(ch);
  if (!list) return null;
  const t = at || Date.now();
  const i = list.findIndex(p => p.s <= t && p.e > t);
  if (i < 0) return null;
  const p = list[i];
  return { p, next: list[i + 1] || null, pct: Math.max(0, Math.min(100, ((t - p.s) / (p.e - p.s)) * 100)) };
}
function fmtTime(ms){ return new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
function fmtRange(p){ return fmtTime(p.s) + ' – ' + fmtTime(p.e); }
function refreshEpgUI(){
  render();
  updateAllPaneMeta();
  if (!$('#guideSheet').classList.contains('hidden')) renderGuide();
}
function refreshEpgRows(){
  if (!epg) return;
  const map = new Map(mediaList().map(c => [c.url, c]));
  $$('.ch-row').forEach(row => {
    const ch = map.get(row.dataset.key);
    if (!ch) return;
    const ni = epgNow(ch);
    const nowEl = row.querySelector('[data-role="now"]');
    const timeEl = row.querySelector('[data-role="time"]');
    if (nowEl) nowEl.textContent = ni ? ni.p.title : '● Canlı yayın';
    if (timeEl) timeEl.textContent = ni ? fmtRange(ni.p) : trGroup(ch.group);
    const line = row.querySelector('.ch-line');
    if (line) line.style.width = ni ? ni.pct.toFixed(1) + '%' : '100%';
  });
  updateAllPaneMeta();
  updateInfoEpg();
}

/* ================= render (TV / Radyo, G/E etiketleri) ================= */
let mediaType = store.get('tv_media', 'tv') === 'radio' ? 'radio' : 'tv';
let radioList = [];
let activeGroup = null;
let sortMode = store.get('tv_sort', 'def');
let groupCount = Math.min(8, Math.max(4, parseInt(store.get('tv_group_count', '4'), 10) || 4));
let infoCh = null;

function embeddedRadios(){ return Array.isArray(window.TV_RADIOS_DATA) ? window.TV_RADIOS_DATA : []; }
function loadRadios(){ if (!radioList.length) radioList = embeddedRadios(); }
function mediaList(){ return mediaType === 'radio' ? radioList : channels; }
function mediaNoun(){ return mediaType === 'radio' ? 'radyo istasyonu' : 'kanal'; }
function groupNames(){ const o = []; for (let i = 1; i <= groupCount; i++) o.push('G' + i); return o; }
function grpKey(){ return mediaType === 'radio' ? 'tv_grp_radio' : 'tv_grp_tv'; }
function loadGroupMap(){ try { const g = JSON.parse(store.get(grpKey(), '{}')); return (g && typeof g === 'object') ? g : {}; } catch(e){ return {}; } }
function groupMembership(){
  const gm = loadGroupMap(); const m = new Map();
  Object.keys(gm).forEach(g => { (gm[g] || []).forEach(u => { if (!m.has(u)) m.set(u, new Set()); m.get(u).add(g); }); });
  return m;
}
function toggleGroupTag(ch, g){
  const gm = loadGroupMap();
  const arr = Array.isArray(gm[g]) ? gm[g] : [];
  const i = arr.indexOf(ch.url);
  if (i >= 0) arr.splice(i, 1); else arr.push(ch.url);
  gm[g] = arr;
  store.set(grpKey(), JSON.stringify(gm));
  renderGroupsPanel();
  render();
}
function renderGroupsPanel(){
  const panel = $('#groupsPanel'); if (!panel) return;
  const gm = loadGroupMap(); const src = mediaList();
  panel.innerHTML = '';
  groupNames().forEach(g => {
    const n = (gm[g] || []).filter(u => src.some(c => c.url === u)).length;
    const b = document.createElement('button');
    b.className = 'g-chip' + (activeGroup === g ? ' active' : '');
    b.innerHTML = esc(g) + '<small>' + n + '</small>';
    b.title = g + ' grubundaki ' + mediaNoun() + 'lar';
    b.onclick = () => { activeGroup = activeGroup === g ? null : g; renderGroupsPanel(); render(); };
    panel.appendChild(b);
  });
  const hint = document.createElement('span');
  hint.className = 'groups-hint';
  hint.textContent = activeGroup ? (activeGroup + ' grubu gösteriliyor — kapatmak için karta tekrar dokunun.') : 'Boş: kanallardaki G etiketleriyle grup oluşturun.';
  panel.appendChild(hint);
}
function syncMediaUI(){
  $('#btnMediaTv').classList.toggle('active', mediaType === 'tv');
  $('#btnMediaRadio').classList.toggle('active', mediaType === 'radio');
  const tt = $('#tabTvGroups'), tr = $('#tabRadioGroups');
  if (tt) tt.classList.toggle('active', mediaType === 'tv');
  if (tr) tr.classList.toggle('active', mediaType === 'radio');
  $('#radioBar').classList.toggle('hidden', mediaType !== 'radio');
  $('#radioCount').textContent = radioList.length ? radioList.length + ' istasyon' : '';
}
function setMedia(m, opts){
  opts = opts || {};
  if (m !== 'tv' && m !== 'radio') return;
  loadRadios();
  const changed = mediaType !== m;
  mediaType = m;
  store.set('tv_media', m);
  if (changed){
    activeCat = 'Tümü'; activeGroup = null; query = '';
    const si = $('#searchInput'); if (si) si.value = '';
    const cs = $('#clearSearch'); if (cs) cs.classList.add('hidden');
  }
  syncMediaUI();
  const panel = $('#groupsPanel');
  const wasOpen = !panel.classList.contains('hidden');
  const open = (opts.open !== undefined) ? !!opts.open : (changed ? wasOpen : wasOpen);
  panel.classList.toggle('hidden', !open);
  const tt = $('#tabTvGroups'), tr = $('#tabRadioGroups');
  if (tt) tt.setAttribute('aria-expanded', String(open && m === 'tv'));
  if (tr) tr.setAttribute('aria-expanded', String(open && m === 'radio'));
  renderGroupsPanel();
  buildChips();
  render();
  refreshQaAll();
}
function onGroupTab(m){
  const panel = $('#groupsPanel');
  const wasOpen = !panel.classList.contains('hidden');
  if (mediaType === m) setMedia(m, { open: !wasOpen });
  else setMedia(m, { open: true });
}

function getFiltered(){
  let list = mediaList();
  if (activeCat === 'Favoriler') list = list.filter(c => favs.has(c.url));
  else if (activeCat === 'Son İzlenen'){
    const m = new Map(mediaList().map(c => [c.url, c]));
    list = recent.map(u => m.get(u)).filter(Boolean);
  } else if (activeCat !== 'Tümü') list = list.filter(c => trGroup(c.group) === activeCat);
  if (activeGroup){
    const gm = loadGroupMap();
    const inG = new Set(gm[activeGroup] || []);
    list = list.filter(c => inG.has(c.url));
  }
  if (query){
    const q = query.toLocaleLowerCase('tr-TR');
    list = list.filter(c => c.name.toLocaleLowerCase('tr-TR').includes(q));
  }
  if ((sortMode === 'az' || sortMode === 'za') && activeCat !== 'Son İzlenen'){
    list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    if (sortMode === 'za') list.reverse();
  }
  return list;
}

function initials(name){
  return name.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'TV';
}
function nameHue(name){ let h = 0; for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function initialsTile(ch){
  const f = document.createElement('span');
  f.className = 'logo-fallback';
  f.textContent = initials(ch.name);
  const h = nameHue(ch.name);
  f.style.background = 'linear-gradient(135deg,hsl(' + h + ' 62% 44%),hsl(' + ((h + 65) % 360) + ' 62% 32%))';
  return f;
}
function logoNode(ch, cls){
  const box = document.createElement('div'); box.className = cls;
  const fail = () => { box.innerHTML = ''; box.appendChild(initialsTile(ch)); };
  const sources = [ch.logo, ch.favicon].filter((u, i, a) => u && a.indexOf(u) === i);
  if (!sources.length){ fail(); return box; }
  const img = document.createElement('img');
  img.alt = ''; img.loading = 'eager'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
  let si = 0;
  img.onerror = () => { si++; if (si < sources.length) img.src = sources[si]; else fail(); };
  img.src = sources[0];
  box.appendChild(img);
  return box;
}

function buildChips(){
  const src = mediaList();
  const cats = new Set(mediaType === 'radio' ? ['Tümü', 'Favoriler', 'Son İzlenen', 'Radyo'] : ['Tümü', 'Favoriler', 'Son İzlenen']);
  if (mediaType !== 'radio') src.forEach(c => cats.add(trGroup(c.group)));
  const ordered = [...cats].filter(c => ['Tümü','Favoriler','Son İzlenen'].includes(c));
  const groups = [...cats].filter(c => !ordered.includes(c));
  groups.sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a), ib = GROUP_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, 'tr');
  });
  const bar = $('#categoryBar'); bar.innerHTML = '';
  [...ordered, ...groups].forEach(cat => {
    const b = document.createElement('button');
    b.className = 'chip' + (cat === activeCat ? ' active' : '');
    b.textContent = cat;
    b.onclick = () => { activeCat = cat; syncNav(); buildChips(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    bar.appendChild(b);
  });
}

function markActiveRows(){
  const keys = new Set(panes.filter(p => p.playing && p.channel).map(p => p.channel.url));
  $$('.ch-row').forEach(row => row.classList.toggle('playing', keys.has(row.dataset.key)));
}

function render(){
  const list = getFiltered();
  const src = mediaList();
  $('#sectionTitle').textContent = activeGroup ? ((mediaType === 'radio' ? 'Radyo' : 'TV') + ' • ' + activeGroup + ' Grubu') : (activeCat === 'Tümü' ? (mediaType === 'radio' ? 'Canlı Radyo' : 'Canlı TV') : activeCat);
  $('#sectionSub').textContent = src.length + ' ' + mediaNoun() + ' • ' + (activeCat === 'Tümü' ? 'Türkiye' : activeCat);
  $('#countText').textContent = list.length + ' ' + mediaNoun();
  $('#emptyState').classList.toggle('hidden', list.length > 0);
  const grid = $('#channelGrid');
  grid.innerHTML = '';
  const frag = document.createDocumentFragment();
  const membership = groupMembership();
  const playingUrls = new Set(panes.filter(p => p.channel).map(p => p.channel.url));

  list.forEach(ch => {
    const row = document.createElement('article');
    row.className = 'ch-row' + (playingUrls.has(ch.url) ? ' playing' : '');
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', ch.name + ' oynat');

    row.appendChild(logoNode(ch, 'ch-logo'));

    const meta = document.createElement('div'); meta.className = 'ch-meta';
    const name = document.createElement('div'); name.className = 'ch-name'; name.textContent = ch.name;
    const sub = document.createElement('div'); sub.className = 'ch-sub';
    const ni = mediaType === 'radio' ? null : epgNow(ch);
    sub.innerHTML = '<span class="ch-now" data-role="now">' + (ni ? esc(ni.p.title) : '● ' + esc(mediaType === 'radio' ? 'Radyo yayını' : 'Canlı yayın')) + '</span><span class="dot"></span><span data-role="time">' + (ni ? esc(fmtRange(ni.p)) : esc(trGroup(ch.group))) + '</span>';
    meta.append(name, sub);

    const tags = document.createElement('div'); tags.className = 'ch-tags';
    const member = membership.get(ch.url) || new Set();
    groupNames().forEach(g => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tag-btn' + (member.has(g) ? ' on-g' : '');
      b.textContent = g;
      b.title = g + ' grubuna ekle / çıkar';
      b.setAttribute('aria-label', ch.name + ' ' + g + ' etiketi');
      b.onclick = e => { e.stopPropagation(); toggleGroupTag(ch, g); };
      tags.appendChild(b);
    });
    const sep = document.createElement('span'); sep.className = 'tags-sep'; tags.appendChild(sep);
    for (let i = 0; i < 4; i++){
      const scr = panes[i];
      const on = scr && scr.channel && scr.channel.url === ch.url;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tag-btn' + (on ? ' on-e' : '');
      b.textContent = 'E' + (i + 1);
      b.title = 'E' + (i + 1) + ' ekranında oynat';
      b.setAttribute('aria-label', ch.name + ' E' + (i + 1) + ' ekranında oynat');
      b.onclick = e => { e.stopPropagation(); playOnScreen(ch, i); };
      tags.appendChild(b);
    }

    const fav = document.createElement('button');
    fav.className = 'ch-fav' + (favs.has(ch.url) ? ' on' : '');
    fav.textContent = favs.has(ch.url) ? '★' : '☆';
    fav.setAttribute('aria-label', 'Favorilere ekle');
    fav.onclick = e => { e.stopPropagation(); toggleFav(ch); };

    const inf = document.createElement('button');
    inf.className = 'ch-fav';
    inf.innerHTML = svgIcon('info');
    inf.title = 'Yayın bilgisi';
    inf.setAttribute('aria-label', ch.name + ' yayın bilgisi');
    inf.onclick = e => { e.stopPropagation(); infoCh = ch; openInfo(); };

    const play = document.createElement('span'); play.className = 'ch-play'; play.textContent = '▶';
    const track = document.createElement('span'); track.className = 'ch-track';
    const line = document.createElement('span'); line.className = 'ch-line';
    line.style.width = ni ? ni.pct.toFixed(1) + '%' : '100%';
    row.dataset.key = ch.url;

    row.append(meta, tags, fav, inf, play, track, line);
    row.onclick = () => playOnScreen(ch, activeScreen);
    row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); playOnScreen(ch, activeScreen); } };
    frag.appendChild(row);
  });
  grid.appendChild(frag);
  syncNav();
  refreshQaAll();
}

function syncNav(){
  $$('[data-nav]').forEach(b => {
    const n = b.dataset.nav;
    const active = (n === 'all' && activeCat === 'Tümü') || (n === 'fav' && activeCat === 'Favoriler') || (n === 'recent' && activeCat === 'Son İzlenen');
    b.classList.toggle('active', active);
  });
  const hb = $('#btnHistory');
  if (hb) hb.classList.toggle('active', activeCat === 'Son İzlenen');
}

function toggleFav(ch){
  if (favs.has(ch.url)){ favs.delete(ch.url); toast(ch.name + ' favorilerden çıkarıldı'); }
  else { favs.add(ch.url); toast('⭐ ' + ch.name + ' favorilere eklendi'); }
  store.set('tv_favs', JSON.stringify([...favs]));
  render(); updateFavBtn(); refreshQaAll();
}


/* ================= çoklu ekran motoru ================= */
let panes = [];
let activeScreen = 0;
let layoutCount = [1, 2, 4].includes(parseInt(store.get('tv_layout', '1'), 10)) ? parseInt(store.get('tv_layout', '1'), 10) : 1;
const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 0.5, 0.75];

function svgIcon(name){ return '<svg class="ic"><use href="#i-' + name + '"/></svg>'; }
function channelSources(ch){
  return [ch.url, ...(Array.isArray(ch.urls) ? ch.urls : [])]
    .filter((u, i, a) => typeof u === 'string' && u && a.indexOf(u) === i);
}
function activePane(){ return panes[activeScreen] || panes[0] || null; }
function anyPlaying(){ return panes.some(p => p.playing); }
function syncWakeLock(){
  if (anyPlaying() && navigator.wakeLock && !wakeLock){ navigator.wakeLock.request('screen').then(l => { wakeLock = l; }).catch(() => {}); }
  else if (!anyPlaying() && wakeLock){ try { wakeLock.release(); } catch(e){} wakeLock = null; }
}

/* ---- kontroller: tüm ekranlarda senkron, 3 sn hareketsizlikte gizle ---- */
function pokeControls(){
  screensEl.classList.remove('controls-hidden');
  clearTimeout(controlsTimer);
  controlsTimer = setTimeout(() => {
    screensEl.classList.add('controls-hidden');
    $$('.quality-menu').forEach(m => m.classList.add('hidden'));
  }, 3000);
}
function showControls(){ pokeControls(); }
document.addEventListener('pointermove', e => { if (e.target.closest && e.target.closest('#screens')) pokeControls(); }, { passive: true });
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#screens')) pokeControls(); }, { passive: true });
document.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('#screens')) pokeControls(); }, { passive: true });
screensEl.addEventListener('pointerleave', () => {
  clearTimeout(controlsTimer);
  controlsTimer = setTimeout(() => screensEl.classList.add('controls-hidden'), 3000);
});
function setActivePane(i){
  activeScreen = i;
  panes.forEach(p => p.el.classList.toggle('active-pane', p.i === i));
}

function paneHTML(i){
  return ''
  + '<video playsinline preload="none" data-role="video"></video>'
  + '<div class="poster pane-poster" data-role="poster"><div class="poster-glow"></div><div class="poster-inner">'
  + '<div class="poster-logo" data-role="poster-logo"></div>'
  + '<div class="poster-sub" data-role="poster-sub">Ekran E' + (i + 1) + ' boş</div>'
  + '<button class="poster-play hidden" data-role="poster-play" aria-label="Oynat">' + svgIcon('play') + '</button>'
  + '<div class="poster-hint" data-role="poster-hint">Kanala E' + (i + 1) + ' etiketine dokunun</div>'
  + '</div></div>'
  + '<div class="buffering hidden" data-role="buffering"><span class="spinner"></span></div>'
  + '<div class="p-error hidden" data-role="error"><div class="p-error-card"><div class="p-error-icon">📡</div><h3>Yayın açılamadı</h3>'
  + '<p data-role="error-msg">Kanal şu an yayında olmayabilir veya bölgenizde kısıtlı olabilir.</p>'
  + '<div class="p-error-actions"><button class="btn btn-primary" data-role="retry">' + svgIcon('retry') + ' Tekrar dene</button>'
  + '<button class="btn btn-outline" data-role="err-next">' + svgIcon('next') + ' Sonraki kanal</button></div></div></div>'
  + '<div class="p-overlay" data-role="overlay">'
  +   '<div class="p-top">'
  +     '<span class="pane-tag">E' + (i + 1) + '</span>'
  +     '<button class="ov-btn qa-toggle" data-role="qa-toggle" title="Hızlı erişim" aria-label="Hızlı erişim">' + svgIcon('bolt') + '</button>'
  +     '<div class="qa-strip" data-role="qa-strip"></div>'
  +     '<div class="ov-program-wrap"><div class="ov-program" data-role="program"></div></div>'
  +     '<div class="ov-top-actions">'
  +       '<button class="ov-btn speed-btn" data-role="speed" title="Oynatma hızı" aria-label="Oynatma hızı">1x</button>'
  +       '<button class="ov-btn" data-role="fullscreen" title="Bu ekranı tam ekran yap" aria-label="Tam ekran">' + svgIcon('full') + '</button>'
  +       '<button class="ov-btn" data-role="close" title="Ekranı kapat" aria-label="Ekranı kapat">' + svgIcon('close') + '</button>'
  +     '</div>'
  +   '</div>'
  +   '<div class="qa-panel hidden" data-role="qa-panel"><input type="search" data-role="qa-search" placeholder="Hızlı erişim: kanal ara" autocomplete="off"><div class="qa-results" data-role="qa-results"></div></div>'
  +   '<div class="p-center"><button class="ov-play-big" data-role="playbig" aria-label="Oynat / Duraklat"><span class="pi" data-role="playbig-icon">' + svgIcon('play') + '</span></button></div>'
  +   '<div class="p-bottom"><div class="p-controls">'
  +     '<button class="ov-btn" data-role="play" aria-label="Oynat / Duraklat"><span data-role="play-icon">' + svgIcon('play') + '</span></button>'
  +     '<button class="ov-btn" data-role="prev" title="Önceki kanal" aria-label="Önceki kanal">' + svgIcon('prev') + '</button>'
  +     '<button class="ov-btn" data-role="next" title="Sonraki kanal" aria-label="Sonraki kanal">' + svgIcon('next') + '</button>'
  +     '<button class="ov-btn" data-role="mute" aria-label="Sesi aç / kapat">' + svgIcon('volume') + '</button>'
  +     '<input class="vol" type="range" min="0" max="1" step="0.05" value="0.4" data-role="vol" aria-label="Ses seviyesi">'
  +     '<button class="ov-btn" data-role="fav" title="Favori" aria-label="Favori">☆</button>'
  +     '<div class="spacer"></div>'
  +     '<button class="ov-btn quality-btn hidden" data-role="quality" aria-label="Kalite">' + svgIcon('sliders') + ' <span data-role="quality-label">Otomatik</span></button>'
  +     '<button class="ov-btn" data-role="pip" aria-label="Resim içinde resim">' + svgIcon('pip') + '</button>'
  +   '</div></div>'
  +   '<div class="quality-menu hidden" data-role="quality-menu"><div class="qm-head">Yayın Kalitesi</div><div class="qm-list" data-role="quality-list"></div></div>'
  + '</div>'
  + '<div class="timeline" data-role="timeline"><span class="tl-cur" data-role="tl-cur">0:00</span>'
  + '<input type="range" class="tl-range" data-role="tl-range" min="0" max="1000" step="1" value="1000" aria-label="İleri geri sarma çubuğu">'
  + '<span class="tl-dur" data-role="tl-dur">CANLI</span></div>';
}

function buildScreens(count, restore){
  const keepHidden = screensEl.classList.contains('controls-hidden');
  panes.forEach(p => { destroyPaneHls(p); try { p.video.pause(); } catch(e){} });
  panes = [];
  if (activeScreen >= count) activeScreen = 0;
  screensEl.className = 'screens layout-' + count + (keepHidden ? ' controls-hidden' : '');
  screensEl.innerHTML = '';
  for (let i = 0; i < count; i++){
    const el = document.createElement('section');
    el.className = 'pane' + (i === activeScreen ? ' active-pane' : '');
    el.dataset.pane = i;
    el.innerHTML = paneHTML(i);
    screensEl.appendChild(el);
    const p = {
      i, el, video: el.querySelector('[data-role="video"]'), hls: null, levels: [],
      channel: null, sources: [], idx: 0, tries: 0, playing: false, speedIdx: 0, scrubbing: false,
      q: s => el.querySelector(s)
    };
    p.video.volume = 0.4; /* ilk açılış: %40 ses */
    p.video.muted = false;
    p.video.playbackRate = 1;
    panes.push(p);
    wirePane(p);
    showPanePoster(p);
  }
  layoutCount = count;
  syncLayoutUI();
  if (restore){
    const keepActive = activeScreen;
    restore.forEach((ch, i) => { if (ch && panes[i]) playOnScreen(ch, i, { history: false }); });
    activeScreen = keepActive;
    setActivePane(keepActive);
  }
  updateAllPaneMeta();
  refreshQaAll();
  panes.forEach(updateTimeline);
}
function setLayout(n){
  n = [1, 2, 4].includes(n) ? n : 1;
  const saved = panes.map(p => p.channel);
  store.set('tv_layout', String(n));
  buildScreens(n, saved);
  pokeControls();
}
function syncLayoutUI(){
  $$('.lay-btn').forEach(b => b.classList.toggle('active', parseInt(b.dataset.layout, 10) === layoutCount));
}
function primePanes(){
  if (!panes.length) return;
  const p = panes[0];
  if (p && !p.channel){
    const first = mediaType === 'radio' ? radioList[0] : current;
    if (first){ p.channel = first; showPanePoster(p); updatePaneMeta(p); }
  }
}

function showPanePoster(p){
  const poster = p.q('[data-role="poster"]');
  poster.classList.remove('hidden');
  const box = p.q('[data-role="poster-logo"]');
  box.innerHTML = '';
  const ch = p.channel;
  if (ch){
    box.classList.toggle('has-img', !!ch.logo);
    if (ch.logo){
      const img = document.createElement('img');
      img.alt = ''; img.referrerPolicy = 'no-referrer'; img.src = ch.logo;
      img.onerror = () => { box.classList.remove('has-img'); box.innerHTML = '<span class="logo-tv">TV</span><span class="logo-izle">İZLE</span>'; };
      box.appendChild(img);
    } else box.innerHTML = '<span class="logo-tv">TV</span><span class="logo-izle">İZLE</span>';
    p.q('[data-role="poster-sub"]').textContent = ch.name;
    const ni = epgNow(ch);
    p.q('[data-role="poster-hint"]').textContent = ni ? ni.p.title + ' • ' + fmtRange(ni.p) : 'Oynamak için ▶';
    p.q('[data-role="poster-play"]').classList.remove('hidden');
  } else {
    box.classList.remove('has-img');
    box.innerHTML = '<span class="logo-tv">TV</span><span class="logo-izle">İZLE</span>';
    p.q('[data-role="poster-sub"]').textContent = 'Ekran E' + (p.i + 1) + ' boş';
    p.q('[data-role="poster-hint"]').textContent = 'Kanala E' + (p.i + 1) + ' etiketine dokunun';
    p.q('[data-role="poster-play"]').classList.add('hidden');
  }
}

function destroyPaneHls(p){
  if (p.hls){ try { p.hls.destroy(); } catch(e){} p.hls = null; }
  try {
    p.video.pause();
    if (p.video.getAttribute('src')){ p.video.removeAttribute('src'); p.video.load(); }
  } catch(e){}
  try { delete p.video.dataset.native; } catch(e){}
  p.playing = false;
}
function failPane(p, msg){
  p.playing = false;
  updatePanePlayUI(p);
  p.q('[data-role="buffering"]').classList.add('hidden');
  p.q('[data-role="error-msg"]').textContent = msg || 'Kanal şu an yayında olmayabilir veya bölgenizde kısıtlı olabilir. Tekrar deneyin ya da sonraki kanala geçin.';
  p.q('[data-role="error"]').classList.remove('hidden');
  syncWakeLock();
  updateInfo();
}
function tryNextSource(p){
  if (!optProxy()) return false;
  if (p.idx + 1 >= p.sources.length) return false;
  p.idx++; p.tries = 0;
  toast('Yedek kaynak deneniyor… (' + (p.idx + 1) + '/' + p.sources.length + ')');
  attachSource(p, p.sources[p.idx]);
  return true;
}
function retrySameSource(p){
  if (!p.sources.length || p.tries >= 1) return false;
  p.tries++;
  toast('Yayın yeniden deneniyor…');
  attachSource(p, p.sources[p.idx]);
  return true;
}
function attachSource(p, src){
  destroyPaneHls(p);
  updatePanePlayUI(p);
  p.q('[data-role="buffering"]').classList.remove('hidden');
  p.q('[data-role="error"]').classList.add('hidden');
  p.q('[data-role="quality"]').classList.add('hidden');
  if (!src){ failPane(p); return; }
  const isHls = /\.m3u8(\?|$)/i.test(src);
  if (isHls && window.Hls && Hls.isSupported()){
    let recovered = false;
    p.hls = new Hls({
      enableWorker: true, lowLatencyMode: false, backBufferLength: 30, maxBufferLength: 24,
      manifestLoadingTimeOut: 20000, manifestLoadingMaxRetry: 1,
      levelLoadingTimeOut: 20000, levelLoadingMaxRetry: 1,
      fragLoadingTimeOut: 30000, fragLoadingMaxRetry: 1
    });
    p.hls.loadSource(src);
    p.hls.attachMedia(p.video);
    p.hls.on(Hls.Events.MANIFEST_PARSED, () => {
      p.levels = p.hls.levels.map((l, i) => ({ i, h: l.height, bitrate: l.bitrate }));
      updateQualityLabel(p);
      p.q('[data-role="quality"]').classList.remove('hidden');
      p.video.play().catch(() => {});
    });
    p.hls.on(Hls.Events.LEVEL_SWITCHED, () => updateQualityLabel(p));
    p.hls.on(Hls.Events.ERROR, (evt, data) => {
      if (!data.fatal || p.hls === null) return;
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered){
        recovered = true;
        try { p.hls.recoverMediaError(); return; } catch(e){}
      }
      if (data.details === 'manifestIncompatibleCodecsError'){
        if (tryNextSource(p)) return;
        failPane(p, 'Bu tarayıcı yayının video biçimini (codec) desteklemiyor. Chrome, Edge veya Safari’nin güncel sürümünü kullanın.');
        return;
      }
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && retrySameSource(p)) return;
      if (tryNextSource(p)) return;
      if (retrySameSource(p)) return;
      failPane(p);
    });
  } else {
    /* native HLS (Safari) veya doğrudan ses/video akışı (radyo) */
    p.video.src = src;
    p.video.play().catch(() => {});
  }
}

function playOnScreen(ch, idx, opts){
  opts = opts || {};
  if (!ch) return;
  if (idx === undefined || idx === null) idx = activeScreen;
  const need = idx < 1 ? 1 : idx < 2 ? 2 : 4;
  if (layoutCount < need){
    const saved = panes.map(p => p.channel);
    saved[idx] = ch;
    activeScreen = idx;
    store.set('tv_layout', String(need));
    buildScreens(need, saved);
    if (opts.history !== false && optHistory()){
      recent = [ch.url, ...recent.filter(u => u !== ch.url)].slice(0, 30);
      store.set('tv_recent', JSON.stringify(recent.slice(0, 30)));
    }
    current = ch;
    pokeControls();
    return;
  }
  activeScreen = idx;
  setActivePane(idx);
  const p = panes[idx];
  if (!p) return;
  p.channel = ch;
  current = ch;
  p.sources = channelSources(ch);
  p.idx = 0; p.tries = 0; p.levels = [];
  p.q('[data-role="poster"]').classList.add('hidden');
  p.q('[data-role="error"]').classList.add('hidden');
  p.q('[data-role="buffering"]').classList.remove('hidden');
  p.q('[data-role="quality-menu"]').classList.add('hidden');
  p.q('[data-role="qa-panel"]').classList.add('hidden');
  applySpeed(p);
  attachSource(p, p.sources[0]);
  updatePaneMeta(p);
  buildQaStrip(p);
  updateFavBtn();
  updateInfo();
  if (opts.history !== false && optHistory()){
    recent = [ch.url, ...recent.filter(u => u !== ch.url)].slice(0, 30);
    store.set('tv_recent', JSON.stringify(recent.slice(0, 30)));
  }
  if ('mediaSession' in navigator){
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: ch.name, artist: 'Tvizle • ' + (mediaType === 'radio' ? 'Radyo' : 'Canlı TV'), artwork: ch.logo ? [{ src: ch.logo }] : [] }); } catch(e){}
  }
  pokeControls();
  markActiveRows();
  render();
}
function stopPane(p){
  destroyPaneHls(p);
  p.channel = null; p.sources = []; p.idx = 0; p.tries = 0; p.levels = [];
  p.q('[data-role="buffering"]').classList.add('hidden');
  p.q('[data-role="error"]').classList.add('hidden');
  p.q('[data-role="quality"]').classList.add('hidden');
  p.q('[data-role="qa-panel"]').classList.add('hidden');
  updatePanePlayUI(p);
  updateVolumeUI(p);
  showPanePoster(p);
  updatePaneMeta(p);
  buildQaStrip(p);
  syncWakeLock();
  markActiveRows();
  render();
}
function togglePanePlay(p){
  if (!p) return;
  if (!p.channel){
    const first = mediaList()[0];
    if (first) playOnScreen(first, p.i);
    return;
  }
  if (p.video.paused){
    if (!p.sources.length || (!p.hls && !p.video.getAttribute('src'))) playOnScreen(p.channel, p.i, { history: false });
    else p.video.play().catch(() => failPane(p));
  } else p.video.pause();
  pokeControls();
}
function togglePlay(){ const p = activePane(); if (p) togglePanePlay(p); }
function stepPane(p, dir){
  if (!p) return;
  const filtered = getFiltered();
  const base = filtered.length ? filtered : mediaList();
  if (!base.length) return;
  if (!p.channel){ playOnScreen(base[0], p.i); return; }
  const i = base.findIndex(c => c.url === p.channel.url);
  const j = i < 0 ? 0 : ((i + dir) % base.length + base.length) % base.length;
  playOnScreen(base[j], p.i);
}
function step(dir){ const p = activePane(); if (p) stepPane(p, dir); }

/* ---- oynatma arayüzü (sabit boyut/konum: kayma yok) ---- */
function updatePanePlayUI(p){
  if (!p) return;
  const icon = svgIcon(p.playing ? 'pause' : 'play');
  const big = p.q('[data-role="playbig-icon"]'); if (big) big.innerHTML = icon;
  const sm = p.q('[data-role="play-icon"]'); if (sm) sm.innerHTML = icon;
  const bb = p.q('[data-role="playbig"]');
  if (bb){ bb.classList.toggle('playing', p.playing); bb.setAttribute('aria-label', p.playing ? 'Duraklat' : 'Oynat'); }
}
function updatePlayUI(){ panes.forEach(updatePanePlayUI); }
function updateVolumeUI(p){
  const list = p ? [p] : panes;
  list.forEach(x => {
    const muted = x.video.muted || x.video.volume === 0;
    const mb = x.q('[data-role="mute"]');
    if (mb) mb.innerHTML = svgIcon(muted ? 'mute' : 'volume');
    const vs = x.q('[data-role="vol"]');
    if (vs) vs.value = x.video.muted ? 0 : x.video.volume;
  });
}
function updatePaneMeta(p){
  const prog = p.q('[data-role="program"]');
  if (!prog) return;
  const ch = p.channel;
  if (!ch){ prog.textContent = ''; prog.title = ''; return; }
  const ni = epgNow(ch);
  prog.textContent = ni ? ch.name + ' • ' + ni.p.title + ' • ' + fmtRange(ni.p) : ch.name + ' • ' + trGroup(ch.group);
  prog.title = prog.textContent;
}
function updateAllPaneMeta(){ panes.forEach(updatePaneMeta); }
function updateFavBtn(){
  panes.forEach(p => {
    const b = p.q('[data-role="fav"]');
    if (b && p.channel) b.textContent = favs.has(p.channel.url) ? '★' : '☆';
  });
}
function updateInfo(){
  const ch = infoCh || current;
  if (!ch) return;
  $('#infoName').textContent = ch.name;
  const cat = trGroup(ch.group);
  $('#infoCat').textContent = cat;
  $('#infoCat2').textContent = cat;
  const playingP = panes.find(pp => pp.channel && pp.channel.url === ch.url);
  $('#infoStatus').textContent = playingP && playingP.playing ? 'Oynatılıyor' : 'Yayın hazır';
  $('#infoEngine').textContent = (window.Hls && Hls.isSupported()) ? 'HLS.js' : 'Tarayıcı (native HLS)';
  const box = $('#infoLogo'); box.innerHTML = '';
  if (ch.logo){ const img = document.createElement('img'); img.src = ch.logo; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.onerror = () => { box.textContent = initials(ch.name); }; box.appendChild(img); }
  else box.textContent = initials(ch.name);
  updateInfoEpg();
}
function updateInfoEpg(){
  const ch = infoCh || current;
  if (!ch) return;
  const ni = epgNow(ch);
  const nowEl = $('#infoNow'), nowTime = $('#infoNowTime'), nextEl = $('#infoNext'), nextTime = $('#infoNextTime');
  if (!nowEl) return;
  nowEl.textContent = ni ? ni.p.title : '—';
  nowTime.textContent = ni ? fmtRange(ni.p) : 'Bu kanal için program bilgisi yok';
  nextEl.textContent = ni && ni.next ? ni.next.title : '—';
  nextTime.textContent = ni && ni.next ? fmtRange(ni.next) : '';
}

/* ---- kalite (ekran bazında) ---- */
function updateQualityLabel(p){
  const lbl = p.q('[data-role="quality-label"]');
  if (!lbl) return;
  if (!p.hls || !p.levels.length || p.hls.autoLevelEnabled || p.hls.currentLevel === -1){ lbl.textContent = 'Otomatik'; return; }
  const lvl = p.levels.find(l => l.i === p.hls.currentLevel);
  lbl.textContent = lvl ? (lvl.h ? lvl.h + 'p' : Math.round(lvl.bitrate / 1000) + 'k') : 'Otomatik';
}
function buildQualityMenu(p){
  const list = p.q('[data-role="quality-list"]'); list.innerHTML = '';
  const close = () => { p.q('[data-role="quality-menu"]').classList.add('hidden'); pokeControls(); };
  const auto = document.createElement('button');
  auto.className = 'qm-item' + (!p.hls || p.hls.autoLevelEnabled || p.hls.currentLevel === -1 ? ' active' : '');
  auto.innerHTML = '<span>Otomatik</span><small>Bağlantıya göre</small>';
  auto.onclick = e => { e.stopPropagation(); if (p.hls) p.hls.currentLevel = -1; updateQualityLabel(p); close(); };
  list.appendChild(auto);
  [...p.levels].sort((a, b) => (b.h || 0) - (a.h || 0) || b.bitrate - a.bitrate).forEach(l => {
    const b = document.createElement('button');
    b.className = 'qm-item' + (p.hls && p.hls.currentLevel === l.i ? ' active' : '');
    b.innerHTML = '<span>' + (l.h ? l.h + 'p' : Math.round(l.bitrate / 1000) + 'k') + '</span><small>' + Math.round(l.bitrate / 1000) + ' kbps</small>';
    b.onclick = e => { e.stopPropagation(); if (p.hls) p.hls.currentLevel = l.i; updateQualityLabel(p); close(); };
    list.appendChild(b);
  });
}

/* ---- hız ---- */
function fmtSpeed(s){ return (Number.isInteger(s) ? s.toFixed(0) : String(s)) + 'x'; }
function applySpeed(p){
  try { p.video.playbackRate = SPEEDS[p.speedIdx] || 1; } catch(e){}
  const b = p.q('[data-role="speed"]');
  if (b) b.textContent = fmtSpeed(SPEEDS[p.speedIdx] || 1);
}

/* ---- hızlı erişim ---- */
function qaCandidates(){
  const src = mediaList();
  const byUrl = new Map(src.map(c => [c.url, c]));
  const out = []; const seen = new Set();
  const push = u => { const c = byUrl.get(u); if (c && !seen.has(u)){ seen.add(u); out.push(c); } };
  favs.forEach(push);
  recent.forEach(push);
  for (const c of src){ if (out.length >= 10) break; push(c.url); }
  return out.slice(0, 10);
}
function qaImg(c){
  const img = document.createElement('img');
  img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
  if (c.logo){ img.src = c.logo; img.onerror = () => img.remove(); return img; }
  return document.createElement('span');
}
function buildQaStrip(p){
  const strip = p.q('[data-role="qa-strip"]');
  if (!strip) return;
  strip.innerHTML = '';
  qaCandidates().forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'qa-chip' + (p.channel && p.channel.url === c.url ? ' active' : '');
    b.title = c.name;
    b.appendChild(qaImg(c));
    const s = document.createElement('span'); s.textContent = c.name; b.appendChild(s);
    b.onclick = e => { e.stopPropagation(); playOnScreen(c, p.i); };
    strip.appendChild(b);
  });
}
function refreshQaAll(){ panes.forEach(buildQaStrip); }
function renderQaResults(p, qText){
  const box = p.q('[data-role="qa-results"]');
  if (!box) return;
  box.innerHTML = '';
  const needle = String(qText || '').toLocaleLowerCase('tr-TR').trim();
  let items = mediaList();
  if (needle) items = items.filter(c => c.name.toLocaleLowerCase('tr-TR').includes(needle));
  items = items.slice(0, 14);
  if (!items.length){ box.innerHTML = '<div class="qa-empty">Sonuç bulunamadı</div>'; return; }
  items.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'qa-item';
    const wrap = document.createElement('span');
    const nm = document.createElement('div'); nm.textContent = c.name;
    const sm = document.createElement('small');
    const ni = epgNow(c);
    sm.textContent = ni ? ni.p.title + ' • ' + fmtRange(ni.p) : trGroup(c.group);
    wrap.append(nm, sm);
    b.append(qaImg(c), wrap);
    b.onclick = e => { e.stopPropagation(); playOnScreen(c, p.i); p.q('[data-role="qa-panel"]').classList.add('hidden'); };
    box.appendChild(b);
  });
}

/* ---- zaman şeridi ---- */
function fmtDur(sec){
  if (sec === null || sec === undefined || !isFinite(sec)) return '0:00';
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
}
function seekWindow(v){
  try {
    if (v.seekable && v.seekable.length){
      const s = v.seekable.start(0), e = v.seekable.end(v.seekable.length - 1);
      if (e > s) return { s, e, len: e - s };
    }
  } catch(err){}
  if (isFinite(v.duration) && v.duration > 0) return { s: 0, e: v.duration, len: v.duration };
  return null;
}
function updateTimeline(p){
  const r = p.q('[data-role="tl-range"]'), cur = p.q('[data-role="tl-cur"]'), dur = p.q('[data-role="tl-dur"]');
  if (!r || !cur || !dur) return;
  const w = seekWindow(p.video);
  if (!w){
    if (!p.scrubbing){ r.value = 1000; r.style.setProperty('--p', '100%'); }
    cur.textContent = fmtDur(p.video.currentTime || 0);
    dur.textContent = 'CANLI';
    dur.classList.add('tl-live');
    r.disabled = true;
    return;
  }
  r.disabled = false;
  const pos = Math.min(Math.max((p.video.currentTime || 0) - w.s, 0), w.len);
  const pct = w.len ? (pos / w.len) * 100 : 100;
  if (!p.scrubbing) r.value = Math.round(pct * 10);
  r.style.setProperty('--p', (p.scrubbing ? (Number(r.value) / 10) : pct) + '%');
  cur.textContent = fmtDur(pos);
  dur.textContent = fmtDur(w.len);
  if (w.len - pos < 20) dur.classList.add('tl-live'); else dur.classList.remove('tl-live');
}
setInterval(() => panes.forEach(updateTimeline), 600);

/* ---- tam ekranlar ---- */
function paneFullscreen(p){
  if (document.fullscreenElement === p.el){ document.exitFullscreen().catch(() => {}); pokeControls(); return; }
  const go = () => {
    if (p.el.requestFullscreen) p.el.requestFullscreen().catch(() => {});
    else if (p.video.webkitEnterFullscreen) p.video.webkitEnterFullscreen();
    else toast('Tam ekran desteklenmiyor');
  };
  if (document.fullscreenElement) document.exitFullscreen().then(go).catch(go);
  else go();
  pokeControls();
}
function multiFullscreen(){
  if (document.fullscreenElement === screensEl){ document.exitFullscreen().catch(() => {}); pokeControls(); return; }
  const go = () => { if (screensEl.requestFullscreen) screensEl.requestFullscreen().catch(() => {}); };
  if (document.fullscreenElement) document.exitFullscreen().then(go).catch(go);
  else go();
  pokeControls();
}
document.addEventListener('fullscreenchange', () => {
  panes.forEach(p => {
    const b = p.q('[data-role="fullscreen"]');
    if (b) b.innerHTML = svgIcon(document.fullscreenElement === p.el ? 'exit-full' : 'full');
  });
  const mf = $('#btnMultiFull');
  if (mf) mf.classList.toggle('active', document.fullscreenElement === screensEl);
  pokeControls();
});

/* ---- ekran bağlantıları ---- */
function wirePane(p){
  const q = s => p.q(s);
  p.el.addEventListener('pointerdown', () => setActivePane(p.i));
  q('[data-role="poster-play"]').onclick = e => { e.stopPropagation(); togglePanePlay(p); };
  q('[data-role="playbig"]').onclick = e => { e.stopPropagation(); togglePanePlay(p); };
  q('[data-role="play"]').onclick = e => { e.stopPropagation(); togglePanePlay(p); };
  q('[data-role="prev"]').onclick = e => { e.stopPropagation(); stepPane(p, -1); };
  q('[data-role="next"]').onclick = e => { e.stopPropagation(); stepPane(p, 1); };
  q('[data-role="mute"]').onclick = e => { e.stopPropagation(); p.video.muted = !p.video.muted; updateVolumeUI(p); pokeControls(); };
  q('[data-role="vol"]').addEventListener('input', e => {
    p.video.volume = Number(e.target.value);
    p.video.muted = Number(e.target.value) === 0;
    updateVolumeUI(p);
  });
  q('[data-role="fav"]').onclick = e => { e.stopPropagation(); if (p.channel) toggleFav(p.channel); };
  q('[data-role="fullscreen"]').onclick = e => { e.stopPropagation(); paneFullscreen(p); };
  q('[data-role="close"]').onclick = e => { e.stopPropagation(); stopPane(p); pokeControls(); };
  q('[data-role="speed"]').onclick = e => { e.stopPropagation(); p.speedIdx = (p.speedIdx + 1) % SPEEDS.length; applySpeed(p); pokeControls(); };
  q('[data-role="pip"]').onclick = async e => {
    e.stopPropagation();
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (p.video.requestPictureInPicture) await p.video.requestPictureInPicture();
      else toast('Bu cihazda resim içinde resim yok');
    } catch(err){ toast('PiP başlatılamadı'); }
  };
  q('[data-role="quality"]').onclick = e => {
    e.stopPropagation();
    if (!p.hls || !p.levels.length){ toast('Bu yayın için kalite seçeneği yok'); return; }
    const menu = q('[data-role="quality-menu"]');
    if (menu.classList.contains('hidden')){ buildQualityMenu(p); menu.classList.remove('hidden'); }
    else menu.classList.add('hidden');
    pokeControls();
  };
  q('[data-role="retry"]').onclick = e => { e.stopPropagation(); if (p.channel) playOnScreen(p.channel, p.i, { history: false }); };
  q('[data-role="err-next"]').onclick = e => { e.stopPropagation(); stepPane(p, 1); };
  q('[data-role="qa-toggle"]').onclick = e => {
    e.stopPropagation();
    const panel = q('[data-role="qa-panel"]');
    const willOpen = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !willOpen);
    if (willOpen){ renderQaResults(p, ''); const inp = q('[data-role="qa-search"]'); if (inp) inp.focus(); }
    pokeControls();
  };
  q('[data-role="qa-search"]').addEventListener('input', e => renderQaResults(p, e.target.value));
  q('[data-role="qa-panel"]').addEventListener('click', e => e.stopPropagation());
  const range = q('[data-role="tl-range"]');
  range.addEventListener('pointerdown', () => { p.scrubbing = true; });
  range.addEventListener('pointerup', () => { p.scrubbing = false; updateTimeline(p); });
  range.addEventListener('input', () => {
    p.scrubbing = true;
    const w = seekWindow(p.video);
    if (w) try { p.video.currentTime = w.s + (Number(range.value) / 1000) * w.len; } catch(err){}
    updateTimeline(p);
    pokeControls();
  });
  p.video.addEventListener('playing', () => {
    p.playing = true;
    q('[data-role="buffering"]').classList.add('hidden');
    q('[data-role="poster"]').classList.add('hidden');
    q('[data-role="error"]').classList.add('hidden');
    updatePanePlayUI(p);
    markActiveRows();
    syncWakeLock();
    pokeControls();
  });
  p.video.addEventListener('pause', () => {
    p.playing = false;
    updatePanePlayUI(p);
    markActiveRows();
    syncWakeLock();
    pokeControls();
  });
  p.video.addEventListener('waiting', () => { if (p.channel) q('[data-role="buffering"]').classList.remove('hidden'); });
  p.video.addEventListener('canplay', () => q('[data-role="buffering"]').classList.add('hidden'));
  p.video.addEventListener('volumechange', () => updateVolumeUI(p));
  p.video.addEventListener('timeupdate', () => updateTimeline(p));
  p.video.addEventListener('loadedmetadata', () => updateTimeline(p));
  p.video.addEventListener('error', () => {
    if (!p.channel) return;
    if (!p.hls && !p.video.getAttribute('src')) return;
    if (retrySameSource(p)) return;
    if (tryNextSource(p)) return;
    failPane(p);
  });
  p.video.addEventListener('dblclick', () => paneFullscreen(p));
  p.video.addEventListener('click', () => {
    pokeControls();
    if (!p.playing && p.channel) togglePanePlay(p);
  });
  q('[data-role="overlay"]').addEventListener('click', e => {
    if (e.target.closest('button,input,.quality-menu,.qa-panel')) return;
    pokeControls();
  });
}

/* ---- üst bar + liste araçları ---- */
$$('.lay-btn').forEach(b => { b.onclick = () => setLayout(parseInt(b.dataset.layout, 10) || 1); });
$('#btnMediaTv').onclick = () => setMedia('tv');
$('#btnMediaRadio').onclick = () => setMedia('radio');
$('#tabTvGroups').onclick = () => onGroupTab('tv');
$('#tabRadioGroups').onclick = () => onGroupTab('radio');
$('#btnMuteAll').onclick = () => {
  const anyOn = panes.some(p => !p.video.muted && p.video.volume > 0);
  panes.forEach(p => { p.video.muted = anyOn; updateVolumeUI(p); });
  $('#btnMuteAll').classList.toggle('active', anyOn);
  toast(anyOn ? 'Tüm sesler kapatıldı' : 'Tüm sesler açıldı');
  pokeControls();
};
$('#btnCloseAll').onclick = () => { panes.forEach(stopPane); toast('Tüm ekranlar kapatıldı'); pokeControls(); };
$('#btnMultiFull').onclick = () => multiFullscreen();
$('#btnHistory').onclick = () => { activeCat = 'Son İzlenen'; buildChips(); render(); syncNav(); };
function syncSortUI(){
  const b = $('#btnSort'); if (!b) return;
  const labels = { def: 'Sıralama: varsayılan', az: 'Sıralama: A–Z', za: 'Sıralama: Z–A' };
  b.title = labels[sortMode] || labels.def;
  b.classList.toggle('active', sortMode !== 'def');
}
$('#btnSort').onclick = () => {
  sortMode = sortMode === 'def' ? 'az' : sortMode === 'az' ? 'za' : 'def';
  store.set('tv_sort', sortMode);
  syncSortUI();
  render();
  toast('Sıralama: ' + (sortMode === 'az' ? 'A–Z' : sortMode === 'za' ? 'Z–A' : 'Varsayılan'));
};
$('#btnCreateGroup').onclick = () => {
  if (groupCount >= 8){ toast('En fazla 8 grup oluşturulabilir'); return; }
  groupCount++;
  store.set('tv_group_count', String(groupCount));
  renderGroupsPanel();
  render();
  toast('G' + groupCount + ' grubu oluşturuldu — kanallardaki G' + groupCount + ' etiketiyle ekleyin');
};
$('#btnScenes').onclick = e => {
  e.stopPropagation();
  renderScenesPanel();
  const panel = $('#scenesPanel');
  panel.classList.toggle('hidden');
  $('#btnScenes').setAttribute('aria-expanded', String(!panel.classList.contains('hidden')));
  $('#btnScenes').classList.toggle('active', !panel.classList.contains('hidden'));
};
document.addEventListener('click', e => {
  const panel = $('#scenesPanel');
  if (panel && !panel.classList.contains('hidden') && !e.target.closest('#scenesPanel') && !e.target.closest('#btnScenes')){
    panel.classList.add('hidden');
    $('#btnScenes').setAttribute('aria-expanded', 'false');
    $('#btnScenes').classList.remove('active');
  }
});
function loadScenes(){ try { const a = JSON.parse(store.get('tv_scenes', '[]')); return Array.isArray(a) ? a : []; } catch(e){ return []; } }
function saveScene(){
  const scs = loadScenes();
  scs.unshift({ name: 'Sahne ' + (scs.length + 1), layout: layoutCount, media: mediaType, items: panes.map(p => p.channel ? p.channel.url : null), t: Date.now() });
  store.set('tv_scenes', JSON.stringify(scs.slice(0, 20)));
  renderScenesPanel();
  toast('Sahne kaydedildi');
}
function sceneChannelName(u){
  const c = channels.find(x => x.url === u) || radioList.find(x => x.url === u);
  return c ? c.name : null;
}
function renderScenesPanel(){
  const panel = $('#scenesPanel');
  const scs = loadScenes();
  panel.innerHTML = '';
  const head = document.createElement('div'); head.className = 'scene-item';
  const t = document.createElement('span'); t.className = 'scene-name'; t.textContent = 'Kayıtlı sahneler';
  const save = document.createElement('button'); save.className = 'mini-btn primary'; save.textContent = 'Şu anki sahneyi kaydet';
  save.onclick = () => saveScene();
  head.append(t, save);
  panel.appendChild(head);
  if (!scs.length){
    const d = document.createElement('div'); d.className = 'qa-empty';
    d.textContent = 'Henüz kayıtlı sahne yok. Ekranları düzenleyip kaydedin.';
    panel.appendChild(d);
    return;
  }
  scs.forEach((s, idx) => {
    const row = document.createElement('div'); row.className = 'scene-item';
    const left = document.createElement('div');
    const nm = document.createElement('div'); nm.className = 'scene-name'; nm.textContent = s.name;
    const mt = document.createElement('div'); mt.className = 'scene-meta';
    const names = (s.items || []).map(sceneChannelName).filter(Boolean);
    mt.textContent = (s.layout || 1) + ' ekran • ' + (names.join(', ') || 'boş');
    left.append(nm, mt);
    const acts = document.createElement('div'); acts.className = 'scene-actions';
    const apply = document.createElement('button'); apply.className = 'mini-btn primary'; apply.textContent = 'Uygula';
    apply.onclick = () => applyScene(s);
    const del = document.createElement('button'); del.className = 'mini-btn'; del.textContent = 'Sil';
    del.onclick = () => { const a = loadScenes(); a.splice(idx, 1); store.set('tv_scenes', JSON.stringify(a)); renderScenesPanel(); };
    acts.append(apply, del);
    row.append(left, acts);
    panel.appendChild(row);
  });
}
function applyScene(s){
  loadRadios();
  setMedia(s.media === 'radio' ? 'radio' : 'tv');
  const saved = (s.items || []).map(u => {
    if (!u) return null;
    return mediaList().find(c => c.url === u) || channels.find(c => c.url === u) || radioList.find(c => c.url === u) || null;
  });
  while (saved.length < 4) saved.push(null);
  const lay = [1, 2, 4].includes(s.layout) ? s.layout : 1;
  store.set('tv_layout', String(lay));
  buildScreens(lay, saved.slice(0, lay));
  $('#scenesPanel').classList.add('hidden');
  $('#btnScenes').setAttribute('aria-expanded', 'false');
  $('#btnScenes').classList.remove('active');
  pokeControls();
}
syncSortUI();

document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.code === 'Space'){ e.preventDefault(); togglePlay(); }
  else if (e.key === 'f' || e.key === 'F'){ const p = activePane(); if (p) paneFullscreen(p); }
  else if (e.key === 'm' || e.key === 'M'){ const p = activePane(); if (p){ p.video.muted = !p.video.muted; updateVolumeUI(p); } }
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
});


/* ================= arama & gezinme ================= */
$('#searchInput').addEventListener('input', e => {
  query = e.target.value.trim();
  $('#clearSearch').classList.toggle('hidden', !query);
  render();
});
$('#clearSearch').onclick = () => { $('#searchInput').value = ''; query = ''; $('#clearSearch').classList.add('hidden'); render(); };
$('#brandHome').onclick = e => { e.preventDefault(); goHome(); };
$('#brandHomeMobile').onclick = e => { e.preventDefault(); goHome(); };
function goHome(){ activeCat = 'Tümü'; buildChips(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

$$('[data-nav]').forEach(btn => btn.onclick = () => {
  const n = btn.dataset.nav;
  if (n === 'settings'){ openSettings(); return; }
  if (n === 'guide'){ openGuide(); return; }
  activeCat = n === 'fav' ? 'Favoriler' : n === 'recent' ? 'Son İzlenen' : 'Tümü';
  buildChips(); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
});
$('#btnTopFav').onclick = () => { activeCat = 'Favoriler'; buildChips(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
$('#btnResetFilters').onclick = () => { query = ''; $('#searchInput').value = ''; activeCat = 'Tümü'; buildChips(); render(); };
$('#btnRetryList').onclick = () => loadChannels(true);
$('#btnGrid').onclick = () => {
  document.body.classList.toggle('grid-mode');
  const on = document.body.classList.contains('grid-mode');
  $('#btnGrid').innerHTML = svgIcon(on ? 'list' : 'grid');
  store.set('tv_view', on ? 'grid' : 'list');
};
if (store.get('tv_view', 'list') === 'grid'){ document.body.classList.add('grid-mode'); $('#btnGrid').innerHTML = '<svg class="ic"><use href="#i-list"/></svg>'; }


/* ================= yayın akışı ================= */
let guideDay = 0;
let guideCh = null;
function openGuide(){
  guideDay = 0;
  guideCh = infoCh || current || mediaList()[0] || null;
  renderGuide();
  $('#guideSheet').classList.remove('hidden');
  if (!epg) initEpg();
}
function closeGuide(){ $('#guideSheet').classList.add('hidden'); }
function guideDays(){
  const out = [];
  for (let i = 0; i < 3; i++){
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); out.push(d);
  }
  return out;
}
function renderGuide(){
  const ch = guideCh || current;
  $('#guideChannel').textContent = ch ? ch.name : 'Kanal seçilmedi';
  const list = epgLookup(ch);
  const tabs = $('#guideTabs'); tabs.innerHTML = '';
  const days = guideDays();
  days.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = 'guide-tab' + (guideDay === i ? ' on' : '');
    b.textContent = i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    b.onclick = () => { guideDay = i; renderGuide(); };
    tabs.appendChild(b);
  });
  const box = $('#guideList'); box.innerHTML = '';
  if (!ch){ box.innerHTML = '<div class="guide-empty">Önce bir kanal seçin.</div>'; return; }
  if (!epg){ box.innerHTML = '<div class="guide-empty">Program rehberi yükleniyor…</div>'; return; }
  if (!list || !list.length){ box.innerHTML = '<div class="guide-empty">Bu kanal için program bilgisi bulunamadı.</div>'; return; }
  const from = days[guideDay].getTime(), to = from + 864e5, now = Date.now();
  const items = list.filter(p => p.e > from && p.s < to);
  if (!items.length){ box.innerHTML = '<div class="guide-empty">Bu gün için program bilgisi yok.</div>'; return; }
  items.forEach(p => {
    const isNow = p.s <= now && p.e > now;
    const el = document.createElement('div');
    el.className = 'guide-item' + (isNow ? ' now' : '') + (p.e <= now ? ' past' : '');
    const time = document.createElement('time'); time.textContent = fmtTime(p.s);
    const body = document.createElement('div'); body.className = 'gi-body';
    const title = document.createElement('div'); title.className = 'gi-title'; title.textContent = p.title;
    body.appendChild(title);
    if (p.desc){ const desc = document.createElement('div'); desc.className = 'gi-desc'; desc.textContent = p.desc; body.appendChild(desc); }
    el.append(time, body);
    box.appendChild(el);
  });
}

/* ================= ayarlar ================= */
function openSettings(){ $('#settingsSheet').classList.remove('hidden'); $('#customM3u').value = store.get('tv_custom_m3u', ''); }
function closeSettings(){ $('#settingsSheet').classList.add('hidden'); }
$('#btnSettings').onclick = openSettings;
$('#closeSettings').onclick = closeSettings;
$('#settingsSheet').addEventListener('click', e => { if (e.target.id === 'settingsSheet') closeSettings(); });
$('#optProxy').checked = optProxy();
$('#optHistory').checked = optHistory();
$('#optProxy').onchange = e => store.set('tv_proxy', e.target.checked ? '1' : '0');
$('#optHistory').onchange = e => store.set('tv_history', e.target.checked ? '1' : '0');
$('#saveCustomM3u').onclick = async () => {
  const v = $('#customM3u').value.trim();
  if (v){ store.set('tv_custom_m3u', v); $('#customM3uStatus').textContent = 'Kaydedildi, yükleniyor…'; }
  else { store.del('tv_custom_m3u'); store.del('tv_custom_cache'); $('#customM3uStatus').textContent = 'Varsayılan listeye dönülüyor…'; }
  closeSettings(); await loadChannels(true); toast('Kanal listesi güncellendi');
};
$('#refreshList').onclick = async () => { closeSettings(); await loadChannels(true); toast('Liste yenilendi 🔄'); };
$('#clearData').onclick = () => { favs.clear(); recent = []; store.set('tv_favs', '[]'); store.set('tv_recent', '[]'); store.del('tv_grp_tv'); store.del('tv_grp_radio'); store.del('tv_scenes'); activeGroup = null; renderGroupsPanel(); render(); updateFavBtn(); refreshQaAll(); toast('Favoriler, geçmiş, gruplar ve sahneler temizlendi'); };

/* ================= bilgi ================= */
function openInfo(){ updateInfo(); $('#infoSheet').classList.remove('hidden'); }
$('#closeInfo').onclick = () => $('#infoSheet').classList.add('hidden');
$('#closeGuide').onclick = closeGuide;
$('#guideSheet').addEventListener('click', e => { if (e.target.id === 'guideSheet') closeGuide(); });
$('#btnOpenGuide').onclick = () => { $('#infoSheet').classList.add('hidden'); openGuide(); };
$('#guideChannel').onclick = () => { if (current){ closeGuide(); openInfo(); } };
$('#infoSheet').addEventListener('click', e => { if (e.target.id === 'infoSheet') $('#infoSheet').classList.add('hidden'); });

/* ================= kurulum ================= */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredPrompt = e;
  $('#btnInstall').classList.remove('hidden');
});
async function promptInstall(){
  if (!deferredPrompt){ toast('Tarayıcı menüsünden “Ana ekrana ekle”yi seçin'); return; }
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if (outcome === 'accepted') toast('Kuruldu 🎉 Ana ekrandan açabilirsiniz');
  deferredPrompt = null; $('#btnInstall').classList.add('hidden');
}
$('#btnInstall').onclick = promptInstall;
$('#btnInstallRail').onclick = promptInstall;
window.addEventListener('appinstalled', () => { $('#btnInstall').classList.add('hidden'); toast('Tvizle kuruldu 🎉'); });
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches) $('#iosBanner').classList.remove('hidden');

/* ================= toast / sw / media ================= */
let toastTimer = null;
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}



if ('mediaSession' in navigator){
  try {
    navigator.mediaSession.setActionHandler('play', () => togglePlay());
    navigator.mediaSession.setActionHandler('pause', () => togglePlay());
    navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
  } catch(e){}
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && anyPlaying() && !wakeLock && navigator.wakeLock){
    navigator.wakeLock.request('screen').then(l => wakeLock = l).catch(() => {});
  }
});

/* ================= başlat ================= */
if (new URLSearchParams(location.search).get('fav') === '1') activeCat = 'Favoriler';
buildScreens(layoutCount);
syncMediaUI();
syncSortUI();
renderGroupsPanel();
loadChannels(false).then(initEpg).catch(() => initEpg());
setInterval(refreshEpgRows, 60000);
