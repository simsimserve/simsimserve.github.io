(function(){try{
var LS='sv_vid',vid=localStorage.getItem(LS);
if(!vid){vid=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem(LS,vid);}
fetch('https://reyaptrrovkkxjowlnws.supabase.co/rest/v1/pageviews',{method:'POST',keepalive:true,
headers:{'Content-Type':'application/json','apikey':'sb_publishable_yNILNXbXMnwBA4Cbpe5Xfg_Uza9Oohq','Prefer':'return=minimal'},
body:JSON.stringify({path:location.pathname,ref:document.referrer||null,vid:vid,ua:(navigator.userAgent||'').slice(0,90)})}).catch(function(){});
}catch(e){}})();
