/* Presentation controls for the local Tvizle design preview. */
(() => {
  const q = s => document.querySelector(s);
  const move = (node, parent, before = null) => { if (node && parent) parent.insertBefore(node, before); };
  const top = q('.topbar'), filter = q('.filter-row'), toolbar = q('.stage-toolbar');
  const panel = q('#gridPanel'), head = q('.panel-head'), stage = q('#stage');
  if (!top || !toolbar || !panel || !head || !stage) return;

  // Place the existing controls in their new locations so their handlers remain intact.
  move(q('.media-tabs'), top, q('.search'));
  if (filter) filter.classList.add('design-empty');
  q('.chips-wrap').classList.add('design-source');

  const title = document.createElement('h2');
  title.className = 'design-stage-title';
  title.textContent = 'İzleme';
  toolbar.prepend(title);
    const layoutPanel = document.createElement('section'); layoutPanel.id='designLayoutPanel'; layoutPanel.className='design-layout-panel'; layoutPanel.hidden=true; /* v27: panel kaldirildi */

  const layoutLabel = document.createElement('p');
  layoutLabel.textContent = 'Ekran yerleşimi';
  /* etiket deck tasindigi icin panelde tutulmaz */
  // Yerlesim simgeleri + global aksiyonlar (metinsiz) toolbar'a
  const topCtrls = document.createElement('div');
  topCtrls.className = 'studio-top-controls';
  const _mt = q('.media-tabs'); if (_mt && _mt.parentElement) _mt.parentElement.insertBefore(topCtrls, _mt.nextSibling); else top.append(topCtrls); // yerlesim+toplu kontroller en ust satirda, TV/Radyo alanlarinin saginda
  move(q('.layout-seg'), topCtrls);
  const actions = document.createElement('div');
  actions.className = 'design-layout-actions';
  topCtrls.append(actions);
  ['#btnMuteAll','#btnCloseAll','#btnStageFull'].forEach(s => { const el=q(s); if(el) move(el, actions); });
  // v27: Sabit ekran gruplari en ust satira (Radyo sekmesi yanina)
  const pinArea = q('#pinArea');
  if (pinArea) {
    pinArea.classList.add('top-pin-area');
    const mediaTabs = q('.media-tabs');
    if (mediaTabs && mediaTabs.parentElement) mediaTabs.parentElement.insertBefore(pinArea, mediaTabs.nextSibling);
    else top.append(pinArea);
  }
  const closeLayout = ()=>{};

  const guideBar = document.createElement('div');
  guideBar.className = 'design-guide-bar';
  stage.after(guideBar);
  const nowPlaying = document.createElement('div');
  nowPlaying.className = 'design-now-playing';
  const nowName = document.createElement('strong');
  const nowGroup = document.createElement('small');
  nowPlaying.append(nowName, nowGroup);
  guideBar.append(nowPlaying);
  const syncNowPlaying = () => {
    const item = slots[activeSlot] && slots[activeSlot].item;
    const name = item ? item.name : 'Kanal seç';
    const group = item ? effGroup(item) : 'Listeden bir kanal seçin';
    if (nowName.textContent !== name) nowName.textContent = name;
    if (nowGroup.textContent !== group) nowGroup.textContent = group;
  };
  new MutationObserver(syncNowPlaying).observe(q('#statSlotName'), {childList:true, characterData:true, subtree:true});
  stage.addEventListener('click', () => requestAnimationFrame(syncNowPlaying));
  syncNowPlaying();
  move(q('#btnGuideStage'), guideBar);
  q('#btnGuideStage').classList.add('design-guide-button');
  q('#btnGuideStage').setAttribute('aria-label', 'Yayın akışı');

  // Kay?tl? sahneler Listeyi d?zenle alanina tasindi
  const presetsBtn = q('#btnPresets');
  if (presetsBtn){
    presetsBtn.classList.add('mini-btn');
    presetsBtn.title='Kayıtlı sahneler';
    presetsBtn.setAttribute('aria-label',presetsBtn.title);
    const placePresets = () => { presetsBtn.classList.add('list-tool-action'); const actions = q('.list-tools-actions'); const ng = q('#btnNewGroup'); if (actions && ng && ng.parentElement === actions) actions.insertBefore(presetsBtn, ng); else if (actions) actions.append(presetsBtn); else { const mg = q('.design-management'); if (mg) mg.append(presetsBtn); else guideBar.insertBefore(presetsBtn, q('#btnGuideStage')); } }; // sahneler simgesi grup olustur'un hemen yaninda
    placePresets(); setTimeout(placePresets, 0);
  }
  q('#btnGuideStage').setAttribute('aria-controls', 'guidePanel');
  const syncGuideExpanded = () => q('#btnGuideStage').setAttribute('aria-expanded', String(!q('#guidePanel').classList.contains('hidden')));
  new MutationObserver(syncGuideExpanded).observe(q('#guidePanel'), {attributes:true,attributeFilter:['class']});
  syncGuideExpanded();
  move(q('#btnWatchLog'), head);
  const _sc = q('#btnSortCycle'); if (_sc) head.insertBefore(_sc, q('#btnWatchLog')); // siralama simgesi gecmisin solunda
  q('#btnWatchLog').title = 'İzleme geçmişi';

  // siralama alani izleme gecmisi simgesinin soluna
  const sortWrap = q('.sort-wrap');
  if (sortWrap && q('#btnWatchLog')) head.insertBefore(sortWrap, q('#btnWatchLog'));
  q('#statsWrapRow').classList.add('design-stats');

  const shortcuts = document.createElement('div');
  shortcuts.className = 'design-shortcuts';
  panel.insertBefore(shortcuts, head.nextSibling);
  move(q('.stage-cats'), shortcuts);
  const labelForCat = key => key === 'Son İzlenen' ? (media === 'radio' ? 'Son Dinlenenler' : 'Son İzlenenler') : key === 'Favoriler' ? 'Favoriler' : 'Gizlenenler';
  const syncCatLabels = () => document.querySelectorAll('.stage-cat').forEach(b => {
    const label = labelForCat(b.dataset.stagecat);
    const count = b.querySelector('.cat-count');
    if (label && count) {
      b.replaceChildren(document.createTextNode(label + ' '), count);
      b.title = label;
    }
  });
  syncCatLabels();
  document.querySelectorAll('.media-tab').forEach(tab => tab.addEventListener('click', () => setTimeout(syncCatLabels, 0)));
  const panelTitle = document.createElement('h2');
  panelTitle.className = 'design-panel-title';
  panelTitle.textContent = 'Kanallar';
  head.prepend(panelTitle);
  const category = document.createElement('label');
  category.className = 'design-category';
  category.append(document.createTextNode('Kategori'));
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Kategori');
  category.append(select);
  shortcuts.before(category);
  const source = q('#categoryBar');
  const syncCategories = () => {
    const buttons = [...source.querySelectorAll('.chip')];
    select.replaceChildren(...buttons.map((b, i) => {
      const option = document.createElement('option');
      option.value = String(i);
      option.textContent = b.textContent.trim();
      option.selected = b.classList.contains('active');
      return option;
    }));
    if (document.querySelector('.stage-cat.active')) select.selectedIndex = -1;
  };
  select.onchange = () => {
    const button = source.querySelectorAll('.chip')[Number(select.value)];
    if (button) button.click();
  };
  new MutationObserver(syncCategories).observe(source, {childList:true});
  syncCategories();

  const management = document.createElement('details');
  management.className = 'design-management';
  const summary = document.createElement('summary');
  summary.textContent = 'Listeyi düzenle';
  management.append(summary);
  head.after(management);
  const _pb = q('#btnPresets'); if (_pb) management.append(_pb);
  ['#btnNewGroup','#btnResetGroups','#btnSortMode','#btnSaveOrder','#btnResetOrder',
   '#btnCancelOrder','#btnGrouped','#btnClearRecent','#btnRestoreAll','#btnLockHidden','#btnExpandAll']
    .forEach(s => move(q(s), management));
  // sort-wrap izleme gecmisi soluna tasindi
  document.querySelectorAll('.media-tab').forEach(tab => tab.addEventListener('click', () => {
    panelTitle.textContent = tab.dataset.media === 'radio' ? 'Radyolar' : 'Kanallar';
  }));
  const radioStage = q('#radioStage');
  const radioPlay = document.createElement('button');
  radioPlay.type = 'button';
  radioPlay.className = 'design-radio-play';
  const syncRadioPlay = () => {
    radioPlay.textContent = radioStage.classList.contains('playing') ? 'Ⅱ Duraklat' : '▶ Radyoyu oynat';
  };
  radioPlay.onclick = () => {
    if (bg.item) toggleBgPlay();
    else if (radios[0]) startRadio(radios[0]);
  };
  radioStage.append(radioPlay);
  new MutationObserver(syncRadioPlay).observe(radioStage, {attributes:true, attributeFilter:['class']});
  syncRadioPlay();
  // The existing bottom navigation duplicates the visible tabs and list shortcuts.
  document.body.classList.add('design-preview');
})();

/* Visual presentation for the viewing experience. */
(() => {
  const q = s => document.querySelector(s);
  const brand = q('#brandHome');
  brand.classList.add('studio-brand');
  brand.innerHTML = '<span class="studio-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M12 10.5 30 20 12 29.5Z" fill="currentColor"/><path d="M7 12v16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity=".65"/></svg></span><span class="studio-wordmark">Tvizle<small>TV &amp; Radyo</small></span>';

  const title = q('.design-stage-title');
  const layoutButton = q('.design-button');
  if (layoutButton) layoutButton.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M12 12h9"/></svg>';
  q('#btnWatchLog').innerHTML = '<svg class="ic"><use href="#i-clock"/></svg>';
  // v27: baslik yazisi kaldirildi, yerlesim+aksiyonlar toolbar'a tasindi
  const heading = document.createElement('div');
  heading.className = 'studio-heading studio-heading--controls';
  title.textContent = '';
  title.style.display = 'none';
  title.before(heading);

  const now = q('.design-now-playing');
  const name = now.querySelector('strong'), group = now.querySelector('small');
  const infoText = document.createElement('span');
  infoText.className = 'studio-channel-text';
  infoText.append(name, group);
  const avatar = document.createElement('span');
  avatar.className = 'studio-channel-logo';
  now.append(avatar, infoText);
  const live = document.createElement('span');
  live.className = 'studio-live';
  live.innerHTML = '<i></i> CANLI';
  now.append(live);
  now.style.display = 'none'; // kanal adi/grup/CANLI satiri kaldirildi; hizli erisim ayni satira gomuldu

  const epg = document.createElement('section');
  epg.className = 'studio-epg';
  epg.setAttribute('aria-label', 'Program bilgisi');
  const epgBody = document.createElement('div');
  epgBody.className = 'studio-epg-body';
  epg.append(epgBody);
  // Program bilgisi yayin listesi paneline tasindi
  const gridPanel = q('#gridPanel');
  const tileGrid = q('#tileGrid');
  heading.appendChild(epg); // program bilgisi hizli erisimin yaninda

  const makeProgram = (label, p, pct) => {
    const el = document.createElement('div');
    el.className = 'studio-program';
    const tag = document.createElement('span');
    tag.className = 'studio-program-label';
    tag.textContent = label;
    const text = document.createElement('strong');
    text.textContent = p ? p.title : 'Bilgi bulunamadı';
    const time = document.createElement('small');
    time.textContent = p ? fmtRange(p) : 'Program bilgisi mevcut değil';
    el.append(tag, text, time);
    if (pct != null) {
      const track = document.createElement('span');
      track.className = 'studio-progress';
      const fill = document.createElement('i');
      fill.style.width = pct + '%';
      track.append(fill);
      el.append(track);
    }
    return el;
  };
  let lastLogo = '', lastProgram = '';
  const refresh = () => {
    const item = slots[activeSlot] && slots[activeSlot].item;
    const logoKey = item ? item.name + '|' + (item.logo || '') : '';
    if (logoKey !== lastLogo) {
      lastLogo = logoKey;
      avatar.replaceChildren();
      avatar.textContent = item ? initials(item.name) : 'TV';
      if (item && item.logo) {
        const img = document.createElement('img');
        img.alt = '';
        img.onload = () => { if (avatar.contains(img) && img.naturalWidth >= 8) avatar.firstChild?.remove(); };
        img.onerror = () => img.remove();
        avatar.append(img);
        img.src = (item.logo || '').replace(/^http:\/\//i, 'https://');
      }
    }
    const slot = slots[activeSlot];
    live.hidden = !slot || !slot.playing;
    const info = item ? epgNow(item) : null;
    const key = JSON.stringify([item?.url, info?.p?.s, info?.next?.s, !!epg]);
    if (key !== lastProgram) {
      lastProgram = key;
      epgBody.replaceChildren(makeProgram('ŞİMDİ', info?.p, info?.pct), makeProgram('SONRA', info?.next, null));
    } else if (info) {
      const fill = epgBody.querySelector('.studio-progress i');
      if (fill) fill.style.width = info.pct + '%';
    }
  };
  new MutationObserver(refresh).observe(q('#statSlotName'), {childList:true, characterData:true, subtree:true});
  setInterval(refresh, 10000);
  refresh();

  const panelTitle = q('.design-panel-title');
  const count = document.createElement('span');
  count.className = 'studio-count';
  panelTitle.after(count);
  const panelHeading = document.createElement('div');
  panelHeading.className = 'studio-panel-heading';
  const panelEyebrow = document.createElement('span');
  panelEyebrow.className = 'studio-eyebrow';
  panelEyebrow.textContent = 'YAYIN LİSTESİ';
  panelTitle.before(panelHeading);
  panelHeading.append(panelEyebrow, panelTitle, count);
  const syncCount = () => { count.textContent = media === 'radio' ? radios.length : channels.length; };
  document.querySelectorAll('.media-tab').forEach(b => b.addEventListener('click', syncCount));
  new MutationObserver(syncCount).observe(q('#tvCount'), {childList:true, subtree:true});
  new MutationObserver(syncCount).observe(q('#radioCount'), {childList:true, subtree:true});
  syncCount();

  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'studio-all';
  all.textContent = 'Tümü';
  const cats = q('.stage-cats');
  cats.prepend(all);
  all.onclick = () => q('#categoryBar .chip')?.click();
  const syncAll = () => all.classList.toggle('active', !q('.stage-cat.active') && !!q('#categoryBar .chip.active:first-child'));
  new MutationObserver(syncAll).observe(q('#categoryBar'), {childList:true, subtree:true});
  new MutationObserver(syncAll).observe(cats, {attributes:true, subtree:true, attributeFilter:['class']});
  syncAll();

  const quick = document.createElement('section');
  quick.className = 'studio-quick';
  const quickHead = document.createElement('div');
  quickHead.className = 'studio-quick-head';
  quickHead.innerHTML = '<h3>Hızlı erişim</h3><input id="quickSearch" type="search" placeholder="Kanal ara" aria-label="Hızlı erişimde kanal ara" autocomplete="off"><span>TV kanalları</span>';
  const rail = document.createElement('div');
  rail.className = 'studio-quick-rail';
  quick.append(quickHead, rail);
  const _qs = quickHead.querySelector('#quickSearch'); if (_qs) _qs.addEventListener('input', () => updateQuick());
  heading.appendChild(quick); heading.appendChild(epg); // hizli erisim + program bilgisi ayni satirda
  let quickKey = '';
  const updateQuick = () => {
    const items = quickChannels();
    const key = items.map(ch => ch.url).join('|');
    if (key !== quickKey) {
      quickKey = key;
      rail.replaceChildren(...items.map((ch, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'studio-quick-card';
        button.style.setProperty('--quick-hue', String([345, 24, 220, 275, 325, 190][i % 6]));
        const logo = document.createElement('span');
        logo.className = 'studio-quick-logo';
        logo.textContent = initials(ch.name);
        if (ch.logo) {
          const img = document.createElement('img');
          img.alt = '';
          img.onload = () => { if (logo.contains(img) && img.naturalWidth >= 8) logo.firstChild?.remove(); };
          img.onerror = () => img.remove();
          logo.append(img);
          img.src = (ch.logo || '').replace(/^http:\/\//i, 'https://');
        }
        const label = document.createElement('strong');
        label.textContent = ch.name;
        button.append(logo, label);
        button.dataset.url = ch.url;
        button.onclick = () => loadTvItem(ch);
        return button;
      }));
    }
    const current = slots[activeSlot]?.item?.url;
    rail.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.url === current));
    quick.hidden = !items.length;
  };
  new MutationObserver(updateQuick).observe(q('#catFavCount'), {childList:true});
  new MutationObserver(updateQuick).observe(q('#tvCount'), {childList:true, subtree:true});
  new MutationObserver(updateQuick).observe(q('#statSlotName'), {childList:true, subtree:true});
  updateQuick();
})();

/* Playback controls and navigation */
(() => {
  const q = s => document.querySelector(s);
  const stage = q('#stage');
  // v27: deck kaldirildi; kontroller ekranda, global aksiyonlar toolbar'da.
  window.syncDeckControls = function(){};

  // v27: layout panel kaldirildi; pinArea topbar'da.
  const actionNames = {'btnMuteAll':'T?m?n? sustur','btnCloseAll':'T?m?n? kapat','btnPresets':'Kay?tl? sahneler'};
  Object.entries(actionNames).forEach(([id]) => {
    const b = q('#' + id); if (b) b.classList.add('studio-layout-action', 'deck-action');
  });

  // Keep the main channel filters above the category selector.
  const shortcuts = q('.design-shortcuts'), category = q('.design-category');
  category.before(shortcuts);
  q('.studio-all').textContent = 'Tümü';
  const hiddenTab = q('.stage-cat[data-stagecat="Silinen"]');
  const management = q('.design-management');
  if (hiddenTab && management) {
    const hiddenWrap = document.createElement('div');
    hiddenWrap.className = 'studio-hidden-tab';
    hiddenWrap.append(hiddenTab); management.append(hiddenWrap);
  }

  // Settings are grouped into focused pages.
  const settings = q('#settingsPanel');
  const settingsHead = settings.querySelector('.sheet-head');
  settingsHead.querySelector('h3').textContent = 'Ayarlar';
  const settingsTabs = document.createElement('div');
  settingsTabs.className = 'studio-settings-tabs';
  settingsTabs.setAttribute('role','tablist');
  settingsHead.after(settingsTabs);
  const pages = {};
  const activate = key => {
    Object.entries(pages).forEach(([k, p]) => {
      p.panel.hidden = k !== key;
      p.tab.setAttribute('aria-selected', String(k === key));
      p.tab.tabIndex = k === key ? 0 : -1;
    });
  };
  [['play','Oynatma'],['lists','Listeler'],['device','Cihaz']].forEach(([key,label]) => {
    const tab = document.createElement('button');
    tab.type = 'button'; tab.textContent = label; tab.setAttribute('role','tab');
    const panel = document.createElement('section');
    panel.className = 'studio-settings-page'; panel.setAttribute('role','tabpanel');
    pages[key] = {tab, panel};
    tab.onclick = () => activate(key);
    settingsTabs.append(tab); settings.append(panel);
  });
  const append = (key, selector) => {
    const node = settings.querySelector(selector);
    if (node) pages[key].panel.append(node);
  };
  append('lists', '.field:has(#customM3u)');
  append('play', '.toggle-row:has(#optProxy)');
  append('device', '.toggle-row:has(#optHistory)');
  append('play', '.field:has(#sleepSel)');
  const listActions = document.createElement('div');
  listActions.className = 'studio-settings-actions';
  pages.lists.panel.append(listActions);
  ['#refreshList','#btnScanNew'].forEach(s => listActions.append(q(s)));
  append('lists', '#scanStatus');
  append('lists', '#dataInfoTxt');
  const deviceActions = document.createElement('div');
  deviceActions.className = 'studio-settings-actions';
  pages.device.panel.append(deviceActions);
  ['#btnDownloadSingle','#clearData'].forEach(s => deviceActions.append(q(s)));
  append('device', '.install-help');
  append('device', ':scope > p.hint');
  const oldRow = settings.querySelector(':scope > .row.gap');
  if (oldRow && !oldRow.children.length) oldRow.remove();
  activate('play');
})();

/* Responsive channel list tools */
(() => {
  const q = s => document.querySelector(s);
  const menu = q('.design-management');
  if (!menu) return;
  const summary = menu.querySelector('summary');
  summary.innerHTML = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 17h16M8 4v6M16 14v6"/></svg><span>Listeyi düzenle</span><svg class="manage-chevron" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m5 7 5 5 5-5"/></svg>';
  const content = document.createElement('div');
  content.className = 'list-tools-content';
  const actions = document.createElement('div');
  actions.className = 'list-tools-actions';
  const labels = {
    btnNewGroup:'Grup oluştur', btnResetGroups:'Grupları sıfırla',
    btnSortMode:'Kanal sırala', btnSaveOrder:'Kaydet', btnResetOrder:'Sıralamayı sıfırla',
    btnCancelOrder:'İptal', btnExpandAll:'Grupları aç / kapat'
  };
  const icons = {
    btnSortMode:'<path d="M8 4v16m-3-3 3 3 3-3M16 20V4m-3 3 3-3 3 3"/>',
    btnSaveOrder:'<path d="M5 4h12l3 3v13H4V4zm3 0v6h9V4M8 20v-7h9v7"/>',
    btnResetOrder:'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>'
  };
  Object.entries(labels).forEach(([id,label]) => {
    const button = document.getElementById(id);
    if (!button) return;
    button.classList.add('list-tool-action');
    button.dataset.toolLabel = label;
    button.setAttribute('aria-label', label);
    if (icons[id]) button.innerHTML = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[id] + '</svg>';
    actions.append(button);
  });
  content.append(actions);
  const grouped = q('#btnGrouped');
  if (grouped) {
    const row = document.createElement('div');
    row.className = 'list-tool-switch';
    const label = document.createElement('span');
    label.textContent = 'Gruplu görünüm';
    grouped.setAttribute('aria-label','Gruplu görünüm');
    grouped.setAttribute('role','switch');
    const sync = () => grouped.setAttribute('aria-checked', grouped.getAttribute('aria-pressed') === 'true' ? 'true' : 'false');
    new MutationObserver(sync).observe(grouped,{attributes:true,attributeFilter:['aria-pressed']});
    sync();
    row.append(label,grouped);
    content.append(row);
  }
  const sort = q('.sort-wrap');
  if (sort) {
    const label = document.createElement('span');
    label.textContent = 'Sıralama';
    sort.prepend(label);
    content.append(sort);
  }
  ['#btnClearRecent','#btnRestoreAll','#btnLockHidden','.studio-hidden-tab'].forEach(s => {
    const el = q(s);
    if (el) content.append(el);
  });
  menu.append(content);
})();

/* V2: one channel rail follows the current fullscreen owner. */
function quickChannels(){
  const available=channels.filter(c=>!hiddenSet('tv').has(c.url));
  const lookup=new Map(available.map(c=>[c.url,c]));
  return [...new Set([...available.filter(c=>favSet('tv').has(c.url)),...recentArr('tv').map(u=>lookup.get(u)).filter(Boolean),...available])].slice(0,14);
}
(()=>{
  const q=s=>document.querySelector(s),stage=q('#stage');
  const button=(label,html,action)=>{
    const b=document.createElement('button');
    b.type='button'; b.title=label; b.setAttribute('aria-label',label);
    b.innerHTML=html; b.onclick=action; return b;
  };
  const panel=q('#gridPanel'),head=q('.panel-head');
  head.after(q('.search'));
  panel.insertBefore(q('#pinArea'),q('#tileGrid'));
  q('.topbar-stage-actions')?.remove();
  q('.design-management').open=true;
  q('.design-management summary').hidden=true;
  const heading=q('.studio-heading');
  const epg=q('.studio-epg'), epgHead=document.createElement('div');
  epgHead.className='v2-heading';
  epgHead.innerHTML='<h3>Program bilgisi</h3>';
  epgHead.append(q('#btnGuideStage'));epg.prepend(epgHead);
  q('.design-guide-bar').remove();
  q('.stage-toolbar').hidden=true;
  q('#quickSearch').remove();
  const quick=q('.studio-quick-rail');
  for(const dir of [-1,1])q('.studio-quick-head').append(button(dir<0?'Öncekiler':'Sonrakiler',svgIcon(dir<0?'chev-l':'chev-r'),()=>quick.scrollBy({left:dir*quick.clientWidth*.8,behavior:'smooth'})));
  const deck=document.createElement('div');
  deck.className='v2-deck';
  const current=()=>slots[activeSlot];
  const play=button('Oynat / Duraklat',svgIcon('play'),()=>toggleSlotPlay(current()));
  const status=document.createElement('strong');
  const mute=button('Sesi aç/kapat',svgIcon('volume'),()=>{const s=current();if(!s.volume){s.video.volume=s.volume=.4;setSlotMuted(s,false)}else setSlotMuted(s,!s.muted);sync()});
  const volume=document.createElement('input');
  volume.type='range';volume.min=0;volume.max=1;volume.step=.05;volume.setAttribute('aria-label','Ses düzeyi');
  volume.oninput=()=>{const s=current();s.video.volume=s.volume=Number(volume.value);setSlotMuted(s,!s.volume);store.set('tv_vol',volume.value);sync()};
  const open=button('Kanalları göster',svgIcon('layers'),()=>toggle(activeSlot));
  deck.append(play,status,open,mute,volume,button('Tam ekran',svgIcon('full'),()=>toggleTileFullscreen(current())));
  stage.after(deck,heading);
  const exit=button('Tam ekrandan çık',svgIcon('full'),toggleStageFullscreen);
  exit.className='exit-stage';
  stage.append(exit);
  function sync(){
    const s=current();
    if(!s)return;
    status.textContent='E'+(s.idx+1)+' · '+(s.item?.name||'Kanal seç');
    play.innerHTML=svgIcon(s.playing?'pause':'play');
    mute.innerHTML=svgIcon(s.muted||!s.volume?'mute':'volume');
    volume.value=s.muted?0:s.volume;
  }
  window.syncDeckControls=sync;
  for(const s of slots){
    ['playing','pause','volumechange','emptied'].forEach(type=>s.video.addEventListener(type,sync));
  }
  new MutationObserver(sync).observe(q('#statSlotName'),{childList:true});
  sync();
  const strip=document.createElement('nav'),rail=document.createElement('div');
  strip.className='fs-channel-strip';strip.setAttribute('aria-label','Kanal şeridi');
  rail.className='fs-channel-rail';
  let target=0,all=false;
  const hide=()=>{
    strip.classList.remove('is-open');strip.inert=true;
    open.setAttribute('aria-expanded','false');
    stage.classList.remove('ui-on');
    for(const s of slots){s.qualMenu.classList.add('hidden');s.qualBtn.setAttribute('aria-expanded','false')}
  };
  function reveal(){pokeUI();strip.inert=false;strip.classList.add('is-open');open.setAttribute('aria-expanded','true')}
      rail.addEventListener('wheel', e => {
      if (!e.deltaY || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      if (rail.scrollWidth <= rail.clientWidth) return;
      e.preventDefault();
      rail.scrollLeft += e.deltaY;
    }, {passive:false});
    let suppressDragClick = false;
    rail.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      suppressDragClick = false;
      const startX = e.clientX, startScroll = rail.scrollLeft, pointerId = e.pointerId;
      const controller = new AbortController();
      const move = ev => {
        if (ev.pointerId !== pointerId) return;
        const dx = ev.clientX - startX;
        if (!suppressDragClick && Math.abs(dx) < 5) return;
        if (!suppressDragClick) {
          suppressDragClick = true;
          strip?.classList.add('is-dragging');
          rail.setPointerCapture(pointerId);
        }
        ev.preventDefault();
        rail.scrollLeft = startScroll - dx;
        reveal();
      };
      const stop = ev => {
        if (ev.pointerId !== pointerId) return;
        controller.abort();
        strip?.classList.remove('is-dragging');
        if (rail.hasPointerCapture(pointerId)) rail.releasePointerCapture(pointerId);
        reveal();
      };
      window.addEventListener('pointermove', move, {signal:controller.signal, passive:false});
      window.addEventListener('pointerup', stop, {signal:controller.signal});
      window.addEventListener('pointercancel', stop, {signal:controller.signal});
    });
    rail.addEventListener('click', e => {
      if (suppressDragClick && e.detail !== 0) {
        suppressDragClick = false; e.preventDefault(); e.stopImmediatePropagation();
      }
    }, true);

  const tabs=document.createElement('div');
  tabs.className='rail-tabs';
  const quickTab=button('Hızlı erişim','Hızlı erişim',()=>{all=false;show(target)});
  const allTab=button('Tüm kanallar','Tüm kanallar',()=>{all=true;show(target)});
  tabs.append(quickTab,allTab,button('Şeridi kapat',svgIcon('close'),()=>{hide();pokeUI()}));
  strip.append(tabs,rail);
  function show(index){
    const slot=slots[index];target=index;
    const host=slot.el.matches(':fullscreen,.tile-theater')?slot.el:stage;
    if(strip.parentNode!==host)host.append(strip);
    const list=all?channels.filter(c=>!hiddenSet('tv').has(c.url)):quickChannels();
    quickTab.setAttribute('aria-pressed',String(!all));allTab.setAttribute('aria-pressed',String(all));
    rail.replaceChildren(...list.map(c=>{
      const b=button(c.name,'',()=>{
        if(slot.locked){toast('Bu ekran kilitli');return}
        if(activeSlot!==index)selectSlot(index);
        if(slot.item?.url!==c.url)setSlotItem(slot,c,true);
        rail.querySelector('.is-current')?.classList.remove('is-current');b.classList.add('is-current');
        sync();reveal();
      });
      b.className='fs-channel-tile';b.classList.toggle('is-current',slot.item?.url===c.url);
      const name=document.createElement('span');name.className='fs-channel-name';name.textContent=c.name;
      b.append(logoBoxFor(c,'fs-channel-icon'),name);
      return b;
    }));
    reveal();
    const selected=rail.querySelector('.is-current');
    rail.scrollLeft=selected?selected.offsetLeft-rail.offsetLeft:0;
  }
  function toggle(i){if(strip.classList.contains('is-open')&&target===i)hide();else show(i)}
  stage.addEventListener('striprequest',e=>toggle(e.detail));
  stage.addEventListener('overlayhide',hide);
  stage.addEventListener('click',e=>{
    if(e.target.closest('[data-act="quality"]')){hide();pokeUI()}
  },true);
  stage.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
  stage.addEventListener('focusin',e=>{if(e.target.closest('.tile-btn,.vol'))pokeUI()});
  for(const type of ['click','pointerdown','pointerup','pointermove','wheel','focusin']){
    strip.addEventListener(type,e=>{e.stopPropagation();if(strip.classList.contains('is-open'))pokeUI()});
  }
  rail.addEventListener('scroll',()=>{if(!strip.inert)pokeUI()});
  strip.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape')hide();
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();(e.key==='ArrowRight'?e.target.nextElementSibling:e.target.previousElementSibling)?.focus();
    }
  });
  for(const type of ['fullscreenchange','webkitfullscreenchange','tiletheaterchange']){
    document.addEventListener(type,()=>{
      const el=document.fullscreenElement||document.webkitFullscreenElement||q('.tile-theater');
      hide();if(el)show(slots.find(s=>s.el===el)?.idx??activeSlot);
    });
  }
  new MutationObserver(hide).observe(stage,{attributes:true,attributeFilter:['data-layout']});
  document.querySelectorAll('.media-tab').forEach(b=>b.addEventListener('click',hide));
})();

// Capture nested panel scrolls as well as document scrolling on small screens.
(() => {
  const timers = new WeakMap();
  document.addEventListener('scroll', event => {
    const panel = event.target === document ? document.scrollingElement : event.target;
    if (!(panel instanceof Element)) return;
    panel.classList.add('scroll-active');
    clearTimeout(timers.get(panel));
    timers.set(panel, setTimeout(() => {
      panel.classList.remove('scroll-active');
      timers.delete(panel);
    }, 1100));
  }, {capture: true, passive: true});
})();
