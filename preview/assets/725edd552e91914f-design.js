/* Presentation controls for the local Tvizle design preview. */
(() => {
  const q = s => document.querySelector(s);
  const move = (node, parent, before = null) => { if (node && parent) parent.insertBefore(node, before); };
  const top = q('.topbar'), filter = q('.filter-row'), toolbar = q('.stage-toolbar');
  const panel = q('#gridPanel'), head = q('.panel-head'), stage = q('#stage');
  if (!top || !filter || !toolbar || !panel || !head || !stage) return;

  // Place the existing controls in their new locations so their handlers remain intact.
  move(q('.media-tabs'), top, q('.search'));
  filter.classList.add('design-empty');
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
  layoutLabel.textContent = 'Ekran grupları';
  layoutPanel.append(layoutLabel);
  move(q('.layout-seg'), layoutPanel);
  const pinsTitle = document.createElement('p');
  pinsTitle.textContent = 'Sabit ekran grupları';
  layoutPanel.append(pinsTitle);
  move(q('#pinArea'), layoutPanel);
  const topTools = document.createElement('div');
  topTools.className = 'studio-top-tools';
  topTools.setAttribute('aria-label','Ekran kontrolleri');
  move(topTools,top,q('.search'));
  move(q('.media-tabs'),top,topTools);
  topTools.append(q('.layout-seg'),layoutButton,q('#btnMuteAll'),q('#btnCloseAll'));
  q('#btnMuteAll').innerHTML = '<span id="muteAllIc"><svg class="ic"><use href="#i-mute"/></svg></span>';
  q('#btnMuteAll').setAttribute('aria-label','Tüm sesleri kapat'); q('#btnMuteAll').title='Tüm sesleri kapat';
  q('#btnCloseAll').innerHTML = '<svg class="ic"><use href="#i-close"/></svg>';
  q('#btnCloseAll').setAttribute('aria-label','Tüm ekranları kapat'); q('#btnCloseAll').title='Tüm ekranları kapat';
  const allFullscreen = document.createElement('button');
  allFullscreen.type='button'; allFullscreen.id='btnFullscreenAll'; allFullscreen.className='studio-top-icon';
  allFullscreen.setAttribute('aria-label','Ekranları tam ekran yap'); allFullscreen.title='Ekranları tam ekran yap';
  allFullscreen.innerHTML=svgIcon('full'); topTools.append(allFullscreen);
  allFullscreen.onclick = () => toggleAllScreensFullscreen();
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
  q('#btnGuideStage').append(document.createTextNode(' Yayın akışı'));
  q('#btnGuideStage').setAttribute('aria-label', 'Yayın akışı');
  q('#btnGuideStage').setAttribute('aria-controls', 'guidePanel');
  const syncGuideExpanded = () => q('#btnGuideStage').setAttribute('aria-expanded', String(!q('#guidePanel').classList.contains('hidden')));
  new MutationObserver(syncGuideExpanded).observe(q('#guidePanel'), {attributes:true,attributeFilter:['class']});
  syncGuideExpanded();
  move(q('#btnNewGroup'),head);
  move(q('#btnPresets'),head);
  q('#btnPresets').title = 'Kayıtlı sahneler';
  q('#btnPresets').setAttribute('aria-label', 'Kayıtlı sahneler');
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

  const management = document.createElement('div');
  management.className = 'design-management';
  head.after(management);
  ['#btnResetGroups','#btnSortMode','#btnSaveOrder','#btnResetOrder',
   '#btnCancelOrder','#btnGrouped','#btnClearRecent','#btnRestoreAll','#btnLockHidden','#btnExpandAll','#btnWatchLog']
    .forEach(s => move(q(s), management));
  move(q('.sort-wrap'), management);
  move(q('#btnWatchLog'), management, q('#btnSortMode'));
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
  const bgBar = q('#bgBar');
  const radioMark = document.createElement('span');
  radioMark.className = 'bg-radio-mark';
  radioMark.setAttribute('aria-hidden','true');
  radioMark.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4"/></svg>';
  bgBar?.prepend(radioMark);
  // The existing bottom navigation duplicates the visible tabs and list shortcuts.
  document.body.classList.add('design-preview');
})();

/* Visual presentation for the viewing experience. */
(() => {
  const q = s => document.querySelector(s);
  const move = (n,p,b=null) => {if(n && p) p.insertBefore(n,b)};
  const stage = q('#stage');
  const brand = q('#brandHome');
  brand.classList.add('studio-brand');
  brand.innerHTML = '<span class="studio-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M12 10.5 30 20 12 29.5Z" fill="currentColor"/><path d="M7 12v16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity=".65"/></svg></span><span class="studio-wordmark">Tvizle<small>TV &amp; Radyo</small></span>';

  const title = q('.design-stage-title');
  const layoutButton = q('.design-button');
  layoutButton.innerHTML = '<svg class="ic"><use href="#i-layers"/></svg>';
  layoutButton.title='Ekran grupları';
  layoutButton.setAttribute('aria-label','Ekran grupları');
  q('#btnWatchLog').innerHTML = '<svg class="ic"><use href="#i-clock"/></svg>';
  q('#btnPresets').innerHTML='<svg class="ic"><use href="#i-layers"/></svg>';
  q('#btnPresets').title='Kayıtlı sahneler'; q('#btnPresets').setAttribute('aria-label','Kayıtlı sahneler');
  const heading = document.createElement('div');
  heading.className = 'studio-heading';
  const eyebrow = document.createElement('span');
  eyebrow.className = 'studio-eyebrow';
  eyebrow.innerHTML = '<i></i> CANLI YAYIN';
  title.textContent = 'TV oynatıcı';
  title.before(heading);
  heading.append(eyebrow, title);

  const guideBar=q('.design-guide-bar');

  const epg = document.createElement('section');
  epg.className = 'studio-epg';
  epg.setAttribute('aria-label', 'Program bilgisi');
  const epgHead = document.createElement('div');
  epgHead.className = 'studio-epg-head';
  epgHead.innerHTML = '<span class="studio-epg-icon"><svg class="ic"><use href="#i-guide"/></svg></span><h3>Program bilgisi</h3>';
  move(q('#btnGuideStage'),epgHead);
  const epgBody = document.createElement('div');
  epgBody.className = 'studio-epg-body';
  epg.append(epgHead, epgBody);
  const infoQuick = document.createElement('div');
  infoQuick.className='studio-info-and-quick';
  stage.after(infoQuick);
  infoQuick.append(epg);
  move(q('#btnGuideStage'),epgHead);
  q('#btnGuideStage').classList.add('design-guide-button');
  q('#btnGuideStage').setAttribute('aria-label','Yayın akışı');
  q('#btnGuideStage').setAttribute('aria-controls','guidePanel');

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
  guideBar?.remove();
  let lastProgram = '';
  const refresh = () => {
    const item = slots[activeSlot] && slots[activeSlot].item;
    const slot = slots[activeSlot];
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
  infoQuick.append(quick);
  let quickKey = '';
  const updateQuick = () => {
    const available = channels.filter(ch => !hiddenSet('tv').has(ch.url));
    const recentRank = new Map(recentArr('tv').map((url, i) => [url, i]));
    const watched = new Map();
    watchLog.filter(x => x.m === 'tv').forEach(x => watched.set(x.u, (watched.get(x.u) || 0) + x.d));
    const items = [...available].sort((a,b) => {
      const fav = Number(favStores.tv.has(b.url)) - Number(favStores.tv.has(a.url));
      return fav || (recentRank.get(a.url) ?? 9999) - (recentRank.get(b.url) ?? 9999) ||
        (watched.get(b.url) || 0) - (watched.get(a.url) || 0) || a.name.localeCompare(b.name, 'tr');
    }).slice(0, 12);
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
          img.onload = () => { if (logo.contains(img)) logo.firstChild?.remove(); };
          img.onerror = () => img.remove();
          logo.append(img);
          img.src = ch.logo;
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
  q('#gridPanel').addEventListener('click', e => {
    if (e.target.closest('.card-fav')) requestAnimationFrame(updateQuick);
  });
  setInterval(updateQuick, 5000);
  updateQuick();
})();

/* Playback controls and navigation */
(() => {
  const q = s => document.querySelector(s);
  const stage = q('#stage');
  const controls = document.createElement('section');
  controls.className = 'studio-player';
  controls.setAttribute('aria-label', 'Oynatma kontrolleri');
  controls.innerHTML = '<div class="studio-timeline"><input type="range" min="0" max="1000" value="1000" aria-label="Yayında ileri geri sar"></div><div class="studio-player-row"><div class="studio-transport"></div><div class="studio-sound"></div><div class="studio-player-end"></div></div>';
  stage.after(controls);
  const transport = controls.querySelector('.studio-transport');
  const sound = controls.querySelector('.studio-sound');
  const end = controls.querySelector('.studio-player-end');
  const iconButton = (parent, icon, label, action, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'studio-control ' + cls;
    b.innerHTML = svgIcon(icon);
    b.title = label;
    b.setAttribute('aria-label', label);
    b.onclick = () => { const slot = slots[activeSlot]; if (slot) action(slot); sync(); };
    parent.append(b);
    return b;
  };
  const prev = iconButton(transport, 'chev-l', 'Önceki kanal', s => stepSlot(s, -1));
  const play = iconButton(transport, 'play', 'Oynat / duraklat', toggleSlotPlay, 'studio-play');
  const next = iconButton(transport, 'chev-r', 'Sonraki kanal', s => stepSlot(s, 1));
  const mute = iconButton(sound, 'mute', 'Sesi aç / kapat', s => {
    if (s.muted || s.volume === 0) {
      if (s.volume === 0) s.volume = 1;
      setSlotMuted(s, false);
    } else setSlotMuted(s, true);
  });
  const volume = document.createElement('input');
  volume.type = 'range'; volume.min = '0'; volume.max = '1'; volume.step = '.05';
  volume.setAttribute('aria-label', 'Ses düzeyi');
  volume.oninput = () => {
    const s = slots[activeSlot]; if (!s) return;
    s.volume = Number(volume.value); s.video.volume = s.volume;
    setSlotMuted(s, s.volume === 0); store.set('tv_vol', String(s.volume));
    sync();
  };
  sound.append(volume);
  const live = document.createElement('button');
  live.type = 'button'; live.className = 'studio-live-control';
  end.append(live);
  const qualityMenu = document.createElement('details');
  qualityMenu.className = 'studio-player-more studio-quality-menu';
  qualityMenu.innerHTML = '<summary class="studio-quality" aria-label="Yayın kalitesi">Kalite</summary><div class="studio-player-pop"></div>';
  const quality = qualityMenu.querySelector('summary');
  const qualityPop = qualityMenu.querySelector('.studio-player-pop');
  end.append(qualityMenu);
  const more = document.createElement('details');
  more.className = 'studio-player-more';
  more.innerHTML = '<summary aria-label="Oynatıcı seçenekleri" title="Oynatıcı seçenekleri">···</summary><div class="studio-player-pop"></div>';
  const pop = more.querySelector('div');
  const menuAction = (label, action) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.onclick = () => { const s = slots[activeSlot]; if (s) action(s); more.open = false; sync(); };
    pop.append(b); return b;
  };
  const favorite = menuAction('Favoriye ekle', s => { if (s.item) toggleFav(s.item); });
  menuAction('Resim içinde resim', toggleSlotPip);
  menuAction('Oynatma hızını değiştir', cycleSpeed);
  end.append(more);
  const full = iconButton(end, 'full', 'Tam ekran', toggleTileFullscreen);
  const timeline = controls.querySelector('.studio-timeline input');
  let seeking = false, rangeStart = 0, rangeEnd = 0;
  timeline.addEventListener('pointerdown', () => { seeking = true; });
  window.addEventListener('pointerup', () => { seeking = false; });
  timeline.oninput = () => {
    const v = slots[activeSlot]?.video;
    if (v && rangeEnd > rangeStart) {
      try { v.currentTime = rangeStart + Number(timeline.value) / 1000 * (rangeEnd - rangeStart); } catch(e){}
    }
  };
  live.onclick = () => {
    const v = slots[activeSlot]?.video;
    if (v && v.seekable.length) {
      try { v.currentTime = Math.max(v.seekable.start(v.seekable.length - 1), v.seekable.end(v.seekable.length - 1) - 1); } catch(e){}
    }
    sync();
  };
  let qualityKey = '', playKey = '', muteKey = '';
  function sync(){
    const s = slots[activeSlot]; if (!s) return;
    const playing = !!s.playing;
    if (playKey !== String(playing)) {
      playKey = String(playing); play.innerHTML = svgIcon(playing ? 'pause' : 'play');
      play.setAttribute('aria-label', playing ? 'Duraklat' : 'Oynat');
    }
    const muted = s.muted || s.volume === 0;
    if (muteKey !== String(muted)) { muteKey = String(muted); mute.innerHTML = svgIcon(muted ? 'mute' : 'volume'); }
    [prev, play, next, mute, full, volume].forEach(b => { b.disabled = !s.item; });
    if (document.activeElement !== volume) volume.value = muted ? 0 : s.volume;
    sound.style.setProperty('--volume', (muted ? 0 : s.volume * 100) + '%');
    favorite.textContent = s.item && favSet('tv').has(s.item.url) ? 'Favorilerden çıkar' : 'Favoriye ekle';
    const levels = s.hls ? s.levels : [];
    const key = JSON.stringify([levels.map(l => [l.i,l.h,l.bitrate]), !!s.hls]);
    if (key !== qualityKey) {
      qualityKey = key;
      qualityPop.replaceChildren();
      if (levels.length > 1) {
        const addLevel = (label, level) => {
          const b = document.createElement('button');
          b.type = 'button'; b.textContent = label; b.dataset.level = String(level);
          b.onclick = () => {
            const current = slots[activeSlot];
            if (current?.hls) { current.hls.currentLevel = level; updateSlotQualityLabel(current); }
            qualityMenu.open = false; sync();
          };
          qualityPop.append(b);
        };
        addLevel('Otomatik', -1);
        [...levels].sort((a,b) => (b.h || 0) - (a.h || 0)).forEach(l =>
          addLevel(l.h ? l.h + 'p' : Math.round(l.bitrate / 1000) + ' kbps', l.i));
      } else {
        const note = document.createElement('p');
        note.textContent = 'Bu yayında çözünürlük seçimi desteklenmiyor.';
        qualityPop.append(note);
      }
    }
    const currentLevel = s.hls && !s.hls.autoLevelEnabled ? s.hls.currentLevel : -1;
    qualityPop.querySelectorAll('[data-level]').forEach(b => {
      const selected = Number(b.dataset.level) === currentLevel;
      b.classList.toggle('active', selected); b.setAttribute('aria-pressed', String(selected));
    });
    const level = levels.find(l => l.i === currentLevel);
    quality.textContent = 'Kalite · ' + (level?.h ? level.h + 'p' : 'Oto');
    if (!s.item) qualityMenu.open = false;
    const v = s.video;
    const n = v.seekable.length;
    rangeStart = n ? v.seekable.start(n - 1) : 0;
    rangeEnd = n ? v.seekable.end(n - 1) : 0;
    const canSeek = !!s.item && rangeEnd > rangeStart && Number.isFinite(rangeEnd);
    timeline.disabled = !canSeek;
    const pct = canSeek ? Math.max(0, Math.min(100, (v.currentTime - rangeStart) / (rangeEnd - rangeStart) * 100)) : 100;
    if (!seeking) timeline.value = String(Math.round(pct * 10));
    controls.querySelector('.studio-timeline').style.setProperty('--progress', pct + '%');
    live.textContent = !s.item ? 'Hazır' : playing ? '● Canlı' : s.started ? 'Duraklatıldı' : 'Hazır';
    live.disabled = !canSeek || rangeEnd - v.currentTime < 3;
    live.title = live.disabled ? 'Yayın durumu' : 'Canlı yayına dön';
    live.classList.toggle('at-live', playing && live.disabled);
  }
  document.addEventListener('pointerdown', e => {
    if (more.open && !more.contains(e.target)) more.open = false;
    if (qualityMenu.open && !qualityMenu.contains(e.target)) qualityMenu.open = false;
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { more.open = false; qualityMenu.open = false; }
  });
  new MutationObserver(sync).observe(q('#statSlotName'), {childList:true, subtree:true});
  setInterval(sync, 750);
  sync();

  // Give each layout an explicit label and keep saved scenes in a secondary section.
  const layoutPanel = q('#designLayoutPanel');
  const layoutNames = {'1':'Tek', '2':'İki', '3':'Üç', '4':'Dört', focus:'Odak'};
  layoutPanel.querySelectorAll('.layout-seg button').forEach(b => {
    const label = document.createElement('span');
    label.className = 'studio-layout-label';
    label.textContent = layoutNames[b.dataset.layout];
    b.append(label);
  });
  const allFullscreenButton = q('#btnFullscreenAll');
  const syncMultiFullscreen = () => allFullscreenButton.classList.toggle('is-multiview', q('#stage').dataset.layout !== '1');
  new MutationObserver(syncMultiFullscreen).observe(q('#stage'), {attributes:true,attributeFilter:['data-layout']});
  syncMultiFullscreen();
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
    const hiddenCount = hiddenTab.querySelector('.cat-count');
    hiddenTab.replaceChildren();
    hiddenTab.append(document.createElement('svg'));
    const hiddenIcon = hiddenTab.querySelector('svg');
    hiddenIcon.classList.add('ic'); hiddenIcon.setAttribute('aria-hidden','true');
    hiddenIcon.setAttribute('viewBox','0 0 24 24'); hiddenIcon.setAttribute('fill','none'); hiddenIcon.setAttribute('stroke','currentColor'); hiddenIcon.setAttribute('stroke-width','1.8'); hiddenIcon.setAttribute('stroke-linecap','round'); hiddenIcon.setAttribute('stroke-linejoin','round');
    hiddenIcon.innerHTML = '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>';
    if (hiddenCount) hiddenTab.append(hiddenCount);
    hiddenTab.title = 'Gizlenen kanallar'; hiddenTab.setAttribute('aria-label','Gizlenen kanallar');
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
  const content = document.createElement('div');
  content.className = 'list-tools-content'; menu.setAttribute('aria-label','Liste araçları');
  const actions = document.createElement('div');
  actions.className = 'list-tools-actions';
  const icons = {
    btnWatchLog:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    btnResetGroups:'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
    btnSortMode:'<path d="M8 4v16m-3-3 3 3 3-3M16 20V4m-3 3 3-3 3 3"/>',
    btnSaveOrder:'<path d="M5 4h12l3 3v13H4V4zm3 0v6h9V4M8 20v-7h9v7"/>',
    btnResetOrder:'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
    btnCancelOrder:'<path d="m6 6 12 12M18 6 6 18"/>',
    btnGrouped:'<path d="m12 3 9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>',
    btnClearRecent:'<path d="M3 6h18M19 6v14H5V6m3 0V4h8v2m-7 4v6m4-6v6"/>',
    btnRestoreAll:'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
    btnLockHidden:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    btnExpandAll:'<path d="m6 9 6 6 6-6M6 4l6 6 6-6"/>'
  };
  const labels = {
    btnWatchLog:'İzleme geçmişi',btnResetGroups:'Sıralamayı sıfırla',btnSortMode:'Sıralama modunu aç/kapat',
    btnSaveOrder:'Sıralamayı kaydet',btnResetOrder:'Özel sıralamayı sıfırla',btnCancelOrder:'Sıralamayı iptal et',
    btnGrouped:'TV/Radyo gruplarını aç/kapat',btnClearRecent:'İzleme geçmişini temizle',
    btnRestoreAll:'Gizlenenleri geri getir',btnLockHidden:'Gizlenen listeyi kilitle/aç',btnExpandAll:'Grupları aç/kapat'
  };
  const sort=q('.sort-wrap');
  if(sort){sort.title='Kanal sıralaması';content.append(sort);}
  Object.entries(labels).forEach(([id,label]) => {
    const button = document.getElementById(id);
    if (!button) return;
    button.classList.add('list-tool-action');
    button.title=label;
    button.setAttribute('aria-label', label);
    if (icons[id]) button.innerHTML = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[id] + '</svg>';
    actions.append(button);
  });
  content.append(actions);
  const grouped = q('#btnGrouped');
  if (grouped) {
    grouped.innerHTML += '<span class="grouped-count"></span>';
    grouped.setAttribute('role','switch');
    const sync = () => grouped.setAttribute('aria-checked', grouped.getAttribute('aria-pressed') === 'true' ? 'true' : 'false');
    new MutationObserver(sync).observe(grouped,{attributes:true,attributeFilter:['aria-pressed']});
    sync();
  }
  const hidden=q('.studio-hidden-tab'); if(hidden) actions.append(hidden);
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
        img.onload = () => { if (logo.contains(img)) logo.firstChild?.remove(); };
        img.onerror = () => img.remove(); logo.append(img); img.src = c.logo;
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
    const targets=[...stage.querySelectorAll('.tile.overlay-managed')];
    if(tile&&!targets.includes(tile)) targets.push(tile);
    targets.forEach(target=>{
      clearTimeout(timers.get(target));
      target.classList.toggle('overlay-visible',visible);
      if (!visible){
        target.querySelector('.quality-menu')?.classList.add('hidden');
        target.querySelector('[data-act="quality"]')?.setAttribute('aria-expanded','false');
      }
      target.dispatchEvent(new CustomEvent('playeroverlaychange',{detail:visible}));
    });
    if(visible) targets.forEach(target=>timers.set(target,setTimeout(()=>setVisible(target,false),delay)));
  }
  function sync() {
    stage.querySelectorAll('.tile').forEach(tile => {
      const managed = true;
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
    if (tile && e.pointerType === 'mouse') setVisible(tile, true);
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
    tile.append(button);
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
