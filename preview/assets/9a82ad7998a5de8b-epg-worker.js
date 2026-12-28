/* Tvizle EPG worker — gzip XMLTV indirme/ayrıştırma ana iş parçacığını meşgul etmesin.
   Worker'da DOMParser yok; XMLTV düzenli olduğu için hızlı regex ayrıştırıcı kullanılır. */
function parseXmltvDate(v){
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-])(\d{2})(\d{2}))?$/.exec(String(v || '').trim());
  if (!m) return 0;
  const off = m[7] ? m[7] + m[8] + ':' + m[9] : '+00:00';
  const d = Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + m[6] + off);
  return isNaN(d) ? 0 : d;
}
const ENT = { amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ' };
function decodeXml(s){
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch(e){ return m; } })
    .replace(/&#(\d+);/g, (m, d) => { try { return String.fromCodePoint(parseInt(d, 10)); } catch(e){ return m; } })
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] != null ? ENT[n.toLowerCase()] : m)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
function parseAttrs(s){
  const o = {}; const re = /([a-zA-Z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g; let m;
  while ((m = re.exec(s))) o[m[1]] = m[2] != null ? m[2] : m[3];
  return o;
}
function xmltvRows(text){
  const names = new Map();
  const chRe = /<channel\b([^>]*)>([\s\S]*?)<\/channel>/gi; let cm;
  while ((cm = chRe.exec(text))){
    const a = parseAttrs(cm[1]);
    if (!a.id) continue;
    const list = [];
    const dnRe = /<display-name\b[^>]*>([\s\S]*?)<\/display-name>/gi; let dm;
    while ((dm = dnRe.exec(cm[2]))){ const v = decodeXml(dm[1]); if (v) list.push(v); }
    names.set(a.id, list);
  }
  const map = new Map();
  const pRe = /<programme\b([^>]*)>([\s\S]*?)<\/programme>/gi; let pm;
  while ((pm = pRe.exec(text))){
    const a = parseAttrs(pm[1]);
    const id = a.channel, s = parseXmltvDate(a.start), e = parseXmltvDate(a.stop);
    if (!id || !s || !e || e <= s) continue;
    const tm = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(pm[2]);
    const dm = /<desc\b[^>]*>([\s\S]*?)<\/desc>/i.exec(pm[2]);
    const title = tm ? decodeXml(tm[1]) : 'Program';
    const desc = dm ? decodeXml(dm[1]) : '';
    if (!map.has(id)) map.set(id, []);
    map.get(id).push([s, e, title || 'Program', desc.slice(0, 220)]);
  }
  const now = Date.now(), from = now - 49 * 3600e3, to = now + 72 * 3600e3;
  const rows = [];
  for (const [id, list] of map){
    const cut = list.filter(x => x[1] > from && x[0] < to).sort((a, b) => a[0] - b[0]);
    if (cut.length) rows.push({ id, n: names.get(id) || [], p: cut });
  }
  return rows;
}
self.onmessage = async (e) => {
  try {
    const data = e.data || {};
    const buf = data.buf;
    if (!buf) throw new Error('veri yok');
    const u8 = new Uint8Array(buf);
    let text;
    if (u8[0] === 0x1f && u8[1] === 0x8b){
      if (typeof DecompressionStream === 'undefined') throw new Error('gzip desteklenmiyor');
      text = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    } else {
      text = new TextDecoder().decode(buf);
    }
    const rows = xmltvRows(text);
    if (!rows.length) throw new Error('EPG boş');
    self.postMessage({ ok: true, rows });
  } catch (err){
    self.postMessage({ ok: false, error: String(err && err.message || err) });
  }
};