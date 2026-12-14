// 입구 태블릿 출결: 번호 4자리 → Supabase RPC kiosk_tap_device(기기 열쇠, pin). 계정·비밀번호 없음: 관리 앱 6자리 코드로 한 번 연결.
(function () {
  var C = window.KIOSK_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "tw-kiosk-device";
  var sess = null, pin = "", busy = false, timer = null;
  try { sess = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  $("logo").textContent = C.academy || "학원";

  // 시계
  function tick() { var d = new Date(); $("clock").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  tick(); setInterval(tick, 10000);
  function net() { $("net").classList.toggle("off", !navigator.onLine); }
  addEventListener("online", net); addEventListener("offline", net); net();
  // 화면 꺼짐 방지(지원하는 기기만)
  function wake() { try { navigator.wakeLock && navigator.wakeLock.request("screen").catch(function () {}); } catch (e) {} }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); }); wake();

  // 키패드
  var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "지움", "0", "←"];
  $("keys").innerHTML = keys.map(function (k) { return '<button type="button" data-k="' + k + '"' + (k.length > 1 ? ' class="fn"' : "") + ">" + k + "</button>"; }).join("");
  function dots() { var d = $("dots").children; for (var i = 0; i < 4; i++) d[i].classList.toggle("on", i < pin.length); }
  function press(k) {
    if (busy) return;
    if (k === "지움") pin = ""; else if (k === "←") pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
    dots();
    if (pin.length === 4) submit();
  }
  $("keys").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) press(b.dataset.k); });
  addEventListener("keydown", function (e) { if (!$("setup").hidden) return; if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("←"); else if (e.key === "Escape") press("지움"); });

  // 이름은 앞 글자만(입구 화면은 누구나 보니까): "민준" → "민○"
  function mask(n) { n = String(n || ""); return n ? n.charAt(0) + "○".repeat(Math.max(1, n.length - 1)) : ""; }
  function show(ok, name, msg) {
    var r = $("result");
    r.classList.toggle("bad", !ok);
    $("mark").textContent = ok ? "✓" : "!";
    $("rname").textContent = name || "";
    $("rmsg").textContent = msg || "";
    r.hidden = false; $("pad").hidden = true;
    clearTimeout(timer);
    timer = setTimeout(reset, ok ? 3000 : 3500);
  }
  function reset() { $("result").hidden = true; $("pad").hidden = false; pin = ""; busy = false; dots(); }
  $("result").addEventListener("click", reset);
  function shake() { var d = $("dots"); d.classList.remove("shake"); void d.offsetWidth; d.classList.add("shake"); }

  // 기기 열쇠: 관리 앱 6자리 코드로 한 번 연결 → 이 패드에만 저장(만료 없음, 관리 앱에서 끊을 수 있음)
  function hdr(extra) { var h = { apikey: C.anonKey, Authorization: "Bearer " + C.anonKey, "Content-Type": "application/json" }; for (var k in extra) h[k] = extra[k]; return h; }
  function rpc(fn, body) {
    return fetch(C.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: hdr({}), body: JSON.stringify(body), credentials: "omit" })
      .then(function (r) { return r.json().then(function (j) {
        if (j && /not paired/.test(j.message || "")) throw { code: "no_session" };
        if (!r.ok) throw { code: "server" };
        return j; }); });
  }

  function submit() {
    busy = true;
    var p = pin;
    (sess && sess.token ? rpc("kiosk_tap_device", { p_token: sess.token, p_pin: p }) : Promise.reject({ code: "no_session" }))
    .then(function (j) {
      if (j.ok) show(true, j.name ? mask(j.name) + " 학생" : "", (j.message || "") + (j.time ? " · " + j.time : ""));
      else { shake(); show(false, "", j.message || "다시 눌러 주세요"); }
    }).catch(function (e) {
      if (e && e.code === "no_session") { sess = null; try { localStorage.removeItem(KEY); } catch (x) {} reset(); openSetup("연결이 끊겼어요. 관리 앱에서 새 코드를 받아 주세요."); return; }
      show(false, "", navigator.onLine ? "잠시 후 다시 눌러 주세요" : "인터넷 연결을 확인해 주세요");
    });
  }

  // 설정 화면: 처음이거나, 로고를 3번 빠르게 누르면
  function openSetup(m) { $("setup").hidden = false; $("smsg").textContent = m || (C.anonKey ? "" : "config.js 에 anon 키를 먼저 넣어야 해요."); }
  var taps = 0, tt = null;
  $("logo").addEventListener("click", function () { taps++; clearTimeout(tt); tt = setTimeout(function () { taps = 0; }, 800); if (taps >= 3) { taps = 0; openSetup(); } });
  $("cancel").addEventListener("click", function () { if (sess) $("setup").hidden = true; });
  $("login").addEventListener("click", function () {
    var c = $("pc").value.replace(/[^0-9]/g, "");
    if (c.length !== 6) { $("smsg").textContent = "6자리 숫자를 넣어 주세요."; return; }
    $("smsg").textContent = "연결 중…";
    rpc("kiosk_pair_claim", { p_code: c }).then(function (j) {
      if (!j.ok) { $("smsg").textContent = j.message || "연결하지 못했어요."; return; }
      sess = { token: j.token, name: j.name };
      try { localStorage.setItem(KEY, JSON.stringify(sess)); } catch (e) {}
      $("pc").value = ""; $("setup").hidden = true; $("smsg").textContent = "";
    }).catch(function () { $("smsg").textContent = "연결하지 못했어요. 인터넷을 확인해 주세요."; });
  });
  if (!sess) openSetup();
})();
