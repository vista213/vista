// خواندن تنظیمات و اتصال کنترل‌ها به حافظه محلی مرورگر
(async()=>{
 const $=id=>document.getElementById(id);
 const status=$('status');
 const defaults={menu:true,auto:false,rtlGlobal:false,rtlMenu:true,rtlSites:{}};
 const settings=await chrome.storage.local.get(defaults);
 for(const key of ['menu','auto','rtlGlobal','rtlMenu']){
  $(key).checked=settings[key];
  $(key).onchange=async()=>{try{await chrome.storage.local.set({[key]:$(key).checked});await show();}catch(e){status.textContent='خطا: '+e.message;}};
 }
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 let host='';try{const u=new URL(tab.url);if(['http:','https:'].includes(u.protocol))host=u.hostname;}catch{}
 // فرمان به صفحه فعلی؛ تزریق برای تب‌هایی که پیش از نصب باز بوده‌اند.
 async function send(type){await chrome.scripting.executeScript({target:{tabId:tab.id},files:['rtl.js']});return chrome.tabs.sendMessage(tab.id,{type});}
 async function show(){if(!host)return;try{const r=await send('rtl-status');status.textContent='صفحه فعلی: '+(r.enabled?'روشن':'خاموش')+(r.manual===null?'':' (دستی)');}catch{status.textContent='این صفحه اجازه تغییر متن نمی‌دهد.';}}
 if(!host){for(const id of ['site','manual','reset'])$(id).disabled=true;status.textContent='یک سایت معمولی باز کنید.';return;}
 $('host').textContent=host;
 $('site').value=Object.hasOwn(settings.rtlSites,host)?(settings.rtlSites[host]?'on':'off'):'default';
 $('site').onchange=async()=>{try{const {rtlSites}=await chrome.storage.local.get({rtlSites:{}});if($('site').value==='default')delete rtlSites[host];else rtlSites[host]=$('site').value==='on';await chrome.storage.local.set({rtlSites});await send('rtl-reset');await show();}catch(e){status.textContent='خطا: '+e.message;}};
 for(const [id,type] of [['manual','rtl-toggle'],['reset','rtl-reset']])$(id).onclick=async()=>{try{await send(type);await show();}catch(e){status.textContent='خطا: '+e.message;}};
 await show();
})().catch(console.error);