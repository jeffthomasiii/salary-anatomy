'use strict';
// All calculation inputs remain in memory; the service worker caches static application files only.
if(!window.SalaryAndroid && 'serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline setup unavailable:',e)));
}
