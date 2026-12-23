/* Numbat web host (P41, 22-Dec-2026): stands in for the Claude artifact runtime so the page runs on GitHub Pages.
   - Sign-in: Microsoft (Petrelis tenant) with MSAL, using the Entra app "Petrelis Group Reporting Portal".
     The same sign-in opens the embedded Power BI report.
   - Data: the page calls window.numbat.api(op, args). That posts to the Supabase edge function "numbat" with the
     Microsoft ID token; the function checks it and the access list (public.numbat_access). This page holds no
     database key, so nothing here can read the database without Kostas's (or an added person's) sign-in.
   - Users open it only from the Osprey portal (?embed=1). The plain address points them there. */
(function(){
"use strict";
const TENANT = "5202fb0e-77f9-4b1a-8cdc-146920a8966d";
const CLIENT_ID = "d4a09463-7df3-4f18-a90a-ed2d121072c8";
const FN = "https://mfeajajznvxgiybdgkxd.supabase.co/functions/v1/numbat";
const PBI = "https://analysis.windows.net/powerbi/api/";
const PBI_READ = [PBI + "Report.Read.All", PBI + "Dataset.Read.All"];
const PBI_WRITE = [PBI + "Dataset.ReadWrite.All"];
const HOME = location.origin + location.pathname.replace(/index\.html$/, "");
const ID_SCOPES = ["openid", "profile", "email"];

/* How the page was opened (KK 23-Dec-2026):
   ?embed = inside the Osprey portal, the ONLY way in for users. ?test = test mode: saves go through the real database
   functions and are then undone (numbat_test). A local copy (localhost) is always in test mode.
   Anything else shows a page that points to Osprey. */
const Q = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const TEST = Q.has("test") || LOCAL, EMBED = Q.has("embed");
const OSPREY = "https://app.powerbi.com/groups/bd793ec4-3bcc-4753-9137-746d54c5fbd8/orgapps/b7baad4d-f675-49ca-9d65-c2524d7bf867?ctid=" + TENANT;
// Microsoft sign-in returns to the plain address (with a code after the #, sometimes in a pop-up): never cover that.
const SIGNING_IN = /[#&?](code|error|state)=/.test(location.hash + location.search) || !!window.opener;
const POINT = !TEST && !EMBED && !SIGNING_IN;

const msalApp = new window.msal.PublicClientApplication({
  auth: {clientId: CLIENT_ID, authority: "https://login.microsoftonline.com/" + TENANT, redirectUri: HOME, postLogoutRedirectUri: HOME},
  cache: {cacheLocation: "localStorage"}
});
let account = null;

function gate(text){
  let g = document.getElementById("nb-gate"); if (g) g.remove();
  g = document.createElement("div"); g.id = "nb-gate";
  g.innerHTML = `<style>#nb-gate{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#F3F2F1;font-family:Arial,Helvetica,sans-serif;color:#242424;padding:20px}
#nb-gate .box{max-width:380px;width:100%;background:#fff;border-radius:10px;box-shadow:0 1px 2px rgba(0,0,0,.14),0 0 2px rgba(0,0,0,.12);padding:28px 24px;text-align:center}
#nb-gate img{width:72px;height:72px;border-radius:16px}#nb-gate h1{font-size:20px;margin:12px 0 4px}#nb-gate p{font-size:15px;color:#424242;margin:6px 0 16px;line-height:1.5}
#nb-gate button{font:bold 16px Arial,sans-serif;width:100%;padding:11px 14px;border-radius:6px;cursor:pointer;background:#8B3A1F;color:#fff;border:1px solid #8B3A1F}
@media (prefers-color-scheme:dark){#nb-gate{background:#121212;color:#EDEBE9}#nb-gate .box{background:#1E1E1E}#nb-gate p{color:#D2D0CE}#nb-gate button{background:#E9A07F;border-color:#E9A07F;color:#1A1A1A}}</style>
<div class="box"><img src="icons/icon-192.png" alt=""><h1>Numbat Cash Flow</h1><p></p><button type="button">Sign in with Microsoft</button></div>`;
  // Inside Osprey (?embed) it is "Cash Flow Assumptions", with no Numbat logo (KK 22-Dec-2026).
  if (new URLSearchParams(location.search).has("embed")){ g.querySelector("img").remove(); g.querySelector("h1").textContent = "Cash Flow Assumptions"; }
  g.querySelector("p").textContent = text || "Sign in with your Petrelis account to carry on.";
  // KK 22-Dec-2026: Numbat also opens inside the Osprey app (Power BI shows it in a frame). Microsoft sign-in
  // cannot run inside a frame, so there it opens in a pop-up window instead, then the page reloads signed in.
  const framed = window.top !== window.self;
  g.querySelector("button").onclick = () => framed
    ? msalApp.loginPopup({scopes: ID_SCOPES.concat(PBI_READ)}).then(() => location.reload(), e => { g.querySelector("p").textContent = "Sign-in did not finish. Allow pop-ups for this page, then try again."; })
    : msalApp.loginRedirect({scopes: ID_SCOPES.concat(PBI_READ), redirectStartPage: location.href});
  document.body.appendChild(g);
}
function pointToOsprey(){
  gate("This tool now opens only from the Osprey portal: Income & Cashflow, then Cash Flow Assumptions.");
  const g = document.getElementById("nb-gate"), b = g.querySelector("button");
  g.querySelector("h1").textContent = "Cash Flow Assumptions"; const i = g.querySelector("img"); if (i) i.src = "icons/portal-logo.png";
  b.textContent = "Open Osprey"; b.onclick = () => { location.href = OSPREY; };
}
function signOutButton(){
  if (document.getElementById("nb-acct")) return;
  const b = document.createElement("button"); b.id = "nb-acct"; b.type = "button"; b.textContent = "Sign out";
  b.title = "Signed in as " + ((account && account.username) || "");
  b.style.cssText = "position:fixed;right:10px;bottom:8px;z-index:20;font:12px Arial,sans-serif;color:#605E5C;background:transparent;border:0;cursor:pointer;opacity:.75";
  b.onclick = () => msalApp.logoutRedirect({account});
  document.body.appendChild(b);
}

async function idToken(){
  try {
    const r = await msalApp.acquireTokenSilent({scopes: ID_SCOPES, account});
    const exp = r.idTokenClaims && r.idTokenClaims.exp ? r.idTokenClaims.exp * 1000 : 0;
    if (exp && exp - Date.now() < 5 * 60000)
      return (await msalApp.acquireTokenSilent({scopes: ID_SCOPES, account, forceRefresh: true})).idToken;
    return r.idToken;
  } catch (e) {
    if (e instanceof window.msal.InteractionRequiredAuthError){ await msalApp.acquireTokenRedirect({scopes: ID_SCOPES, account, redirectStartPage: location.href}); }
    throw {code: "signin", message: "Sign in again."};
  }
}
async function pbiToken(write){
  const scopes = write ? PBI_WRITE : PBI_READ;
  try { return (await msalApp.acquireTokenSilent({scopes, account})).accessToken; }
  catch (e) {
    if (e instanceof window.msal.InteractionRequiredAuthError){
      // First use of Refresh asks Kostas once to allow "read and write datasets".
      try { return (await msalApp.acquireTokenPopup({scopes, account})).accessToken; }
      catch (_) { await msalApp.acquireTokenRedirect({scopes, account, redirectStartPage: location.href}); }
    }
    throw {message: "Power BI sign-in is needed. Refresh the page."};
  }
}

/* Test mode: keep this session's saves here and send them all each time; the database replays them, answers, then undoes them. */
const WRITES = ["save", "review", "scenarioSave", "scenarioDelete"], steps = [];
async function api(op, args){
  if (!TEST) return send(op, args);
  if (!WRITES.includes(op)) return send("test", {steps, want: op});
  let a = args || {};
  if (op === "scenarioSave" && !a.id) a = Object.assign({}, a, {id: crypto.randomUUID(), isNew: true});
  const step = JSON.parse(JSON.stringify({op, args: a}));
  await send("test", {steps: steps.concat(step), want: "none"});   // fails here exactly as a real save would
  steps.push(step);
  return op === "scenarioSave" ? a.id : {ok: true};
}
async function send(op, args){
  for (let t = 0; ; t++){
    let r;
    try {
      const tok = await idToken();
      r = await fetch(FN, {method: "POST", headers: {"Authorization": "Bearer " + tok, "Content-Type": "application/json"}, body: JSON.stringify({op, args: args || {}})});
    } catch (e) {
      if (e && e.code) throw e;
      // Network blip: wait a little longer each time, then give up (reads only; a save is never resent blindly).
      if (op === "save" || op === "review" || t >= 3) throw {code: "network", message: "No connection."};
      await new Promise(res => setTimeout(res, 800 * Math.pow(2, t))); continue;
    }
    let j = null; try { j = await r.json(); } catch {}
    if (r.ok) return j.data;
    if (r.status === 401 && t === 0){ try { await msalApp.acquireTokenSilent({scopes: ID_SCOPES, account, forceRefresh: true}); } catch {} continue; }
    throw {code: (j && j.code) || (r.status >= 500 ? "server_unavailable" : "tool_error"), message: (j && j.message) || ("HTTP " + r.status)};
  }
}

const ready = (async () => {
  if (POINT){
    if (document.readyState === "loading") await new Promise(r => document.addEventListener("DOMContentLoaded", r));
    pointToOsprey(); await new Promise(() => {});   // nothing loads behind it
  }
  await msalApp.initialize();
  const res = await msalApp.handleRedirectPromise().catch(e => { throw {code: "signin", message: e.message}; });
  account = (res && res.account) || msalApp.getActiveAccount() || msalApp.getAllAccounts()[0] || null;
  if (!account){
    if (document.readyState === "loading") await new Promise(r => document.addEventListener("DOMContentLoaded", r));
    gate(); await new Promise(() => {});      // the sign-in button leaves the page; nothing to resolve
  }
  msalApp.setActiveAccount(account);
  if (document.readyState === "loading") await new Promise(r => document.addEventListener("DOMContentLoaded", r));
  signOutButton();
  return account;
})();

/* The browser install prompt is no longer offered: users open this from Osprey (KK 23-Dec-2026). */
window.addEventListener("beforeinstallprompt", e => e.preventDefault());

window.claude = {async use(){ return null; }};
window.numbat = {ready, test: TEST, api, pbiToken, get account(){ return account; }};

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
})();
