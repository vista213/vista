// جلوگیری از اجرای دوباره اسکریپت در یک صفحه
if (!globalThis.directLinkRTL) {
 globalThis.directLinkRTL = true;
 // تنظیم دستی فقط تا زمان بارگذاری مجدد صفحه باقی می‌ماند.
 let manual = null, enabled = false, observer;
 const marked = new Set();
 const attr = 'data-direct-link-rtl';
 const selector = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,td,th,div,article,section,figcaption';
 // فقط حروف فارسی و عربی، نه اعداد یا نشانه‌ها
 const rtl = /[\u0620-\u063f\u0641-\u064a\u066e-\u06d3\u06fa-\u06fc\u0750-\u077f\u08a0-\u08c9]/;
 const style = document.createElement('style');
 style.textContent = `[${attr}="1"] { direction: rtl !important; text-align: right !important; unicode-bidi: isolate !important; }`;
 // فقط بلوک‌های متنی؛ از تغییر ظرف‌های چیدمان و کدها پرهیز می‌کنیم.
 function scan() {
  if (!enabled) return;
  for (const el of document.querySelectorAll(selector)) {
   const skip = el.closest('pre,code,textarea,input,[contenteditable],nav,button,script,style') || el.querySelector(selector+',img,video,iframe,button,input,table');
   const text = el.textContent.trim();
   const display = getComputedStyle(el).display;
   const match = !skip && !/flex|grid/.test(display) && rtl.test(text);
   if (match && !marked.has(el) && !el.hasAttribute(attr)) { el.setAttribute(attr,'1'); marked.add(el); }
   else if (!match && marked.has(el)) { el.removeAttribute(attr); marked.delete(el); }
  }
  for (const el of marked) if (!el.isConnected) marked.delete(el);
 }
 // اولویت: انتخاب دستی، تنظیم سایت، سپس تنظیم عمومی.
 async function refresh() {
  const s = await chrome.storage.local.get({rtlGlobal:false,rtlSites:{}});
  enabled = manual ?? (s.rtlSites[location.hostname] ?? s.rtlGlobal);
  observer?.disconnect();
  if (enabled) {
   if (!style.isConnected) document.documentElement.append(style);
   scan();
   // متن‌هایی که بعداً به صفحه اضافه می‌شوند نیز بررسی می‌شوند.
   observer = new MutationObserver(scan);
   observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  } else {
   style.remove();
   for (const el of marked) el.removeAttribute(attr);
   marked.clear();
  }
 }
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.rtlGlobal||changes.rtlSites)) {manual=null; refresh();}});
 // دریافت فرمان از پنجره افزونه یا منوی کلیک راست
 chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg.type==='rtl-status'){refresh().then(()=>reply({enabled,manual}));return true;}
  if(msg.type==='rtl-toggle'||msg.type==='rtl-reset'){
   refresh().then(()=>{manual=msg.type==='rtl-reset'?null:!enabled;return refresh();}).then(()=>reply({enabled,manual}));return true;
  }
 });
 refresh();
}