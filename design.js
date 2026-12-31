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

  // Kayıtlı sahneler Listeyi düzenle alanına taşındı
  const presetsBtn = q('#btnPresets');
  if (presetsBtn){
    presetsBtn.classList.add('mini-btn');
    presetsBtn.title='Kayıtlı sahneler';
    presetsBtn.setAttribute('aria-label','Kayıtlı sahneler');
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
    const favU = (typeof favSet === 'function') ? favSet('tv') : new Set();
    const byUrlQ = new Map(channels.map(c => [c.url, c]));
    const seenQ = new Set(); const pickedQ = [];
    const pushQ = c => { if (c && !seenQ.has(c.url) && !hiddenSet('tv').has(c.url)){ seenQ.add(c.url); pickedQ.push(c); } };
    channels.forEach(c => { if (favU.has(c.url)) pushQ(c); });
    (typeof recentArr === 'function' ? recentArr() : []).forEach(u => pushQ(byUrlQ.get(u)));
    channels.forEach(c => { if (pickedQ.length < 14) pushQ(c); });
    const qv = ((document.querySelector('#quickSearch') || {}).value || '').toLocaleLowerCase('tr-TR').trim();
    const items = (qv ? pickedQ.filter(c => c.name.toLocaleLowerCase('tr-TR').includes(qv)) : pickedQ).slice(0, 14);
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
  const actionNames = {'btnMuteAll':'Tümünü sustur','btnCloseAll':'Tümünü kapat','btnPresets':'Kayıtlı sahneler'};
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

/* Channel strip for element fullscreen. */
(() => {
  let strip = null, owner = null;
  function hide(force = false) {
    if (!strip || !force && (strip.classList.contains('is-dragging') || strip.contains(document.activeElement) && document.activeElement.matches(':focus-visible'))) return;
    strip.classList.remove('is-open');
    strip.inert = true;
    owner.classList.remove('channel-strip-open');
  }
  function reveal() {
    if (!strip) return;
    strip.inert = false;
    strip.classList.add('is-open');
    owner.classList.add('channel-strip-open');
    owner.dispatchEvent(new Event('playeroverlayrequest'));
  }
  function overlayChanged(e) {
    if (e.detail) {
      strip.inert = false;
      strip.classList.add('is-open');
      owner.classList.add('channel-strip-open');
    } else hide(true);
  }
  function keys(e) {
    if (!strip) return;
    if (!strip.classList.contains('is-open') && ['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault(); e.stopImmediatePropagation(); reveal();
      (strip.querySelector('.is-current') || strip.querySelector('button'))?.focus();
      return;
    }
    if (!strip.contains(document.activeElement) || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    const buttons = [...strip.querySelectorAll('button')];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const direction = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    buttons[(index + direction + buttons.length) % buttons.length]?.focus();
    reveal();
  }
  function end() {
    if (owner) {
      owner.removeEventListener('playeroverlaychange', overlayChanged);
      owner.classList.remove('channel-strip-open');
    }
    document.removeEventListener('keydown', keys, true);
    strip?.remove();
    strip = null; owner = null;
  }
  function sync() {
    const el = document.fullscreenElement || document.webkitFullscreenElement || document.querySelector('.tile-theater');
    if (el === owner) return;
    end();
    const slot = slots.find(s => s.el === el);
    if (!slot) return;
    owner = el;
    strip = document.createElement('nav');
    strip.className = 'fs-channel-strip';
    strip.setAttribute('aria-label','Tam ekran kanalları');
    const rail = document.createElement('div');
    rail.className = 'fs-channel-rail';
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
    strip.append(rail);
    const list = channels.filter(c => !hiddenSet('tv').has(c.url));
    list.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fs-channel-tile';
      b.classList.toggle('is-current', slot.item?.url === c.url);
      b.setAttribute('aria-label', c.name);
      const logo = document.createElement('span');
      logo.className = 'fs-channel-icon'; logo.textContent = initials(c.name);
      if (c.logo) {
        const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
        img.onload = () => { if (logo.contains(img) && img.naturalWidth >= 8) logo.firstChild?.remove(); };
        img.onerror = () => img.remove(); logo.append(img); img.src = (c.logo || '').replace(/^http:\/\//i, 'https://');
      }
      const name = document.createElement('span');
      name.className = 'fs-channel-name'; name.textContent = c.name;
      b.append(logo, name);
      b.onclick = () => {
        if (slot.locked) { toast('Bu ekran kilitli'); return; }
        if (slot.item?.url !== c.url) { selectSlot(slot.idx); setSlotItem(slot,c,true); }
        rail.querySelectorAll('.fs-channel-tile').forEach(x => x.classList.toggle('is-current', x === b));
        reveal();
      };
      rail.append(b);
    });
    owner.append(strip);
    ['click','dblclick','pointerdown','pointerup','pointermove','wheel'].forEach(type =>
      strip.addEventListener(type, e => { e.stopPropagation(); reveal(); }, {passive:true}));
    strip.addEventListener('scroll', reveal, true);
    strip.addEventListener('focusin', reveal);
    strip.addEventListener('focusout', reveal);
    owner.addEventListener('playeroverlaychange', overlayChanged);
    document.addEventListener('keydown', keys, true);
    reveal();
    const current = rail.querySelector('.is-current');
    if (current) rail.scrollLeft = Math.max(0, current.offsetLeft - rail.offsetLeft - 16);
  }
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  document.addEventListener('tiletheaterchange', sync);
})();

/* Tap-to-toggle controls in landscape and fullscreen. */
(() => {
  const stage = document.querySelector('#stage');
  const landscape = window.matchMedia('(orientation: landscape)');
  const timers = new WeakMap();
  const delay = 3000;
  const interactive = 'button, input, select, summary, a, .quality-menu, .tile-progress, .tile-error, .tile-empty, .fs-channel-strip';
  const fullscreen = tile => document.fullscreenElement === tile ||
    document.webkitFullscreenElement === tile || tile.classList.contains('tile-theater');
  function setVisible(tile, visible) {
    clearTimeout(timers.get(tile));
    tile.classList.toggle('overlay-visible', visible);
    tile.dispatchEvent(new CustomEvent('playeroverlaychange', {detail: visible}));
    if (visible) timers.set(tile, setTimeout(() => {
      const focused = tile.querySelector(':focus-visible');
      const menu = tile.querySelector('.quality-menu:not(.hidden)');
      if (focused || menu || tile.querySelector('.fs-channel-strip.is-dragging')) {
        setVisible(tile, true);
      } else setVisible(tile, false);
    }, delay));
  }
  function sync() {
    stage.querySelectorAll('.tile').forEach(tile => {
      const touch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      const managed = fullscreen(tile) || touch || tile.classList.contains('is-expanded-tile') ||
        (landscape.matches && stage.dataset.layout === '1');
      if (managed === tile.classList.contains('overlay-managed')) return;
      tile.classList.toggle('overlay-managed', managed);
      setVisible(tile, managed);
    });
  }
  document.addEventListener('playeroverlayrequest', e => {
    sync();
    if (e.target.classList.contains('overlay-managed')) setVisible(e.target, true);
  }, true);
  stage.addEventListener('click', e => {
    const tile = e.target.closest('.tile.overlay-managed');
    if (!tile || e.target.closest(interactive) || tile.classList.contains('is-empty')) return;
    if (Date.now() < suppressClickUntil) { e.stopImmediatePropagation(); return; }
    const slot = slots[Number(tile.dataset.slot)];
    if (e.detail >= 2 && slot){
      selectSlot(slot.idx);
      dblTapAction(slot, e.clientX);
      e.stopImmediatePropagation();
      return;
    }
    selectSlot(Number(tile.dataset.slot));
    setVisible(tile, !tile.classList.contains('overlay-visible'));
    e.stopImmediatePropagation();
  }, true);
  stage.addEventListener('pointermove', e => {
    const tile = e.target.closest('.tile.overlay-managed');
    if (tile && e.pointerType === 'mouse' && tile.classList.contains('overlay-visible')) setVisible(tile, true);
  }, true);
  stage.addEventListener('pointerdown', e => {
    const tile = e.target.closest('.tile.overlay-managed');
    if (tile && e.target.closest(interactive)) setVisible(tile, true);
  }, true);
  stage.addEventListener('focusin', e => {
    const tile = e.target.closest('.tile.overlay-managed');
    if (tile) setVisible(tile, true);
  });
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  document.addEventListener('tiletheaterchange', sync);
  document.addEventListener('tileexpandchange', sync);
  landscape.addEventListener('change', sync);
  new MutationObserver(sync).observe(stage, {attributes:true, attributeFilter:['data-layout']});
  sync();
})();

/* Enlarge a tile within the existing multi-screen layout. */
(() => {
  const stage = document.querySelector('#stage');
  const tiles = [...stage.querySelectorAll('.tile')];
  let expanded = null;
  function restore() {
    if (!expanded) return;
    expanded.classList.remove('is-expanded-tile');
    expanded = null;
    stage.classList.remove('has-expanded-tile');
    update();
    document.dispatchEvent(new Event('tileexpandchange'));
  }
  function update() {
    tiles.forEach(tile => {
      const button = tile.querySelector('.tile-expand');
      const isExpanded = tile === expanded;
      button.hidden = stage.dataset.layout === '1' || !!expanded && !isExpanded;
      button.setAttribute('aria-label', isExpanded ? 'Ekranı küçült' : 'Ekranı büyüt');
      button.title = isExpanded ? 'Ekranı küçült' : 'Ekranı büyüt';
      button.setAttribute('aria-pressed', String(isExpanded));
      button.innerHTML = isExpanded
        ? '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="8" width="13" height="13" rx="2"/><path d="M8 5V4h12v12h-1"/></svg>'
        : svgIcon('full');
    });
  }
  tiles.forEach(tile => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'tile-expand';
    (tile.querySelector('.ctl-view') || tile).append(button);
    button.onclick = e => {
      e.stopPropagation();
      if (expanded === tile) { restore(); return; }
      restore();
      expanded = tile;
      tile.classList.add('is-expanded-tile');
      stage.classList.add('has-expanded-tile');
      selectSlot(Number(tile.dataset.slot));
      update();
      document.dispatchEvent(new Event('tileexpandchange'));
    };
  });
  document.addEventListener('click', e => {
    if (e.target.closest('.layout-seg button')) restore();
  }, true);
  new MutationObserver(() => { restore(); update(); }).observe(stage, {attributes:true, attributeFilter:['data-layout']});
  update();
})();


/* tv_v29_patch */
(() => {
  const q = (s, r=document) => r.querySelector(s);
  const qa = (s, r=document) => [...r.querySelectorAll(s)];

  // Pin groups toggle (default hidden)
  const body = q('#pinBody'), toggle = q('#btnPinToggle'), label = q('#pinToggleLabel'), area = q('#pinArea');
  const setOpen = (open) => {
    if (!body || !toggle) return;
    body.classList.toggle('hidden', !open);
    body.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = '';
    if (area) area.classList.toggle('is-open', open);
    const ic = toggle.querySelector('use'); if (ic) ic.setAttribute('href', open ? '#i-chevs-u' : '#i-chev-d');
  };
  let open = false;
  try { open = store.get('tv_pin_open','0') === '1'; } catch(e) { open = false; }
  setOpen(open);
  if (toggle) toggle.addEventListener('click', () => { open = !open; try{store.set('tv_pin_open', open?'1':'0');}catch(e){} setOpen(open); });
  qa('.pin-tab').forEach(b => b.addEventListener('click', () => {
    const target = b.dataset.pintab;
    if (typeof pinTab !== 'undefined' && pinTab === target && typeof media !== 'undefined' && media === target) return;
    if (typeof pinTab !== 'undefined') pinTab = target;
    if (typeof syncPinTabs === 'function') syncPinTabs();
    if (typeof media !== 'undefined' && media !== target && typeof switchMedia === 'function') switchMedia(target);
    else if (typeof renderPinGroups === 'function') renderPinGroups();
  }));

  // Quick access rail (fixed bottom single row)
  const quickRail = q('#quickRail'), quickBar = q('#quickBar');
  let quickKey = '';
  const fillQuick = () => {
    if (!quickRail || !quickBar) return;
    const isRadio = typeof media !== 'undefined' && media === 'radio';
    const items = ((isRadio ? (typeof radios!=='undefined'?radios:[]) : (typeof channels!=='undefined'?channels:[])) || [])
      .filter(c => !(typeof hiddenSet==='function' && hiddenSet(isRadio?'radio':'tv').has(c.url))).slice(0, 18);
    const key = (isRadio?'r:':'t:') + items.map(c=>c.url+'|'+c.name).join('|');
    if (key !== quickKey) {
      quickKey = key;
      quickRail.replaceChildren(...items.map(ch => {
        const b = document.createElement('button');
        b.type='button'; b.className='quick-card'; b.dataset.url=ch.url; b.title=ch.name;
        const logo=document.createElement('span'); logo.className='quick-logo';
        if (typeof logoBoxFor==='function') logo.append(logoBoxFor(ch,'quick-logo-box'));
        else { logo.textContent='•'; }
        const name=document.createElement('span'); name.className='quick-name'; name.textContent=ch.name;
        b.append(logo,name);
        b.onclick=()=>{ if(typeof loadItem==='function') loadItem(ch); };
        return b;
      }));
    }
    quickBar.classList.toggle('hidden', !items.length);
  };
  const markQuick = () => {
    if (!quickRail) return;
    const isRadio = typeof media !== 'undefined' && media === 'radio';
    const cur = isRadio ? (typeof bg!=='undefined' && bg && bg.item && bg.item.url) : (typeof slots!=='undefined' && slots[typeof activeSlot!=='undefined'?activeSlot:0] && slots[typeof activeSlot!=='undefined'?activeSlot:0].item && slots[typeof activeSlot!=='undefined'?activeSlot:0].item.url);
    qa('.quick-card', quickRail).forEach(b => b.classList.toggle('active', b.dataset.url === cur));
  };
  const refreshQuick = () => { fillQuick(); markQuick(); };
  ['#tvCount','#radioCount','#statSlotName','#bgStatus'].forEach(s=>{ const el=q(s); if(el) new MutationObserver(refreshQuick).observe(el,{childList:true,subtree:true,characterData:true}); });
  qa('.media-tab').forEach(b=>b.addEventListener('click', ()=>setTimeout(refreshQuick,40)));
  refreshQuick();

  // View mode toggles
  const tileGrid = q('#tileGrid');
  const viewBtns = qa('.view-btn');
  let viewMode = 'cards';
  try { viewMode = store.get('tv_view_mode','cards') || 'cards'; } catch(e){}
  if (!['list','cols','cards'].includes(viewMode)) viewMode='cards';
  const applyView = () => {
    if (tileGrid) tileGrid.dataset.view = viewMode;
    viewBtns.forEach(b=>{ const on=b.dataset.view===viewMode; b.classList.toggle('active',on); b.setAttribute('aria-pressed', String(on)); });
  };
  viewBtns.forEach(b=> b.addEventListener('click', ()=>{ viewMode=b.dataset.view; try{store.set('tv_view_mode',viewMode);}catch(e){} applyView(); }));
  applyView();

  // EPG top
  const epgBody = q('#epgBody');
  const makeRow = (label,title,sub,pct) => {
    const el=document.createElement('div'); el.className='studio-program';
    const tag=document.createElement('span'); tag.className='studio-program-label'; tag.textContent=label;
    const text=document.createElement('strong'); text.textContent=title||'';
    const time=document.createElement('small'); time.textContent=sub||'';
    el.append(tag,text,time);
    if (pct!=null){ const track=document.createElement('span'); track.className='studio-progress'; const fill=document.createElement('i'); fill.style.width=Math.max(0,Math.min(100,pct))+'%'; track.append(fill); el.append(track); }
    return el;
  };
  let lastEpgKey='';
  const refreshEpg = () => {
    if (!epgBody) return;
    const isRadio = typeof media!=='undefined' && media==='radio';
    const __pin = window.__epgPinnedChannel || null;
    const item = __pin ? __pin : (isRadio ? (typeof bg!=='undefined' && bg && bg.item) : (typeof slots!=='undefined' && slots[typeof activeSlot!=='undefined'?activeSlot:0] && slots[typeof activeSlot!=='undefined'?activeSlot:0].item));
    const playing = __pin ? false : (isRadio ? !!(typeof bg!=='undefined' && bg && bg.playing) : !!(typeof slots!=='undefined' && slots[typeof activeSlot!=='undefined'?activeSlot:0] && slots[typeof activeSlot!=='undefined'?activeSlot:0].playing));
    let info=null; try{ info = item && typeof epgNow==='function' ? epgNow(item) : null; }catch(e){ info=null; }
    const group = item && typeof effGroup==='function' ? effGroup(item) : '';
    const key = JSON.stringify([isRadio, item&&item.url, item&&item.name, group, info&&info.p&&info.p.s, info&&info.p&&info.p.t, info&&info.next&&info.next.s, playing]);
    if (key===lastEpgKey){ if(info&&info.p&&info.pct!=null){ const fill=epgBody.querySelector('.studio-progress i'); if(fill) fill.style.width=Math.max(0,Math.min(100,info.pct))+'%'; } return; }
    lastEpgKey=key;
    let nodes;
    if(!item){ nodes=[makeRow('DURUM','Kanal seçilmedi','Listeden bir kanal seçin',null)]; }
    else if(info&&info.p){ nodes=[makeRow('ŞİMDİ',info.p.title, typeof fmtRange==='function'?fmtRange(info.p):'', info.pct), makeRow('SONRA', info.next?info.next.title:'Program bilgisi yok', info.next && typeof fmtRange==='function'?fmtRange(info.next):'', null)]; }
    else if(isRadio){ nodes=[makeRow(playing?'ÇALIYOR':'DURAKLATILDI', item.name, group, null)]; }
    else { nodes=[makeRow('ŞİMDİ', item.name, group+' • Canlı yayın', null), makeRow('SONRA','Program bilgisi yok','',null)]; }
    epgBody.replaceChildren(...nodes);
  };
  ['#statSlotName','#bgStatus'].forEach(s=>{ const el=q(s); if(el) new MutationObserver(refreshEpg).observe(el,{childList:true,subtree:true,characterData:true}); });
  qa('.media-tab').forEach(b=>b.addEventListener('click', ()=>setTimeout(refreshEpg,40)));
  setInterval(refreshEpg, 8000);
  refreshEpg();

  // keep controls shown for 3s on load (app pokeUI also does this; safe)
  setTimeout(()=>{ try{ if(typeof pokeUI==='function') pokeUI(); }catch(e){} }, 700);
})();


/* tv_v31_patch */
(() => {
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // catSel wiring
  const catSel=q('#catSel'), catBar=q('#categoryBar');
  const chipLabel = b => { const c=b.querySelector('.ccount'); return (c?b.textContent.replace(c.textContent,''):b.textContent).trim(); };
  const syncCatSel=()=>{ if(!catSel||!catBar) return; const chips=qa('.chip',catBar); catSel.replaceChildren(...chips.map((b,i)=>{ const o=document.createElement('option'); o.value=String(i); o.textContent=chipLabel(b); o.selected=b.classList.contains('active'); return o; })); };
  if(catSel&&catBar){ catSel.onchange=()=>{ const b=qa('.chip',catBar)[Number(catSel.value)]; if(b) b.click(); }; new MutationObserver(syncCatSel).observe(catBar,{childList:true,subtree:true,attributes:true}); setTimeout(syncCatSel,200); setTimeout(syncCatSel,1000); }

  // hide G/E badges text clutter (keep minimal) - user asked "kanal satırnda G/E alanları yok"
  const style=document.createElement('style');
  style.textContent=`
    .bg-bar{justify-content:flex-start!important;gap:8px!important}
    .bg-bar .spacer{display:none!important}
    .quick-bar{max-width:calc(100vw - 20px)!important;overflow:hidden}
    .quick-rail{max-width:100%;overflow-x:auto;overflow-y:hidden}
    .view-btn{opacity:1!important;border:1px solid #555a66!important;background:#1d1f26!important;color:#fff!important}
    .view-btn.active,.view-btn[aria-pressed="true"]{background:#2a3448!important;border-color:#6ea0ff!important;color:#fff!important;box-shadow:0 0 0 1px rgba(110,160,255,.25)}
    .view-btn .ic{width:18px;height:18px}
    .panel-selects-2col select,.panel-selects-2col .sort-pick select{height:36px!important;border:1px solid #3a3a44!important;background:#1c1c22!important;color:#fff!important;border-radius:9px!important;padding:0 8px!important;font-size:12px!important;width:100%!important;max-width:none!important}
    .panel-selects-2col{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important}
    .stage-cat{font-size:0!important;gap:0!important;padding:8px!important;min-width:36px;justify-content:center}
    .stage-cat .ic,.stage-cat svg{font-size:16px;width:18px;height:18px}
    .stage-cat .cat-count,.stage-cat span.count,.stage-cat b{font-size:11px!important}
    .stage-cat[title*="Gizlenen"]::before{content:'';display:none}
    /* hide "Gizlenenler" text nodes by making button icon-only */
    #catHidden, .stage-cat.hidden-cat-btn {font-size:0!important}
    #catHidden .ic, .stage-cat.hidden-cat-btn .ic{width:18px;height:18px}
    /* pin area left aligned */
    .pin-tabs-left{justify-content:flex-start!important;gap:8px!important}
    .pin-toggle{margin-left:0!important;width:36px!important;min-width:36px!important;padding:0!important;justify-content:center!important}
    .pin-toggle-label{display:none!important}
    .pin-area{padding:10px!important}
    .pin-groups{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px!important}
    .pin-group{padding:8px!important;gap:8px!important;border-radius:12px!important;background:#18181d!important;border:1px solid #31313a!important}
    .pin-mini{min-height:48px!important;padding:8px 10px!important;border-radius:10px!important;justify-content:flex-start!important;gap:10px!important}
    .pin-mini .ms-badge{display:none!important}
    .pin-mini .ms-name{font-size:11px!important;font-weight:700!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .pin-logo-wrap{width:28px;height:28px;flex:0 0 28px}
    .pin-selector{gap:8px!important;margin-top:10px!important}
    .pin-sel{width:34px;height:34px}
    @media(max-width:900px){.pin-groups{grid-template-columns:1fr!important}}
    @media(max-width:700px){.pin-group{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
  `;
  document.head.appendChild(style);

  // make hidden/gizlenen stage-cat icon-only
  qa('.stage-cat').forEach(b=>{
    const t=(b.textContent||'').trim().toLowerCase();
    if(t.includes('gizlenen') || b.id==='catHidden' || (b.dataset && b.dataset.cat==='hidden')){
      // keep icon/svg, remove text nodes
      [...b.childNodes].forEach(n=>{ if(n.nodeType===3 && n.textContent.trim()) n.textContent=''; });
      b.classList.add('hidden-cat-btn');
      b.title='Gizlenenler'; b.setAttribute('aria-label','Gizlenenler');
    }
  });

  // btnChangeGroup - open group menu for active item
  const cg=q('#btnChangeGroup');
  if(cg) cg.addEventListener('click', ()=>{
    try{
      const item = (typeof media!=='undefined' && media==='radio') ? (typeof bg!=='undefined'&&bg?bg.item:null) : (typeof slots!=='undefined' && slots[typeof activeSlot!=='undefined'?activeSlot:0] ? slots[activeSlot].item : null);
      if(item && typeof showGroupMenu==='function') showGroupMenu(item);
      else if(typeof toast==='function') toast('Önce bir kanal seçin');
    }catch(e){ if(typeof toast==='function') toast('Grup değiştirilemedi'); }
  });
})();


/* tv_v32_patch */
(() => {
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // Move pin area above "Yayın Listesi / Kanallar" heading area (already in DOM above panel-head maybe)
  const pin=q('#pinArea');
  const panel=q('#gridPanel') || q('.panel-grid');
  const panelHead=q('.panel-head');
  if(pin && panel && panelHead && !pin.dataset.movedUp){
    panel.insertBefore(pin, panelHead);
    pin.dataset.movedUp='1';
  }

  // Create 2-row container next to yayın listesi icon/heading
  const head = q('.studio-panel-heading') || q('.panel-head');
  const quick=q('#quickBar');
  const bg=q('#bgBar');
  if(head && (quick||bg) && !q('#panelMiniBars')){
    const wrap=document.createElement('div');
    wrap.id='panelMiniBars';
    wrap.className='panel-mini-bars';
    // row 1: quick
    const r1=document.createElement('div'); r1.className='panel-mini-row';
    // row 2: radio
    const r2=document.createElement('div'); r2.className='panel-mini-row';
    if(quick){ quick.classList.remove('hidden'); quick.style.position='static'; quick.style.left='auto'; quick.style.right='auto'; quick.style.bottom='auto'; quick.style.width='100%'; quick.style.maxWidth='100%'; r1.appendChild(quick); }
    if(bg){ bg.classList.remove('hidden'); bg.style.position='static'; bg.style.left='auto'; bg.style.right='auto'; bg.style.bottom='auto'; bg.style.width='100%'; bg.style.maxWidth='100%'; bg.style.display='flex'; r2.appendChild(bg); }
    wrap.append(r1,r2);
    // place next to title inside panel heading
    const titleRow = q('.studio-panel-title-row') || head;
    titleRow.style.display='flex';
    titleRow.style.alignItems='center';
    titleRow.style.gap='10px';
    titleRow.style.flexWrap='wrap';
    titleRow.appendChild(wrap);
  }

  // Ensure fixed style doesn't fight
  const style=document.createElement('style');
  style.textContent=`
    #panelMiniBars{display:flex;flex-direction:column;gap:6px;flex:1 1 260px;min-width:220px;max-width:100%}
    .panel-mini-row{min-width:0;width:100%}
    #panelMiniBars #quickBar{position:static!important;inset:auto!important;margin:0!important;width:100%!important;max-width:100%!important;border-radius:10px}
    #panelMiniBars #bgBar{position:static!important;inset:auto!important;margin:0!important;width:100%!important;max-width:100%!important;border-radius:10px;display:flex!important}
    #quickBar.hidden{display:flex!important} /* when moved into panel keep visible; content may be empty */
    .bg-bar .spacer{display:none!important}
    .pin-area{margin:0 0 10px 0!important}
    .panel-head{align-items:flex-start}
  `;
  document.head.appendChild(style);
})();


/* tv_v33_patch */
(() => {
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const quick=q('#quickBar'); const bg=q('#bgBar');
  // Move bars back to bottom of page as 2 rows (fixed)
  if(quick){
    document.body.appendChild(quick);
    quick.style.cssText='position:fixed;left:10px;right:10px;bottom:calc(66px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;align-items:center;gap:8px;padding:6px 8px;margin:0;width:auto;max-width:none;border-radius:12px;';
  }
  if(bg){
    document.body.appendChild(bg);
    bg.style.cssText='position:fixed;left:10px;right:10px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:61;display:flex;align-items:center;gap:8px;padding:8px 10px;margin:0;width:auto;max-width:none;border-radius:12px;';
    bg.classList.toggle('hidden', !(window.bg && bg.item) && bg.classList.contains('hidden'));
  }
  // place pin selector above toggle row
  const pinArea=q('#pinArea');
  if(pinArea){
    const sel=pinArea.querySelector('.pin-selector');
    const tabs=pinArea.querySelector('.pin-tabs');
    if(sel && tabs && sel.nextElementSibling !== tabs){ pinArea.insertBefore(sel, tabs); }
  }
  // remove duplicate cat select: keep one
  const catSels=qa('#catSel');
  if(catSels.length>1){ catSels.slice(1).forEach(n=>n.closest('label')?.remove() || n.remove()); }
  // ensure "Sırala" label hidden
  qa('.panel-selects-2col span, .sort-pick span').forEach(s=>{ if((s.textContent||'').trim().toLowerCase()==='sırala') s.style.display='none'; });

  // make G/E assignment popup on card click? we'll hook into card-more or add button
  // Add "G/E" quick assign by enhancing existing pin pick flow: when a pinPickTarget is active, show it; else open a small prompt.
  window.openGEPickerForItem = function(ch){
    if(!ch) return;
    const wrap=document.createElement('div');
    wrap.className='ge-picker-backdrop';
    wrap.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:500;display:flex;align-items:center;justify-content:center;padding:16px';
    const box=document.createElement('div');
    box.style.cssText='background:#17171c;border:1px solid #3a3a44;border-radius:14px;max-width:420px;width:100%;padding:14px;color:#fff';
    box.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px"><strong style="font-size:14px">Grup / Ekran seç</strong><button id="geClose" style="width:32px;height:32px;border:1px solid #444;background:#222;color:#fff;border-radius:8px;cursor:pointer">✕</button></div><div style="font-size:12px;color:#bbb;margin-bottom:10px">'+(ch.name||'Kanal')+'</div>';
    const grid=document.createElement('div');
    grid.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:8px';
    [1,2,3].forEach(g=>{
      [1,2,3,4].forEach(e=>{
        const b=document.createElement('button');
        b.textContent='G'+g+'/E'+e;
        b.style.cssText='height:38px;border:1px solid #3a3a44;background:#1f1f25;color:#fff;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer';
        b.onclick=()=>{
          try{
            if(typeof pinChannelTo==='function'){ pinChannelTo(ch,g,e-1); }
            else if(typeof openPinPicker==='function'){ /* fallback */ }
          }catch(err){ console.error(err); }
          wrap.remove();
        };
        grid.appendChild(b);
      });
    });
    box.appendChild(grid);
    wrap.appendChild(box);
    wrap.addEventListener('click',e=>{ if(e.target===wrap) wrap.remove(); });
    document.body.appendChild(wrap);
    box.querySelector('#geClose').onclick=()=>wrap.remove();
  };

  // add G/E button to cards by event delegation
  document.addEventListener('click', (e)=>{
    const btn=e.target.closest('.card-ge');
    if(!btn) return;
    e.preventDefault(); e.stopPropagation();
    const card=btn.closest('.ch-card');
    if(!card) return;
    const url=card.dataset.key;
    const list = (typeof media!=='undefined' && media==='radio') ? (typeof radios!=='undefined'?radios:[]) : (typeof channels!=='undefined'?channels:[]);
    const ch=list.find(x=>x.url===url) || (typeof radios!=='undefined'?radios:[]).find(x=>x.url===url) || (typeof channels!=='undefined'?channels:[]).find(x=>x.url===url);
    if(ch) window.openGEPickerForItem(ch);
  }, true);

  // inject G/E button into cards after render
  const injectGE=()=>{ return;
    qa('.ch-card').forEach(card=>{
      if(card.querySelector('.card-ge')) return;
      const b=document.createElement('button');
      b.className='card-ge';
      b.type='button';
      b.title='G/E ata';
      b.setAttribute('aria-label','Grup/Ekran ata');
      b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';
      b.style.cssText='position:absolute;right:8px;top:50%;transform:translateY(-50%);width:28px;height:28px;border:none;background:transparent;color:#a8a8b3;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer';
      card.appendChild(b);
    });
  };
  const grid=q('#tileGrid');
  if(grid){ let _tg; new MutationObserver(()=>{ clearTimeout(_tg); _tg=setTimeout(injectGE,150); }).observe(grid,{childList:true}); }
  setTimeout(injectGE,500); setTimeout(injectGE,1500);
})();


/* tv_v34_patch */
(() => {
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // Move radio bar to right of TV/Radyo counts in topbar
  const bg=q('#bgBar');
  const mediaTabs=q('.media-tabs');
  if(bg && mediaTabs && !bg.dataset.movedTop){
    mediaTabs.insertAdjacentElement('afterend', bg);
    bg.dataset.movedTop='1';
  }
  if(bg && mediaTabs){
    // force right of media tabs
    if(bg.previousElementSibling !== mediaTabs) mediaTabs.insertAdjacentElement('afterend', bg);
    bg.style.order='5';
    mediaTabs.style.order='5';
    const settings=q('#btnSettings'); if(settings) settings.style.order='7';
  }
  if(bg){
    bg.style.cssText='position:static!important;inset:auto!important;margin:0 0 0 8px!important;max-width:100%!important;display:inline-flex!important;vertical-align:middle';
    bg.style.flex='1 1 280px';
    bg.style.minWidth='0';
    if (window.innerWidth <= 900) { bg.style.flex='1 1 100%'; bg.style.width='100%'; bg.style.margin='4px 0 0 0'; }
    bg.classList.remove('hidden');
  }

  // Move quick bar under screens (left column) until channel list
  const quick=q('#quickBar');
  const stageWrap=q('.stage-wrap') || q('#stage')?.parentElement;
  if(quick && stageWrap && !quick.dataset.movedStage){
    stageWrap.appendChild(quick);
    quick.dataset.movedStage='1';
  } else if(quick && !quick.dataset.movedStage){
    const footer=q('.footer') || q('footer');
    (footer?footer.parentElement:document.body).insertBefore(quick, footer||null);
    quick.dataset.movedStage='1';
  }
  if(quick){
    quick.classList.remove('hidden');
    quick.style.cssText='position:static!important;inset:auto!important;margin:8px 0 0 0!important;width:100%!important;max-width:100%!important;display:flex!important;z-index:1!important';
  }

  // Activate pin group by clicking group card
  document.addEventListener('click',(e)=>{
    const sel=e.target.closest('.pin-sel, #btnPlayPinned, .card-ge'); // ignore
    if(sel) return;
    const g=e.target.closest('.pin-group');
    if(!g) return;
    const idx=[...q('#pinGroups')?.children||[]].indexOf(g);
    if(idx>=0 && typeof activatePinGroup==='function'){ activatePinGroup(idx+1); }
  }, true);

  // remove pin selector if still exists
  qa('.pin-selector').forEach(n=>n.remove());

  // Make list tools single row fixed
  const pt=q('.panel-tools');
  if(pt){ pt.style.flexWrap='nowrap'; pt.style.overflowX='auto'; pt.style.overflowY='hidden'; }

  // Remove category select if still present
  qa('#catSel').forEach(n=>n.remove());
  qa('[data-role="cat-label"]').forEach(n=>n.remove());

  // Default: card view on fresh load only if no stored pref; but user asked default card view
  // also ensure epg closed and groups closed on load
  const epg=q('#epgDisclosure'); if(epg && !window.__epgInit){ epg.open=false; window.__epgInit=true; }
})();

/* fixBgBarResponsive */
(()=>{
  const fix=()=>{ const bg=document.querySelector('#bgBar'); if(!bg) return; if(window.innerWidth<=900){ bg.style.setProperty('flex','1 1 100%','important'); bg.style.setProperty('width','100%','important'); bg.style.setProperty('margin','4px 0 0 0','important'); bg.style.setProperty('min-width','0','important'); } else { bg.style.setProperty('flex','1 1 280px','important'); bg.style.setProperty('width','auto','important'); bg.style.setProperty('margin','0 0 0 8px','important'); bg.style.setProperty('min-width','0','important'); } };
  fix(); window.addEventListener('resize', fix);
})();

/* tv_v40_overlay */
(()=>{
  const stage=document.querySelector('#stage');
  if(!stage) return;
  const show=()=>{ try{ if(typeof pokeUI==='function') pokeUI(); }catch(e){} };
  const hide=()=>{ try{ clearTimeout(window.uiTimer); }catch(e){} stage.classList.remove('ui-on'); stage.querySelectorAll('.tile.overlay-visible').forEach(t=>t.classList.remove('overlay-visible')); };
  stage.addEventListener('mouseenter', show, {passive:true});
  stage.addEventListener('mousemove', show, {passive:true});
  stage.addEventListener('mouseleave', hide, {passive:true});
})();


/* tv_v42_tabs */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const panel=q('#gridPanel') || q('.panel-grid');
  if(!panel) return;

  // build tab row for: Tümü, Son izlenenler, Favoriler, Program bilgisi
  const cats=qa('.stage-cat');
  const epg=q('#epgDisclosure');
  const tabRow=document.createElement('div');
  tabRow.className='panel-tabs-row';
  tabRow.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:nowrap;overflow-x:auto;margin:6px 0 8px';

  // move category chips buttons (Tümü/Son izlenenler/Favoriler/Gizlenenler) into row
  cats.forEach(b=>{ b.style.flex='0 0 auto'; tabRow.appendChild(b); });

  // add Program bilgisi tab button
  if(epg){
    const btn=document.createElement('button');
    btn.type='button'; btn.className='stage-cat epg-tab-btn'; btn.textContent='Program Bilgisi';
    btn.style.flex='0 0 auto';
    btn.onclick=()=>{ epg.open=!epg.open; btn.classList.toggle('active', epg.open); };
    tabRow.appendChild(btn);
    epg.style.margin='0 0 8px 0';
  }

  // place tabRow above epg
  const anchor = epg || q('.panel-selects-2col') || q('.tile-grid');
  if(anchor && anchor.parentElement) anchor.parentElement.insertBefore(tabRow, anchor);

  // category (Tümü 157) and default/sort side by side
  const sortSel=q('#sortSel');
  let catSel=q('#catSel');
  const selRow=document.createElement('div');
  selRow.className='panel-filters-row';
  selRow.style.cssText='display:flex;gap:8px;align-items:center;margin:6px 0 8px';
  if(!catSel){
    // create a category select mirroring chips
    catSel=document.createElement('select');
    catSel.id='catSel'; catSel.className='cat-sel';
    catSel.style.cssText='height:34px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:9px;padding:0 8px;font-size:12px;min-width:0;flex:1 1 0';
    const catBar=q('#categoryBar');
    const chipLabel=b=>{ const c=b.querySelector('.ccount'); return (c?b.textContent.replace(c.textContent,''):b.textContent).trim(); };
    const sync=()=>{ if(!catBar) return; const chips=qa('.chip',catBar); if(!chips.length) return; catSel.replaceChildren(...chips.map((b,i)=>{ const o=document.createElement('option'); o.value=String(i); o.textContent=chipLabel(b)+' '+(b.querySelector('.ccount')?.textContent||''); o.selected=b.classList.contains('active'); return o; })); };
    catSel.onchange=()=>{ const b=qa('.chip',catBar)[Number(catSel.value)]; if(b) b.click(); };
    if(catBar) new MutationObserver(sync).observe(catBar,{childList:true,subtree:true,characterData:true});
    setTimeout(sync,200); setTimeout(sync,1200);
    sync();
  } else {
    catSel.style.flex='1 1 0'; catSel.style.minWidth='0';
  }
  if(sortSel){
    sortSel.style.flex='1 1 0'; sortSel.style.minWidth='0';
    const sortWrap=sortSel.closest('label')||sortSel;
    selRow.appendChild(catSel);
    selRow.appendChild(sortWrap);
  } else {
    selRow.appendChild(catSel);
  }
  if(tabRow.parentElement) tabRow.parentElement.insertBefore(selRow, tabRow.nextSibling);

  const st=document.createElement('style');
  st.textContent=`
    .panel-tabs-row .stage-cat{white-space:nowrap}
    .panel-filters-row select,.panel-filters-row .sort-pick{flex:1 1 0!important;min-width:0!important;width:100%!important}
  `;
  document.head.appendChild(st);
})();


/* tv_v43_tabsfix */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  // remove program info disclosure block (user says already above)
  const epgDisc=q('#epgDisclosure'); if(epgDisc) epgDisc.remove();
  // also remove epg tab button created earlier
  qa('.epg-tab-btn').forEach(b=>b.remove());

  const tabRow=q('.panel-tabs-row');
  if(tabRow){
    // reorder: others then Tümü at right
    const btns=qa('.stage-cat', tabRow);
    const isTumu=b=> (b.textContent||'').toLowerCase().includes('tümü') || b.dataset?.stagecat==='Tümü' || b.dataset?.cat==='all' || b.dataset?.stagecat==='Tümü';
    const tumu=btns.find(isTumu);
    const rest=btns.filter(b=>b!==tumu);
    tabRow.replaceChildren(...rest, ...(tumu?[tumu]:[]));
    // make icon-only where possible (keep text minimal)
    btns.forEach(b=>{
      b.style.display='inline-flex';
      b.style.alignItems='center';
      b.style.justifyContent='center';
      b.style.gap='6px';
    });
  }
})();

/* tv_v44_tabsfix2 */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const tabRow=q('.panel-tabs-row');
  const epg=q('#studioEpg');
  if(tabRow && epg && !q('.epg-toggle-btn', tabRow)){
    const btn=document.createElement('button');
    btn.type='button'; btn.className='stage-cat epg-toggle-btn'; btn.title='Program bilgisi'; btn.setAttribute('aria-label','Program bilgisi');
    btn.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
    btn.onclick=()=>{ epg.classList.toggle('hidden'); btn.classList.toggle('active', !epg.classList.contains('hidden')); };
    // put before Tümü? user said "tümü sağında olsun" in that row, so program info tab should be left of Tümü
    const tumu=[...tabRow.querySelectorAll('.stage-cat')].find(b=>(b.textContent||'').toLowerCase().includes('tümü'));
    if(tumu) tabRow.insertBefore(btn, tumu); else tabRow.appendChild(btn);
  }
  // hide studioEpg big heading text duplicate if any
  const h=q('#studioEpg .studio-epg-head h3'); if(h) h.style.display='none';
})();

/* tv_v45_labels */
(()=>{
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const q=(s,r=document)=>r.querySelector(s);
  const tabRow=q('.panel-tabs-row');
  if(!tabRow) return;
  const icons={
    'tümü':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    'son izlenenler':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    'favoriler':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>',
    'gizlenen':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7"/><path d="M9.5 5.1A11.4 11.4 0 0 1 12 4.8c5 0 8.7 3.5 10 7.2a11.6 11.6 0 0 1-4.1 5.4M6.2 6.3A11.5 11.5 0 0 0 2 12c1.3 3.7 5 7.2 10 7.2 1.8 0 3.5-.4 5-.1"/></svg>',
    'program bilgisi':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'
  };
  const norm=s=>(s||'').toLowerCase().replace(/\s+/g,' ').trim();
  qa('.stage-cat', tabRow).forEach(b=>{
    const t=norm(b.textContent);
    let key=Object.keys(icons).find(k=>t.includes(k));
    if(!key && b.classList.contains('epg-toggle-btn')) key='program bilgisi';
    if(!key) return;
    const label = key==='tümü'?'Tümü': key==='son izlenenler'?'Son İzlenenler': key==='favoriler'?'Favoriler': key==='gizlenen'?'Gizlenenler':'Program Bilgisi';
    b.innerHTML = icons[key] + '<span style="font-size:12px;font-weight:700">'+label+'</span>';
    b.style.display='inline-flex'; b.style.alignItems='center'; b.style.gap='6px';
  });
  // ensure order with Tümü at right end
  const btns=qa('.stage-cat', tabRow);
  const tumu=btns.find(b=>norm(b.textContent).includes('tümü'));
  if(tumu) tabRow.appendChild(tumu);
})();


/* tv_v46_toprow */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const panel=q('#gridPanel') || q('.panel-grid');
  if(!panel) return;
  let tabRow=q('.panel-tabs-row');
  if(!tabRow){
    tabRow=document.createElement('div');
    tabRow.className='panel-tabs-row';
    panel.insertBefore(tabRow, panel.firstChild);
  }
  // move row to very top of panel (upper row)
  const pin=q('#pinArea');
  if(pin && pin.parentElement===panel) panel.insertBefore(tabRow, pin.nextSibling);
  else panel.insertBefore(tabRow, panel.firstChild);

  const icons={
    'gizlenen':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7"/><path d="M9.5 5.1A11.4 11.4 0 0 1 12 4.8c5 0 8.7 3.5 10 7.2a11.6 11.6 0 0 1-4.1 5.4M6.2 6.3A11.5 11.5 0 0 0 2 12c1.3 3.7 5 7.2 10 7.2 1.8 0 3.5-.4 5-.1"/></svg>',
    'son':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    'favoriler':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>',
    'program':'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'
  };
  const norm=s=>(s||'').toLowerCase().replace(/\s+/g,' ').trim();
  const labelFor=(t,btn)=>{
    if(t.includes('silinen')||t.includes('gizlenen')||t.includes('hidden')) return ['gizlenen','Gizlenenler'];
    if(t.includes('son izlenen')||t.includes('son')) return ['son','Son İzlenenler'];
    if(t.includes('favori')) return ['favoriler','Favoriler'];
    if(btn && btn.classList.contains('epg-toggle-btn')) return ['program','Program Bilgisi'];
    if(t.includes('program')) return ['program','Program Bilgisi'];
    return null;
  };

  qa('.stage-cat', tabRow).forEach(btn=>{
    const t=norm(btn.textContent);
    const m=labelFor(t,btn);
    if(!m) return;
    const [k,label]=m;
    btn.innerHTML = icons[k] + '<span class="tab-lbl">'+label+'</span>';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.style.display='inline-flex';
    btn.style.alignItems='center';
    btn.style.gap='6px';
    btn.style.whiteSpace='nowrap';
  });

  // move catSel (Tümü 157 + default) into same row, Tümü at right side
  const catSel=q('#catSel');
  const sortSel=q('#sortSel');
  const selRow=q('.panel-filters-row');
  if(catSel){
    // wrap in small container at right
    let right=q('.panel-tabs-right', tabRow);
    if(!right){ right=document.createElement('div'); right.className='panel-tabs-right'; tabRow.appendChild(right); }
    right.style.cssText='margin-left:auto;display:inline-flex;gap:6px;align-items:center;flex:0 1 420px;min-width:0';
    catSel.style.cssText='height:34px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:9px;padding:0 8px;font-size:12px;min-width:0;flex:1 1 0;width:auto';
    right.appendChild(catSel);
    if(sortSel){
      sortSel.style.cssText='height:34px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:9px;padding:0 8px;font-size:12px;min-width:0;flex:1 1 0;width:auto';
      const wrap=sortSel.closest('label') || sortSel;
      right.appendChild(wrap);
    }
    if(selRow && !selRow.children.length) selRow.remove();
  }

  // ensure Tümü select is rightmost (already in right container). Keep tab buttons left.
  tabRow.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;margin:4px 0 8px;padding:0';
})();


/* tv_v47_counts */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const tabRow=q('.panel-tabs-row');
  if(!tabRow) return;
  const norm=s=>(s||'').toLowerCase().replace(/\s+/g,' ').trim();
  const map=[
    {key:'gizlenen', id:'catHiddenCount', lockId:'catHiddenLock', label:'Gizlenenler', icon:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7"/><path d="M9.5 5.1A11.4 11.4 0 0 1 12 4.8c5 0 8.7 3.5 10 7.2a11.6 11.6 0 0 1-4.1 5.4M6.2 6.3A11.5 11.5 0 0 0 2 12c1.3 3.7 5 7.2 10 7.2 1.8 0 3.5-.4 5-.1"/></svg>'},
    {key:'son', id:'catRecentCount', label:'Son İzlenenler', icon:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>'},
    {key:'favori', id:'catFavCount', label:'Favoriler', icon:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>'},
  ];
  qa('.stage-cat', tabRow).forEach(btn=>{
    const t=norm(btn.textContent + ' ' + (btn.dataset.stagecat||'') + ' ' + (btn.title||''));
    const m = map.find(x=>t.includes(x.key) || (x.key==='gizlenen' && (t.includes('silinen')||t.includes('hidden'))));
    if(!m) return;
    // preserve existing count value if present
    const oldCount = btn.querySelector('#'+m.id)?.textContent || btn.querySelector('.cat-count')?.textContent || '0';
    const lock = m.lockId ? '<span id="'+m.lockId+'"></span>' : '';
    btn.innerHTML = m.icon + '<span class="tab-lbl">'+m.label+'</span><span class="cat-count" id="'+m.id+'" style="font-size:11px;opacity:.75;margin-left:2px">'+oldCount+'</span>' + lock;
    btn.title=m.label; btn.setAttribute('aria-label', m.label);
    btn.style.display='inline-flex'; btn.style.alignItems='center'; btn.style.gap='6px'; btn.style.whiteSpace='nowrap';
  });
  // re-trigger count update if function exists
  try{ if(typeof updateStageCats==='function') updateStageCats(); }catch(e){}
})();


/* tv_v48_fix */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // remove panel heading texts (YAYIN LISTESI / Kanallar)
  qa('.studio-panel-heading,.design-panel-head').forEach(el=>{ el.style.display='none'; });
  const ph=q('.panel-head');
  // hide "Kanallar 165" count pill text but keep icon
  const grouped=q('#btnGrouped'); if(grouped){ const sp=grouped.querySelector('span'); if(sp) sp.style.display='none'; grouped.title='Gruplara ayır / düz liste'; }

  // remove Tümü row completely
  qa('.panel-tabs-row,.panel-filters-row').forEach(el=>el.remove());

  // remove "Kategori" label/heading if any
  qa('label,div,span,p').forEach(el=>{
    if(el.children.length===0 && (el.textContent||'').trim().toLowerCase()==='kategori') el.style.display='none';
  });
  // move default(filter)=sortSel next to where category was (put into panel-head or a compact row)
  const sortSel=q('#sortSel');
  if(sortSel){
    sortSel.style.maxWidth='150px';
    sortSel.style.height='32px';
    const wrap=sortSel.closest('label') || sortSel;
    wrap.style.margin='0';
    wrap.style.flex='0 0 auto';
    // place in panel-head (upper area) at start
    if(ph) ph.insertBefore(wrap, ph.firstChild);
  }

  // TV/Radio counts next to pin tabs
  const tvTab=q('.pin-tab[data-pintab="tv"]');
  const rdTab=q('.pin-tab[data-pintab="radio"]');
  const setCounts=()=>{
    const tvN=(typeof channels!=='undefined' && channels)?channels.length:(q('#tvCount')?.textContent||'').replace(/\D/g,'');
    const rdN=(typeof radios!=='undefined' && radios)?radios.length:(q('#radioCount')?.textContent||'').replace(/\D/g,'');
    if(tvTab){
      tvTab.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-tv"/></svg><span class="pin-tab-count" style="font-size:11px;font-weight:800;margin-left:4px">'+(tvN||'')+'</span>';
      tvTab.style.display='inline-flex'; tvTab.style.alignItems='center'; tvTab.style.gap='4px';
    }
    if(rdTab){
      rdTab.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-radio"/></svg><span class="pin-tab-count" style="font-size:11px;font-weight:800;margin-left:4px">'+(rdN||'')+'</span>';
      rdTab.style.display='inline-flex'; rdTab.style.alignItems='center'; rdTab.style.gap='4px';
    }
  };
  setCounts(); setTimeout(setCounts,800); setTimeout(setCounts,2000);

  // Move requested icons to an upper row (panel-head is used as the upper control row)
  // requested: kayıtlı sahneler, yeni grup oluştur, grup, kanal orjinale döndür, sıralama, tümgrupları kapat, grupları ayır
  // remove "listeyi düzenle" (btnEditList) already hidden; also hide sort text label etc.
  const moveIds=['btnPresets','btnNewGroup','btnChangeGroup','btnResetGroups','btnSortMode','btnExpandAll','btnGrouped'];
  if(ph){
    // create a compact upper row container before panel-head
    let topRow=q('.panel-top-icons');
    if(!topRow){ topRow=document.createElement('div'); topRow.className='panel-top-icons'; ph.parentElement.insertBefore(topRow, ph); }
    topRow.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:nowrap;overflow-x:auto;margin:2px 0 6px 0;padding:0';
    moveIds.forEach(id=>{ const el=q('#'+id); if(el){ el.style.display='inline-flex'; topRow.appendChild(el); } });
    // move sortSel also to topRow
    if(sortSel){ const wrap=sortSel.closest('label')||sortSel; topRow.insertBefore(wrap, topRow.firstChild); }
    // move view-seg into panel-head end or topRow end
    const viewSeg=q('.view-seg', ph); if(viewSeg){ viewSeg.style.marginLeft='auto'; topRow.appendChild(viewSeg); }
    // hide leftover empty panel-head if nothing visible
    const visible=[...ph.children].some(el=>el.offsetParent!==null && !el.classList.contains('spacer'));
    if(!visible) ph.style.display='none';
  }

  // Fix btnPinToggle (groups open/close)
  const pinBtn=q('#btnPinToggle');
  const pinBody=q('#pinBody');
  if(pinBtn && pinBody && !pinBtn.dataset.v48){
    pinBtn.dataset.v48='1';
    pinBtn.addEventListener('click', (e)=>{
      // if v29 already bound, this will toggle twice; guard by checking state after microtask
    }, {capture:false});
  }
  // ensure toggle works reliably by direct handler
  if(pinBtn && pinBody){
    pinBtn.onclick = (e)=>{
      e.preventDefault(); e.stopPropagation();
      const hidden = pinBody.classList.toggle('hidden');
      pinBody.hidden = hidden;
      pinBtn.setAttribute('aria-expanded', String(!hidden));
      const area=q('#pinArea'); if(area) area.classList.toggle('is-open', !hidden);
      const use=pinBtn.querySelector('use'); if(use) use.setAttribute('href', hidden ? '#i-chev-d' : '#i-chevs-u');
      try{ if(typeof store!=='undefined' && store.set) store.set('tv_pin_open', hidden?'0':'1'); }catch(_){ }
    };
  }

  // Fix "Tüm grupları kapat/aç" (btnExpandAll)
  const exp=q('#btnExpandAll');
  if(exp && false){
    const _noop48 = (e)=>{
      e.preventDefault(); e.stopPropagation();
      const groups = qa('.group');
      if(!groups.length) return;
      const anyClosed = groups.some(g=>g.classList.contains('collapsed'));
      groups.forEach(g=>{
        const name=g.dataset.group;
        if(anyClosed){ g.classList.remove('closed'); try{ if(typeof collapsed!=='undefined' && collapsed.delete) collapsed.delete(name); }catch(_){} }
        else { g.classList.add('closed'); try{ if(typeof collapsed!=='undefined' && collapsed.add) collapsed.add(name); }catch(_){} }
      });
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
      // update icon
      const use=exp.querySelector('use');
      if(use) use.setAttribute('href', anyClosed ? '#i-chevs-d' : '#i-chevs-u');
      exp.title = anyClosed ? 'Tüm grupları kapat' : 'Tüm grupları aç';
    };
  }

  // Default groups closed on first render
  const closeGroupsDefault=()=>{
    qa('.group').forEach(g=>{ if(!g.dataset.userToggled) g.classList.add('closed'); });
  };
  setTimeout(closeGroupsDefault, 300);
  setTimeout(closeGroupsDefault, 1200);

  // radio bar width ends at last component
  const bg=q('#bgBar');
  if(bg){
    bg.style.setProperty('flex','0 0 auto','important');
    bg.style.setProperty('width','max-content','important');
    bg.style.setProperty('max-width','100%','important');
  }

  // move quick bar to an upper row (stage toolbar)
  const quick=q('#quickBar');
  const stageToolbar=q('.stage-toolbar') || q('.stage-top') || q('.stage-head');
  if(quick && stageToolbar && !quick.dataset.movedTop){
    stageToolbar.appendChild(quick);
    quick.dataset.movedTop='1';
    quick.style.cssText='position:static!important;inset:auto!important;margin:0 0 0 auto!important;width:auto!important;max-width:100%!important;display:flex!important;flex:1 1 auto!important;min-width:0!important;background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important';
  }

  // Quick cards: icon only, bigger (also remove names if re-rendered)
  const fixQuick=()=>{
    qa('.quick-name').forEach(n=>n.remove());
    qa('.quick-card').forEach(c=>{ c.style.minWidth='52px'; c.style.width='52px'; c.style.height='52px'; c.style.padding='6px'; c.style.justifyContent='center'; });
    qa('.quick-logo, .quick-logo img, .quick-logo svg, .quick-logo-box').forEach(el=>{ el.style.width='34px'; el.style.height='34px'; });
  };
  fixQuick(); setTimeout(fixQuick,500); setTimeout(fixQuick,1500);
  const qr=q('#quickRail');
  if(qr){ let _tq; new MutationObserver(()=>{ clearTimeout(_tq); _tq=setTimeout(fixQuick,150); }).observe(qr,{childList:true}); }

  // PiP always visible
  const fixPip=()=>{
    qa('.btn-pip, [data-action="pip"]').forEach(b=>{ b.style.display='inline-flex'; b.style.opacity='1'; b.style.visibility='visible'; b.style.pointerEvents='auto'; });
  };
  fixPip(); setTimeout(fixPip,800);
  const stage=q('#stage'); if(stage) new MutationObserver(fixPip).observe(stage,{childList:true,subtree:true});

  // Progress bar: current time at start, total at end, hover time tooltip
  const fmtTime=(s)=>{
    if(!isFinite(s)||s<0) return '0:00';
    const h=Math.floor(s/3600), m=Math.floor((s%3600)/60), sec=Math.floor(s%60);
    return h>0 ? h+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0') : m+':'+String(sec).padStart(2,'0');
  };
  const enhanceProgress=(tile)=>{
    if(!tile || tile.dataset.progEnhanced) return;
    tile.dataset.progEnhanced='1';
    const prog=tile.querySelector('.tile-progress, .progress, input[type="range"].seek, .seek');
    const video=tile.querySelector('video');
    if(!prog || !video) return;
    let row = tile.querySelector('.time-row');
    if(!row){
      row=document.createElement('div'); row.className='time-row';
      row.style.cssText='display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#ddd;padding:2px 6px 0;pointer-events:none';
      row.innerHTML='<span class="t-cur">0:00</span><span class="t-hover" style="opacity:.85"></span><span class="t-dur">0:00</span>';
      prog.parentElement && prog.parentElement.insertBefore(row, prog.nextSibling);
    }
    const cur=row.querySelector('.t-cur'); const dur=row.querySelector('.t-dur'); const hov=row.querySelector('.t-hover');
    const upd=()=>{ if(cur) cur.textContent=fmtTime(video.currentTime); if(dur) dur.textContent=fmtTime(video.duration); };
    video.addEventListener('timeupdate', upd);
    video.addEventListener('loadedmetadata', upd);
    video.addEventListener('durationchange', upd);
    const seek = tile.querySelector('input[type="range"]') || prog;
    if(seek){
      const showHover=(e)=>{
        const rect=seek.getBoundingClientRect();
        const x=(e.touches?e.touches[0].clientX:e.clientX)-rect.left;
        const pct=Math.max(0,Math.min(1,x/rect.width));
        const t = (isFinite(video.duration)?video.duration:0)*pct;
        if(hov){ hov.textContent=fmtTime(t); hov.style.opacity='1'; }
      };
      const hideHover=()=>{ if(hov){ hov.textContent=''; hov.style.opacity='0'; } };
      seek.addEventListener('mousemove', showHover);
      seek.addEventListener('mouseleave', hideHover);
      seek.addEventListener('touchmove', showHover, {passive:true});
      seek.addEventListener('touchend', hideHover, {passive:true});
    }
  };
  const scanProg=()=> qa('.tile').forEach(enhanceProgress);
  scanProg(); setTimeout(scanProg,1000);
  if(stage) new MutationObserver(scanProg).observe(stage,{childList:true,subtree:true});
})();


/* tv_v49_fix2 */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  // quick bar: place as its own row above stage (visible)
  const quick=q('#quickBar');
  const stageWrap=q('.stage-wrap') || q('#stage')?.parentElement;
  const toolbar=q('.stage-toolbar');
  if(quick && stageWrap){
    const row = q('.quick-top-row') || document.createElement('div');
    row.className='quick-top-row';
    row.style.cssText='display:flex;align-items:center;gap:8px;margin:0 0 6px 0;width:100%;min-width:0;overflow:hidden';
    if(!row.parentElement){
      if(toolbar) toolbar.insertAdjacentElement('afterend', row);
      else stageWrap.insertBefore(row, stageWrap.firstChild);
    }
    row.appendChild(quick);
    quick.classList.remove('hidden');
    quick.style.cssText='position:static!important;inset:auto!important;margin:0!important;width:100%!important;max-width:100%!important;display:flex!important;flex:1 1 auto!important;min-width:0!important;background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important;overflow:auto!important';
  }
  const fixQuick=()=>{
    qa('.quick-name').forEach(n=>n.remove());
    qa('.quick-card').forEach(c=>{ c.style.minWidth='48px'; c.style.width='48px'; c.style.height='48px'; c.style.padding='4px'; c.style.justifyContent='center'; c.style.flex='0 0 auto'; });
    qa('.quick-logo').forEach(el=>{ el.style.width='34px'; el.style.height='34px'; el.style.display='inline-flex'; });
    qa('.quick-logo img, .quick-logo svg, .quick-logo-box').forEach(el=>{ el.style.width='34px'; el.style.height='34px'; });
  };
  fixQuick(); setTimeout(fixQuick,400); setTimeout(fixQuick,1500);
  const qr=q('#quickRail'); if(qr){ let _tq; new MutationObserver(()=>{ clearTimeout(_tq); _tq=setTimeout(fixQuick,150); }).observe(qr,{childList:true}); }

  // groups default collapsed
  const collapseAll=()=>{
    qa('.group').forEach(g=>g.classList.add('collapsed'));
    try{ if(typeof collapsed!=='undefined' && collapsed.clear){ /* don't wipe user pref permanently */ } }catch(_){}
  };
  /* auto-collapse disabled */
})();


/* tv_v50_iconorder */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  // remove "listeyi düzenle" if exists
  qa('button, .mini-btn, .tool-btn').forEach(b=>{
    const t=(b.textContent||'').toLowerCase().trim();
    const title=(b.getAttribute('title')||'').toLowerCase();
    if(t.includes('listeyi düzenle') || title.includes('listeyi düzenle') || b.id==='btnEditList') b.remove();
  });

  const topRow = q('.panel-top-icons');
  const btnNew = q('#btnNewGroup');
  const btnPresets = q('#btnPresets');
  const btnWatch = q('#btnWatchLog'); // izleme geçmişi
  if(topRow && btnNew){
    if(btnWatch){ btnWatch.classList.add('icon-only'); topRow.insertBefore(btnWatch, btnNew); }
    if(btnPresets){ topRow.insertBefore(btnPresets, btnNew); }
  } else if(btnNew && btnNew.parentElement){
    if(btnWatch) btnNew.parentElement.insertBefore(btnWatch, btnNew);
    if(btnPresets) btnNew.parentElement.insertBefore(btnPresets, btnNew);
  }
})();


/* tv_v51_iconorder2 */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const topRow=q('.panel-top-icons');
  const btnNew=q('#btnNewGroup');
  const btnPresets=q('#btnPresets'); // kayıtlı sahneler
  const btnWatch=q('#btnWatchLog');   // izleme geçmişi
  const target = (topRow && btnNew && btnNew.parentElement===topRow) ? topRow : (btnNew?btnNew.parentElement:null);
  if(target && btnNew){
    if(btnPresets) target.insertBefore(btnPresets, btnNew);
    if(btnWatch) target.insertBefore(btnWatch, btnNew);
  }
})();


/* tv_v52_iconorder3 */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const fix=()=>{
    const topRow=q('.panel-top-icons');
    const btnNew=q('#btnNewGroup');
    const btnPresets=q('#btnPresets');
    const btnWatch=q('#btnWatchLog');
    const target=(topRow&&btnNew&&btnNew.parentElement===topRow)?topRow:(btnNew?btnNew.parentElement:null);
    if(target&&btnNew){
      if(btnPresets && btnPresets.nextSibling!==btnWatch && btnPresets.parentElement!==target) target.insertBefore(btnPresets, btnNew);
      if(btnWatch && btnWatch.parentElement!==target) target.insertBefore(btnWatch, btnNew);
      // ensure final order: presets, watch, newGroup
      if(btnPresets && btnNew) target.insertBefore(btnPresets, btnNew);
      if(btnWatch && btnNew) target.insertBefore(btnWatch, btnNew);
    }
  };
  fix(); setTimeout(fix,500); setTimeout(fix,1500); setTimeout(fix,3000);
})();


/* tv_v53_tabs */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const topRow=q('.panel-top-icons');
  if(!topRow) return;
  // avoid duplicates
  if(q('.panel-filter-tabs')) return;

  const tabs=document.createElement('div');
  tabs.className='panel-filter-tabs';
  tabs.style.cssText='display:inline-flex;gap:6px;align-items:center;flex:0 0 auto;margin-right:8px';

  const make=(label, cat, iconSvg, idCount, idExtra)=>{
    const b=document.createElement('button');
    b.type='button';
    b.className='stage-cat mini-btn';
    b.dataset.stagecat=cat;
    b.title=label;
    b.setAttribute('aria-label',label);
    b.style.cssText='display:inline-flex;align-items:center;gap:6px;white-space:nowrap;height:34px;padding:0 10px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:9px;cursor:pointer';
    b.innerHTML = iconSvg + '<span class="tab-lbl" style="font-size:12px;font-weight:700">'+label+'</span>' + (idCount?('<span class="cat-count" id="'+idCount+'" style="font-size:11px;opacity:.75">0</span>'):'') + (idExtra||'');
    b.onclick=()=>{
      try{ if(typeof activeCat!=='undefined') activeCat = cat; }catch(_){ }
      // toggle off if same? keep simple: set active
      try{ if(typeof buildChips==='function') buildChips(); }catch(_){}
      try{ if(typeof render==='function') render(); }catch(_){}
      // active state
      qa('.stage-cat').forEach(x=>x.classList.toggle('active', x.dataset.stagecat=== (typeof activeCat!=='undefined'?activeCat:cat)));
    };
    return b;
  };

  const icoAll='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  const icoRecent='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>';
  const icoFav='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>';
  const icoDel='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7"/><path d="M9.5 5.1A11.4 11.4 0 0 1 12 4.8c5 0 8.7 3.5 10 7.2a11.6 11.6 0 0 1-4.1 5.4M6.2 6.3A11.5 11.5 0 0 0 2 12c1.3 3.7 5 7.2 10 7.2 1.8 0 3.5-.4 5-.1"/></svg>';

  const TUMU = 'Tümü';
  const SON = 'Son İzlenen';

  const bAll = make('Tümü', TUMU, icoAll, null, '');
  const bSon = make('Son İzlenenler', SON, icoRecent, 'catRecentCount', '');
  const bFav = make('Favoriler', 'Favoriler', icoFav, 'catFavCount', '');
  const bDel = make('Silinenler', 'Silinen', icoDel, 'catHiddenCount', '<span id="catHiddenLock"></span>');
  // order: Tümü then Son İzlenenler, Favoriler, Silinenler
  tabs.append(bAll,bSon,bFav,bDel);
  topRow.insertBefore(tabs, topRow.firstChild);

  // keep view-seg at far right
  const viewSeg=q('.view-seg', topRow);
  if(viewSeg) topRow.appendChild(viewSeg);

  // mark active
  const sync=()=>{
    const cur = (typeof activeCat!=='undefined'?activeCat:TUMU);
    [bAll,bSon,bFav,bDel].forEach(b=>b.classList.toggle('active', b.dataset.stagecat===cur));
  };
  sync(); setTimeout(sync,500);

  try{ if(typeof updateStageCats==='function') updateStageCats(); }catch(_){}
})();


/* tv_v54_compact */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const topRow=q('.panel-top-icons');
  if(!topRow) return;

  // make Tümü/Son İzlenenler/Favoriler/Silinenler icon-only
  qa('.panel-filter-tabs .stage-cat').forEach(b=>{
    const lbl=b.querySelector('.tab-lbl'); if(lbl) lbl.style.display='none';
    b.style.padding='0 8px';
    b.style.minWidth='34px';
    b.style.justifyContent='center';
  });

  // add category + filter listing areas to far left of these tabs
  const tabs=q('.panel-filter-tabs');
  let left=q('.panel-left-filters');
  if(!left){
    left=document.createElement('div');
    left.className='panel-left-filters';
    left.style.cssText='display:inline-flex;gap:6px;align-items:center;flex:0 1 320px;min-width:0;margin-right:6px';
    if(tabs) topRow.insertBefore(left, tabs);
    else topRow.insertBefore(left, topRow.firstChild);
  }

  // category select (Tümü 157 etc.) from categoryBar
  let catSel=q('#catSel');
  const catBar=q('#categoryBar');
  if(!catSel){
    catSel=document.createElement('select');
    catSel.id='catSel'; catSel.className='cat-sel';
    catSel.title='Kategori';
    catSel.setAttribute('aria-label','Kategori');
    catSel.style.cssText='height:34px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:9px;padding:0 8px;font-size:12px;min-width:0;flex:1 1 0;max-width:180px';
    const chipLabel=b=>{ const c=b.querySelector('.ccount'); return ((c?b.textContent.replace(c.textContent,''):b.textContent)||'').trim(); };
    const sync=()=>{
      if(!catBar) return;
      const chips=qa('.chip',catBar);
      if(!chips.length) return;
      const opts=chips.map((b,i)=>{
        const o=document.createElement('option');
        o.value=String(i);
        const name=chipLabel(b);
        const count=(b.querySelector('.ccount')?.textContent||'').trim();
        o.textContent = name + (count?(' '+count):'');
        o.selected=b.classList.contains('active');
        return o;
      });
      catSel.replaceChildren(...opts);
    };
    catSel.onchange=()=>{ const b=qa('.chip',catBar)[Number(catSel.value)]; if(b) b.click(); };
    if(catBar) new MutationObserver(sync).observe(catBar,{childList:true,subtree:true,attributes:true,characterData:true});
    setTimeout(sync,100); setTimeout(sync,800); setTimeout(sync,2000);
    sync();
  } else {
    catSel.style.maxWidth='180px';
  }
  left.appendChild(catSel);

  // filter/listing select (sort/default) 
  let sortSel=q('#sortSel');
  if(!sortSel){
    sortSel=document.createElement('select');
    sortSel.id='sortSel';
    sortSel.setAttribute('aria-label','Sıralama');
    sortSel.style.cssText='height:34px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:9px;padding:0 8px;font-size:12px;min-width:0;flex:1 1 0;max-width:150px';
    [
      ['default','Varsayılan'],['az','A-Z'],['za','Z-A'],['favfirst','Favoriler önce'],['recentfirst','Son izlenenler önce'],['group','Gruba göre'],['onair','Ekrandakiler önce']
    ].forEach(([v,t])=>{ const o=document.createElement('option'); o.value=v; o.textContent=t; sortSel.appendChild(o); });
    // wire to existing sort logic if present
    sortSel.addEventListener('change', ()=>{
      try{ if(typeof sortMode!=='undefined'){ sortMode = sortSel.value; } }catch(_){}
      try{ if(typeof render==='function') render(); }catch(_){}
      try{ if(typeof renderPanel==='function') renderPanel(); }catch(_){}
      try{ if(typeof buildGrid==='function') buildGrid(); }catch(_){}
    });
  } else {
    sortSel.style.maxWidth='150px';
  }
  left.appendChild(sortSel);

  // clean rows below top row down to channel list
  const panel=q('#gridPanel') || q('.panel-grid');
  if(panel){
    // hide panel-head if still visible/empty-ish
    const ph=q('.panel-head', panel); if(ph) ph.style.display='none';
    // remove extra select rows / disclosure remnants
    qa('.panel-selects-2col, .studio-epg-disclosure, #epgDisclosure, .panel-filters-row, .panel-tabs-row', panel).forEach(el=>el.remove());
    // hide empty wrappers between topRow and tileGrid
    let el = topRow ? topRow.nextElementSibling : null;
    const grid = q('#tileGrid', panel);
    while(el && el !== grid){
      const next = el.nextElementSibling;
      if(el.classList.contains('panel-head') || el.classList.contains('panel-selects-2col') || el.classList.contains('studio-epg-disclosure') || el.classList.contains('panel-filters-row') || el.classList.contains('panel-tabs-row')){
        el.remove();
      } else if(el.children.length===0 && !(el.textContent||'').trim()){
        el.remove();
      }
      el = next;
    }
  }

  // keep view-seg at far right
  const viewSeg=q('.view-seg', topRow); if(viewSeg) { viewSeg.style.marginLeft='auto'; topRow.appendChild(viewSeg); }
})();


/* tv_v55_collapsefix */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  const isClosed = (g)=> g.classList.contains('closed') || g.classList.contains('collapsed');
  const setClosed = (g,val)=>{
    g.classList.toggle('closed', val);
    // collapsed compat removed
    const name=g.dataset.group;
    try{
      if(typeof collapsed!=='undefined'){
        if(val) collapsed.add(name); else collapsed.delete(name);
      }
    }catch(_){}
  };

  // Fix expand/collapse all button
  const exp=q('#btnExpandAll');
  if(exp && false){
    const _noop55 = (e)=>{
      e.preventDefault(); e.stopPropagation();
      const groups = qa('.group');
      if(!groups.length) return;
      const anyClosed = groups.some(isClosed);
      groups.forEach(g=>setClosed(g, !anyClosed ? true : false));
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
      const use=exp.querySelector('use');
      if(use) use.setAttribute('href', anyClosed ? '#i-chevs-d' : '#i-chevs-u');
      exp.title = anyClosed ? 'Tüm grupları kapat' : 'Tüm grupları aç';
    };
  }

  // Default collapsed on load (use correct class)
  const collapseDefault=()=>{
    qa('.group').forEach(g=>{ if(!g.dataset.userToggled) setClosed(g,true); });
    try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
  };
  /* auto-collapse disabled */

  // Also ensure individual group head toggle stays in sync with collapsed set
  // (app.js uses 'closed' class; we just make sure collapsed set is updated)
  document.addEventListener('click', (e)=>{
    return;
    const head = e.target.closest('.group-head');
    if(!head) return;
    const g = head.closest('.group');
    if(!g) return;
    // let app handle toggle; then sync after
    setTimeout(()=>{
      const name=g.dataset.group;
      const closed = isClosed(g);
      try{ if(typeof collapsed!=='undefined'){ if(closed) collapsed.add(name); else collapsed.delete(name); } }catch(_){}
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
    }, 0);
  }, true);
})();


/* tv_v56_cleanup */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const panel=q('#gridPanel')||q('.panel-grid');
  const grid=q('#tileGrid');
  if(panel && grid){
    // remove redundant rows between top controls and channel list
    let el = panel.firstElementChild;
    while(el && el!==grid){
      const next=el.nextElementSibling;
      const cls=(el.className||'').toString();
      const id=el.id||'';
      const isKeep = id==='pinArea' || cls.includes('panel-top-icons');
      const isRedundant = cls.includes('design-management') || cls.includes('design-shortcuts') || cls.includes('design-category') || cls.includes('panel-selects') || cls.includes('studio-epg-disclosure') || id==='epgDisclosure';
      if(!isKeep && isRedundant){ el.remove(); }
      // also remove any visible row that is just "Listeyi düzenle" / category leftover
      if(!isKeep && !isRedundant){
        const txt=(el.textContent||'').trim().toLowerCase();
        if(txt.startsWith('listeyi düzenle') || txt==='kategori' || txt.startsWith('tümü') && cls.includes('shortcut')){
          el.remove();
        }
      }
      el = next;
    }
  }

  // ensure sound on at first open / refresh
  try{
    const s0 = (typeof slots!=='undefined' && slots && slots[0]) ? slots[0] : null;
    if(s0){
      s0.muted = false;
      if(s0.volume === 0 || s0.volume == null) s0.volume = 0.4;
      if(s0.video){ s0.video.muted = false; s0.video.volume = s0.volume || 0.4; }
      try{ if(typeof syncSoundUI==='function') syncSoundUI(); }catch(_){}
      try{ if(typeof applySlotAudio==='function') applySlotAudio(s0); }catch(_){}
    }
  }catch(_){}
})();


/* tv_v57_sound */
(()=>{
  let done=false;
  const force=()=>{
    if(done) return;
    try{
      const s0=(typeof slots!=='undefined'&&slots&&slots[0])?slots[0]:null;
      if(!s0) return;
      s0.muted=false;
      if(!s0.volume || s0.volume===0) s0.volume=0.4;
      if(s0.video){ s0.video.muted=false; s0.video.volume=s0.volume||0.4; }
      if(s0.vol){ s0.vol.value = s0.volume||0.4; }
      const btn=s0.tile?.querySelector('[data-action="mute"], .btn-mute, .mute');
      if(btn) btn.setAttribute('aria-pressed','false');
      try{ if(typeof updateSlotUI==='function') updateSlotUI(s0); }catch(_){}
      if(s0.video) done=true;
    }catch(_){}
  };
  force(); setTimeout(force,500); setTimeout(force,1500); setTimeout(force,3000);
  document.addEventListener('DOMContentLoaded', ()=>setTimeout(force,800));
})();


/* tv_v59_dropdown */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // capture anchor for G/E button
  document.addEventListener('click',(e)=>{
    const btn=e.target.closest('.card-ge');
    if(btn) window.__lastGeAnchor = btn;
  }, true);

  window.openGEPickerForItem = function(ch, anchor){
    if(!ch) return;
    // remove existing
    document.querySelectorAll('.ge-picker-dropdown').forEach(el=>el.remove());
    const btn = anchor || window.__lastGeAnchor;
    const wrap=document.createElement('div');
    wrap.className='ge-picker-dropdown';
    wrap.style.cssText='position:absolute;z-index:600;background:#17171c;border:1px solid #3a3a44;border-radius:12px;min-width:220px;max-width:min(320px,calc(100vw - 16px));padding:8px;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.45)';
    wrap.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><strong style="font-size:12px">Grup / Ekran ata</strong><button class="ge-close" style="width:28px;height:28px;border:1px solid #444;background:#222;color:#fff;border-radius:8px;cursor:pointer">×</button></div><div style="font-size:11px;color:#bbb;margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(ch.name||'Kanal')+'</div>';
    const list=document.createElement('div');
    list.style.cssText='display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;max-height:220px;overflow:auto';
    [1,2,3].forEach(g=>{
      [1,2,3,4].forEach(ei=>{
        const b=document.createElement('button');
        b.type='button';
        b.textContent='G'+g+'/E'+ei;
        b.style.cssText='height:34px;border:1px solid #3a3a44;background:#1f1f25;color:#fff;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;padding:0 4px';
        b.onclick=(ev)=>{
          ev.preventDefault(); ev.stopPropagation();
          try{ if(typeof pinChannelTo==='function') pinChannelTo(ch,g,ei-1); }catch(err){ console.error(err); }
          wrap.remove();
        };
        list.appendChild(b);
      });
    });
    wrap.appendChild(list);
    wrap.querySelector('.ge-close').onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); wrap.remove(); };

    // position below anchor
    document.body.appendChild(wrap);
    const rect = btn ? btn.getBoundingClientRect() : {left:window.innerWidth/2, bottom:window.innerHeight/2, top:window.innerHeight/2};
    const wr = wrap.getBoundingClientRect();
    let left = (btn ? rect.left : rect.left) + window.scrollX;
    let top = (btn ? rect.bottom : rect.top) + window.scrollY + 6;
    if(left + wr.width > window.scrollX + window.innerWidth - 8) left = window.scrollX + window.innerWidth - wr.width - 8;
    if(left < 8) left = 8;
    if(top + wr.height > window.scrollY + window.innerHeight - 8) top = (btn ? rect.top : rect.top) + window.scrollY - wr.height - 6;
    if(top < 8) top = 8;
    wrap.style.left = left+'px';
    wrap.style.top = top+'px';

    // close on outside click
    setTimeout(()=>{
      const close=(ev)=>{ if(!wrap.contains(ev.target) && !(btn && btn.contains && btn.contains(ev.target)) && ev.target!==btn){ wrap.remove(); document.removeEventListener('click', close, true); } };
      document.addEventListener('click', close, true);
    },0);
  };
})();


/* tv_v60_layout2 */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // move search to right of TV/radio groups
  const search = q('#searchInput')?.closest('label.search') || q('label.search');
  const pinTabs = q('.pin-tabs-left');
  if(search && pinTabs){
    search.style.marginLeft='8px';
    search.style.flex='1 1 220px';
    search.style.maxWidth='320px';
    search.style.minWidth='120px';
    pinTabs.style.flexWrap='nowrap';
    pinTabs.style.gap='8px';
    pinTabs.appendChild(search);
  }

  // quick access under screens, always visible
  const quick=q('#quickBar');
  const stageWrap=q('.stage-wrap') || q('#stage')?.parentElement;
  if(quick && stageWrap){
    let row=q('.quick-top-row');
    if(!row){ row=document.createElement('div'); row.className='quick-top-row'; stageWrap.appendChild(row); }
    row.appendChild(quick);
    row.style.cssText='display:flex;align-items:center;gap:8px;margin:8px 0 0 0;width:100%;min-width:0;overflow:hidden';
    quick.classList.remove('hidden');
    quick.style.cssText='position:static!important;inset:auto!important;margin:0!important;width:100%!important;max-width:100%!important;display:flex!important;flex:1 1 auto!important;min-width:0!important;background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important;overflow:auto!important';
  }

  // program info under screens, always visible
  let epg = q('#studioEpg');
  if(!epg){
    epg = document.createElement('section');
    epg.id='studioEpg';
    epg.className='studio-epg';
    epg.innerHTML='<div class="studio-epg-body" id="epgBody"><div class="muted" style="padding:8px 0;color:#bbb;font-size:12px">Program bilgisi yükleniyor…</div></div>';
  }
  if(stageWrap && epg){
    let epgWrap=q('.epg-under-stage');
    if(!epgWrap){ epgWrap=document.createElement('div'); epgWrap.className='epg-under-stage'; stageWrap.appendChild(epgWrap); }
    epgWrap.style.cssText='margin-top:8px;padding:8px 10px;border:1px solid #2d2d35;border-radius:12px;background:#151519';
    if(!epgWrap.querySelector('#studioEpg')) epgWrap.appendChild(epg);
    epg.classList.remove('hidden');
    epg.style.display='block';
  }

  // fullscreen/stage bottom: channel show/hide toggles
  const stage=q('#stage');
  if(stage && !q('.stage-bottom-toggles', stage)){
    const bar=document.createElement('div');
    bar.className='stage-bottom-toggles';
    bar.style.cssText='position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;justify-content:center;z-index:30;pointer-events:auto';
    const mk=(txt,fn)=>{ const b=document.createElement('button'); b.type='button'; b.className='mini-btn'; b.textContent=txt; b.style.cssText='height:32px;padding:0 10px;border:1px solid #444;background:rgba(20,20,24,.82);color:#fff;border-radius:9px;font-size:12px;cursor:pointer'; b.onclick=fn; return b; };
    const panel=q('#gridPanel')||q('.panel-grid');
    bar.appendChild(mk('Kanalları göster/gizle', ()=>{ if(panel){ panel.classList.toggle('hidden'); } }));
    bar.appendChild(mk('Tüm kanallar', ()=>{ try{ if(typeof activeCat!=='undefined'){ activeCat='Tümü'; if(typeof buildChips==='function') buildChips(); if(typeof render==='function') render(); } }catch(_){} if(panel) panel.classList.remove('hidden'); }));
    stage.appendChild(bar);
  }
})();


/* tv_v61_epgfix */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const fix=()=>{
    const epg=q('#studioEpg');
    const wrap=q('.epg-under-stage');
    if(wrap){ wrap.style.display='block'; }
    if(epg){ epg.classList.remove('hidden'); epg.style.setProperty('display','block','important'); epg.style.visibility='visible'; }
  };
  fix(); setTimeout(fix,500); setTimeout(fix,1500);
})();


/* tv_v62_fixes */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // 1) watch history bottom-right, wider
  const ws=q('#watchSheet');
  if(ws){
    ws.style.setProperty('width','min(560px, calc(100vw - 24px))','important');
    ws.style.setProperty('max-height','min(70vh, 680px)','important');
    ws.style.setProperty('right','12px','important');
    ws.style.setProperty('bottom','12px','important');
    ws.style.setProperty('left','auto','important');
    ws.style.setProperty('top','auto','important');
  }

  // 2) search to far right (independent)
  const search = q('#searchInput')?.closest('label.search') || q('label.search');
  const pinArea = q('#pinArea');
  const pinTabs = q('.pin-tabs-left');
  if(search && pinArea){
    // move to pinArea as right-aligned item
    search.style.marginLeft='auto';
    search.style.flex='0 1 280px';
    search.style.maxWidth='320px';
    search.style.minWidth='140px';
    // place at end of pinArea
    pinArea.style.display='flex';
    pinArea.style.alignItems='center';
    pinArea.style.gap='8px';
    pinArea.style.flexWrap='wrap';
    pinArea.appendChild(search);
  } else if(search && pinTabs){
    pinTabs.appendChild(search);
  }

  // 3) quick access + program info 2 columns under screens
  const stageWrap=q('.stage-wrap') || q('#stage')?.parentElement;
  const quickRow=q('.quick-top-row');
  const epgWrap=q('.epg-under-stage');
  if(stageWrap && quickRow && epgWrap){
    let two=q('.under-stage-two');
    if(!two){
      two=document.createElement('div');
      two.className='under-stage-two';
      stageWrap.appendChild(two);
    }
    two.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:8px;align-items:start';
    two.appendChild(quickRow);
    two.appendChild(epgWrap);
    quickRow.style.margin='0';
    epgWrap.style.margin='0';
  }

  // 4) collapse/expand: default once, no lock
  let userTouched=false;
  const markTouched=()=>{ userTouched=true; qa('.group').forEach(g=>g.dataset.userToggled='1'); };
  document.addEventListener('click',(e)=>{
    if(e.target.closest('.group-head') || e.target.closest('#btnExpandAll')) markTouched();
  }, true);

  const collapseOnce=()=>{ return;
    if(userTouched) return;
    qa('.group').forEach(g=>{ if(!g.dataset.userToggled){ g.classList.add('closed'); g.classList.add('closed'); }});
  };
  // run only once after initial render
  setTimeout(()=>{ if(!userTouched) collapseOnce(); }, 1200);

  // ensure expandAll works with closed class (re-apply)
  const exp=q('#btnExpandAll');
  if(exp && false){
    const _noop62=(e)=>{
      e.preventDefault(); e.stopPropagation(); markTouched();
      const groups=qa('.group'); if(!groups.length) return;
      const anyClosed = groups.some(g=>g.classList.contains('closed')||g.classList.contains('collapsed'));
      groups.forEach(g=>{
        g.classList.toggle('closed', !anyClosed);
        g.classList.toggle('collapsed', !anyClosed);
        try{ const name=g.dataset.group; if(typeof collapsed!=='undefined'){ if(!anyClosed) collapsed.add(name); else collapsed.delete(name); } }catch(_){}
      });
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
    };
  }

  // 5) sound always 40% on open/refresh
  const forceSound=()=>{
    try{
      const s0=(typeof slots!=='undefined'&&slots&&slots[0])?slots[0]:null;
      if(!s0) return;
      s0.muted=false; s0.volume=0.4;
      if(s0.video){ s0.video.muted=false; s0.video.volume=0.4; }
      if(s0.vol){ s0.vol.value=0.4; }
      try{ if(typeof updateSlotUI==='function') updateSlotUI(s0); }catch(_){}
    }catch(_){}
  };
  forceSound(); setTimeout(forceSound,600); setTimeout(forceSound,1600);

  // 6) fullscreen/stage strip: keep bottom toggles visible
  const bar=q('.stage-bottom-toggles');
  if(bar){
    bar.style.cssText='position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;justify-content:center;z-index:30;pointer-events:auto';
  }
})();


/* tv_v63_searchright */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const search = q('#searchInput')?.closest('label.search') || q('label.search');
  const pinArea=q('#pinArea');
  if(search && pinArea){
    pinArea.style.display='flex';
    pinArea.style.flexWrap='wrap';
    pinArea.style.alignItems='center';
    pinArea.style.gap='8px';
    search.style.marginLeft='auto';
    search.style.flex='0 1 280px';
    search.style.maxWidth='340px';
    pinArea.appendChild(search);
  }
})();


/* tv_v64_closedonly */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const clean=()=>{
    qa('.group').forEach(g=>{ g.classList.remove('collapsed'); }); // app uses 'closed'
  };
  clean(); setTimeout(clean,200); setTimeout(clean,800); setTimeout(clean,1500); setTimeout(clean,2600);

  // sync after app toggles
  document.addEventListener('click',(e)=>{
    return;
    const head=e.target.closest('.group-head');
    const exp=e.target.closest('#btnExpandAll');
    if(!head && !exp) return;
    setTimeout(()=>{
      qa('.group').forEach(g=>{
        g.classList.remove('collapsed');
        const name=g.dataset.group;
        try{ if(typeof collapsed!=='undefined'){ if(g.classList.contains('closed')) collapsed.add(name); else collapsed.delete(name); } }catch(_){}
      });
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
    },0);
  }, true);

  // reliable expandAll
  const exp=q('#btnExpandAll');
  if(exp && false){
    const _noop64=(e)=>{
      e.preventDefault(); e.stopPropagation();
      const groups=qa('.group'); if(!groups.length) return;
      const anyClosed = groups.some(g=>g.classList.contains('closed'));
      groups.forEach(g=>{
        g.classList.toggle('closed', !anyClosed);
        g.classList.remove('collapsed');
        const name=g.dataset.group;
        try{ if(typeof collapsed!=='undefined'){ if(!anyClosed) collapsed.add(name); else collapsed.delete(name); } }catch(_){}
      });
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
    };
  }
})();


/* tv_v65_search */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const search = q('#searchInput')?.closest('label.search') || q('label.search');
  const topbar = q('.topbar');
  if(search && topbar){
    search.style.marginLeft='auto';
    search.style.flex='0 1 280px';
    search.style.maxWidth='340px';
    topbar.appendChild(search);
  }
})();


/* tv_v66_strip */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const stage=q('#stage');
  if(!stage) return;
  let bar=q('.stage-bottom-toggles', stage);
  if(!bar){ bar=document.createElement('div'); bar.className='stage-bottom-toggles'; stage.appendChild(bar); }
  bar.innerHTML='';
  bar.style.cssText='';
  const head=document.createElement('div'); head.className='strip-head';
  const tQ=document.createElement('button'); tQ.type='button'; tQ.className='strip-tab active'; tQ.dataset.strip='quick'; tQ.textContent='Hızlı erişim';
  const tA=document.createElement('button'); tA.type='button'; tA.className='strip-tab'; tA.dataset.strip='all'; tA.textContent='Tüm kanallar';
  const spacer=document.createElement('span'); spacer.className='strip-spacer';
  const closeBtn=document.createElement('button'); closeBtn.type='button'; closeBtn.className='strip-close'; closeBtn.title='Şeridi kapat'; closeBtn.setAttribute('aria-label','Şeridi kapat');
  closeBtn.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  head.append(tQ,tA,spacer,closeBtn);
  const rail=document.createElement('div'); rail.className='strip-rail';
  const reopen=document.createElement('button'); reopen.type='button'; reopen.className='strip-reopen'; reopen.title='Şeridi göster'; reopen.setAttribute('aria-label','Şeridi göster');
  reopen.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></svg><span>Kanallar</span>';
  bar.append(head,rail,reopen);
  let mode='quick', open=true, lastKey='';
  const allList=()=>{
    try{ if(typeof getFiltered==='function') return (getFiltered()||[]).slice(0,240); }catch(_){}
    const isR=(typeof media!=='undefined'&&media==='radio');
    return ((isR?(typeof radios!=='undefined'?radios:[]):(typeof channels!=='undefined'?channels:[]))||[]).slice(0,240);
  };
  const quickList=()=>{
    const all=(typeof getAll==='function') ? (getAll()||[]) : ((typeof channels!=='undefined'?channels:[])||[]);
    const urls=qa('.quick-card', q('#quickRail')||document).map(b=>b.dataset.url);
    const out=urls.map(u=>all.find(c=>c.url===u)).filter(Boolean);
    return out.length ? out : all.slice(0,18);
  };
  const activeUrl=()=>{ try{ if(typeof media!=='undefined'&&media==='radio') return (typeof bg!=='undefined'&&bg&&bg.item)?bg.item.url:''; const s=(typeof slots!=='undefined'&&slots)?slots[typeof activeSlot!=='undefined'?activeSlot:0]:null; return s&&s.item?s.item.url:''; }catch(_){ return ''; } };
  const fill=(force)=>{
    const items = (mode==='quick') ? quickList() : allList();
    const cur=activeUrl();
    const key=mode+'|'+cur+'|'+items.map(c=>c.url+'|'+c.name).join('~');
    if(!force && key===lastKey) return;
    lastKey=key;
    const nodes=items.map(ch=>{
      const b=document.createElement('button'); b.type='button';
      b.className='strip-chan'+(ch.url===cur?' active':''); b.title=ch.name||''; b.dataset.url=ch.url;
      const logo=document.createElement('span'); logo.className='strip-logo';
      if(typeof logoBoxFor==='function'){ try{ logo.appendChild(logoBoxFor(ch,'strip-logo-box')); }catch(_){} }
      if(!logo.firstChild) logo.textContent=(ch.name||'?').slice(0,2);
      const nm=document.createElement('span'); nm.className='strip-name'; nm.textContent=ch.name||'';
      b.append(logo,nm);
      b.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); try{ if(typeof loadItem==='function') loadItem(ch); }catch(_){} setTimeout(()=>fill(true),400); };
      return b;
    });
    if(!nodes.length){ const e=document.createElement('span'); e.className='strip-empty'; e.textContent='Kanal yok'; nodes.push(e); }
    rail.replaceChildren(...nodes);
  };
  const sync=()=>{ bar.classList.toggle('closed', !open); tQ.classList.toggle('active', mode==='quick'); tA.classList.toggle('active', mode==='all'); };
  closeBtn.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); open=false; sync(); };
  reopen.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); open=true; sync(); fill(true); };
  tQ.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); mode='quick'; open=true; sync(); fill(true); };
  tA.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); mode='all'; open=true; sync(); fill(true); };
  sync(); fill(true);
  const grid=q('#tileGrid');
  if(grid){ let t; new MutationObserver(()=>{ clearTimeout(t); t=setTimeout(()=>{ try{ fill(false); }catch(_){} },350); }).observe(grid,{childList:true}); }
  const qr=q('#quickRail');
  if(qr){ let t2; new MutationObserver(()=>{ clearTimeout(t2); t2=setTimeout(()=>{ try{ if(mode==='quick') fill(false); }catch(_){} },350); }).observe(qr,{childList:true}); }
  qa('.media-tab').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>fill(true),200)));
  setInterval(()=>{ try{ fill(false); }catch(_){} }, 5000);
})();


/* tv_v67_cardactions */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  function findCh(card){
    const url = card?.dataset?.key || card?.dataset?.url || '';
    if(!url) return null;
    const list = (typeof channels!=='undefined' && channels ? channels : []).concat(typeof radios!=='undefined' && radios ? radios : []);
    return list.find(c=>c.url===url) || null;
  }

  function ensureActions(card){
    if(!card || card.querySelector('.card-actions-v67')) return;
    card.style.position = card.style.position || 'relative';
    const bar=document.createElement('div');
    bar.className='card-actions-v67';
    bar.style.cssText='display:inline-flex;gap:4px;align-items:center;margin-left:auto;flex:0 0 auto';
    const mk=(title, svg, fn)=>{
      const b=document.createElement('button');
      b.type='button'; b.className='card-act-btn'; b.title=title; b.setAttribute('aria-label',title);
      b.innerHTML=svg;
      b.style.cssText='width:28px;height:28px;border:none;background:transparent;color:#aeb4bf;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0';
      b.onclick=(e)=>{ e.preventDefault(); e.stopPropagation(); const ch=findCh(card); if(!ch) return; fn(ch,b,card); };
      return b;
    };
    const iAssign='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';
    const iHide='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7"/><path d="M9.5 5.1A11.4 11.4 0 0 1 12 4.8c5 0 8.7 3.5 10 7.2a11.6 11.6 0 0 1-4.1 5.4M6.2 6.3A11.5 11.5 0 0 0 2 12c1.3 3.7 5 7.2 10 7.2 1.8 0 3.5-.4 5-.1"/></svg>';
    const iDel='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M7 6l1 14h8l1-14"/></svg>';
    const iGrp='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h18M3 12h18M3 17h18"/><circle cx="8" cy="7" r="1.5" fill="currentColor" stroke="none"/></svg>';
    const iInfo='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5l3 2"/></svg>';

    bar.appendChild(mk('G/E ata', iAssign, (ch,btn)=>{ window.__lastGeAnchor=btn; if(typeof openGEPickerForItem==='function') openGEPickerForItem(ch,btn); }));
    bar.appendChild(mk('Gizle', iHide, (ch)=>{ try{ if(typeof hideItem==='function') hideItem(ch); }catch(_){ } }));
    bar.appendChild(mk('Sil', iDel, (ch)=>{ try{ if(typeof hideItem==='function') hideItem(ch); }catch(_){ } }));
    bar.appendChild(mk('Grubu değiştir', iGrp, (ch,btn)=>{ openGroupMenu(ch,btn); }));
    bar.appendChild(mk('Yayın bilgisi', iInfo, (ch)=>{ showInfo(ch); }));

    // append to card (prefer right side / meta row)
    const meta = card.querySelector('.card-meta, .card-right, .card-actions, .ch-meta');
    if(meta) meta.appendChild(bar);
    else card.appendChild(bar);
  }

  function openGroupMenu(ch, anchor){
    document.querySelectorAll('.ge-picker-dropdown').forEach(el=>el.remove());
    const wrap=document.createElement('div');
    wrap.className='ge-picker-dropdown';
    wrap.style.cssText='position:absolute;z-index:600;background:#17171c;border:1px solid #3a3a44;border-radius:12px;min-width:180px;max-width:min(260px,calc(100vw - 16px));padding:8px;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.45)';
    wrap.innerHTML='<div style="font-size:12px;font-weight:700;margin-bottom:8px">Grubu değiştir</div>';
    const list=document.createElement('div'); list.style.cssText='display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto';
    const groups = (typeof mediaGroups==='function') ? mediaGroups(ch.media || (typeof media!=='undefined'?media:'tv')) : [];
    const cur = (typeof effGroup==='function') ? effGroup(ch) : (ch.group||'Genel');
    const all=[...new Set(groups.concat(cur? [cur]:[]).concat(['Genel','Haber','Spor','Müzik','Belgesel','Çocuk','Dini','Sinema']))];
    all.forEach(g=>{
      const b=document.createElement('button'); b.type='button'; b.textContent=g;
      b.style.cssText='height:32px;border:1px solid #3a3a44;background:'+(g===cur?'#2a2a33':'#1f1f25')+';color:#fff;border-radius:8px;font-size:12px;cursor:pointer;text-align:left;padding:0 10px';
      b.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); try{ if(typeof assignChannelGroup==='function') assignChannelGroup(ch, g); else { ch.group=g; if(typeof render==='function') render(); } }catch(_){ } wrap.remove(); };
      list.appendChild(b);
    });
    wrap.appendChild(list);
    document.body.appendChild(wrap);
    const rect = anchor?.getBoundingClientRect() || {left:innerWidth/2,bottom:innerHeight/2,top:innerHeight/2};
    let left=rect.left+window.scrollX, top=rect.bottom+window.scrollY+6;
    const wr=wrap.getBoundingClientRect();
    if(left+wr.width>window.scrollX+innerWidth-8) left=window.scrollX+innerWidth-wr.width-8;
    if(top+wr.height>window.scrollY+innerHeight-8) top=rect.top+window.scrollY-wr.height-6;
    wrap.style.left=left+'px'; wrap.style.top=top+'px';
    setTimeout(()=>{ const close=(ev)=>{ if(!wrap.contains(ev.target) && !(anchor && anchor.contains && anchor.contains(ev.target)) && ev.target!==anchor){ wrap.remove(); document.removeEventListener('click',close,true);} }; document.addEventListener('click',close,true); },0);
  }

  function showInfo(ch){
    try{
      if(typeof selectSlot==='function' && typeof activeSlot!=='undefined') selectSlot(activeSlot);
      if(typeof loadTvItem==='function' && (ch.media||'tv')==='tv') loadTvItem(ch);
      else if(typeof loadItem==='function') loadItem(ch);
      const epg=q('#studioEpg'); if(epg){ epg.classList.remove('hidden'); epg.style.display='block'; epg.scrollIntoView({behavior:'smooth',block:'nearest'}); }
    }catch(_){}
  }

  function inject(){ /* disabled: v70 handles card actions */ }
  inject(); setTimeout(inject,500); setTimeout(inject,1500);
  const grid=q('#tileGrid');
  if(grid){ let t; new MutationObserver(()=>{ clearTimeout(t); t=setTimeout(inject,120); }).observe(grid,{childList:true}); }
})();


/* tv_v68_collapse */
(()=>{
  return;
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  document.addEventListener('click',(e)=>{
    const head=e.target.closest('.group-head');
    if(!head) return;
    const g=head.closest('.group');
    if(!g) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    const name=g.dataset.group;
    const willClose = !g.classList.contains('closed');
    const apply=()=>{
      g.classList.toggle('closed', willClose);
      g.classList.remove('collapsed');
      try{ if(typeof collapsed!=='undefined'){ if(willClose) collapsed.add(name); else collapsed.delete(name); } }catch(_){}
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      head.setAttribute('aria-expanded', willClose ? 'false' : 'true');
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
    };
    apply();
    setTimeout(apply,0);
    setTimeout(apply,60);
  }, true);
})();


/* tv_v69_finalfix */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // 4) search to tv/radyo groups row far right
  const search = q('#searchInput')?.closest('label.search') || q('label.search');
  const pinArea = q('#pinArea');
  if(search && pinArea){
    pinArea.style.display='flex';
    pinArea.style.flexWrap='wrap';
    pinArea.style.alignItems='center';
    pinArea.style.gap='10px';
    search.style.marginLeft='auto';
    search.style.flex='0 1 320px';
    search.style.maxWidth='360px';
    search.style.minWidth='160px';
    pinArea.appendChild(search);
  }

  // 5) TV/radyo groups row less cramped
  const pinTabs=q('.pin-tabs-left');
  if(pinTabs){
    pinTabs.style.display='flex';
    pinTabs.style.alignItems='center';
    pinTabs.style.gap='10px';
    pinTabs.style.flexWrap='wrap';
  }
  qa('.pin-tab').forEach(b=>{ b.style.minHeight='38px'; b.style.padding='0 12px'; b.style.gap='8px'; });

  // 3) sound 40% open always, active
  const forceSound=()=>{
    try{
      const s0=(typeof slots!=='undefined'&&slots&&slots[0])?slots[0]:null;
      if(!s0) return;
      s0.muted=false; s0.volume=0.4;
      if(s0.video){ s0.video.muted=false; s0.video.volume=0.4; }
      if(s0.vol) s0.vol.value=0.4;
      try{ if(typeof updateSlotUI==='function') updateSlotUI(s0); }catch(_){}
      // ensure playing
      if(s0.video && s0.video.paused && s0.started && s0.item){
        const p=s0.video.play(); if(p&&p.catch) p.catch(()=>{});
      }
    }catch(_){}
  };
  forceSound(); setTimeout(forceSound,800); setTimeout(forceSound,2000);

  // 2) collapse/expand reliable for group-head and expandAll
  // (v68 handles group-head; ensure expandAll is correct)
  const exp=q('#btnExpandAll');
  if(exp && false){
    const _noop69=(e)=>{
      e.preventDefault(); e.stopPropagation();
      const groups=qa('.group'); if(!groups.length) return;
      const anyClosed = groups.some(g=>g.classList.contains('closed'));
      groups.forEach(g=>{
        g.classList.toggle('closed', !anyClosed);
        g.classList.remove('collapsed');
        const name=g.dataset.group;
        try{ if(typeof collapsed!=='undefined'){ if(!anyClosed) collapsed.add(name); else collapsed.delete(name); } }catch(_){}
      });
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
    };
  }
})();


/* tv_v70_actions */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const LEGACY='.card-moves,.card-tags,.card-info,.card-group,.card-more,.card-fav,.card-hide,.card-restore,.card-remove,.corner-btn,.card-ge';

  function findCh(card){
    const url = card?.dataset?.key || card?.dataset?.url || '';
    if(!url) return null;
    const list = (typeof channels!=='undefined' && channels ? channels : []).concat(typeof radios!=='undefined' && radios ? radios : []);
    return list.find(c=>c.url===url) || null;
  }
  function isHiddenCh(ch){
    try{ const m=ch.media||'tv'; return !!(typeof hiddenStores!=='undefined' && hiddenStores[m] && hiddenStores[m].has(ch.url)); }catch(_){ return false; }
  }
  function isFav(ch){
    try{ return !!(typeof favStores!=='undefined' && favStores[ch.media||'tv'] && favStores[ch.media||'tv'].has(ch.url)); }catch(_){ return false; }
  }
  function isPinned(ch){
    try{
      if((ch.media||'tv')==='radio') return (typeof radioPinGroups!=='undefined') && Object.keys(radioPinGroups).some(k=>Array.isArray(radioPinGroups[k])&&radioPinGroups[k].includes(ch.url));
      return (typeof slots!=='undefined' && slots.some(s=>s.item && s.item.url===ch.url)) || (typeof pinGroups!=='undefined' && Object.keys(pinGroups).some(k=>Array.isArray(pinGroups[k])&&pinGroups[k].includes(ch.url)));
    }catch(_){ return false; }
  }

  function refreshStates(card){
    const ch=findCh(card); if(!ch) return;
    qa('.card-act-btn',card).forEach(b=>{
      const t=b.dataset.act;
      if(t==='Favori'){ const on=isFav(ch); b.classList.toggle('on-fav',on); b.setAttribute('aria-pressed',String(on)); }
      else if(t==='G/E ata'){ b.classList.toggle('on-ge',isPinned(ch)); }
      else if(t==='Gizle'||t==='Geri yükle'){ b.classList.toggle('on-hide',isHiddenCh(ch)); }
      else if(t==='Sil'){ b.classList.toggle('on-del',isHiddenCh(ch)); }
    });
  }

  const SVGS={
    assign:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    hide:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7"/><path d="M9.5 5.1A11.4 11.4 0 0 1 12 4.8c5 0 8.7 3.5 10 7.2a11.6 11.6 0 0 1-4.1 5.4M6.2 6.3A11.5 11.5 0 0 0 2 12c1.3 3.7 5 7.2 10 7.2 1.8 0 3.5-.4 5-.1"/></svg>',
    restore:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>',
    del:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M7 6l1 14h8l1-14"/></svg>',
    fav:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>',
    grp:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h18M3 12h18M3 17h18"/><circle cx="8" cy="7" r="1.5" fill="currentColor" stroke="none"/></svg>',
    info:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/></svg>'
  };

  function ensureActions(card){
    if(!card) return;
    const ch=findCh(card); if(!ch) return;
    const legacy=card.querySelector(LEGACY);
    const bar=card.querySelector('.card-actions-v67');
    if(bar && bar.dataset.v70==='1' && !legacy){ refreshStates(card); return; }
    card.querySelectorAll(LEGACY).forEach(el=>el.remove());
    card.querySelectorAll('.card-actions-v67').forEach(el=>el.remove());
    const hid=isHiddenCh(ch);
    const b=document.createElement('div');
    b.className='card-actions-v67'; b.dataset.v70='1';
    const mk=(title, svg, fn)=>{
      const btn=document.createElement('button');
      btn.type='button'; btn.className='card-act-btn'; btn.title=title; btn.setAttribute('aria-label',title); btn.dataset.act=title;
      btn.innerHTML=svg;
      btn.onclick=(e)=>{ e.preventDefault(); e.stopPropagation(); const c=findCh(card); if(!c) return; fn(c,btn,card); refreshStates(card); };
      return btn;
    };
    b.appendChild(mk('G/E ata', SVGS.assign, (c,btn)=>{
      window.__lastGeAnchor=btn;
      window.__tvzPendingAssign = c;
      try{ if(typeof pinTab!=='undefined') pinTab = (c.media==='radio')?'radio':'tv'; }catch(_){ }
      try{ if(typeof syncPinTabs==='function') syncPinTabs(); }catch(_){ }
      try{ if(typeof renderPinGroups==='function') renderPinGroups(); }catch(_){ }
      if(window.__tvzOpenPin){ window.__tvzOpenPin(btn); }
      else { try{ if(typeof openGEPickerForItem==='function') openGEPickerForItem(c,btn); }catch(_){} }
      try{ if(typeof toast==='function') toast('G/E seç: '+(c.name||'Kanal')+' için grup/ekran kutusuna dokun'); }catch(_){ }
    }));
    b.appendChild(mk(hid?'Geri yükle':'Gizle', hid?SVGS.restore:SVGS.hide, (c)=>{ try{ if(isHiddenCh(c)){ if(typeof restoreItem==='function') restoreItem(c); } else if(typeof hideItem==='function') hideItem(c); }catch(_){} }));
    b.appendChild(mk('Sil', SVGS.del, (c)=>{ try{ if(typeof hideItem==='function') hideItem(c, {msg:'Kanal silindi', undoMsg:'Silme geri alındı'}); }catch(_){} }));
    b.appendChild(mk('Favori', SVGS.fav, (c)=>{ try{ if(typeof toggleFav==='function') toggleFav(c); }catch(_){} }));
    b.appendChild(mk('Grubu değiştir', SVGS.grp, (c,btn)=>{ if(window.__tvzGroupMenu) window.__tvzGroupMenu(c,btn); else openGroupMenu(c,btn); }));
    b.appendChild(mk('Yayın listesi', SVGS.info, (c,btn)=>{
      if(window.__tvzShowInfo) window.__tvzShowInfo(c,btn);
      else if(typeof showInfo==='function') showInfo(c);
    }));
    b.appendChild(mk('Hususi', '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>', (c,btn)=>{
      try{
        if(window.__tvzCustomQuick) window.__tvzCustomQuick.toggle(c.url);
        const on = window.__tvzCustomQuick && window.__tvzCustomQuick.has(c.url);
        btn.classList.toggle('on-custom', !!on);
        btn.title = on ? 'Hususi listeden çıkar' : 'Hususi listeye ekle';
        const activeTab = document.querySelector('.stage-bottom-toggles .strip-tab.active');
        if(activeTab && activeTab.dataset.strip==='custom' && typeof window.__tvzRenderStrip==='function') window.__tvzRenderStrip('custom');
      }catch(_){ }
    }));
    card.appendChild(b);
    refreshStates(card);
    // sync hususi state
    try{
      const hb=b.querySelector('.card-act-btn[data-act="Hususi"]');
      if(hb && window.__tvzCustomQuick){ const on=window.__tvzCustomQuick.has(ch.url); hb.classList.toggle('on-custom', !!on); hb.title = on ? 'Hususi listeden çıkar' : 'Hususi listeye ekle'; }
    }catch(_){ }
  }

  function openGroupMenu(ch, anchor){
    document.querySelectorAll('.ge-picker-dropdown').forEach(el=>el.remove());
    const wrap=document.createElement('div');
    wrap.className='ge-picker-dropdown ge-group-menu';
    wrap.style.cssText='position:absolute;z-index:700;background:#17171c;border:1px solid #3a3a44;border-radius:12px;min-width:190px;max-width:min(260px,calc(100vw - 16px));padding:8px;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.45)';
    wrap.innerHTML='<div style="font-size:12px;font-weight:700;margin-bottom:8px">Grubu değiştir</div>';
    const list=document.createElement('div'); list.style.cssText='display:flex;flex-direction:column;gap:4px;max-height:240px;overflow:auto';
    const groups = (typeof mediaGroups==='function') ? mediaGroups(ch.media || 'tv') : [];
    const cur = (typeof effGroup==='function') ? effGroup(ch) : (ch.group||'Genel');
    const all=[...new Set(groups.concat(cur?[cur]:[]))];
    all.forEach(g=>{
      const b=document.createElement('button'); b.type='button'; b.textContent=g;
      const gc = (typeof groupColor==='function') ? groupColor(g) : '#888';
      b.style.cssText='height:32px;border:1px solid '+(g===cur?gc:'#3a3a44')+';background:'+(g===cur?'rgba(255,255,255,.08)':'#1f1f25')+';color:'+(gc||'#fff')+';border-radius:8px;font-size:12px;cursor:pointer;text-align:left;padding:0 10px;font-weight:'+(g===cur?'800':'600');
      b.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); try{ if(typeof assignGroup==='function') assignGroup(ch, g); else { ch.group=g; if(typeof render==='function') render(); } }catch(_){ } wrap.remove(); };
      list.appendChild(b);
    });
    wrap.appendChild(list);
    document.body.appendChild(wrap);
    const rect = anchor?.getBoundingClientRect() || {left:innerWidth/2,bottom:innerHeight/2,top:innerHeight/2};
    let left=rect.left+window.scrollX, top=rect.bottom+window.scrollY+6;
    const wr=wrap.getBoundingClientRect();
    if(left+wr.width>window.scrollX+innerWidth-8) left=window.scrollX+innerWidth-wr.width-8;
    if(top+wr.height>window.scrollY+innerHeight-8) top=rect.top+window.scrollY-wr.height-6;
    if(left<8) left=8; if(top<8) top=8;
    wrap.style.left=left+'px'; wrap.style.top=top+'px';
    setTimeout(()=>{ const close=(ev)=>{ if(!wrap.contains(ev.target) && !(anchor && anchor.contains && anchor.contains(ev.target)) && ev.target!==anchor){ wrap.remove(); document.removeEventListener('click',close,true);} }; document.addEventListener('click',close,true); },0);
  }

  function showInfo(ch){
    try{ if(typeof loadItem==='function') loadItem(ch); }catch(_){ }
    setTimeout(()=>{
      const epg=q('#studioEpg'), wrap=q('.epg-under-stage');
      if(wrap) wrap.style.display='block';
      if(epg){ epg.classList.remove('hidden'); epg.style.display='block'; try{ epg.scrollIntoView({behavior:'smooth',block:'nearest'}); }catch(_){} }
    }, 150);
  }

  function inject(){ qa('.ch-card').forEach(ensureActions); }
  inject(); setTimeout(inject,400); setTimeout(inject,1200); setTimeout(inject,2500);
  setInterval(inject, 5000);
  const grid=q('#tileGrid');
  if(grid){ let t; new MutationObserver(()=>{ clearTimeout(t); t=setTimeout(inject,120); }).observe(grid,{childList:true}); }
  document.addEventListener('click',()=>{ setTimeout(()=>qa('.ch-card').forEach(refreshStates), 60); }, true);
})();


/* tv_v71_3col */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const stageWrap=q('.stage-wrap') || q('#stage')?.parentElement;
  if(!stageWrap) return;
  const quickRow=q('.quick-top-row');
  const epgWrap=q('.epg-under-stage');
  let two=q('.under-stage-two');
  if(!two){ two=document.createElement('div'); two.className='under-stage-two'; stageWrap.appendChild(two); }
  // 3 columns: yayın listesi simgesi, hızlı erişim, program bilgisi
  two.style.cssText='display:grid;grid-template-columns:56px minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:8px;align-items:start';
  let listCol=q('.under-stage-listcol');
  if(!listCol){
    listCol=document.createElement('div');
    listCol.className='under-stage-listcol';
    listCol.style.cssText='display:flex;align-items:flex-start;justify-content:center;padding-top:6px';
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='mini-btn icon-only';
    btn.title='Yayın listesi';
    btn.setAttribute('aria-label','Yayın listesi');
    btn.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>';
    btn.style.cssText='width:40px;height:40px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer';
    btn.onclick=()=>{
      const panel=q('#gridPanel')||q('.panel-grid');
      if(panel){ panel.classList.toggle('hidden'); panel.scrollIntoView?.({behavior:'smooth',block:'nearest'}); }
    };
    listCol.appendChild(btn);
  }
  two.innerHTML='';
  two.appendChild(listCol);
  if(quickRow) { two.appendChild(quickRow); quickRow.style.margin='0'; }
  if(epgWrap) { two.appendChild(epgWrap); epgWrap.style.margin='0'; }
})();


/* tv_v72_layout3 */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // search same row far right, separate from groups
  const search=q('#searchInput')?.closest('label.search')||q('label.search');
  const pinArea=q('#pinArea');
  if(search && pinArea){
    pinArea.style.display='flex';
    pinArea.style.alignItems='center';
    pinArea.style.gap='10px';
    pinArea.style.flexWrap='wrap';
    search.style.marginLeft='auto';
    search.style.flex='0 1 280px';
    search.style.maxWidth='340px';
    search.style.order='99';
    pinArea.appendChild(search);
  }

  // 3-part bottom row: list icon + quick access next to it, then program info
  const stageWrap=q('.stage-wrap') || q('#stage')?.parentElement;
  const quickRow=q('.quick-top-row');
  const epgWrap=q('.epg-under-stage');
  let two=q('.under-stage-two');
  if(stageWrap){
    if(!two){ two=document.createElement('div'); two.className='under-stage-two'; stageWrap.appendChild(two); }
    two.style.cssText='display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;margin-top:8px;align-items:start';
    let left=q('.under-stage-left');
    if(!left){
      left=document.createElement('div'); left.className='under-stage-left';
      left.style.cssText='display:flex;align-items:center;gap:8px;min-width:0';
    }
    let listCol=q('.under-stage-listcol');
    if(!listCol){
      listCol=document.createElement('div'); listCol.className='under-stage-listcol';
      const btn=document.createElement('button');
      btn.type='button'; btn.className='mini-btn icon-only'; btn.title='Yayın listesi'; btn.setAttribute('aria-label','Yayın listesi');
      btn.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>';
      btn.style.cssText='width:40px;height:40px;border:1px solid #3a3a44;background:#1c1c22;color:#fff;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 auto';
      btn.onclick=()=>{ const panel=q('#gridPanel')||q('.panel-grid'); if(panel){ panel.classList.toggle('hidden'); panel.scrollIntoView?.({behavior:'smooth',block:'nearest'}); } };
      listCol.appendChild(btn);
    }
    listCol.style.cssText='flex:0 0 auto;display:flex;align-items:center';
    left.innerHTML='';
    left.appendChild(listCol);
    if(quickRow){ left.appendChild(quickRow); quickRow.style.margin='0'; quickRow.style.flex='1 1 auto'; }
    two.innerHTML='';
    two.appendChild(left);
    if(epgWrap){ two.appendChild(epgWrap); epgWrap.style.margin='0'; }
  }

  // settings icon far right
  const settings=q('#btnSettings') || q('[data-action="settings"]') || q('.btn-settings');
  const topbar=q('.topbar');
  if(settings && topbar){ settings.style.marginLeft='0'; topbar.appendChild(settings); settings.style.order='999'; }

  // remove 1-line gap above screens
  const st=q('.stage-toolbar'); if(st){ st.style.marginBottom='0'; st.style.paddingBottom='0'; }
  const sw=q('.stage-wrap'); if(sw){ sw.style.marginTop='0'; sw.style.paddingTop='0'; }
  const stage=q('#stage'); if(stage){ stage.style.marginTop='0'; }
})();


/* tv_v73_searchrow */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const search=q('#searchInput')?.closest('label.search')||q('label.search');
  const pinArea=q('#pinArea');
  if(!search || !pinArea) return;
  // move search out of pinArea, same row
  let row=q('.pin-search-row');
  if(!row){
    row=document.createElement('div');
    row.className='pin-search-row';
    row.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap';
    pinArea.parentElement.insertBefore(row, pinArea);
    row.appendChild(pinArea);
  }
  pinArea.style.flex='1 1 auto';
  search.style.marginLeft='auto';
  search.style.flex='0 1 280px';
  search.style.maxWidth='340px';
  row.appendChild(search);
})();


/* tv_v74_epg */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const makeRow = (label,title,sub,pct) => {
    const el=document.createElement('div'); el.className='studio-program';
    const tag=document.createElement('span'); tag.className='studio-program-label'; tag.textContent=label;
    const text=document.createElement('strong'); text.textContent=title||'';
    const time=document.createElement('small'); time.textContent=sub||'';
    el.append(tag,text,time);
    if (pct!=null){ const track=document.createElement('span'); track.className='studio-progress'; const fill=document.createElement('i'); fill.style.width=Math.max(0,Math.min(100,pct))+'%'; track.append(fill); el.append(track); }
    return el;
  };
  let last='';
  const refresh=()=>{
    const epgBody=q('#epgBody');
    if(!epgBody) return;
    const isRadio = typeof media!=='undefined' && media==='radio';
    const __pin = window.__epgPinnedChannel || null;
    const item = __pin ? __pin : (isRadio ? (typeof bg!=='undefined' && bg && bg.item) : (typeof slots!=='undefined' && slots[typeof activeSlot!=='undefined'?activeSlot:0] && slots[typeof activeSlot!=='undefined'?activeSlot:0].item));
    const playing = __pin ? false : (isRadio ? !!(typeof bg!=='undefined' && bg && bg.playing) : !!(typeof slots!=='undefined' && slots[typeof activeSlot!=='undefined'?activeSlot:0] && slots[typeof activeSlot!=='undefined'?activeSlot:0].playing));
    let info=null; try{ info = item && typeof epgNow==='function' ? epgNow(item) : null; }catch(e){ info=null; }
    const group = item && typeof effGroup==='function' ? effGroup(item) : '';
    const key = JSON.stringify([isRadio, item&&item.url, item&&item.name, group, info&&info.p&&info.p.s, info&&info.p&&info.p.t, info&&info.next&&info.next.s, playing]);
    if(key===last){ if(info&&info.p&&info.pct!=null){ const fill=epgBody.querySelector('.studio-progress i'); if(fill) fill.style.width=Math.max(0,Math.min(100,info.pct))+'%'; } return; }
    last=key;
    let nodes;
    if(!item){ nodes=[makeRow('DURUM','Kanal seçilmedi','Listeden bir kanal seçin',null)]; }
    else if(info&&info.p){ nodes=[makeRow('ŞİMDİ',info.p.title, typeof fmtRange==='function'?fmtRange(info.p):'', info.pct), makeRow('SONRA', info.next?info.next.title:'Program bilgisi yok', info.next && typeof fmtRange==='function'?fmtRange(info.next):'', null)]; }
    else if(isRadio){ nodes=[makeRow(playing?'ÇALIYOR':'DURAKLATILDI', item.name, group, null)]; }
    else { nodes=[makeRow('ŞİMDİ', item.name, group+' • Canlı yayın', null), makeRow('SONRA','Program bilgisi yok','',null)]; }
    epgBody.replaceChildren(...nodes);
  };
  window.__refreshUnderEpg = refresh; refresh(); setTimeout(refresh,300); setTimeout(refresh,800); setTimeout(refresh,1600); setInterval(refresh, 700);
})();


/* tv_v75_misc */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // logo click => default state: single screen, first channel, sound 40% open
  const logo = q('.brand') || q('.logo') || q('#logo') || q('.topbar .brand');
  if(logo && !logo.dataset.resetBound){
    logo.dataset.resetBound='1';
    logo.style.cursor='pointer';
    logo.addEventListener('click', ()=>{
      try{
        if(typeof setLayout==='function') setLayout(1);
        const s0=(typeof slots!=='undefined'&&slots&&slots[0])?slots[0]:null;
        const first = (typeof channels!=='undefined' && channels && channels.length) ? channels[0] : null;
        if(first && typeof loadTvItem==='function') loadTvItem(first);
        setTimeout(()=>{
          if(s0){ s0.muted=false; s0.volume=0.4; if(s0.video){ s0.video.muted=false; s0.video.volume=0.4; const p=s0.video.play(); if(p&&p.catch) p.catch(()=>{}); } }
          try{ if(typeof updateSlotUI==='function') updateSlotUI(s0); }catch(_){}
        },300);
      }catch(_){}
    });
  }

  // remove top/bottom spaces around screens
  const st=q('.stage-toolbar'); if(st){ st.style.margin='0'; st.style.padding='0'; st.style.minHeight='0'; }
  const sw=q('.stage-wrap'); if(sw){ sw.style.marginTop='0'; sw.style.paddingTop='0'; }
  const sh=q('.stage-shell'); if(sh){ sh.style.marginTop='0'; sh.style.paddingTop='0'; }
  const stage=q('#stage'); if(stage){ stage.style.marginTop='0'; }

  // settings icon to far right
  const settings=q('#btnSettings') || q('[data-action="settings"]') || q('.btn-settings') || q('#settingsBtn');
  const topbar=q('.topbar');
  if(settings && topbar){ topbar.appendChild(settings); settings.style.marginLeft='8px'; }

  // ensure first load sound/playing
  setTimeout(()=>{
    try{
      const s0=(typeof slots!=='undefined'&&slots&&slots[0])?slots[0]:null;
      if(s0){ s0.muted=false; s0.volume=0.4; if(s0.video){ s0.video.muted=false; s0.video.volume=0.4; if(s0.video.paused && s0.started){ const p=s0.video.play(); if(p&&p.catch) p.catch(()=>{}); } } }
    }catch(_){}
  }, 2000);
})();


/* tv_v76_bigfix */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // remove extra quick-access top row label/dup; keep quick row itself
  // "hızlı erişim alanındaki solundaki yayın listesi simgesi işlevi altta yayın listesini açıp kapatmalı, 1 üst satırı kaldır"
  const listCol=q('.under-stage-listcol');
  if(listCol){
    const btn=listCol.querySelector('button');
    // move this button into quick row left side
    const quickRow=q('.quick-top-row');
    if(btn && quickRow){
      quickRow.insertBefore(btn, quickRow.firstChild);
      btn.style.marginRight='8px';
    }
    listCol.remove();
  }
  // make under-stage 2 cols: quick(+listbtn) and program info
  const two=q('.under-stage-two');
  const quickRow=q('.quick-top-row');
  const epgWrap=q('.epg-under-stage');
  if(two && quickRow && epgWrap){
    two.style.cssText='display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;margin-top:8px;align-items:start';
    two.innerHTML='';
    two.appendChild(quickRow);
    two.appendChild(epgWrap);
  }

  // quick icons 3x bigger
  const fixQuick=()=>{
    qa('.quick-name').forEach(n=>n.remove());
    qa('.quick-card').forEach(c=>{ c.style.minWidth='96px'; c.style.width='96px'; c.style.height='96px'; c.style.padding='8px'; c.style.justifyContent='center'; c.style.flex='0 0 auto'; });
    qa('.quick-logo').forEach(el=>{ el.style.width='72px'; el.style.height='72px'; el.style.display='inline-flex'; });
    qa('.quick-logo img, .quick-logo svg, .quick-logo-box, .quick-logo-box img').forEach(el=>{ el.style.width='72px'; el.style.height='72px'; });
  };
  fixQuick(); setTimeout(fixQuick,400); setTimeout(fixQuick,1500);
  const qr=q('#quickRail'); if(qr){ let t; new MutationObserver(()=>{ clearTimeout(t); t=setTimeout(fixQuick,150); }).observe(qr,{childList:true}); }

  // settings top-right corner
  const settings=q('#btnSettings') || q('[data-action="settings"]') || q('.btn-settings') || q('#settingsBtn');
  const topbar=q('.topbar');
  if(settings && topbar){ topbar.appendChild(settings); settings.style.marginLeft='auto'; settings.style.order='9999'; }

  // remove inner spaces above/below screens
  qa('.stage-toolbar,.stage-wrap,.stage-shell,#stage').forEach(el=>{ el.style.marginTop='0'; el.style.paddingTop='0'; });
  const st=q('.stage-toolbar'); if(st){ st.style.marginBottom='0'; st.style.paddingBottom='0'; }

  // TV/radio groups area responsive 2-column / spread
  const pinArea=q('#pinArea');
  if(pinArea){
    pinArea.style.display='grid';
    pinArea.style.gridTemplateColumns='minmax(0,1fr) auto';
    pinArea.style.gap='10px';
    pinArea.style.alignItems='center';
  }
  const pinTabs=q('.pin-tabs-left');
  if(pinTabs){
    pinTabs.style.display='grid';
    pinTabs.style.gridTemplateColumns='repeat(2, minmax(0,1fr))';
    pinTabs.style.gap='8px';
    pinTabs.style.width='100%';
  }

  // collapse/expand reliable (all groups close + single)
  const exp=q('#btnExpandAll');
  if(exp && false){
    const _noop76=(e)=>{
      e.preventDefault(); e.stopPropagation();
      const groups=qa('.group'); if(!groups.length) return;
      const anyClosed = groups.some(g=>g.classList.contains('closed'));
      groups.forEach(g=>{
        g.classList.toggle('closed', !anyClosed);
        g.classList.remove('collapsed');
        const name=g.dataset.group;
        try{ if(typeof collapsed!=='undefined'){ if(!anyClosed) collapsed.add(name); else collapsed.delete(name); } }catch(_){}
      });
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){}
    };
  }
})();


/* tv_v77_info neutralized */

/* tv_v78_overlay */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  // settings top-right corner
  const topbar=q('.topbar');
  const settings=q('#btnSettings') || q('[data-action="settings"]') || q('.btn-settings') || q('#settingsBtn');
  if(topbar && settings){
    topbar.style.position='relative';
    settings.style.position='absolute';
    settings.style.right='8px';
    settings.style.top='8px';
    settings.style.marginLeft='0';
    settings.style.zIndex='50';
    topbar.appendChild(settings);
    topbar.style.paddingRight='52px';
  }

  // unified hover show/hide 2.5s for all controls
  const stage=q('#stage');
  if(stage){
    const show=()=>{ try{ if(typeof pokeUI==='function') pokeUI(); else { stage.classList.add('ui-on'); clearTimeout(window.__uiT); window.__uiT=setTimeout(()=>stage.classList.remove('ui-on'),2500);} }catch(_){ } };
    const hide=()=>{ try{ clearTimeout(window.uiTimer);}catch(_){} try{ clearTimeout(window.__uiT);}catch(_){} stage.classList.remove('ui-on'); qa('.tile').forEach(t=>t.classList.remove('overlay-visible')); };
    stage.addEventListener('mouseenter', show, {passive:true});
    stage.addEventListener('mousemove', show, {passive:true});
    stage.addEventListener('mouseleave', hide, {passive:true});
    stage.addEventListener('touchstart', show, {passive:true});
  }

  // remove inner spaces
  qa('.stage,.stage-shell,.stage-wrap,#stage').forEach(el=>{ el.style.marginTop='0'; el.style.paddingTop='0'; });
})();


/* tv_v79_final */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  /* 1) pin row: [toggle][TV][Radyo] ... [search] ; groups body opens below full width */
  const row=q('.pin-search-row');
  const pinArea=q('#pinArea');
  const pinBody=q('#pinBody');
  const search=q('#searchInput')?.closest('label.search')||q('label.search');
  if(row && pinArea){
    row.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px';
    pinArea.style.cssText='display:flex;align-items:center;gap:6px;flex:0 1 auto;min-width:0;flex-wrap:nowrap;position:static;margin:0;padding:0;border:0;background:transparent';
    const tabs=q('.pin-tabs-left',pinArea);
    if(tabs) tabs.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:nowrap;width:auto;margin:0';
    if(pinBody && pinBody.parentElement!==row) row.appendChild(pinBody);
    if(pinBody){ pinBody.style.cssText='flex:1 0 100%;order:10;margin-top:4px'; }
    if(search){ search.style.cssText='flex:1 1 120px;min-width:110px;max-width:340px;margin-left:auto;order:99'; row.appendChild(search); }
  }

  /* 2) fitStage: under-stage row always visible; stage height handled by CSS */
  const stage=q('#stage');
  const wrap=q('.stage-wrap');
  if(wrap){ wrap.style.minHeight='0'; }

  /* 3) progress: current at start, total at end, hover/drag time bubble; seek incl. live DVR */
  try{
    if(typeof updateTileProgress==='function' && !window.__utpV79){
      window.__utpV79=true;
      const orig=updateTileProgress;
      updateTileProgress=function(slot){
        try{ orig(slot); }catch(_){ }
        try{ if(slot && slot.progEnd) slot.progEnd.textContent=(slot.timeDurEl && slot.timeDurEl.textContent) ? slot.timeDurEl.textContent : '--:--'; }catch(_){ }
        try{ if(slot && slot.seekHintEl) slot.seekHintEl.classList.remove('show'); }catch(_){ }
      };
    }
  }catch(_){}
  const fmtS=(sec)=>{ try{ return (typeof fmtDur==='function') ? fmtDur(sec) : (Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0')); }catch(_){ return '--:--'; } };
  function initProg(slot){
    if(!slot || !slot.el || slot._progV79) return;
    const el=slot.el, bar=slot.progBar, video=slot.video;
    if(!bar || !video) return;
    slot._progV79=true;
    el.querySelectorAll('.time-row').forEach(r=>r.remove());
    const timeBox=el.querySelector('.tp-time'); const sep=el.querySelector('.tp-sep'); const dur=el.querySelector('.tp-dur');
    if(sep) sep.style.display='none';
    if(dur) dur.style.display='none';
    if(timeBox) timeBox.style.display='inline-flex';
    let tip=el.querySelector('.bar-tip');
    if(!tip){ tip=document.createElement('div'); tip.className='bar-tip'; el.appendChild(tip); }
    let dragging=false;
    const seekInfo=()=>{
      const d=video.duration;
      if(isFinite(d) && d>0) return {start:0, end:d};
      try{ if(video.seekable && video.seekable.length){ const s=video.seekable.start(0), e=video.seekable.end(video.seekable.length-1); if(e>s+0.5) return {start:s, end:e}; } }catch(_){}
      return null;
    };
    const labelAt=(ratio)=>{ const si=seekInfo(); if(!si) return '--:--'; return fmtS(Math.max(0, si.start+ratio*(si.end-si.start))); };
    const placeTip=(ratio, show)=>{
      const br=bar.getBoundingClientRect(), er=el.getBoundingClientRect();
      if(!br.width) return;
      const x=Math.max(26, Math.min(br.width-26, ratio*br.width)) + (br.left-er.left);
      tip.textContent=labelAt(ratio);
      tip.style.left=x+'px';
      tip.style.bottom=Math.max(40, (er.bottom-br.top)+12)+'px';
      tip.classList.toggle('show', show!==false);
    };
    const hideTip=()=>tip.classList.remove('show');
    const ratioAt=(ev)=>{ const r=bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX-r.left)/Math.max(1,r.width))); };
    const applySeek=(ratio)=>{
      const si=seekInfo();
      if(!si){ try{ if(typeof toast==='function') toast('Bu yayında sarma yok (canlı)'); }catch(_){} return; }
      try{ video.currentTime=si.start+ratio*(si.end-si.start); }catch(_){}
      try{ if(typeof updateTileProgress==='function') updateTileProgress(slot); }catch(_){}
    };
    bar.addEventListener('pointermove',(ev)=>{ const rt=ratioAt(ev); placeTip(rt,true); if(dragging) applySeek(rt); });
    bar.addEventListener('pointerleave',()=>{ if(!dragging) hideTip(); });
    bar.addEventListener('pointerdown',(ev)=>{
      if(ev.button!==undefined && ev.button>0) return;
      ev.preventDefault(); ev.stopPropagation();
      dragging=true; slot.scrubbing=true;
      const rt=ratioAt(ev); placeTip(rt,true); applySeek(rt);
      try{ if(typeof pokeUI==='function') pokeUI(); }catch(_){}
      const mv=(e2)=>{ const r2=ratioAt(e2); placeTip(r2,true); applySeek(r2); };
      const up=()=>{ dragging=false; slot.scrubbing=false; window.removeEventListener('pointermove',mv); window.removeEventListener('pointerup',up); window.removeEventListener('pointercancel',up); setTimeout(hideTip,450); };
      window.addEventListener('pointermove',mv); window.addEventListener('pointerup',up); window.addEventListener('pointercancel',up);
    }, true);
  }
  const initAllProg=()=>{ try{ (typeof slots!=='undefined'?slots:[]).forEach(initProg); }catch(_){} };
  initAllProg(); setTimeout(initAllProg,700); setTimeout(initAllProg,2000); setInterval(initAllProg,4000);

  /* 4) boot: single screen, first channel, volume 40% unmuted and playing */
  const forceSound0=()=>{
    try{
      const s0=(typeof slots!=='undefined'&&slots)?slots[0]:null;
      if(!s0 || !s0.video) return;
      s0.muted=false; s0.volume=0.4;
      s0.video.muted=false; s0.video.volume=0.4;
      if(s0.vol) s0.vol.value=0.4;
      try{ if(typeof store!=='undefined' && store.set) store.set('tv_vol','0.4'); }catch(_){}
      try{ if(typeof updateSlotUI==='function') updateSlotUI(s0); }catch(_){}
      if(s0.video.paused && s0.item){ const p=s0.video.play(); if(p&&p.catch) p.catch(()=>{}); }
    }catch(_){}
  };
  const bootFix=()=>{
    try{ if(typeof layout!=='undefined' && layout!=='1' && typeof setLayout==='function') setLayout('1'); }catch(_){}
    forceSound0();
  };
  bootFix(); setTimeout(bootFix,400); setTimeout(forceSound0,1200); setTimeout(forceSound0,2600); setTimeout(forceSound0,5000);

  /* brand click: native goHome (first channel, single screen) + 40% sound */
  const brand=q('#brandHome');
  if(brand && !brand.dataset.v79){
    brand.dataset.v79='1';
    const prev=brand.onclick;
    brand.onclick=(e)=>{ e.preventDefault(); try{ if(typeof prev==='function') prev.call(brand,e); }catch(_){ } setTimeout(forceSound0,120); setTimeout(forceSound0,800); setTimeout(forceSound0,2000); };
  }

  /* 5) first ever open: groups closed */
  try{
    if(typeof store!=='undefined' && store.get('tv_collapsed', null)===null && typeof collapsed!=='undefined' && typeof channels!=='undefined'){
      const m=(typeof media!=='undefined')?media:'tv';
      const list=(typeof getAll==='function')?getAll(m):channels;
      const seen=new Set();
      (list||[]).forEach(c=>{ try{ const g=(typeof effGroup==='function')?effGroup(c):(c.group||'Genel'); if(!seen.has(g)){ seen.add(g); collapsed.add(m+':'+g); } }catch(_){} });
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){}
      try{ if(typeof render==='function') render(); }catch(_){}
    }
  }catch(_){}

  /* 6) quick bar: heading visible, list button aligned */
  const qb=q('#quickBar'); const qtitle=q('.quick-title');
  if(qb){ qb.style.margin='0'; }
  if(qtitle){ qtitle.textContent='Hızlı erişim'; }
})();

/* tv_v80_fixes */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  // EPG: do not wait 12s on first open; populate program info as soon as possible
  setTimeout(()=>{ try{ if((typeof epg==='undefined' || !epg) && typeof fetchEpg==='function') fetchEpg(); }catch(_){ } }, 800);
  setTimeout(()=>{ try{ if((typeof epg==='undefined' || !epg) && typeof fetchEpg==='function') fetchEpg(); }catch(_){ } }, 5000);
})();

/* tv_v81_defaults */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  function sound0(){
    try{
      const s0=(typeof slots!=='undefined'&&slots)?slots[0]:null;
      if(!s0 || !s0.video) return;
      s0.muted=false; s0.volume=0.4;
      s0.video.muted=false; s0.video.volume=0.4;
      if(s0.vol) s0.vol.value=0.4;
      try{ if(typeof store!=='undefined'&&store.set) store.set('tv_vol','0.4'); }catch(_){ }
      try{ if(typeof updateSlotUI==='function') updateSlotUI(s0); }catch(_){ }
      if(s0.video.paused && s0.item){ const p=s0.video.play(); if(p&&p.catch) p.catch(()=>{}); }
    }catch(_){ }
  }
  function closeAllGroups(){
    try{
      const m=(typeof media!=='undefined')?media:'tv';
      const all=(typeof channels!=='undefined'&&channels)?channels:[];
      const seen=new Set();
      const add=(g)=>{ if(g) seen.add(m+':'+g); };
      all.forEach(ch=>{ try{ add((typeof effGroup==='function')?effGroup(ch):(ch.group||'Genel')); }catch(_){ add(ch.group||'Genel'); } });
      qa('#tileGrid .group').forEach(g=>add(g.dataset.group));
      try{ if(typeof collapsed!=='undefined'){ collapsed.clear(); seen.forEach(k=>collapsed.add(k)); } }catch(_){ }
      try{ if(typeof persistCollapsed==='function') persistCollapsed(); }catch(_){ }
      try{ if(typeof render==='function') render(); }catch(_){ }
      try{ if(typeof syncExpandBtn==='function') syncExpandBtn(); }catch(_){ }
    }catch(_){ }
  }
  function ensureCardsView(){
    try{
      const tg=q('#tileGrid'); if(tg) tg.dataset.view='cards';
      try{ if(typeof store!=='undefined'&&store.set) store.set('tv_view_mode','cards'); }catch(_){ }
      const cb=q('.view-btn[data-view="cards"]'); if(cb){ cb.click(); tg.dataset.view='cards'; }
      qa('.view-btn').forEach(b=>{ const on=b.dataset.view==='cards'; b.classList.toggle('active',on); b.setAttribute('aria-pressed',String(on)); });
    }catch(_){ }
  }
  function defaults(){
    try{ if(typeof layout!=='undefined' && layout!=='1' && typeof setLayout==='function') setLayout('1'); }catch(_){ }
    ensureCardsView();
    closeAllGroups();
    sound0();
  }
  // boot: apply once channels are loaded
  let tries=0;
  const boot=()=>{
    tries++;
    const ready=typeof channels!=='undefined' && channels && channels.length>0 && typeof slots!=='undefined' && slots[0] && slots[0].item;
    if(!ready){ if(tries<50) setTimeout(boot,200); return; }
    defaults();
    setTimeout(sound0,600); setTimeout(sound0,1800);
  };
  boot();
  // logo click: reset everything to required default state after native goHome
  const brand=q('#brandHome');
  if(brand && !brand.dataset.v81){
    brand.dataset.v81='1';
    const prev=brand.onclick;
    brand.onclick=(e)=>{
      e.preventDefault();
      try{ if(typeof prev==='function') prev.call(brand,e); }catch(_){ }
      setTimeout(defaults,60); setTimeout(sound0,300); setTimeout(sound0,900); setTimeout(sound0,1800);
    };
  }
})();

/* tv_v82_progfix */
(()=>{
  setInterval(()=>{
    try{
      (typeof slots!=='undefined'?slots:[]).forEach(s=>{
        if(!s || !s.item || !s.video) return;
        try{ if(typeof updateTileProgress==='function') updateTileProgress(s); }catch(_){ }
        try{
          const v=s.video;
          if(s.progEnd){
            const endTxt=(s.timeDurEl && s.timeDurEl.textContent && s.timeDurEl.textContent!=='--:--') ? s.timeDurEl.textContent : '';
            if(endTxt) s.progEnd.textContent=endTxt;
            else if(isFinite(v.duration) && v.duration>0) s.progEnd.textContent=fmtDur(v.duration);
            else if(v.seekable && v.seekable.length){ const a=v.seekable.start(0), b=v.seekable.end(v.seekable.length-1); if(b>a) s.progEnd.textContent=fmtDur(b-a); }
          }
        }catch(_){ }
      });
    }catch(_){ }
  }, 700);
})();

/* tv_v83_gepicker */
(()=>{
  window.openGEPickerForItem = function(ch, anchor){
    if(!ch) return;
    document.querySelectorAll('.ge-picker-dropdown').forEach(el=>el.remove());
    const btn = anchor || window.__lastGeAnchor;
    const wrap=document.createElement('div');
    wrap.className='ge-picker-dropdown ge-matrix';
    wrap.innerHTML='<div class="ge-head"><strong>Grup / Ekran ata</strong><button type="button" class="ge-close" aria-label="Kapat">×</button></div>'+
      '<div class="ge-chan">'+String(ch.name||'Kanal').replace(/[<>&]/g,'')+'</div>'+
      '<div class="ge-grid"><div class="ge-corner">G \\ E</div>'+
      [1,2,3,4].map(i=>'<div class="ge-colhead">E'+i+'</div>').join('')+
      [1,2,3].map(g=>'<div class="ge-rowhead">G'+g+'</div>'+[1,2,3,4].map(i=>{
        let active=false;
        try{
          if(g===1) active=!!(typeof slots!=='undefined' && slots[i-1] && slots[i-1].item && slots[i-1].item.url===ch.url);
          else active=!!(typeof pinGroups!=='undefined' && pinGroups[g] && pinGroups[g][i-1]===ch.url);
        }catch(_){ }
        return '<button type="button" class="ge-cell'+(active?' active':'')+'" data-g="'+g+'" data-e="'+i+'" title="G'+g+' / E'+i+'">E'+i+'</button>';
      }).join('')).join('')+
      '</div>';
    document.body.appendChild(wrap);
    wrap.querySelector('.ge-close').onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); wrap.remove(); };
    wrap.querySelectorAll('.ge-cell').forEach(b=>{
      b.onclick=(ev)=>{
        ev.preventDefault(); ev.stopPropagation();
        const g=Number(b.dataset.g), e=Number(b.dataset.e);
        try{ if(typeof pinChannelTo==='function') pinChannelTo(ch,g,e-1); }catch(err){ }
        wrap.remove();
        try{ if(typeof refreshPinGroups==='function') refreshPinGroups(); }catch(_){ }
        document.querySelectorAll('.card-act-btn').forEach(x=>{ if(x.dataset.act==='G/E ata') x.classList.toggle('on-ge', !!(typeof slots!=='undefined' && slots.some(s=>s.item&&s.item.url===ch.url)) || (typeof pinGroups!=='undefined' && Object.keys(pinGroups).some(k=>Array.isArray(pinGroups[k])&&pinGroups[k].includes(ch.url)))); });
      };
    });
    const rect = btn ? btn.getBoundingClientRect() : {left:innerWidth/2, bottom:innerHeight/2, top:innerHeight/2};
    const wr = wrap.getBoundingClientRect();
    let left = rect.left + window.scrollX;
    let top = rect.bottom + window.scrollY + 6;
    if(left + wr.width > window.scrollX + innerWidth - 8) left = window.scrollX + innerWidth - wr.width - 8;
    if(left < 8) left = 8;
    if(top + wr.height > window.scrollY + innerHeight - 8) top = rect.top + window.scrollY - wr.height - 6;
    if(top < 8) top = 8;
    wrap.style.left = left+'px';
    wrap.style.top = top+'px';
    setTimeout(()=>{
      const close=(ev)=>{ if(!wrap.contains(ev.target) && ev.target!==btn){ wrap.remove(); document.removeEventListener('click', close, true); } };
      document.addEventListener('click', close, true);
    },0);
  };
})();

/* tv_v85_mobile_bg neutralized by v89 */


/* tv_v86_pintoggle: remove duplicate inline handler so v29 listener toggles once */
(()=>{
  try{
    const b=document.querySelector('#btnPinToggle');
    if(b) b.onclick=null;
  }catch(_){ }
})();

/* tv_v91_popups: 5s + second press + outside click + Esc behaviors, pinned EPG info, panel order, defaults */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const POP_MS=5000;

  function disarm(el){
    const st=el && el.__tvzPop; if(!st) return;
    try{ clearTimeout(st.timer); }catch(_){ }
    try{ document.removeEventListener('click', st.onDocClick, true); }catch(_){ }
    try{ document.removeEventListener('keydown', st.onKey, true); }catch(_){ }
    try{ delete el.__tvzPop; }catch(_){ el.__tvzPop=null; }
  }
  function arm(el, opts){
    if(!el) return;
    disarm(el);
    const st={timer:null,onDocClick:null,onKey:null};
    const close=(ev)=>{ try{ if(opts.close) opts.close(ev); }catch(_){ } disarm(el); };
    st.timer=setTimeout(()=>close(), opts.ms||POP_MS);
    st.onDocClick=(ev)=>{
      const t=ev.target;
      if(el.contains(t)) return;
      try{ const path=ev.composedPath && ev.composedPath(); if(path && path.indexOf(el)>=0) return; }catch(_){ }
      const a=opts.anchor;
      if(a && (a===t || (a.contains && a.contains(t)) || (ev.composedPath && ev.composedPath().indexOf(a)>=0))) return;
      if(opts.ignore && opts.ignore(t)) return;
      close(ev);
    };
    st.onKey=(ev)=>{
      if(ev.key==='Escape' || ev.key==='Esc' || ev.keyCode===27){ close(ev); }
    };
    el.__tvzPop=st;
    setTimeout(()=>{
      if(el.__tvzPop!==st) return;
      document.addEventListener('click', st.onDocClick, true);
      document.addEventListener('keydown', st.onKey, true);
    },0);
  }

  /* ---------- 1) G/E matrix picker ---------- */
  let geState=null;
  function closeGE(){
    const s=geState; geState=null;
    if(!s) return;
    disarm(s.wrap);
    try{ s.wrap.remove(); }catch(_){ }
    if(s.btn){ try{ s.btn.setAttribute('aria-expanded','false'); }catch(_){ } }
  }
  window.openGEPickerForItem=function(ch, anchor){
    if(!ch) return;
    const btn=anchor||window.__lastGeAnchor||null;
    if(geState && geState.ch===ch && geState.btn===btn){ closeGE(); return; }
    document.querySelectorAll('.ge-picker-dropdown').forEach(el=>{ try{ disarm(el); }catch(_){ } try{ el.remove(); }catch(_){ } });
    geState=null;
    const wrap=document.createElement('div');
    wrap.className='ge-picker-dropdown ge-matrix';
    wrap.innerHTML='<div class="ge-head"><strong>Grup / Ekran ata</strong><button type="button" class="ge-close" aria-label="Kapat">×</button></div>'+
      '<div class="ge-chan">'+String(ch.name||'Kanal').replace(/[<>&]/g,'')+'</div>'+
      '<div class="ge-grid"><div class="ge-corner">G \\ E</div>'+
      [1,2,3,4].map(i=>'<div class="ge-colhead">E'+i+'</div>').join('')+
      [1,2,3].map(g=>'<div class="ge-rowhead">G'+g+'</div>'+[1,2,3,4].map(i=>{
        let active=false;
        try{
          if(g===1) active=!!(typeof slots!=='undefined' && slots[i-1] && slots[i-1].item && slots[i-1].item.url===ch.url);
          else active=!!(typeof pinGroups!=='undefined' && pinGroups[g] && pinGroups[g][i-1]===ch.url);
        }catch(_){ }
        return '<button type="button" class="ge-cell'+(active?' active':'')+'" data-g="'+g+'" data-e="'+i+'" title="G'+g+' / E'+i+'">E'+i+'</button>';
      }).join('')).join('')+
      '</div>';
    document.body.appendChild(wrap);
    wrap.querySelector('.ge-close').onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); closeGE(); };
    wrap.querySelectorAll('.ge-cell').forEach(b=>{
      b.onclick=(ev)=>{
        ev.preventDefault(); ev.stopPropagation();
        const g=Number(b.dataset.g), e=Number(b.dataset.e);
        try{ if(typeof pinChannelTo==='function') pinChannelTo(ch,g,e-1); }catch(err){ }
        closeGE();
        try{ if(typeof refreshPinGroups==='function') refreshPinGroups(); }catch(_){ }
        document.querySelectorAll('.card-act-btn').forEach(x=>{ if(x.dataset.act==='G/E ata') x.classList.toggle('on-ge', !!(typeof slots!=='undefined' && slots.some(s=>s.item&&s.item.url===ch.url)) || (typeof pinGroups!=='undefined' && Object.keys(pinGroups).some(k=>Array.isArray(pinGroups[k])&&pinGroups[k].includes(ch.url)))); });
      };
    });
    const rect = btn ? btn.getBoundingClientRect() : {left:innerWidth/2, bottom:innerHeight/2, top:innerHeight/2};
    const wr = wrap.getBoundingClientRect();
    let left = rect.left + window.scrollX;
    let top = rect.bottom + window.scrollY + 6;
    if(left + wr.width > window.scrollX + innerWidth - 8) left = window.scrollX + innerWidth - wr.width - 8;
    if(left < 8) left = 8;
    if(top + wr.height > window.scrollY + innerHeight - 8) top = rect.top + window.scrollY - wr.height - 6;
    if(top < 8) top = 8;
    wrap.style.left = left+'px';
    wrap.style.top = top+'px';
    geState={ch:ch, btn:btn, wrap:wrap};
    if(btn){ try{ btn.setAttribute('aria-expanded','true'); }catch(_){ } }
    arm(wrap, {anchor:btn, ms:POP_MS, close: closeGE});
  };

  /* ---------- 2) Grubu degistir popup ---------- */
  let gmState=null;
  function closeGM(){
    const s=gmState; gmState=null;
    document.querySelectorAll('.ge-picker-dropdown.ge-group-menu').forEach(el=>{ try{ disarm(el); }catch(_){ } try{ el.remove(); }catch(_){ } });
    if(s && s.btn){ try{ s.btn.setAttribute('aria-expanded','false'); }catch(_){ } }
  }
  window.__tvzGroupMenu=function(ch, anchor){
    if(!ch) return;
    const btn=anchor||null;
    if(gmState && gmState.ch===ch && gmState.btn===btn){ closeGM(); return; }
    document.querySelectorAll('.ge-picker-dropdown').forEach(el=>{ try{ disarm(el); }catch(_){ } try{ el.remove(); }catch(_){ } });
    gmState=null;
    const wrap=document.createElement('div');
    wrap.className='ge-picker-dropdown ge-group-menu';
    wrap.style.cssText='position:absolute;z-index:700;background:#17171c;border:1px solid #3a3a44;border-radius:12px;min-width:190px;max-width:min(260px,calc(100vw - 16px));padding:8px;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.45)';
    wrap.innerHTML='<div style="font-size:12px;font-weight:700;margin-bottom:8px">Grubu değiştir</div>';
    const list=document.createElement('div'); list.style.cssText='display:flex;flex-direction:column;gap:4px;max-height:240px;overflow:auto';
    let groups=[]; let cur='';
    try{ groups=(typeof mediaGroups==='function')?mediaGroups(ch.media||'tv'):[]; }catch(_){ }
    try{ cur=(typeof effGroup==='function')?effGroup(ch):(ch.group||'Genel'); }catch(_){ cur=ch.group||'Genel'; }
    const all=[...new Set(groups.concat(cur?[cur]:[]))];
    all.forEach(g=>{
      const b=document.createElement('button'); b.type='button'; b.textContent=g;
      const gc=(typeof groupColor==='function')?groupColor(g):'#888';
      b.style.cssText='height:32px;border:1px solid '+(g===cur?gc:'#3a3a44')+';background:'+(g===cur?'rgba(255,255,255,.08)':'#1f1f25')+';color:'+(gc||'#fff')+';border-radius:8px;font-size:12px;cursor:pointer;text-align:left;padding:0 10px;font-weight:'+(g===cur?'800':'600');
      b.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); try{ if(typeof assignGroup==='function') assignGroup(ch,g); else { ch.group=g; if(typeof render==='function') render(); } }catch(_){ } closeGM(); };
      list.appendChild(b);
    });
    wrap.appendChild(list);
    document.body.appendChild(wrap);
    const rect = btn ? btn.getBoundingClientRect() : {left:innerWidth/2,bottom:innerHeight/2,top:innerHeight/2};
    let left=rect.left+window.scrollX, top=rect.bottom+window.scrollY+6;
    const wr=wrap.getBoundingClientRect();
    if(left+wr.width>window.scrollX+innerWidth-8) left=window.scrollX+innerWidth-wr.width-8;
    if(top+wr.height>window.scrollY+innerHeight-8) top=rect.top+window.scrollY-wr.height-6;
    if(left<8) left=8; if(top<8) top=8;
    wrap.style.left=left+'px'; wrap.style.top=top+'px';
    gmState={ch:ch, btn:btn, wrap:wrap};
    arm(wrap, {anchor:btn, ms:POP_MS, close: closeGM});
  };

  /* ---------- 3) Yayin bilgisi: pin that channel's EPG without switching ---------- */
  let infoState=null;
  function closeInfo(){
    const s=infoState; infoState=null;
    const ep=q('.epg-under-stage')||q('#studioEpg');
    if(ep) disarm(ep);
    if(!s) return;
    window.__epgPinnedChannel=null;
    if(s.btn){ try{ s.btn.classList.remove('on-info'); s.btn.setAttribute('aria-pressed','false'); }catch(_){ } }
    try{ if(typeof window.__refreshUnderEpg==='function') window.__refreshUnderEpg(); }catch(_){ }
  }
  window.__tvzShowInfo=function(ch, anchor){
    if(!ch) return;
    const btn=anchor||null;
    if(infoState && infoState.ch===ch && infoState.btn===btn){ closeInfo(); return; }
    if(infoState) closeInfo();
    const epgEl=q('#studioEpg'); const epgWrap=q('.epg-under-stage');
    if(epgWrap) epgWrap.style.display='block';
    if(epgEl){ epgEl.classList.remove('hidden'); try{ epgEl.style.setProperty('display','block','important'); epgEl.style.setProperty('visibility','visible','important'); }catch(_){ epgEl.style.display='block'; } epgEl.classList.add('epg-pinned'); }
    window.__epgPinnedChannel=ch;
    if(btn){ try{ btn.classList.add('on-info'); btn.setAttribute('aria-pressed','true'); }catch(_){ } }
    try{ if(typeof window.__refreshUnderEpg==='function') window.__refreshUnderEpg(); }catch(_){ }
    infoState={ch:ch, btn:btn};
    const el=q('.epg-under-stage')||epgEl;
    if(el) arm(el, {anchor:btn, ms:POP_MS, close: closeInfo});
  };

  /* ---------- 4) quick-access list button: opens channel program list (EPG) under stage ---------- */
  const listBtn=q('.under-stage-two .quick-top-row > button.mini-btn')||q('.under-stage-listcol button');
  function closeListPanel(){ const panel=q('#gridPanel'); if(!panel) return; panel.classList.add('hidden'); disarm(panel); }
  function openListPanel(anchor){ const panel=q('#gridPanel'); if(!panel) return; panel.classList.remove('hidden'); try{ panel.scrollIntoView({behavior:'smooth', block:'nearest'}); }catch(_){ } }
  window.__tvzOpenList = openListPanel;
  window.__tvzCloseList = closeListPanel;
  window.__tvzToggleList = function(anchor){ const panel=q('#gridPanel'); if(!panel) return; if(!panel.classList.contains('hidden')) closeListPanel(); else openListPanel(anchor); };
  if(listBtn){
    listBtn.onclick=(ev)=>{
      ev.preventDefault(); ev.stopPropagation();
      let ch=null;
      try{
        if(typeof media!=='undefined' && media==='radio') ch = (typeof bg!=='undefined' && bg && bg.item) ? bg.item : null;
        else ch = (typeof slots!=='undefined' && slots && slots[typeof activeSlot!=='undefined'?activeSlot:0] && slots[typeof activeSlot!=='undefined'?activeSlot:0].item) ? slots[typeof activeSlot!=='undefined'?activeSlot:0].item : null;
      }catch(_){ }
      if(!ch){ try{ ch = (typeof channels!=='undefined' && channels && channels[0]) ? channels[0] : null; }catch(_){ } }
      if(ch && window.__tvzShowInfo) window.__tvzShowInfo(ch, listBtn);
      else if(ch && typeof showInfo==='function') showInfo(ch);
    };
  }

  /* ---------- 5) watch history popup ---------- */
  const wBtn=q('#btnWatchLog'), wSheet=q('#watchSheet');
  function closeWatch(){
    if(wSheet) wSheet.classList.add('hidden');
    if(wSheet) disarm(wSheet);
  }
  if(wBtn && wSheet){
    wBtn.onclick=(ev)=>{
      ev.preventDefault(); ev.stopPropagation();
      if(!wSheet.classList.contains('hidden')){ closeWatch(); return; }
      try{ if(typeof openWatchLog==='function') openWatchLog(); else wSheet.classList.remove('hidden'); }catch(_){ wSheet.classList.remove('hidden'); }
      arm(wSheet, {anchor:wBtn, ms:POP_MS, close: closeWatch});
    };
    const wClose=q('#closeWatch'); if(wClose) wClose.onclick=(ev)=>{ ev.preventDefault(); closeWatch(); };
    wSheet.addEventListener('click', (ev)=>{ if(ev.target===wSheet) closeWatch(); });
  }

  /* ---------- 6) new group popup ---------- */
  const ngBtn=q('#btnNewGroup'), gmenu=q('#groupMenu');
  function closeNewGroup(){
    if(gmenu) gmenu.classList.add('hidden');
    if(gmenu) disarm(gmenu);
  }
  if(ngBtn && gmenu){
    ngBtn.onclick=(ev)=>{
      ev.preventDefault(); ev.stopPropagation();
      if(!gmenu.classList.contains('hidden')){ closeNewGroup(); return; }
      try{ if(typeof showGroupMenu==='function') showGroupMenu(null); else gmenu.classList.remove('hidden'); }catch(_){ gmenu.classList.remove('hidden'); }
      arm(gmenu, {anchor:ngBtn, ms:POP_MS, close: closeNewGroup});
    };
    const gc=q('#gmClose'); if(gc) gc.onclick=(ev)=>{ ev.preventDefault(); closeNewGroup(); };
    const ga=q('#gmAdd'); if(ga) ga.addEventListener('click', ()=>{ setTimeout(closeNewGroup, 0); });
  }

  /* ---------- 7) TV/radio groups popup: fixed bottom-right corner ---------- */
  const pinBtn=q('#btnPinToggle'), pinBody=q('#pinBody'), pinArea=q('#pinArea');
  function closePin(){
    if(!pinBody) return;
    pinBody.classList.add('hidden'); pinBody.hidden=true; pinBody.classList.remove('pin-popup-br');
    if(pinArea) pinArea.classList.remove('is-open');
    if(pinBtn){ pinBtn.setAttribute('aria-expanded','false'); const u=pinBtn.querySelector('use'); if(u) u.setAttribute('href','#i-chev-d'); }
    try{ if(typeof store!=='undefined' && store.set) store.set('tv_pin_open','0'); }catch(_){ }
    disarm(pinBody);
  }
  function openPin(){
    if(!pinBody) return;
    try{ document.body.appendChild(pinBody); }catch(_){ }
    pinBody.classList.remove('hidden'); pinBody.hidden=false; pinBody.classList.add('pin-popup-br');
    if(pinArea) pinArea.classList.add('is-open');
    if(pinBtn){ pinBtn.setAttribute('aria-expanded','true'); const u=pinBtn.querySelector('use'); if(u) u.setAttribute('href','#i-chevs-u'); }
    try{ if(typeof store!=='undefined' && store.set) store.set('tv_pin_open','1'); }catch(_){ }
    arm(pinBody, {anchor:pinBtn, ms:POP_MS, close: closePin});
  }
  if(pinBtn && pinBody){
    document.addEventListener('click', (ev)=>{
      const b=ev.target && ev.target.closest && ev.target.closest('#btnPinToggle');
      if(!b) return;
      ev.preventDefault(); ev.stopPropagation();
      if(!pinBody.classList.contains('hidden')) closePin(); else openPin();
    }, true);
  }

  window.__tvzOpenPin = openPin;
  window.__tvzClosePin = closePin;

  /* ---------- 8) panel order, remove redundant filter fields, defaults ---------- */
  const panel=q('#gridPanel');
  if(panel){
    const topRow=q('.panel-top-icons', panel);
    const pinRow=q('.pin-search-row', panel);
    if(topRow && pinRow && topRow.parentElement===panel && pinRow.parentElement===panel){
      if(topRow.compareDocumentPosition(pinRow) & Node.DOCUMENT_POSITION_PRECEDING){ panel.insertBefore(topRow, pinRow); }
    }
    const lf=q('.panel-left-filters', panel); if(lf){ try{ lf.remove(); }catch(_){ } }

    // layout request: move only pin-toggle up; keep tv/radio where it is
    const pinBtnEl=q('#btnPinToggle', panel);
    const pinTabs=q('.pin-tabs-left', panel);
    if(topRow && pinBtnEl && pinTabs && pinBtnEl.parentElement===pinTabs){
      topRow.insertBefore(pinBtnEl, topRow.firstChild);
    }
    // listing/view-type icons: put into pin-search-row (tv/radyo + search row), centered
    const pinRowEl = q('.pin-search-row', panel) || pinRow;
    const pinTabsEl = q('.pin-tabs-left', panel) || pinTabs;
    let viewRow=q('.panel-view-row', panel);
    if(!viewRow){
      viewRow=document.createElement('div');
      viewRow.className='panel-view-row';
      if(pinRowEl) pinRowEl.insertBefore(viewRow, q('label.search', pinRowEl) || pinRowEl.querySelector('.search') || null);
      else if(topRow && topRow.parentElement===panel) panel.insertBefore(viewRow, topRow.nextSibling);
    }
    const moveViewIds=['btnSortMode','btnExpandAll','btnGrouped','view-seg','btnPresets','btnNewGroup','btnResetGroups','btnChangeGroup'];
    moveViewIds.forEach(id=>{
      const el = id==='view-seg' ? q('.view-seg', panel) : q('#'+id, panel);
      if(!el) return;
      if(['btnSortMode','btnExpandAll','view-seg'].includes(id)) viewRow.appendChild(el);
      if(id==='btnGrouped') topRow.appendChild(el); // 3-lines grouped/ungrouped at top
    });
    qa('.panel-filter-tabs', topRow).forEach(el=>el.style.display='inline-flex');
    viewRow.style.cssText='display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin:0 auto;padding:0;flex:1 1 auto';
    if(pinRowEl){ pinRowEl.style.display='flex'; pinRowEl.style.alignItems='center'; pinRowEl.style.gap='8px'; pinRowEl.style.flexWrap='wrap'; }
    if(pinTabsEl){ pinTabsEl.style.flex='0 0 auto'; }
    const srch = q('label.search', pinRowEl||panel) || q('.search', pinRowEl||panel);
    if(srch){ srch.style.marginLeft='auto'; srch.style.flex='0 1 180px'; }
    topRow.style.cssText='display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;overflow:visible;margin:2px 0 6px 0;padding:0';
  }

  function ensureDefaultOpen(forcePlay){
    const p=q('#gridPanel');
    if(p){ p.classList.remove('hidden'); disarm(p); }
    try{ closePin(); }catch(_){ }
    try{ closeGE(); }catch(_){ }
    try{ closeGM(); }catch(_){ }
    try{ closeInfo(); }catch(_){ }
    try{ closeWatch(); }catch(_){ }
    try{ closeNewGroup(); }catch(_){ }
    // default form bits
    try{ store.set('tv_view_mode','cards'); const tg=document.querySelector('#tileGrid'); if(tg) tg.dataset.view='cards'; document.querySelectorAll('.view-btn[data-view]').forEach(b=>{ const on=b.dataset.view==='cards'; b.classList.toggle('active',on); b.setAttribute('aria-pressed',String(on)); }); }catch(_){ }
    try{ if(typeof grouped!=='undefined'){ grouped=true; store.set('tv_grouped','1'); } }catch(_){ }
    try{ if(typeof sortMode!=='undefined'){ sortMode='default'; store.set('tv_sort','default'); } }catch(_){ }
    try{ if(typeof activeCat!=='undefined'){ activeCat='Tümü'; if(typeof buildChips==='function') buildChips(); } }catch(_){ }
    try{ if(typeof collapsed!=='undefined' && typeof getAll==='function'){ collapsed.clear(); getAll().forEach(c=>{ const g=(typeof effGroup==='function')?effGroup(c):(c.group||'Genel'); collapsed.add((c.media||'tv')+':'+g); }); if(typeof persistCollapsed==='function') persistCollapsed(); } }catch(_){ }
    try{ if(forcePlay && typeof switchMedia==='function' && typeof media!=='undefined' && media!=='tv') switchMedia('tv'); }catch(_){ }
    try{ if(forcePlay && typeof setLayout==='function') setLayout('1'); }catch(_){ }
    try{ if(forcePlay && typeof channels!=='undefined' && channels && channels.length && typeof setSlotItem==='function' && typeof slots!=='undefined' && slots && slots[0]){
      const first = (channels.find(c=>!(typeof hiddenSet==='function' && hiddenSet('tv').has(c.url))) || channels[0]);
      if(first){
        const s=slots[0];
        if(!s.item || s.item.url!==first.url) setSlotItem(s, first, true);
        else if(!s.playing && s.wantPlay && typeof toggleSlotPlay==='function') toggleSlotPlay(s);
        try{ s.muted=false; s.volume=0.4; if(s.video){ s.video.muted=false; s.video.volume=0.4; } if(s.vol) s.vol.value='0.4'; if(typeof updateSlotUI==='function') updateSlotUI(s); }catch(_){ }
      }
    } }catch(_){ }
  }
  function collapseAllGroups(){
    try{
      if(typeof collapsed==='undefined' || typeof getAll!=='function') return;
      const list = getAll();
      if(!list || !list.length) return;
      list.forEach(c=>{ const g=(typeof effGroup==='function')?effGroup(c):(c.group||'Genel'); collapsed.add((c.media||'tv')+':'+g); });
      if(typeof persistCollapsed==='function') persistCollapsed();
      if(typeof render==='function') render();
    }catch(_){ }
  }
  try{ ensureDefaultOpen(false); }catch(_){ }
  setTimeout(()=>{ try{ ensureDefaultOpen(false); collapseAllGroups(); }catch(_){ } }, 450);
  setTimeout(()=>{ try{ collapseAllGroups(); }catch(_){ } }, 1500);
  setTimeout(()=>{ try{ collapseAllGroups(); }catch(_){ } }, 3000);

  const brand=q('#brandHome');
  if(brand && !brand.dataset.v91){
    brand.dataset.v91='1';
    const prev=brand.onclick;
    brand.onclick=(e)=>{
      try{ if(typeof prev==='function') prev.call(brand,e); }catch(_){ }
      setTimeout(()=>{ try{ ensureDefaultOpen(true); }catch(_){ } }, 80);
      setTimeout(()=>{ try{ ensureDefaultOpen(true); }catch(_){ } }, 650);
      setTimeout(()=>{ try{ ensureDefaultOpen(true); }catch(_){ } }, 1600);
    };
  }
})();


/* v93 cleanup */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  // remove clearly-unused leftovers
  ['#btnChangeGroup','#catSel','#sortSel','.panel-left-filters','.panel-tabs-row','.panel-filters-row','.stage-topbar-legacy'].forEach(sel=>{
    qa(sel).forEach(el=>{ try{ el.remove(); }catch(_){ } });
  });
  // Do not remove #quickBar: it is the active under-stage quick rail.
  // remove "T\u00fcm\u00fc" filter tab next to groups toggle (user: işlevsiz)
  qa('.panel-filter-tabs .stage-cat').forEach(b=>{
    const t=(b.textContent||'').trim().toLowerCase();
    if(t.startsWith('t') && t.includes('m') && t.length<=6) { try{ b.remove(); }catch(_){ } }
  });
  // move Yay\u0131n listesi icon next to grupları göster/gizle
  const yListBtn = q('.under-stage-two .quick-top-row > button.mini-btn') || q('.under-stage-listcol button') || q('#btnGuideStage');
  const pinToggle = q('#btnPinToggle');
  const topRow = q('.panel-top-icons');
  if(yListBtn && topRow){
    try{
      yListBtn.classList.add('icon-only','mini-btn');
      yListBtn.style.marginLeft='4px';
      if(pinToggle && pinToggle.parentElement===topRow) topRow.insertBefore(yListBtn, pinToggle.nextSibling);
      else topRow.appendChild(yListBtn);
    }catch(_){ }
  }
  // keep panel-head hidden if empty
  const ph=q('#gridPanel .panel-head');
  if(ph){ const visible=[...ph.children].some(el=>el.offsetParent!==null && !el.classList.contains('spacer')); if(!visible) ph.style.display='none'; }
  // strip width should not exceed first screen width
  function syncStripWidth(){
    const strip=q('#stage .stage-bottom-toggles');
    const first=q('#stage .tile:not(.hidden-tile)');
    const stage=q('#stage');
    if(!strip||!first||!stage) return;
    if(strip.classList.contains('closed')){
      strip.style.removeProperty('max-width');
      strip.style.removeProperty('width');
      strip.style.removeProperty('left');
      strip.style.removeProperty('right');
      return;
    }
    const sr=stage.getBoundingClientRect();
    const fr=first.getBoundingClientRect();
    const w = Math.round(fr.width);
    const left = Math.round(fr.left - sr.left);
    if(w>0){
      stage.style.setProperty('--tvz-first-width',w+'px');
      strip.style.setProperty('max-width', w+'px','important');
      strip.style.setProperty('width', w+'px','important');
      strip.style.setProperty('left', left+'px','important');
      strip.style.setProperty('right','auto','important');
    }
  }
  syncStripWidth();
  window.addEventListener('resize', syncStripWidth);
  setInterval(syncStripWidth, 1000);
})();


/* v94_custom_strip */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const LS='tv_custom_quick';
  const getSet=()=>{ try{ const a=JSON.parse(localStorage.getItem(LS)||'[]'); return new Set(Array.isArray(a)?a:[]); }catch(_){ return new Set(); } };
  const saveSet=(set)=>{ try{ localStorage.setItem(LS, JSON.stringify([...set])); }catch(_){ } };
  window.__tvzCustomQuick={get:getSet, save:saveSet, toggle(url){ const s=getSet(); if(s.has(url)) s.delete(url); else s.add(url); saveSet(s); return s.has(url); }, has(url){ return getSet().has(url); }};

  // remove leftover quick bars behind/over screen
  qa('#quickBar, .quick-bar').forEach(el=>{
    if(el.closest('.under-stage-two')) return;
    try{ el.remove(); }catch(_){ }
  });

  // add "?zel" tab to stage strip
  window.__tvzRenderStrip = function(mode){ try{ renderStrip(mode); }catch(_){ } };
  function ensureCustomTab(){
    const strip=q('.stage-bottom-toggles');
    if(!strip) return;
    const head=q('.strip-head', strip);
    if(!head) return;
    // fix labels
    qa('.strip-tab', head).forEach(b=>{ if(b.dataset.strip==='quick') b.textContent='H\u0131zl\u0131 Eri\u015fim'; if(b.dataset.strip==='all') b.textContent='T\u00fcm kanallar'; if(b.dataset.strip==='custom') b.textContent='Hususi'; });
    let tab=head.querySelector('[data-strip="custom"]');
    if(!tab){
      tab=document.createElement('button');
      tab.type='button'; tab.className='strip-tab'; tab.dataset.strip='custom'; tab.textContent='Hususi';
      const allTab=head.querySelector('[data-strip="all"]');
      if(allTab && allTab.nextSibling) head.insertBefore(tab, allTab.nextSibling);
      else if(allTab) head.insertBefore(tab, null);
      else head.appendChild(tab);
      tab.addEventListener('click', ()=>{
        qa('.strip-tab', head).forEach(b=>b.classList.toggle('active', b===tab));
        renderStrip('custom');
      });
      // make sure other tabs also work by delegating
      qa('.strip-tab', head).forEach(b=>{
        if(b.dataset.stripBound) return;
        b.dataset.stripBound='1';
        b.onclick = (ev)=>{
          try{ ev.preventDefault(); ev.stopPropagation(); }catch(_){ }
          qa('.strip-tab', head).forEach(x=>x.classList.toggle('active', x===b));
          renderStrip(b.dataset.strip||'quick');
        };
      });
    }
  }

  function getList(mode){
    const all = (typeof channels!=='undefined' && channels?channels:[]).slice();
    if(mode==='custom'){
      const set=getSet();
      return all.filter(c=>set.has(c.url));
    }
    if(mode==='all') return all;
    // quick: recent + favorites + fill with channels
    let list=[];
    try{
      const rec = (typeof recentArr==='function')?recentArr():[];
      const map=new Map(all.map(c=>[c.url,c]));
      list = rec.map(u=>map.get(u)).filter(Boolean);
    }catch(_){ }
    try{ const fav=(typeof favSet==='function')?favSet():null; if(fav){ fav.forEach(u=>{ const c=all.find(x=>x.url===u); if(c && !list.find(x=>x.url===c.url)) list.push(c); }); } }catch(_){ }
    if(list.length < 24){ all.forEach(c=>{ if(list.length<48 && !list.find(x=>x.url===c.url)) list.push(c); }); }
    if(!list.length) list = all.slice(0,48);
    return list;
  }

  function renderStrip(mode){
    const strip=q('.stage-bottom-toggles'); if(!strip) return;
    const rail=q('.strip-rail', strip); if(!rail) return;
    const list=getList(mode);
    rail.innerHTML='';
    if(!list.length){
      const empty=document.createElement('div'); empty.className='strip-empty';
      empty.textContent = mode==='custom' ? 'Hususi liste boş. Kanal kartındaki + simgesiyle ekleyin.' : 'Kanal yok.';
      rail.appendChild(empty); return;
    }
    list.slice(0,80).forEach(ch=>{
      const btn=document.createElement('button');
      btn.type='button'; btn.className='strip-chan'; btn.title=ch.name||'';
      const logo=document.createElement('span'); logo.className='strip-logo';
      const box=document.createElement('span'); box.className='strip-logo-box';
      if(ch.logo){
        const img=document.createElement('img'); img.loading='lazy'; img.alt=''; img.referrerPolicy='no-referrer'; img.src=ch.logo;
        img.onerror=()=>{ img.remove(); const fb=document.createElement('span'); fb.className='logo-fallback'; fb.textContent=(ch.name||'?').slice(0,2).toUpperCase(); box.appendChild(fb); };
        box.appendChild(img);
      } else {
        const fb=document.createElement('span'); fb.className='logo-fallback'; fb.textContent=(ch.name||'?').slice(0,2).toUpperCase(); box.appendChild(fb);
      }
      logo.appendChild(box);
      const name=document.createElement('span'); name.className='strip-name'; name.textContent=ch.name||'';
      btn.appendChild(logo); btn.appendChild(name);
      btn.onclick=()=>{
        try{ if(typeof playByIndex==='function'){ const idx=(typeof channels!=='undefined'?channels:[]).findIndex(x=>x.url===ch.url); if(idx>=0) return playByIndex(idx); } }catch(_){ }
        try{ if(typeof setSlotItem==='function' && typeof slots!=='undefined' && slots[0]){ setSlotItem(slots[0], ch, true); } }catch(_){ }
      };
      rail.appendChild(btn);
    });
  }

  // card add handled in v70 actions (kept here as no-op)
  function ensureCardAdd(card){}
  function injectCardAdds(){}

  // hook into existing strip tabs if present
  document.addEventListener('click',(e)=>{
    const t=e.target.closest('.stage-bottom-toggles .strip-tab');
    if(!t) return;
    if(t.dataset.strip==='custom') return; // handled above
    // let original run but also ensure active state
    setTimeout(()=>{
      qa('.stage-bottom-toggles .strip-tab').forEach(x=>x.classList.toggle('active', x===t));
      if(t.dataset.strip) renderStrip(t.dataset.strip);
    }, 0);
  }, true);

  ensureCustomTab();
  injectCardAdds();
  renderStrip('quick');
  setTimeout(()=>{ ensureCustomTab(); injectCardAdds(); renderStrip('quick'); }, 800);
  setTimeout(()=>{ ensureCustomTab(); injectCardAdds(); }, 2000);
  setTimeout(()=>{ ensureCustomTab(); injectCardAdds(); const a=document.querySelector('.stage-bottom-toggles .strip-tab.active'); renderStrip(a?.dataset?.strip||'quick'); }, 4000);
  setInterval(()=>{ ensureCustomTab(); injectCardAdds(); }, 3000);
})();


/* v94_sort */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];
  function closeMenu(){ const m=q('#sortAdvMenu'); if(m) m.remove(); }
  function ensure(){
    const row=q('.panel-view-row') || q('.panel-top-icons');
    if(!row || q('#btnSortAdvanced')) return;
    const b=document.createElement('button');
    b.id='btnSortAdvanced'; b.type='button'; b.className='mini-btn icon-only'; b.title='Gelişmiş sıralama'; b.setAttribute('aria-label','Gelişmiş sıralama');
    b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h13M3 12h9M3 18h5M17 4v16M17 20l-3-3M17 20l3-3"/></svg>';
    b.onclick=(e)=>{
      e.preventDefault(); e.stopPropagation();
      if(q('#sortAdvMenu')){ closeMenu(); return; }
      const opts=[['default','Varsayılan'],['manual','Hususi sıralama'],['az','A-Z'],['za','Z-A'],['favfirst','Favoriler önce'],['recentfirst','Son izlenen önce'],['group','Gruba göre'],['onair','Yayında olanlar']];
      let cur='default'; try{ cur=(typeof sortMode!=='undefined'?sortMode:'default'); }catch(_){ }
      const m=document.createElement('div'); m.id='sortAdvMenu';
      m.style.cssText='position:absolute;z-index:1200;background:#15151b;border:1px solid #333;border-radius:12px;min-width:190px;padding:6px;box-shadow:0 12px 30px rgba(0,0,0,.5)';
      opts.forEach(([val,label])=>{
        const it=document.createElement('button'); it.type='button'; it.textContent=label;
        it.style.cssText='display:block;width:100%;text-align:left;padding:9px 10px;border:0;border-radius:8px;background:'+(cur===val?'#2a2a33':'transparent')+';color:#fff;cursor:pointer;font:600 12px inherit';
        it.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation(); try{ if(typeof sortMode!=='undefined') sortMode=val; }catch(_){ } try{ store.set('tv_sort', val); }catch(_){ } try{ if(typeof render==='function') render(); }catch(_){ } try{ toast('S?ralama: '+label); }catch(_){ } closeMenu(); };
        m.appendChild(it);
      });
      document.body.appendChild(m);
      const r=b.getBoundingClientRect();
      m.style.left=Math.min(r.left, window.innerWidth-210)+'px';
      m.style.top=(r.bottom+6)+'px';
      setTimeout(()=>{
        const close=(ev)=>{ if(m.contains(ev.target) || b.contains(ev.target)) return; closeMenu(); document.removeEventListener('click',close,true); };
        document.addEventListener('click',close,true);
      },0);
    };
    const ref=q('#btnSortMode', row) || row.firstChild;
    if(ref && ref.nextSibling) row.insertBefore(b, ref.nextSibling); else row.appendChild(b);
  }
  ensure(); setTimeout(ensure,800); setTimeout(ensure,2000);
})();

/* v95 requested finishing: labels, obsolete bar cleanup, panel toggle, capture, layouts */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  // Remove the obsolete upper stats/filter strip shown in the supplied screenshot.
  qa('.stage-cats,#statsWrapRow,#statsBar,.stage-toolbar').forEach(el=>{ try{ el.remove(); }catch(_){ } });
  // Keep the under-stage quick rail; only the obsolete stats/filter row is removed above.

  // Reliable Turkish labels even when older source snippets contain broken legacy text.
  const fixLabels=()=>{
    qa('.stage-bottom-toggles .strip-tab').forEach(b=>{
      if(b.dataset.strip==='quick') b.textContent='H\u0131zl\u0131 Eri\u015fim';
      else if(b.dataset.strip==='all') b.textContent='T\u00fcm kanallar';
      else if(b.dataset.strip==='custom') b.textContent='Hususi';
    });
    qa('.card-act-btn[data-act]').forEach(b=>{
      const act=b.dataset.act;
      if(act.startsWith('Yay')) { b.dataset.act='Yay\u0131n listesi'; b.title='Yay\u0131n listesi'; b.setAttribute('aria-label','Yay\u0131n listesi'); }
      if(act.startsWith('Grubu')) { b.title='Grubu de\u011fi\u015ftir'; b.setAttribute('aria-label','Grubu de\u011fi\u015ftir'); }
    });
    const grp=q('#btnGrouped'); if(grp){ const span=q('span',grp); if(span) span.remove(); grp.title='Gruplu / Grupsuz t\u00fcm kanallar'; grp.setAttribute('aria-label','Gruplu / Grupsuz t\u00fcm kanallar'); }
  };
  fixLabels(); setTimeout(fixLabels,500); setInterval(fixLabels,2500);

  // Add a whole-side-panel toggle. The workspace automatically expands to full width.
  const top=q('.topbar');
  if(top && !q('#btnPanelToggle')){
    const b=document.createElement('button'); b.id='btnPanelToggle'; b.type='button'; b.className='icon-btn';
    b.title='Kanal panelini göster/gizle'; b.setAttribute('aria-label','Kanal panelini göster/gizle');
    b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>';
    const settings=q('#btnSettings',top); if(settings) top.insertBefore(b,settings); else top.appendChild(b);
    b.onclick=()=>{
      const ws=q('#workspace'); if(!ws) return;
      const hidden=ws.classList.toggle('panel-collapsed');
      b.setAttribute('aria-pressed',String(hidden));
      b.title=hidden?'Kanal panelini göster':'Kanal panelini gizle';
      requestAnimationFrame(()=>{ try{ if(typeof fitStage==='function') fitStage(); }catch(_){ } });
    };
  }

  // Upgrade 6-layout visibility/fill after the base layout set is applied.
  try{
    const oldSetLayout=window.setLayout;
    if(typeof oldSetLayout==='function' && !oldSetLayout.__v95){
      const wrapped=function(l){
        const result=oldSetLayout.apply(this,arguments);
        if(String(l)==='6'){
          const visible=[0,1,2,3,4,5];
          const used=new Set((typeof slots!=='undefined'?slots:[]).map(s=>s.item&&s.item.url).filter(Boolean));
          let candidates=[]; try{ candidates=(typeof panelOrderList==='function'?panelOrderList():channels).filter(c=>!used.has(c.url)); }catch(_){ }
          visible.forEach(i=>{ const s=(typeof slots!=='undefined'?slots[i]:null); if(s && !s.item && candidates.length){ try{ setSlotItem(s,candidates.shift(),true); }catch(_){ } } });
        }
        return result;
      };
      wrapped.__v95=true; window.setLayout=wrapped;
    }
  }catch(_){ }

  // Per-channel and per-screen recording, with quality presets and a review step before download.
  function recordReview(blob, name, quality){
    const old=q('.record-review'); if(old) old.remove();
    const url=URL.createObjectURL(blob);
    const modal=document.createElement('div'); modal.className='record-review';
    const safe=(name||'Tvizle').replace(/[\\/:*?"<>|]+/g,'_');
    modal.innerHTML='<div class="record-review-card"><strong>Kay\u0131t haz\u0131r</strong><label style="display:flex;gap:8px;align-items:center;margin-top:10px">Dosya ad\u0131<input class="record-file-name" value="'+safe+'-'+quality+'" style="flex:1;min-width:0;background:#22222a;color:white;border:1px solid #41414b;border-radius:8px;padding:9px"></label><video controls playsinline></video><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="record-discard">Sil</button><button type="button" class="record-download">\u0130ndir</button></div></div>';
    const video=q('video',modal); video.src=url; video.muted=true; video.play().catch(()=>{});
    q('.record-discard',modal).onclick=()=>{ URL.revokeObjectURL(url); modal.remove(); };
    q('.record-download',modal).onclick=()=>{
      const input=q('.record-file-name',modal); const base=(input?.value||safe).replace(/[\\/:*?"<>|]+/g,'_');
      const a=document.createElement('a'); a.href=url; a.download=base+'.webm'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000); modal.remove();
    };
    modal.addEventListener('click',e=>{ if(e.target===modal){ URL.revokeObjectURL(url); modal.remove(); } });
    const onEsc=e=>{if(e.key==='Escape'){URL.revokeObjectURL(url);modal.remove();document.removeEventListener('keydown',onEsc,true);}};
    document.addEventListener('keydown',onEsc,true);
    document.body.appendChild(modal);
  }
  function updateRecordingButtons(key, on){
    qa('.card-record,.tile-record').forEach(b=>{ if(b.dataset.recordKey===key){ b.classList.toggle('recording',on); b.title=on?'Kayd\u0131 durdur ve incele':'Kanal videosunu kaydet'; } });
    try{ (typeof slots!=='undefined'?slots:[]).forEach(s=>{ if('slot:'+s.idx===key) s.el.classList.toggle('recording-active',on); }); }catch(_){ }
  }
  function startCapture(video, key, quality, rate, maxHeight, label){
    if(!video || !(video.captureStream||video.mozCaptureStream) || !window.MediaRecorder){ try{toast('Bu taray\u0131c\u0131 video kayd\u0131n\u0131 desteklemiyor');}catch(_){ } return; }
    const map=window.__tvzRecorders||(window.__tvzRecorders=new Map());
    if(map.has(key)){ map.get(key).stop(); return; }
    try{
      const source=(video.captureStream||video.mozCaptureStream).call(video);
      let stream=source, canvas=null, raf=0;
      if(video.videoWidth && video.videoHeight && HTMLCanvasElement.prototype.captureStream){
        canvas=document.createElement('canvas');
        const scale=maxHeight && Number.isFinite(maxHeight) ? Math.min(1,maxHeight/video.videoHeight) : 1;
        canvas.width=Math.max(2,Math.round(video.videoWidth*scale));canvas.height=Math.max(2,Math.round(video.videoHeight*scale));
        const ctx=canvas.getContext('2d');
        const draw=()=>{
          try{
            ctx.drawImage(video,0,0,canvas.width,canvas.height);
            // Burn in a recording marker so the saved frame itself shows active capture.
            if(Math.floor(Date.now()/500)%2===0){
              const r=Math.max(5,Math.round(canvas.width*.008)), x=canvas.width-r*3.2, y=r*2.2;
              ctx.fillStyle='rgba(0,0,0,.62)';ctx.beginPath();ctx.roundRect(x-r*1.5,y-r*1.7,r*8.5,r*3.4,r);ctx.fill();
              ctx.fillStyle='#ff3030';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
              ctx.fillStyle='#fff';ctx.font='700 '+Math.max(12,Math.round(canvas.width*.018))+'px sans-serif';ctx.textBaseline='middle';ctx.fillText('REC',x+r*1.6,y);
            }
          }catch(_){ }
          if(map.has(key)) raf=requestAnimationFrame(draw);
        };
        draw();
        const scaled=canvas.captureStream(30);
        source.getAudioTracks().forEach(t=>scaled.addTrack(t));
        stream=scaled;
      }
      const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':(MediaRecorder.isTypeSupported('video/webm;codecs=vp8')?'video/webm;codecs=vp8':'video/webm');
      const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:rate,audioBitsPerSecond:160000});
      const parts=[];
      rec.ondataavailable=ev=>{if(ev.data&&ev.data.size)parts.push(ev.data);};
      rec.onstop=()=>{
        try{if(raf)cancelAnimationFrame(raf);}catch(_){ }
        try{ stream.getTracks().forEach(t=>t.stop()); }catch(_){ }
        if(stream!==source) try{source.getTracks().filter(t=>t.kind!=='audio').forEach(t=>t.stop());}catch(_){ }
        map.delete(key); updateRecordingButtons(key,false);
        try{ const blob=new Blob(parts,{type:mime}); if(blob.size) recordReview(blob,label||'Tvizle',quality); else toast('Kay\u0131t bo\u015f kald\u0131'); }catch(_){ }
      };
      rec.start(1000); map.set(key,rec); updateRecordingButtons(key,true);
      try{toast(quality+' kay\u0131t ba\u015flad\u0131. Durdurunca indirmeden \u00f6nce inceleyebilirsiniz.');}catch(_){ }
    }catch(err){ try{toast('Kay\u0131t ba\u015flat\u0131lamad\u0131: '+err.message);}catch(_){ } }
  }
  const QUALITY=[['360p',750000,360],['480p',1500000,480],['720p',3500000,720],['1080p',6500000,1080],['Kaynak',10000000,null]];
  function showRecordMenu(button, video, url, label, key){
    const map=window.__tvzRecorders||(window.__tvzRecorders=new Map());
    key=key||url;
    if(map.has(key)){map.get(key).stop();return;}
    const prev=q('.record-quality-menu'); if(prev) prev.remove();
    const menu=document.createElement('div'); menu.className='record-quality-menu';
    menu.style.cssText='position:fixed;z-index:1500;background:#15151b;border:1px solid #383842;border-radius:10px;padding:6px;box-shadow:0 12px 28px rgba(0,0,0,.55);display:flex;gap:5px;flex-wrap:wrap';
    QUALITY.forEach(([quality,rate,height])=>{const opt=document.createElement('button');opt.type='button';opt.textContent=quality;opt.style.cssText='border:0;border-radius:7px;background:#292932;color:white;padding:8px 10px;cursor:pointer;font:700 12px inherit';opt.onclick=e=>{e.preventDefault();e.stopPropagation();menu.remove();startCapture(video,key,quality,rate,height,label);};menu.appendChild(opt);});
    document.body.appendChild(menu);const r=button.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(r.left,innerWidth-300))+'px';menu.style.top=Math.max(8,r.top-52)+'px';
    setTimeout(()=>{const close=e=>{if(menu.contains(e.target)||button.contains(e.target))return;menu.remove();document.removeEventListener('click',close,true);};document.addEventListener('click',close,true);},0);
  }
  function addRecordButton(card){
    const bar=q('.card-actions-v67',card);if(!bar||q('.card-record',bar))return;
    const url=card.dataset.key||card.dataset.url;const b=document.createElement('button');b.type='button';b.className='card-act-btn card-record';b.dataset.act='Kaydet';b.dataset.channelUrl=url;b.title='Kanal videosunu kaydet';b.setAttribute('aria-label','Kanal videosunu kaydet');
    b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="13" height="12" rx="2"/><path d="m16 11 5-3v10l-5-3z"/><circle cx="9.5" cy="13" r="2.5"/></svg>';
    b.onclick=e=>{e.preventDefault();e.stopPropagation();const i=(typeof slots!=='undefined'?slots:[]).findIndex(s=>s.item&&s.item.url===url);if(i<0){toast('Kay\u0131t i\u00e7in kanal\u0131 bir ekranda a\u00e7\u0131n');return;}const key='slot:'+i;b.dataset.recordKey=key;showRecordMenu(b,slots[i].video,url,slots[i].item?.name||'Tvizle',key);};bar.appendChild(b);
  }
  function addTileRecordButtons(){
    try{(typeof slots!=='undefined'?slots:[]).forEach(s=>{
      const host=s.el;let b=q('.tile-record',host);if(b)return;
      b=document.createElement('button');b.type='button';b.className='tile-record';b.title='Bu ekran\u0131 kaydet';b.setAttribute('aria-label','Bu ekran\u0131 kaydet');
      b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="13" height="12" rx="2"/><path d="m16 11 5-3v10l-5-3z"/><circle cx="9.5" cy="13" r="2.5"/></svg>';
      b.onclick=e=>{e.preventDefault();e.stopPropagation();if(!s.item){toast('Bu ekranda kaydedilecek kanal yok');return;}b.dataset.channelUrl=s.item.url;b.dataset.recordKey='slot:'+s.idx;showRecordMenu(b,s.video,s.item.url,s.item.name||'Tvizle','slot:'+s.idx);};host.appendChild(b);
    });}catch(_){ }
  }
  const addRecords=()=>{qa('.ch-card').forEach(addRecordButton);addTileRecordButtons();};
  addRecords();setTimeout(addRecords,700);setInterval(addRecords,1800);
})();
