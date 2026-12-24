'use strict';
(()=>{
 const mq=matchMedia('(max-width: 820px)'),body=document.body;
 if(window.SalaryAndroid)body.dataset.native='android';
 let page='build',tab='overview',period='annual',installEvent=null;
 const nav=[...document.querySelectorAll('[data-page]')],tabs=[...document.querySelectorAll('[data-breakdown]')],periods=[...document.querySelectorAll('[data-period]')];
 const enabled=()=>mq.matches;
 const get=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}};
 const set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const periodNames={annual:'Annual',monthly:'Monthly',weekly:'Weekly',hourly:'Hourly'};
 const titles={overview:'Your breakdown',workday:'Your breakdown',scales:'Income at every scale'};
 function updateNav(){
   body.dataset.mobilePage=page;
   for(const b of nav){if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 }
 function startCompare(){
   if(!current)return;
   window.salaryCompareInitialize();window.salaryEstimateInitialize();
 }
 function navigate(next,{initialize=true,scroll=true,push=true}={}){
   if(!enabled())return;
   if(!['build','breakdown','compare','more'].includes(next))return;
   if(next==='breakdown'&&!current){next='build'}
   const previous=page;page=next;updateNav();
   if(next==='compare'&&initialize)startCompare();
   if(push&&previous!==page&&location.protocol!=='file:'){try{history.pushState({salaryPage:page},'',location.pathname+location.search+'#'+page)}catch{}}
   update();if(scroll)window.scrollTo({top:0,behavior:'instant'});
 }
 function chooseTab(t){tab=t;$('report').dataset.breakdown=t;$('mobile-breakdown-title').textContent=titles[t];tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.breakdown===t)));update()}
 nav.forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
 tabs.forEach(b=>b.addEventListener('click',()=>chooseTab(b.dataset.breakdown)));
 periods.forEach(b=>b.addEventListener('click',()=>{period=b.dataset.period;periods.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));update()}));
 $('mobile-build-view').addEventListener('click',()=>{if(current){chooseTab('overview');navigate('breakdown')}else $('error').scrollIntoView({block:'center'})});
 function syncSelect(id,source,short=false){
   const dst=$(id),src=$(source);
   if(!dst.options.length){for(const o of src.options){const copy=o.cloneNode(true);if(short)copy.text=copy.value==='remote'?'Remote':copy.value==='hybrid'?'Hybrid':'On-site';dst.append(copy)}}
   dst.value=src.value;
 }
 const pairs=[['mobile-state-a','state-a'],['mobile-state-b','state-b'],['mobile-filing','auto-filing'],['mobile-work-a','work-a'],['mobile-work-b','work-b']];
 const mobileSelectIds=new Set(pairs.map(([m])=>m));
 for(const [m,d] of pairs)$(m).addEventListener('change',()=>{
   const chosen=$(m).value;
   if($('auto-tab').getAttribute('aria-pressed')!=='true')window.salaryEstimateAuto();
   $(d).value=chosen;
   $(d).dispatchEvent(new Event('change',{bubbles:true}));
   update();
 });
 function compareSummary(){
   $('mobile-compare-gross').textContent=current?money(current.gross):'—';
   const valid=!!current&&!$('auto-results').hidden&&$('auto-net-a').textContent!==''&&$('auto-tab').getAttribute('aria-pressed')==='true';
   $('mobile-compare-content').hidden=!current;
   $('mobile-compare-error').hidden=valid;
   $('mobile-compare-error').textContent=!current?'Enter valid salary amounts in Build first.':$('auto-tab').getAttribute('aria-pressed')!=='true'?'Manual comparison is selected. Open the comparison report to review or switch to automatic estimates.':$('auto-error').textContent||'Select valid comparison settings.';
   if(!current)return;
   for(const [m,d] of pairs)syncSelect(m,d,m.startsWith('mobile-work'));
   $('mobile-filing-b').textContent=$('auto-filing').selectedOptions[0]?.text||'Single';
   for(const side of ['a','b']){
     $('mobile-name-'+side).textContent=($('auto-name-'+side).textContent||$('state-'+side).selectedOptions[0]?.text||'')+' take-home';
     $('mobile-net-'+side).textContent=valid?$('auto-net-'+side).textContent:'—';
   }
   $('mobile-delta-annual').textContent=valid?$('auto-delta').textContent+' / year':'—';
   $('mobile-delta-month').textContent=valid?$('auto-month').textContent+' / month':'—';
   $('mobile-delta').classList.toggle('loss',valid&&$('auto-delta').classList.contains('loss'));
 }
 function update(){
   if(!enabled())return;
   $('mobile-build-view').disabled=!current;$('mobile-pay-summary').textContent='Paycheck & work schedule · '+$('paycheck').selectedOptions[0].text;
   for(const id of ['mobile-download','mobile-breakdown-download','mobile-share'])$(id).disabled=!current;
   if(current){
     const {gross,tax,ded,net,shares}=current;
     const s=schedule(),checks=factor($('paycheck').value,s),d=factor(period,s);
     $('mobile-period-label').textContent=periodNames[period]+' gross';
     $('mobile-period-gross').textContent=money(gross/d);
     $('mobile-period-bar').innerHTML=shares.map((p,i)=>'<i style="width:'+p+'%;background:'+colors[i]+'"></i>').join('');
     $('mobile-period-values').innerHTML=[tax,ded,net].map((v,i)=>'<div class="mobile-value-row"><span><i class="label-dot '+classes[i]+'-bg"></i>'+labels[i]+'</span><strong>'+money(v/d)+'</strong></div>').join('');
     $('mobile-period-summary').innerHTML=[['Per paycheck',checks],['Daily',s.days*s.weeks],['Hourly',s.hours*s.weeks]].map(([n,f])=>'<div><small>'+n+'</small><strong>'+money(gross/f)+'</strong><small>gross</small></div>').join('');
     $('mobile-all-periods').innerHTML=$('periods').innerHTML;
     $('preview-gross').textContent='Annual · '+money(gross)+' gross';
     $('preview-net').textContent=money(net,0);
     const donut=document.querySelector('.preview-donut');donut.style.setProperty('--pt',shares[0]+'%');donut.style.setProperty('--pd',shares[0]+shares[1]+'%');
     $('preview-legend').innerHTML=[tax,ded,net].map((v,i)=>'<div><span><i style="background:'+colors[i]+'"></i> '+labels[i]+'</span><b>'+money(v,0)+'</b></div>').join('');
   }else{$('preview-gross').textContent='Enter valid salary amounts';$('preview-net').textContent='—';$('preview-legend').replaceChildren()}
   compareSummary();
   $('mobile-include').disabled=$('include-compare').disabled;
   $('mobile-include').checked=$('include-compare').checked;
   $('mobile-export-status').textContent=$('compare-export-status').textContent;
 }
 function fullCompare(advanced=false){
   if(!current)return;
   $('compare-open').click();
   if(advanced){$('auto-year').focus({preventScroll:true});$('auto-year').scrollIntoView({block:'center'})}
   else if($('auto-tab').getAttribute('aria-pressed')==='true')$('auto-results').scrollIntoView({block:'start'});
 }
 $('mobile-compare-report').addEventListener('click',()=>fullCompare());
 $('mobile-compare-options').addEventListener('click',()=>fullCompare(true));
 $('mobile-include').addEventListener('change',()=>{$('include-compare').checked=$('mobile-include').checked;$('include-compare').dispatchEvent(new Event('change',{bubbles:true}));update()});
 $('mobile-download').addEventListener('click',()=>window.downloadSalaryReport());
 $('mobile-breakdown-download').addEventListener('click',()=>window.downloadSalaryReport());
 $('mobile-share').addEventListener('click',()=>window.shareSalaryReport());
 document.querySelectorAll('[data-mobile-action]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.mobileAction).click()));
 const theme=$('mobile-theme'),system=matchMedia('(prefers-color-scheme: light)');
 function setTheme(){body.dataset.theme=theme.value==='system'?(system.matches?'light':'dark'):theme.value;set('salary-anatomy-theme',theme.value);try{window.SalaryAndroid?.setAppearance?.(body.dataset.theme==='light')}catch{}}
 theme.value=get('salary-anatomy-theme','dark');if(!['dark','light','system'].includes(theme.value))theme.value='dark';setTheme();theme.addEventListener('change',setTheme);system.addEventListener('change',()=>{if(theme.value==='system')setTheme()});
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('mobile-install').hidden=false});
 $('mobile-install').addEventListener('click',async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('mobile-install').hidden=true}});
 addEventListener('appinstalled',()=>{$('mobile-install').hidden=true;installEvent=null});
 for(const event of ['input','change','click'])document.addEventListener(event,e=>{if(e.target.id!=='mobile-include'&&!mobileSelectIds.has(e.target.id))queueMicrotask(update)});
 $('compare-dialog').addEventListener('close',update);
 const examples=$('example-disclosure');let lastMobile=null;
 document.querySelectorAll('.sample').forEach(b=>b.addEventListener('click',()=>{if(enabled()&&!body.classList.contains('tour-active'))examples.open=false}));
 const paySettings=$('mobile-pay-settings'),paycheck=$('tour-paycheck'),workSchedule=$('tour-schedule'),payAnchor=document.createComment('paycheck position'),workAnchor=document.createComment('work schedule position');
 paycheck.before(payAnchor);workSchedule.before(workAnchor);
 function resize(){if(lastMobile!==enabled()){examples.open=!enabled();lastMobile=enabled()}if(enabled()){if(paycheck.parentNode!==paySettings){paySettings.append(paycheck,workSchedule)}updateNav();chooseTab(tab);if(page==='compare')startCompare();update()}else{payAnchor.after(paycheck);workAnchor.after(workSchedule);delete body.dataset.mobilePage}}
 mq.addEventListener('change',resize);
 addEventListener('popstate',e=>{if(enabled())navigate(e.state?.salaryPage||'build',{push:false})});
 // Back navigation in the Android host closes a dismissible modal or goes to Build; first-launch terms cannot be bypassed.
 window.salaryNativeBack=()=>{
   if($('terms-dialog').open){if(!$('terms-close').hidden)$('terms-close').click();return true}
   if(! $('tour-layer').hidden){$('tour-skip').click();return true}
   for(const id of ['compare-dialog','about-dialog'])if($(id).open){$(id).close();return true}
   if(enabled()&&page!=='build'){navigate('build',{push:false});return true}return false;
 };
 window.salaryMobile={
   target(id){if(!enabled())return null;return $(id)},
   tourTarget(id){
     if(!enabled())return;
     const opts={initialize:false,push:false};
     if(['tour-report','waffle','mobile-period-card','mobile-all-scales'].includes(id)){
       if(!current)setSample('reference');
       chooseTab(id==='waffle'?'workday':id==='tour-report'?'overview':'scales');
       navigate('breakdown',opts);
     }else if(id==='mobile-state-a'){
       if(!current)setSample('reference');
       navigate('compare',{push:false});
     }else if(['mobile-download','mobile-include','mobile-theme'].includes(id)){
       navigate('more',opts);
     }else{
       navigate('build',opts);
       if(id==='example-disclosure')examples.open=true;
       else examples.open=false;
       if(id==='mobile-pay-settings')paySettings.open=true;
     }
   },
   tourEnd(){if(enabled()){examples.open=false;paySettings.open=false;navigate('build',{initialize:false,push:false})}}
 };
 resize();
 // Initial deep links only affect the web layout; terms/tour retain priority.
 const initial=location.hash.slice(1);if(enabled()&&['build','breakdown','compare','more'].includes(initial))navigate(initial,{push:false});
})();
