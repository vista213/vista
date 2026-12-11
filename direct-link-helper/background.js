// شناسه گزینه‌های منو و تنظیمات قبلی لینک مستقیم
const ID='direct-link';
// عملیات منو فقط پس از پایان واقعی callback ادامه پیدا می‌کند.
function removeMenus(){
 return new Promise((resolve,reject)=>{
  chrome.contextMenus.removeAll(()=>{
   const error=chrome.runtime.lastError;
   if(error) reject(new Error(error.message)); else resolve();
  });
 });
}
// منتظر تکمیل ساخت هر گزینه می‌مانیم و خطا را مدیریت می‌کنیم.
function createMenu(options){
 return new Promise((resolve,reject)=>{
  chrome.contextMenus.create(options,()=>{
   const error=chrome.runtime.lastError;
   if(error) reject(new Error(error.message)); else resolve();
  });
 });
}
// صف مانع اجرای هم‌زمان بازسازی منوها می‌شود.
let queue=Promise.resolve();
function sync(){
 queue=queue.catch(console.error).then(async()=>{
  const {menu,auto,rtlMenu}=await chrome.storage.local.get({menu:true,auto:false,rtlMenu:true});
  await removeMenus();
  if(menu) await createMenu({id:ID,title:'Open Direct Link',contexts:['link'],targetUrlPatterns:['*://ouo.io/*']});
  if(rtlMenu) await createMenu({id:'rtl-toggle',title:'تغییر جهت متن (RTL)',contexts:['page','selection','link'],documentUrlPatterns:['http://*/*','https://*/*']});
  // قانون انتقال خودکار نسخه قبلی
  await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:[1],addRules:auto?[{id:1,priority:1,action:{type:'redirect',redirect:{regexSubstitution:'\\1'}},condition:{regexFilter:'^https?://ouo\\.io/[^?]*\\?s=(https?://[^#]+)$',resourceTypes:['main_frame']}}]:[]});
 });
 queue.catch(console.error);
}
chrome.runtime.onInstalled.addListener(sync);
chrome.runtime.onStartup.addListener(sync);
chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.menu||c.auto||c.rtlMenu))sync();});
chrome.contextMenus.onClicked.addListener(async(info,tab)=>{
 try {
  // فرمان تغییر جهت صفحه فعلی؛ در تب قدیمی اسکریپت را تزریق می‌کنیم.
  if(info.menuItemId==='rtl-toggle'){
   await chrome.scripting.executeScript({target:{tabId:tab.id},files:['rtl.js']});
   await chrome.tabs.sendMessage(tab.id,{type:'rtl-toggle'});return;
  }
  if(info.menuItemId!==ID)return;
  // استخراج مقصد از پارامتر s و بررسی پروتکل مجاز
  const source=new URL(info.linkUrl);
  if(source.hostname!=='ouo.io')return;
  const raw=source.search.startsWith('?s=')?source.search.slice(3):source.searchParams.get('s');
  if(!raw)return;
  const dest=new URL(/^https?:\/\//i.test(raw)?raw:decodeURIComponent(raw));
  if(['http:','https:'].includes(dest.protocol)) await chrome.tabs.create({url:dest.href});
 }catch(e){console.error(e);}
});