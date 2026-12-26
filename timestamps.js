/**
 * @id timestamps
 * @name Timestamps
 * @version 1.0.0
 * @author Hallow
 * @description Turn "in 2 hours" or "friday 8pm" into Discord timestamps that show in everyone's own time zone.
 */
const FORMATS = { R: "Relative", t: "Time", T: "Time with seconds", d: "Short date", D: "Long date", f: "Date and time", F: "Day, date and time" };

cord.settings.define({
  format: { label: "Default style", type: "choice", options: FORMATS, default: "R" },
  inline: { label: "Convert {in 2h} while typing", type: "toggle", default: true },
  copy: { label: "Also copy the timestamp when inserting", type: "toggle", default: false },
});

// ---- reading times -------------------------------------------------------
const UNIT = { s: 1, sec: 1, second: 1, m: 60, min: 60, minute: 60, h: 3600, hr: 3600, hour: 3600, d: 86400, day: 86400, w: 604800, wk: 604800, week: 604800, mo: "month", month: "month", y: "year", yr: "year", year: "year" };
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const find = (list, w) => (w.length >= 3 ? list.findIndex((x) => x.startsWith(w) || (w === "sept" && x === "september")) : -1);

function addMonths(d, n) { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }

function duration(text, now) {
  let s = text, sign = 1;
  if (/^in\s+/.test(s)) s = s.replace(/^in\s+/, ""); else if (/\s+ago$/.test(s)) { s = s.replace(/\s+ago$/, ""); sign = -1; } else if (/\s+from now$/.test(s)) s = s.replace(/\s+from now$/, "");
  s = s.replace(/^(an?|one)\s+(?=[a-z])/, "1 ").replace(/^half an? hour$/, "30m");
  const re = /\s*(?:and\s+|,\s*)?(\d+(?:\.\d+)?)\s*([a-z]+)/y, d = new Date(now); let ms = 0, any = false;
  while (re.lastIndex < s.length) {
    const at = re.lastIndex, m = re.exec(s); if (!m) return s.slice(at).trim() ? null : any ? d : null;
    const u = UNIT[m[2]] ?? UNIT[m[2].replace(/s$/, "")]; if (!u) return null;
    if (typeof u === "string") { if (m[1].includes(".")) return null; addMonths(d, sign * m[1] * (u === "year" ? 12 : 1)); } else ms += m[1] * u * 1000;
    any = true;
  }
  return any ? new Date(d.getTime() + sign * ms) : null;
}
function clock(s) {
  if (s === "noon") return [12, 0, 0]; if (s === "midnight") return [0, 0, 0];
  const m = /^(\d{1,2})(?::(\d{2}))?(?::(\d{2}))?\s*(am|pm|a|p)?$/.exec(s); if (!m || (!m[2] && !m[4])) return null;
  let h = +m[1]; const mi = +(m[2] || 0), se = +(m[3] || 0);
  if (m[4]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[4][0] === "p" ? 12 : 0); }
  return h < 24 && mi < 60 && se < 60 ? [h, mi, se] : null;
}
const make = (y, m, d) => { const x = new Date(y, m, d); return x.getMonth() === m && x.getDate() === d ? x : null; };
function date(s, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), plus = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  if (s === "today" || s === "tonight") return today; if (s === "tomorrow" || s === "tmr" || s === "tmrw") return plus(1); if (s === "yesterday") return plus(-1);
  let m = /^(next |this |on )?([a-z]+)$/.exec(s);
  if (m) { const i = find(DAYS, m[2]); if (i < 0) return null; const n = (i - now.getDay() + 7) % 7; return plus(m[1] === "next " && n === 0 ? 7 : n); }
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) return make(+m[1], m[2] - 1, +m[3]);
  if ((m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(s))) return year(m[1] - 1, +m[2], m[3]);
  if ((m = /^([a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/.exec(s))) { const i = find(MONTHS, m[1]); return i < 0 ? null : year(i, +m[2], m[3]); }
  if ((m = /^(\d{1,2})(?:st|nd|rd|th)? ([a-z]+)\.?(?:,? (\d{4}))?$/.exec(s))) { const i = find(MONTHS, m[2]); return i < 0 ? null : year(i, +m[1], m[3]); }
  return null;
  function year(mo, d, y) { if (y) return make(+y < 100 ? 2000 + +y : +y, mo, d); const x = make(now.getFullYear(), mo, d); return x && x < today ? make(now.getFullYear() + 1, mo, d) : x || make(now.getFullYear() + 1, mo, d); }
}
function parse(input, now = new Date()) {
  const s = input.toLowerCase().trim().replace(/\s+/g, " "); if (!s) return null;
  if (s === "now") return new Date(now);
  const dur = duration(s, now); if (dur) return dur;
  const at = (d, c) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), ...c);
  let c = clock(s.replace(/^at /, ""));
  if (c) { const d = at(now, c); if (d <= now) d.setDate(d.getDate() + 1); return d; } // next time the clock says this
  const words = s.split(" ");
  for (let i = words.length - 1; i > 0; i--) for (const [a, b] of [[0, 1], [1, 0]]) {
    const parts = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const cl = clock(parts[b].replace(/^at /, "")), da = cl && date(parts[a].replace(/ at$/, "").replace(/,$/, ""), now);
    if (cl && da) { const d = at(da, cl); if (d <= now && new RegExp("^(this |on )?(" + DAYS.map((x) => x.slice(0, 3)).join("|") + ")").test(parts[a])) d.setDate(d.getDate() + 7); return d; }
  }
  const d = date(s, now); if (!d) return null;
  if (s === "today" || s === "tonight") return s === "tonight" ? at(d, [20, 0, 0]) : new Date(now);
  return at(d, [now.getHours(), now.getMinutes(), 0]);
}
const code = (d, f) => `<t:${Math.floor(d.getTime() / 1000)}:${f}>`;

function preview(d, f, now = new Date()) {
  const o = { t: { timeStyle: "short" }, T: { timeStyle: "medium" }, d: { dateStyle: "short" }, D: { dateStyle: "long" }, f: { dateStyle: "long", timeStyle: "short" }, F: { dateStyle: "full", timeStyle: "short" } }[f];
  if (o) return new Intl.DateTimeFormat(undefined, o).format(d);
  const s = (d - now) / 1000, a = Math.abs(s), [n, u] = a < 45 ? [s, "second"] : a < 2700 ? [s / 60, "minute"] : a < 79200 ? [s / 3600, "hour"] : a < 2246400 ? [s / 86400, "day"] : a < 27648000 ? [s / 2629800, "month"] : [s / 31557600, "year"];
  if (a < 45) return s < 0 ? "a few seconds ago" : "in a few seconds"; // Discord's own wording
  return new Intl.RelativeTimeFormat("en", { numeric: "always" }).format(Math.round(n) || Math.sign(n), u).replace(/\b1 (hour)\b/, "an $1").replace(/\b1 /, "a ");
}

// ---- typing {in 2h} or {friday 8pm|F} -------------------------------------
cord.expand({ open: "{", close: "}", run(text) {
  if (!cord.settings.get("inline")) return null;
  const [when, f] = text.split("|"), fmt = f === undefined ? cord.settings.get("format") : f.trim();
  const d = FORMATS[fmt] && parse(when); return d && !isNaN(d) ? code(d, fmt) : null;
} });

// ---- panel ----------------------------------------------------------------
document.body.innerHTML = `<style>
 body{padding:14px;height:100vh;display:flex;flex-direction:column;gap:10px}
 #when{font-size:17px;padding:10px 12px} #chips{display:flex;flex-wrap:wrap;gap:6px} #chips button{padding:3px 9px;font-size:13px}
 #pick{color:var(--dim)} #list{flex:1;overflow:auto;border-top:1px solid var(--line);margin:0 -14px;min-height:0}
 #list label{display:grid;grid-template-columns:18px 1fr;gap:10px;align-items:center;padding:4px 14px;cursor:pointer} #list label:hover{background:var(--raise)}
 #list label:has(:checked){background:var(--raise)} #list label:has(:focus-visible){outline:2px solid var(--accent);outline-offset:-2px}
 #list input{width:16px;height:16px;margin:0;accent-color:var(--accent);outline:0} #list b{font-weight:600;display:block} #list span{color:var(--dim);font-size:12.5px}
 #foot{display:flex;gap:8px;align-items:center} #foot code{flex:1;color:var(--dim);font:12.5px Consolas,monospace;user-select:all} .bad{border-color:#d8745f}
</style>
<input id="when" aria-label="When" placeholder="in 2 hours, friday 8pm, dec 31 11:59pm" spellcheck="false" autocomplete="off">
<div id="chips"></div><input id="pick" type="datetime-local" aria-label="Pick a date and time" step="60">
<div id="list" role="radiogroup" aria-label="Style"></div>
<div id="foot"><code id="out"></code><button id="copy">Copy</button><button id="insert" class="primary">Insert</button></div>`;
const $ = (id) => document.getElementById(id); let picked = null, fmt = cord.settings.get("format");
for (const c of ["now", "in 5 min", "in 15 min", "in 30 min", "in 1 hour", "in 2 hours", "tomorrow"]) { const b = document.createElement("button"); b.textContent = c; b.onclick = () => { $("when").value = c; picked = null; draw(); }; $("chips").append(b); }
for (const f in FORMATS) { const l = document.createElement("label"); l.innerHTML = `<input type="radio" name="f" value="${f}"><div><b></b><span>${FORMATS[f]}</span></div>`; l.querySelector("input").onchange = () => { fmt = f; draw(); }; $("list").append(l); }
const value = () => picked || parse($("when").value || "in 1 hour");
function draw() {
  const d = value(), ok = d && !isNaN(d);
  $("when").classList.toggle("bad", !ok); $("insert").disabled = $("copy").disabled = !ok;
  $("out").textContent = ok ? code(d, fmt) : "Can't read that time";
  document.querySelectorAll("#list label").forEach((l) => { const i = l.querySelector("input"); i.checked = i.value === fmt; l.querySelector("b").textContent = ok ? preview(d, i.value) : "–"; });
  if (ok && document.activeElement !== $("pick")) $("pick").value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
$("when").oninput = () => { picked = null; draw(); };
$("pick").oninput = () => { if ($("pick").value) { picked = new Date($("pick").value); $("when").value = ""; draw(); } };
const insert = () => { const d = value(); if (!d || isNaN(d)) return; if (cord.settings.get("copy")) cord.copy(code(d, fmt)); cord.insert(code(d, fmt)); };
$("insert").onclick = insert; $("when").onkeydown = (e) => { if (e.key === "Enter") insert(); };
$("copy").onclick = () => { cord.copy(code(value(), fmt)); $("copy").textContent = "Copied"; setTimeout(() => ($("copy").textContent = "Copy"), 1200); };
cord.panel.onOpen(() => { picked = null; $("when").value = ""; fmt = cord.settings.get("format"); draw(); $("when").focus(); });
setInterval(draw, 5000); draw();

cord.button({ title: "Timestamps", width: 350, height: 590, icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>` });
cord.hotkey("Ctrl+Alt+T", () => cord.panel.open());
