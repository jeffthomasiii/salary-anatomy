'use strict';
function compareLocation(base,taxValue,taxType,same,dedValue,checks){
 if(!base||!Number.isFinite(base.gross)||base.gross<=0)throw Error('Enter a valid salary breakdown first.');
 if(!Number.isFinite(taxValue)||taxValue<0)throw Error('Enter a nonnegative estimate of total payroll tax withholding.');
 if(taxType==='rate'&&taxValue>100)throw Error('Tax withholding percentage cannot exceed 100%.');
 const tax=taxType==='rate'?base.gross*taxValue/100:taxValue;
 const ded=same?base.ded:dedValue;
 if(!Number.isFinite(ded)||ded<0)throw Error('Enter a nonnegative amount for other deductions.');
 if(tax+ded>base.gross+0.000001)throw Error('Alternative taxes and deductions cannot exceed gross pay.');
 const net=Math.max(0,base.gross-tax-ded);
 return {gross:base.gross,tax,ded,net,shares:[tax/base.gross*100,ded/base.gross*100,net/base.gross*100],annualDelta:net-base.net,monthlyDelta:(net-base.net)/12,paycheckDelta:(net-base.net)/checks};
}
if(typeof document!=='undefined'){
(()=>{
 const dlg=$('compare-dialog');let base=null,checks=24,lastTaxType='amount',lastKey='';
 const signed=v=>(Math.abs(v)<.005?'':v>0?'+':'−')+money(Math.abs(v));
 const bars=(el,shares)=>{el.innerHTML=shares.map((p,i)=>'<i style="width:'+Math.max(0,p)+'%;background:'+colors[i]+'"></i>').join('')};
 function refresh(){
  const same=$('same-ded').checked;const type=$('alt-tax-type').value;
  $('alt-ded-wrap').hidden=same;$('alt-unit').textContent=type==='rate'?'% of gross':'USD / yr';
  $('alt-tax').max=type==='rate'?100:base.gross;
  $('compare-error').hidden=true;
  if($('alt-tax').value===''||(!same&&$('alt-ded').value==='')){blank();return}
  try{
   const alt=compareLocation(base,+$('alt-tax').value,type,same,+$('alt-ded').value,checks);
   $('alt-net').textContent=money(alt.net);bars($('alt-bar'),alt.shares);$('alt-rate').textContent=percent(alt.shares[2])+' of gross pay';
   $('compare-result').hidden=false;
   for(const [id,v] of [['delta-annual',alt.annualDelta],['delta-monthly',alt.monthlyDelta],['delta-paycheck',alt.paycheckDelta]]){$(id).textContent=signed(v);$(id).classList.toggle('loss',v<-.005)}
   const from=$('location-current').value.trim()||'Current location',to=$('location-alt').value.trim()||'Alternative location';
   $('compare-result-title').textContent=to+' vs. '+from;
   $('compare-summary').textContent='Estimated annual withholding: '+money(alt.tax)+' vs. '+money(base.tax)+'. Other deductions: '+money(alt.ded)+' vs. '+money(base.ded)+'.';
   comparisonExport.set('manual',{mode:'manual',a:base,b:alt,aName:from,bName:to,unit:type==='rate'?'rate':'amount'});
  }catch(e){blank();$('compare-error').textContent=e.message;$('compare-error').hidden=false}
 }
 function blank(){comparisonExport.set('manual',null);$('alt-net').textContent='—';$('alt-bar').innerHTML='';$('alt-rate').textContent='Enter a valid estimate to compare';$('compare-result').hidden=true}
 function initialize(openDialog=true){
  if(!current)return;
  base={...current,shares:[...current.shares]};checks=factor($('paycheck').value,schedule());
  $('compare-gross').textContent=money(base.gross);$('base-tax').textContent=money(base.tax);$('base-ded').textContent=money(base.ded);$('base-net').textContent=money(base.net);$('base-rate').textContent=percent(base.shares[2])+' of gross pay';bars($('base-bar'),base.shares);
  const nextKey=comparisonExport.key();
  if(lastKey!==nextKey){lastKey=nextKey;
  $('location-current').value=scenario==='reference'?'California':'';
  $('location-alt').value='';$('alt-tax-type').value=lastTaxType='amount';$('alt-tax').value='';$('same-ded').checked=true;$('alt-ded').value=base.ded.toFixed(2);}
  refresh();if(openDialog&&!dlg.open)dlg.showModal();
 }
 window.salaryCompareInitialize=()=>initialize(false);
 $('compare-open').addEventListener('click',()=>initialize());
 $('compare-close').addEventListener('click',()=>dlg.close());
 $('alt-tax-type').addEventListener('change',()=>{const next=$('alt-tax-type').value;
  if($('alt-tax').value!==''){const prior=+$('alt-tax').value;$('alt-tax').value=(next==='rate'?prior/base.gross*100:prior*base.gross/100).toFixed(2)}lastTaxType=next;refresh()});
 ['location-current','location-alt','alt-tax','alt-ded'].forEach(id=>$(id).addEventListener('input',refresh));
 $('same-ded').addEventListener('change',refresh);
 $('compare-example').addEventListener('click',()=>{$('alt-tax-type').value=lastTaxType='rate';$('alt-tax').value=Math.max(0,base.shares[0]-5).toFixed(2);$('same-ded').checked=true;$('location-alt').value='Hypothetical alternative';refresh()});
})();
}
