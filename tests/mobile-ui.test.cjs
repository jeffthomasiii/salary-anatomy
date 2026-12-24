const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true});
 try{
  fs.mkdirSync(path.join(root,'test-output'),{recursive:true});
  const errors=[];
  async function setup(viewport,mobile,native=false){
   const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
   if(native)await p.addInitScript(()=>{window.nativeTheme=null;window.SalaryAndroid={setAppearance:v=>window.nativeTheme=v,report:()=>{}}});
   p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.locator('#terms-check').check();await p.locator('#terms-continue').click();await p.locator('#tour-skip').click();return p;
  }
  const p=await setup({width:393,height:852},true);
  const shot=async n=>p.screenshot({path:path.join(root,'test-output',n+'.png')});
  const checkWidth=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
  assert.equal(await p.locator('[data-page=build]').getAttribute('aria-current'),'page');await checkWidth();assert(!await p.locator('#example-disclosure').evaluate(e=>e.open));assert.equal(await p.locator('.desktop-editor-divider:visible').count(),0);await shot('01-build');
  await p.locator('#mobile-build-view').click();assert.equal(await p.locator('#annual-gross').textContent(),'$130,055.04');await checkWidth();await shot('02-overview');
  await p.locator('[data-breakdown=workday]').click();assert.equal(await p.locator('#waffle .tile').count(),100);for(const k of ['tax','ded','net'])assert(await p.locator('#waffle [data-kind='+k+']').count()>0);assert.equal(await p.locator('#workday .hour').count(),8);await checkWidth();await shot('03-workday');
  await p.locator('[data-breakdown=scales]').click();await p.locator('[data-period=monthly]').click();assert.equal(await p.locator('#mobile-period-gross').textContent(),'$10,837.92');await checkWidth();await shot('04-scales');
  await p.locator('[data-page=compare]').click();assert.equal(await p.locator('#mobile-state-a option').count(),51);assert.equal(await p.locator('#mobile-net-a').textContent(),'$76,240.97');assert.equal(await p.locator('#mobile-net-b').textContent(),'$85,637.66');await checkWidth();await shot('05-compare');
  // Native select input and change can be delivered in separate tasks; retain selection between them.
  async function nativeSelect(id,value){
   await p.locator('#'+id).evaluate(async (e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,0));if(e.value!==v)throw Error('Selection reset before change: '+e.id);e.dispatchEvent(new Event('change',{bubbles:true}));},value);
   assert.equal(await p.locator('#'+id).inputValue(),value);
  }
  const original=await p.locator('#mobile-net-a').textContent();
  await nativeSelect('mobile-filing','joint');assert.equal(await p.locator('#auto-filing').inputValue(),'joint');assert.notEqual(await p.locator('#mobile-net-a').textContent(),original);assert.equal(await p.locator('#mobile-filing-b').textContent(),'Married filing jointly');
  await nativeSelect('mobile-state-a','NJ');assert.equal(await p.locator('#state-a').inputValue(),'NJ');assert.equal(await p.locator('#office-a').inputValue(),'NJ');assert.equal(await p.locator('#mobile-name-a').textContent(),'New Jersey take-home');
  await nativeSelect('mobile-state-b','TX');assert.equal(await p.locator('#state-b').inputValue(),'TX');assert.equal(await p.locator('#mobile-name-b').textContent(),'Texas take-home');
  await nativeSelect('mobile-work-b','onsite');assert.equal(await p.locator('#work-b').inputValue(),'onsite');
  await nativeSelect('mobile-state-a','CA');await nativeSelect('mobile-state-b','NV');await nativeSelect('mobile-work-b','remote');await nativeSelect('mobile-filing','single');assert.equal(await p.locator('#mobile-net-a').textContent(),original);
  
  await p.locator('#mobile-compare-report').click();assert(await p.locator('#compare-dialog').evaluate(e=>e.open));await p.locator('#compare-close').click();
  await p.locator('[data-page=more]').click();assert.equal(await p.locator('#mobile-android-release').getAttribute('href'),'https://github.com/jeffthomasiii/salary-anatomy/releases');assert(await p.locator('#mobile-android-release').isVisible());assert(await p.locator('#mobile-include').isEnabled());await p.locator('#mobile-include').check();await checkWidth();await shot('06-more');
  const dw=p.waitForEvent('download');await p.locator('#mobile-download').click();const d=await dw;assert.equal(d.suggestedFilename(),'salary-anatomy-with-location-comparison.pdf');const pdf=fs.readFileSync(await d.path());assert(pdf.toString('latin1').includes('/Count 2'));
  await p.locator('#mobile-theme').selectOption('light');assert.equal(await p.locator('body').getAttribute('data-theme'),'light');await p.locator('#mobile-theme').selectOption('dark');
  await p.locator('[data-page=build]').click();await p.locator('#example-summary').click();await p.locator('[data-sample=national50]').click();assert.equal(await p.locator('#annual-gross').textContent(),'$64,064.00');
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.context().setOffline(true);await p.reload();await p.locator('#example-summary').click();await p.locator('[data-sample=national75]').click();assert.equal(await p.locator('#annual-gross').textContent(),'$99,216.00');await p.locator('#mobile-build-view').click();await p.context().setOffline(false);
  await p.close();
  const android=await setup({width:393,height:760},true,true);
  const nativeNav=await android.locator('.mobile-nav').boundingBox();assert(nativeNav.height<=62,'Android nav exceeds compact height');assert(Math.abs(nativeNav.y+nativeNav.height-760)<2,'Android nav not flush with viewport');
  assert.equal(await android.locator('#android-overflow').count(),0);
  await android.locator('#mobile-pay-summary').click();await android.locator('#tour-schedule summary').click();assert(await android.locator('#hours').isVisible());await android.locator('#mobile-pay-summary').click();
  await android.screenshot({path:path.join(root,'test-output','08-android-build-dark.png')});
  await android.locator('[data-page=more]').click();assert(!(await android.locator('#mobile-android-release').isVisible()));await android.locator('#mobile-theme').selectOption('light');assert.equal(await android.evaluate(()=>window.nativeTheme),true);
  await android.locator('[data-page=build]').click();assert(await android.locator('#frequency').evaluate(e=>getComputedStyle(e).backgroundImage.includes('svg')));await android.screenshot({path:path.join(root,'test-output','09-android-build-light.png')});
  await android.locator('[data-page=more]').click();await android.locator('[data-mobile-action=tour-start]').click();
  const tourTitles=[];for(let i=0;i<13;i++){assert(await android.locator('#tour-card').isVisible());tourTitles.push(await android.locator('#tour-title').textContent());const spot=await android.locator('#tour-spotlight').boundingBox();assert(spot&&spot.width>15&&spot.height>15);await android.locator('#tour-next').click();}
  assert(tourTitles.includes('Breakdown · Workday')&&tourTitles.includes('Compare locations')&&tourTitles.includes('More · Appearance'));assert(!(await android.locator('#tour-layer').isVisible()));await android.close();
  const desktop=await setup({width:1440,height:1000},false);
  assert(!(await desktop.locator('.mobile-nav').isVisible()));assert(await desktop.locator('.text-links .android-release-link').isVisible());assert(await desktop.locator('#report').isVisible());assert(await desktop.locator('#tour-paycheck').isVisible());await desktop.locator('[data-sample=national25]').click();assert.equal(await desktop.locator('#annual-gross').textContent(),'$44,148.00');await desktop.screenshot({path:path.join(root,'test-output','07-desktop.png')});await desktop.close();
  assert.deepEqual(errors,[]);console.log('PASS: mobile navigation, calculations, categorized 100 tiles, 51 jurisdictions, native select timing, two-page PDF download, Android-themed compact navigation, mobile tour, offline, desktop regression.');
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);server.close();process.exitCode=1});
