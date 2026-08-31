/* ══════════════════════════════════════════════════════════════
   HELPBASE — shared UI chrome
   Top bar · tab navigation · knowledge-unit inspector drawer ·
   toast · formatting helpers. Loaded by all four pages.
   ══════════════════════════════════════════════════════════════ */

/* ── helpers ───────────────────────────────────────────────── */
const $ = s => document.querySelector(s);
const el = (t, c, h) => { const n = document.createElement(t); if(c) n.className = c; if(h != null) n.innerHTML = h; return n; };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const kid  = id => "<span class='kid' data-ku='" + id + "'>" + id + "</span>";
const cite = id => "<span class='cite' data-ku='" + id + "' title='" + id + "'>" + id.replace(/^KU-/, "") + "</span>";
const dotFor = p => "<span class='dot " + OWN[p] + "' title='" + OWN_LABEL[OWN[p]] + "'></span>";
const vlab = v => VAL_LABEL[v] || v;
const BANDN = ["C", "B", "A"];

/* ── page chrome ───────────────────────────────────────────── */
const PAGES = [
  {k:"console",  n:"1", t:"Help Operator Console",    file:"index.html"},
  {k:"signedin", n:"2", t:"Help Center · signed in",  file:"signed-in.html"},
  {k:"signedout",n:"3", t:"Help Center · signed out", file:"signed-out.html"},
  {k:"ask",      n:"4", t:"Ask Ramp · RAG inspector", file:"ask-ramp.html"}
];

function chrome(active){
  const openQ = QUEUE.filter(q => !q.done).length;
  document.body.insertAdjacentHTML("afterbegin",
    "<header class='top'><div class='top-in'>" +
      "<div class='mark'>" +
        "A Better Knowledge Experience <small>knowledge atoms → better AI and human experience</small></div>" +
      "<div class='proto'><i></i> Prototype — concept, not a live Ramp product</div>" +
    "</div></header>" +
    (active === "signedin" ? "<div class='pbar'><div class='pbar-in' id='pbar-in'></div></div>" : "") +
    "<nav class='tabs" + (active === "signedin" ? "" : " solo") + "' role='tablist'><div class='tabs-in'>" +
      PAGES.map(p =>
        "<a class='tab' role='tab' href='" + p.file + "' aria-selected='" + (p.k === active) + "'>" +
        "<span class='n'>" + p.n + "</span><span>" + p.t + "</span>" +
        (p.k === "console" && openQ ? "<span class='badge'>" + openQ + "</span>" : "") +
        "</a>").join("") +
    "</div></nav>");

  document.body.insertAdjacentHTML("beforeend",
    "<div class='scrim' id='scrim'></div>" +
    "<aside class='drawer' id='drawer' aria-hidden='true'>" +
      "<div class='dh'><span class='id' id='dw-id'></span><span id='dw-chip'></span>" +
      "<button id='dw-x' aria-label='Close'>&times;</button></div>" +
      "<div class='db' id='dw-body'></div></aside>" +
    "<div class='toast' id='toast'><div class='t1' id='toast1'></div><div class='t2' id='toast2'></div></div>");

  $("#dw-x").onclick = closeDrawer;
  $("#scrim").onclick = closeDrawer;
  document.addEventListener("keydown", e => { if(e.key === "Escape") closeDrawer(); });
  document.addEventListener("click", e => {
    const k = e.target.closest("[data-ku]");
    if(k){ if(k.tagName === "A") e.preventDefault(); openUnit(k.getAttribute("data-ku")); }
  });
}

function toast(t1, t2){
  $("#toast1").innerHTML = t1; $("#toast2").innerHTML = t2 || "";
  $("#toast").classList.add("on");
  clearTimeout(toast._t); toast._t = setTimeout(() => $("#toast").classList.remove("on"), 4600);
}

/* ── knowledge-unit inspector ──────────────────────────────── */
function recRow(path, val, extra){
  const v = val === null || val === undefined || val === "" || (Array.isArray(val) && !val.length)
    ? "<em>— empty —</em>"
    : Array.isArray(val) ? val.map(x => /^KU-/.test(x) ? kid(x) : "<b>" + vlab(x) + "</b>").join(" · ")
    : /^KU-/.test(String(val)) ? kid(val) : esc(String(val));
  return "<div class='r'>" + dotFor(path) + "<div class='k'>" + path.split(".").pop() + "</div><div class='v'>" + v + (extra || "") + "</div></div>";
}
function openUnit(id){
  const u = byId(id); if(!u) return;
  $("#dw-id").textContent = u.id;
  $("#dw-chip").innerHTML =
    "<span class='chip " + (u.identity.status === "published" ? (u.governance.verification === "verified" ? "lime" : "warn") : "bad") + "'>" +
    u.identity.status + (u.identity.status === "published" ? " · " + u.governance.verification : "") + "</span>";
  let h = "<div class='rec'>";
  h += "<div class='grp'><div class='t'>Retrieval-facing<span class='hr'></span></div>"
    + recRow("canonical_question", u.canonical_question)
    + recRow("content.short_answer", u.content.short_answer)
    + "<div class='r'>" + dotFor("content.full_detail") + "<div class='k'>full_detail</div><div class='v pre' style='line-height:1.55'>" + esc(u.content.full_detail) + "</div></div></div>";
  h += "<div class='grp'><div class='t'>Applicability — who it is unconditionally true for<span class='hr'></span></div>"
    + DIMS.map(d => recRow("applicability." + d, u.applicability[d])).join("") + "</div>";
  h += "<div class='grp'><div class='t'>Governance<span class='hr'></span></div>"
    + recRow("governance.owner", u.governance.owner)
    + recRow("governance.verification", u.governance.verification)
    + recRow("governance.source_of_truth", u.governance.source_of_truth)
    + recRow("governance.last_reviewed", u.governance.last_reviewed, " <em>(" + daysAgo(u.governance.last_reviewed) + "d ago)</em>") + "</div>";
  h += "<div class='grp'><div class='t'>Identity &amp; lineage<span class='hr'></span></div>"
    + recRow("identity.id", u.id)
    + recRow("identity.id_topic", u.identity.id_topic, " <em>(controlled vocab)</em>")
    + recRow("identity.version", "v" + u.identity.version)
    + recRow("identity.status", u.identity.status) + "</div>";
  h += "<div class='grp'><div class='t'>Relationships — edges stored in the record<span class='hr'></span></div>"
    + recRow("relationships.superseded_by", u.relationships.superseded_by)
    + recRow("relationships.prerequisite_of", u.relationships.prerequisite_of)
    + recRow("relationships.related", u.relationships.related) + "</div>";
  h += "<div class='legend' style='margin-top:4px'>"
    + "<span class='lg'><span class='dot ai'></span>AI / system</span>"
    + "<span class='lg'><span class='dot rev'></span>AI drafts → human approves</span>"
    + "<span class='lg'><span class='dot hum'></span>human authors</span></div>";
  h += "<div style='margin-top:14px'><a class='btn sm ghost' style='text-decoration:none;display:inline-block' href='index.html?unit=" + u.id + "'>Open in Operator Console →</a></div>";
  h += "</div>";
  $("#dw-body").innerHTML = h;
  $("#drawer").classList.add("on"); $("#drawer").setAttribute("aria-hidden", "false");
  $("#scrim").classList.add("on");
}
function closeDrawer(){
  $("#drawer").classList.remove("on"); $("#drawer").setAttribute("aria-hidden", "true");
  $("#scrim").classList.remove("on");
}

/* ── shared render fragments used by more than one page ────── */
/* A reader-facing section. Nothing about the underlying record is
   exposed here — no ids, no versions, no governance. */
const bkey = u => slug(u.canonical_question);
function blockHTML(c, full, i){
  const u = c.u;
  return "<div class='ku-block' data-k='" + bkey(u) + "' id='sec-" + (i == null ? bkey(u) : i) + "'>"
    + "<h3>" + esc(u.canonical_question) + "</h3>"
    + "<p class='short'>" + u.content.short_answer + "</p>"
    + (full ? "<div class='detail'>" + esc(u.content.full_detail) + "</div>" : "")
    + "</div>";
}

function animateEnter(rootSel, ids, store){
  const prev = store.set || new Set();
  document.querySelectorAll(rootSel + " .ku-block").forEach(n => {
    if(!prev.has(n.getAttribute("data-k"))) n.classList.add("enter");
  });
  store.set = new Set(ids);
}

/* live topic nav shared by the two help-center pages */
function navHTML(active, ctx, sticky){
  const hasUnits = t => DATA.some(u => u.identity.id_topic === t && u.identity.status === "published" && !u.relationships.superseded_by);
  return "<div class='hcnav card pad" + (sticky ? " hi" : "") + "' style='padding:12px 8px'>"
    + "<div class='grp'>Help topics</div>"
    + TOPIC_VOCAB.map(t =>
        "<a href='#' data-topic='" + t + "' aria-current='" + (active === t) + "'"
        + (hasUnits(t) ? "" : " class='thin'") + "><span>" + (PAGE[t] ? PAGE[t].nav : t) + "</span></a>").join("")
    + "</div>";
}

/* metadata for a topic that has no hand-written page header yet */
function pageMeta(t){
  return PAGE[t] || {nav:t, crumb:["Help center", t], title:t, src:"—"};
}

/* read ?unit= / ?q= off the URL so cross-page links can deep-link */
function param(k){
  const m = location.search.match(new RegExp("[?&]" + k + "=([^&]*)"));
  return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : null;
}
