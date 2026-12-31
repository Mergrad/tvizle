'use strict';
/* ================= yardımcılar ================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v === null ? d : v; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch(e){} },
  del(k){ try { localStorage.removeItem(k); } catch(e){} }
};
const GROUP_TR = {News:'Haber',Sports:'Spor',General:'Genel',Entertainment:'Eğlence',Kids:'Çocuk',Animation:'Çocuk',Music:'Müzik',Documentary:'Belgesel',Series:'Dizi',Business:'Ekonomi',Religious:'Dini',Culture:'Kültür',Education:'Eğitim',Outdoor:'Doğa',Lifestyle:'Yaşam',Undefined:'Genel',Movie:'Film',Movies:'Film',Comedy:'Komedi',Travel:'Gezi'};
const TV_GROUP_ORDER = ['Haber','Belgesel','Dini','Genel','Çocuk','Eğitim','Kültür','Spor','Eğlence','Müzik','Film','Dizi','Ekonomi','Yaşam','Yerel','Komedi','Gezi'];
const RADIO_GROUP_ORDER = ['TRT','Pop','Haber','Arabesk','Türkü','Nostalji','Dini','Spor','Rock & Yabancı'];
const GROUP_COLORS = {
  'Genel':'#e50914','Haber':'#3b82f6','Spor':'#22c55e','Eğlence':'#a855f7','Çocuk':'#38bdf8','Müzik':'#ec4899',
  'Belgesel':'#14b8a6','Dizi':'#f97316','Ekonomi':'#f5b301','Dini':'#10b981','Kültür':'#8b5cf6','Eğitim':'#06b6d4',
  'Yaşam':'#84cc16','Film':'#ef4444','Yerel':'#64748b','Komedi':'#facc15','Gezi':'#2dd4bf',
  'TRT':'#e50914','Pop':'#ec4899','Arabesk':'#f59e0b','Türkü':'#84cc16','Nostalji':'#a78bfa','Rock & Yabancı':'#6366f1'
};
const GROUP_EMOJI = {'Genel':'📺','Haber':'📰','Spor':'⚽','Eğlence':'🎭','Çocuk':'🧒','Müzik':'🎵','Belgesel':'🌍','Dizi':'🎬','Ekonomi':'📈','Dini':'🕌','Kültür':'🎨','Eğitim':'🎓','Yaşam':'🌿','Film':'🎞','Yerel':'🏙','Komedi':'😂','Gezi':'🧳','TRT':'📻','Pop':'🎤','Arabesk':'🎻','Türkü':'🪕','Nostalji':'💿','Rock & Yabancı':'🎸'};
const GROUP_PALETTE = ['#e50914','#3b82f6','#22c55e','#a855f7','#38bdf8','#ec4899','#14b8a6','#f97316','#f5b301','#10b981','#8b5cf6','#06b6d4','#84cc16','#ef4444','#64748b','#facc15'];
const groupColor = g => GROUP_COLORS[g] || GROUP_PALETTE[[...String(g)].reduce((h, c) => h + c.charCodeAt(0), 0) % GROUP_PALETTE.length];
const groupEmoji = g => GROUP_EMOJI[g] || '🏷️';
const trGroup = g => GROUP_TR[(g || '').split(';')[0].trim()] || (g || 'Genel').split(';')[0].trim() || 'Genel';
const svgIcon = name => '<svg class="ic"><use href="#i-' + name + '"/></svg>';
function initials(name){
  return name.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'TV';
}

/* ================= durum ================= */
let media = 'tv';
let channels = [], radios = [];
const favStores = { tv:new Set(), radio:new Set() };
const recentStores = { tv:[], radio:[] };
function loadPersisted(){
  [['tv','tv_favs','tv_recent'],['radio','tv_radio_favs','tv_radio_recent']].forEach(([m,fk,rk]) => {
    try { favStores[m] = new Set(JSON.parse(store.get(fk, '[]'))); } catch(e){ favStores[m] = new Set(); }
    try { const r = JSON.parse(store.get(rk, '[]')); recentStores[m] = Array.isArray(r) ? r : []; } catch(e){ recentStores[m] = []; }
  });
}
loadPersisted();
const favSet = m => favStores[m || media];
const recentArr = m => recentStores[m || media];
const persistFavs = m => { m = m || media; store.set(m === 'radio' ? 'tv_radio_favs' : 'tv_favs', JSON.stringify([...favStores[m]])); };
const persistRecent = m => store.set(m === 'radio' ? 'tv_radio_recent' : 'tv_recent', JSON.stringify(recentStores[m].slice(0, 40)));

let activeCat = 'Tümü';
let query = '';
let sortMode = store.get('tv_sort', 'default');
let grouped = store.get('tv_grouped', '1') !== '0';
let collapsed = new Set();
try { collapsed = new Set(JSON.parse(store.get('tv_collapsed', '[]'))); } catch(e){ collapsed = new Set(); }
const persistCollapsed = () => store.set('tv_collapsed', JSON.stringify([...collapsed]));
let groupOverrides = { tv:{}, radio:{} };
try { const go = JSON.parse(store.get('tv_group_overrides', '{}')); if (go && typeof go === 'object'){ if (go.tv && typeof go.tv === 'object') groupOverrides.tv = go.tv; if (go.radio && typeof go.radio === 'object') groupOverrides.radio = go.radio; } } catch(e){}
const persistGroupOverrides = () => store.set('tv_group_overrides', JSON.stringify(groupOverrides));
let manualOrder = { tv: {}, radio: {} };
try { const mo = JSON.parse(store.get('tv_manual_order', '{}')); if (mo && typeof mo === 'object'){ if (mo.tv && typeof mo.tv === 'object') manualOrder.tv = mo.tv; if (mo.radio && typeof mo.radio === 'object') manualOrder.radio = mo.radio; } } catch(e){}
const persistManualOrder = () => store.set('tv_manual_order', JSON.stringify(manualOrder));
function applyManualOrder(list){
  if ((sortMode !== 'default' && sortMode !== 'manual') || !list.length) return list;
  const mo = manualOrder[media] || {};
  const groupsSeen = [];
  const byG = new Map();
  list.forEach(ch => {
    const g = effGroup(ch);
    if (!byG.has(g)){ byG.set(g, []); groupsSeen.push(g); }
    byG.get(g).push(ch);
  });
  const out = [];
  groupsSeen.forEach(g => {
    const arr = byG.get(g);
    const ord = mo[g];
    if (Array.isArray(ord) && ord.length){
      const rank = new Map(ord.map((u, i) => [u, i]));
      arr.sort((a, b) => ((rank.has(a.url) ? rank.get(a.url) : 9999) - (rank.has(b.url) ? rank.get(b.url) : 9999)));
    }
    out.push(...arr);
  });
  return out;
}
let orderEdit = false;
function setSortMode(on){
  orderEdit = !!on;
  document.body.classList.toggle('sort-mode', orderEdit);
  const sm = $('#btnSortMode');
  if (sm){ sm.classList.toggle('active-sort', orderEdit); sm.title = orderEdit ? 'Sıralama modu açık - Kaydet veya İptal kullanın' : 'Kanal sıralama modu (sürükle / taşı)'; }
  const ensureBtn = (id, title, html, cls, handler) => {
    let b = document.getElementById(id);
    if(!b){
      b = document.createElement('button');
      b.id = id; b.type='button'; b.className = 'mini-btn icon-only list-tool-action ' + (cls||'');
      b.title = title; b.setAttribute('aria-label', title); b.innerHTML = html;
      b.onclick = handler;
      const host = document.querySelector('.panel-top-icons') || document.querySelector('#gridPanel .panel-head') || document.querySelector('#gridPanel');
      if(host) host.appendChild(b);
    }
    b.classList.toggle('hidden', !orderEdit);
    b.style.display = orderEdit ? '' : 'none';
    return b;
  };
  ensureBtn('btnSaveOrder','Sıralamayı kaydet','<svg class="ic"><use href="#i-save"/></svg>','', saveManualOrder);
  ensureBtn('btnCancelOrder','Sıralamayı iptal et','<svg class="ic"><use href="#i-close"/></svg>','', ()=>{ setSortMode(false); render(); toast('Sıralama değişiklikleri iptal edildi'); });
  ensureBtn('btnResetOrder','Manuel sıralamayı sıfırla','<svg class="ic"><use href="#i-retry"/></svg>','', ()=>{ manualOrder[media]={}; persistManualOrder(); setSortMode(false); render(); toast('Manuel sıralama sıfırlandı'); });
}
function moveCardInDom(card, dir){
  const sib = dir < 0 ? card.previousElementSibling : card.nextElementSibling;
  if (!sib || !sib.classList.contains('ch-card')) return;
  const parent = card.parentNode;
  if (dir < 0) parent.insertBefore(card, sib); else parent.insertBefore(sib, card);
}
function saveManualOrder(){
  const byGroup = {};
  const secs = $$('.group');
  if (secs.length && isGroupedView()){
    secs.forEach(sec => {
      byGroup[sec.dataset.group] = [...sec.querySelectorAll('.ch-card')].map(c => c.dataset.key);
    });
  } else {
    $$('#tileGrid .ch-card').forEach(c => {
      const g = c.dataset.group || 'Genel';
      (byGroup[g] = byGroup[g] || []).push(c.dataset.key);
    });
  }
  manualOrder[media] = byGroup;
  persistManualOrder();
  setSortMode(false);
  render();
  toast('💾 Sıralama kaydedildi (ana sıralama)');
}
$('#btnSortMode').onclick = () => setSortMode(!orderEdit);
$('#btnSaveOrder').onclick = saveManualOrder;
$('#btnCancelOrder').onclick = () => { setSortMode(false); render(); toast('Sıralama değişiklikleri iptal edildi'); };
$('#btnResetOrder').onclick = () => { manualOrder[media] = {}; persistManualOrder(); setSortMode(false); render(); toast('Manuel sıralama sıfırlandı'); };
$('#btnResetGroups').onclick = () => {
  groupOverrides[media] = {};
  manualOrder[media] = {};
  customGroupOrder[media] = [];
  customGroups[media] = [];
  persistGroupOverrides(); persistManualOrder(); persistGroupOrder(); persistCustomGroups();
  buildChips(); render();
  toast('↩ Grup ve kanal düzenlemeleri orijinale döndü');
};
let customGroupOrder = { tv: [], radio: [] };
try { const co = JSON.parse(store.get('tv_group_order', '{}')); if (co && typeof co === 'object'){ if (Array.isArray(co.tv)) customGroupOrder.tv = co.tv.filter(g => typeof g === 'string'); if (Array.isArray(co.radio)) customGroupOrder.radio = co.radio.filter(g => typeof g === 'string'); } } catch(e){}
const persistGroupOrder = () => store.set('tv_group_order', JSON.stringify(customGroupOrder));
function orderedGroups(present, m){
  const mm = m || media;
  const base = mm === 'radio' ? RADIO_GROUP_ORDER : TV_GROUP_ORDER;
  const out = [];
  (customGroupOrder[mm] || []).forEach(g => { if (present.includes(g) && !out.includes(g)) out.push(g); });
  base.forEach(g => { if (present.includes(g) && !out.includes(g)) out.push(g); });
  present.forEach(g => { if (!out.includes(g)) out.push(g); });
  return out;
}
function moveGroupOrder(m, g, dir){
  const present = [...new Set(getAll(m).map(c => effGroup(c)).concat(customGroups[m] || []))];
  const ord = orderedGroups(present, m);
  const i = ord.indexOf(g);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ord.length) return;
  [ord[i], ord[j]] = [ord[j], ord[i]];
  customGroupOrder[m] = ord;
  persistGroupOrder();
}
function groupOrderIndexMap(m){
  const present = [...new Set(getAll(m).map(c => effGroup(c)))];
  const ord = orderedGroups(present, m);
  const map = new Map(ord.map((g, i) => [g, i]));
  return g => (map.has(g) ? map.get(g) : 99);
}
let hiddenStores = { tv:new Set(), radio:new Set() };
try { hiddenStores.tv = new Set(JSON.parse(store.get('tv_hidden_tv', '[]'))); } catch(e){}
try { hiddenStores.radio = new Set(JSON.parse(store.get('tv_hidden_radio', '[]'))); } catch(e){}
const hiddenSet = m => hiddenStores[m || media];
const persistHidden = m => { m = m || media; store.set(m === 'radio' ? 'tv_hidden_radio' : 'tv_hidden_tv', JSON.stringify([...hiddenStores[m]])); };
let hiddenLocked = store.get('tv_hidden_locked', '0') === '1';
let watchStats = { tv:{}, radio:{} };
try { const ws = JSON.parse(store.get('tv_stats_v1', '{}')); if (ws && typeof ws === 'object'){ if (ws.tv && typeof ws.tv === 'object') watchStats.tv = ws.tv; if (ws.radio && typeof ws.radio === 'object') watchStats.radio = ws.radio; } } catch(e){}
const persistStats = () => { try { store.set('tv_stats_v1', JSON.stringify(watchStats)); } catch(e){} };
function fmtDur(sec){
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = n => String(n).padStart(2, '0');
  return h > 0 ? h + ':' + p(m) + ':' + p(s) : p(m) + ':' + p(s);
}
let watchLog = [];
try { const wl = JSON.parse(store.get('tv_watch_log', '[]')); if (Array.isArray(wl)) watchLog = wl.filter(e => e && e.u && e.d > 0); } catch(e){ watchLog = []; }
const persistWatchLog = () => { try { store.set('tv_watch_log', JSON.stringify(watchLog.slice(0, 600))); } catch(e){} };
const segments = {};
function segOpen(key, ch){
  if (!ch) return;
  segClose(key);
  segments[key] = { url: ch.url, name: ch.name, media: ch.media || (key === 'bg' ? 'radio' : 'tv'), group: effGroup(ch), start: Date.now(), sec: 0 };
}
function segClose(key, expectUrl){
  const s = segments[key];
  if (!s) return;
  delete segments[key];
  if (expectUrl && s.url !== expectUrl) return;
  if (s.sec >= 5){
    const prev = watchLog[0];
    if (prev && prev.u === s.url && prev.m === s.media && (s.start - (prev.t + prev.d * 1000)) < 120000){
      prev.d += s.sec;
      prev.t = Math.min(prev.t, s.start);
    } else {
      watchLog.unshift({ t: s.start, d: s.sec, u: s.url, n: s.name, m: s.media, g: s.group });
      if (watchLog.length > 600) watchLog.length = 600;
    }
    persistWatchLog();
  }
}
function segCloseAll(){ Object.keys(segments).forEach(k => segClose(k)); }
function statAdd(m, url){ const o = watchStats[m]; if (!o[url]) o[url] = { s: 0 }; o[url].s++; }
function watchSecOf(ch){ if (!ch) return 0; const o = watchStats[ch.media || media]; return (o && o[ch.url] && o[ch.url].s) || 0; }
function totalWatchSec(){ let t = 0; ['tv','radio'].forEach(m => Object.values(watchStats[m]).forEach(o => { t += o.s || 0; })); return t; }
let statTickN = 0;
function statTick(){
  let changed = false;
  slots.forEach(s => { if (s.playing && s.item){ statAdd('tv', s.item.url); changed = true; s.watchSec = (s.watchSec || 0) + 1; if (segments[s.idx]) segments[s.idx].sec++; } });
  if (bg.playing && bg.item){ statAdd('radio', bg.item.url); changed = true; if (segments.bg) segments.bg.sec++; }
  if (!changed) return;
  updateStatsBar();
  if (++statTickN % 5 === 0) persistStats();
}
function updateStatsBar(){
  const totalEl = $('#statTotal');
  if (!totalEl) return;
  totalEl.textContent = fmtDur(totalWatchSec());
  const s = slots[activeSlot];
  const nameEl = $('#statSlotName'), timeEl = $('#statSlotTime');
  if (s && s.item){ nameEl.textContent = 'E' + (s.idx + 1) + ' · ' + s.item.name; timeEl.textContent = fmtDur(watchSecOf(s.item)); }
  else { nameEl.textContent = '—'; timeEl.textContent = '00:00'; }
  let top = null;
  ['tv','radio'].forEach(m => Object.entries(watchStats[m]).forEach(([u, o]) => {
    if (!top || (o.s || 0) > top.s){ const it = getAll(m).find(c => c.url === u); top = { s: o.s || 0, name: it ? it.name : 'Bilinmiyor' }; }
  }));
  $('#statTop').textContent = (top && top.s > 0) ? (top.name + ' ' + fmtDur(top.s)) : '—';
  $$('.card-watch').forEach(el => {
    const fake = { url: el.dataset.url, media: el.dataset.media };
    const sec = watchSecOf(fake);
    el.textContent = sec > 0 ? '⏱ ' + fmtDur(sec) : '';
    el.classList.toggle('hidden', !sec);
  });
}
function effGroup(ch){
  if (!ch) return 'Genel';
  const m = ch.media || media;
  const ov = groupOverrides[m] && groupOverrides[m][ch.url];
  return ov || trGroup(ch.group);
}

let lastTv = null;
let infoCh = null;
let wakeLock = null;
let sleepTimer = null;
const optProxy = () => store.get('tv_proxy', '1') !== '0';
const optHistory = () => store.get('tv_history', '1') !== '0';
const getAll = m => (m || media) === 'radio' ? radios : channels;
const isRadioItem = ch => !!ch && ch.media === 'radio';
const groupOrder = () => media === 'radio' ? RADIO_GROUP_ORDER : TV_GROUP_ORDER;
function channelSources(ch){
  return [ch.url, ...(Array.isArray(ch.urls) ? ch.urls : [])]
    .filter((u, i, a) => typeof u === 'string' && u && a.indexOf(u) === i);
}
const isHlsSrc = src => /\.m3u8(\?|$)/i.test(src || '') || /\.smil(\/|$|\?)/i.test(src || '');

/* ================= veri yükleme ================= */
function embeddedChannels(){ return Array.isArray(window.TV_CHANNELS_DATA) ? window.TV_CHANNELS_DATA : []; }
function embeddedRadios(){ return Array.isArray(window.TV_RADIOS_DATA) ? window.TV_RADIOS_DATA : []; }
function tagMedia(list, m){ return list.map(c => ({ ...c, media:m, logo: (c.logo && c.logo !== 'null') ? c.logo : '' })); }

function parseM3U(text){
  const out = [], seen = new Set(); let cur = null;
  for (const raw of text.split(/\r?\n/)){
    const line = raw.trim();
    if (line.startsWith('#EXTINF')){
      const logo = (line.match(/tvg-logo="([^"]*)"/) || [])[1] || '';
      const grp = (line.match(/group-title="([^"]*)"/) || [])[1] || 'Genel';
      const tvgid = (line.match(/tvg-id="([^"]*)"/) || [])[1] || '';
      const name = (line.slice(line.lastIndexOf(',') + 1) || 'Kanal').trim();
      cur = { name, logo, group: grp, id: tvgid || null };
    } else if (line && !line.startsWith('#') && cur){
      if (!seen.has(line)){ seen.add(line); out.push({ ...cur, url: line, urls:[line] }); }
      cur = null;
    }
  }
  return out;
}

async function loadChannels(force){
  const emb = embeddedChannels();
  const custom = store.get('tv_custom_m3u', '');
  if (!channels.length && emb.length && !custom){
    channels = tagMedia(emb, 'tv');
    if (!lastTv) lastTv = channels[0] || null;
    if (media === 'tv'){ buildChips(); render(); }
  }
  try {
    let list;
    if (custom){
      const res = await fetch(custom, { cache: force ? 'no-store' : 'default' });
      if (!res.ok) throw new Error('Liste açılamadı');
      list = parseM3U(await res.text());
      if (!list.length) throw new Error('Listede kanal bulunamadı');
      try { store.set('tv_custom_cache', JSON.stringify(list)); } catch(e){}
    } else {
      const res = await fetch('channels.json', { cache: force ? 'no-store' : 'default' });
      if (!res.ok) throw new Error('channels.json bulunamadı');
      list = await res.json();
    }
    channels = tagMedia(list.filter(c => c && c.url && c.name), 'tv');
    if (!channels.length) throw new Error('Liste boş');
  } catch(e){
    const cached = store.get('tv_custom_cache', '');
    if (cached){ try { channels = tagMedia(JSON.parse(cached), 'tv'); toast('İnternet yok, kayıtlı liste açılıyor'); } catch(err){} }
    else if (emb.length){ channels = tagMedia(emb, 'tv'); if (custom) toast('Kendi listeniz yüklenemedi, varsayılan liste kullanılıyor'); }
    if (!channels.length) toast('Kanal listesi yüklenemedi: ' + e.message);
  }
  if (!lastTv && channels.length) lastTv = channels[0];
  mergeUserAdded('tv');
  updateCounts();
  if (media === 'tv'){ buildChips(); render(); }
  updateLoading();
}

async function loadRadios(force){
  const emb = embeddedRadios();
  if (!radios.length && emb.length){
    radios = tagMedia(emb, 'radio');
    if (media === 'radio'){ buildChips(); render(); }
  }
  try {
    const res = await fetch('radios.json', { cache: force ? 'no-store' : 'default' });
    if (!res.ok) throw new Error('radios.json bulunamadı');
    const list = await res.json();
    radios = tagMedia(list.filter(c => c && c.url && c.name), 'radio');
    if (!radios.length) throw new Error('Liste boş');
  } catch(e){
    if (emb.length) radios = tagMedia(emb, 'radio');
    else if (!radios.length && media === 'radio') toast('Radyo listesi yüklenemedi');
  }
  mergeUserAdded('radio');
  updateCounts();
  if (media === 'radio'){ buildChips(); render(); }
  updateLoading();
  updateRadioStage();
}

function updateLoading(){
  const h = $('#loadingState');
  if (h) h.classList.toggle('hidden', getAll().length > 0);
}
function updateCounts(){
  const tc = $('#tvCount'), rc = $('#radioCount');
  if (tc) tc.textContent = channels.length;
  if (rc) rc.textContent = radios.length;
  const fc = $('#footerCounts');
  if (fc && channels.length) fc.textContent = channels.length + ' TV kanalı • ' + radios.length + ' radyo • Kanallar halka açık listelerden alınır; üçüncü taraflara aittir, zamanla değişebilir. Favoriler bu cihazda saklanır.';
  const di = $('#dataInfoTxt');
  if (di) di.textContent = 'Veri: ' + channels.length + ' TV kanalı (iptv-org), ' + radios.length + ' radyo (Radio Browser, HTTPS doğrulanmış).';
}

/* ================= EPG ================= */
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
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-])(\d{2})(\d{2}))?$/.test(String(v || '').trim())
    ? /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-])(\d{2})(\d{2}))?$/.exec(String(v || '').trim()) : null;
  if (!m) return 0;
  const off = m[7] ? m[7] + m[8] + ':' + m[9] : '+00:00';
  const d = Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + m[6] + off);
  return isNaN(d) ? 0 : d;
}
const EPG_URL = 'https://raw.githubusercontent.com/mammadow/az-tr-iptv/main/dist/epg.xml.gz';
const EPG_CACHE_KEY = 'tv_epg_v3';
const EPG_TTL = 6 * 60 * 60 * 1000;
let epg = null, epgFetching = null;
function applyEpg(rows, stamp){
  const byId = new Map(), byName = new Map();
  rows.forEach(r => {
    const list = (r.p || []).map(x => ({ s: x[0], e: x[1], title: x[2] || 'Program', desc: x[3] || '' })).sort((a, b) => a.s - b.s);
    if (!list.length) return;
    byId.set(String(r.id || '').toLowerCase(), list);
    (r.n || []).forEach(n => { epgAliases(n).forEach(k => { if (!byName.has(k)) byName.set(k, list); }); });
  });
  epg = { byId, byName, updated: stamp || Date.now() };
  refreshEpgRows();
  if (!$('#guidePanel').classList.contains('hidden')) renderGuide();
  if (infoCh && !$('#infoSheet').classList.contains('hidden')) updateInfoSheet(infoCh);
}
function readEpgCache(){
  try { const v = JSON.parse(localStorage.getItem(EPG_CACHE_KEY) || 'null'); return v && Array.isArray(v.rows) && v.rows.length ? v : null; } catch(e){ return null; }
}
async function initEpg(){
  const c = readEpgCache();
  if (c){
    applyEpg(c.rows, c.t);
    if (Date.now() - c.t < EPG_TTL) return;
  }
  setTimeout(fetchEpg, 150);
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
  const now = Date.now(), from = now - 49 * 3600e3, to = now + 72 * 3600e3;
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
    try { w = new Worker('epg-worker.js'); } catch(e){ finish(reject, e); return; }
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
      try { localStorage.setItem(EPG_CACHE_KEY, JSON.stringify({ t: Date.now(), rows })); } catch(e){}
    } catch(e){
      console.warn('EPG yüklenemedi:', e.message);
    } finally { epgFetching = null; }
  })();
  return epgFetching;
}
const EPG_ID_ALIAS = { 'now.tr':'nowtv.tr', 'a2tv.tr':'a2.tr', 'krt.tr':'krttv.tr' };
function epgLookup(ch){
  if (!epg || !ch || isRadioItem(ch)) return null;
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
function refreshEpgRows(){
  if (!epg) return;
  const map = new Map(channels.map(c => [c.url, c]));
  $$('.ch-card[data-media="tv"]').forEach(card => {
    const ch = map.get(card.dataset.key); if (!ch) return;
    const ni = epgNow(ch);
    const nowEl = card.querySelector('[data-role="cardnow"]');
    if (nowEl) nowEl.textContent = ni ? ni.p.title : '';
  });
  slots.forEach(s => { if (s.item && !isRadioItem(s.item)) updateTileSub(s); });
}

/* ================= ortak medya bağlama ================= */
function attachMedia(video, src, handlers){
  handlers = handlers || {};
  let hls = null, recovered = false;
  const playIt = () => {
    const p = video.play();
    if (p && p.catch) p.catch(err => { if (handlers.onPlayBlocked) handlers.onPlayBlocked(err); });
  };
  const fail = data => { if (handlers.onFatal) handlers.onFatal(data || {}); };
  if (!src){ fail({ empty:true }); return null; }
  if (isHlsSrc(src) && window.Hls && Hls.isSupported()){
    hls = new Hls({
      enableWorker: true, lowLatencyMode: false, backBufferLength: 30, maxBufferLength: 24,
      manifestLoadingTimeOut: 20000, manifestLoadingMaxRetry: 1,
      levelLoadingTimeOut: 20000, levelLoadingMaxRetry: 1,
      fragLoadingTimeOut: 30000, fragLoadingMaxRetry: 1
    });
    hls.loadSource(src);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, () => { if (handlers.onManifest) handlers.onManifest(hls); playIt(); });
    hls.on(Hls.Events.LEVEL_SWITCHED, () => { if (handlers.onLevelSwitch) handlers.onLevelSwitch(hls); });
    hls.on(Hls.Events.ERROR, (evt, data) => {
      if (!data.fatal) return;
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered){
        recovered = true;
        try { hls.recoverMediaError(); return; } catch(e){}
      }
      fail(data);
    });
  } else if (isHlsSrc(src) && video.canPlayType('application/vnd.apple.mpegurl')){
    video.src = src; playIt();
  } else if (!isHlsSrc(src)){
    video.src = src; playIt();
  } else {
    fail({ unsupported:true });
  }
  return hls;
}
function updateWakeLock(){
  const anyPlaying = slots.some(s => s.playing) || bg.playing;
  if (anyPlaying && !wakeLock && navigator.wakeLock){
    navigator.wakeLock.request('screen').then(l => { wakeLock = l; l.addEventListener && l.addEventListener('release', () => { wakeLock = null; }); }).catch(() => {});
  } else if (!anyPlaying && wakeLock){
    try { wakeLock.release(); } catch(e){} wakeLock = null;
  }
}

/* ================= TV ekranları (slotlar) ================= */
const stageEl = $('#stage');
let layout = '1';
if (!['1','2','3','4','6','6wide','6focus','focus'].includes(layout)) layout = '1';
let activeSlot = 0;
const slots = [];

function visibleSlotsFor(l){
  if (l === '1') return [0];
  if (l === '2') return [0, 1];
  if (l === '3') return [0, 1, 2];
  if (String(l).startsWith('6')) return [0, 1, 2, 3, 4, 5];
  return [0, 1, 2, 3];
}
function tileHTML(i){
  return '<video playsinline preload="none"></video>' +
  '<div class="tile-empty"><div class="te-logo">TV</div><div class="te-name">Kanal se?ilmedi</div><div class="te-sub">Listeden veya ?zgaradan kanal se?in</div><button class="te-play" data-act="play" aria-label="Oynat">' + svgIcon('play') + '</button></div>' +
  '<div class="tile-buffer hidden"><span class="spinner"></span></div>' +
  '<div class="tile-error hidden"><div class="te-t">??</div><p class="te-msg">Yayın açılamadı.</p><div class="row center"><button class="btn btn-primary" data-act="retry">' + svgIcon('retry') + ' Tekrar dene</button><button class="btn btn-outline" data-act="next">Sonraki kanal</button></div></div>' +
  '<div class="tile-seekhint"></div>' +
  '<div class="tile-controls tile-top">' +
    '<div class="tile-top-left">' +
      '<span class="tile-slot-tag">E' + (i + 1) + '</span>' +
      '<span class="live-badge" title="CANLI"><span class="live-dot"></span></span>' +

      '<div class="tile-logo logo-box hidden"></div><div class="tile-titlewrap"><div class="tile-name">-</div><div class="tile-sub"></div></div>' +
    '</div>' +
    '<div class="tile-top-right ctl-view">' +
      '<button class="tile-btn drag-handle" data-act="drag" title="Sürükleyerek ekranları değiştir" aria-label="Ekranı sürükle">' + svgIcon('move') + '</button>' +
      '<button class="tile-btn" data-act="full" aria-label="Tam ekran" title="Tam ekran">' + svgIcon('full') + '</button>' +
      '<button class="tile-btn speed-btn" data-act="speed" title="Oynatma hızı" aria-label="Oynatma hızı"><span class="speed-label">1x</span></button>' +
      '<button class="tile-btn" data-act="close" title="Ekranı boşalt" aria-label="Ekranı boşalt">' + svgIcon('close') + '</button>' +
    '</div>' +
  '</div>' +
  '<div class="tile-float tile-bottom-left ctl-group ctl-audio">' +
    '<button class="tile-btn mute" data-act="mute" aria-label="Sesi a?/kapat"><span class="mute-ic">' + svgIcon('mute') + '</span></button>' +
    '<input class="vol" type="range" min="0" max="1" step="0.05" value="0.4" aria-label="Ekran sesi">' +
  '</div>' +
  '<div class="tile-float tile-bottom-right ctl-group ctl-play">' +
    '<button class="tile-btn" data-act="prev" aria-label="?nceki kanal">' + svgIcon('chev-l') + '</button>' +
    '<button class="tile-btn playbtn" data-act="play" aria-label="Oynat / Duraklat"><span class="play-ic">' + svgIcon('play') + '</span></button>' +
    '<button class="tile-btn" data-act="next" aria-label="Sonraki kanal">' + svgIcon('chev-r') + '</button>' +
    '<button class="tile-btn qual hidden" data-act="quality" aria-label="Kalite">' + svgIcon('sliders') + ' <span class="q-label">Otomatik</span></button>' +
    '<button class="tile-btn pipbtn hidden" data-act="pip" aria-label="Resim içinde resim">' + svgIcon('pip') + '</button>' +
    '<button class="tile-btn fav hidden-ctl" data-act="fav" title="Favori" aria-label="Favori" tabindex="-1">?</button>' +
  '</div>' +
  '<div class="tile-progress" title="?leri/geri sar">' +
    '<div class="tp-time"><span class="tp-cur">00:00</span><span class="tp-sep">/</span><span class="tp-dur">--:--</span></div>' +
    '<div class="tp-bar"><div class="tp-track"></div><div class="tp-fill"></div></div>' +
  '<div class="tp-end">--:--</div>' +
  '</div>' +
  '<div class="quality-menu hidden"><div class="qm-head">Yayın Kalitesi</div><div class="qm-list"></div></div>';
}
function createTiles(){
  stageEl.innerHTML = '';
  for (let i = 0; i < 6; i++){
    const el = document.createElement('div');
    el.className = 'tile overlay-managed';
    el.dataset.slot = i;
    el.innerHTML = tileHTML(i);
    stageEl.appendChild(el);
    const slot = {
      idx: i, el,
      video: el.querySelector('video'),
      emptyEl: el.querySelector('.tile-empty'),
      bufferEl: el.querySelector('.tile-buffer'),
      errorEl: el.querySelector('.tile-error'),
      errorMsg: el.querySelector('.te-msg'),
      logoEl: el.querySelector('.tile-logo'),
      nameEl: el.querySelector('.tile-name'),
      subEl: el.querySelector('.tile-sub'),
      favBtn: el.querySelector('.fav'),
      playIc: el.querySelector('.play-ic'),
      muteBtn: el.querySelector('.mute'),
      muteIc: el.querySelector('.mute-ic'),
      vol: el.querySelector('.vol'),
      qualBtn: el.querySelector('.qual'),
      qLabel: el.querySelector('.q-label'),
      pipBtn: el.querySelector('.pipbtn'),
      qualMenu: el.querySelector('.quality-menu'),
      qList: el.querySelector('.qm-list'),
      timeEl: el.querySelector('.tp-time'),
      timeCurEl: el.querySelector('.tp-cur'),
      timeDurEl: el.querySelector('.tp-dur'),
      seekHintEl: el.querySelector('.tile-seekhint'),
      progressEl: el.querySelector('.tile-progress'),
      progBar: el.querySelector('.tp-bar'),
      progFill: el.querySelector('.tp-fill'),
      progEnd: el.querySelector('.tp-end'),
      hintT: null, scrubbing: false,
      speedLabel: el.querySelector('.speed-label'),
      item: null, hls: null, levels: [],
      srcList: [], srcIdx: 0, tries: 0,
      playing: false, started: false, wantPlay: false, suspending: false,
      muted: i !== 0, volume: 0.4, timer: null, watchSec: 0, locked: false, seekStreak: null, seekStreak: null, brightness: 1,
    };
    slots[i] = slot;
    slot.video.addEventListener('playing', () => {
      slot.playing = true; slot.wantPlay = true; slot._autoSkip = 0;
      if (slot.item && !segments[slot.idx]) segOpen(slot.idx, slot.item);
      clearTimeout(slot.timer);
      slot.bufferEl.classList.add('hidden');
      slot.errorEl.classList.add('hidden');
      slot.emptyEl.classList.add('hidden');
      updateSlotUI(slot); refreshInuse(); updateWakeLock();
    });
    slot.video.addEventListener('pause', () => {
      const was = slot.playing;
      slot.playing = false;
      if (!slot.suspending && slot.started) slot.wantPlay = false;
      segClose(slot.idx, slot.item && slot.item.url);
      updateSlotUI(slot); refreshInuse(); updateWakeLock();
      if (was && slot.item && !slot.suspending) { /* duraklatıldı */ }
    });
    slot.video.addEventListener('waiting', () => { if (slot.item && slot.started) slot.bufferEl.classList.remove('hidden'); });
    slot.video.addEventListener('canplay', () => { slot.bufferEl.classList.add('hidden'); clearTimeout(slot.timer); });
    slot.video.addEventListener('error', () => {
      if (slot.hls) return;
      if (!slot.video.getAttribute('src')) return;
      slotFatal(slot, {});
    });
    slot.video.addEventListener('timeupdate', () => { if (!slot.scrubbing) updateTileProgress(slot); });
    if (slot.progressEl){
      const progSeek = ev => {
        const bar = slot.progBar || slot.progressEl;
        const r = bar.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)));
        try {
          const d = slot.video.duration;
          if (isFinite(d) && d > 0) slot.video.currentTime = ratio * d;
          else if (slot.video.buffered.length){
            const s = slot.video.buffered.start(0), en = slot.video.buffered.end(slot.video.buffered.length - 1);
            slot.video.currentTime = s + ratio * (en - s);
          } else toast('Bu yayında sarma yok (canlı)');
        } catch(err){}
        updateTileProgress(slot);
      };
      slot.progressEl.addEventListener('pointerdown', ev => {
        if (ev.target.closest('button,input,.speed-btn')) return;
        ev.preventDefault(); ev.stopPropagation();
        slot.scrubbing = true;
        progSeek(ev);
        const mv = e2 => progSeek(e2);
        const up = () => { slot.scrubbing = false; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
      });
    }
    slot.vol.addEventListener('input', e => {
      slot.volume = Number(e.target.value);
      slot.video.volume = slot.volume;
      if (slot.volume > 0 && slot.muted) setSlotMuted(slot, false);
      store.set('tv_vol', String(slot.volume));
    });
  }
  // ekran olayları (tek delegasyon)
  stageEl.addEventListener('click', e => {
    const tile = e.target.closest('.tile');
    if (!tile) return;
    const slot = slots[Number(tile.dataset.slot)];
    if (justDragged()) return;
  const actBtn = e.target.closest('[data-act]');
    if (actBtn){
      e.stopPropagation();
      handleTileAction(slot, actBtn.dataset.act);
      return;
    }
    if (e.target.closest('input,.quality-menu')) return;
    if (Date.now() < suppressClickUntil) return;
    if (e.detail >= 2){ selectSlot(slot.idx); dblTapAction(slot, e.clientX); return; }
    selectSlot(slot.idx);
    pokeUI();
    if (!slot.item) toast('Önce bir kanal seçin');
  });
}
/* ---- kontrolleri 1 sn sonra gizle ---- */
let uiTimer = null;
function pokeUI(){
  stageEl.classList.add('ui-on');
  clearTimeout(uiTimer);
  uiTimer = setTimeout(() => stageEl.classList.remove('ui-on'), 2500);
}
stageEl.addEventListener('pointermove', () => pokeUI());
stageEl.addEventListener('pointerdown', () => pokeUI(), { passive: true });
stageEl.addEventListener('touchstart', () => pokeUI(), { passive: true });
document.addEventListener('pointermove', e => { if (e.target.closest && e.target.closest('#stage')) pokeUI(); }, { passive: true });
/* mobilde çift dokunma -> tam ekran (click detail'ına güvenmeden) */
let suppressClickUntil = 0;
let lastTap = { t: 0, slot: -1 };
stageEl.addEventListener('pointerup', e => {
  if (e.pointerType !== 'touch') return;
  const tile = e.target.closest('.tile');
  if (!tile || e.target.closest('button,input,.quality-menu')) return;
  if (tile.classList.contains('overlay-managed')) return;
  const idx = Number(tile.dataset.slot);
  const now = Date.now();
  if (lastTap.slot === idx && now - lastTap.t < 350){
    lastTap = { t: 0, slot: -1 };
    suppressClickUntil = now + 450;
    dblTapAction(slots[idx], e.clientX);
  } else {
    lastTap = { t: now, slot: idx };
  }
});
stageEl.addEventListener('mouseleave', () => pokeUI()); /* 3 sn sonra gizlenir */
let swipeState = null;
stageEl.addEventListener('pointerdown', e => {
  const tile = e.target.closest('.tile');
  if (!tile || e.target.closest('button,input,.quality-menu,.tile-progress,.fs-channel-strip')) return;
  const slot = slots[Number(tile.dataset.slot)];
  if (!slot) return;
  const r = tile.getBoundingClientRect();
  const relX = (e.clientX - r.left) / Math.max(1, r.width);
  let zone = null;
  if (relX > 0.82) zone = 'vol';
  else if (relX < 0.18) zone = 'bright';
  if (!zone) return;
  swipeState = { slot, zone, startY: e.clientY, startVal: zone === 'vol' ? slot.volume : (slot.brightness || 1) };
});
window.addEventListener('pointermove', e => {
  if (!swipeState) return;
  const dy = swipeState.startY - e.clientY;
  if (Math.abs(dy) < 8) return;
  suppressClickUntil = Date.now() + 500;
  pokeUI();
  const s = swipeState.slot;
  if (swipeState.zone === 'vol'){
    const v = Math.max(0, Math.min(1, swipeState.startVal + dy / 160));
    s.volume = v;
    s.video.volume = v;
    if (v > 0 && s.muted) setSlotMuted(s, false); else updateSlotUI(s);
    showSeekHint(s, '🔊 %' + Math.round(v * 100));
  } else {
    const bv = Math.max(0.35, Math.min(1.4, swipeState.startVal + dy / 220));
    s.brightness = bv;
    s.video.style.filter = bv === 1 ? '' : 'brightness(' + bv.toFixed(2) + ')';
    showSeekHint(s, '☀ %' + Math.round(bv * 100));
  }
});
window.addEventListener('pointerup', () => { swipeState = null; });
window.addEventListener('pointercancel', () => { swipeState = null; });

/* ---- ekranları sürükleyip değiştirme ---- */
let dragState = null;
let lastDragEnd = 0;
function justDragged(){ return Date.now() - lastDragEnd < 350; }
function swapSlotItems(a, b){
  const sa = slots[a], sb = slots[b];
  if (!sa || !sb || a === b) return;
  const fields = ['item','srcList','srcIdx','tries','levels','muted','volume','wantPlay'];
  const tmp = {};
  fields.forEach(f => { tmp[f] = sa[f]; });
  [sa, sb].forEach(s => { s.suspending = true; slotDestroyStream(s); s.suspending = false; s.errorEl.classList.add('hidden'); });
  fields.forEach(f => { sa[f] = sb[f]; sb[f] = tmp[f]; });
  [sa, sb].forEach(s => {
    if (s.item){
      updateTileMeta(s);
      s.video.muted = s.muted; s.video.volume = s.volume; s.vol.value = s.muted ? 0 : s.volume;
    } else {
      clearSlot(s);
    }
  });
  const vis = visibleSlotsFor(layout);
  [sa, sb].forEach(s => {
    if (s.item && s.wantPlay && vis.includes(s.idx)) slotAttach(s, s.srcList[s.srcIdx] || s.item.url);
    else if (s.item){ s.emptyEl.classList.remove('hidden'); updateSlotUI(s); }
  });
  refreshInuse(); updateWakeLock(); renderSlotStrip();
  toast('Ekranlar değiştirildi');
}
stageEl.addEventListener('pointerdown', e => {
  const handle = e.target.closest('.drag-handle');
  if (!handle) return;
  const tileEl = handle.closest('.tile');
  if (!tileEl) return;
  const slot = slots[Number(tileEl.dataset.slot)];
  if (!slot || !slot.item) return;
  e.preventDefault();
  pokeUI();
  const ghost = document.createElement('div');
  ghost.className = 'drag-ghost';
  ghost.innerHTML = (slot.item.logo ? '<img alt="" src="' + esc(slot.item.logo) + '" referrerpolicy="no-referrer">' : '') + '<span>' + esc(slot.item.name) + '</span>';
  document.body.appendChild(ghost);
  ghost.style.left = e.clientX + 'px';
  ghost.style.top = e.clientY + 'px';
  dragState = { slotIdx: slot.idx, ghost, targetIdx: -1 };
  const move = ev => {
    if (!dragState) return;
    ghost.style.left = ev.clientX + 'px';
    ghost.style.top = ev.clientY + 'px';
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const tEl = el && el.closest ? el.closest('.tile') : null;
    const tIdx = tEl ? Number(tEl.dataset.slot) : -1;
    dragState.targetIdx = tIdx;
    slots.forEach(s => s.el.classList.toggle('drop-target', s.idx === tIdx && tIdx !== dragState.slotIdx));
  };
  const up = ev => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    slots.forEach(s => s.el.classList.remove('drop-target'));
    ghost.remove();
    const targetIdx = dragState ? dragState.targetIdx : -1;
    const srcIdx = dragState ? dragState.slotIdx : -1;
    dragState = null;
    lastDragEnd = Date.now();
    if (targetIdx >= 0 && targetIdx !== srcIdx) swapSlotItems(srcIdx, targetIdx);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
});

function handleTileAction(slot, act){
  if (act === 'drag') return;
  selectSlot(slot.idx);
  if (act === 'play') toggleSlotPlay(slot);
  else if (act === 'mute') setSlotMuted(slot, !slot.muted, true);
  else if (act === 'fav'){ if (slot.item) toggleFav(slot.item); }
  else if (act === 'prev') stepSlot(slot, -1);
  else if (act === 'next') stepSlot(slot, 1);
  else if (act === 'seekback') seekSlot(slot, -10);
  else if (act === 'seekfwd') seekSlot(slot, 10);
  else if (act === 'speed') cycleSpeed(slot);
  else if (act === 'close') clearSlot(slot);
  else if (act === 'retry'){ slot.tries = 0; slot.errorEl.classList.add('hidden'); slotAttach(slot, slot.srcList[slot.srcIdx]); }
  else if (act === 'next') stepSlot(slot, 1);
  else if (act === 'quality') toggleSlotQuality(slot);
  else if (act === 'pip') toggleSlotPip(slot);
  else if (act === 'full') toggleTileFullscreen(slot);
}
function selectSlot(i){
  activeSlot = i;
  slots.forEach(s => s.el.classList.toggle('active-slot', s.idx === i));
  // coklu ekranda sadece aktif ekranin sesi acik olsun
  if (layout !== '1'){
    slots.forEach(s => {
      const want = s.idx === i;
      if (want){ if (s.muted) { s.muted = false; s.video.muted = false; } }
      else { if (!s.muted) { s.muted = true; s.video.muted = true; } }
      updateSlotUI(s);
    });
  }
  updateStatsBar();
  placeStatsBar();
  updateQualityButtons();
  renderSlotStrip();
  try { if (window.syncDeckControls) syncDeckControls(); } catch(e){}
}
function updateSlotUI(slot){
  syncMuteAllBtn();
  if (slot.playIc) slot.playIc.innerHTML = svgIcon(slot.playing ? 'pause' : 'play');
  slot.el.classList.toggle('paused', !slot.playing);
  slot.el.classList.toggle('is-empty', !slot.emptyEl.classList.contains('hidden'));
  slot.muteIc.innerHTML = svgIcon(slot.muted ? 'mute' : 'volume');
  slot.muteBtn.classList.toggle('muted-on', slot.muted);
  slot.muteBtn.classList.toggle('on', !slot.muted);
  slot.vol.value = slot.muted ? 0 : slot.volume;
  if (slot.item){
    const on = favSet('tv').has(slot.item.url);
    slot.favBtn.textContent = on ? '★' : '☆';
    slot.favBtn.classList.toggle('on', on);
  }
  try { if (window.syncDeckControls) syncDeckControls(); } catch(e){}
}
function updateTileSub(slot){
  if (!slot.item) return;
  const ni = epgNow(slot.item);
  const g = effGroup(slot.item);
  slot.subEl.innerHTML = '<span class="gdot" style="--gc:' + groupColor(g) + ';background:' + groupColor(g) + '"></span>' + esc(ni ? (ni.p.title + ' • ' + fmtRange(ni.p)) : g);
}
function updateTileMeta(slot){
  const ch = slot.item;
  if (!ch){
    slot.nameEl.textContent = '—';
    slot.subEl.textContent = '';
    slot.logoEl.classList.add('hidden');
    slot.el.style.removeProperty('--gc');
    return;
  }
  slot.el.style.setProperty('--gc', groupColor(effGroup(ch)));
  slot.nameEl.textContent = ch.name;
  updateTileSub(slot);
  slot.logoEl.innerHTML = '';
  slot.logoEl.classList.remove('hidden');
  slot.logoEl.appendChild(logoBoxFor(ch, 'tile-logo-box'));
  const teLogo = slot.emptyEl.querySelector('.te-logo');
  const teName = slot.emptyEl.querySelector('.te-name');
  teName.textContent = ch.name;
  teLogo.innerHTML = '';
  if (ch.logo){
    const img = document.createElement('img');
    img.src = logoUrlOf(ch); img.alt = ''; img.referrerPolicy = 'no-referrer';
    img.onerror = () => { teLogo.textContent = initials(ch.name); };
    img.onload = () => { if (img.naturalWidth < 8) { img.remove(); teLogo.textContent = initials(ch.name); } };
    teLogo.appendChild(img);
  } else teLogo.textContent = initials(ch.name);
  slot.emptyEl.querySelector('.te-sub').textContent = effGroup(ch) + ' • Canlı yayın';
  updateSlotUI(slot);
}
function slotDestroyStream(slot){
  clearTimeout(slot.timer);
  if (slot.hls){ try { slot.hls.destroy(); } catch(e){} slot.hls = null; }
  try {
    slot.video.pause();
    if (slot.video.getAttribute('src')){ slot.video.removeAttribute('src'); slot.video.load(); }
  } catch(e){}
  slot.playing = false;
  slot.started = false;
  slot.bufferEl.classList.add('hidden');
}
function slotArmTimer(slot){
  clearTimeout(slot.timer);
  slot.timer = setTimeout(() => {
    if (slot.item && !slot.playing && slot.started) slotFatal(slot, {});
  }, 18000);
}
function slotAttach(slot, src){
  slotDestroyStream(slot);
  if (!slot.item) return;
  slot.errorEl.classList.add('hidden');
  slot.started = true;
  slot.emptyEl.classList.add('hidden');
  slot.bufferEl.classList.remove('hidden');
  slot.video.muted = slot.muted;
  slot.video.volume = slot.volume;
  slotArmTimer(slot);
  slot.hls = attachMedia(slot.video, src, {
    onManifest: hls => {
      slot.levels = hls.levels.map((l, i) => ({ i, h: l.height, bitrate: l.bitrate }));
      updateSlotQualityLabel(slot);
    },
    onLevelSwitch: () => { updateSlotQualityLabel(slot); },
    onPlayBlocked: () => {
      if (!slot.muted){ setSlotMuted(slot, true); try { slot.video.play().catch(() => {}); } catch(e){} }
    },
    onFatal: data => slotFatal(slot, data)
  });
  updateSlotUI(slot);
  updateQualityButtons();
}
function slotFatal(slot, data){
  if (!slot.item) return;
  if (data && data.details === 'manifestIncompatibleCodecsError' && !tryNextSlotSource(slot)){
    showSlotError(slot, 'Bu tarayıcı yayının video biçimini (codec) desteklemiyor. Chrome, Edge veya Safari güncel sürümünü kullanın.');
    return;
  }
  if (tryNextSlotSource(slot)) return;
  if (retrySlotSource(slot)) return;
  showSlotError(slot, 'Kanal şu an yayında olmayabilir veya bölgenizde kısıtlı olabilir.');
}
function showSlotError(slot, msg){
  clearTimeout(slot.timer);
  slot.playing = false;
  slot.bufferEl.classList.add('hidden');
  // Auto-skip to next working channel/source for smoother UX
  try {
    if (slot.item && slot.item.media === 'tv' && !slot._autoSkip){
      slot._autoSkip = (slot._autoSkip||0) + 1;
      if (slot._autoSkip <= 8){
        const list = panelOrderList().length ? panelOrderList() : channels.filter(c=>!hiddenSet('tv').has(c.url));
        const idx = list.findIndex(c=>c.url===slot.item.url);
        const next = list.length ? list[(idx + 1 + list.length) % list.length] : null;
        if (next && next.url !== slot.item.url){
          slot.wantPlay = true;
          setSlotItem(slot, next, true);
          toast('Kaynak açılamadı, sonraki kanala geçiliyor: ' + next.name);
          return;
        }
      }
    }
  } catch(e){}
  slot.wantPlay = false;
  slot.errorMsg.textContent = (slot.item ? slot.item.name + ' — ' : '') + msg;
  slot.errorEl.classList.remove('hidden');
  slot.emptyEl.classList.add('hidden');
  updateSlotUI(slot); refreshInuse(); updateWakeLock();
}
function tryNextSlotSource(slot){
  if (!optProxy()) return false;
  if (slot.srcIdx + 1 >= slot.srcList.length) return false;
  slot.srcIdx++;
  slot.tries = 0;
  toast('Yedek kaynak deneniyor… (' + (slot.srcIdx + 1) + '/' + slot.srcList.length + ')');
  slotAttach(slot, slot.srcList[slot.srcIdx]);
  return true;
}
function retrySlotSource(slot){
  if (!slot.srcList.length || slot.tries >= 1) return false;
  slot.tries++;
  slotAttach(slot, slot.srcList[slot.srcIdx]);
  return true;
}
function setSlotMuted(slot, muted, announce){
  slot.muted = muted;
  slot.video.muted = muted;
  if (!muted) slot.video.volume = slot.volume;
  updateSlotUI(slot);
  if (announce && slot.item) toast(muted ? ('🔇 Ekran ' + (slot.idx + 1) + ' sesi kapatıldı: ' + slot.item.name) : ('🔊 Ekran ' + (slot.idx + 1) + ' sesi açık: ' + slot.item.name));
}
function toggleSlotPlay(slot){
  if (!slot.item){ toast('Önce bir kanal seçin'); return; }
  slot.errorEl.classList.add('hidden');
  if (!slot.started){
    slot.wantPlay = true;
    if (slot.item && optHistory()){
      recentStores.tv = [slot.item.url, ...recentStores.tv.filter(u => u !== slot.item.url)];
      persistRecent('tv');
    }
    slotAttach(slot, slot.srcList[slot.srcIdx] || slot.item.url);
    return;
  }
  if (slot.video.paused){
    slot.wantPlay = true;
    if (slot.item && optHistory()){
      recentStores.tv = [slot.item.url, ...recentStores.tv.filter(u => u !== slot.item.url)];
      persistRecent('tv');
    }
    const p = slot.video.play();
    if (p && p.catch) p.catch(() => {
      if (!slot.muted){ setSlotMuted(slot, true); slot.video.play().catch(() => {}); toast('Tarayıcı sesli oynatmayı engelledi, ekran sessize alındı'); }
      else showSlotError(slot, 'Yayın başlatılamadı. Tekrar deneyin.');
    });
  } else {
    slot.video.pause();
  }
  updateSlotUI(slot);
}
function clearSlot(slot){
  segClose(slot.idx);
  slot.suspending = true;
  slotDestroyStream(slot);
  slot.item = null;
  slot.srcList = []; slot.srcIdx = 0; slot.tries = 0; slot.levels = [];
  slot.wantPlay = false; slot.suspending = false;
  slot.errorEl.classList.add('hidden');
  // boş durum metinlerini sıfırla
  const teLogo = slot.emptyEl.querySelector('.te-logo');
  teLogo.textContent = 'TV';
  slot.emptyEl.querySelector('.te-name').textContent = 'Kanal seçilmedi';
  slot.emptyEl.querySelector('.te-sub').textContent = 'Listeden veya ızgaradan kanal seçin';
  slot.emptyEl.classList.remove('hidden');
  updateTileMeta(slot);
  updateSlotUI(slot);
  updateQualityButtons();
  refreshInuse(); updateWakeLock();
}
function setSlotItem(slot, ch, autoplay){
  if (!ch) return;
  const firstOpen = !slot.item;
  segClose(slot.idx);
  slot.item = ch;
  slot.watchSec = 0;
  slot.seekStreak = null;
  try { slot.video.playbackRate = 1; } catch(e){}
  if (slot.speedLabel) slot.speedLabel.textContent = '1x';
  if (firstOpen){
    slot.volume = 0.4;
    slot.muted = (layout !== '1' && slot.idx !== activeSlot) ? true : false;
    if (slot.vol) slot.vol.value = slot.muted ? '0' : '0.4';
    slot.video.volume = 0.4; slot.video.muted = slot.muted;
  } else if (layout !== '1' && slot.idx !== activeSlot) {
    // coklu ekranda aktif olmayan ekranlar sessiz kalir
    slot.muted = true; slot.video.muted = true;
  }
  lastTv = ch;
  slot.srcList = channelSources(ch);
  slot.srcIdx = 0; slot.tries = 0; slot.levels = [];
  slot.errorEl.classList.add('hidden');
  updateTileMeta(slot);
  if (autoplay === false){
    slotDestroyStream(slot);
    slot.wantPlay = false;
    slot.emptyEl.classList.remove('hidden');
    updateSlotUI(slot);
  } else {
    slot.wantPlay = true;
    slotAttach(slot, slot.srcList[0]);
  }
  if (optHistory() && ch.media === 'tv' && autoplay !== false){
    recentStores.tv = [ch.url, ...recentStores.tv.filter(u => u !== ch.url)];
    persistRecent('tv');
  }
  if ('mediaSession' in navigator && media === 'tv'){
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: ch.name, artist: 'Tvizle • Canlı TV', artwork: ch.logo ? [{ src: logoUrlOf(ch) }] : [] }); } catch(e){}
  }
  refreshInuse(); updateWakeLock(); updateQualityButtons(); updateStatsBar(); renderSlotStrip();
}
function loadTvItem(ch){
  const vis = visibleSlotsFor(layout);
  const existing = slots.find(s => vis.includes(s.idx) && s.item && s.item.url === ch.url);
  if (existing){
    selectSlot(existing.idx);
    if (!existing.playing) toggleSlotPlay(existing);
    return;
  }
  let slot = slots[activeSlot];
  if (!vis.includes(slot.idx) || slot.locked){
    slot = slots.find(s => vis.includes(s.idx) && !s.locked && !s.item) || slots.find(s => vis.includes(s.idx) && !s.locked) || null;
    if (!slot){ toast('🔒 Tüm görünen ekranlar kilitli'); return; }
    selectSlot(slot.idx);
  }
  setSlotItem(slot, ch, true);
  // çoklu ekranda sonraki boş ekrana geç (ardışık tıklamayla doldurma)
  if (layout !== '1'){
    const nextEmpty = slots.find(s => vis.includes(s.idx) && !s.item);
    if (nextEmpty) selectSlot(nextEmpty.idx);
  }
}
function stepSlot(slot, dir){
  slot = slot || slots[activeSlot];
  const filtered = panelOrderList();
  const base = filtered.length ? filtered : channels;
  if (!base.length) return;
  const i = base.findIndex(c => slot.item && c.url === slot.item.url);
  const next = i < 0 ? (dir > 0 ? base[0] : base[base.length - 1]) : base[(i + dir + base.length) % base.length];
  if (next) setSlotItem(slot, next, true);
}
function updateQualityButtons(){
  const vis = visibleSlotsFor(layout);
  slots.forEach(s => {
    const showQ = vis.includes(s.idx) && !!s.item;
    s.qualBtn.classList.toggle('hidden', !showQ);
    s.pipBtn.classList.toggle('hidden', !(vis.includes(s.idx) && s.idx === activeSlot));
    if (!showQ) s.qualMenu.classList.add('hidden');
  });
}
function updateSlotQualityLabel(slot){
  if (!slot.hls || !slot.levels.length){ slot.qLabel.textContent = 'Otomatik'; return; }
  if (slot.hls.autoLevelEnabled || slot.hls.currentLevel === -1){ slot.qLabel.textContent = 'Otomatik'; return; }
  const lvl = slot.levels.find(l => l.i === slot.hls.currentLevel);
  slot.qLabel.textContent = lvl ? (lvl.h ? lvl.h + 'p' : Math.round(lvl.bitrate / 1000) + 'k') : 'Otomatik';
}
function buildSlotQualityMenu(slot){
  slot.qList.innerHTML = '';
  if (!slot.hls || slot.levels.length < 2){
    const note = document.createElement('p');
    note.className = 'quality-note';
    note.textContent = 'Bu yayında çözünürlük seçimi desteklenmiyor.';
    slot.qList.appendChild(note);
    return;
  }
  const auto = document.createElement('button');
  auto.className = 'qm-item' + (!slot.hls || slot.hls.autoLevelEnabled || slot.hls.currentLevel === -1 ? ' active' : '');
  auto.innerHTML = '<span>Otomatik</span><small>Bağlantıya göre</small>';
  auto.onclick = () => { if (slot.hls) slot.hls.currentLevel = -1; updateSlotQualityLabel(slot); slot.qualMenu.classList.add('hidden'); slot.qualBtn.setAttribute('aria-expanded','false'); };
  slot.qList.appendChild(auto);
  [...slot.levels].sort((a, b) => (b.h || 0) - (a.h || 0) || b.bitrate - a.bitrate).forEach(l => {
    const b = document.createElement('button');
    b.className = 'qm-item' + (slot.hls && slot.hls.currentLevel === l.i ? ' active' : '');
    b.innerHTML = '<span>' + (l.h ? l.h + 'p' : Math.round(l.bitrate / 1000) + 'k') + '</span><small>' + Math.round(l.bitrate / 1000) + ' kbps</small>';
    b.onclick = () => { if (slot.hls) slot.hls.currentLevel = l.i; updateSlotQualityLabel(slot); slot.qualMenu.classList.add('hidden'); slot.qualBtn.setAttribute('aria-expanded','false'); };
    slot.qList.appendChild(b);
  });
}
function toggleSlotQuality(slot){
  if (slot.qualMenu.classList.contains('hidden')){ buildSlotQualityMenu(slot); slot.qualMenu.classList.remove('hidden'); }
  else slot.qualMenu.classList.add('hidden');
  slot.qualBtn.setAttribute('aria-expanded', String(!slot.qualMenu.classList.contains('hidden')));
}
document.addEventListener('pointerdown', e => {
  slots.forEach(s => {
    if (!s.qualMenu.classList.contains('hidden') && !s.qualMenu.contains(e.target) && !s.qualBtn.contains(e.target)){
      s.qualMenu.classList.add('hidden');
      s.qualBtn.setAttribute('aria-expanded', 'false');
    }
  });
}, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') slots.forEach(s => {
    s.qualMenu.classList.add('hidden'); s.qualBtn.setAttribute('aria-expanded', 'false');
  });
});
function toggleTileFullscreen(slot){
  const theater = document.querySelector('.tile-theater');
  const closeTheater = () => {
    theater?.classList.remove('tile-theater');
    document.body.classList.remove('has-tile-theater');
    document.dispatchEvent(new Event('tiletheaterchange'));
  };
  if (theater){ closeTheater(); return; }
  if (document.fullscreenElement || document.webkitFullscreenElement){ (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  const openTheater = () => {
    slot.el.classList.add('tile-theater');
    document.body.classList.add('has-tile-theater');
    document.dispatchEvent(new Event('tiletheaterchange'));
    pokeUI();
  };
  if (slot.el.requestFullscreen){
    try {
      const p = slot.el.requestFullscreen();
      if (p && p.catch) p.catch(openTheater);
    } catch(e){ openTheater(); }
  } else openTheater();
}
function updateStageFullBtn(){ const b = $('#btnStageFull'); if (b) b.classList.remove('hidden'); }
function toggleStageFullscreen(){
  if (document.fullscreenElement || document.webkitFullscreenElement){ (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  if (stageEl.classList.contains('stage-fake-full')){ stageEl.classList.remove('stage-fake-full'); pokeUI(); return; }
  const goFake = () => { stageEl.classList.add('stage-fake-full'); pokeUI(); };
  if (stageEl.requestFullscreen){
    try { const p = stageEl.requestFullscreen(); if (p && p.catch) p.catch(goFake); }
    catch(e){ goFake(); }
  } else goFake();
  pokeUI();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') stageEl.classList.remove('stage-fake-full'); });
$('#btnStageFull').onclick = toggleStageFullscreen;
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !document.querySelector('.tile-theater')) return;
  document.querySelector('.tile-theater').classList.remove('tile-theater');
  document.body.classList.remove('has-tile-theater');
  document.dispatchEvent(new Event('tiletheaterchange'));
}, true);
function showSeekHint(slot, text){
  if (!slot.seekHintEl) return;
  slot.seekHintEl.textContent = text;
  slot.seekHintEl.classList.add('show');
  clearTimeout(slot.hintT);
  slot.hintT = setTimeout(() => slot.seekHintEl.classList.remove('show'), 750);
}
function nextSeekAmt(slot, dir){
  const now = Date.now();
  const st = slot.seekStreak || { dir: 0, count: 0, t: 0 };
  if (st.dir === dir && now - st.t < 1800) st.count++;
  else { st.dir = dir; st.count = 1; }
  st.t = now;
  slot.seekStreak = st;
  return st.count * 10;
}
function dblTapAction(slot, clientX){
  const r = slot.el.getBoundingClientRect();
  const rel = (clientX - r.left) / Math.max(1, r.width);
  if (rel < 0.34){ const amt = nextSeekAmt(slot, -1); seekSlot(slot, -amt); showSeekHint(slot, '⏪ -' + amt + ' sn'); }
  else if (rel > 0.66){ const amt = nextSeekAmt(slot, 1); seekSlot(slot, amt); showSeekHint(slot, '⏩ +' + amt + ' sn'); }
  else { slot.seekStreak = null; toggleTileFullscreen(slot); }
}
function updateTileProgress(slot){
  if (!slot.progFill) return;
  const v = slot.video;
  let pct = 0, curTxt = '--:--', endTxt = '--:--';
  try {
    if (isFinite(v.duration) && v.duration > 0){
      pct = (v.currentTime / v.duration) * 100;
      curTxt = fmtDur(v.currentTime);
      endTxt = fmtDur(v.duration);
    } else if (v.buffered.length){
      const s = v.buffered.start(0), en = v.buffered.end(v.buffered.length - 1);
      if (en > s){
        pct = ((v.currentTime - s) / (en - s)) * 100;
        curTxt = fmtDur(Math.max(0, v.currentTime - s));
        endTxt = fmtDur(en - s);
      }
    }
  } catch(e){}
  slot.progFill.style.width = Math.max(0, Math.min(100, pct)) + '%';
  if (slot.timeCurEl) slot.timeCurEl.textContent = curTxt;
  else if (slot.timeEl) slot.timeEl.textContent = curTxt;
  if (slot.timeDurEl) slot.timeDurEl.textContent = endTxt || '';
  else if (slot.progEnd) slot.progEnd.textContent = endTxt;
  if (slot.progressEl) slot.progressEl.classList.toggle('is-live', !endTxt);
}
function seekSlot(slot, delta){
  try {
    const d = slot.video.duration;
    if (!slot.item || !isFinite(d)){ toast('Bu yayında ileri/geri sarma yok (canlı yayın)'); return; }
    slot.video.currentTime = Math.max(0, Math.min(d, (slot.video.currentTime || 0) + delta));
  } catch(e){ toast('Sarılamadı'); }
}
function cycleSpeed(slot){
  const rates = [1, 1.25, 1.5, 2];
  const cur = rates.indexOf(slot.video.playbackRate);
  const next = rates[(cur + 1) % rates.length];
  slot.video.playbackRate = next;
  if (slot.speedLabel) slot.speedLabel.textContent = String(next).replace('1.25', '1,25').replace('1.5', '1,5') + 'x';
  try { if (window.syncDeckControls) syncDeckControls(); } catch(e){}
}
async function toggleSlotPip(slot){
  try {
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else if (slot.video.requestPictureInPicture) await slot.video.requestPictureInPicture();
    else toast('Bu cihazda resim içinde resim yok');
  } catch(e){ toast('PiP başlatılamadı'); }
}
document.addEventListener('fullscreenchange', () => {
  const fsEl = document.fullscreenElement;
  slots.forEach(s => {
    s.el.querySelector('[data-act="full"]').innerHTML = svgIcon(fsEl === s.el ? 'pip' : 'full');
  });
});

/* yerleşim */
function fitStage(){
  const h = stageEl.clientHeight;
  if (h > 0) stageEl.style.setProperty('--stageH', h + 'px');
}
if ('ResizeObserver' in window){
  new ResizeObserver(() => fitStage()).observe(stageEl);
}
window.addEventListener('resize', fitStage);
function panelOrderList(){
  const list = getFiltered();
  if (!isGroupedView() || !list.length) return list;
  const byGroup = new Map();
  list.forEach(ch => { const g = effGroup(ch); if (!byGroup.has(g)) byGroup.set(g, []); byGroup.get(g).push(ch); });
  const groups = orderedGroups([...byGroup.keys()]);
  const out = [];
  groups.forEach(g => { if (!collapsed.has(media + ':' + g)) out.push(...byGroup.get(g)); });
  return out.length ? out : list;
}
let appReady = false;
function setLayout(l){
  const prevLayout = layout;
  // Tek'e geciste secili (aktif) ekrani tek ekran yap
  if (l === '1' && prevLayout !== '1' && activeSlot !== 0){
    swapSlotItems(activeSlot, 0);
    activeSlot = 0;
  }
  layout = l;
  store.set('tv_layout', l);
  stageEl.dataset.layout = l;
  $$('.layout-seg button').forEach(b => b.classList.toggle('active', b.dataset.layout === l));
  const vis = visibleSlotsFor(l);
  slots.forEach(s => {
    const show = vis.includes(s.idx);
    s.el.classList.toggle('hidden-tile', !show);
    if (!show){
      // gizlenen ekranın akışını durdur (sonra kaldığı yerde devam eder)
      s.wantPlay = s.playing || s.wantPlay;
      s.suspending = true;
      slotDestroyStream(s);
      s.suspending = false;
      if (s.item) s.emptyEl.classList.remove('hidden');
    } else if (s.item && s.wantPlay && !s.started){
      slotAttach(s, s.srcList[s.srcIdx] || s.item.url);
    }
  });
  // yeni görünen ekranları sıradaki kanallarla otomatik doldur (açılışta değil)
  if (media === 'tv' && appReady){
    const used = new Set(slots.map(s => s.item && s.item.url).filter(Boolean));
    const cand = panelOrderList().filter(c => !used.has(c.url) && !hiddenSet().has(c.url));
    vis.forEach(idx => {
      const s = slots[idx];
      if (!s.item && !s.locked && cand.length){ const ch = cand.shift(); setSlotItem(s, ch, true); }
    });
  }
  if (!vis.includes(activeSlot)) activeSlot = vis[0];
  selectSlot(activeSlot);
  renderSlotStrip();
  updateQualityButtons();
  updateWakeLock();
  updateStageFullBtn();
  requestAnimationFrame(fitStage);
}
$$('.layout-seg button').forEach(b => b.onclick = () => {
  setLayout(b.dataset.layout);
  toast(b.dataset.layout === '1' ? 'Tek ekran' : b.dataset.layout === '2' ? 'Yan yana 2 ekran' : b.dataset.layout === '4' ? '2×2 dört ekran' : b.dataset.layout === '6' ? '3×2 altı ekran' : 'Çoklu ekran düzeni');
});

/* TV ekranlarını askıya al / sürdür (radyo sekmesine geçişte) */
function suspendTvSlots(){
  slots.forEach(s => {
    s.wantPlay = s.playing || (s.started && s.wantPlay);
    s.suspending = true;
    slotDestroyStream(s);
    s.suspending = false;
  });
  updateWakeLock();
}
function resumeTvSlots(){
  const vis = visibleSlotsFor(layout);
  slots.forEach(s => {
    if (vis.includes(s.idx) && s.item && s.wantPlay && !s.started) slotAttach(s, s.srcList[s.srcIdx] || s.item.url);
  });
}

/* ================= arka plan radyosu ================= */
const bgVideo = $('#bgVideo');
const bg = {
  item: null, hls: null, srcList: [], srcIdx: 0, tries: 0,
  playing: false, muted: false, volume: 0.4, timer: null
};
function bgDestroyStream(){
  clearTimeout(bg.timer);
  if (bg.hls){ try { bg.hls.destroy(); } catch(e){} bg.hls = null; }
  try {
    bgVideo.pause();
    if (bgVideo.getAttribute('src')){ bgVideo.removeAttribute('src'); bgVideo.load(); }
  } catch(e){}
  bg.playing = false;
}
function bgArmTimer(){
  clearTimeout(bg.timer);
  bg.timer = setTimeout(() => { if (bg.item && !bg.playing) bgFatal({}); }, 18000);
}
function bgAttach(src){
  bgDestroyStream();
  if (!src){ bgFatal({}); return; }
  $('#bgStatus').textContent = 'Bağlanıyor…';
  bgVideo.muted = bg.muted;
  bgVideo.volume = bg.volume;
  bgArmTimer();
  bg.hls = attachMedia(bgVideo, src, {
    onPlayBlocked: () => { if (!bg.muted){ setBgMuted(true); bgVideo.play().catch(() => {}); } },
    onFatal: data => bgFatal(data)
  });
  updateBgUI();
}
function bgFatal(data){
  if (data && data.details === 'manifestIncompatibleCodecsError'){
    $('#bgStatus').textContent = 'Biçim desteklenmiyor';
    toast('Radyo biçimi desteklenmiyor');
    updateBgUI(); return;
  }
  if (tryNextBgSource()) return;
  if (retryBgSource()) return;
  clearTimeout(bg.timer);
  bg.playing = false;
  $('#bgStatus').textContent = 'Açılamadı';
  toast('Radyo açılamadı — tekrar deneyin ya da sonraki radyoya geçin');
  updateBgUI();
}
function tryNextBgSource(){
  if (!optProxy()) return false;
  if (bg.srcIdx + 1 >= bg.srcList.length) return false;
  bg.srcIdx++; bg.tries = 0;
  toast('Yedek kaynak deneniyor…');
  bgAttach(bg.srcList[bg.srcIdx]);
  return true;
}
function retryBgSource(){
  if (!bg.srcList.length || bg.tries >= 1) return false;
  bg.tries++;
  bgAttach(bg.srcList[bg.srcIdx]);
  return true;
}
let bgCollapsed = false;
function updateBgShow(){
  const s = $('#bgShow'); if (!s) return;
  // TV sekmesinde gizlendiğinde geri açma hapı göster; radyo sekmesinde bar her zaman görünür.
  const show = (media === 'radio') ? false : !!bgCollapsed;
  s.classList.toggle('hidden', !show);
  s.style.display = show ? '' : 'none';
  const nm = $('#bgShowName'); if (nm) nm.textContent = bg.item ? bg.item.name : (media==='radio'?'Radyo':'Radyo');
}
function setBgCollapsed(c){
  bgCollapsed = !!c;
  const bar = $('#bgBar'); if (!bar) return;
  if (media === 'radio') { bgCollapsed = false; bar.classList.remove('hidden'); bar.style.removeProperty('display'); updateBgShow(); return; }
  bar.classList.toggle('hidden', bgCollapsed);
  if(bgCollapsed){ bar.style.setProperty('display','none','important'); }
  else { bar.style.removeProperty('display'); }
  updateBgShow();
}
function placeBgBar(){ /* panel placement */ }
function stepRadio(dir){
  const list = media === 'radio' ? panelOrderList() : radios;
  const base = (list.length ? list : radios).filter(c => !hiddenSet('radio').has(c.url));
  if (!base.length) return;
  const i = base.findIndex(c => bg.item && c.url === bg.item.url);
  const next = i < 0 ? (dir > 0 ? base[0] : base[base.length - 1]) : base[(i + dir + base.length) % base.length];
  if (next && (!bg.item || next.url !== bg.item.url)) startRadio(next);
  else if (next) toggleBgPlay();
}
function startRadio(item){
  if (!item) return;
  if (bg.item && bg.item.url === item.url){
    toggleBgPlay();
    return;
  }
  segClose('bg');
  bg.item = item;
  bg.srcList = channelSources(item);
  bg.srcIdx = 0; bg.tries = 0;
  setBgCollapsed(false); placeBgBar();
  $('#bgName').textContent = item.name;
  $('#bgDot').style.setProperty('--gc', groupColor(effGroup(item)));
  $('#bgDot').style.background = groupColor(effGroup(item));
  const lg = $('#bgLogo');
  lg.innerHTML = '';
  if (item.logo){
    const img = document.createElement('img');
    img.src = logoUrlOf(item); img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading='eager';
    img.onerror = () => { lg.textContent = initials(item.name); };
    lg.appendChild(img);
  } else lg.textContent = initials(item.name);
  $('#bgStatus').textContent = effGroup(item);
  updateRadioStage();
  bgAttach(bg.srcList[0]);
  if (optHistory()){
    recentStores.radio = [item.url, ...recentStores.radio.filter(u => u !== item.url)];
    persistRecent('radio');
  }
  if ('mediaSession' in navigator){
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: item.name, artist: 'Tvizle • Canlı Radyo (arka plan)', artwork: item.logo ? [{ src: logoUrlOf(item) }] : [] }); } catch(e){}
  }
  refreshInuse(); updateBgUI(); updateStatsBar();
}
function toggleBgPlay(){
  if (!bg.item){ const r = radios.find(x=>!hiddenSet('radio').has(x.url)) || radios[0]; if (r) startRadio(r); return; }
  if (!bgVideo.getAttribute('src') && !bg.hls){
    bgAttach(bg.srcList[bg.srcIdx] || bg.item.url);
    return;
  }
  if (bgVideo.paused){
    if (bg.item && optHistory()){
      recentStores.radio = [bg.item.url, ...recentStores.radio.filter(u => u !== bg.item.url)];
      persistRecent('radio');
    }
    const p = bgVideo.play();
    if (p && p.catch) p.catch(() => {
      if (!bg.muted){ setBgMuted(true); bgVideo.play().catch(() => {}); }
      else { $('#bgStatus').textContent = 'Açılamadı'; }
    });
  } else bgVideo.pause();
  updateBgUI();
}
function setBgMuted(muted){
  bg.muted = muted;
  bgVideo.muted = muted;
  if (!muted) bgVideo.volume = bg.volume;
  $('#bgMute').innerHTML = svgIcon(muted ? 'mute' : 'volume');
  const v = $('#bgVol'); if (v) v.value = muted ? 0 : bg.volume;
}
function stopRadio(){
  segClose('bg');
  bgDestroyStream();
  bg.item = null;
  bg.srcList = []; bg.srcIdx = 0; bg.tries = 0;
  bg.playing = false;
  const st = $('#bgStatus'); if (st) st.textContent = '';
  $('#bgName').textContent = 'Radyo';
  const lg = $('#bgLogo'); if (lg){ lg.innerHTML=''; lg.textContent='R'; }
  $('#bgDot').style.background = '';
  // TV sekmesinde cubuk gorunur kalsin (kullanici isterse gizler)
  if (media === 'radio') setBgCollapsed(false); else setBgCollapsed(false);
  updateRadioStage();
  refreshInuse(); updateBgUI(); updateWakeLock();
}
function updateBgUI(){
  $('#bgPlayIcon').innerHTML = svgIcon(bg.playing ? 'pause' : 'play');
  $('#bgBar').classList.toggle('playing', bg.playing);
  const bs = $('#bgShowName'); if (bs && bg.item) bs.textContent = bg.item.name;
  updateBgShow();
  setBgMuted(bg.muted);
  updateRadioStage();
  if (bg.item && bg.playing) $('#bgStatus').textContent = effGroup(bg.item);
}
bgVideo.addEventListener('playing', () => {
  bg.playing = true; clearTimeout(bg.timer);
  if (bg.item && !segments.bg) segOpen('bg', bg.item);
  $('#bgStatus').textContent = bg.item ? (effGroup(bg.item) + ' • Çalıyor') : '';
  updateBgUI(); refreshInuse(); updateWakeLock();
});
bgVideo.addEventListener('pause', () => {
  bg.playing = false;
  segClose('bg', bg.item && bg.item.url);
  if (bg.item && $('#bgStatus').textContent.includes('Çalıyor')) $('#bgStatus').textContent = effGroup(bg.item);
  updateBgUI(); refreshInuse(); updateWakeLock();
});
bgVideo.addEventListener('error', () => {
  if (bg.hls) return;
  if (!bgVideo.getAttribute('src') || !bg.item) return;
  bgFatal({});
});
$('#bgPlay').onclick = toggleBgPlay;
$('#bgMute').onclick = () => setBgMuted(!bg.muted);
$('#bgVol').oninput = e => {
  bg.volume = Number(e.target.value);
  bgVideo.volume = bg.volume;
  if (bg.volume > 0 && bg.muted) setBgMuted(false);
  store.set('tv_bg_vol', String(bg.volume));
};
$('#bgClose').onclick = () => { stopRadio(); toast('Radyo kapatıldı'); };
$('#bgHide').onclick = () => setBgCollapsed(true);
$('#bgShow').onclick = () => setBgCollapsed(false);
$('#bgPrev').onclick = () => stepRadio(-1);
$('#bgNext').onclick = () => stepRadio(1);

function updateRadioStage(){
  const item = bg.item || radios[0] || null;
  const logoBox = $('#radioStageLogo');
  const nameEl = $('#radioStageName');
  const groupEl = $('#radioStageGroup');
  const stage = $('#radioStage');
  if (!item){
    logoBox.textContent = 'TV';
    nameEl.textContent = 'Radyo seç';
    groupEl.textContent = 'Listeden bir radyo dinle';
    stage.classList.remove('playing');
    return;
  }
  stage.style.setProperty('--gc', groupColor(effGroup(item)));
  nameEl.textContent = item.name;
  groupEl.textContent = effGroup(item) + (bg.item ? (bg.playing ? ' • Çalıyor (arka planda)' : ' • Duraklatıldı') : ' • Çalmak için listeden seçin');
  logoBox.innerHTML = '';
  if (item.logo){
    const fallback = document.createElement('span');
    fallback.textContent = initials(item.name);
    logoBox.appendChild(fallback);
    const img = document.createElement('img');
    img.src = logoUrlOf(item); img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading='eager';
    img.hidden = true;
    img.onload = () => { fallback.remove(); img.hidden = false; };
    img.onerror = () => { img.remove(); };
    logoBox.appendChild(img);
  } else logoBox.textContent = initials(item.name);
  stage.classList.toggle('playing', !!bg.item && bg.playing);
}

/* ================= filtreleme ================= */
function applySort(list){
  if (sortMode === 'default' || sortMode === 'manual' || !list.length) return list;
  const recentRank = new Map(recentArr().map((u, i) => [u, i]));
  const order = groupOrder();
  const tvInUse = u => slots.some(s => s.item && s.item.url === u);
  const byName = (a, b) => a.name.localeCompare(b.name, 'tr');
  const arr = [...list];
  if (sortMode === 'az') arr.sort(byName);
  else if (sortMode === 'za') arr.sort((a, b) => -byName(a, b));
  else if (sortMode === 'favfirst') arr.sort((a, b) => ((favSet().has(b.url) ? 1 : 0) - (favSet().has(a.url) ? 1 : 0)) || byName(a, b));
  else if (sortMode === 'recentfirst') arr.sort((a, b) => ((recentRank.has(a.url) ? recentRank.get(a.url) : 9999) - (recentRank.has(b.url) ? recentRank.get(b.url) : 9999)));
  else if (sortMode === 'group'){
    const gi = groupOrderIndexMap(media);
    arr.sort((a, b) => (gi(effGroup(a)) - gi(effGroup(b))) || byName(a, b));
  }
  else if (sortMode === 'onair') arr.sort((a, b) => {
    const ia = isRadioItem(a) ? (bg.item && bg.item.url === a.url ? 1 : 0) : (tvInUse(a.url) ? 1 : 0);
    const ib = isRadioItem(b) ? (bg.item && bg.item.url === b.url ? 1 : 0) : (tvInUse(b.url) ? 1 : 0);
    return (ib - ia) || ((favSet().has(b.url) ? 1 : 0) - (favSet().has(a.url) ? 1 : 0)) || byName(a, b);
  });
  return arr;
}
function getFiltered(){
  let list = getAll();
  const hid = hiddenSet();
  const isAll = (activeCat === 'Tümü' || activeCat === 'T\u00fcm\u00fc' || activeCat === 'Tumu' || activeCat === 'All' || activeCat === 'Tum' || !activeCat);
  const isDeleted = (activeCat === 'Silinen');
  const isFav = (activeCat === 'Favoriler');
  const isRecent = (activeCat === 'Son İzlenen' || activeCat === 'Son Izlenen' || activeCat === 'Son izlenen');
  if (isDeleted) list = list.filter(c => hid.has(c.url));
  else list = list.filter(c => !hid.has(c.url));
  if (isFav) list = list.filter(c => favSet().has(c.url));
  else if (isRecent){
    const m = new Map(list.map(c => [c.url, c]));
    list = recentArr().map(u => m.get(u)).filter(Boolean);
  } else if (!isAll && !isDeleted) list = list.filter(c => effGroup(c) === activeCat);
  if (query){
    const q = query.toLocaleLowerCase('tr-TR');
    list = list.filter(c => (c.name + ' ' + effGroup(c)).toLocaleLowerCase('tr-TR').includes(q));
  }
  return applySort(applyManualOrder(list));
}
const isGroupedView = () => { const a=(activeCat||''); const all = (a==='T\u00fcm\u00fc' || a==='Tumu' || a==='All' || (a.length===4 && a.charAt(0)==='T' && a.charAt(3)==='m')); return grouped && (all || !a); };

/* ================= listeler: sol satırlar + sağ kartlar ================= */
function logoUrlOf(ch){ const u = (ch && ch.logo) || ''; return u.replace(/^http:\/\//i, 'https://'); }
function logoRawOf(ch){ return (ch && ch.logo) || ''; }
function logoBoxFor(ch, cls){
  const box = document.createElement('div'); box.className = cls + ' logo-box';
  box.style.setProperty('--gc', groupColor(effGroup(ch)));
  const fallback = document.createElement('span');
  fallback.className = 'logo-fallback';
  fallback.textContent = initials(ch.name);
  box.appendChild(fallback);
  const url = logoUrlOf(ch);
  const raw = logoRawOf(ch);
  if (url){
    const img = document.createElement('img');
    img.className = 'lb-img';
    img.hidden = true;
    img.alt = ''; img.loading = 'eager'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.onload = () => { if (img.naturalWidth >= 8 && img.naturalHeight >= 8) img.hidden = false; else img.onerror(); };
    img.onerror = () => {
      if (img.dataset.triedRaw !== '1' && raw && raw !== url){ img.dataset.triedRaw='1'; img.src = raw; return; }
      img.remove();
    };
    box.appendChild(img);
    img.src = url;
  }
  return box;
}
function favButton(ch, cls){
  const b = document.createElement('button');
  const on = favSet(ch.media).has(ch.url);
  b.className = cls + (on ? ' on' : '');
  b.textContent = on ? '★' : '☆';
  b.dataset.url = ch.url; b.dataset.media = ch.media;
  b.setAttribute('aria-label', 'Favorilere ekle/çıkar');
  b.onclick = e => { e.stopPropagation(); toggleFav(ch); };
  return b;
}
function refreshFavButtons(ch){
  $$('.ch-fav,.card-fav').forEach(b => {
    if (b.dataset.url === ch.url && b.dataset.media === ch.media){
      const on = favSet(ch.media).has(ch.url);
      b.textContent = on ? '★' : '☆';
      b.classList.toggle('on', on);
    }
  });
  slots.forEach(s => { if (s.item && s.item.url === ch.url) updateSlotUI(s); });
}
function toggleFav(ch){
  const m = ch.media || media;
  const set = favStores[m];
  if (set.has(ch.url)){ set.delete(ch.url); toast(ch.name + ' favorilerden çıkarıldı'); }
  else { set.add(ch.url); toast('⭐ ' + ch.name + ' favorilere eklendi'); }
  persistFavs(m);
  refreshFavButtons(ch);
  buildChips();
  if (activeCat === 'Favoriler') render();
}

function toggleCardGroup(ch, g){
  if (isRadioItem(ch)){
    const arr = radioPinGroups[g] = radioPinGroups[g] || [null, null, null, null];
    const at = arr.indexOf(ch.url);
    if (at >= 0){ arr[at] = null; toast('G' + g + ' grubundan çıkarıldı: ' + ch.name); }
    else { const free = arr.indexOf(null); if (free < 0){ toast('G' + g + ' grubu dolu (4 ekran)'); return; } arr[free] = ch.url; toast('G' + g + ' grubuna eklendi: ' + ch.name); }
    persistRadioPinGroups(); renderPinGroups(); render(); return;
  }
  if (g === 1){
    if (slots.some(s2 => s2.item && s2.item.url === ch.url)) toast(ch.name + ' zaten canlı (G1) grupta');
    else sendCardToScreen(ch, activeSlot);
    return;
  }
  const arr = pinGroups[g] = pinGroups[g] || Array(6).fill(null);
  const at = arr.indexOf(ch.url);
  if (at >= 0){ arr[at] = null; toast('G' + g + ' grubundan çıkarıldı: ' + ch.name); }
  else { const free = arr.indexOf(null); if (free < 0){ toast('G' + g + ' grubu dolu (4 ekran)'); return; } arr[free] = ch.url; toast('G' + g + ' E' + (free + 1) + ': ' + ch.name + ' eklendi'); }
  persistPinGroups(); renderPinGroups(); render();
}
function sendCardToScreen(ch, i){
  if (isRadioItem(ch)){
    const g = activePinGroup || 1;
    radioPinGroups[g] = radioPinGroups[g] || [null, null, null, null];
    radioPinGroups[g][i] = ch.url;
    persistRadioPinGroups(); renderPinGroups();
    if (i === 0) startRadio(ch);
    else toast('Radyo G' + g + ' E' + (i + 1) + ' alanına atandı: ' + ch.name);
    render();
    return;
  }
  if (media !== 'tv') switchMedia('tv');
  const need = i === 0 ? '1' : i === 1 ? '2' : i === 2 ? '3' : '4';
  const order = ['1', '2', '3', '4', 'focus'];
  if (order.indexOf(layout) < order.indexOf(need)) setLayout(need);
  setSlotItem(slots[i], ch, true);
  selectSlot(i);
  pokeUI();
  render();
}
function makeCard(ch){
  const card = document.createElement('article');
  const g = effGroup(ch);
  card.className = 'ch-card';
  card.style.setProperty('--gc', groupColor(g));
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', ch.name);
  card.dataset.key = ch.url;
  card.dataset.media = ch.media;
  card.dataset.group = effGroup(ch);
  card.draggable = !!orderEdit;
  card.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !orderEdit) return;
    if (e.target.closest('button')) return;
    const startX = e.clientX, startY = e.clientY;
    let dragging = false, ghost = null;
    const moveH = ev => {
      if (!dragging){
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 12) return;
        dragging = true;
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost2';
        ghost.innerHTML = (ch.logo ? '<img alt="" src="' + esc(ch.logo) + '">' : '') + '<span>' + esc(ch.name) + '</span>';
        document.body.appendChild(ghost);
        card.classList.add('drag-src');
      }
      ev.preventDefault();
      ghost.style.left = ev.clientX + 'px';
      ghost.style.top = ev.clientY + 'px';
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const tc = el && el.closest ? el.closest('.ch-card') : null;
      if (tc && tc !== card && tc.dataset.group === card.dataset.group){
        const rect = tc.getBoundingClientRect();
        const midX = rect.left + rect.width / 2, midY = rect.top + rect.height / 2;
        const after = Math.abs(ev.clientX - midX) > Math.abs(ev.clientY - midY) ? (ev.clientX > midX) : (ev.clientY > midY);
        if (after) tc.after(card); else tc.before(card);
      }
    };
    const upH = () => {
      window.removeEventListener('pointermove', moveH);
      window.removeEventListener('pointerup', upH);
      if (!dragging) return;
      suppressCardClickUntil = Date.now() + 500;
      if (ghost) ghost.remove();
      card.classList.remove('drag-src');
    };
    window.addEventListener('pointermove', moveH, { passive: false });
    window.addEventListener('pointerup', upH);
  });
  card.addEventListener('dragstart', e => {
    card.classList.add('drag-src');
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', 'sort:' + ch.url);
    } catch(err){}
  });
  card.addEventListener('dragend', () => card.classList.remove('drag-src'));
  card.addEventListener('dragover', e => {
    if (!orderEdit) return;
    e.preventDefault();
    const src = document.querySelector('.ch-card.drag-src');
    if (!src || src === card || src.dataset.group !== card.dataset.group) return;
    const rect = card.getBoundingClientRect();
    const midX = rect.left + rect.width / 2, midY = rect.top + rect.height / 2;
    const after = Math.abs(e.clientX - midX) > Math.abs(e.clientY - midY) ? (e.clientX > midX) : (e.clientY > midY);
    if (after) card.after(src); else card.before(src);
  });

  const live = document.createElement('span');
  live.className = 'card-live';
  live.textContent = isRadioItem(ch) ? 'ÇALIYOR' : 'EKRANDA';

  const name = document.createElement('div'); name.className = 'card-name'; name.textContent = ch.name;
  const sub = document.createElement('div'); sub.className = 'card-sub';
  sub.innerHTML = '<span class="gdot"></span><span>' + esc(g) + '</span>';
  card.appendChild(logoBoxFor(ch, 'card-logo'));
  card.appendChild(name);
  const moves = document.createElement('div');
  moves.className = 'card-moves';
  const upB = document.createElement('button');
  upB.className = 'card-move'; upB.textContent = '↑'; upB.title = 'Yukarı taşı';
  upB.onclick = e => { e.stopPropagation(); moveCardInDom(card, -1); };
  const dnB = document.createElement('button');
  dnB.className = 'card-move'; dnB.textContent = '↓'; dnB.title = 'Aşağı taşı';
  dnB.onclick = e => { e.stopPropagation(); moveCardInDom(card, 1); };
  moves.append(upB, dnB);
  card.appendChild(moves);
  card.appendChild(sub);
  const tags = document.createElement('div');
  tags.className = 'card-tags';
  const isRad = isRadioItem(ch);
  const inGrp = gi => {
    if (isRad) return (radioPinGroups[gi] || []).includes(ch.url);
    if (gi === 1) return slots.some(s2 => s2.item && s2.item.url === ch.url);
    return (pinGroups[gi] || []).includes(ch.url);
  };
  const onScr = ei => isRad ? (ei === 0 && bg.item && bg.item.url === ch.url) : (slots[ei] && slots[ei].item && slots[ei].item.url === ch.url);
  for (let gi = 1; gi <= 4; gi++){
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tag-btn' + (inGrp(gi) ? ' on-g' : '');
    b.textContent = 'G' + gi;
    b.title = 'G' + gi + ' grubuna ekle / çıkar';
    b.setAttribute('aria-label', ch.name + ' G' + gi);
    b.onclick = e => { e.stopPropagation(); toggleCardGroup(ch, gi); };
    tags.appendChild(b);
  }
  const tagSep = document.createElement('span'); tagSep.className = 'tag-sep'; tags.appendChild(tagSep);
  for (let ei = 0; ei < 4; ei++){
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tag-btn' + (onScr(ei) ? ' on-e' : '');
    b.textContent = 'E' + (ei + 1);
    b.title = 'E' + (ei + 1) + ' ekranına ver';
    b.setAttribute('aria-label', ch.name + ' E' + (ei + 1));
    b.onclick = e => { e.stopPropagation(); sendCardToScreen(ch, ei); };
    tags.appendChild(b);
  }
  card.appendChild(tags);
  const watchEl = document.createElement('div');
  watchEl.className = 'card-watch' + (watchSecOf(ch) > 0 ? '' : ' hidden');
  watchEl.dataset.url = ch.url; watchEl.dataset.media = ch.media;
  watchEl.textContent = watchSecOf(ch) > 0 ? '⏱ ' + fmtDur(watchSecOf(ch)) : '';
  card.appendChild(watchEl);
  if (!isRadioItem(ch)){
    const ni = epgNow(ch);
    const nowEl = document.createElement('div');
    nowEl.className = 'card-now';
    nowEl.dataset.role = 'cardnow';
    nowEl.textContent = ni ? ni.p.title : '';
    card.appendChild(nowEl);
  }
  const infoBtn = document.createElement('button');
  infoBtn.className = 'card-info';
  infoBtn.innerHTML = svgIcon('info');
  infoBtn.title = 'Yayın bilgisi';
  infoBtn.setAttribute('aria-label', ch.name + ' bilgisi');
  infoBtn.onclick = e => { e.stopPropagation(); openInfoFor(ch); };
  card.appendChild(infoBtn);
  if (activeCat === 'Son İzlenen'){
    const rm = document.createElement('button');
    rm.className = 'card-remove';
    rm.textContent = '×';
    rm.title = 'Geçmişten çıkar';
    rm.setAttribute('aria-label', ch.name + ' geçmişten çıkar');
    rm.onclick = e => { e.stopPropagation(); removeRecent(ch); };
    card.appendChild(rm);
  }
  const cornerBtn = document.createElement('button');
  if (activeCat === 'Silinen'){
    cornerBtn.className = 'card-restore';
    cornerBtn.textContent = '↩';
    cornerBtn.title = 'Geri yükle';
    cornerBtn.setAttribute('aria-label', ch.name + ' geri yükle');
    cornerBtn.onclick = e => { e.stopPropagation(); restoreItem(ch); };
  } else {
    cornerBtn.className = 'card-hide';
    cornerBtn.innerHTML = svgIcon('trash');
    cornerBtn.title = 'Sil (geçici kaldır)';
    cornerBtn.setAttribute('aria-label', ch.name + ' geçici kaldır');
    cornerBtn.onclick = e => { e.stopPropagation(); hideItem(ch); };
  }
  card.appendChild(cornerBtn);
  const grpBtn = document.createElement('button');
  grpBtn.className = 'card-group';
  grpBtn.innerHTML = svgIcon('tag');
  grpBtn.title = 'Grubu değiştir';
  grpBtn.setAttribute('aria-label', ch.name + ' grubunu değiştir');
  grpBtn.onclick = e => { e.stopPropagation(); showGroupMenu(ch); };
  card.appendChild(grpBtn);
  const more = document.createElement('button');
  more.className = 'card-more';
  more.type = 'button';
  more.textContent = '⋯';
  more.setAttribute('aria-label', ch.name + ' seçenekleri');
  more.onclick = e => {
    e.stopPropagation();
    const dialog = document.createElement('dialog');
    dialog.className = 'design-card-dialog';
    const heading = document.createElement('h3');
    heading.textContent = ch.name;
    dialog.append(heading);
    [[infoBtn, 'Yayın bilgisi'], [grpBtn, 'Grubu değiştir'],
      [cornerBtn, activeCat === 'Silinen' ? 'Geri yükle' : 'Gizle']].forEach(([original, label]) => {
      const action = document.createElement('button');
      action.textContent = label;
      action.onclick = () => { dialog.close(); original.click(); };
      dialog.append(action);
    });
    const close = document.createElement('button');
    close.textContent = 'Kapat';
    close.onclick = () => dialog.close();
    dialog.append(close);
    dialog.addEventListener('close', () => { dialog.remove(); more.focus(); }, {once:true});
    dialog.addEventListener('click', ev => { if (ev.target === dialog) dialog.close(); });
    document.body.append(dialog);
    dialog.showModal();
  };
  card.append(live, favButton(ch, 'card-fav'), more);
  card.onclick = () => { if (orderEdit || Date.now() < suppressCardClickUntil) return; loadItem(ch); };
  card.onkeydown = e => { if (e.target === card && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); loadItem(ch); } };
  return card;
}

function removeRecent(ch){
  const m = ch.media || media;
  recentStores[m] = recentStores[m].filter(u => u !== ch.url);
  persistRecent(m);
  buildChips();
  render();
  toast(ch.name + ' geçmişten çıkarıldı');
}
function clearRecent(){
  recentStores[media] = [];
  persistRecent(media);
  buildChips();
  render();
  toast(media==='radio' ? 'Son dinlenenler temizlendi' : 'Son izlenenler temizlendi');
}
let __undoTimer = null;
function hideItem(ch, opts){
  opts = opts || {};
  const m = ch.media || media;
  const msg = opts.msg || 'Kanal gizlendi';
  const undoMsg = opts.undoMsg || 'Geri alındı';
  hiddenStores[m].add(ch.url);
  favStores[m].delete(ch.url);
  persistHidden(m); persistFavs(m);
  if (m === 'radio') { if (bg.item && bg.item.url === ch.url) stopRadio(); }
  slots.forEach(s => { if (s.item && s.item.url === ch.url && (s.item.media || 'tv') === m) clearSlot(s); });
  render(); updateCounts(); refreshInuse();
  try{ clearTimeout(__undoTimer); }catch(_){}
  const t = $('#toast');
  if(t){
    t.innerHTML = '';
    const span = document.createElement('span'); span.textContent = msg + ' ';
    const b = document.createElement('button');
    b.type='button'; b.textContent='Geri al';
    b.style.cssText='margin-left:8px;border:1px solid #555;background:#222;color:#fff;border-radius:8px;padding:4px 8px;cursor:pointer;font:inherit';
    b.onclick = (e)=>{ e.preventDefault(); e.stopPropagation(); try{ clearTimeout(__undoTimer); }catch(_){ } restoreItem(ch, {silent:true}); toast(undoMsg); };
    t.append(span,b);
    t.dataset.undo = '1';
    t.classList.remove('hidden');
    __undoTimer = setTimeout(()=>{ try{ if(t.dataset.undo==='1'){ t.classList.add('hidden'); t.textContent=''; delete t.dataset.undo; } }catch(_){ } }, 5000);
  } else {
    toast(msg);
  }
}
function restoreItem(ch, opts){
  opts = opts || {};
  const m = ch.media || media;
  hiddenStores[m].delete(ch.url);
  persistHidden(m); render(); updateCounts();
  if(opts.silent){ const t=$('#toast'); if(t){ try{ clearTimeout(__undoTimer); }catch(_){ } delete t.dataset.undo; t.classList.add('hidden'); t.textContent=''; } return; }
  toast('Kanal geri alındı');
}
function restoreAllHidden(){
  hiddenStores[media].clear();
  persistHidden(media);
  buildChips(); render();
  toast('↩ Gizlenen öğeler geri yüklendi');
}
function toggleHiddenLock(){
  hiddenLocked = !hiddenLocked;
  store.set('tv_hidden_locked', hiddenLocked ? '1' : '0');
  buildChips(); render();
  toast(hiddenLocked ? '🔒 Silinen kilitlendi' : '🔓 Silinen açıldı');
}
let customGroups = { tv:[], radio:[] };
try { const cg = JSON.parse(store.get('tv_custom_groups', '{}')); if (cg && typeof cg === 'object'){ if (Array.isArray(cg.tv)) customGroups.tv = cg.tv.filter(g => typeof g === 'string'); if (Array.isArray(cg.radio)) customGroups.radio = cg.radio.filter(g => typeof g === 'string'); } } catch(e){}
const persistCustomGroups = () => store.set('tv_custom_groups', JSON.stringify(customGroups));
function addCustomGroup(m, name){
  if (!name) return;
  if (!customGroups[m].includes(name)){ customGroups[m].push(name); persistCustomGroups(); }
}
function mediaGroups(m){
  const set = new Set(customGroups[m] || []);
  getAll(m).forEach(c => set.add(effGroup(c)));
  const order = m === 'radio' ? RADIO_GROUP_ORDER : TV_GROUP_ORDER;
  return orderedGroups([...set], m);
}
let groupMenuTarget = null;
function showGroupMenu(ch){
  const menu = $('#groupMenu');
  if (!menu) return;
  groupMenuTarget = ch || null;
  const m = ch ? (ch.media || media) : media;
  $('#gmTitle').textContent = ch ? (ch.name + ' — grup seç') : 'Yeni grup oluştur';
  const list = $('#gmList');
  list.innerHTML = '';
  const counts = new Map();
  getAll(m).forEach(c => { const g = effGroup(c); counts.set(g, (counts.get(g) || 0) + 1); });
  const cur = ch ? effGroup(ch) : null;
  mediaGroups(m).forEach(g => {
    const b = document.createElement('button');
    b.className = 'gm-item' + (g === cur ? ' current' : '');
    b.style.setProperty('--gc', groupColor(g));
    b.innerHTML = '<span class="gdot" style="background:' + groupColor(g) + '"></span>' + esc(groupEmoji(g) + ' ' + g) + '<span class="gm-count">' + (counts.get(g) || 0) + '</span>' + (g === cur ? '<span>✓</span>' : '');
    b.onclick = () => {
      if (ch) assignGroup(ch, g);
      hideGroupMenu();
    };
    const row = document.createElement('div');
    row.className = 'gm-row';
    const upBtn = document.createElement('button');
    upBtn.className = 'gm-move'; upBtn.textContent = '↑'; upBtn.title = 'Grubu yukarı taşı';
    upBtn.onclick = e => { e.stopPropagation(); moveGroupOrder(m, g, -1); buildChips(); render(); showGroupMenu(ch); };
    const dnBtn = document.createElement('button');
    dnBtn.className = 'gm-move'; dnBtn.textContent = '↓'; dnBtn.title = 'Grubu aşağı taşı';
    dnBtn.onclick = e => { e.stopPropagation(); moveGroupOrder(m, g, 1); buildChips(); render(); showGroupMenu(ch); };
    row.append(b, upBtn, dnBtn);
    list.appendChild(row);
  });
  const defBtn = $('#gmDefault');
  const hasOverride = ch && groupOverrides[ch.media || media] && groupOverrides[ch.media || media][ch.url];
  defBtn.classList.toggle('hidden', !hasOverride);
  defBtn.onclick = () => {
    if (!ch) return;
    const mm = ch.media || media;
    if (groupOverrides[mm]) delete groupOverrides[mm][ch.url];
    persistGroupOverrides();
    afterGroupChange(ch);
    hideGroupMenu();
    toast('Grup varsayılana döndü');
  };
  menu.classList.remove('hidden');
  const inp = $('#gmInput');
  if (inp) inp.value = '';
}
function hideGroupMenu(){ const m = $('#groupMenu'); if (m) m.classList.add('hidden'); }
function createGroupFromMenu(){
  const inp = $('#gmInput');
  const name = inp ? inp.value.trim().slice(0, 32) : '';
  if (!name){ toast('Önce grup adı yazın'); return; }
  const m = groupMenuTarget ? (groupMenuTarget.media || media) : media;
  addCustomGroup(m, name);
  if (groupMenuTarget) assignGroup(groupMenuTarget, name);
  else { buildChips(); render(); toast('🏷️ "' + name + '" grubu oluşturuldu'); }
  hideGroupMenu();
}
$('#gmClose').onclick = hideGroupMenu;
$('#gmAdd').onclick = createGroupFromMenu;
$('#gmInput').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); createGroupFromMenu(); } });
$('#btnNewGroup').onclick = () => showGroupMenu(null);
document.addEventListener('click', e => {
  const menu = $('#groupMenu');
  if (menu && !menu.classList.contains('hidden') && !e.target.closest('#groupMenu,.card-group,#btnNewGroup')) hideGroupMenu();
});
let pinGroups = { 2: Array(6).fill(null), 3: Array(6).fill(null), 4: Array(6).fill(null) };
try { const pg = JSON.parse(store.get('tv_pin_groups', '{}')); if (pg && typeof pg === 'object'){ [2, 3, 4].forEach(n => { if (Array.isArray(pg[n])) pinGroups[n] = Array.from({length:6}, (_,i) => pg[n][i] || null); }); } } catch(e){}
const persistPinGroups = () => store.set('tv_pin_groups', JSON.stringify(pinGroups));
let radioPinGroups = { 1: [null, null, null, null], 2: [null, null, null, null], 3: [null, null, null, null], 4: [null, null, null, null] };
try { const rg = JSON.parse(store.get('tv_radio_pin_groups', '{}')); if (rg && typeof rg === 'object'){ [1, 2, 3, 4].forEach(n => { if (Array.isArray(rg[n])) radioPinGroups[n] = [0, 1, 2, 3].map(i => rg[n][i] || null); }); } } catch(e){}
const persistRadioPinGroups = () => store.set('tv_radio_pin_groups', JSON.stringify(radioPinGroups));
function radioPinFor(g, i){
  const u = (radioPinGroups[g] || [])[i];
  return u ? (radios.find(c => c.url === u) || { name: 'Bilinmiyor', url: u, media: 'radio', group: 'Genel', logo: '' }) : null;
}
let activePinGroup = parseInt(store.get('tv_pin_active', '1'), 10) || 1;
if (![1, 2, 3].includes(activePinGroup)) activePinGroup = 1;
function pinChannelFor(g, i){
  if (g === 1){ const s = slots[i]; return (s && s.item) || null; }
  const u = (pinGroups[g] || [])[i];
  return u ? (channels.find(c => c.url === u) || { name: 'Bilinmiyor', url: u, media: 'tv', group: 'Genel', logo: '' }) : null;
}
function activatePinGroup(n){
  activePinGroup = n;
  store.set('tv_pin_active', String(n));
  renderPinGroups();
  const chans = n === 1
    ? slots.map(s => s && s.item ? s.item : null).filter(Boolean)
    : (pinGroups[n] || []).map(u => u ? channels.find(c => c.url === u) : null).filter(Boolean);
  if (!chans.length){ toast('Bu grup boş — kanalları şeride sürükleyerek ekleyin'); return; }
  if (media !== 'tv') switchMedia('tv');
  const lay = chans.length === 1 ? '1' : chans.length === 2 ? '2' : chans.length === 3 ? '3' : chans.length <= 4 ? '4' : '6';
  setLayout(lay);
  const vis = visibleSlotsFor(lay);
  slots.forEach(s => { if (!vis.includes(s.idx) && s.item) clearSlot(s); });
  chans.forEach((ch, i) => { if(slots[i]) setSlotItem(slots[i], ch, true); });
  selectSlot(0);
  toast('Grup ' + n + ' oynatılıyor (' + chans.length + ' ekran)');
}
function renderRadioGroups(){
  const wrap = $('#pinGroups');
  if (!wrap) return;
  wrap.innerHTML = '';
  $$('.pin-sel').forEach(b => b.classList.toggle('active', Number(b.dataset.pingroup) === activePinGroup));
  [1, 2, 3].forEach(g => {
    const grp = document.createElement('div');
    grp.className = 'pin-group' + (g === activePinGroup ? ' active' : '');
   for (let i = 0; i < 6; i++){
      const ch = radioPinFor(g, i);
      const b = document.createElement('button');
      b.className = 'mini-slot pin-mini radio-mini';
      b.style.setProperty('--gc', ch ? groupColor(effGroup(ch)) : '#333333');
      b.dataset.pingroup = g;
      b.dataset.pinindex = i;
      b.title = ch ? ('G' + g + ' E' + (i + 1) + ': ' + ch.name) : ('G' + g + ' E' + (i + 1) + ' boş — radyo seçmek için dokunun');
      const logoHtml = '<span class="pin-logo-wrap"><span class="ms-logo-fallback">' + esc(ch ? initials(ch.name) : 'R') + '</span>' + (ch && ch.logo ? '<img alt="" src="' + esc(logoUrlOf(ch)) + '" referrerpolicy="no-referrer" onerror="if(!this.dataset.r&&this.src.startsWith(\'https://\')){this.dataset.r=1;this.src=this.src.replace(\'https://\',\'http://\');}else{this.remove()}" loading="eager">' : '') + '</span>';
      b.innerHTML = '<span class="ms-badge">' + (i + 1) + '</span>' + logoHtml + '<span class="ms-name">' + esc(ch ? ch.name : 'Boş') + '</span>';
      b.onclick = () => openPinPicker(g, i, 'radio');
      grp.appendChild(b);
    }
    wrap.appendChild(grp);
  });
}
let pinTab = 'tv';
let pinOpen = false;
function syncPinTabs(){
  $$('.pin-tab').forEach(b => { const on = b.dataset.pintab === pinTab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.setAttribute('aria-expanded', String(pinOpen && on)); });
  const sel = $('#pinArea .pin-selector');
  if (sel) sel.classList.toggle('radio-mode', pinTab === 'radio');
  const open = !!pinOpen;
  const pg = $('#pinGroups'); if (pg) pg.classList.toggle('hidden', !open);
  if (sel) sel.classList.toggle('hidden', !open);
}
function renderPinGroups(){
  const wrap = $('#pinGroups');
  if (!wrap) return;
  syncPinTabs();
  if (pinTab === 'radio'){ renderRadioGroups(); return; }
  wrap.innerHTML = '';
  $$('.pin-sel').forEach(b => b.classList.toggle('active', Number(b.dataset.pingroup) === activePinGroup));
  [1, 2, 3].forEach(g => {
    const grp = document.createElement('div');
    grp.className = 'pin-group' + (g === activePinGroup ? ' active' : '');
     for (let i = 0; i < 6; i++){
      const ch = pinChannelFor(g, i);
      const locked = g === 1 ? !!(slots[i] && slots[i].locked) : false;
      const b = document.createElement('button');
      b.className = 'mini-slot pin-mini' + (g === 1 && i === activeSlot ? ' active' : '') + (locked ? ' locked' : '');
      b.style.setProperty('--gc', ch ? groupColor(effGroup(ch)) : '#333333');
      b.dataset.pingroup = g;
      b.dataset.pinindex = i;
      b.title = ch ? ('G' + g + ' E' + (i + 1) + ': ' + ch.name) : ('G' + g + ' E' + (i + 1) + ' boş — kanal seçmek için dokunun');
      const logoHtml = '<span class="pin-logo-wrap"><span class="ms-logo-fallback">' + esc(ch ? initials(ch.name) : 'TV') + '</span>' + (ch && ch.logo ? '<img alt="" src="' + esc(logoUrlOf(ch)) + '" referrerpolicy="no-referrer" onerror="if(!this.dataset.r&&this.src.startsWith(\'https://\')){this.dataset.r=1;this.src=this.src.replace(\'https://\',\'http://\');}else{this.remove()}" loading="eager">' : '') + '</span>';
      b.innerHTML = '<span class="ms-badge">' + (i + 1) + '</span>' + logoHtml + '<span class="ms-name">' + esc(ch ? ch.name : 'Boş') + '</span>';
      if (g === 1){
        const lk = document.createElement('button');
        lk.className = 'ms-lock';
        lk.textContent = locked ? '🔒' : '🔓';
        lk.title = locked ? 'Kilidi aç' : 'Bu ekranı kilitle';
        lk.onclick = e => { e.stopPropagation(); const s = slots[i]; s.locked = !s.locked; persistSlotLocks(); renderPinGroups(); toast(s.locked ? ('🔒 E' + (i + 1) + ' kilitlendi') : ('🔓 E' + (i + 1) + ' kilidi açıldı')); };
        b.appendChild(lk);
      }
      b.onclick = () => openPinPicker(g, i);
      grp.appendChild(b);
    }
    wrap.appendChild(grp);
  });
}
function renderSlotStrip(){ renderPinGroups(); }
const persistSlotLocks = () => store.set('tv_slot_locks', JSON.stringify(slots.map(s => !!s.locked)));
function placeStatsBar(){
  const bar = $('#statsBar');
  if (!bar) return;
  const home = $('#statsWrapRow');
  if (home && bar.parentElement !== home) home.appendChild(bar);
}
$$('.pin-sel').forEach(b => b.onclick = () => activatePinGroup(Number(b.dataset.pingroup)));
const _btnPlayPinned = $('#btnPlayPinned');
if (_btnPlayPinned) _btnPlayPinned.onclick = () => {
  if (media === 'radio'){
    const u = (radioPinGroups[activePinGroup] || []).find(Boolean);
    const r = u && radios.find(c => c.url === u);
    if (r){ startRadio(r); toast('▶ G' + activePinGroup + ' radyo grubu: ' + r.name); }
    else toast('Bu grup boş — radyo seçmek için bir kutuya dokunun');
    return;
  }
  if (activePinGroup > 1){ activatePinGroup(activePinGroup); return; }
  const vis = visibleSlotsFor(layout);
  let n = 0;
  slots.forEach(s => {
    if (!s.item || !s.locked || !vis.includes(s.idx)) return;
    n++;
    if (!s.started) slotAttach(s, s.srcList[s.srcIdx] || s.item.url);
    else if (s.video.paused) { const p = s.video.play(); if (p && p.catch) p.catch(() => {}); }
  });
  toast(n ? ('▶ ' + n + ' sabit ekran oynatılıyor') : 'Sabitlenmiş ekran yok — kanal seçmek için bir ekran kutusuna dokunun');
};
$$('.pin-tab').forEach(b => b.onclick = () => { const t = b.dataset.pintab || 'tv'; if (pinTab === t) pinOpen = !pinOpen; else { pinTab = t; pinOpen = true; } renderPinGroups(); });
let suppressCardClickUntil = 0;
function pinChannelTo(ch, g, i){
  if (!ch) return;
  if (g === 1){
    const s = slots[i];
    if (!s) return;
    s.locked = true;
    persistPinLocksSafe();
    setSlotItem(s, ch, true);
    try{ store.set('tv_g1_slots', JSON.stringify(slots.map(x=>x.item&&x.item.media!=='radio'?x.item.url:null))); }catch(e){}
    selectSlot(i);
    toast('📌 E' + (i + 1) + ' sabitlendi: ' + ch.name);
  } else {
    pinGroups[g] = pinGroups[g] || Array(6).fill(null);
    pinGroups[g][i] = ch.url;
    persistPinGroups();
    renderPinGroups();
    toast('📌 G' + g + ' E' + (i + 1) + ': ' + ch.name + ' eklendi');
  }
}
function persistPinLocksSafe(){ if (typeof persistSlotLocks === 'function') persistSlotLocks(); }
let pinPickTarget = null;
function openPinPicker(g, i, kind){
  const pending = window.__tvzPendingAssign || null;
  if (pending){
    try{
      if ((kind || 'tv') === 'radio') pinRadioTo(pending, g, i); else pinChannelTo(pending, g, i);
      toast((pending.name || 'Kanal') + ' -> G' + g + ' E' + (i + 1));
      window.__tvzPendingAssign = null;
      try{ if(typeof activePinGroup!=='undefined') activePinGroup = g; }catch(_){ }
      try{ if(typeof store!=='undefined' && store.set) store.set('tv_pin_active', String(g)); }catch(_){ }
      renderPinGroups();
      if (typeof render === 'function') render();
      try{
        if((kind||'tv') !== 'radio' && typeof activatePinGroup==='function') activatePinGroup(g);
      }catch(_){ }
    }catch(e){ console.warn(e); }
    return;
  }
  pinPickTarget = { g, i, kind: kind || 'tv' };
  pinTab = pinPickTarget.kind;
  syncPinTabs();
  updatePinPickerHead();
  const inp = $('#pinPickerSearch'); if(inp) inp.value = '';
  renderPinPickerList('');
  const pk = $('#pinPicker');
  if(!pk){ toast('Seçimi kanal satırındaki G / E etiketleriyle yapın'); return; }
  pk.classList.remove('hidden');
  // Kanal listesi altinda gorunsun
  const grid = $('#tileGrid'); if (grid && grid.parentElement && pk.parentElement !== grid.parentElement) grid.parentElement.appendChild(pk);
  setTimeout(() => { try { if(inp) inp.focus({ preventScroll: true }); pk.scrollIntoView({block:'nearest', behavior:'smooth'}); } catch(e){} }, 40);
}
function updatePinPickerHead(){
  if (!pinPickTarget) return;
  const g = pinPickTarget.g, i = pinPickTarget.i, kind = pinPickTarget.kind;
  const cur = kind === 'radio' ? radioPinFor(g, i) : pinChannelFor(g, i);
  $('#pinPickerTitle').textContent = '📌 G' + g + ' · E' + (i + 1) + ' — ' + (kind === 'radio' ? 'radyo seç' : 'kanal seç');
  $('#pinPickerHint').textContent = cur
    ? ('Şu an: ' + cur.name + ' — değiştirmek için listeden seçin. Pencere açık kalır; kapatmak için ✕ düğmesi, boş alana tıklama veya Esc.')
    : ('Bu ekran boş — eklenecek ' + (kind === 'radio' ? 'radyoyu' : 'kanalı') + ' seçin. Pencere açık kalır; kapatmak için ✕ düğmesi, boş alana tıklama veya Esc.');
  const clr = $('#pinPickerClear');
  clr.classList.toggle('hidden', !cur);
  clr.onclick = () => {
    if (kind === 'radio'){ radioPinGroups[g] = radioPinGroups[g] || [null, null, null, null]; radioPinGroups[g][i] = null; persistRadioPinGroups(); }
    else if (g === 1){ const s = slots[i]; if (s){ s.locked = false; persistSlotLocks(); clearSlot(s); } }
    else { pinGroups[g] = pinGroups[g] || Array(6).fill(null); pinGroups[g][i] = null; persistPinGroups(); }
    renderPinGroups(); updatePinPickerHead(); renderPinPickerList($('#pinPickerSearch').value);
    toast('Ekran boşaltıldı');
  };
}
function closePinPicker(){ const pk = $('#pinPicker'); if (pk) pk.classList.add('hidden'); pinPickTarget = null; }
function renderPinPickerList(q){
  const t = pinPickTarget || { g: 1, i: 0, kind: 'tv' };
  const kind = t.kind;
  const cur = kind === 'radio' ? radioPinFor(t.g, t.i) : pinChannelFor(t.g, t.i);
  const listEl = $('#pinPickerList'); listEl.innerHTML = '';
  const query = (q || '').toLocaleLowerCase('tr-TR').trim();
  let items = (kind === 'radio' ? radios : channels).filter(c => !hiddenSet(kind).has(c.url));
  if (query) items = items.filter(c => (c.name + ' ' + effGroup(c)).toLocaleLowerCase('tr-TR').includes(query));
  if (!items.length){ listEl.innerHTML = '<p class="hint" style="padding:14px 4px">' + (kind === 'radio' ? 'Radyo' : 'Kanal') + ' bulunamadı.</p>'; return; }
  const byGroup = new Map();
  items.forEach(ch => { const g = effGroup(ch); if (!byGroup.has(g)) byGroup.set(g, []); byGroup.get(g).push(ch); });
  const favs = favSet(kind);
  orderedGroups([...byGroup.keys()], kind).forEach(g => {
    const head = document.createElement('div'); head.className = 'pp-group-head';
    head.innerHTML = '<span class="gdot" style="--gc:' + groupColor(g) + ';background:' + groupColor(g) + '"></span>' + esc(g) + '<span class="pp-count">' + byGroup.get(g).length + '</span>';
    listEl.appendChild(head);
    const grid = document.createElement('div'); grid.className = 'pp-grid';
    byGroup.get(g).forEach(ch => {
      const selected = !!cur && ch.url === cur.url;
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'pp-item' + (favs.has(ch.url) ? ' fav' : '') + (selected ? ' selected' : '');
      b.appendChild(logoBoxFor(ch, 'pp-logo'));
      const nm = document.createElement('span'); nm.className = 'pp-name'; nm.textContent = ch.name;
      b.appendChild(nm);
      if (favs.has(ch.url)){ const st = document.createElement('span'); st.className = 'pp-fav'; st.textContent = '★'; b.appendChild(st); }
      if (selected){ const ck = document.createElement('span'); ck.className = 'pp-check'; ck.textContent = '✓'; b.appendChild(ck); }
      b.onclick = () => {
        if (kind === 'radio'){
          radioPinGroups[t.g] = radioPinGroups[t.g] || [null, null, null, null];
          radioPinGroups[t.g][t.i] = ch.url;
          persistRadioPinGroups();
          toast('📌 G' + t.g + ' E' + (t.i + 1) + ': ' + ch.name + ' eklendi');
        } else {
          pinChannelTo(ch, t.g, t.i);
        }
        renderPinGroups(); updatePinPickerHead(); renderPinPickerList($('#pinPickerSearch').value);
      };
      grid.appendChild(b);
    });
    listEl.appendChild(grid);
  });
}
const _clp = $('#closePinPicker'); if (_clp) _clp.onclick = closePinPicker;
const _pps = $('#pinPickerSearch'); if (_pps) _pps.addEventListener('input', e => renderPinPickerList(e.target.value));
document.addEventListener('keydown', e => { const pk = $('#pinPicker'); if (pk && e.key === 'Escape' && !pk.classList.contains('hidden')) closePinPicker(); });
document.addEventListener('click', e => {
  const pk = $('#pinPicker');
  if (!pk || pk.classList.contains('hidden')) return;
  if (pk.contains(e.target)) return;
  if (e.target.closest('.pin-mini') || e.target.closest('#closePinPicker')) return;
  closePinPicker();
});
function loadItem(ch){
  if (isRadioItem(ch)) startRadio(ch);
  else loadTvItem(ch);
}

function refreshInuse(){
  const tvUrls = new Set(slots.filter(s => s.item).map(s => s.item.url));
  $$('.ch-card').forEach(r => {
    const inUse = r.dataset.media === 'tv' ? tvUrls.has(r.dataset.key) : (bg.item && bg.item.url === r.dataset.key);
    r.classList.toggle('inuse', !!inUse);
  });
}

function render(){
  const gridPanel = $('#gridPanel');
  const gridScroll = gridPanel ? gridPanel.scrollTop : 0;

  const list = getFiltered();
  const isRadio = media === 'radio';
  $('#btnGrouped').innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg><span>' + list.length + (isRadio ? ' radyo' : ' kanal') + '</span>';
  $('#emptyTitle').textContent = isRadio ? 'Radyo bulunamadı' : 'Kanal bulunamadı';
  $('#gridEmpty').classList.toggle('hidden', list.length > 0);
  const clearBtn = $('#btnClearRecent');
  if (clearBtn) clearBtn.classList.toggle('hidden', activeCat !== 'Son İzlenen');
  const inHiddenArea = activeCat === 'Silinen';
  const lockBtn = $('#btnLockHidden'), restoreBtn = $('#btnRestoreAll'), lockedBox = $('#hiddenLocked');
  if (lockBtn){ lockBtn.classList.toggle('hidden', !inHiddenArea); lockBtn.innerHTML = svgIcon(hiddenLocked ? 'retry' : 'lock') + '<span>' + (hiddenLocked ? 'Kilidi aç' : 'Kilitle') + '</span>'; }
  if (restoreBtn) restoreBtn.classList.toggle('hidden', !(inHiddenArea && !hiddenLocked && list.length));
  if (lockedBox) lockedBox.classList.toggle('hidden', !(inHiddenArea && hiddenLocked));
  $('#searchInput').placeholder = isRadio ? 'Radyo ara' : 'Kanal ara';
  updateLoading();

  const tileGrid = $('#tileGrid');
  tileGrid.innerHTML = '';
  tileGrid.classList.toggle('flat', !(isGroupedView() && list.length));
  const frag = document.createDocumentFragment();

  if (!(inHiddenArea && hiddenLocked) && isGroupedView() && list.length){
    const byGroup = new Map();
    list.forEach(ch => {
      const g = effGroup(ch);
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push(ch);
    });
    const groups = orderedGroups([...byGroup.keys()]);
    groups.forEach(g => {
      const items = byGroup.get(g);
      const key = media + ':' + g;
      const isClosed = collapsed.has(key);
      const sec = document.createElement('section');
      sec.className = 'group' + (isClosed ? ' closed' : '');
      sec.style.setProperty('--gc', groupColor(g));
      sec.dataset.group = g;
      const head = document.createElement('button');
      head.className = 'group-head';
      head.setAttribute('aria-expanded', isClosed ? 'false' : 'true');
      head.innerHTML = '<span class="group-emoji">' + groupEmoji(g) + '</span><span class="gdot"></span><span class="group-name">' + esc(g) + '</span><span class="group-count">' + items.length + '</span><span class="spacer"></span><svg class="ic group-chev"><use href="#i-chev-d"/></svg>';
      head.onclick = () => {
        if (collapsed.has(key)) collapsed.delete(key); else collapsed.add(key);
        persistCollapsed();
        sec.classList.toggle('closed');
        head.setAttribute('aria-expanded', collapsed.has(key) ? 'false' : 'true');
        syncExpandBtn();
      };
      const bodyEl = document.createElement('div');
      bodyEl.className = 'group-body';
      items.forEach(ch => bodyEl.appendChild(makeCard(ch)));
      sec.append(head, bodyEl);
      frag.appendChild(sec);
    });
  } else if (!(inHiddenArea && hiddenLocked)) {
    list.forEach(ch => frag.appendChild(makeCard(ch)));
  }
  tileGrid.appendChild(frag);

  if (gridPanel) gridPanel.scrollTop = gridScroll;

  syncNav(); syncMediaTabs(); syncToolbar(); syncStageCats(); renderSlotStrip();
  refreshInuse();
}

function syncToolbar(){
  $('#btnGrouped').setAttribute('aria-pressed', grouped ? 'true' : 'false');
  $('#btnExpandAll').classList.toggle('hidden', !isGroupedView());
  syncExpandBtn();
}
function syncExpandBtn(){
  if (!isGroupedView()) return;
  const visibleGroups = $$('.group').map(el => media + ':' + el.dataset.group);
  const anyClosed = visibleGroups.some(k => collapsed.has(k));
  const eb = $('#btnExpandAll');
  eb.innerHTML = svgIcon(anyClosed ? 'chevs-u' : 'chevs-d');
  eb.classList.toggle('is-expand', anyClosed);
  eb.classList.toggle('is-collapse', !anyClosed);
  eb.title = anyClosed ? 'Tüm grupları aç' : 'Tüm grupları kapat';
}
$('#btnGrouped').onclick = () => {
  grouped = !grouped;
  store.set('tv_grouped', grouped ? '1' : '0');
  render();
};
$('#btnClearRecent').onclick = clearRecent;
$('#btnRestoreAll').onclick = restoreAllHidden;
$('#btnLockHidden').onclick = toggleHiddenLock;
$('#btnUnlockHidden').onclick = () => { if (hiddenLocked) toggleHiddenLock(); };
$('#btnExpandAll').onclick = () => {
  const groups = $$('.group').map(el => el.dataset.group);
  const anyClosed = groups.some(g => collapsed.has(media + ':' + g));
  groups.forEach(g => {
    const k = media + ':' + g;
    if (anyClosed) collapsed.delete(k); else collapsed.add(k);
  });
  persistCollapsed();
  render();
  toast(anyClosed ? 'Tüm gruplar açıldı' : 'Tüm gruplar kapatıldı');
};

function buildChips(){
  const all = getAll();
  const hidAll = hiddenSet();
  const allVis = all.filter(c => !hidAll.has(c.url));
  const counts = new Map();
  allVis.forEach(c => { const g = effGroup(c); counts.set(g, (counts.get(g) || 0) + 1); });
  (customGroups[media] || []).forEach(g => { if (!counts.has(g)) counts.set(g, 0); });
  const groups = orderedGroups([...counts.keys()]);
  const defs = [
    { label:'Tümü', count: allVis.length, color:'#e50914' },
    /* Favoriler / Son İzlenen / Silinen: sahne satırının solundaki düğmelerden seçilir */
    ...groups.map(g => ({ label:g, count:counts.get(g), color:groupColor(g) }))
  ];
  const bar = $('#categoryBar'); bar.innerHTML = ''; syncStageCats();
  defs.forEach(def => {
    const b = document.createElement('button');
    b.className = 'chip' + (def.label === activeCat ? ' active' : '');
    b.style.setProperty('--gc', def.color);
    b.innerHTML = '<span class="cdot"></span>' + esc(def.label) + ' <span class="ccount">' + def.count + '</span>';
    b.onclick = () => {
      activeCat = def.label;
      buildChips(); render();
      const gp0 = $('#gridPanel'); if (gp0) gp0.scrollTo({ top: 0 });
    };
    if (def.label !== 'Tümü'){
      b.draggable = true;
      b.dataset.group = def.label;
      b.addEventListener('dragstart', e => { b.classList.add('dragging'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', def.label); } catch(err){} });
      b.addEventListener('dragend', () => {
        b.classList.remove('dragging');
        customGroupOrder[media] = [...bar.querySelectorAll('.chip[data-group]')].map(x => x.dataset.group);
        persistGroupOrder();
        buildChips(); render();
      });
      b.addEventListener('dragover', e => {
        e.preventDefault();
        const dragging = bar.querySelector('.chip.dragging');
        if (!dragging || dragging === b) return;
        const rect = b.getBoundingClientRect();
        if ((e.clientX - rect.left) > rect.width / 2) b.after(dragging); else b.before(dragging);
      });
    }
    bar.appendChild(b);
  });
}

(function initChipsNav(){
  const chipsEl = $('#categoryBar');
  if (!chipsEl) return;
  const prev = $('#btnChipsPrev'), next = $('#btnChipsNext');
  const upd = () => {
    if (prev) prev.disabled = chipsEl.scrollLeft <= 2;
    if (next) next.disabled = chipsEl.scrollLeft >= chipsEl.scrollWidth - chipsEl.clientWidth - 2;
  };
  if (prev) prev.onclick = () => chipsEl.scrollBy({ left: -280, behavior: 'smooth' });
  if (next) next.onclick = () => chipsEl.scrollBy({ left: 280, behavior: 'smooth' });
  chipsEl.addEventListener('scroll', upd, { passive: true });
  chipsEl.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) chipsEl.scrollLeft += e.deltaY; }, { passive: true });
  setTimeout(upd, 300);
})();
function syncStageCats(){
  $$('.stage-cat').forEach(b => b.classList.toggle('active', b.dataset.stagecat === activeCat));
  const all = getAll();
  const hid = hiddenSet();
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('#catFavCount', all.filter(c => favSet().has(c.url) && !hid.has(c.url)).length);
  set('#catRecentCount', recentArr().filter(u => all.some(c => c.url === u && !hid.has(c.url))).length);
  set('#catHiddenCount', hid.size);
  const lk = $('#catHiddenLock');
  if (lk) lk.textContent = hiddenLocked ? ' 🔒' : '';
}
$$('.stage-cat').forEach(b => b.onclick = () => {
  activeCat = b.dataset.stagecat;
  buildChips(); render();
});
function syncNav(){
  $$('[data-nav]').forEach(b => {
    const n = b.dataset.nav;
    let active = false;
    if (n === 'all') active = media === 'tv' && activeCat === 'Tümü';
    else if (n === 'radio') active = media === 'radio' && activeCat === 'Tümü';
    else if (n === 'fav') active = activeCat === 'Favoriler';
    else if (n === 'recent') active = activeCat === 'Son İzlenen';
    else if (n === 'guide') active = !$('#guidePanel').classList.contains('hidden');
    b.classList.toggle('active', active);
  });
}
function syncMediaTabs(){
  $$('.media-tab').forEach(b => {
    const active = b.dataset.media === media;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

/* ================= medya değişimi ================= */
function switchMedia(m){
  if (media === m){
    activeCat = 'Tümü';
    buildChips(); render();
    return;
  }
  media = m;
  activeCat = 'Tümü';
  query = ''; $('#searchInput').value = ''; $('#clearSearch').classList.add('hidden');
  const radioMode = m === 'radio';
  stageEl.classList.toggle('hidden', radioMode);
  $('#radioStage').classList.toggle('hidden', !radioMode);
  const toolbar = document.querySelector('.stage-toolbar');
  if (toolbar) toolbar.classList.toggle('hidden', radioMode);
  if (radioMode) suspendTvSlots();
  else resumeTvSlots();
  updateRadioStage();
  pinTab = radioMode ? 'radio' : 'tv';
  buildChips(); render(); syncMediaTabs(); syncNav(); placeStatsBar();
  
  const gp = $('#gridPanel'); if (gp) gp.scrollTop = 0;
  placeBgBar();
  selectSlot(activeSlot);
}
$$('.media-tab').forEach(b => b.onclick = () => switchMedia(b.dataset.media));

/* ================= adım (önceki/sonraki) ================= */
function step(dir){
  if (media === 'radio'){
    const filtered = panelOrderList();
    const base = filtered.length ? filtered : radios;
    if (!base.length) return;
    const i = base.findIndex(c => bg.item && c.url === bg.item.url);
    const next = i < 0 ? (dir > 0 ? base[0] : base[base.length - 1]) : base[(i + dir + base.length) % base.length];
    if (next) startRadio(next);
    return;
  }
  const slot = slots[activeSlot];
  stepSlot(slot, dir);
}

/* ================= bilgi sayfası ================= */
function itemIsPlaying(ch){
  if (!ch) return false;
  if (isRadioItem(ch)) return !!bg.item && bg.item.url === ch.url && bg.playing;
  return slots.some(s => s.item && s.item.url === ch.url && s.playing);
}
function itemInUse(ch){
  if (!ch) return false;
  if (isRadioItem(ch)) return !!bg.item && bg.item.url === ch.url;
  return slots.some(s => s.item && s.item.url === ch.url);
}
function updateInfoSheet(ch){
  if (!ch) return;
  infoCh = ch;
  $('#infoName').textContent = ch.name;
  const cat = effGroup(ch);
  $('#infoCat').textContent = cat;
  $('#infoCat2').textContent = cat;
  const dot = $('#infoDot');
  dot.style.setProperty('--gc', groupColor(cat));
  dot.style.background = groupColor(cat);
  $('#infoType').textContent = isRadioItem(ch) ? '📻 Radyo' : '📺 TV kanalı';
  $('#infoSource').textContent = isRadioItem(ch) ? 'Radio Browser (doğrulanmış yayın)' : (store.get('tv_custom_m3u','') ? 'Kendi M3U listeniz' : 'iptv-org (doğrulanmış yayın)');
  $('#infoStatus').textContent = itemIsPlaying(ch) ? 'Oynatılıyor' : (itemInUse(ch) ? 'Ekranda (duraklatıldı)' : 'Yayın hazır');
  $('#infoEngine').textContent = isRadioItem(ch) && !isHlsSrc(ch.url) ? 'Tarayıcı (audio)' : ((window.Hls && Hls.isSupported()) ? 'HLS.js' : 'Tarayıcı (native HLS)');
  const iw = $('#infoWatch'); if (iw) iw.textContent = watchSecOf(ch) > 0 ? fmtDur(watchSecOf(ch)) : '—';
  const box = $('#infoLogo'); box.innerHTML = '';
  if (ch.logo){ const img = document.createElement('img'); img.src = ch.logo; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.onerror = () => { box.textContent = initials(ch.name); }; box.appendChild(img); }
  else box.textContent = initials(ch.name);
  $('#infoEpg').classList.toggle('hidden', isRadioItem(ch));
  $('#btnOpenGuide').classList.toggle('hidden', isRadioItem(ch));
  $('#infoHint').textContent = isRadioItem(ch) ? 'Bu radyo için program rehberi yoktur. Yayın adresini kopyalayıp başka oynatıcıda kullanabilirsiniz.' : 'Yayın durumu ve program bilgisi.';
  buildGroupOptions(ch);
  updateInfoEpg(ch);
}
function updateInfoEpg(ch){
  ch = ch || infoCh; if (!ch) return;
  const ni = epgNow(ch);
  const nowEl = $('#infoNow'), nowTime = $('#infoNowTime'), nextEl = $('#infoNext'), nextTime = $('#infoNextTime');
  if (!nowEl) return;
  nowEl.textContent = ni ? ni.p.title : '—';
  nowTime.textContent = ni ? fmtRange(ni.p) : 'Bu kanal için program bilgisi yok';
  nextEl.textContent = ni && ni.next ? ni.next.title : '—';
  nextTime.textContent = ni && ni.next ? fmtRange(ni.next) : '';
}
function buildGroupOptions(ch){
  const sel = $('#infoGroupSel');
  if (!sel || !ch) return;
  const m = ch.media || media;
  const order = groupOrder();
  const present = new Set(getAll(m).map(c => effGroup(c)));
  const orig = trGroup(ch.group);
  const cur = effGroup(ch);
  const groups = [...present].filter(g => g !== orig).sort((x, y) => {
    const ix = order.indexOf(x), iy = order.indexOf(y);
    return ((ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy)) || x.localeCompare(y, 'tr');
  });
  sel.innerHTML = '';
  const o0 = document.createElement('option'); o0.value = ''; o0.textContent = orig + ' (varsayılan)'; sel.appendChild(o0);
  groups.forEach(g => { const o = document.createElement('option'); o.value = g; o.textContent = groupEmoji(g) + ' ' + g; sel.appendChild(o); });
  const oN = document.createElement('option'); oN.value = '__new__'; oN.textContent = '+ Yeni grup oluştur…'; sel.appendChild(oN);
  sel.value = (groupOverrides[m] && groupOverrides[m][ch.url]) ? cur : '';
}
function afterGroupChange(ch){
  buildChips(); render();
  slots.forEach(s => { if (s.item && s.item.url === ch.url) updateTileMeta(s); });
  if (bg.item && bg.item.url === ch.url) updateBgUI();
  updateInfoSheet(ch);
}
function assignGroup(ch, g){
  const m = ch.media || media;
  addCustomGroup(m, g);
  groupOverrides[m] = groupOverrides[m] || {};
  groupOverrides[m][ch.url] = g;
  persistGroupOverrides();
  afterGroupChange(ch);
  toast('🏷️ ' + ch.name + ' → ' + g);
}
$('#infoGroupSel').onchange = e => {
  const ch = infoCh; if (!ch) return;
  const v = e.target.value;
  const m = ch.media || media;
  if (v === '__new__'){
    const name = window.prompt('Yeni grup adı:');
    if (!name || !name.trim()){ buildGroupOptions(ch); return; }
    assignGroup(ch, name.trim().slice(0, 32));
  } else if (v === ''){
    if (groupOverrides[m]) delete groupOverrides[m][ch.url];
    persistGroupOverrides();
    afterGroupChange(ch);
    toast('Grup varsayılana döndü');
  } else assignGroup(ch, v);
};
function openInfoFor(ch){
  updateInfoSheet(ch);
  $('#infoSheet').classList.remove('hidden');
  const c = $('#closeInfo'); if (c) c.focus({ preventScroll:true });
}
$('#closeInfo').onclick = () => $('#infoSheet').classList.add('hidden');
$('#infoSheet').addEventListener('click', e => { if (e.target.id === 'infoSheet') $('#infoSheet').classList.add('hidden'); });
$('#btnCopyUrl').onclick = async () => {
  const ch = infoCh; if (!ch) return;
  try { await navigator.clipboard.writeText(ch.url || ''); toast('Yayın adresi kopyalandı'); }
  catch(e){
    const ta = document.createElement('textarea'); ta.value = ch.url || ''; document.body.appendChild(ta);
    ta.select(); try { document.execCommand('copy'); toast('Yayın adresi kopyalandı'); } catch(err){ toast('Kopyalama başarısız'); }
    ta.remove();
  }
};
$('#btnShareCh').onclick = async () => {
  const ch = infoCh; if (!ch) return;
  const data = { title:'Tvizle — ' + ch.name, text: ch.name + (isRadioItem(ch) ? ' radyosunu Tvizle ile dinle' : ' kanalını Tvizle ile izle'), url: location.href };
  if (navigator.share){ try { await navigator.share(data); } catch(e){} }
  else { try { await navigator.clipboard.writeText(location.href); toast('Sayfa adresi kopyalandı'); } catch(e){ toast('Paylaşılamadı'); } }
};

/* ================= yayın akışı ================= */
let guideDay = 0;
let guideCh = null;
function syncGuideBtn(){
  const b = $('#btnGuideStage');
  if (b) b.classList.toggle('active', !$('#guidePanel').classList.contains('hidden'));
}
function openGuide(){
  guideDay = 1;
  const slotItem = slots[0] && slots[0].item && !isRadioItem(slots[0].item) ? slots[0].item : null;
  guideCh = (media === 'tv' && slots[activeSlot] && slots[activeSlot].item) ? slots[activeSlot].item : (slotItem || lastTv || channels[0] || null);
  renderGuide();
  $('#guidePanel').classList.remove('hidden');
  const gpEl = $('#guidePanel'); if (gpEl) gpEl.scrollIntoView({ behavior:'smooth', block:'nearest' });
  syncNav(); syncGuideBtn();
  if (!epg) initEpg();
}
function closeGuide(){ $('#guidePanel').classList.add('hidden'); syncNav(); syncGuideBtn(); }
function guideDays(){
  const out = [];
  for (let i = -1; i < 3; i++){
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); out.push(d);
  }
  return out;
}
function renderGuide(){
  const ch = guideCh || lastTv || (slots[0] ? slots[0].item : null);
  $('#guideChannel').textContent = ch ? ch.name : 'Kanal seçilmedi';
  const list = epgLookup(ch);
  const tabs = $('#guideTabs'); tabs.innerHTML = '';
  const days = guideDays();
  days.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = 'guide-tab' + (guideDay === i ? ' on' : '');
    b.textContent = i === 0 ? 'Dün ' + d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : i === 1 ? 'Bugün' : i === 2 ? 'Yarın' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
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
    const body = document.createElement('div'); body.className = 'guide-body';
    const title = document.createElement('div'); title.className = 'gi-title'; title.textContent = p.title;
    body.appendChild(title);
    if (p.desc){ const desc = document.createElement('div'); desc.className = 'gi-desc'; desc.textContent = p.desc; body.appendChild(desc); }
    el.append(time, body);
    box.appendChild(el);
  });
}
$('#closeGuidePanel').onclick = closeGuide;
$('#btnOpenGuide').onclick = () => {
  $('#infoSheet').classList.add('hidden');
  if (infoCh && !isRadioItem(infoCh)) guideCh = infoCh;
  openGuide();
};
$('#guideChannel').onclick = () => { const ch = guideCh; if (ch){ closeGuide(); openInfoFor(ch); } };

/* ================= izleme geçmişi paneli ================= */
function wlFiltered(){
  const q = ($('#wlSearch').value || '').trim().toLocaleLowerCase('tr-TR');
  const med = $('#wlMedia').value;
  const rng = $('#wlRange').value;
  const now = Date.now();
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
  let from = 0;
  if (rng === 'today') from = dayStart.getTime();
  else if (rng === '7') from = now - 7 * 864e5;
  else if (rng === '30') from = now - 30 * 864e5;
  let list = watchLog.filter(e => (!from || e.t >= from) && (med === 'all' || e.m === med) && (!q || e.n.toLocaleLowerCase('tr-TR').includes(q)));
  const sort = $('#wlSort').value;
  if (sort === 'date-asc') list = [...list].sort((a, b) => a.t - b.t);
  else if (sort === 'dur-desc') list = [...list].sort((a, b) => b.d - a.d);
  else if (sort === 'dur-asc') list = [...list].sort((a, b) => a.d - b.d);
  else list = [...list].sort((a, b) => b.t - a.t);
  return list;
}
function renderWatchLog(){
  const list = wlFiltered();
  const totalAll = watchLog.reduce((a, e) => a + e.d, 0);
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
  const todaySec = watchLog.filter(e => e.t >= dayStart.getTime()).reduce((a, e) => a + e.d, 0);
  const uni = new Set(watchLog.map(e => e.u)).size;
  $('#wlSummary').textContent = 'Toplam ' + fmtDur(totalAll) + ' • Bugün ' + fmtDur(todaySec) + ' • ' + uni + ' farklı kanal/radyo • ' + watchLog.length + ' kayıt (son 600 oturum)';
  $('#wlEmpty').classList.toggle('hidden', list.length > 0);
  const body = $('#wlBody');
  body.innerHTML = '';
  const groupDay = $('#wlGroupDay').checked;
  const mkRow = e => {
    const tr = document.createElement('tr');
    const d = new Date(e.t);
    tr.innerHTML = '<td>' + esc(d.toLocaleDateString('tr-TR') + ' ' + fmtTime(e.t)) + '</td>' +
      '<td><span class="wl-ch"><span class="gdot" style="--gc:' + groupColor(e.g || 'Genel') + ';background:' + groupColor(e.g || 'Genel') + '"></span>' + esc(e.n) + '</span></td>' +
      '<td>' + esc(e.g || '—') + '</td><td>' + (e.m === 'radio' ? '📻 Radyo' : '📺 TV') + '</td>' +
      '<td class="num">' + fmtDur(e.d) + '</td>';
    return tr;
  };
  if (!groupDay){
    list.forEach(e => body.appendChild(mkRow(e)));
  } else {
    const byDay = new Map();
    list.forEach(e => {
      const day = new Date(e.t).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push(e);
    });
    byDay.forEach((items, day) => {
      const sub = items.reduce((a, e) => a + e.d, 0);
      const htr = document.createElement('tr');
      htr.className = 'wl-day';
      htr.innerHTML = '<td colspan="4">' + esc(day) + '</td><td class="num">' + fmtDur(sub) + '</td>';
      body.appendChild(htr);
      items.forEach(e => body.appendChild(mkRow(e)));
    });
  }
}
function openWatchLog(){
  segCloseAll(); persistWatchLog();
  renderWatchLog();
  $('#watchSheet').classList.remove('hidden');
  const c = $('#closeWatch'); if (c) c.focus({ preventScroll: true });
}
$('#btnCloseAll').onclick = () => {
  slots.forEach(s => { if (s.item) clearSlot(s); });
  toast('Tüm ekranlar kapatıldı');
};
$('#btnMuteAll').onclick = () => {
  const anyOn = slots.some(s => s.item && !s.muted);
  slots.forEach(s => { if (s.item) setSlotMuted(s, anyOn ? true : false); });
  toast(anyOn ? '🔇 Tüm ekranlar sessize alındı' : '🔊 Ekran sesleri açıldı');
};
function syncMuteAllBtn(){
  const b = $('#btnMuteAll');
  if (!b) return;
  const anyOn = slots.some(s => s.item && !s.muted);
  const ic = $('#muteAllIc');
  if (ic) ic.innerHTML = svgIcon(anyOn ? 'volume' : 'mute');
  b.classList.toggle('active', !anyOn && slots.some(s => s.item));
}
$('#btnWatchLog').onclick = openWatchLog;
$('#closeWatch').onclick = () => $('#watchSheet').classList.add('hidden');
$('#watchSheet').addEventListener('click', e => { if (e.target.id === 'watchSheet') $('#watchSheet').classList.add('hidden'); });
['wlSearch','wlMedia','wlRange','wlSort','wlGroupDay'].forEach(id => {
  const el = document.getElementById(id);
  if (el){ el.addEventListener('input', renderWatchLog); el.addEventListener('change', renderWatchLog); }
});
$('#wlClear').onclick = () => {
  watchLog = [];
  persistWatchLog();
  renderWatchLog();
  toast('İzleme geçmişi temizlendi');
};

/* ================= sahne önayarları ================= */
let presets = [];
try { const pr = JSON.parse(store.get('tv_presets', '[]')); if (Array.isArray(pr)) presets = pr.filter(p => p && p.name && Array.isArray(p.items)); } catch(e){ presets = []; }
const persistPresets = () => store.set('tv_presets', JSON.stringify(presets.slice(0, 20)));
function applyPreset(p){
  if (media !== 'tv') switchMedia('tv');
  const filled = p.items.map((u, i) => u ? i : -1).filter(i => i >= 0);
  const need = filled.length ? Math.max(...filled) : -1;
  setLayout(filled.length === 3 && need === 2 ? '3' : need >= 3 ? '4' : need === 1 ? '2' : '1');
  p.items.forEach((u, i) => {
    if (!u) return;
    const ch = channels.find(c => c.url === u);
    if (ch) setSlotItem(slots[i], ch, true);
  });
  hidePresetMenu();
  toast('🎬 Sahne yüklendi: ' + p.name);
}
function favPreset(p){
  let n = 0;
  p.items.forEach(u => {
    if (u && !favStores.tv.has(u)){ favStores.tv.add(u); n++; }
  });
  if (n){ persistFavs('tv'); buildChips(); render(); }
  toast(n ? ('⭐ ' + n + ' kanal favorilere eklendi') : 'Bu sahnedeki kanallar zaten favorilerde');
}
function renderPresetMenu(){
  const list = $('#pmList');
  list.innerHTML = '';
  if (!presets.length){
    list.innerHTML = '<div class="wl-empty" style="padding:16px 8px">Henüz sahne yok.<br>Ekranları düzenleyip yukarıdan kaydedin.</div>';
    return;
  }
  presets.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'pm-row';
    const names = p.items.map(u => { const c = channels.find(x => x.url === u); return c ? c.name : null; }).filter(Boolean).join(' · ') || '—';
    row.innerHTML = '<div class="pm-top"><span class="pm-name">' + esc(p.name) + '</span></div>' +
      '<div class="pm-chs">' + esc(names) + '</div>' +
      '<div class="pm-btns">' +
      '<button class="mini-btn pm-load">▶ Yükle</button>' +
      '<button class="mini-btn pm-fav" title="Kanalları favorilere ekle">⭐</button>' +
      '<button class="mini-btn pm-up" title="Yukarı taşı" aria-label="Yukarı">↑</button>' +
      '<button class="mini-btn pm-down" title="Aşağı taşı" aria-label="Aşağı">↓</button>' +
      '<button class="mini-btn danger pm-del" title="Sahneyi sil" aria-label="Sil">🗑</button></div>';
    row.querySelector('.pm-load').onclick = () => applyPreset(p);
    row.querySelector('.pm-fav').onclick = () => favPreset(p);
    row.querySelector('.pm-del').onclick = () => { presets.splice(idx, 1); persistPresets(); renderPresetMenu(); toast('Sahne silindi'); };
    row.querySelector('.pm-up').onclick = () => { if (idx > 0){ [presets[idx - 1], presets[idx]] = [presets[idx], presets[idx - 1]]; persistPresets(); renderPresetMenu(); } };
    row.querySelector('.pm-down').onclick = () => { if (idx < presets.length - 1){ [presets[idx + 1], presets[idx]] = [presets[idx], presets[idx + 1]]; persistPresets(); renderPresetMenu(); } };
    list.appendChild(row);
  });
}
function showPresetMenu(){
  renderPresetMenu();
  $('#presetMenu').classList.remove('hidden');
}
function hidePresetMenu(){ const m = $('#presetMenu'); if (m) m.classList.add('hidden'); }
$('#btnPresets').onclick = () => { $('#presetMenu').classList.contains('hidden') ? showPresetMenu() : hidePresetMenu(); };
$('#pmClose').onclick = hidePresetMenu;
$('#pmSave').onclick = () => {
  const nameEl = $('#pmName');
  const name = (nameEl.value || '').trim().slice(0, 32);
  if (!name){ toast('Önce sahne adı yazın'); return; }
  const items = slots.map(s => (s.item && !isRadioItem(s.item)) ? s.item.url : null);
  if (!items.some(Boolean)){ toast('Kaydedilecek kanal yok — önce ekranlara kanal yükleyin'); return; }
  presets.unshift({ id: Date.now(), name, items });
  if (presets.length > 20) presets.length = 20;
  persistPresets();
  nameEl.value = '';
  renderPresetMenu();
  toast('🎬 Sahne kaydedildi: ' + name);
};
$('#pmName').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); $('#pmSave').click(); } });
document.addEventListener('click', e => {
  const m = $('#presetMenu');
  if (m && !m.classList.contains('hidden') && !e.target.closest('#presetMenu,#btnPresets')) hidePresetMenu();
});

/* ================= ayarlar ================= */
function openSettings(){
  $('#settingsPanel').classList.remove('hidden');
  $('#customM3u').value = store.get('tv_custom_m3u', '');
  const c = $('#closeSettings'); if (c) c.focus({ preventScroll:true });
}
function closeSettings(){ $('#settingsPanel').classList.add('hidden'); }
$('#btnSettings').onclick = () => { $('#settingsPanel').classList.contains('hidden') ? openSettings() : closeSettings(); };
$('#btnGuideStage').onclick = () => { $('#guidePanel').classList.contains('hidden') ? openGuide() : closeGuide(); };
$('#closeSettings').onclick = closeSettings;
document.addEventListener('click', e => { const p = $('#settingsPanel'); if (p && !p.classList.contains('hidden') && !e.target.closest('#settingsPanel,#btnSettings')) closeSettings(); });
$('#optProxy').checked = optProxy();
$('#optHistory').checked = optHistory();
$('#optProxy').onchange = e => store.set('tv_proxy', e.target.checked ? '1' : '0');
$('#optHistory').onchange = e => store.set('tv_history', e.target.checked ? '1' : '0');
$('#saveCustomM3u').onclick = async () => {
  const v = $('#customM3u').value.trim();
  if (v){ store.set('tv_custom_m3u', v); $('#customM3uStatus').textContent = 'Kaydedildi, yükleniyor…'; }
  else { store.del('tv_custom_m3u'); store.del('tv_custom_cache'); $('#customM3uStatus').textContent = 'Varsayılan listeye dönülüyor…'; }
  closeSettings();
  channels = [];
  await loadChannels(true);
  if (media === 'tv'){ buildChips(); render(); }
  toast('Kanal listesi güncellendi');
};
$('#refreshList').onclick = async () => { closeSettings(); await loadChannels(true); await loadRadios(true); buildChips(); render(); toast('Listeler yenilendi 🔄'); };
function stopAllPlayback(){
  slots.forEach(s => {
    s.suspending = true;
    slotDestroyStream(s);
    s.suspending = false;
    s.wantPlay = false;
    if (s.item) s.emptyEl.classList.remove('hidden');
    updateSlotUI(s);
  });
  if (bg.item) stopRadio();
  refreshInuse(); updateWakeLock();
}
$('#clearData').onclick = () => {
  ['tv','radio'].forEach(m => { favStores[m].clear(); recentStores[m] = []; persistFavs(m); persistRecent(m); });
  collapsed.clear(); persistCollapsed();
  watchStats = { tv:{}, radio:{} }; persistStats(); updateStatsBar();
  watchLog = []; persistWatchLog();
  slots.forEach(updateSlotUI);
  buildChips(); render();
  toast('Favoriler, geçmiş, grup durumu ve istatistikler temizlendi');
};

/* uyku zamanlayıcı */
function setSleep(minutes){
  clearTimeout(sleepTimer);
  const st = $('#sleepStatus');
  if (!minutes){ if (st) st.textContent = ''; store.set('tv_sleep', '0'); return; }
  store.set('tv_sleep', String(minutes));
  if (st) st.textContent = minutes + ' dakika sonra tüm oynatma durdurulacak.';
  sleepTimer = setTimeout(() => {
    stopAllPlayback();
    toast('🌙 Uyku zamanlayıcı doldu, yayınlar durduruldu');
    if (st) st.textContent = '';
    const sel = $('#sleepSel'); if (sel) sel.value = '0';
    store.set('tv_sleep', '0');
  }, minutes * 60 * 1000);
}
$('#sleepSel').onchange = e => {
  const v = Number(e.target.value);
  setSleep(v);
  toast(v ? '🌙 Uyku zamanlayıcı: ' + v + ' dk' : 'Uyku zamanlayıcı kapalı');
};

/* ================= arama & gezinme ================= */
$('#searchInput').addEventListener('input', e => {
  query = e.target.value.trim();
  $('#clearSearch').classList.toggle('hidden', !query);
  render();
});
$('#clearSearch').onclick = () => { $('#searchInput').value = ''; query = ''; $('#clearSearch').classList.add('hidden'); render(); };
function goHome(){
  // logo: tüm görünümü varsayılana sıfırla (yayın başlamaz)
  if (media !== 'tv') switchMedia('tv');
  if (bg.item) stopRadio();
  const firstCh = (panelOrderList()[0]) || channels.find(c => !hiddenSet('tv').has(c.url)) || channels[0];
  if (firstCh) setSlotItem(slots[0], firstCh, true);
  activeCat = 'Tümü';
  query = ''; $('#searchInput').value = ''; $('#clearSearch').classList.add('hidden');
  grouped = true; store.set('tv_grouped', '1');
  try{ store.set('tv_view_mode','cards'); }catch(e){}
  const tg=document.getElementById('tileGrid'); if(tg) tg.dataset.view='cards';
  const epgD=document.getElementById('epgDisclosure'); if(epgD) epgD.open=false;
  const pinB=document.getElementById('pinBody'); if(pinB){ pinB.classList.add('hidden'); pinB.hidden=true; }
  try{ store.set('tv_pin_open','0'); }catch(e){}
  const pt=document.getElementById('btnPinToggle'); if(pt) pt.setAttribute('aria-expanded','false');
  collapsed.clear(); persistCollapsed();
  sortMode = 'default'; store.set('tv_sort', 'default');
  const ss = $('#sortSel'); if (ss) ss.value = 'default';
  setLayout('1');
  selectSlot(0);
  closeSettings();
  $('#infoSheet').classList.add('hidden');
  buildChips(); render();
  const gp0 = $('#gridPanel'); if (gp0) gp0.scrollTop = 0;
  const sw = $('#stageWrap'); if (sw) sw.scrollTop = 0;
  // rehber açık, Dün sekmesiyle
  guideDay = 0;
  guideCh = (slots[0] && slots[0].item && !isRadioItem(slots[0].item)) ? slots[0].item : (lastTv || channels[0] || null);
  closeGuide();
  syncNav(); syncGuideBtn();
  if (!epg) initEpg();
}
$('#brandHome').onclick = e => { e.preventDefault(); goHome(); };
$$('[data-nav]').forEach(btn => btn.onclick = () => {
  const n = btn.dataset.nav;
  if (n === 'settings'){ openSettings(); return; }
  if (n === 'guide'){ $('#guidePanel').classList.contains('hidden') ? openGuide() : closeGuide(); return; }
  if (n === 'all'){ switchMedia('tv'); return; }
  if (n === 'radio'){ switchMedia('radio'); return; }
  activeCat = n === 'fav' ? 'Favoriler' : 'Son İzlenen';
  buildChips(); render();
});
$('#btnResetFilters').onclick = () => { query = ''; $('#searchInput').value = ''; $('#clearSearch').classList.add('hidden'); activeCat = 'Tümü'; buildChips(); render(); };
$('#btnRetryList').onclick = async () => { await loadChannels(true); await loadRadios(true); };
const __sortSel0 = $('#sortSel');
if (__sortSel0){ __sortSel0.value = sortMode; __sortSel0.onchange = e => { sortMode = e.target.value; store.set('tv_sort', sortMode); render(); toast('Sıralama güncellendi'); }; }
const _sortBtn = $('#btnSortCycle');
if (_sortBtn) _sortBtn.onclick = () => { const ss = $('#sortSel'); if (!ss) return; ss.selectedIndex = (ss.selectedIndex + 1) % ss.options.length; ss.dispatchEvent(new Event('change')); _sortBtn.title = 'Sıralama: ' + ss.options[ss.selectedIndex].textContent; };

document.addEventListener('keydown', e => {
  const tag = document.activeElement ? document.activeElement.tagName : '';
  const typing = /INPUT|TEXTAREA|SELECT/.test(tag);
  if (e.key === 'Escape'){
    ['settingsPanel','infoSheet','guidePanel','watchSheet','pinPicker'].forEach(id => { const el = $('#' + id); if (el) el.classList.add('hidden'); });
    slots.forEach(s => s.qualMenu.classList.add('hidden'));
    return;
  }
  if (typing) return;
  if (e.key === '/'){ e.preventDefault(); $('#searchInput').focus(); return; }
  if (e.code === 'Space'){
    if (tag === 'BUTTON') return;
    e.preventDefault();
    if (media === 'radio') toggleBgPlay();
    else toggleSlotPlay(slots[activeSlot]);
  }
  else if (e.key === 'f' || e.key === 'F'){ if (media !== 'radio') toggleTileFullscreen(slots[activeSlot]); }
  else if (e.key === 'm' || e.key === 'M'){
    if (media === 'radio') setBgMuted(!bg.muted);
    else { const s = slots[activeSlot]; setSlotMuted(s, !s.muted); }
  }
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
});

/* ================= kurulum / toast / sw / mediaSession ================= */
/* ---- yeni kanal/radyo tarama (cihazda saklanır) ---- */
function loadUserAdded(){
  try { const a = JSON.parse(store.get('tv_user_added', '{}')); return { tv: Array.isArray(a.tv) ? a.tv : [], radio: Array.isArray(a.radio) ? a.radio : [] }; } catch(e){ return { tv: [], radio: [] }; }
}
function mergeUserAdded(kind){
  const added = loadUserAdded()[kind === 'radio' ? 'radio' : 'tv'];
  if (!added.length) return;
  const arr = kind === 'radio' ? radios : channels;
  const have = new Set(arr.map(c => c.url));
  added.forEach(c => { if (c && c.url && c.name && !have.has(c.url)) arr.push({ ...c, media: kind }); });
}
function cleanScanName(n){
  let s = String(n || '');
  s = s.replace(/\s*\((\d+p|SD|HD|FHD|4K)[^)]*\)/gi, ' ');
  s = s.replace(/\s*\[[^\]]*\]/g, ' ');
  s = s.replace(/\s*\([^)]*\)\s*$/, '');
  s = s.replace(/\s+(Turkiye|Türkiye|TURKEY|Turkey)\s*$/i, '');
  s = s.replace(/\s+(256|128|320|64)\s*$/, '');
  return s.replace(/\s+/g, ' ').trim();
}
function radioGroupOf(name, tags){
  const low = (name + ' ' + (tags || '')).toLowerCase();
  const nn = normName(name);
  if (nn.startsWith('trt')) return 'TRT';
  if (/spor/.test(low)) return 'Spor';
  if (/(ntvradyo|ahaber|cnnturk|haberturk|rsfm)/.test(nn)) return 'Haber';
  if (/(islamic|islami|ilahi|kuran|tasavvuf|lale|akra)/.test(low)) return 'Dini';
  if (/(arabesk|damar|fantazi)/.test(low)) return 'Arabesk';
  if (/(türkü|turku|folk|karadeniz|ege hav|ankara hav)/.test(low)) return 'Türkü';
  if (/(nostalji|90lar|45lik|altinsarkilar|retro)/.test(nn)) return 'Nostalji';
  if (/(rock|alternative|indie|house|dance|electronic|jazz|metal|clubbin|techno|virgin)/.test(low)) return 'Rock & Yabancı';
  return 'Pop';
}
const SCAN_EXCLUDE_RADIO = new Set(['joyturkfm', 'powerturkfm', 'superfm999', 'super2fm', 'trthaberradyo', 'halktv', 'virgin']);
async function scanForNewItems(){
  const btn = $('#btnScanNew');
  const st = $('#scanStatus');
  if (btn) btn.disabled = true;
  const setStatus = s => { if (st) st.textContent = s; };
  let addedTv = 0, addedRadio = 0;
  try {
    setStatus('🔍 iptv-org Türkiye listesi taranıyor…');
    const res = await fetch('https://iptv-org.github.io/iptv/countries/tr.m3u');
    if (res.ok){
      const text = await res.text();
      const haveUrl = new Set(channels.map(c => c.url));
      const haveName = new Set(channels.map(c => normName(c.name)));
      const fresh = [];
      let cur = null;
      for (const rawLine of text.split(/\r?\n/)){
        const line = rawLine.trim();
        if (line.startsWith('#EXTINF')){
          const logo = (line.match(/tvg-logo="([^"]*)"/) || [])[1] || '';
          const grp = (line.match(/group-title="([^"]*)"/) || [])[1] || '';
          const tid = (line.match(/tvg-id="([^"]*)"/) || [])[1] || '';
          cur = { name: cleanScanName(line.slice(line.lastIndexOf(',') + 1)), logo, grp, tid };
        } else if (line && !line.startsWith('#') && cur){
          const u = line;
          const base = (cur.tid || '').split('@')[0];
          const excluded = /alzahra|almahriah|elsharq|luys|bein|eurosport|vavoo/i.test(cur.name + ' ' + u) || u.includes('workers.dev');
          if (u.startsWith('https://') && cur.name && !haveUrl.has(u) && !haveName.has(normName(cur.name)) && !excluded && (!base || /\.tr$/i.test(base))){
            let g = GROUP_TR[(cur.grp || '').split(';')[0].trim()] || 'Genel';
            if (g === 'Genel' && /artidijital|taksimbilisim|yayin\.com\.tr/.test(u)) g = 'Yerel';
            const entry = { name: cur.name, logo: cur.logo, group: g, url: u, urls: [u], media: 'tv' };
            if (base){ entry.id = base; if (g === 'Haber' || g === 'Spor') entry.epg = base; }
            fresh.push(entry);
            haveUrl.add(u); haveName.add(normName(cur.name));
          }
          cur = null;
        }
      }
      if (fresh.length){
        const saved = loadUserAdded();
        const haveSaved = new Set(saved.tv.map(c => c.url));
        fresh.forEach(c => { if (!haveSaved.has(c.url)) saved.tv.push(c); });
        store.set('tv_user_added', JSON.stringify(saved));
        fresh.forEach(c => channels.push(c));
        addedTv = fresh.length;
      }
    }
    setStatus('🔍 Radio Browser taranıyor…');
    try {
      const rres = await fetch('https://de1.api.radio-browser.info/json/stations/search?country=' + encodeURIComponent('Türkiye') + '&order=clickcount&reverse=true&hidebroken=true&limit=400');
      if (rres.ok){
        const list = await rres.json();
        const haveUrl = new Set(radios.map(c => c.url));
        const haveName = new Set(radios.map(c => normName(c.name)));
        const fresh = [];
        (Array.isArray(list) ? list : []).forEach(s => {
          const u = (s.url_resolved || s.url || '').trim();
          const nm = cleanScanName(s.name || '');
          if (!u.startsWith('https://') || !nm || (s.clickcount || 0) < 10) return;
          if (haveUrl.has(u) || haveName.has(normName(nm)) || SCAN_EXCLUDE_RADIO.has(normName(nm))) return;
          fresh.push({ name: nm, logo: (s.favicon && s.favicon !== 'null') ? s.favicon : '', group: radioGroupOf(nm, s.tags || ''), url: u, urls: [u], media: 'radio' });
          haveUrl.add(u); haveName.add(normName(nm));
        });
        if (fresh.length){
          const saved = loadUserAdded();
          const haveSaved = new Set(saved.radio.map(c => c.url));
          fresh.forEach(c => { if (!haveSaved.has(c.url)) saved.radio.push(c); });
          store.set('tv_user_added', JSON.stringify(saved));
          fresh.forEach(c => radios.push(c));
          addedRadio = fresh.length;
        }
      }
    } catch(e){ console.warn('radyo tarama atlandı:', e.message); }
    updateCounts();
    buildChips(); render();
    const msg = (addedTv || addedRadio)
      ? ('✅ ' + addedTv + ' yeni kanal, ' + addedRadio + ' yeni radyo eklendi')
      : 'Yeni kanal/radyo bulunamadı — liste güncel';
    setStatus(msg);
    toast('🔍 Tarama tamam: +' + addedTv + ' kanal, +' + addedRadio + ' radyo');
  } catch(e){
    setStatus('Tarama yapılamadı (internet gerekli): ' + e.message);
    toast('Tarama başarısız — internet bağlantısını kontrol edin');
  } finally {
    if (btn) btn.disabled = false;
  }
}
$('#btnScanNew').onclick = scanForNewItems;

async function downloadSingleFile(){
  if (location.protocol === 'file:'){ toast('Bu zaten tek dosya sürümü 📄'); return; }
  toast('Tek dosya hazırlanıyor…');
  try {
    const txt = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' bulunamadı'); return r.text(); };
    const parts = await Promise.all([txt('index.html'), txt('style.css'), txt('vendor/hls.min.js'), txt('channels-data.js'), txt('radios-data.js'), txt('app.js')]);
    let out = parts[0];
    const css = parts[1], hls = parts[2], chd = parts[3], rad = parts[4], app = parts[5];
    const escJs = s => s.replaceAll('</script', '<\\/script');
    out = out.replace(/<link[^>]*rel="stylesheet"[^>]*>/, () => '<style>\n' + css.replaceAll('</style', '<\\/style') + '\n</style>');
    out = out.replace(/<script[^>]*src="[^"]*hls\.min\.js[^"]*"[^>]*><\/script>/, () => '<script>\n' + escJs(hls) + '\n</script>');
    out = out.replace(/<script[^>]*src="[^"]*channels-data\.js[^"]*"[^>]*><\/script>/, () => '<script>\n' + escJs(chd) + '\n</script>');
    out = out.replace(/<script[^>]*src="[^"]*radios-data\.js[^"]*"[^>]*><\/script>/, () => '<script>\n' + escJs(rad) + '\n</script>');
    out = out.replace(/<script[^>]*src="[^"]*app\.js[^"]*"[^>]*><\/script>/, () => '<script>\n' + escJs(app) + '\n</script>');
    out = out.replace(/<link[^>]*rel="manifest"[^>]*>\s*/, '');
    try {
      const iconRes = await fetch('icons/icon-192.png');
      if (iconRes.ok){
        const blob = await iconRes.blob();
        const dataUrl = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
        out = out.replace(/href="icons\/icon-192\.png"/g, 'href="' + dataUrl + '"');
      }
    } catch(e){}
    out = '<!-- Tvizle tek dosya surumu: bu dosyayi tarayicida acmaniz yeterli (yayinlar icin internet baglantisi gerekir). -->\n' + out;
    const blob = new Blob([out], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Tvizle-tek-dosya.html';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('📥 Tek dosya indirildi');
  } catch(e){ toast('Tek dosya oluşturulamadı: ' + e.message); }
}
$('#btnDownloadSingle').onclick = downloadSingleFile;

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
window.addEventListener('appinstalled', () => { $('#btnInstall').classList.add('hidden'); toast('Tvizle kuruldu 🎉'); });

let toastTimer = null;
function toast(msg){
  const t = $('#toast'); try{ clearTimeout(__undoTimer); }catch(_){ } delete t.dataset.undo; t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
function contextualToggle(){
  if (media === 'radio' || (bg.item && !slots.some(s => s.playing) && bg.playing)) { if (bg.item) toggleBgPlay(); else if (media === 'radio') toggleBgPlay(); else toggleSlotPlay(slots[activeSlot]); }
  else toggleSlotPlay(slots[activeSlot]);
}
if ('mediaSession' in navigator){
  try {
    navigator.mediaSession.setActionHandler('play', () => contextualToggle());
    navigator.mediaSession.setActionHandler('pause', () => contextualToggle());
    navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
  } catch(e){}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') updateWakeLock();
});

/* ================= başlat ================= */
(function init(){
  const params = new URLSearchParams(location.search);
  // Default form on first open / F5: TV, first channel, card list, grouped, volume 40%
  media = 'tv';
  activeCat = 'Tümü';
  layout = '1';
  grouped = true;
  sortMode = 'default';
  try { store.set('tv_grouped','1'); store.set('tv_sort','default'); store.set('tv_view_mode','cards'); store.set('tv_pin_open','0'); store.set('tv_vol','0.4'); store.remove('tv_collapsed'); } catch(e){}

  createTiles();
  pokeUI();
  try { const lk = JSON.parse(store.get('tv_slot_locks', '[]')); if (Array.isArray(lk)) slots.forEach((s, i) => { s.locked = !!lk[i]; }); } catch(e){}

  // ses seviyeleri (varsayilan %40)
  const savedVol = parseFloat(store.get('tv_vol', '0.4'));
  slots.forEach(s => {
    s.volume = (!isNaN(savedVol)) ? Math.min(1, Math.max(0, savedVol)) : 0.4;
    s.video.volume = s.volume;
    s.video.muted = s.muted;
    s.vol.value = s.muted ? 0 : s.volume;
    updateSlotUI(s);
  });
  const savedBgVol = parseFloat(store.get('tv_bg_vol', '0.4'));
  if (!isNaN(savedBgVol)) bg.volume = Math.min(1, Math.max(0, savedBgVol));
  bgVideo.volume = bg.volume;
  setBgMuted(false);

  // gömülü veriyle ilk boyama
  if (!store.get('tv_custom_m3u', '') && embeddedChannels().length){
    channels = tagMedia(embeddedChannels(), 'tv');
    lastTv = channels[0] || null;
  }
  if (embeddedRadios().length) radios = tagMedia(embeddedRadios(), 'radio');

  setLayout('1');
  if (media === 'tv' && channels.length){
    const firstCh = channels.find(c => !hiddenSet('tv').has(c.url)) || channels[0];
    setSlotItem(slots[0], firstCh, true);
  }
  if (media === 'radio'){
    const fr = radios.find(c => !hiddenSet('radio').has(c.url));
    if (fr) startRadio(fr);
    stageEl.classList.add('hidden');
    $('#radioStage').classList.remove('hidden');
    const tb = document.querySelector('.stage-toolbar');
    if (tb) tb.classList.add('hidden');
  }
  selectSlot(0);
  setBgCollapsed(false); placeBgBar();

  const sleepSaved = Number(store.get('tv_sleep', '0'));
  if (sleepSaved){ const s = $('#sleepSel'); if (s) s.value = String(sleepSaved); setSleep(sleepSaved); }

  buildChips(); render(); updateCounts(); updateRadioStage(); updateLoading(); placeStatsBar();
  try { initEpg(); } catch(e){}
  loadChannels(false).then(() => {
    if (media === 'tv' && channels.length && slots[0] && !slots[0].item){
      const fc = channels.find(c => !hiddenSet('tv').has(c.url)) || channels[0];
      setSlotItem(slots[0], fc, true);
    }
    // Restore explicit G1 screen assignments while keeping the default first channel in E1.
    try{
      const saved=JSON.parse(store.get('tv_g1_slots','[]'));
      if(Array.isArray(saved)) saved.forEach((url,i)=>{
        if(i===0 || !url || !slots[i]) return;
        const ch=channels.find(c=>c.url===url);
        if(ch) setSlotItem(slots[i],ch,false);
      });
    }catch(e){}
    return loadRadios(false);
  }).then(initEpg).catch(() => initEpg());
  setInterval(refreshEpgRows, 60000);
  setInterval(statTick, 1000);
  appReady = true;
  window.addEventListener('beforeunload', () => { segCloseAll(); persistStats(); });
  updateStatsBar();
})();
