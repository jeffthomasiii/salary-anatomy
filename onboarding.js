'use strict';
(()=>{
 const TERMS='salary-anatomy-terms-v1';
 const platform=()=>window.SalaryAndroid?'android':matchMedia('(max-width:820px)').matches?'pwa':'desktop';
 const tourKey=()=> 'salary-anatomy-tour-v2-'+platform();
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 let accepted=get(TERMS)==='accepted',firstLaunch=!accepted;
 const terms=$('terms-dialog'),about=$('about-dialog');
 function showTerms(initial){
   firstLaunch=initial;$('terms-intro').textContent=initial?'Make your paycheck easier to understand. Before you begin, please review these terms of use.':'These are the terms that apply to use of Salary Anatomy.';
   $('accept-wrap').hidden=!initial;$('terms-continue').hidden=!initial;$('terms-close').hidden=initial;
   $('terms-check').checked=false;$('terms-continue').disabled=true;
   if(!terms.open)terms.showModal();
 }
 $('terms-check').addEventListener('change',()=>{$('terms-continue').disabled=!$('terms-check').checked});
 $('terms-continue').addEventListener('click',()=>{if(!$('terms-check').checked)return;accepted=true;put(TERMS,'accepted');terms.close();if(get(tourKey())!=='done')startTour();});
 $('terms-close').addEventListener('click',()=>terms.close());
 terms.addEventListener('cancel',e=>{if(!accepted)e.preventDefault()});
 $('terms-open').addEventListener('click',()=>showTerms(!accepted));
 $('about-open').addEventListener('click',()=>about.showModal());
 $('about-close').addEventListener('click',()=>about.close());
 const desktopSteps=[
  ['tour-samples','Try an example','Explore any example before entering your own amounts. The full infographic updates automatically.'],
  ['tour-mode','Choose gross or take-home','Select the amount you already know. Gross is before taxes and deductions; take-home is the amount you receive. The calculator works in either direction.'],
  ['tour-frequency','Choose one frequency','Use the frequency shown on your pay statement. Income, taxes and deductions must all use this same frequency.'],
  ['tour-income','Enter your pay','Enter your gross or take-home amount for the selected frequency. The amber outline and asterisk identify required fields.'],
  ['tour-taxes','Add taxes withheld','Enter total payroll taxes for the same period, such as federal, state, Social Security and Medicare withholding. Enter 0 if none.'],
  ['tour-deductions','Add other deductions','Include non-tax deductions such as retirement contributions, insurance or benefits. Do not count taxes again. Enter 0 if none.'],
  ['tour-paycheck','Confirm your paycheck schedule','Choose how often you actually receive a paycheck. This may differ from the frequency you used to enter amounts. Optional work schedule settings are directly below.'],
  ['compare-open','Compare locations','Explore automatic state and federal tax estimates or enter manual withholding assumptions. Estimated liability is different from actual payroll withholding.'],
  ['tour-report','Explore your visual breakdown','See the annual gross and take-home share, combined taxes and deductions, your pay per $100, work-hour equivalents and income at every scale.'],
  ['print','Download your infographic','Save a designed, one-page PDF of your current results. It is generated in your browser and includes the charts, amounts and calculation assumptions.']
 ];
 const mobileSteps=()=>[
  ['example-disclosure','Explore an example','Tap Try an example to reveal four optional salaries. You can select one or clear the amounts and use your own paycheck.'],
  ['tour-mode','Start with your paycheck','Choose gross pay or take-home pay, whichever amount you know.'],
  ['tour-frequency','Use one pay frequency','Use the same frequency for all three dollar amounts.'],
  ['tour-income','Enter your known pay','Enter the gross or take-home amount shown on your pay statement.'],
  ['tour-taxes','Enter taxes withheld','Enter combined tax withholding for that same period. Enter zero if none.'],
  ['tour-deductions','Enter other deductions','Include benefits or retirement contributions separately from taxes. Enter zero if none.'],
  ['mobile-pay-settings','Check your schedule','Open the schedule row to confirm paycheck frequency and adjust work hours or days if needed.'],
  ['tour-report','Breakdown · Overview','The Breakdown tab shows your annual gross, take-home, taxes and deductions.'],
  ['waffle','Breakdown · Workday','Each tile represents one dollar. The three symbols show taxes, deductions and money you keep; the workday graphic shows the equivalent hours.'],
  ['mobile-period-card','Breakdown · Pay scales','Change the period to see its gross, tax, deductions and take-home. Expand All seven pay scales for every period.'],
  ['mobile-state-a','Compare locations','Change the state, shared filing status or work arrangement directly. View comparison report for results and advanced assumptions.'],
  ['mobile-download','More · Export your infographic',platform()==='android'?'Save your report using the Android file picker. Share report opens the Android share sheet. The comparison checkbox adds a second page.':'Download the infographic or share it where your browser supports sharing. The comparison checkbox adds a second page.'],
  ['mobile-theme','More · Appearance',platform()==='android'?'Choose light, dark or system appearance. Use the bottom navigation and Android Back button to move around. Replay the tour from More.':'Choose light, dark or system appearance. Use the four bottom tabs to move around, and replay the tour from More.']
 ];
 let steps=desktopSteps,idx=-1,returnFocus=null,positTimer=0;
 const layer=$('tour-layer'),card=$('tour-card'),spot=$('tour-spotlight');
 function place(){
  if(idx<0)return;
  const target=window.salaryMobile?.target(steps[idx][0])||$(steps[idx][0]),r=target.getBoundingClientRect(),w=innerWidth,h=innerHeight,pad=6,margin=12;
  const x=Math.max(4,r.left-pad),y=Math.max(4,r.top-pad),right=Math.min(w-4,r.right+pad),bottom=Math.min(h-4,r.bottom+pad);
  const width=Math.max(16,right-x),height=Math.max(16,bottom-y);
  Object.assign(spot.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
  const cw=card.offsetWidth,ch=card.offsetHeight;
  let cx,cy;
  if(w>=700 && right+margin+cw<=w){cx=right+margin;cy=Math.min(Math.max(y,margin),h-ch-margin)}
  else if(w>=700 && x-margin-cw>=0){cx=x-margin-cw;cy=Math.min(Math.max(y,margin),h-ch-margin)}
  else if(bottom+margin+ch<=h){cx=Math.max(margin,Math.min(x,w-cw-margin));cy=bottom+margin}
  else if(y-margin-ch>=margin){cx=Math.max(margin,Math.min(x,w-cw-margin));cy=y-margin-ch}
  else {cx=Math.max(margin,Math.min(x,w-cw-margin));cy=y>h/2?margin:Math.max(margin,h-ch-margin)}
  Object.assign(card.style,{left:Math.max(margin,cx)+'px',top:Math.max(margin,cy)+'px'});
 }
 function show(i){
  idx=i;const [id,title,description]=steps[i];window.salaryMobile?.tourTarget(id);const target=window.salaryMobile?.target(id)||$(id);
  $('tour-count').textContent='Step '+(i+1)+' of '+steps.length;
  $('tour-title').textContent=title;$('tour-description').textContent=description;
  $('tour-progress').innerHTML=steps.map((_,n)=>'<span class="'+(n<=i?'done':'')+'"></span>').join('');
  $('tour-back').disabled=i===0;$('tour-next').textContent=i===steps.length-1?'Finish':'Next';
  if(id==='tour-report'&&target.getBoundingClientRect().height>innerHeight-100){target.scrollIntoView({block:'start',behavior:'instant'});}
  else target.scrollIntoView({block:'center',behavior:'instant'});
  place();requestAnimationFrame(place);$('tour-next').focus({preventScroll:true});
 }
 function startTour(){if(!accepted){showTerms(true);return}steps=platform()==='desktop'?desktopSteps:mobileSteps();returnFocus=document.activeElement;document.body.classList.add('tour-active');layer.hidden=false;show(0);}
 function endTour(){idx=-1;layer.hidden=true;document.body.classList.remove('tour-active');put(tourKey(),'done');window.salaryMobile?.tourEnd?.();if(returnFocus&&document.contains(returnFocus))returnFocus.focus({preventScroll:true});else $('tour-start').focus({preventScroll:true});}
 $('tour-start').addEventListener('click',startTour);
 $('compare-open').addEventListener('click',()=>{if(idx>=0)endTour()});
 $('tour-next').addEventListener('click',()=>idx===steps.length-1?endTour():show(idx+1));
 $('tour-back').addEventListener('click',()=>{if(idx>0)show(idx-1)});
 $('tour-skip').addEventListener('click',endTour);
 window.addEventListener('scroll',()=>{if(idx>=0){cancelAnimationFrame(positTimer);positTimer=requestAnimationFrame(place)}},{passive:true});
 window.addEventListener('resize',place);
 document.addEventListener('keydown',e=>{
  if(idx<0)return;
  if(e.key==='Escape'){e.preventDefault();endTour();return}
  if(e.key==='Tab'){
   const target=window.salaryMobile?.target(steps[idx][0])||$(steps[idx][0]),sel='button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]';
   const available=[...(target.matches(sel)?[target]:[]),...target.querySelectorAll(sel),...card.querySelectorAll(sel)].filter(el=>el.getClientRects().length);
   if(!available.length)return;
   const at=available.indexOf(document.activeElement),next=e.shiftKey?(at<=0?available.length-1:at-1):(at<0||at===available.length-1?0:at+1);
   e.preventDefault();available[next].focus({preventScroll:true});
  }
 });
 // Block clicks outside the spotlight and coach card, while leaving the highlighted control actionable.
 document.addEventListener('pointerdown',e=>{if(idx<0)return;const target=window.salaryMobile?.target(steps[idx][0])||$(steps[idx][0]);if(!card.contains(e.target)&&!target.contains(e.target)){e.preventDefault();e.stopPropagation()}},true);
 document.addEventListener('click',e=>{if(idx<0)return;const target=window.salaryMobile?.target(steps[idx][0])||$(steps[idx][0]);if(!card.contains(e.target)&&!target.contains(e.target)){e.preventDefault();e.stopPropagation()}},true);
 if(!accepted)showTerms(true);else if(get(tourKey())!=='done'&&get('salary-anatomy-tour-v1')!=='done')startTour();
})();
