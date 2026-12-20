/* SimSim Upload — own-server visit counter (no third-party tracking, no cookies). */
(function () {
  try {
    var API = "https://reyaptrrovkkxjowlnws.supabase.co/functions/v1/site";
    var KEY = "sb_publishable_yNILNXbXMnwBA4Cbpe5Xfg_Uza9Oohq";
    var p = location.pathname || "/";
    if (/\/admin\.html$/.test(p)) return;
    fetch(API + "?a=hit", {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ path: p, ref: document.referrer || "" }),
      keepalive: true
    }).catch(function () {});
  } catch (e) {}
})();
