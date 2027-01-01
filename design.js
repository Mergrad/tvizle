/* Presentation controls for the local Tvizle design preview. */
(() => {
  const q = s => document.querySelector(s);
  const move = (node, parent, before = null) => { if (node && parent) parent.insertBefore(node, before); };
  const top = q('.topbar'), filter = q('.filter-row');
  const panel = q('#gridPanel'), head = q('.panel-head'), stage = q('#stage');
  if (!top || !panel || !head || !stage) return;

  // Place the existing controls in their new locations so their handlers remain intact.
  move(q('.media-tabs'), top, q('.search'));
  if (filter) filter.classList.add('design-empty');
  q('.chips-wrap').classList.add('design-source');

  // Yerlesim simgeleri + global aksiyonlar (metinsiz) toolbar'a
  const topCtrls = document.createElement('div');
  topCtrls.className = 'studio-top-controls';
  const _mt = q('.media-tabs'); if (_mt && _mt.parentElement) _mt.parentElement.insertBefore(topCtrls, _mt.nextSibling); else top.append(topCtrls); // yerlesim+toplu kontroller en ust satirda, TV/Radyo alanlarinin saginda
  move(q('.layout-seg'), topCtrls);
  const actions = document.createElement('div');
  actions.className = 'design-layout-actions';
  topCtrls.append(actions);
  ['#btnGlobalRecord','#btnCloseAll','#btnMuteAll','#btnStageFull'].forEach(s => { const el=q(s); if(el) move(el, actions); });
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
  brand.innerHTML = '<span class="studio-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M12 10.5 30 20 12 29.5Z" fill="currentColor"/><path d="M7 12v16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity=".65"/></svg></span><span class="studio-wordmark">Tvizle</span>';
  const brandActions=document.createElement('div'); brandActions.className='brand-stage-actions'; brand.after(brandActions);
  brandActions.append(q('.design-layout-actions'));

  const panel=q('#gridPanel'), head=q('.panel-head');
  head.className='panel-top-icons';
  const search=document.createElement('div'); search.className='pin-search-row';
  const views=document.createElement('div'); views.className='panel-view-row';
  panel.prepend(head,search);
  head.append(q('#btnPinToggle'),q('#btnPresets'),q('#btnNewGroup'),q('#btnResetGroups'),q('#btnGrouped'),q('#btnSaveOrder'),q('#btnCancelOrder'),q('#btnResetOrder'));
  views.append(q('#btnSortMode'),q('#btnExpandAll'),q('.view-seg'));
  const topActions=[...head.querySelectorAll('button')];
  search.append(q('#pinArea'),q('label.search'),...topActions,views);
  head.remove();
  q('label.search')?.classList.add('studio-channel-search');
  q('.topbar-stage-actions')?.remove();
  // The persistent radio strip belongs beside the screen layouts in the TV header.
  const topControls=q('.studio-top-controls');
  if(topControls){
    const radioHolder=document.createElement('div'); radioHolder.className='top-radio-holder';
    const layout=q('.layout-seg',topControls); if(layout) layout.after(radioHolder); else topControls.prepend(radioHolder);
    radioHolder.append(q('#bgBar'),q('#bgShow'));
  }
  const underStage=q('.under-stage-two');
  if(underStage) underStage.append(q('#guidePanel'));
  q('.topbar').append(q('#btnSettings'));
  const restore=document.createElement('button'); restore.className='btn btn-outline';
  restore.textContent='Gizlenen kanalları yönet';
  restore.onclick=()=>{closeSettings(); activeCat='Silinen'; buildChips();render();};
  q('#settingsPanel').append(restore);
  head.append(q('#btnRestoreAll'),q('#btnLockHidden'));
  const tvPin=q('.pin-tab[data-pintab="tv"]'),radioPin=q('.pin-tab[data-pintab="radio"]');
  const tvPinCount=document.createElement('span'); tvPinCount.className='pin-tab-count'; tvPinCount.textContent=q('#tvCount')?.textContent||'0';
  const radioPinCount=document.createElement('span'); radioPinCount.className='pin-tab-count'; radioPinCount.textContent=q('#radioCount')?.textContent||'0';
  tvPin.append(tvPinCount); radioPin.append(radioPinCount);
  const syncPinCounts=()=>{tvPinCount.textContent=q('#tvCount')?.textContent||'0';radioPinCount.textContent=q('#radioCount')?.textContent||'0';};
  new MutationObserver(syncPinCounts).observe(q('#tvCount'),{childList:true,characterData:true,subtree:true});
  new MutationObserver(syncPinCounts).observe(q('#radioCount'),{childList:true,characterData:true,subtree:true});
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
  const credit=document.createElement('small');
  credit.innerHTML='MP3: <a href="https://lame.sourceforge.net/" target="_blank" rel="noopener">LAME</a> · <a href="https://github.com/shijinyu/lamejs" target="_blank" rel="noopener">@breezystack/lamejs 1.2.7</a> · <a href="https://www.gnu.org/licenses/lgpl-3.0.html" target="_blank" rel="noopener">LGPL-3.0</a>';
  pages.device.panel.append(credit);
  const oldRow = settings.querySelector(':scope > .row.gap');
  if (oldRow && !oldRow.children.length) oldRow.remove();
  activate('play');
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
    if (owner) pokeUI();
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
  let openedOnPress = null;
  function setVisible(tile, visible) {
    clearTimeout(timers.get(tile));
    if (fullscreen(tile)) {
      clearTimeout(uiTimer);
      stage.classList.toggle('ui-on', visible);
    }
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
      const managed = fullscreen(tile) || fullscreen(stage) || stage.classList.contains('stage-fake-full') || touch || Number(stage.dataset.layout)>1 || tile.classList.contains('is-expanded-tile') ||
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
    const alreadyOpened = openedOnPress === tile;
    openedOnPress = null;
    if (slot) selectSlot(slot.idx);
    if (e.detail === 2 && slot){
      e.stopImmediatePropagation();
      toggleTileFullscreen(slot);
      return;
    }
    if (alreadyOpened) {
      e.stopImmediatePropagation();
      return;
    }
    if (fullscreen(tile) ? tile.classList.contains('overlay-visible') : stage.querySelector('.tile.overlay-managed.overlay-visible')) {
      stage.querySelectorAll('.tile.overlay-managed').forEach(item=>setVisible(item,false));
      stage.classList.remove('ui-on');
      e.stopImmediatePropagation();
      return;
    }
    if (e.detail > 2) { e.stopImmediatePropagation(); return; }
    setVisible(tile, true);
    e.stopImmediatePropagation();
  }, true);
  stage.addEventListener('pointermove', e => {
    const tile = e.target.closest('.tile.overlay-managed');
    if (tile && e.pointerType === 'mouse') setVisible(tile, true);
  }, true);
  stage.addEventListener('pointerdown', e => {
    const tile = e.target.closest('.tile.overlay-managed');
    openedOnPress = null;
    if (!tile) return;
    if (e.target.closest(interactive)) setVisible(tile, true);
    else if (fullscreen(tile) && e.pointerType === 'mouse' && e.button === 0 && !tile.classList.contains('overlay-visible')) {
      openedOnPress = tile;
      setVisible(tile, true);
    }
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
  let restoreLayout = null;
  function update() {
    tiles.forEach(tile => {
      const button = tile.querySelector('.tile-expand');
      const back = restoreLayout !== null && tile.dataset.slot === '0';
      button.hidden = restoreLayout !== null ? !back : stage.dataset.layout === '1';
      button.setAttribute('aria-label', back ? 'Önceki ekran düzenine dön' : 'Tek ekran büyüklüğüne geç');
      button.title = back ? 'Önceki ekran düzenine dön' : 'Tek ekran büyüklüğüne geç';
      button.setAttribute('aria-pressed', String(back));
      button.innerHTML = back
        ? '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="8" height="7" rx="1"/><rect x="13" y="4" width="8" height="7" rx="1"/><rect x="3" y="13" width="8" height="7" rx="1"/><rect x="13" y="13" width="8" height="7" rx="1"/></svg>'
        : svgIcon('full');
    });
  }
  tiles.forEach(tile => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'tile-expand';
    (tile.querySelector('.ctl-view') || tile).append(button);
    button.onclick = e => {
      e.stopPropagation();
      if (restoreLayout !== null && tile.dataset.slot === '0') {
        const previous = restoreLayout;
        restoreLayout = null;
        setLayout(previous);
        document.dispatchEvent(new Event('tileexpandchange'));
        return;
      }
      if (stage.dataset.layout === '1') return;
      restoreLayout = stage.dataset.layout || '1';
      selectSlot(Number(tile.dataset.slot));
      setLayout('1');
      update();
      document.dispatchEvent(new Event('tileexpandchange'));
    };
  });
  document.addEventListener('click', e => {
    if (e.target.closest('.layout-seg button') && restoreLayout !== null) {
      restoreLayout = null;
      update();
    }
  }, true);
  new MutationObserver(update).observe(stage, {attributes:true, attributeFilter:['data-layout']});
  update();
})();


/* tv_v29_patch */
(() => {
  const q = (s, r=document) => r.querySelector(s);
  const qa = (s, r=document) => [...r.querySelectorAll(s)];

  // Quick access rail (fixed bottom single row)
  const quickRail = q('#quickRail'), quickBar = q('#quickBar');
  let quickKey = '';
  const fillQuick = () => {
    if (!quickRail || !quickBar) return;
    const isRadio = typeof media !== 'undefined' && media === 'radio';
    let favoriteUrls=new Set(); try{ favoriteUrls=typeof favSet==='function'?favSet():new Set(); }catch(_){ }
    const items = ((isRadio ? (typeof radios!=='undefined'?radios:[]) : (typeof channels!=='undefined'?channels:[])) || [])
      .filter(c => favoriteUrls.has(c.url) && !(typeof hiddenSet==='function' && hiddenSet(isRadio?'radio':'tv').has(c.url)));
    const pool = isRadio ? radios : channels;
    const recent = recentArr(isRadio?'radio':'tv');
    const extras = pool.filter(c=>!favoriteUrls.has(c.url) && !hiddenSet(isRadio?'radio':'tv').has(c.url));
    const rank = c=>recent.includes(c.url)?recent.indexOf(c.url):999;
    items.push(...extras.sort((a,b)=>rank(a)-rank(b)).slice(0,Math.max(0,12-items.length)));
    const key = (isRadio?'r:':'t:') + items.map(c=>c.url+'|'+c.name).join('|');
    if (key !== quickKey) {
      quickKey = key;
      const nodes=items.map(ch => {
        const b = document.createElement('button');
        b.type='button'; b.className='quick-card'; b.dataset.url=ch.url; b.title=ch.name;
        const logo=document.createElement('span'); logo.className='quick-logo';
        if (typeof logoBoxFor==='function') logo.append(logoBoxFor(ch,'quick-logo-box'));
        else { logo.textContent='•'; }
        const name=document.createElement('span'); name.className='quick-name'; name.textContent=ch.name;
        b.append(logo,name);
        b.onclick=()=>{ if(typeof loadItem==='function') loadItem(ch); };
        return b;
      });
      if(!nodes.length){ const empty=document.createElement('span'); empty.className='quick-favorites-empty'; empty.textContent='Favori kanal yok'; nodes.push(empty); }
      quickRail.replaceChildren(...nodes);
    }
    quickBar.classList.remove('hidden');
  };
  const markQuick = () => {
    if (!quickRail) return;
    const isRadio = typeof media !== 'undefined' && media === 'radio';
    const cur = isRadio ? (typeof bg!=='undefined' && bg && bg.item && bg.item.url) : (typeof slots!=='undefined' && slots[typeof activeSlot!=='undefined'?activeSlot:0] && slots[typeof activeSlot!=='undefined'?activeSlot:0].item && slots[typeof activeSlot!=='undefined'?activeSlot:0].item.url);
    qa('.quick-card', quickRail).forEach(b => b.classList.toggle('active', b.dataset.url === cur));
  };
  const refreshQuick = () => { fillQuick(); markQuick(); };
  document.addEventListener('favoriteschange',refreshQuick);
  new MutationObserver(refreshQuick).observe(q('#tileGrid'),{childList:true});
  refreshQuick();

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
  head.append(tQ,tA);
  const rail=document.createElement('div'); rail.className='strip-rail';
  bar.append(head,rail);
  const custom=document.createElement('button'); custom.className='strip-tab'; custom.dataset.strip='custom'; custom.textContent='Hususi';
  tA.after(custom);
  let mode=store.get('tv_strip_mode','quick');
  if(!['quick','all','custom'].includes(mode)) mode='quick';
  head.querySelectorAll('.strip-tab').forEach(tab=>tab.classList.toggle('active',tab.dataset.strip===mode));
  let customUrls=new Set();
  try{customUrls=new Set(JSON.parse(store.get('tv_custom_quick','[]')));}catch(_){ /* Ignore malformed local data. */ }
  function fill(){
    const all=getAll().filter(c=>!hiddenSet().has(c.url));
    let items=all;
    if(mode==='custom') items=all.filter(ch=>customUrls.has(ch.url));
    if(mode==='quick') {
      const byUrl=new Map(all.map(ch=>[ch.url,ch]));
      items=[...new Set([...recentArr().map(url=>byUrl.get(url)).filter(Boolean),...all])].slice(0,18);
    }
    rail.replaceChildren(...items.map(ch=>{
      const b=document.createElement('button'); b.className='strip-chan'; b.title=ch.name; b.dataset.url=ch.url;
      const logo=document.createElement('span'); logo.className='strip-logo'; logo.append(logoBoxFor(ch,'strip-logo-box'));
      const label=document.createElement('span'); label.className='strip-name'; label.textContent=ch.name;
      b.append(logo,label); b.onclick=()=>loadItem(ch); return b;
    }));
    if(!items.length) rail.textContent='Hususi listenize eklemek için kanalın + simgesine basın.';
  }
  window.customChannels={has:url=>customUrls.has(url), toggle(url){
    if(customUrls.has(url)) customUrls.delete(url); else customUrls.add(url);
    const saved=store.set('tv_custom_quick',JSON.stringify([...customUrls]));
    mode='custom'; store.set('tv_strip_mode',mode);
    if(!saved) toast('Hususi liste kaydedilemedi: tarayıcı bu sitenin yerel depolamasına izin vermiyor');
    head.querySelectorAll('.strip-tab').forEach(t=>t.classList.toggle('active',t.dataset.strip===mode));
    fill();
  }};
  head.querySelectorAll('.strip-tab').forEach(tab=>tab.onclick=()=>{
    mode=tab.dataset.strip;
    store.set('tv_strip_mode',mode);
    head.querySelectorAll('.strip-tab').forEach(t=>t.classList.toggle('active',t===tab));
    fill();
  });
  new MutationObserver(fill).observe(q('#tileGrid'),{childList:true});
  fill();
  const placeOnActiveTile=()=>{
    const tile=slots?.[activeSlot]?.el || null;
    const parent=tile || stage;
    if(bar.parentElement!==parent) parent.append(bar);
    bar.classList.toggle('on-active-tile',!!tile);
    const current=media==='radio'?(bg.item?.url):(slots?.[activeSlot]?.item?.url);
    qa('.strip-chan',rail).forEach(button=>button.classList.toggle('active',button.dataset.url===current));
  };
  const syncStripVisibility=()=>{
    const tile=slots?.[activeSlot]?.el;
    if(!tile) return;
    const visible=tile.classList.contains('overlay-visible') || tile.matches(':hover');
    bar.classList.toggle('controls-visible',visible);
  };
  document.addEventListener('activeslotchange',()=>{placeOnActiveTile();syncStripVisibility();});
  document.addEventListener('playeroverlaychange',e=>{
    if(e.target===slots?.[activeSlot]?.el) bar.classList.toggle('controls-visible',!!e.detail);
  },true);
  document.addEventListener('tiletheaterchange',placeOnActiveTile);
  new MutationObserver(()=>{placeOnActiveTile();syncStripVisibility();}).observe(stage,{attributes:true,attributeFilter:['data-layout']});
  stage.addEventListener('pointermove',e=>{if(e.target.closest('.tile')===slots?.[activeSlot]?.el) syncStripVisibility();},{passive:true});
  stage.addEventListener('pointerleave',syncStripVisibility,{passive:true});
  placeOnActiveTile(); syncStripVisibility();
})();
// One editor for the player, the channel cards and the group button.
const assignment = { group: activePinGroup, channel: null, type: media, anchor: null, index: null, save:null };
function closeAssignment(){
  const popup = $('#pinBody');
  popup.hidden = true;
  popup.classList.add('hidden');
  assignment.anchor?.setAttribute('aria-expanded','false');
  assignment.anchor = assignment.channel = assignment.index = null;
}
function openAssignment(channel, anchor){
  const popup=$('#pinBody');
  if(!popup.hidden && channel && assignment.index!==null && assignment.save){
    if((channel.media||'tv')!==assignment.type){toast('Önce '+(assignment.type==='radio'?'radyo':'TV')+' grubunu seçin');return;}
    assignment.anchor?.setAttribute('aria-expanded','false');
    assignment.anchor=anchor; anchor?.setAttribute('aria-expanded','true');
    assignment.save(assignment.index,channel);
    return;
  }
  if(!popup.hidden && anchor===assignment.anchor){
    closeAssignment();
    return;
  }
  closeAssignment();
  assignment.channel = null;
  assignment.type = channel?.media || media;
  assignment.index = null;
  assignment.anchor = anchor;
  anchor?.setAttribute('aria-expanded','true');
  (document.fullscreenElement || document.body).append(popup);
  popup.hidden=false;
  popup.classList.remove('hidden');
  popup.classList.add('pin-popup-br');
  drawAssignment();
}
function drawAssignment(){
  const popup=$('#pinBody'), {group,channel,index}=assignment;
  const radio=assignment.type==='radio';
  const groups=radio?radioPinGroups:pinGroups;
  const button=(text,fn,cls='')=>{
    const b=document.createElement('button'); b.type='button'; b.className=cls;
    b.textContent=text; b.onclick=fn; return b;
  };
  const head=document.createElement('div'); head.className='pin-popup-head';
  const selectors=document.createElement('div'); selectors.className='pin-popup-selectors';
  const grid=document.createElement('div'); grid.id='pinGroups'; grid.className='pin-groups';
  const caption=document.createElement('div'); caption.className='pin-caption';
  caption.textContent=index===null ? 'G'+group+' · önce hücreyi seçin, sonra kanal listesindeki G/E simgesine basın' : 'G'+group+' / E'+(index+1)+' seçildi · kanal listesinden G/E simgesine basın';
  caption.append(button('Grubu oynat',()=>{
    closeAssignment();
    if(!radio) return activatePinGroup(group);
    const station=radios.find(r=>r.url===groups[group].find(Boolean));
    if(station) startRadio(station); else toast('Bu grup boş');
  }));
  function save(i,ch){
    groups[group][i]=ch?.url || null;
    if(radio) persistRadioPinGroups(); else {
      persistPinGroups();
      if(group===1) store.set('tv_g1_slots',JSON.stringify(groups[1]));
    }
    document.dispatchEvent(new Event('assignmentchange'));
    assignment.index=null;
    drawAssignment();
    toast('G'+group+' / E'+(i+1)+' · '+(ch?.name || 'Temizlendi'));
  }
  assignment.save=save;
  for(let g=1;g<=8;g++){
    const select=button('G'+g,()=>{assignment.group=g;assignment.index=null;drawAssignment();});
    select.dataset.selectGroup=g; select.classList.toggle('active',g===group);
    select.setAttribute('aria-pressed',String(g===group)); selectors.append(select);
    const column=document.createElement('div'); column.className='assignment-column';
    column.classList.toggle('selected',g===group);
    groups[g].forEach((url,i)=>{
      const current=radio?radioPinFor(g,i):pinChannelFor(g,i);
      const label=current?.name || 'Boş';
      const target=button('',()=>{
        assignment.group=g;
        assignment.index=assignment.index===i?null:i;
        drawAssignment();
        const selected=$(`#pinGroups .assignment-target[data-pingroup="${g}"][data-pinindex="${i}"]`);
        selected?.focus({preventScroll:true});
      },'assignment-target');
      target.dataset.pinindex=i; target.dataset.pingroup=g;
      target.tabIndex=g===group?0:-1;
      target.setAttribute('role','option');
      target.setAttribute('aria-selected',String(g===group&&i===index));
      target.classList.toggle('is-cell-selected',g===group&&i===index);
      target.onkeydown=e=>{
        let nextGroup=g,nextIndex=i;
        if(e.key==='ArrowLeft')nextGroup=Math.max(1,g-1);
        else if(e.key==='ArrowRight')nextGroup=Math.min(8,g+1);
        else if(e.key==='ArrowUp')nextIndex=(i+7)%8;
        else if(e.key==='ArrowDown')nextIndex=(i+1)%8;
        else if(e.key==='Enter'||e.key===' '){e.preventDefault();target.click();return;}
        else return;
        e.preventDefault(); assignment.group=nextGroup;assignment.index=nextIndex;drawAssignment();
        $(`#pinGroups .assignment-target[data-pingroup="${nextGroup}"][data-pinindex="${nextIndex}"]`)?.focus({preventScroll:true});
      };
      target.title='G'+g+' / E'+(i+1)+': '+label;
      const num=document.createElement('small'); num.textContent='E'+(i+1);
      const name=document.createElement('span'); name.textContent=label;
      if(current && typeof logoBoxFor==='function'){
        const logo=document.createElement('span'); logo.className='assignment-logo';
        logo.append(logoBoxFor(current,'assignment-logo-box')); target.append(logo);
      }else{
        const empty=document.createElement('span'); empty.className='assignment-logo assignment-logo-empty'; empty.textContent='+'; target.append(empty);
      }
      const text=document.createElement('span'); text.className='assignment-text'; text.append(num,name);
      target.append(text); column.append(target);
    });
    grid.append(column);
  }
  const close=button('×',closeAssignment,'pin-popup-close'); close.setAttribute('aria-label','Kapat');
  head.append(selectors); caption.append(close);
  popup.replaceChildren(head,caption,grid);
  if(index!==null) caption.append(button('Yuvayı temizle',()=>save(index,null)));
  const selected=popup.querySelector('.assignment-target.is-cell-selected');
  selected?.scrollIntoView({block:'nearest',inline:'nearest'});
}
$('#btnPinToggle').onclick=e=>openAssignment(null,e.currentTarget);
document.addEventListener('click',e=>{
  const popup=$('#pinBody');
  const channelAssign=e.target.closest?.('.card-act-btn[data-act="G/E ata"]');
  if(!popup.hidden && assignment.index!==null && channelAssign) return;
  if(!popup.hidden && assignment.anchor && !e.composedPath().includes(popup) && !e.composedPath().includes(assignment.anchor)) closeAssignment();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape' && !$('#pinBody').hidden){e.preventDefault();e.stopImmediatePropagation();closeAssignment();}},true);
document.addEventListener('fullscreenchange',()=>{
  const popup=$('#pinBody');
  if(!popup.hidden && document.fullscreenElement && !document.fullscreenElement.contains(popup)) document.fullscreenElement.append(popup);
});

/* Channel actions */
(()=>{
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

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
      return Object.values(pinGroups).some(group=>group.includes(ch.url));
    }catch(_){ return false; }
  }

  function refreshStates(card){
    const ch=findCh(card); if(!ch) return;
    qa('.card-act-btn',card).forEach(b=>{
      const t=b.dataset.act;
      if(t==='Favori'){ const on=isFav(ch); b.classList.toggle('on-fav',on); b.setAttribute('aria-pressed',String(on)); }
      else if(t==='Hususi'){
        const on=window.customChannels.has(ch.url);
        b.classList.toggle('on-custom',on); b.setAttribute('aria-pressed',String(on));
        b.title=on?'Hususi listeden çıkar':'Hususi listeye ekle'; b.setAttribute('aria-label',b.title);
        b.querySelector('path').setAttribute('d',on?'M5 12h14':'M12 5v14M5 12h14');
      }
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

  window.addChannelActions = function(card,ch){
    const hid=isHiddenCh(ch);
    const b=document.createElement('div');
    b.className='card-actions-v67'; b.dataset.v70='1';
    const mk=(title, svg, fn)=>{
      const btn=document.createElement('button');
      btn.type='button'; btn.className='card-act-btn'; btn.title=title; btn.setAttribute('aria-label',title); btn.dataset.act=title;
      btn.innerHTML=svg;
    btn.onclick=e=>{ e.preventDefault(); e.stopPropagation(); fn(ch,btn,card); refreshStates(card); };
      return btn;
    };
    b.appendChild(mk('G/E ata',SVGS.assign,openAssignment));
    b.appendChild(mk(hid?'Geri yükle':'Gizle', hid?SVGS.restore:SVGS.hide, (c)=>{ try{ if(isHiddenCh(c)){ if(typeof restoreItem==='function') restoreItem(c); } else if(typeof hideItem==='function') hideItem(c); }catch(_){} }));
    b.appendChild(mk('Sil', SVGS.del, (c)=>{ try{ if(typeof hideItem==='function') hideItem(c, {msg:'Kanal silindi', undoMsg:'Silme geri alındı'}); }catch(_){} }));
    b.appendChild(mk('Favori', SVGS.fav, (c)=>{ try{ if(typeof toggleFav==='function') toggleFav(c); }catch(_){} }));
    b.appendChild(mk('Hususi', '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>', (c,btn)=>{
      window.customChannels.toggle(c.url);
    }));
    b.appendChild(mk('Grubu değiştir', SVGS.grp, (c,btn)=>{ window.__tvzGroupMenu(c,btn); }));
    b.appendChild(mk('Yayın listesi', SVGS.info, (c,btn)=>{
      if(window.__tvzShowInfo) window.__tvzShowInfo(c,btn);
      else if(typeof showInfo==='function') showInfo(c);
    }));
    card.appendChild(b);
    refreshStates(card);
  };
  qa('.ch-card').forEach(card=>{const ch=findCh(card); if(ch) window.addChannelActions(card,ch);});
  document.addEventListener('favoriteschange',()=>qa('.ch-card').forEach(refreshStates));
  document.addEventListener('assignmentchange',()=>qa('.ch-card').forEach(refreshStates));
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
  initAllProg(); setTimeout(initAllProg,700);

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
    if(!opts.manual) st.timer=setTimeout(()=>close(), opts.ms||POP_MS);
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
    ep?.classList.remove('guide-open');
    if(!s) return;
    window.__epgPinnedChannel=null;
    if(s.btn){ try{ s.btn.classList.remove('on-info'); s.btn.setAttribute('aria-pressed','false'); }catch(_){ } }
    try{ if(typeof window.__refreshUnderEpg==='function') window.__refreshUnderEpg(); }catch(_){ }
  }
  window.__tvzShowInfo=function(ch, anchor){
    if(!ch) return;
    if(!isRadioItem(ch)){
      if(infoState) closeInfo();
      if(!q('#guidePanel').classList.contains('hidden') && guideCh?.url===ch.url) closeGuide();
      else openGuide(ch);
      return;
    }
    const btn=anchor||null;
    if(infoState && infoState.ch===ch && infoState.btn===btn){ closeInfo(); return; }
    if(infoState) closeInfo();
    const epgEl=q('#studioEpg'); const epgWrap=q('.epg-under-stage');
    const guide=q('#guidePanel'); if(guide) guide.classList.add('hidden');
    const infoSheet=q('#infoSheet'); if(infoSheet) infoSheet.classList.add('hidden');
    if(epgWrap) epgWrap.classList.add('guide-open');
    if(epgEl){ epgEl.classList.remove('hidden'); try{ epgEl.style.setProperty('display','block','important'); epgEl.style.setProperty('visibility','visible','important'); }catch(_){ epgEl.style.display='block'; } epgEl.classList.add('epg-pinned'); }
    window.__epgPinnedChannel=ch;
    if(btn){ try{ btn.classList.add('on-info'); btn.setAttribute('aria-pressed','true'); }catch(_){ } }
    try{ if(typeof window.__refreshUnderEpg==='function') window.__refreshUnderEpg(); }catch(_){ }
    infoState={ch:ch, btn:btn};
    const el=q('.epg-under-stage')||epgEl;
    if(el) arm(el, {anchor:btn, manual:true, close: closeInfo});
    try{ epgEl?.scrollIntoView({behavior:'smooth',block:'nearest'}); }catch(_){ }
  };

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
      m.style.cssText='position:fixed;z-index:1200;background:#15151b;border:1px solid #333;border-radius:12px;min-width:190px;max-height:calc(100dvh - 16px);overflow:auto;padding:6px;box-shadow:0 12px 30px rgba(0,0,0,.5)';
      opts.forEach(([val,label])=>{
        const it=document.createElement('button'); it.type='button'; it.textContent=label;
        it.style.cssText='display:block;width:100%;text-align:left;padding:9px 10px;border:0;border-radius:8px;background:'+(cur===val?'#2a2a33':'transparent')+';color:#fff;cursor:pointer;font:600 12px inherit';
        it.onclick=ev=>{ ev.preventDefault(); ev.stopPropagation(); sortMode=val; store.set('tv_sort',val); render(); toast('Sıralama: '+label); closeMenu(); };
        m.appendChild(it);
      });
      document.body.appendChild(m);
      const r=b.getBoundingClientRect();
      m.style.left=Math.max(8,Math.min(r.left, innerWidth-m.offsetWidth-8))+'px';
      m.style.top=Math.max(8,Math.min(r.bottom+6, innerHeight-m.offsetHeight-8))+'px';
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

  // Decode only when audio export is requested. Process small batches so the
  // player and cancel button stay responsive during MP3 encoding.
  async function encodeMp3(blob, progress, signal){
    const context=new OfflineAudioContext(2,1,44100);
    const audio=await context.decodeAudioData(await blob.arrayBuffer());
    const count=Math.min(2,audio.numberOfChannels);
    const encoder=new lamejs.Mp3Encoder(count,audio.sampleRate,160);
    const inputs=Array.from({length:count},(_,i)=>audio.getChannelData(i));
    const pcm=inputs.map(()=>new Int16Array(1152));
    const parts=[];
    let last=performance.now();
    for(let pos=0;pos<audio.length;pos+=1152){
      if(signal.aborted) throw new DOMException('İptal','AbortError');
      const n=Math.min(1152,audio.length-pos);
      for(let i=0;i<count;i++){
        for(let j=0;j<n;j++) pcm[i][j]=Math.max(-32768,Math.min(32767,inputs[i][pos+j]*32768));
      }
      const data=encoder.encodeBuffer(...pcm.map(a=>a.subarray(0,n)));
      if(data.length) parts.push(data);
      if(performance.now()-last>18){
        progress.textContent='MP3 hazırlanıyor · %'+Math.floor(pos/audio.length*100);
        await new Promise(resolve=>setTimeout(resolve,0)); last=performance.now();
      }
    }
    parts.push(encoder.flush());
    return new Blob(parts,{type:'audio/mpeg'});
  }
  async function encodeWav(blob, progress, signal){
    const context=new OfflineAudioContext(2,1,44100);
    const audio=await context.decodeAudioData(await blob.arrayBuffer());
    const channels=Math.min(2,audio.numberOfChannels), frames=audio.length;
    const bytesPerSample=2, blockAlign=channels*bytesPerSample, dataBytes=frames*blockAlign;
    const buffer=new ArrayBuffer(44+dataBytes), view=new DataView(buffer);
    const text=(offset,value)=>[...value].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
    text(0,'RIFF'); view.setUint32(4,36+dataBytes,true); text(8,'WAVE');
    text(12,'fmt '); view.setUint32(16,16,true); view.setUint16(20,1,true);
    view.setUint16(22,channels,true); view.setUint32(24,audio.sampleRate,true);
    view.setUint32(28,audio.sampleRate*blockAlign,true); view.setUint16(32,blockAlign,true);
    view.setUint16(34,16,true); text(36,'data'); view.setUint32(40,dataBytes,true);
    const inputs=Array.from({length:channels},(_,i)=>audio.getChannelData(i));
    let offset=44,last=performance.now();
    for(let start=0;start<frames;start+=4096){
      if(signal.aborted) throw new DOMException('İptal','AbortError');
      const end=Math.min(frames,start+4096);
      for(let i=start;i<end;i++) for(let c=0;c<channels;c++){
        const sample=Math.max(-1,Math.min(1,inputs[c][i]));
        view.setInt16(offset,sample<0?sample*32768:sample*32767,true); offset+=2;
      }
      if(performance.now()-last>18){ progress.textContent='WAV hazırlanıyor · %'+Math.floor(end/frames*100); await new Promise(resolve=>setTimeout(resolve,0)); last=performance.now(); }
    }
    return new Blob([buffer],{type:'audio/wav'});
  }
  function recordReview(blob, name, quality, variants=new Map()){
    const cancel=new AbortController();
    const url=URL.createObjectURL(blob);
    const modal=document.createElement('div'); modal.className='record-review';
    modal.dataset.blobBytes=String(blob.size||0); modal.dataset.mime=blob.type||'video/webm';
    const formatLabels={'mp4-h264-baseline':'MP4 · H.264 Baseline','mp4-h264-high':'MP4 · H.264 High','webm-vp8':'WebM · VP8','webm-vp9':'WebM · VP9','webm-av1':'WebM · AV1'};
    const defaultFormat=variants.keys().next().value||'mp4-h264-baseline';
    const ext=defaultFormat.startsWith('mp4-')?'mp4':'webm';
    const safe=(name||'Tvizle').replace(/[\\/:*?"<>|\r\n]+/g,'_');
    const videoFormats=[...variants.keys()].map(key=>({value:key,label:formatLabels[key]||key}));
    modal.innerHTML=`<div class="record-review-card"><strong>Kayıt hazır</strong>
      <label>Dosya adı <input class="record-file-name"></label>
      <video controls playsinline></video>
      <div class="record-options"><button type="button" class="record-discard">Kapat</button>
       <select aria-label="İndirme biçimi">${videoFormats.map(f=>`<option value="${f.value}">${f.label}</option>`).join('')}
       <option value="mp3">MP3 · Ses</option><option value="wav">WAV · Ses</option><option value="m3u">M3U · Oynatma listesi</option></select>
      <button type="button" class="record-download">İndir</button></div><small role="status"></small></div>`;
    const input=q('input',modal), format=q('select',modal), status=q('small',modal), download=q('.record-download',modal);
    input.value=safe+'-'+quality;
    format.onchange=()=>{status.textContent=format.value==='m3u'?'Önce videoyu indirin. Listeyi aynı adla ve aynı klasörde saklayın.':'';};
    const video=q('video',modal); video.preload='auto'; video.src=url; video.muted=true;
    const dispose=()=>{cancel.abort(); video.pause(); URL.revokeObjectURL(url);modal.remove();};
    q('.record-discard',modal).onclick=dispose;
    download.onclick=async()=>{
      const base=(input.value.trim()||safe).replace(/[\\/:*?"<>|\r\n]+/g,'_');
      const type=format.value;
      download.disabled=format.disabled=true;
      try{
        let data=blob;
        if(variants.has(type)){
          data=variants.get(type);
        }else if(type==='mp3'){
          status.textContent='Ses hazırlanıyor…';
          data=await encodeMp3(blob,status,cancel.signal);
        }else if(type==='wav'){
          status.textContent='Ses hazırlanıyor…';
          data=await encodeWav(blob,status,cancel.signal);
        }else if(type==='m3u'){
          data=new Blob(['#EXTM3U\n#EXTINF:-1,'+safe+'\n./'+base+'.'+ext+'\n'],{type:'audio/x-mpegurl;charset=utf-8'});
        }
        if(cancel.signal.aborted)return;
        const extOut=type.startsWith('webm-')?'webm':type.startsWith('mp4-')?'mp4':type;
        const a=document.createElement('a'); a.href=URL.createObjectURL(data); a.download=base+'.'+extOut;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href),60000);
        status.textContent=a.download+' · İndirme başlatıldı';
      }catch(err){status.textContent='Ses dönüştürülemedi. Kaydın ses içerdiğini kontrol edin.';}
      finally{download.disabled=format.disabled=false;}
    };
    modal.addEventListener('click',e=>{ if(e.target===modal) dispose(); });
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && qa('.record-review').at(-1)===modal) dispose();},{capture:true,signal:cancel.signal});
    (document.fullscreenElement || document.body).appendChild(modal);
    video.play().catch(()=>{});
  }
  function updateRecordingButtons(key, on){
    qa('.global-record,.tile-record').forEach(b=>{ if(b.dataset.recordKey===key){ b.classList.toggle('recording',on); b.title=on?'Kaydı durdur ve incele':'Seçili kanalı kaydet'; } });
    const global=q('#btnGlobalRecord');
    if(global){ const active=!!(window.__tvzRecorders&&window.__tvzRecorders.size); global.classList.toggle('recording',active); global.title=active?'Kaydı ekran simgesinden durdur':'Seçili kanalı kaydet (Ctrl+Alt+R)'; }
    try{ (typeof slots!=='undefined'?slots:[]).forEach(s=>{ if('slot:'+s.idx===key) s.el.classList.toggle('recording-active',on); }); }catch(_){ }
  }
  function fixedSizeTrack(video, input, maxHeight){
    const sourceHeight=video.videoHeight;
    const height=Math.min(maxHeight || sourceHeight,sourceHeight);
    const canvas=document.createElement('canvas');
    canvas.height=2*Math.round(height/2);
    canvas.width=2*Math.round(video.videoWidth*height/sourceHeight/2);
    const ctx=canvas.getContext('2d',{alpha:false});
    // Process decoded frames directly where supported. Forward matching frames
    // without a copy; only resample if the live rendition changes dimensions.
    if(window.MediaStreamTrackProcessor && window.MediaStreamTrackGenerator && window.VideoFrame){
      const source=new MediaStreamTrackProcessor({track:input,maxBufferSize:2});
      const track=new MediaStreamTrackGenerator({kind:'video'});
      const cancel=new AbortController();
      let next=-Infinity;
      const resize=new TransformStream({transform(frame,controller){
        if(frame.timestamp<next){frame.close();return;}
        next=frame.timestamp+31000;
        if(frame.codedWidth===canvas.width && frame.codedHeight===canvas.height){
          controller.enqueue(frame); return;
        }
        try{
          ctx.drawImage(frame,0,0,canvas.width,canvas.height);
          controller.enqueue(new VideoFrame(canvas,{timestamp:frame.timestamp}));
        }finally{frame.close();}
      }});
      source.readable.pipeThrough(resize).pipeTo(track.writable,{signal:cancel.signal}).catch(()=>{
        if(!cancel.signal.aborted){track.stop();toast('Yayın görüntüsü kesildi');}
      });
      return {track,height:canvas.height,stop(){cancel.abort();track.stop();}};
    }
    let frame, previous=-Infinity;
    const draw=now=>{
      if(now-previous>=32 && video.readyState>=2){
        ctx.drawImage(video,0,0,canvas.width,canvas.height); previous=now;
      }
      frame=video.requestVideoFrameCallback ? video.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
    };
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    const track=canvas.captureStream(30).getVideoTracks()[0];
    draw(performance.now());
    return {track,height:canvas.height,stop(){
      if(video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame); else cancelAnimationFrame(frame);
      track.stop();
    }};
  }
  async function startCapture(video, key, quality, rate, maxHeight, label){
    if(!video || !(video.captureStream||video.mozCaptureStream) || !window.MediaRecorder){ try{toast('Bu taray\u0131c\u0131 video kayd\u0131n\u0131 desteklemiyor');}catch(_){ } return; }
    const map=window.__tvzRecorders||(window.__tvzRecorders=new Map());
    if(map.has(key)){ map.get(key).stop(); return; }
    const starting=window.__tvzRecordStarting||(window.__tvzRecordStarting=new Set());
    if(starting.has(key))return;
    starting.add(key);
    let stream=null, tracks=[], stopDrawing=()=>{};
    try{
      if(video.readyState<2 || video.paused) throw new Error('Yayın oynatılmaya başladığında tekrar deneyin');
      for(let attempt=0;attempt<8;attempt++){
        stream=(video.captureStream||video.mozCaptureStream).call(video);
        tracks=stream.getTracks();
        if(tracks.some(t=>t.kind==='video'&&t.readyState==='live'))break;
        tracks.forEach(t=>{try{t.stop();}catch(_){ }});
        stream=null;
        await new Promise(resolve=>setTimeout(resolve,200));
      }
      if(!stream||!tracks.some(t=>t.kind==='video'&&t.readyState==='live')) throw new Error('Yayın görüntüsü kayda açılamadı; video akışı hazır olduğunda yeniden deneyin');
      // An adaptive stream may switch dimensions mid-recording. MP4 decoders
      // need one stable frame size, including when seeking to a new keyframe.
      const fixed=fixedSizeTrack(video,stream.getVideoTracks()[0],maxHeight);
      stopDrawing=fixed.stop;
      quality=fixed.height+'p';
      stream=new MediaStream([fixed.track,...stream.getAudioTracks()]);
      const specs=[
        {key:'mp4-h264-baseline',mime:'video/mp4;codecs=avc1.42E01E,mp4a.40.2'},
        {key:'mp4-h264-high',mime:'video/mp4;codecs=avc1.640028,mp4a.40.2'},
        {key:'webm-vp8',mime:'video/webm;codecs=vp8,opus'},
        {key:'webm-vp9',mime:'video/webm;codecs=vp9,opus'},
        {key:'webm-av1',mime:'video/webm;codecs=av1,opus'}
      ].filter(spec=>MediaRecorder.isTypeSupported(spec.mime));
      if(!specs.length) specs.push({key:'webm-vp8',mime:''});
      const mime=specs[0].mime;
      const recorders=[];
      specs.forEach(spec=>{
        try{
          const options={videoBitsPerSecond:rate,audioBitsPerSecond:160000,videoKeyFrameIntervalDuration:1000};if(spec.mime)options.mimeType=spec.mime;
          const rec=new MediaRecorder(stream,options); recorders.push({...spec,rec,parts:[]});
        }catch(_){ }
      });
      if(!recorders.length) throw new Error('Bu tarayıcıda video kayıt codec’i başlatılamadı');
      let stopped=0;
      recorders.forEach(entry=>{
        entry.rec.ondataavailable=ev=>{if(ev.data&&ev.data.size)entry.parts.push(ev.data);};
        entry.rec.onerror=ev=>{try{toast('Kayıt hatası: '+(ev.error?.message||'Medya kaydı başarısız'));}catch(_){ }};
        entry.rec.onstop=()=>{
          stopped++;
          if(stopped!==recorders.length)return;
          stopDrawing(); tracks.forEach(t=>t.stop());
          map.delete(key); updateRecordingButtons(key,false);
          try{
            const primary=recorders[0], blob=new Blob(primary.parts,{type:primary.rec.mimeType||mime||'video/webm'});
            const variants=new Map();
            recorders.forEach(item=>{const output=new Blob(item.parts,{type:item.rec.mimeType||item.mime||'video/webm'});if(output.size>1024)variants.set(item.key,output);});
            if(blob.size>1024) recordReview(blob,label||'Tvizle',quality,variants); else toast('Kay\u0131t bo\u015f kald\u0131. Yayın akışı kayda izin vermiyor olabilir.');
          }catch(_){ }
        };
      });
      recorders.forEach(entry=>entry.rec.start(2000));
      map.set(key,{stop(){recorders.forEach(entry=>{if(entry.rec.state==='recording')entry.rec.stop();});}});
      updateRecordingButtons(key,true);
      try{toast(quality+' kay\u0131t ba\u015flad\u0131. Durdurunca indirmeden \u00f6nce inceleyebilirsiniz.');}catch(_){ }
    }catch(err){ stopDrawing(); tracks.forEach(t=>t.stop()); toast('Kayıt başlatılamadı: '+err.message); }
    finally{starting.delete(key);}
  }
  const QUALITY=[['360p',750000,360],['480p',1500000,480],['720p',3500000,720],['1080p',6500000,1080],['Kaynak',10000000,null]];
  function showRecordMenu(button, video, url, label, key){
    const map=window.__tvzRecorders||(window.__tvzRecorders=new Map());
    key=key||url;
    if(map.has(key)){map.get(key).stop();return;}
    const prev=q('.record-quality-menu'); if(prev) prev.remove();
    const menu=document.createElement('div'); menu.className='record-quality-menu';
    menu.style.cssText='position:fixed;z-index:3500;max-width:calc(100dvw - 16px);background:#15151b;border:1px solid #383842;border-radius:10px;padding:6px;box-shadow:0 12px 28px rgba(0,0,0,.55);display:flex;gap:5px;flex-wrap:wrap';
    QUALITY.forEach(([quality,rate,height])=>{const opt=document.createElement('button');opt.type='button';opt.textContent=quality;opt.style.cssText='border:0;border-radius:7px;background:#292932;color:white;padding:8px 10px;cursor:pointer;font:700 12px inherit';opt.onclick=e=>{e.preventDefault();e.stopPropagation();menu.remove();startCapture(video,key,quality,rate,height,label);};menu.appendChild(opt);});
    (document.fullscreenElement || document.body).appendChild(menu);const r=button.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(r.left,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-menu.offsetHeight-8))+'px';
    setTimeout(()=>{const close=e=>{if(menu.contains(e.target)||button.contains(e.target))return;menu.remove();document.removeEventListener('click',close,true);};document.addEventListener('click',close,true);},0);
  }
  function addGlobalRecordButton(){
    const host=q('.design-layout-actions')||q('.topbar-stage-actions')||q('.topbar');
    if(!host||q('#btnGlobalRecord'))return;
    let guide=q('#btnChannelGuide');
    if(!guide){
      guide=document.createElement('button');guide.id='btnChannelGuide';guide.type='button';guide.className='stage-guide-btn icon-big-btn';
      guide.title='Seçili kanalın yayın listesi (Ctrl+Alt+G)';guide.setAttribute('aria-label','Seçili kanalın yayın listesi');
      guide.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 9h18M8 13h3M14 13h3M8 17h3"/></svg>';
      const full=q('#btnStageFull',host);if(full&&full.parentElement===host)host.insertBefore(guide,full.nextSibling);else host.appendChild(guide);
    }
    guide.onclick=e=>{
      e.preventDefault();e.stopPropagation();
      let ch=null;try{ch=typeof media!=='undefined'&&media==='radio'?(bg&&bg.item):(slots&&slots[typeof activeSlot!=='undefined'?activeSlot:0]?.item);}catch(_){ }
      ch=ch||(media==='radio'?radios[0]:channels[0]);
      if(ch&&window.__tvzShowInfo)window.__tvzShowInfo(ch,guide);
    };
    const b=document.createElement('button');b.id='btnGlobalRecord';b.type='button';b.className='stage-guide-btn icon-big-btn global-record';
    b.title='Seçili kanalı kaydet (Ctrl+Alt+R)';b.setAttribute('aria-label','Seçili kanalı kaydet');
    b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="13" height="12" rx="2"/><path d="m16 11 5-3v10l-5-3z"/><circle cx="9.5" cy="13" r="2.5"/></svg>';
    const recordHost=q('.brand-stage-actions')||host;
    recordHost.appendChild(b);
    b.onclick=e=>{
      e.preventDefault();e.stopPropagation();
      const s=(typeof slots!=='undefined'&&slots)?slots[typeof activeSlot!=='undefined'?activeSlot:0]:null;
      if(!s||!s.item){try{toast('Önce kaydedilecek kanalı bir ekranda seçin');}catch(_){ }return;}
      const key='slot:'+s.idx;b.dataset.recordKey=key;
      showRecordMenu(b,s.video,s.item.url,s.item.name||'Tvizle',key);
    };
  }
  function addTileRecordButtons(){
    try{(typeof slots!=='undefined'?slots:[]).forEach(s=>{
      const host=q('.tile-top-left',s.el)||s.el;let b=q('.tile-record',host);if(b)return;
      b=document.createElement('button');b.type='button';b.className='tile-record';b.title='Bu ekran\u0131 kaydet';b.setAttribute('aria-label','Bu ekran\u0131 kaydet');
      b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="13" height="12" rx="2"/><path d="m16 11 5-3v10l-5-3z"/><circle cx="9.5" cy="13" r="2.5"/></svg>';
      b.onclick=e=>{e.preventDefault();e.stopPropagation();if(!s.item){toast('Bu ekranda kaydedilecek kanal yok');return;}b.dataset.channelUrl=s.item.url;b.dataset.recordKey='slot:'+s.idx;showRecordMenu(b,s.video,s.item.url,s.item.name||'Tvizle','slot:'+s.idx);};host.appendChild(b);
    });}catch(_){ }
  }
  const addRecords=()=>{addGlobalRecordButton();addTileRecordButtons();};
  addRecords();setTimeout(addRecords,700);setInterval(addRecords,1800);
  const keyHints={btnMuteAll:['Toplu sesi kapat/aç','M'],btnCloseAll:['Toplu kanalları kapat','X'],btnStageFull:['Tüm ekranları tam ekran yap','F'],btnChannelGuide:['Seçili kanalın yayın listesi','G']};
  Object.entries(keyHints).forEach(([id,[label,key]])=>{const b=q('#'+id);if(b)b.title=label+' (Ctrl+Alt+'+key+')';});
  function bindHorizontalWheel(el){
    if(!el||el.dataset.wheelScrollBound)return;
    el.dataset.wheelScrollBound='1';
    el.addEventListener('wheel',ev=>{
      if(Math.abs(ev.deltaY)<=Math.abs(ev.deltaX)||el.scrollWidth<=el.clientWidth+2)return;
      ev.preventDefault();el.scrollLeft+=ev.deltaY;
    },{passive:false});
  }
  const bindRails=()=>{qa('.stage-bottom-toggles .strip-rail,#quickBar .quick-rail').forEach(bindHorizontalWheel);};
  bindRails();setInterval(bindRails,1200);
  document.addEventListener('keydown',e=>{
    const tag=document.activeElement?.tagName||'';
    if(/INPUT|TEXTAREA|SELECT/.test(tag)||!e.ctrlKey||!e.altKey||e.shiftKey)return;
    const key=(e.key||'').toLowerCase();
    const id=key==='m'?'btnMuteAll':key==='x'?'btnCloseAll':key==='f'?'btnStageFull':key==='r'?'btnGlobalRecord':key==='g'?'btnChannelGuide':null;
    const btn=id&&q('#'+id);if(!btn)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();btn.click();
  },true);
})();
