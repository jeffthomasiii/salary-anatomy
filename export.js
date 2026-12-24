'use strict';
/** Generate a vector PDF with an optional comparison page without a print dialog or an external service. */
function createSalaryPDF(data,s,checks,scenarioName='Your salary',comparison=null){
 const W=612,H=792, commands=[];
 const C={ink:'#142720',muted:'#53675e',line:'#d8e3dd',paper:'#ffffff',soft:'#f1f6f3',dark:'#142820',light:'#e9f5ef',tax:'#e49b50',ded:'#a68bda',net:'#38bd9a',taxText:'#92510f',dedText:'#6644a3',netText:'#087c60'};
 const palette=[C.tax,C.ded,C.net],typePalette=[C.taxText,C.dedText,C.netText],labels=['Taxes','Deductions','Take-home'];
 const n=(v,d=1)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:d}).format(v);
 const cash=(v)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:2}).format(v===0?0:v);
 const pct=v=>v.toFixed(2)+'%';
 const fmt=v=>Number(v.toFixed(3)).toString();
 const rgb=h=>[1,3,5].map(i=>fmt(parseInt(h.slice(i,i+2),16)/255)).join(' ');
 const esc=t=>String(t).replace(/[^\x20-\x7e]/g,'-').replace(/[\\()]/g,'\\$&');
 const row=(x,y,w,h,c)=>{if(w<=0||h<=0)return;commands.push(rgb(c)+' rg '+[x,H-y-h,w,h].map(fmt).join(' ')+' re f')};
 function line(x1,y1,x2,y2,c=C.line,w=.7){commands.push(rgb(c)+' RG '+fmt(w)+' w '+fmt(x1)+' '+fmt(H-y1)+' m '+fmt(x2)+' '+fmt(H-y2)+' l S')}
 const widths={' ':278,'.':278,',':278,':':278,'i':222,'l':222,'I':278,'t':278,'f':278,'r':333,'m':833,'w':722,'M':833,'W':944,'j':222,'1':556,'$':556,'%':889,'-':333,'/':278};
 const width=(t,z,b=false)=>[...String(t)].reduce((a,ch)=>a+(widths[ch]||(/[0-9]/.test(ch)?556:/[A-Z]/.test(ch)?680:520)),0)*z/1000*(b?1.04:1);
 function text(t,x,y,z=10,c=C.ink,b=false,align='left',max=Infinity){
   const measured=width(t,z,b);if(measured>max)z*=max/measured;
   const tw=width(t,z,b);if(align==='right')x-=tw;if(align==='center')x-=tw/2;
   commands.push('BT /'+(b?'F2':'F1')+' '+fmt(z)+' Tf '+rgb(c)+' rg 1 0 0 1 '+fmt(x)+' '+fmt(H-y)+' Tm ('+esc(t)+') Tj ET');
 }
 function ring(cx,cy,outer,inner,a,b,c){
  if(b<=a)return;const steps=Math.max(2,Math.ceil((b-a)*2.4));let points=[];
  for(let i=0;i<=steps;i++){let theta=(a+(b-a)*i/steps)*Math.PI*2/100-Math.PI/2;points.push([cx+outer*Math.cos(theta),cy+outer*Math.sin(theta)])}
  for(let i=steps;i>=0;i--){let theta=(a+(b-a)*i/steps)*Math.PI*2/100-Math.PI/2;points.push([cx+inner*Math.cos(theta),cy+inner*Math.sin(theta)])}
  commands.push(rgb(c)+' rg '+points.map(([x,y],i)=>fmt(x)+' '+fmt(H-y)+(i?' l':' m')).join(' ')+' h f');
 }
 const {gross,tax,ded,net,shares}=data,vals=[tax,ded,net],hours=s.hours*s.weeks,days=s.days*s.weeks,dh=s.hours/s.days;
 const stops=[0,Math.min(100,shares[0]),Math.min(100,shares[0]+shares[1]),100];
 function slice(x,y,w,h,a,b){for(let j=0;j<3;j++){let lo=Math.max(a,stops[j]),hi=Math.min(b,stops[j+1]);if(hi>lo)row(x+(lo-a)/(b-a)*w,y,(hi-lo)/(b-a)*w,h,palette[j])}}
 function time(v){let m=Math.round(v);return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'}
 row(0,0,W,H,C.paper);row(0,0,W,7,C.net);
 // Header and annual summary.
 ring(40,31,12,7,0,27,C.tax);ring(40,31,12,7,27,39,C.ded);ring(40,31,12,7,39,100,C.net);
 text('SALARY ANATOMY',60,35,13,C.ink,true);text(scenarioName.replace(' · ',' - ')+'  |  USD',584,35,10,C.muted,false,'right',300);
 text('Where your pay goes.',28,68,23,C.ink,true);text('A visual breakdown of income, withholding and take-home pay.',28,85,10,C.muted);
 row(28,99,556,205,C.dark);
 text('ANNUAL GROSS COMPENSATION',44,121,9,'#bbd1c5',true);
 text(cash(gross),44,150,27,C.paper,true,'left',250);text(checks+' paychecks per year',44,166,10,'#bbd1c5');
 const cx=143,cy=233;for(let i=0;i<3;i++)ring(cx,cy,60,45,stops[i],stops[i+1],palette[i]);
 text('TAKE-HOME',cx,211,9,'#b9ccc2',true,'center');
 text(cash(net),cx,230,16,C.paper,true,'center',94);text(pct(shares[2]),cx,250,17,C.net,true,'center');
 for(let i=0;i<3;i++){let y=130+i*54;row(290,y-9,7,7,palette[i]);text(labels[i],305,y,12,C.paper,true);text(pct(shares[i])+' of gross income',305,y+16,10,'#b9ccc2');text(cash(vals[i]),568,y+4,17,palette[i],true,'right',132);if(i!==2)line(290,y+30,568,y+30,'#355047')}
 // Withholding totals and assumptions.
 row(28,314,556,53,C.dark);text('ANNUAL TAXES + DEDUCTIONS',40,329,8,'#bbd1c5',true);text(cash(tax+ded),40,351,20,C.paper,true,'left',180);text(pct(shares[0]+shares[1])+' of gross',219,351,10,'#bbd1c5');
 line(335,322,335,359,'#355047');text(n((tax+ded)/gross*hours)+' hrs',394,340,15,C.paper,true,'center',100);text('Equivalent work hours',394,354,8,'#bbd1c5',false,'center');
 line(454,322,454,359,'#355047');text(n((tax+ded)/gross*days)+' days',516,340,15,C.paper,true,'center',108);text('Equivalent workdays',516,354,8,'#bbd1c5',false,'center');
 // Waffle & time blocks.
 const vy=377;row(28,vy,269,132,C.soft);row(307,vy,277,132,C.soft);
 text('For every $100 earned',40,395,13,C.ink,true);text('Each tile equals $1',40,408,9,C.muted);
 for(let i=0;i<100;i++)slice(40+(i%20)*12,417+Math.floor(i/20)*9,9.4,7, i,i+1);
 const x1=[78,159,240];for(let i=0;i<3;i++){text(cash(shares[i]),x1[i],479,12,typePalette[i],true,'center');text(labels[i],x1[i],494,9,C.muted,false,'center')}
 text('Where your workday goes',319,395,13,C.ink,true);text(n(dh,2)+' hours of work, monetary equivalent',319,408,9,C.muted);
 const cnt=Math.ceil(dh),piece=253/dh;
 for(let i=0;i<cnt;i++){let next=Math.min(i+1,dh);slice(319+i*piece,424,Math.max(.4,(next-i)*piece-2),27,i/dh*100,next/dh*100);if(cnt<=10||i===0||i===cnt-1)text(n(next,1)+'h',319+(i+(next-i)/2)*piece,420,8,C.muted,false,'center')}
 const x2=[357,445,533];for(let i=0;i<3;i++){text(time(dh*60*shares[i]/100),x2[i],469,11,typePalette[i],true,'center');text(labels[i],x2[i],481,9,C.muted,false,'center');text(cash(vals[i]/days),x2[i],495,9,typePalette[i],true,'center',77)}
 // Seven income scales.
 text('Income at every scale',28,535,15,C.ink,true);
 text('Gross',245,554,9,C.muted,true,'right');text('Taxes',355,554,9,C.taxText,true,'right');text('Deductions',465,554,9,C.dedText,true,'right');text('Take-home',580,554,9,C.netText,true,'right');
 const scales=[['Annual',1],['Quarterly',4],['Monthly',12],['Per paycheck',checks],['Weekly',52],['Daily',days],['Hourly',hours]];
 scales.forEach(([label,div],i)=>{const y=571+i*25;if(i%2===0)row(28,y-13,556,24,C.soft);text(label,36,y,10,C.ink,true);[gross,tax,ded,net].forEach((v,j)=>text(cash(v/div),[245,355,465,580][j],y,10,j?typePalette[j-1]:C.ink,true,'right',104));slice(36,y+5,548,3,0,100)});
 text('Calculation basis: '+checks+' paychecks; 52 calendar weeks; '+n(days)+' workdays; '+n(hours)+' work hours; '+n(dh,2)+' hours/day.',28,760,8,C.muted,false,'left',556);
 text('Illustrative amounts only. Withholding and deductions vary by person, work/residence location and payroll elections.',28,772,8,C.muted,false,'left',556);
 text('Not a tax calculation or final tax liability estimate. Values are independently rounded. Treat salary information as private.',28,783,8,C.muted,false,'left',556);
 const stream=commands.join('\n')+'\n';
 let comparisonStream=null;
 if(comparison){
  commands.length=0;
  const {mode,a,b,aName,bName,unit,configA,configB}=comparison,auto=mode==='auto',delta=b.net-a.net;
  const signed=v=>(v>0?'+':v<0?'-':'')+cash(Math.abs(v));
  const tint=v=>v<0?C.taxText:C.netText;
  const val=v=>unit==='rate'?pct(v/gross*100):cash(v);
  row(0,0,W,H,C.paper);row(0,0,W,7,C.net);
  ring(40,31,12,7,0,27,C.tax);ring(40,31,12,7,27,39,C.ded);ring(40,31,12,7,39,100,C.net);
  text('SALARY ANATOMY',60,35,13,C.ink,true);text('LOCATION COMPARISON  |  USD',584,35,10,C.muted,false,'right');
  text('Compare locations',28,68,23,C.ink,true);
  text(auto?(comparison.year||2026)+' estimated annual tax liability - not actual payroll withholding.':'Actual entered withholding vs. a user-entered alternative estimate.',28,85,10,C.muted);
  row(28,98,556,44,C.soft);text('SAME ANNUAL GROSS PAY',40,115,9,C.muted,true);text(cash(gross),572,128,23,C.ink,true,'right',225);
  if(auto)text('Filing: '+comparison.filing+' | Income-tax pre-tax deductions: '+cash(comparison.pretax),40,133,9,C.muted,false,'left',315);
  function card(x,name,d,cfg,label){
   row(x,152,269,135,C.dark);
   text(label,x+12,169,8,'#bbd1c5',true);text(name,x+12,188,16,C.paper,true,'left',245);
   if(auto){text('Office: '+cfg.office+' | '+cfg.work,x+12,203,9,'#bbd1c5',false,'left',245);text('State payroll: '+cfg.sdi,x+12,215,8,'#bbd1c5');}
   text(cash(d.net),x+12,239,22,C.net,true,'left',145);text(pct(d.net/gross*100)+' of gross',x+257,239,9,'#bbd1c5',false,'right');
   let off=x+12;[d.tax,d.ded,d.net].forEach((v,i)=>{const w=245*v/gross;row(off,248,w,10,palette[i]);off+=w});
   text(cash(d.tax)+' taxes',x+12,274,9,C.tax,true,'left',119);text(cash(d.ded)+' deductions',x+257,274,9,C.ded,true,'right',119);
  }
  card(28,aName,a,configA,'CURRENT LOCATION');card(315,bName,b,configB,'ALTERNATIVE LOCATION');
  row(28,297,556,66,C.soft);text('CHANGE IN TAKE-HOME PAY',40,314,9,C.muted,true);
  [['Per year',delta],['Per month',delta/12],['Per paycheck',delta/checks]].forEach(([l,v],i)=>{const x=[40,224,410][i];text(signed(v),x,338,17,tint(v),true,'left',160);text(l,x,352,9,C.muted)});
  text('Annual tax and pay breakdown',28,385,15,C.ink,true);text(unit==='rate'?'Share of gross pay':'Annual amounts (USD)',576,385,9,C.muted,false,'right');
  text('Category',36,404,9,C.muted,true);text(aName,370,404,9,C.muted,true,'right',155);text(bName,576,404,9,C.muted,true,'right',190);
  const rr=auto?[['Federal income tax','federal'],['Social Security','ss'],['Medicare (incl. additional)','medicare'],['State income tax','state'],['State payroll programs','payroll'],['Local income tax','local'],['Total estimated taxes','tax'],['Other deductions','ded'],['Take-home pay','net']]:[['Total taxes / withholding','tax'],['Other deductions','ded'],['Take-home pay','net']];
  rr.forEach(([l,k],i)=>{const y=423+i*17;if(i%2===0)row(28,y-12,556,17,C.soft);const t=k==='net'?C.netText:k==='tax'?C.taxText:C.ink;text(l,36,y,10,t,true,'left',215);text(val(a[k]??0),370,y,10,t,true,'right',150);text(val(b[k]??0),576,y,10,t,true,'right',190)});
  if(auto){
   const equiv=b.net*a.rpp/b.rpp,change=equiv-a.net;
   row(28,574,556,110,C.soft);text('Purchasing power after taxes',40,594,15,C.ink,true);
   text('2025 BEA price index (U.S. = 100): '+aName+' '+n(a.rpp)+'  |  '+bName+' '+n(b.rpp),40,610,9,C.muted,false,'left',530);
   text(cash(equiv),40,638,20,C.ink,true,'left',248);text(signed(change),322,638,20,tint(change),true,'left',249);
   text('Alternative pay at current-location prices',40,652,9,C.muted,false,'left',265);text('Change in purchasing power',322,652,9,C.muted);
   text('State averages, not a personal budget or city-level estimate; sales/property taxes not separately modeled.',40,673,8,C.muted,false,'left',530);
   text('Assumptions: one W-2 wage income, full-year residency, standard deductions, no other income or dependents.',28,700,8,C.muted,false,'left',556);
   text('State exemptions, credits, phaseouts and special tax bases simplified. Income-tax pre-tax amount does not reduce FICA.',28,712,8,C.muted,false,'left',556);
   text('Workday-share allocation, reciprocal agreements and simplified interstate credits. Verify remote tax and payroll rules.',28,724,8,C.muted,false,'left',556);
   if(comparison.warnings?.length)text('See location-specific notices in the application: local taxes, cross-state sourcing, credits or payroll may differ.',28,736,8,C.taxText,true,'left',556);
   text('Sources: IRS, Tax Foundation state schedules, EY payroll guides, state agencies, and BEA 2025 RPP.',28,750,8,C.muted,false,'left',556);
   text('Dataset 2026-12-24  |  irs.gov  |  taxfoundation.org  |  taxnews.ey.com  |  bea.gov',28,762,8,C.muted,false,'left',556);
  }else{
   row(28,493,556,91,C.soft);text('Manual comparison assumptions',40,514,14,C.ink,true);
   text('Location names are labels; no jurisdiction tax rates or cost-of-living indices are applied.',40,534,10,C.muted,false,'left',530);
   text('Alternative taxes and deductions are user-entered estimates. Actual withholding may differ from final tax liability.',40,550,9,C.muted,false,'left',530);
   text('Verify federal, state, local and payroll taxes, especially for remote or hybrid work.',40,566,9,C.muted,false,'left',530);
   text('Take-home income at every scale',28,610,15,C.ink,true);
   text('Current',370,629,9,C.muted,true,'right');text('Alternative',576,629,9,C.muted,true,'right');
   [['Annual',1],['Monthly',12],['Per paycheck',checks],['Weekly',52],['Hourly',hours]].forEach(([l,d],i)=>{const y=647+i*20;if(i%2===0)row(28,y-13,556,20,C.soft);text(l,36,y,10,C.ink,true);text(cash(a.net/d),370,y,10,C.netText,true,'right');text(cash(b.net/d),576,y,10,C.netText,true,'right')});
  }
  text('Educational estimate only; not tax advice. Values independently rounded. Treat salary information as private.',28,783,8,C.muted,false,'left',556);
  comparisonStream=commands.join('\n')+'\n';
 }
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R'+(comparisonStream?' 8 0 R':'')+'] /Count '+(comparisonStream?2:1)+' >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream','<< /Title (Salary Anatomy - Income Breakdown) /Creator (Salary Anatomy) >>'];
 if(comparisonStream)objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 9 0 R >>','<< /Length '+comparisonStream.length+' >>\nstream\n'+comparisonStream+'endstream');
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const start=pdf.length;
 pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R /Info 7 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
 return new Uint8Array([...pdf].map(ch=>ch.charCodeAt(0)));
}
if(typeof module!=='undefined')module.exports={createSalaryPDF};
const comparisonExport=typeof document==='undefined'?null:(()=>{
 const snapshots={auto:null,manual:null};let mode='auto',bound='';
 const key=()=>current?JSON.stringify([current.gross,current.tax,current.ded,current.net,factor($('paycheck').value,schedule())]):'';
 function selected(){return $('include-compare').checked&&bound===key()?snapshots[mode]:null}
 function sync(){
  const valid=!!(bound&&bound===key()&&snapshots[mode]),cb=$('include-compare');
  cb.disabled=!valid;if(!valid)cb.checked=false;
  $('compare-export-status').textContent=!valid?'Choose a valid comparison to include a second page.':cb.checked?'Two pages: salary infographic and the selected location comparison.':'One page: salary infographic only.';
  const label=cb.checked?'Download PDF + comparison':'Download PDF';
  $('print').textContent=label;$('compare-download').textContent=label;
 }
 function set(m,report){const k=key();if(k!==bound){snapshots.auto=snapshots.manual=null;$('include-compare').checked=false;bound=k}snapshots[m]=report;sync()}
 function setMode(m){mode=m;sync()}
 $('include-compare').addEventListener('change',sync);
 document.addEventListener('input',e=>{if(!$('compare-dialog').contains(e.target))sync()});
 document.addEventListener('change',e=>{if(!$('compare-dialog').contains(e.target))sync()});
 document.addEventListener('click',e=>{if(!$('compare-dialog').contains(e.target))sync()});
 return {key,set,setMode,sync,selected};
})();
if(typeof document!=='undefined'){
 let noticeTimer;
 function reportFile(){const comparison=comparisonExport.selected();return {comparison,bytes:createSalaryPDF(current,schedule(),factor($('paycheck').value,schedule()),$('scenario-label').textContent,comparison),name:comparison?'salary-anatomy-with-location-comparison.pdf':'salary-anatomy-breakdown.pdf'}}
 function androidReport(file,share){if(!window.SalaryAndroid)return false;let chunk='';for(let i=0;i<file.bytes.length;i++)chunk+=String.fromCharCode(file.bytes[i]);window.SalaryAndroid.report(file.name,btoa(chunk),share);return true}
 window.shareSalaryReport=async function(){if(!current)return;try{const f=reportFile();if(androidReport(f,true))return;const file=new File([f.bytes],f.name,{type:'application/pdf'});if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Salary Anatomy'});return}download()}catch(e){if(e.name!=='AbortError')download()}};
 function download(){
  if(!current)return;
  let url;
  try{
   const file=reportFile(),{comparison,bytes}=file;
   if(androidReport(file,false))return;
   url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
   $('download-status').textContent=comparison?'Your two-page infographic and location comparison PDF is ready.':'Your infographic PDF is ready. Check your downloads.';$('download-status').hidden=false;
   if($('compare-dialog').open)$('compare-export-status').textContent=comparison?'Two-page PDF ready. Check your downloads.':'One-page PDF ready. Check your downloads.';
  }catch(e){$('download-status').textContent='PDF creation failed. Please check your figures and try again.';$('download-status').hidden=false;$('compare-export-status').textContent='PDF creation failed. Check your figures and try again.';console.error(e)}
  finally{if(url)setTimeout(()=>URL.revokeObjectURL(url),60000);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('download-status').hidden=true},6500)}
 }
 window.downloadSalaryReport=download;$('print').addEventListener('click',download);$('compare-download').addEventListener('click',download);
}
