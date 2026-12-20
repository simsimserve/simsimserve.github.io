/* SimSim Upload — session helper.
   Only the public publishable key lives here; every write still goes through our edge function. */
(function () {
  var SB = "https://reyaptrrovkkxjowlnws.supabase.co";
  var PK = "sb_publishable_yNILNXbXMnwBA4Cbpe5Xfg_Uza9Oohq";
  var KEY = "simsim_session_v1";

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  function write(s) {
    try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) {}
  }
  function emit() { try { window.dispatchEvent(new Event("simsim-auth")); } catch (e) {} }

  function store(j) {
    if (!j || !j.access_token) return null;
    var prev = read() || {};
    var s = {
      access_token: j.access_token,
      refresh_token: j.refresh_token || prev.refresh_token || "",
      expires_at: j.expires_at || (Math.floor(Date.now() / 1000) + (j.expires_in || 3600)),
      email: (j.user && j.user.email) || prev.email || "",
      id: (j.user && j.user.id) || prev.id || ""
    };
    write(s); emit(); return s;
  }

  function post(path, body, token) {
    var h = { apikey: PK, "Content-Type": "application/json" };
    if (token) h.Authorization = "Bearer " + token;
    return fetch(SB + path, { method: "POST", headers: h, body: JSON.stringify(body || {}) })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = {};
          try { j = JSON.parse(t || "{}"); } catch (e) {}
          return { ok: r.ok, status: r.status, j: j };
        });
      })
      .catch(function () { return { ok: false, status: 0, j: { msg: "network" } }; });
  }

  function errMsg(res) {
    var j = res.j || {};
    return j.error_description || j.msg || j.error || j.message || ("http_" + res.status);
  }

  function signup(email, password) {
    return post("/auth/v1/signup", { email: email, password: password }).then(function (res) {
      if (!res.ok) throw new Error(errMsg(res));
      if (res.j.access_token) { store(res.j); return { session: true }; }
      return { session: false };
    });
  }

  function login(email, password) {
    return post("/auth/v1/token?grant_type=password", { email: email, password: password }).then(function (res) {
      if (!res.ok) throw new Error(errMsg(res));
      store(res.j);
      return true;
    });
  }

  function refresh() {
    var s = read();
    if (!s || !s.refresh_token) return Promise.resolve(null);
    return post("/auth/v1/token?grant_type=refresh_token", { refresh_token: s.refresh_token }).then(function (res) {
      if (!res.ok) { write(null); emit(); return null; }
      return store(res.j);
    });
  }

  function token() {
    var s = read();
    if (!s || !s.access_token) return Promise.resolve(null);
    if ((s.expires_at || 0) - 90 > Math.floor(Date.now() / 1000)) return Promise.resolve(s.access_token);
    return refresh().then(function (n) { return n ? n.access_token : null; });
  }

  function header() {
    return token().then(function (t) { return t ? { Authorization: "Bearer " + t } : {}; });
  }

  function user() {
    var s = read();
    return s && s.access_token ? s : null;
  }

  function logout() {
    var s = read();
    write(null);
    emit();
    if (s && s.access_token) {
      fetch(SB + "/auth/v1/logout", { method: "POST", headers: { apikey: PK, Authorization: "Bearer " + s.access_token } }).catch(function () {});
    }
  }

  function recover(email, redirectTo) {
    var q = redirectTo ? ("?redirect_to=" + encodeURIComponent(redirectTo)) : "";
    return post("/auth/v1/recover" + q, { email: email }).then(function (res) {
      if (!res.ok) throw new Error(errMsg(res));
      return true;
    });
  }

  function setPassword(accessToken, password) {
    return fetch(SB + "/auth/v1/user", {
      method: "PUT",
      headers: { apikey: PK, Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
      body: JSON.stringify({ password: password })
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = {};
        try { j = JSON.parse(t || "{}"); } catch (e) {}
        return { ok: r.ok, status: r.status, j: j };
      });
    });
  }

  function me(accessToken) {
    return fetch(SB + "/auth/v1/user", { headers: { apikey: PK, Authorization: "Bearer " + accessToken } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (u) { return u && u.email ? u : null; })
      .catch(function () { return null; });
  }

  // recovery links land on /img/login.html#access_token=...&type=recovery
  function hashSession() {
    var h = (location.hash || "").replace(/^#/, "");
    if (!h || h.indexOf("access_token") < 0) return null;
    var p = new URLSearchParams(h);
    var at = p.get("access_token");
    if (!at) return null;
    var type = p.get("type") || "";
    store({
      access_token: at,
      refresh_token: p.get("refresh_token") || "",
      expires_in: Number(p.get("expires_in") || 3600),
      user: { email: "" }
    });
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    return { access_token: at, type: type };
  }

  window.SimSimAuth = {
    sb: SB, pk: PK,
    signup: signup, login: login, logout: logout,
    token: token, header: header, user: user, refresh: refresh, me: me,
    recover: recover, setPassword: setPassword, hashSession: hashSession,
    onChange: function (cb) { window.addEventListener("simsim-auth", cb); }
  };
})();
