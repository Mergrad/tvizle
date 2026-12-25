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
  const layoutButton = document.createElement('button');
  layoutButton.className = 'design-button';
  layoutButton.type = 'button';
  layoutButton.textContent = '▦  Ekran düzeni';
  layoutButton.setAttribute('aria-expanded', 'false');
  layoutButton.setAttribute('aria-controls', 'designLayoutPanel');
  const layoutPanel = document.createElement('section');
  layoutPanel.id = 'designLayoutPanel';
  layoutPanel.className = 'design-layout-panel';
  layoutPanel.hidden = true;
  layoutPanel.setAttribute('aria-label', 'Ekran düzeni ve gruplar');
  toolbar.append(layoutButton);
  toolbar.after(layoutPanel);
  const layoutLabel = document.createElement('p');
  layoutLabel.textContent = 'Ekran yerleşimi';
  /* etiket deck tasindigi icin panelde tutulmaz */
  move(q('.layout-seg'), layoutPanel);
  const actions = document.createElement('div');
  actions.className = 'design-layout-actions';
  layoutPanel.append(actions);
  ['#btnMuteAll','#btnCloseAll','#btnPresets'].forEach(s => move(q(s), actions));
  q('#btnPresets').title = 'Kayıtlı sahneler';
  q('#btnPresets').setAttribute('aria-label', 'Kayıtlı sahneler');
  const pinsTitle = document.createElement('p');
  pinsTitle.textContent = 'Sabit ekran grupları';
  layoutPanel.append(pinsTitle);
  move(q('#pinArea'), layoutPanel);
  const closeLayout = () => {
    layoutPanel.hidden = true;
    layoutButton.setAttribute('aria-expanded', 'false');
  };
  const closeLayoutButton = document.createElement('button');
  closeLayoutButton.type = 'button';
  closeLayoutButton.className = 'layout-panel-close';
  closeLayoutButton.textContent = 'Kapat';
  closeLayoutButton.onclick = closeLayout;
  layoutPanel.prepend(closeLayoutButton);
  layoutButton.onclick = () => {
    layoutPanel.hidden = !layoutPanel.hidden;
    layoutButton.setAttribute('aria-expanded', String(!layoutPanel.hidden));
  };
  layoutPanel.querySelectorAll('.layout-seg button').forEach(b => b.addEventListener('click', closeLayout));
  document.addEventListener('click', e => {
    if (!layoutPanel.hidden && !layoutPanel.contains(e.target) && !layoutButton.contains(e.target)) closeLayout();
  });
  document.addEventListener('pointerdown', e => {
    if (!layoutPanel.hidden && !layoutPanel.contains(e.target) && !layoutButton.contains(e.target)) closeLayout();
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !layoutPanel.hidden) {
      layoutPanel.hidden = true;
      layoutButton.setAttribute('aria-expanded', 'false');
      layoutButton.focus();
    }
  });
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
  q('#btnGuideStage').setAttribute('aria-controls', 'guidePanel');
  const syncGuideExpanded = () => q('#btnGuideStage').setAttribute('aria-expanded', String(!q('#guidePanel').classList.contains('hidden')));
  new MutationObserver(syncGuideExpanded).observe(q('#guidePanel'), {attributes:true,attributeFilter:['class']});
  syncGuideExpanded();
  move(q('#btnWatchLog'), head);
  q('#btnWatchLog').title = 'İzleme geçmişi';
  q('#statsWrapRow').classList.add('design-stats');

  const shortcuts = document.createElement('div');
  shortcuts.className = 'design-shortcuts';
  panel.insertBefore(shortcuts, head.nextSibling);
  move(q('.stage-cats'), shortcuts);
  const labels = {'Son İzlenen':'Son izlenenler','Favoriler':'Favoriler','Silinen':'Gizlenenler'};
  document.querySelectorAll('.stage-cat').forEach(b => {
    const label = labels[b.dataset.stagecat];
    const count = b.querySelector('.cat-count');
    if (label && count) {
      b.replaceChildren(document.createTextNode(label + ' '), count);
      b.title = label;
    }
  });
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
  ['#btnNewGroup','#btnResetGroups','#btnSortMode','#btnSaveOrder','#btnResetOrder',
   '#btnCancelOrder','#btnGrouped','#btnClearRecent','#btnRestoreAll','#btnLockHidden','#btnExpandAll']
    .forEach(s => move(q(s), management));
  move(q('.sort-wrap'), management);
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
  layoutButton.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M12 12h9"/></svg> Ekran düzeni';
  q('#btnWatchLog').innerHTML = '<svg class="ic"><use href="#i-clock"/></svg>';
  const heading = document.createElement('div');
  heading.className = 'studio-heading';
  const eyebrow = document.createElement('span');
  eyebrow.className = 'studio-eyebrow';
  eyebrow.innerHTML = '<i></i> CANLI YAYIN';
  title.textContent = 'TV oynatıcı';
  title.before(heading);
  heading.append(eyebrow, title);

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

  const epg = document.createElement('section');
  epg.className = 'studio-epg';
  epg.setAttribute('aria-label', 'Program bilgisi');
  const epgHead = document.createElement('div');
  epgHead.className = 'studio-epg-head';
  epgHead.innerHTML = '<span class="studio-epg-icon"><svg class="ic"><use href="#i-guide"/></svg></span><h3>Program bilgisi</h3>';
  const epgBody = document.createElement('div');
  epgBody.className = 'studio-epg-body';
  epg.append(epgHead, epgBody);
  q('.design-guide-bar').after(epg);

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
  quickHead.innerHTML = '<h3>Hızlı erişim</h3><span>TV kanalları</span>';
  const rail = document.createElement('div');
  rail.className = 'studio-quick-rail';
  quick.append(quickHead, rail);
  q('.studio-epg').after(quick);
  let quickKey = '';
  const updateQuick = () => {
    const items = channels.filter(ch => !hiddenSet('tv').has(ch.url)).slice(0, 10);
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
  // Aktif ekran kontrolleri + yerleşim/global düğmeler sahne altı bilgi paneline (guideBar)
  const guideBar = q('.design-guide-bar');
  const guideBtn = q('#btnGuideStage');
  if (guideBar && guideBtn){
    const actions = q('.design-layout-actions');
    if (actions){
      const sf = q('#btnStageFull'); if (sf) actions.append(sf);
      actions.classList.add('deck-actions');
      guideBar.insertBefore(actions, guideBtn);
    }
    const segNow = q('.layout-seg');
    if (segNow) guideBar.insertBefore(segNow, actions || guideBtn);
    const mkGroup = cls => { const d = document.createElement('div'); d.className = 'deck-group ' + cls; guideBar.insertBefore(d, guideBtn); return d; };
    const transport = mkGroup('deck-transport');
    const soundG = mkGroup('deck-sound');
    const extras = mkGroup('deck-extras');
    const mkBtn = (parent, icon, label) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tile-btn deck-btn';
      if (icon) b.innerHTML = svgIcon(icon);
      b.title = label; b.setAttribute('aria-label', label);
      parent.append(b); return b;
    };
    const prevB = mkBtn(transport, 'chev-l', 'Önceki kanal');
    const playB = mkBtn(transport, 'play', 'Oynat / duraklat');
    const nextB = mkBtn(transport, 'chev-r', 'Sonraki kanal');
    const muteB = mkBtn(soundG, 'mute', 'Sesi aç/kapat');
    const vol = document.createElement('input');
    vol.type = 'range'; vol.min = '0'; vol.max = '1'; vol.step = '.05'; vol.className = 'deck-vol';
    vol.setAttribute('aria-label', 'Aktif ekran sesi');
    soundG.append(vol);
    const speedB = mkBtn(extras, null, 'Oynatma hızı');
    const speedLabel = document.createElement('span'); speedLabel.textContent = '1x'; speedB.append(speedLabel);
    const favB = mkBtn(extras, null, 'Favori'); favB.textContent = '☆';
    const qualB = mkBtn(extras, 'sliders', 'Yayın kalitesi');
    const qualLabel = document.createElement('span'); qualLabel.textContent = 'Kalite'; qualB.appendChild(document.createTextNode(' ')); qualB.appendChild(qualLabel);
    const pipB = mkBtn(extras, 'pip', 'Resim içinde resim');
    const fullB = mkBtn(extras, 'full', 'Tam ekran');
    const act = fn => () => { const s = slots[activeSlot]; if (s) fn(s); syncDeck(); };
    prevB.onclick = act(s => stepSlot(s, -1));
    playB.onclick = act(s => toggleSlotPlay(s));
    nextB.onclick = act(s => stepSlot(s, 1));
    muteB.onclick = act(s => setSlotMuted(s, !s.muted, true));
    vol.oninput = () => { const s = slots[activeSlot]; if (!s) return; s.volume = Number(vol.value); s.video.volume = s.volume; if (s.volume > 0 && s.muted) setSlotMuted(s, false); else syncDeck(); };
    speedB.onclick = act(s => cycleSpeed(s));
    favB.onclick = act(s => { if (s.item) toggleFav(s.item); });
    qualB.onclick = act(s => toggleSlotQuality(s));
    pipB.onclick = act(s => toggleSlotPip(s));
    fullB.onclick = act(s => toggleTileFullscreen(s));
    function syncDeck(){
      const s = slots[activeSlot]; if (!s) return;
      playB.innerHTML = s.playIc ? s.playIc.innerHTML : svgIcon(s.playing ? 'pause' : 'play');
      muteB.innerHTML = s.muteIc ? s.muteIc.innerHTML : svgIcon(s.muted ? 'mute' : 'volume');
      muteB.classList.toggle('muted-on', s.muted);
      if (document.activeElement !== vol) vol.value = s.muted ? 0 : s.volume;
      speedLabel.textContent = s.speedLabel ? s.speedLabel.textContent : '1x';
      favB.textContent = s.favBtn ? s.favBtn.textContent : '☆';
      favB.classList.toggle('on', !!(s.favBtn && s.favBtn.classList.contains('on')));
      qualLabel.textContent = s.qLabel ? s.qLabel.textContent : 'Otomatik';
      const has = !!s.item;
      [prevB, playB, nextB, muteB, vol, speedB, favB, qualB, pipB, fullB].forEach(b => { b.disabled = !has; });
      qualB.classList.toggle('hidden', !has);
      pipB.classList.toggle('hidden', !has);
    }
    window.syncDeckControls = syncDeck;
    new MutationObserver(syncDeck).observe(q('#statSlotName'), {childList:true, subtree:true});
    setInterval(syncDeck, 1500);
    syncDeck();
  }
  // Give each layout an explicit label and keep saved scenes in a secondary section.
  const layoutPanel = q('#designLayoutPanel');
  const layoutNames = {'1':'Tek', '2':'İki', '3':'Üç', '4':'Dört', focus:'Odak'};
  document.querySelectorAll('.layout-seg button').forEach(b => {
    const label = document.createElement('span');
    label.className = 'studio-layout-label';
    label.textContent = layoutNames[b.dataset.layout];
    b.append(label);
  });
  const actionNames = {'btnMuteAll':'Tümünü sustur','btnCloseAll':'Tümünü kapat','btnPresets':'Kayıtlı sahneler'};
  Object.entries(actionNames).forEach(([id]) => {
    const b = q('#' + id); if (b) b.classList.add('studio-layout-action', 'deck-action');
  });
  const pins = q('#pinArea');
  const pinsTitle = pins.previousElementSibling;
  const pinDetails = document.createElement('details');
  pinDetails.className = 'studio-pin-details';
  const pinSummary = document.createElement('summary');
  pinSummary.textContent = 'Sabit ekran grupları';
  pinDetails.append(pinSummary, pins);
  if (pinsTitle?.tagName === 'P') pinsTitle.remove();
  layoutPanel.append(pinDetails);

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
