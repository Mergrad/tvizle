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

const video = $('#video');
const player = $('#player');
const overlay = $('#pOverlay');
const buffering = $('#buffering');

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
      const res = await fetch('../assets/6f42ed51583ea8b4-channels.json', { cache: force ? 'no-store' : 'default' });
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
  if (!current && channels.length) setCurrent(channels[0], false);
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
  if (current) updateMeta();
  if (!$('#guideSheet').classList.contains('hidden')) renderGuide();
}
function refreshEpgRows(){
  if (!epg) return;
  const map = new Map(channels.map(c => [c.url, c]));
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
  if (current){
    const ni = epgNow(current);
    const el = $('#ovProgram');
    if (el) el.textContent = ni ? ni.p.title + ' • ' + fmtRange(ni.p) : '';
    updateInfoEpg();
  }
}

/* ================= render ================= */
function getFiltered(){
  let list = channels;
  if (activeCat === 'Favoriler') list = list.filter(c => favs.has(c.url));
  else if (activeCat === 'Son İzlenen'){
    const m = new Map(channels.map(c => [c.url, c]));
    list = recent.map(u => m.get(u)).filter(Boolean);
  } else if (activeCat !== 'Tümü') list = list.filter(c => trGroup(c.group) === activeCat);
  if (query){
    const q = query.toLocaleLowerCase('tr-TR');
    list = list.filter(c => c.name.toLocaleLowerCase('tr-TR').includes(q));
  }
  return list;
}

function initials(name){
  return name.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'TV';
}

function logoNode(ch, cls){
  const box = document.createElement('div'); box.className = cls;
  if (ch.logo){
    const img = document.createElement('img');
    img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.src = ch.logo;
    img.onerror = () => { box.innerHTML = ''; const f = document.createElement('span'); f.className = 'logo-fallback'; f.textContent = initials(ch.name); box.appendChild(f); };
    box.appendChild(img);
  } else {
    const f = document.createElement('span'); f.className = 'logo-fallback'; f.textContent = initials(ch.name); box.appendChild(f);
  }
  return box;
}

function buildChips(){
  const cats = new Set(['Tümü', 'Favoriler', 'Son İzlenen']);
  channels.forEach(c => cats.add(trGroup(c.group)));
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
  const key = current && isPlaying ? current.url : '';
  $$('.ch-row').forEach(row => row.classList.toggle('playing', !!key && row.dataset.key === key));
}

function render(){
  const list = getFiltered();
  $('#sectionTitle').textContent = activeCat === 'Tümü' ? 'Canlı TV' : activeCat;
  $('#sectionSub').textContent = channels.length + ' kanal • ' + (activeCat === 'Tümü' ? 'Türkiye' : activeCat);
  $('#countText').textContent = list.length + ' kanal';
  $('#emptyState').classList.toggle('hidden', list.length > 0);
  const grid = $('#channelGrid');
  grid.innerHTML = '';
  const frag = document.createDocumentFragment();

  list.forEach(ch => {
    const row = document.createElement('article');
    const playing = current && current.url === ch.url && isPlaying;
    row.className = 'ch-row' + (playing ? ' playing' : '');
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', ch.name + ' kanalını oynat');

    row.appendChild(logoNode(ch, 'ch-logo'));

    const meta = document.createElement('div'); meta.className = 'ch-meta';
    const name = document.createElement('div'); name.className = 'ch-name'; name.textContent = ch.name;
    const sub = document.createElement('div'); sub.className = 'ch-sub';
    const ni = epgNow(ch);
    sub.innerHTML = '<span class="ch-now" data-role="now">' + (ni ? esc(ni.p.title) : '● Canlı yayın') + '</span><span class="dot"></span><span data-role="time">' + (ni ? esc(fmtRange(ni.p)) : esc(trGroup(ch.group))) + '</span>';
    meta.append(name, sub);

    const fav = document.createElement('button');
    fav.className = 'ch-fav' + (favs.has(ch.url) ? ' on' : '');
    fav.textContent = favs.has(ch.url) ? '★' : '☆';
    fav.setAttribute('aria-label', 'Favorilere ekle');
    fav.onclick = e => { e.stopPropagation(); toggleFav(ch); };

    const play = document.createElement('span'); play.className = 'ch-play'; play.textContent = '▶';
    const track = document.createElement('span'); track.className = 'ch-track';
    const line = document.createElement('span'); line.className = 'ch-line';
    line.style.width = ni ? ni.pct.toFixed(1) + '%' : '100%';
    row.dataset.key = ch.url;

    row.append(meta, fav, play, track, line);
    row.onclick = () => playChannel(ch);
    row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); playChannel(ch); } };
    frag.appendChild(row);
  });
  grid.appendChild(frag);
  syncNav();
}

function syncNav(){
  $$('[data-nav]').forEach(b => {
    const n = b.dataset.nav;
    const active = (n === 'all' && activeCat === 'Tümü') || (n === 'fav' && activeCat === 'Favoriler') || (n === 'recent' && activeCat === 'Son İzlenen');
    b.classList.toggle('active', active);
  });
}

function toggleFav(ch){
  if (favs.has(ch.url)){ favs.delete(ch.url); toast(ch.name + ' favorilerden çıkarıldı'); }
  else { favs.add(ch.url); toast('⭐ ' + ch.name + ' favorilere eklendi'); }
  store.set('tv_favs', JSON.stringify([...favs]));
  render(); updateFavBtn();
}

/* ================= poster & meta ================= */
function setCurrent(ch, autoplay){
  current = ch;
  updateMeta();
  if (!autoplay) showPoster();
}
function showPoster(){
  const poster = $('#poster');
  poster.classList.remove('hidden');
  overlay.classList.add('idle');
  const box = $('#posterLogo');
  if (current){
    box.innerHTML = '';
    box.classList.toggle('has-img', !!current.logo);
    if (current.logo){ const img = document.createElement('img'); img.src = current.logo; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.onerror = () => { box.innerHTML = '<span class="logo-tv">TV</span><span class="logo-izle">İZLE</span>'; }; box.appendChild(img); }
    else box.innerHTML = '<span class="logo-tv">TV</span><span class="logo-izle">İZLE</span>';
    $('#posterPlay').innerHTML = svgIcon('play');
  $('#posterTitle').textContent = current.name;
    const ni = epgNow(current);
    $('#posterSub').textContent = trGroup(current.group) + ' • Canlı yayın';
    $('#posterHint').textContent = ni ? ni.p.title + ' • ' + fmtRange(ni.p) : 'Oynamak için ▶';
  } else {
    box.classList.remove('has-img');
    box.innerHTML = '<span class="logo-tv">TV</span><span class="logo-izle">İZLE</span>';
    $('#posterTitle').textContent = 'Canlı TV';
    $('#posterSub').textContent = 'İzlemek istediğin kanalı seç';
    $('#posterHint').textContent = channels.length + ' kanal • canlı yayın';
  }
}
function updateMeta(){
  if (!current) return;
  $('#ovName').textContent = current.name;
  $('#ovGroup').textContent = '• ' + trGroup(current.group);
  const ni = epgNow(current);
  $('#ovProgram').textContent = ni ? ni.p.title + ' • ' + fmtRange(ni.p) : '';
  const logo = $('#ovLogo');
  if (current.logo){ logo.src = current.logo; logo.classList.remove('hidden'); logo.onerror = () => logo.classList.add('hidden'); }
  else logo.classList.add('hidden');
  updateFavBtn();
  updateInfo();
}
function updateFavBtn(){ if (current) $('#btnFavNow').textContent = favs.has(current.url) ? '★' : '☆'; }

function updateInfo(){
  if (!current) return;
  $('#infoName').textContent = current.name;
  const cat = trGroup(current.group);
  $('#infoCat').textContent = cat;
  $('#infoCat2').textContent = cat;
  updateInfoEpg();
  $('#infoStatus').textContent = isPlaying ? 'Oynatılıyor' : 'Yayın hazır';
  $('#infoEngine').textContent = (window.Hls && Hls.isSupported()) ? 'HLS.js' : 'Tarayıcı (native HLS)';
  const box = $('#infoLogo'); box.innerHTML = '';
  if (current.logo){ const img = document.createElement('img'); img.src = current.logo; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.onerror = () => { box.textContent = initials(current.name); }; box.appendChild(img); }
  else box.textContent = initials(current.name);
}

function updateInfoEpg(){
  if (!current) return;
  const ni = epgNow(current);
  const nowEl = $('#infoNow'), nowTime = $('#infoNowTime'), nextEl = $('#infoNext'), nextTime = $('#infoNextTime');
  if (!nowEl) return;
  nowEl.textContent = ni ? ni.p.title : '—';
  nowTime.textContent = ni ? fmtRange(ni.p) : 'Bu kanal için program bilgisi yok';
  nextEl.textContent = ni && ni.next ? ni.next.title : '—';
  nextTime.textContent = ni && ni.next ? fmtRange(ni.next) : '';
}

/* ================= oynatma ================= */

function destroyHls(){
  if (hls){ try { hls.destroy(); } catch(e){} hls = null; }
  try {
    video.pause();
    if (video.getAttribute('src')){
      video.removeAttribute('src');
      video.load();
    }
  } catch(e){}
  try { delete video.dataset.native; } catch(e){}
}

function channelSources(ch){
  return [ch.url, ...(Array.isArray(ch.urls) ? ch.urls : [])]
    .filter((u, i, a) => typeof u === 'string' && u && a.indexOf(u) === i);
}

function playChannel(ch){
  current = ch;
  updateMeta();
  hlsLevels = [];
  sourceList = channelSources(ch);
  sourceIdx = 0;
  sourceTries = 0;
  $('#poster').classList.add('hidden');
  $('#pError').classList.add('hidden');
  buffering.classList.remove('hidden');
  overlay.classList.remove('idle');
  showControls();
  markActiveRows();
  attachSource(sourceList[0]);
  if (optHistory()){
    recent = [ch.url, ...recent.filter(u => u !== ch.url)];
    store.set('tv_recent', JSON.stringify(recent.slice(0, 30)));
  }
  if ('mediaSession' in navigator){
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: ch.name, artist: 'Tvizle • Canlı TV', artwork: ch.logo ? [{ src: ch.logo }] : [] }); } catch(e){}
  }
}

function tryNextSource(){
  if (!optProxy()) return false;
  if (sourceIdx + 1 >= sourceList.length) return false;
  sourceIdx++;
  sourceTries = 0;
  toast('Yedek kaynak deneniyor… (' + (sourceIdx + 1) + '/' + sourceList.length + ')');
  attachSource(sourceList[sourceIdx]);
  return true;
}

function retrySameSource(){
  if (!sourceList.length) return false;
  if (sourceTries >= 1) return false;
  sourceTries++;
  toast('Yayın yeniden deneniyor…');
  attachSource(sourceList[sourceIdx]);
  return true;
}

function attachSource(src){
  destroyHls();
  isPlaying = false; updatePlayUI();
  buffering.classList.remove('hidden');
  $('#pError').classList.add('hidden');
  $('#btnQuality').classList.add('hidden');
  if (!src){ failStream(); return; }

  if (window.Hls && Hls.isSupported()){
    let mediaRecovered = false;
    hls = new Hls({
      enableWorker: true, lowLatencyMode: false, backBufferLength: 30, maxBufferLength: 24,
      manifestLoadingTimeOut: 20000, manifestLoadingMaxRetry: 1,
      levelLoadingTimeOut: 20000, levelLoadingMaxRetry: 1,
      fragLoadingTimeOut: 30000, fragLoadingMaxRetry: 1
    });
    hls.loadSource(src);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      hlsLevels = hls.levels.map((l, i) => ({ i, h: l.height, bitrate: l.bitrate }));
      updateQualityLabel();
      $('#btnQuality').classList.remove('hidden');
      video.play().catch(() => {});
    });
    hls.on(Hls.Events.LEVEL_SWITCHED, updateQualityLabel);
    hls.on(Hls.Events.ERROR, (evt, data) => {
      if (!data.fatal) return;
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mediaRecovered){
        mediaRecovered = true;
        try { hls.recoverMediaError(); return; } catch(e){}
      }
      if (data.details === 'manifestIncompatibleCodecsError'){
        if (tryNextSource()) return;
        failStream('Bu tarayıcı yayının video biçimini (codec) desteklemiyor. Chrome, Edge veya Safari’nin güncel sürümünü kullanın.');
        return;
      }
      const isMedia = data.type === Hls.ErrorTypes.MEDIA_ERROR;
      if (isMedia && retrySameSource()) return;
      if (tryNextSource()) return;
      if (retrySameSource()) return;
      failStream();
    });
  } else if (video.canPlayType('application/vnd.apple.mpegurl')){
    video.dataset.native = '1';
    video.src = src;
    video.play().catch(() => {});
  } else {
    failStream('Bu tarayıcı canlı yayını desteklemiyor. Chrome, Edge veya Safari’nin güncel sürümünü kullanın.');
  }
}

function failStream(customMsg){
  isPlaying = false; updatePlayUI();
  buffering.classList.add('hidden');
  overlay.classList.remove('idle');
  $('#pErrorTitle').textContent = 'Yayın açılamadı';
  $('#pErrorMessage').textContent = customMsg || 'Kanal şu an yayında olmayabilir veya bölgenizde kısıtlı olabilir. Tekrar deneyin ya da sonraki kanala geçin.';
  $('#pError').classList.remove('hidden');
  updateInfo();
}

function togglePlay(){
  if (!current){ showPoster(); return; }
  if (!video.src && !hls){ playChannel(current); return; }
  if (video.paused) video.play().catch(() => failStream());
  else video.pause();
}

const svgIcon = name => '<svg class="ic"><use href="#i-' + name + '"/></svg>';
function updatePlayUI(){
  const icon = svgIcon(isPlaying ? 'pause' : 'play');
  $('#playIcon').innerHTML = icon;
  $('#playIconSmall').innerHTML = icon;
  $('#btnPlayBig').classList.toggle('playing', isPlaying);
  $('#btnPlayBig').setAttribute('aria-label', isPlaying ? 'Duraklat' : 'Oynat');
  updateInfo();
}

/* ================= kontroller ================= */
function showControls(){
  overlay.classList.remove('idle');
  clearTimeout(controlsTimer);
  if (isPlaying && $('#qualityMenu').classList.contains('hidden')){
    controlsTimer = setTimeout(() => { if (isPlaying) overlay.classList.add('idle'); }, 3400);
  }
}
function toggleControls(){
  if (overlay.classList.contains('idle')) showControls();
  else { overlay.classList.add('idle'); clearTimeout(controlsTimer); }
}

function toggleFullscreen(){
  if (document.fullscreenElement){ document.exitFullscreen(); return; }
  if (player.requestFullscreen) player.requestFullscreen().catch(() => {});
  else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  else toast('Tam ekran desteklenmiyor');
}
async function togglePip(){
  try {
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else if (video.requestPictureInPicture) await video.requestPictureInPicture();
    else toast('Bu cihazda resim içinde resim yok');
  } catch(e){ toast('PiP başlatılamadı'); }
}
function toggleMute(){ video.muted = !video.muted; }
function updateVolumeUI(){
  const muted = video.muted || video.volume === 0;
  $('#btnMute').innerHTML = svgIcon(muted ? 'mute' : 'volume');
  $('#volSlider').value = video.muted ? 0 : video.volume;
}

/* ================= kalite ================= */
function updateQualityLabel(){
  if (!hls || !hlsLevels.length){ $('#qualityLabel').textContent = 'Otomatik'; return; }
  if (hls.autoLevelEnabled || hls.currentLevel === -1){ $('#qualityLabel').textContent = 'Otomatik'; return; }
  const lvl = hlsLevels.find(l => l.i === hls.currentLevel);
  $('#qualityLabel').textContent = lvl ? (lvl.h ? lvl.h + 'p' : Math.round(lvl.bitrate / 1000) + 'k') : 'Otomatik';
}
function buildQualityMenu(){
  const list = $('#qualityList'); list.innerHTML = '';
  const auto = document.createElement('button');
  auto.className = 'qm-item' + (!hls || hls.autoLevelEnabled || hls.currentLevel === -1 ? ' active' : '');
  auto.innerHTML = '<span>Otomatik</span><small>Bağlantıya göre</small>';
  auto.onclick = () => { if (hls) hls.currentLevel = -1; updateQualityLabel(); buildQualityMenu(); $('#qualityMenu').classList.add('hidden'); showControls(); };
  list.appendChild(auto);
  [...hlsLevels].sort((a, b) => (b.h || 0) - (a.h || 0) || b.bitrate - a.bitrate).forEach(l => {
    const b = document.createElement('button');
    b.className = 'qm-item' + (hls && hls.currentLevel === l.i ? ' active' : '');
    b.innerHTML = '<span>' + (l.h ? l.h + 'p' : Math.round(l.bitrate / 1000) + 'k') + '</span><small>' + Math.round(l.bitrate / 1000) + ' kbps</small>';
    b.onclick = () => { if (hls) hls.currentLevel = l.i; updateQualityLabel(); buildQualityMenu(); $('#qualityMenu').classList.add('hidden'); showControls(); };
    list.appendChild(b);
  });
}

/* ================= olaylar ================= */
video.addEventListener('playing', () => {
  isPlaying = true; buffering.classList.add('hidden');
  $('#poster').classList.add('hidden'); $('#pError').classList.add('hidden');
  updatePlayUI(); showControls(); markActiveRows();
  if (!wakeLock && navigator.wakeLock){ navigator.wakeLock.request('screen').then(l => wakeLock = l).catch(() => {}); }
});
video.addEventListener('pause', () => {
  isPlaying = false; updatePlayUI(); markActiveRows(); clearTimeout(controlsTimer); overlay.classList.remove('idle');
  if (wakeLock){ try { wakeLock.release(); } catch(e){} wakeLock = null; }
});
video.addEventListener('waiting', () => { if (current) buffering.classList.remove('hidden'); });
video.addEventListener('canplay', () => buffering.classList.add('hidden'));
video.addEventListener('volumechange', updateVolumeUI);
video.addEventListener('error', () => {
  if (!current) return;
  if (!hls && !video.getAttribute('src')) return;
  if (retrySameSource()) return;
  if (tryNextSource()) return;
  failStream();
});
video.addEventListener('dblclick', toggleFullscreen);
video.addEventListener('click', () => { if (!isPlaying) togglePlay(); else toggleControls(); });

$('#pOverlay').addEventListener('click', e => {
  if (e.target.closest('button,input,.quality-menu')) return;
  toggleControls();
});
player.addEventListener('mousemove', showControls);
player.addEventListener('touchstart', showControls, { passive: true });

$('#posterPlay').onclick = () => { if (current) playChannel(current); else if (channels[0]) playChannel(channels[0]); };
$('#btnPlay').onclick = togglePlay;
$('#btnPlayBig').onclick = togglePlay;
$('#btnMute').onclick = toggleMute;
$('#volSlider').oninput = e => { video.volume = Number(e.target.value); video.muted = Number(e.target.value) === 0; };
$('#btnFullscreen').onclick = toggleFullscreen;
$('#btnPip').onclick = togglePip;
$('#btnClosePlayer').onclick = () => {
  destroyHls(); video.pause(); video.removeAttribute('src'); video.load(); sourceList = []; sourceIdx = 0;
  isPlaying = false; buffering.classList.add('hidden'); $('#pError').classList.add('hidden');
  updatePlayUI(); overlay.classList.add('idle'); showPoster(); render();
};
$('#btnFavNow').onclick = () => current && toggleFav(current);
$('#btnPrev').onclick = () => step(-1);
$('#btnNext').onclick = () => step(1);
$('#btnRetry').onclick = () => current && playChannel(current);
$('#btnErrorNext').onclick = () => step(1);

function step(dir){
  const base = getFiltered().length ? getFiltered() : channels;
  if (!base.length) return;
  const i = base.findIndex(c => current && c.url === current.url);
  playChannel(base[(i + dir + base.length) % base.length]);
}

$('#btnQuality').onclick = e => {
  e.stopPropagation();
  if (!hls || !hlsLevels.length){ toast('Bu yayın için kalite seçeneği yok'); return; }
  const menu = $('#qualityMenu');
  if (menu.classList.contains('hidden')){ buildQualityMenu(); menu.classList.remove('hidden'); clearTimeout(controlsTimer); }
  else menu.classList.add('hidden');
  showControls();
};

document.addEventListener('fullscreenchange', () => {
  const fs = !!document.fullscreenElement;
  $('#btnFullscreen').innerHTML = svgIcon(fs ? 'exit-full' : 'full');
  $('#btnFullscreen').setAttribute('aria-label', fs ? 'Tam ekrandan çık' : 'Tam ekran');
});
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.code === 'Space'){ e.preventDefault(); togglePlay(); }
  else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
  else if (e.key === 'm' || e.key === 'M') toggleMute();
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
  guideCh = current || channels[0] || null;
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
$('#clearData').onclick = () => { favs.clear(); recent = []; store.set('tv_favs', '[]'); store.set('tv_recent', '[]'); render(); updateFavBtn(); toast('Favoriler ve geçmiş temizlendi'); };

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
  if (document.visibilityState === 'visible' && isPlaying && !wakeLock && navigator.wakeLock){
    navigator.wakeLock.request('screen').then(l => wakeLock = l).catch(() => {});
  }
});

/* ================= başlat ================= */
if (new URLSearchParams(location.search).get('fav') === '1') activeCat = 'Favoriler';
updateVolumeUI();
updatePlayUI();
loadChannels(false).then(initEpg).catch(() => initEpg());
setInterval(refreshEpgRows, 60000);
