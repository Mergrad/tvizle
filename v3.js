(() => {
 const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], body=document.body;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n};
 function btn(label,icon,fn,compact=false){
   const n=el('button','v-btn');n.type='button';n.title=label;n.setAttribute('aria-label',label);
   if(icon)n.innerHTML='<svg class="ic"><use href="#i-'+icon+'"/></svg>';
   if(!compact)n.append(el('span','',label));
   n.onclick=fn;return n;
 }
 const header=q('.topbar'), grid=q('#tileGrid'), row=q('.pin-search-row'), stage=q('#stage');
 const nav=el('nav','v-nav'), bottom=el('nav','v-bottom');
 q('#brandHome').after(nav);body.append(bottom);
 const guide=el('section','v-guide'), target=el('div','v-target');
 q('.under-stage-two').before(target,guide);
 const tools=btn('Kanal araçları','sliders',()=>toggle('v-tools',tools),true);
 tools.id='v-tools';row.append(tools);
 const layouts=btn('Ekranlar','layers',()=>toggle('v-layouts',layouts));
 const extra=btn('İşlemler','sliders',()=>toggle('v-extra',extra),true);
 header.append(layouts,extra);
 const radio=btn('Radyo denetimleri','radio',()=>toggle('v-radio',radio),true);
 header.append(radio);
 const popups=()=>[['v-tools',tools],['v-layouts',layouts],['v-extra',extra],['v-radio',radio]];
 function toggle(cls,control){
   let open=!body.classList.contains(cls);close();
   body.classList.toggle(cls,open);control.setAttribute('aria-expanded',open);
 }
 function close(){
   for(const [cls,b] of popups()){body.classList.remove(cls);b.setAttribute('aria-expanded','false')}
   all('.v-open').forEach(n=>{
     n.classList.remove('v-open');
     n.querySelector('.v-more')?.setAttribute('aria-expanded','false');
     if(body.classList.contains('v-list'))window.setCardActionsCompact(n,true);
   });
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 document.addEventListener('click',e=>{
   if(!e.target.closest('.v-btn,.v-more,.pin-search-row,.studio-top-controls,.brand-stage-actions,.ch-card'))close();
   if(e.target.closest('.layout-seg button,.card-act-btn,.brand-stage-actions button'))setTimeout(close);
   if(e.target.closest('.view-btn') && body.classList.contains('v-list')){
     body.classList.remove('v-list');
     all('.ch-card').forEach(card=>window.setCardActionsCompact(card,false));
   }
 },true);
 function topOfPage(){window.scrollTo(0,0);q('#stageWrap').scrollTop=0}
 function home(m){
   close();body.classList.remove('v-program');
   if(media!==m||activeCat!=='Tümü')switchMedia(m);
   sync();topOfPage();
 }
 function showGuide(){
   if(body.classList.contains('v-program'))return home('tv');
   home('tv');body.classList.add('v-program');fillGuide();sync();
   topOfPage();
 }
 function channelsTab(){
   close();body.classList.remove('v-program');
   if(q('#workspace').classList.contains('panel-collapsed'))q('#btnPanelToggle').click();
   q('#gridPanel').scrollIntoView({block:'start'});q('#searchInput').focus({preventScroll:true});
 }
 for(const host of [nav,bottom]){
   const dock=host===bottom;
   for(const [id,name,icon,fn] of [
     ['tv',dock?'TV':'Canlı TV','tv',()=>home('tv')],
     ['guide','Rehber','guide',showGuide],
     ['radio','Radyo','radio',()=>home('radio')],
     ['fav','Favoriler','star',()=>{home(media);q('.bottom-nav [data-nav="fav"]').click();q('#gridPanel').scrollIntoView({block:'start'})}]
   ]){const n=btn(name,icon,fn);n.dataset.page=id;host.append(n)}
   if(dock)host.append(btn('Kanallar','search',channelsTab));
 }
 q('.quick-title').textContent='Hızlı erişim';
 q('#quickBar').setAttribute('aria-label','Hızlı erişim');
 const guideTop=el('div','v-heading');guideTop.append(el('strong','','Yayın akışı'),btn('Kapat','close',()=>home('tv'),true));
 const table=el('div','v-table');guide.append(guideTop,table);
 function fillGuide(){
   const y=table.scrollTop,frag=document.createDocumentFragment();
   for(const title of ['Kanal','Şimdi','Sonra'])frag.append(el('b','',title));
   for(const ch of channels.filter(c=>!hiddenSet('tv').has(c.url))){
     const now=epgNow(ch);
     const n=btn(ch.name,null,()=>{home('tv');loadItem(ch)});
     n.prepend(logoBoxFor(ch,'v-logo'));frag.append(n);
     for(const p of [now?.p,now?.next]){
       const cell=el('button','v-cell',p?.title||'Bilgi yok');
       if(p)cell.append(el('small','',fmtRange(p)));
       cell.onclick=()=>window.__tvzShowInfo(ch,cell);frag.append(cell);
     }
   }
   table.replaceChildren(frag);table.scrollTop=y;
 }
 let lastData;
 function sync(){
   const tv=media==='tv',multi=tv&&layout!=='1',program=body.classList.contains('v-program')&&tv;
   if(!tv)body.classList.remove('v-program');
   body.classList.toggle('v-multi',multi);body.classList.toggle('v-audio',!tv);
   const key=program?'guide':activeCat==='Favoriler'?'fav':media;
   all('[data-page]').forEach(b=>b.classList.toggle('current',b.dataset.page===key));
   const visible=visibleSlotsFor(layout).map(i=>slots[i]);
   const playing=tv ? slots[activeSlot]?.item : bg.item;
   const stamp=[media,layout,activeSlot,playing?.url,...visible.map(s=>s.item?.url+':'+s.muted)].join('|');
   for(const quick of all('#quickRail .quick-card'))quick.classList.toggle('active',quick.dataset.url===playing?.url);
   if(target.dataset.stamp!==stamp){
     for(const card of all('.ch-card')){
       const hit=multi&&visible.find(s=>s.item?.url===card.dataset.key);
       card.classList.toggle('inuse',!!hit || card.dataset.key===playing?.url);
       if(hit)card.dataset.screen='E'+(hit.idx+1);else delete card.dataset.screen;
     }
     target.dataset.stamp=stamp;target.replaceChildren();
     if(multi){
       for(const s of visible){
         const n=btn('E'+(s.idx+1),s.muted?'mute':'volume',()=>{selectSlot(s.idx);sync()});
         n.title=s.item?.name||'Boş ekran';n.classList.toggle('current',s.idx===activeSlot);target.append(n);
       }
       target.append(el('strong','',slots[activeSlot]?.item?.name||'Kanal seçin'));
     }
   }
   if(program&&lastData!==epg){lastData=epg;fillGuide()}
   if(!program && table.childElementCount && ecoEnabled())table.replaceChildren();
 }
 function decorate(){
   delete target.dataset.stamp;
   for(const card of all('.ch-card')){
     if(card.querySelector('.v-more'))continue;
     const more=btn('Kanal işlemleri',null,e=>{
       e.preventDefault();e.stopPropagation();const open=!card.classList.contains('v-open');close();
       card.classList.toggle('v-open',open);more.setAttribute('aria-expanded',open);
       if(open){window.setCardActionsCompact(card,false);card.scrollIntoView({block:'nearest'})}
     });
     more.className='v-more';more.textContent='•••';card.append(more);
   }
 }
 for(const s of slots)s.el.append(el('span','v-eid','E'+(s.idx+1)));
 body.classList.add('v-list');
 new MutationObserver(decorate).observe(grid,{childList:true});
 new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-layout','class']});
 decorate();sync();setInterval(sync,700);
 setInterval(()=>{if(!document.hidden && body.classList.contains('v-program'))fillGuide()},60000);
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden && body.classList.contains('v-program'))fillGuide();
 });
 const timers=new WeakMap();
 const history=btn('Geçmiş','clock',()=>{home(media);q('.bottom-nav [data-nav="recent"]').click();q('#gridPanel').scrollIntoView({block:'start'})});

 const toolGroup=el('div','v-tool-group');
 toolGroup.setAttribute('role','group');
 toolGroup.setAttribute('aria-label','Kanal yönetimi');
 for(const selector of ['#btnPinToggle','#btnPresets','#btnNewGroup','#btnResetGroups','#btnGrouped']){
   const button=row.querySelector(selector);
   if(button)toolGroup.append(button);
 }
 const view=row.querySelector('.panel-view-row');
 view.append(history);
 row.append(toolGroup,view);
 tools.setAttribute('aria-expanded','false');
 // Native title bubbles are unavailable on most touch screens.
 const hint=el('div','v-hint');
 hint.setAttribute('role','tooltip');
 if(hint.showPopover)hint.setAttribute('popover','manual');
 let pendingHint,hideTimer,press,hoverButton,blockClick=false;
 function dismissHint(){
   clearTimeout(pendingHint);clearTimeout(hideTimer);
   if(hint.isConnected)hint.remove();
   hoverButton=null;
 }
 function showHint(button){
   if(!button.isConnected || !button.getClientRects().length)return false;
   const text=button.getAttribute('aria-label')||button.title||button.innerText;
   if(!text.trim())return false;
   hint.textContent=text.replace(/\s*(?:· Kısayol \d|\(Ctrl\+Alt\+\w\))$/,'');
   const box=button.getBoundingClientRect();
   (document.fullscreenElement||document.webkitFullscreenElement||body).append(hint);
   if(hint.showPopover)hint.showPopover();
   const x=box.left+(box.width-hint.offsetWidth)/2;
   const above=box.top-hint.offsetHeight-12;
   hint.style.left=Math.max(8,Math.min(x,innerWidth-hint.offsetWidth-8))+'px';
   hint.style.top=Math.max(8,Math.min(above>=8?above:box.bottom+12,innerHeight-hint.offsetHeight-8))+'px';
   return true;
 }
 window.addEventListener('pointerdown',e=>{
   dismissHint();press=null;blockClick=false;
   const button=e.target.closest('button');
   if(!button||!e.isPrimary||e.pointerType==='mouse'||e.button!==0)return;
   press={id:e.pointerId,x:e.clientX,y:e.clientY,button};
   pendingHint=setTimeout(()=>{
     blockClick=showHint(button);
     button.closest('.tile')?.dispatchEvent(new Event('playeroverlayrequest'));
   },400);
 },true);
 window.addEventListener('pointermove',e=>{
   if(press?.id===e.pointerId && Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){
     press=null;dismissHint();
   }
 },true);
 window.addEventListener('pointerup',e=>{
   if(press?.id!==e.pointerId)return;
   clearTimeout(pendingHint);press=null;
   hideTimer=setTimeout(dismissHint,1600);
 },true);
 window.addEventListener('pointercancel',()=>{press=null;dismissHint()},true);
 window.addEventListener('contextmenu',e=>{
   if(press?.button.contains(e.target)||(blockClick&&e.target.closest('button')))e.preventDefault();
 },true);
 // Run before the existing delegated click handlers, including destructive actions.
 window.addEventListener('click',e=>{
   if(blockClick&&e.detail>0){blockClick=false;e.preventDefault();e.stopImmediatePropagation()}
 },true);
 document.addEventListener('pointerover',e=>{
   const button=e.target.closest('button');
   if(e.pointerType!=='mouse'||e.buttons||!button||button===hoverButton||button.title||!button.getAttribute('aria-label'))return;
   dismissHint();hoverButton=button;
   pendingHint=setTimeout(()=>showHint(button),400);
 },true);
 document.addEventListener('pointerout',e=>{
   if(hoverButton&&!hoverButton.contains(e.relatedTarget))dismissHint();
 },true);
 document.addEventListener('scroll',dismissHint,true);
 window.addEventListener('resize',dismissHint);
 document.addEventListener('fullscreenchange',dismissHint);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')dismissHint()});
 document.addEventListener('scroll',e=>{
   const n=e.target===document?document.scrollingElement:e.target;
   if(!n?.classList)return;
   n.classList.add('v-scroll');clearTimeout(timers.get(n));
   timers.set(n,setTimeout(()=>n.classList.remove('v-scroll'),1100));
 },true);
})();
