'use strict';
const taxData=typeof module!=='undefined'?require('./tax-data.js'):salaryTaxData;
const salaryStates=taxData.states;
const reciprocalPairs='IL-IA IL-KY IL-MI IL-WI IN-KY IN-MI IN-OH IN-PA IN-WI KY-MI KY-OH KY-VA KY-WV KY-WI MD-PA MD-VA MD-WV MI-MN MI-OH MI-WI MN-ND MT-ND NJ-PA OH-PA OH-WV PA-VA PA-WV VA-WV DC-MD DC-VA'.split(' ');
const reciprocity=(a,b)=>reciprocalPairs.includes(a+'-'+b)||reciprocalPairs.includes(b+'-'+a);
const convenienceStates=new Set(['NY','DE','NE','PA','CT','NJ','AL']);
const localStates=new Set(['AL','CO','DE','IN','IA','KS','KY','MD','MI','MO','NJ','NY','OH','OR','PA','WV']);
const complexStates=new Set(['AL','AR','CO','CT','HI','IL','ME','MD','MN','MO','NY','OH','OR','RI','SC','UT','VT','WI']);
const positive=n=>Math.max(0,n);
function progressive(income,limits,rates){let total=0,lower=0;for(let i=0;i<rates.length;i++){const upper=limits[i]??Infinity;total+=positive(Math.min(income,upper)-lower)*rates[i];lower=upper;if(income<=upper)break}return total}
function lowerBracketTax(income,brackets){return brackets.reduce((sum,[lo,rate],i)=>sum+positive(Math.min(income,brackets[i+1]?.[0]??Infinity)-lo)*rate,0)}
function stateTax(code,wages,status,year,federal,f){
 const model=taxData.years[year][code],joint=['joint','survivor'].includes(status),i=joint?1:0;
 let brackets=model[joint?'joint':'single'],ded=model.ded[i],ex=model.ex[i],credit=model.credit[i];
 // State-specific adjustments for common W-2 situations. Other state-specific credits and income additions are not included.
 if(status==='head'){
  if(['AZ','CO','ID','IA','MO','MT','NM','ND','DC'].includes(code))ded=f.ded;
  if(code==='CA'){
   ded=model.ded[1];brackets=(year===2026?[[0,.01],[22927,.02],[54316,.04],[70018,.06],[86654,.08],[102356,.093],[522385,.103],[626864,.113],[1044771,.123]]:[[0,.01],[22173,.02],[52530,.04],[67716,.06],[83805,.08],[98990,.093],[505208,.103],[606251,.113],[1000000,.123]]);
  }
  if(code==='NY')ded=11200;if(code==='NC')ded=19125;if(code==='SC'&&year===2025)ded=f.ded;
 }
 if(code==='CA'&&wages>200000)credit=0;
 if(code==='CT')ex=positive(ex-Math.ceil(positive(wages-(joint?48000:30000))/(joint?1000:1000))*1000);
 if(code==='IL'&&wages>(joint?500000:250000))ex=0;
 if(code==='MD'){ex=wages>(joint?200000:150000)?0:wages>(joint?150000:100000)?(joint?3200:1600):ex;ded=Math.min(ded,Math.max(joint?3400:1700,wages*.15));}
 if(code==='OH')ex=(wages<=40000?2400:wages<=80000?2150:1900)*(joint?2:1);
 if(code==='OR'&&wages>(joint?200000:100000))credit=0;
 if(code==='UT'){credit=positive(.06*f.ded-.013*positive(wages-(joint?36426:18213)));}
 if(code==='SC'&&year===2026){const scale=joint?2:status==='head'?1.5:1;ded=15000*scale*Math.max(0,1-positive(wages-40000*scale)/(55000*scale));}
 if(code==='WI'){const start=joint?29039:20119,end=joint?159690:136453;ded*=Math.max(0,1-positive(wages-start)/(end-start));}
 if(code==='RI'&&wages>261000){const factor=Math.max(0,1-(wages-261000)/29800);ded*=factor;ex*=factor;}
 if(code==='AL')ded+=federal; // Alabama permits a federal income tax deduction; simplified for wage-only returns.
 return positive(lowerBracketTax(positive(wages-ded-ex),brackets)-credit);
}
function statePayroll(code,gross,year){return (taxData.payroll[year][code]||[]).reduce((a,[rate,cap])=>a+Math.min(gross,cap??gross)*rate,0)}
function locationEstimate({gross,ded,pretax=0,status,residence,office,arrangement,onsite=.4,sdi='auto',year=2026,local='none',localOverride=0,payrollOverride=null}){
 year=Number(year);
 const fds=taxData.federal[year],f=fds?.[status==='survivor'?'joint':status];
 if(!salaryStates[residence]||!salaryStates[office]||!f)throw Error('Select a tax year, filing status and both states.');
 if(!Number.isFinite(gross)||gross<=0||gross>500000)throw Error('Automatic estimates support annual wages up to $500,000. Use manual comparison for other cases.');
 if(!Number.isFinite(ded)||ded<0||!Number.isFinite(pretax)||pretax<0||pretax>ded)throw Error('Pre-tax deductions must be between zero and your total annual deductions.');
 const wages=gross-pretax,warnings=[];
 const federal=progressive(positive(wages-f.ded),f.limits,[.1,.12,.22,.24,.32,.35,.37]);
 const ss=Math.min(gross,fds.cap)*.062,medicare=gross*.0145+positive(gross-(status==='joint'?250000:status==='separate'?125000:200000))*.009;
 const different=residence!==office,outside=!different||arrangement==='remote'?0:arrangement==='onsite'?1:onsite;
 if(!Number.isFinite(outside)||outside<0||outside>1)throw Error('Invalid workday distribution.');
 if(different&&arrangement!=='onsite'&&convenienceStates.has(office))warnings.push('Employer-state remote-work sourcing rules may tax days worked at home; the estimate uses physical workdays only. Verify or use manual amounts.');
 const residentTax=stateTax(residence,residence==='PA'?gross:wages,status,year,federal,f);
 let nonresident=0,credit=0;
 if(outside>0){
  if(office==='DC')warnings.push('D.C. generally does not tax nonresident wages.');
  else if(reciprocity(residence,office))warnings.push('Reciprocal wage-tax agreement modeled: residence state only. Eligibility and paperwork may vary.');
  else{
   nonresident=stateTax(office,office==='PA'?gross:wages,status,year,federal,f)*outside;
   credit=Math.min(residentTax*outside,nonresident);
   if(nonresident>0&&residentTax>0)warnings.push('Interstate credit estimated using allocated residence and work-state tax; actual credit, allocations and filing rules may differ.');
  }
 }
 const state=residentTax+nonresident-credit;
 if(pretax>0&&(residence==='PA'||(outside>0&&office==='PA')))warnings.push('PA wage income generally includes employee retirement deferrals; gross wages used for the PA estimate. Other pre-tax benefit treatment may differ.');
 const physicalState=outside===1?office:residence;
 let payroll=statePayroll(physicalState,gross,year);
 if(outside>0&&outside<1){payroll=statePayroll(residence,gross,year)*(1-outside)+statePayroll(office,gross,year)*outside;if(taxData.payroll[year][residence]||taxData.payroll[year][office])warnings.push('Mixed-state payroll coverage is approximated by workday share; actual coverage follows program localization rules. Optional override available.')}
 if(sdi==='yes'||sdi==='no'){const caShare=(residence==='CA'?1-outside:0)+(office==='CA'?outside:0);payroll=positive(payroll-statePayroll('CA',gross,year)*caShare)+(sdi==='yes'?statePayroll('CA',gross,year):0)}
 if(payrollOverride!==null){if(!Number.isFinite(payrollOverride)||payrollOverride<0)throw Error('Enter a valid annual payroll tax override.');payroll=payrollOverride;}
 let localTax=0;
 if(local==='nyc'&&residence==='NY'){
  const joint=['joint','survivor'].includes(status),head=status==='head',dedNY=joint?16050:head?11200:8000;
  const limits=joint?[21600,45000,90000]:head?[14400,30000,60000]:[12000,25000,50000];
  localTax=progressive(positive(wages-dedNY),limits,[.03078,.03762,.03819,.03876]);
  warnings.push('NYC resident tax estimate excludes city credits and special rules.');
 }else if(local==='manual'){if(!Number.isFinite(localOverride)||localOverride<0)throw Error('Enter a valid annual local tax amount.');localTax=localOverride;}
 else if(localStates.has(residence)||localStates.has(office))warnings.push('City or county wage taxes may apply; none included. Choose an optional local tax setting.');
 if(complexStates.has(residence)||(outside>0&&complexStates.has(office)))warnings.push('State-specific exemptions, deduction phaseouts, recapture, credits and special tax bases are simplified; verify your actual liability.');
 if(['head','separate','survivor'].includes(status))warnings.push('Federal filing status is modeled directly; state schedules use the closest single or joint schedule except where explicitly modeled.');
 if(taxData.payroll[year][physicalState]&&payrollOverride===null)warnings.push('State payroll assumes typical covered employment and employee-paid program contributions; employer size, exemptions and plans may alter withholding.');
 const tax=federal+ss+medicare+state+payroll+localTax,net=gross-tax-ded;
 if(net<0)throw Error('Estimated taxes plus deductions exceed gross pay. Check your inputs.');
 return {year,gross,ded,federal,ss,medicare,state,payroll,local:localTax,tax,net,rpp:salaryStates[residence].rpp,residentTax,nonresident,credit,warnings};
}
if(typeof module!=='undefined')module.exports={locationEstimate,progressive,stateTax,lowerBracketTax,reciprocity,statePayroll};
if(typeof document!=='undefined')(()=>{
 const panel=$('auto-panel'),manual=$('manual-panel'),ids=['a','b'];let lastKey='';
 function tab(auto){panel.hidden=!auto;manual.hidden=auto;$('auto-tab').setAttribute('aria-pressed',auto);$('manual-tab').setAttribute('aria-pressed',!auto);comparisonExport.setMode(auto?'auto':'manual')}
 $('auto-tab').onclick=()=>tab(true);$('manual-tab').onclick=()=>tab(false);
 const opts=Object.entries(salaryStates).map(([k,v])=>'<option value="'+k+'">'+v.name+'</option>').join('');
 for(const id of ids){
  $('state-'+id).innerHTML=opts;$('office-'+id).innerHTML=opts;
  $('state-'+id).addEventListener('change',()=>{$('office-'+id).value=$('state-'+id).value;refresh()});
 }
 const signed=n=>(n<-.005?'−':n>.005?'+':'')+money(Math.abs(n));
 const fmt=(v,g)=>$('auto-unit').value==='rate'?percent(v/g*100):money(v);
 const htmlBar=x=>[x.tax,x.ded,x.net].map((v,i)=>'<i style="width:'+v/x.gross*100+'%;background:'+colors[i]+'"></i>').join('');
 function data(id){
  const residence=$('state-'+id).value,office=$('office-'+id).value,arrangement=$('work-'+id).value;
  $('hybrid-'+id).hidden=arrangement!=='hybrid'||residence===office;
  $('nyc-option-'+id).disabled=residence!=='NY';if(residence!=='NY'&&$('local-'+id).value==='nyc')$('local-'+id).value='none';
  $('local-wrap-'+id).hidden=$('local-'+id).value!=='manual';
  return {gross:current.gross,ded:current.ded,pretax:$('auto-pretax').value===''?0:Number($('auto-pretax').value),status:$('auto-filing').value,residence,office,arrangement,onsite:Number($('days-'+id).value),sdi:$('sdi-'+id).value,year:Number($('auto-year').value),local:$('local-'+id).value,localOverride:Number($('local-amount-'+id).value),payrollOverride:$('payroll-override-'+id).value===''?null:Number($('payroll-override-'+id).value)};
 }
 function refresh(){
  if(!current)return;
  $('auto-error').hidden=true;$('auto-results').hidden=true;
  const cfgA=data('a'),cfgB=data('b');
  try{
   const a=locationEstimate(cfgA),b=locationEstimate(cfgB),g=a.gross;
   const aName=salaryStates[cfgA.residence].name,bName=salaryStates[cfgB.residence].name;
   $('auto-results').hidden=false;
   for(const [id,x,name] of [['a',a,aName],['b',b,bName]]){
    $('auto-name-'+id).textContent=name;$('auto-net-'+id).textContent=money(x.net);$('auto-bar-'+id).innerHTML=htmlBar(x);$('auto-share-'+id).textContent=percent(x.net/g*100)+' of gross pay';
   }
   $('auto-delta').textContent=signed(b.net-a.net);$('auto-delta').classList.toggle('loss',b.net<a.net);
   $('auto-month').textContent=signed((b.net-a.net)/12);$('auto-check').textContent=signed((b.net-a.net)/factor($('paycheck').value,schedule()));
   const rows=[['Federal income tax','federal'],['Social Security','ss'],['Medicare (incl. additional)','medicare'],['State income tax','state'],['State payroll programs','payroll'],['Local income tax','local'],['Total estimated taxes','tax'],['Other deductions','ded'],['Take-home pay','net']];
   $('auto-table').innerHTML=rows.map(([label,k])=>'<tr class="'+(k==='net'?'net':k==='tax'?'tax':'')+'"><th scope="row">'+label+'</th><td>'+fmt(a[k],g)+'</td><td>'+fmt(b[k],g)+'</td></tr>').join('');
   $('auto-th-a').textContent=aName;$('auto-th-b').textContent=bName;
   const equiv=b.net*a.rpp/b.rpp,delta=equiv-a.net;
   $('rpp-a').textContent=a.rpp.toFixed(1);$('rpp-b').textContent=b.rpp.toFixed(1);$('rpp-name-a').textContent=aName;$('rpp-name-b').textContent=bName;
   $('rpp-equivalent').textContent=money(equiv);$('rpp-delta').textContent=signed(delta);$('rpp-delta').classList.toggle('loss',delta<0);
   $('rpp-note').textContent='Alternative annual take-home expressed in '+aName+' average prices. Difference compared with your estimated current take-home.';
   const warnings=[...new Set([...a.warnings.map(w=>aName+': '+w),...b.warnings.map(w=>bName+': '+w)])];
   $('auto-warning').hidden=warnings.length===0;$('auto-warning').replaceChildren(...warnings.map(w=>{const p=document.createElement('p');p.textContent=w;return p}));$('auto-pretax').max=current.ded.toFixed(2);
   const describe=c=>({office:salaryStates[c.office].name,work:c.arrangement==='remote'?'Fully remote':c.arrangement==='onsite'?'On-site':'Hybrid'+(c.residence===c.office?'':' ('+Math.round(c.onsite*100)+'% at office)'),sdi:c.payrollOverride!==null?'Manual override':c.sdi==='auto'?'Typical coverage':c.sdi==='yes'?'CA SDI covered':'CA SDI excluded'});
   comparisonExport.set('auto',{mode:'auto',a,b,aName,bName,unit:$('auto-unit').value,filing:$('auto-filing').selectedOptions[0].text,pretax:cfgA.pretax,year:a.year,warnings,configA:describe(cfgA),configB:describe(cfgB)});
  }catch(e){comparisonExport.set('auto',null);$('auto-error').textContent=e.message;$('auto-error').hidden=false}
 }
 $('auto-panel').addEventListener('change',refresh);$('auto-pretax').addEventListener('input',refresh);for(const id of ids){$('local-amount-'+id).addEventListener('input',refresh);$('payroll-override-'+id).addEventListener('input',refresh)}
 function initialize(){
  if(!current)return;const nextKey=comparisonExport.key();
  if(lastKey!==nextKey){lastKey=nextKey;tab(true);
  $('auto-deductions').textContent=money(current.ded);$('auto-pretax').value='0';$('auto-filing').value='single';$('auto-unit').value='amount';$('auto-year').value='2026';
  $('state-a').value='CA';$('office-a').value='CA';$('work-a').value='onsite';$('state-b').value='NV';$('office-b').value='NV';$('work-b').value='remote';
  for(const id of ids){$('days-'+id).value='.4';$('sdi-'+id).value='auto';$('local-'+id).value='none';$('local-amount-'+id).value='';$('payroll-override-'+id).value=''}}
  refresh();comparisonExport.sync();
 }
 window.salaryEstimateInitialize=initialize;
 window.salaryEstimateAuto=()=>tab(true);
 $('compare-open').addEventListener('click',initialize);
})();
