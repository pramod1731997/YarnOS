const cacheName='yarnos-release-50-01';
const files=["/", "/YarnOS.html", "/manifest.webmanifest", "/icon.svg", "/assets/css/factory.css", "/assets/css/mill.css", "/assets/css/style.css", "/assets/js/accounts.js", "/assets/js/guide.js", "/assets/js/insights.js","/assets/js/app.js", "/assets/js/pc.js", "/assets/js/operations.js", "/assets/js/auth.js", "/assets/js/dashboard.js", "/assets/js/database.js", "/assets/js/factory.js", "/assets/js/illustrations.js", "/assets/js/labels.js", "/assets/js/language.js", "/assets/js/machines.js", "/assets/js/mill.js", "/assets/js/modules.js", "/assets/js/payroll.js", "/assets/js/reports.js", "/assets/js/queue.js", "/assets/js/sync.js", "/assets/js/ui.js", "/assets/js/weighing.js", "/assets/js/workers.js", "/assets/js/workspace.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('yarnos-release-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method==='GET'&&u.origin===location.origin&&files.includes(u.pathname))
   e.respondWith(caches.open(cacheName).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)));
});
