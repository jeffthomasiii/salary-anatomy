'use strict';
const $=id=>document.getElementById(id);
const money=(n,dec=2)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:dec,maximumFractionDigits:dec}).format(n===0?0:n);
const number=(n,d=1)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:d}).format(n);
const percent=n=>n.toFixed(2)+'%';
const names={hourly:'hour',daily:'workday',weekly:'week',biweekly:'two-week period',semimonthly:'semi-monthly paycheck',monthly:'month',quarterly:'quarter',annual:'year'};
const schedule=()=>({hours:+$('hours').value,days:+$('days').value,weeks:+$('weeks').value});
const factor=(f,s)=>({hourly:s.hours*s.weeks,daily:s.days*s.weeks,weekly:52,biweekly:26,semimonthly:24,monthly:12,quarterly:4,annual:1})[f];
const fields=['income','taxes','deductions'];
const labels=['Taxes','Deductions','Take-home'];
const colors=['var(--tax)','var(--ded)','var(--net)'];
const classes=['tax','ded','net'];
let mode='gross',current=null,scenario='reference';
function calc(i,t,d,mode,f){
  if(![i,t,d,f].every(Number.isFinite)||[i,t,d].some(x=>x<0)||f<=0)throw Error('Enter valid, nonnegative amounts.');
  const tax=t*f,ded=d*f,gross=mode==='gross'?i*f:(i+t+d)*f,net=mode==='gross'?gross-tax-ded:i*f;
  if(gross<=0)throw Error('Enter a positive gross or take-home amount.');
  if(net<-.000001)throw Error('Taxes and deductions cannot exceed gross income.');
  if(![gross,tax,ded,net].every(Number.isFinite))throw Error('Amounts are too large.');
  return {gross,tax,ded,net:Math.max(0,net),shares:[tax/gross*100,ded/gross*100,Math.max(0,net)/gross*100]};
}
const salarySamples={
 reference:{label:'California',frequency:'semimonthly',values:[5418.96,1460.25,605.04]},
 national25:{label:'National 25th percentile',frequency:'weekly',values:[849,152.82,42.45]},
 national50:{label:'National median',frequency:'weekly',values:[1232,234.08,61.60]},
 national75:{label:'National 75th percentile',frequency:'weekly',values:[1908,457.92,95.40]}
};
function marks(){
 const sample=salarySamples[scenario];
 $('example-selection').textContent=sample?sample.label+' loaded':'';
 document.querySelectorAll('.sample').forEach(b=>{const selected=b.dataset.sample===scenario;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});
 $('scenario-label').textContent=sample?sample.label+' · Example':'Your salary';
 $('example-copy').textContent=scenario==='reference'?'California uses supplied salary figures, not a statewide tax estimate.':sample?'National gross pay uses full-time weekly earnings × 52. Taxes and deductions are illustrative.':'Use your own pay statement amounts; taxes and deductions vary by person and location.';
 $('example-source').hidden=!sample||scenario==='reference';
}
function setMode(m){mode=m;$('income-label').textContent=m==='gross'?'Gross pay':'Take-home pay';for(const [id,v] of [['gross-mode','gross'],['net-mode','net']]){$(id).classList.toggle('active',m===v);$(id).setAttribute('aria-pressed',String(m===v));}}
function setSample(k){
 const sample=salarySamples[k];if(!sample)return;scenario=k;setMode('gross');
 $('frequency').value=sample.frequency;$('paycheck').value=sample.frequency;
 $('hours').value=40;$('days').value=5;$('weeks').value=52;
 fields.forEach((f,i)=>$(f).value=sample.values[i].toFixed(2));render();
}
function showTime(min){let m=Math.round(min);return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m';}
function gradient(a,b,shares){let stops=[0,shares[0],shares[0]+shares[1],100];let parts=[];for(let j=0;j<3;j++){let low=Math.max(a,stops[j]),high=Math.min(b,stops[j+1]);if(high>low)parts.push(colors[j]+' '+((low-a)/(b-a)*100)+'% '+((high-a)/(b-a)*100)+'%');}return parts.length?'linear-gradient(90deg,'+parts.join(',')+')':colors[2];}
function render(){
 const f=$('frequency').value,s=schedule(),pay=$('paycheck').value;
 $('frequency-hint').textContent='Enter all three amounts per '+names[f]+'. Enter 0 if none.';
 marks();
 try{
 if(!Number.isFinite(s.hours)||s.hours<1||s.hours>168||!Number.isInteger(s.days)||s.days<1||s.days>7||!Number.isInteger(s.weeks)||s.weeks<1||s.weeks>53||s.hours/s.days>24)throw Error('Use a valid work schedule: 1–7 days per week, up to 24 hours per day, and 1–53 workweeks.');
 if(fields.some(id=>$(id).value===''||!$(id).validity.valid))throw Error('Enter all three amounts in dollars and cents (use 0 for no taxes or deductions).');
 current=calc(...fields.map(id=>+$(id).value),mode,factor(f,s));
 $('error').hidden=true;$('report').classList.remove('is-invalid');$('report').removeAttribute('aria-hidden');$('print').disabled=false;$('compare-open').disabled=false;
 }catch(e){current=null;$('error').textContent=e.message;$('error').hidden=false;$('report').classList.add('is-invalid');$('report').setAttribute('aria-hidden','true');$('scenario-label').textContent='Last valid breakdown';$('print').disabled=true;$('compare-open').disabled=true;return;}
 const {gross,tax,ded,net,shares}=current,vals=[tax,ded,net],days=s.days*s.weeks,hours=s.hours*s.weeks,dayHours=s.hours/s.days,checks=factor(pay,s);
 $('annual-gross').textContent=money(gross);$('annual-net').textContent=money(net,0);$('net-percent').textContent=percent(shares[2]);$('paycheck-note').textContent=checks+' paychecks per year · USD';
 $('donut').style.setProperty('--tax-end',shares[0]+'%');$('donut').style.setProperty('--ded-end',(shares[0]+shares[1])+'%');
 $('donut').setAttribute('aria-label',labels.map((l,i)=>l+' '+percent(shares[i])).join(', '));
 $('legend').innerHTML=labels.map((l,i)=>'<div class="legend-row"><div><div class="legend-label"><i class="label-dot '+classes[i]+'-bg"></i>'+l+'</div><div class="legend-note">'+percent(shares[i])+' of gross income</div></div><div class="value '+classes[i]+'">'+money(vals[i])+'</div></div>').join('');
 const periods=[['Annually',checks+' paychecks',1],['Quarterly','4 quarters / year',4],['Monthly','12 months / year',12],['Per paycheck',checks+' paychecks / year',checks],['Weekly','52 calendar weeks',52],['Daily',number(days,0)+' workdays / year',days],['Hourly',number(hours,1)+' work hours / year',hours]];
 $('periods').innerHTML=periods.map(([title,meta,div])=>'<article class="period"><div class="period-top"><div><div class="period-name">'+title+'</div><div class="period-meta">'+meta+'</div></div><div><div class="period-gross">'+money(gross/div)+'</div><div class="period-meta" style="text-align:right">Gross</div></div></div><div class="bar">'+shares.map((p,i)=>'<i style="width:'+p+'%;background:'+colors[i]+'"></i>').join('')+'</div><div class="period-values">'+labels.map((l,i)=>'<div><small>'+l+'</small><div class="v '+classes[i]+'">'+money(vals[i]/div)+'</div></div>').join('')+'</div></article>').join('');
 $('waffle').innerHTML=Array.from({length:100},(_,i)=>{const mid=i+.5,kind=mid<shares[0]?'tax':mid<shares[0]+shares[1]?'ded':'net';return '<div class="tile" data-kind="'+kind+'" aria-hidden="true" style="background:'+gradient(i,i+1,shares)+'"></div>'}).join('');
 $('waffle').setAttribute('aria-label',labels.map((l,i)=>l+' '+money(shares[i])+' of every $100').join(', '));
 $('hundred-legend').innerHTML=labels.map((l,i)=>'<div><b class="'+classes[i]+'">'+money(shares[i])+'</b><small>'+l+'</small></div>').join('');
 $('workday-description').textContent='Monetary equivalent of '+number(dayHours,2)+' hours of work.';
 $('workday').innerHTML=Array.from({length:Math.ceil(dayHours)},(_,i)=>{let end=Math.min(i+1,dayHours);return '<div class="hour" style="flex:'+(end-i)+'"><div class="hour-label">'+(dayHours<=12?number(end,1)+'h':(i===0||i===Math.ceil(dayHours)-1?number(end,1)+'h':'&nbsp;'))+'</div><div class="hour-block" style="background:'+gradient(i/dayHours*100,end/dayHours*100,shares)+'"></div></div>'}).join('');
 $('workday').setAttribute('aria-label',labels.map((l,i)=>l+' '+showTime(dayHours*60*shares[i]/100)).join(', '));
 $('workday-legend').innerHTML=labels.map((l,i)=>'<div><b class="'+classes[i]+'">'+showTime(dayHours*60*shares[i]/100)+'</b><small>'+l+'</small><small>'+money(vals[i]/days)+'</small></div>').join('');
 $('withheld').textContent=money(tax+ded);$('withheld-percent').textContent=percent(shares[0]+shares[1])+' of gross income';
 $('withheld-hours').textContent=number((tax+ded)/gross*hours,1)+' hrs';$('withheld-days').textContent=number((tax+ded)/gross*days,1)+' days';
 $('basis').textContent='Calculation basis: '+checks+' paychecks · 12 months · 4 quarters · 52 calendar weeks · '+number(days,0)+' workdays · '+number(hours,1)+' working hours annually · '+number(dayHours,2)+' hours/day.';
}
document.querySelectorAll('.sample').forEach(b=>b.addEventListener('click',()=>setSample(b.dataset.sample)));
for(const [id,m] of [['gross-mode','gross'],['net-mode','net']]) $(id).addEventListener('click',()=>{if(mode===m)return;if(current)$('income').value=(current[m]/factor($('frequency').value,schedule())).toFixed(2);setMode(m);render();});
$('frequency').addEventListener('change',()=>{let next=$('frequency').value,s=schedule();if(current){fields.forEach((id,i)=>{$(id).value=([current[mode],current.tax,current.ded][i]/factor(next,s)).toFixed(2);});}scenario='custom';render();});
[...fields,'hours','days','weeks'].forEach(id=>$(id).addEventListener('input',()=>{scenario='custom';render();}));
$('paycheck').addEventListener('change',()=>{scenario='custom';render();});
$('clear').addEventListener('click',()=>{fields.forEach(id=>$(id).value='');scenario='custom';render();$('income').focus();});
setSample('reference');
