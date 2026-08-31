/* ══════════════════════════════════════════════════════════════
   HELPBASE — shared retrieval engine
   ONE function serves three consumers:
     · the Ask Ramp chatbot          → mode: "chat"
     · the signed-in article         → mode: "article"
     · the signed-out article        → mode: "article"
   All "AI" steps are SIMULATED with deterministic, inspectable logic.
   ══════════════════════════════════════════════════════════════ */

const STOP = new Set("a an the i my me you your is are am do does did how what which when where can could should would to for of on in it its and or with about not no if i'm cant can't dont don't get got there this that as at be been by from have has help ramp".split(" "));
const SYN = {
  paid:["pay","payment","payments"], pay:["payment","payments","paid"], payments:["pay","payment"],
  vendor:["vendors","supplier","bill"], bill:["bills","invoice","payment"], long:["timeline","take","takes","days"],
  fast:["fastest","quick","quickest","same","day","urgent"], fastest:["fast","same","day","quick"],
  login:["log","sign","password","access","credentials"], "log":["login","sign","password"],
  locked:["lock","deactivated","unlock","suspended"], cant:["cannot","unable","trouble","issue"],
  notifications:["notification","alert","alerts","email","emails","digest","reminder","reminders"],
  notification:["notifications","alert","alerts","email"], manage:["control","turn","set","change","configure"],
  turn:["off","disable","stop","unsubscribe","manage"], number:["numbers","phone","sms","text","texts"],
  fee:["fees","free","charge","cost","pricing"], free:["fee","fees","charge","cost"],
  international:["intl","cross","border","overseas","abroad","wire"], code:["codes","mfa","otp","authenticator"]
};
const tok = s => (s || "").toLowerCase().replace(/<[^>]*>/g, " ").replace(/[^a-z0-9' -]/g, " ")
  .split(/[\s-]+/).map(w => w.replace(/'s$/, "")).filter(w => w.length > 1 && !STOP.has(w));

function expand(ts){
  const out = new Set(ts);
  ts.forEach(t => {
    (SYN[t] || []).forEach(s => out.add(s));
    if(t.endsWith("s") && t.length > 3) out.add(t.slice(0, -1)); else out.add(t + "s");
  });
  return out;
}

/* intent classifier — maps a question to exactly ONE controlled-vocab topic */
const INTENT = [
  {topic:T_NOTIF, terms:["notification","notifications","notify","alert","alerts","digest","reminder","reminders","email","emails","sms","text","texts","communication","preferences","unsubscribe","slack","spend report","savings insight","mandatory"]},
  {topic:T_LOGIN, terms:["login","log in","logging","sign in","signin","password","sso","okta","entra","onelogin","jumpcloud","mfa","2fa","passkey","authenticator","locked","lock out","lockout","deactivated","credentials","username","reset","session expired","cant get in","can't get in"]},
  {topic:T_BILL,  terms:["bill","bills","pay","paid","payment","payments","vendor","supplier","ach","wire","check","cheque","cashback","invoice","timeline","how long","same-day","sameday","international","cross-border","fee","fees","free","settle","clear"]},
  {topic:"Cards & Expenses", terms:["chargeback","dispute","disputed","declined","decline","fraud","fraudulent","credit limit","statement"]},
  {topic:"Reimbursements", terms:["reimbursement","reimburse","mileage","per diem","out of pocket"]}
];
function classifyIntent(q){
  const s = " " + (q || "").toLowerCase().replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ") + " ";
  let best = null;
  INTENT.forEach(it => {
    const hits = it.terms.filter(t => s.indexOf(t) > -1);
    if(hits.length && (!best || hits.length > best.hits.length)) best = {topic:it.topic, hits:hits};
  });
  return best;
}

/* One applicability dimension vs. one context value.
   `nullAll` flips what an unknown value means:
     false (chat, signed-in) — unknown excludes anything scoped, because
            serving a scoped answer to an unidentified reader is the bug
            this whole model exists to prevent.
     true  (signed-out browse) — unknown is simply "not narrowed yet", so
            everything shows and the reader filters down. */
function dimMatch(unitVals, ctxVal, nullAll){
  if(unitVals.indexOf("any") > -1) return {pass:true,  spec:0, why:"wildcard"};
  if(ctxVal == null)               return nullAll
    ? {pass:true,  spec:0, why:"not narrowed"}
    : {pass:false, spec:0, why:"context unknown"};
  if(unitVals.indexOf(ctxVal) > -1) return {pass:true, spec:1, why:"exact"};
  return {pass:false, spec:0, why:"mismatch"};
}

function daysAgo(d){ return Math.round((new Date(TODAY) - new Date(d)) / 86400000); }

/**
 * retrieve(query, ctx, opts)
 *   opts.mode  "chat"    → may disambiguate, tie-flag, refuse on coverage gap
 *              "article" → never gates; returns everything applicable, ranked
 *   opts.topic force a topic (the article surfaces pass their page's topic)
 *   opts.nullMatchesAll  an unknown dimension matches everything instead of
 *              nothing — the signed-out browse case, where the reader starts
 *              with the whole article and narrows down
 */
const G_SUP_CLEAR = t => ({cls:"idle", tag:"clear", name:"Superseded exclusion — structural",
  d:"Nothing in " + (t ? "<code>" + t + "</code>" : "the candidate pool") + " has been replaced by a newer version, so there is nothing to structurally remove."});
const G_PRE_CLEAR = {cls:"idle", tag:"clear", name:"Prerequisite &amp; ordering logic",
  d:"No ordering to enforce here."};

function retrieve(query, ctx, opts){
  opts = opts || {};
  const mode = opts.mode || "chat";
  const guard = [];
  const intent = opts.topic ? {topic:opts.topic, hits:["(topic supplied by the article surface)"]} : classifyIntent(query);
  const qt = expand(tok(query));

  if(!intent){
    guard.push(G_SUP_CLEAR(null));
    guard.push(G_PRE_CLEAR);
    guard.push({cls:"block", tag:"fired", name:"Tie / low-confidence guardrail",
      d:"<b>Nothing relevant was found, so no answer is given.</b> The system says it doesn't cover this yet and logs the question for the content team — it never fills a gap with a guess."});
    return {mode:mode, intent:null, qTokens:[...qt], guard:guard, outcome:"gap", pool:[], excluded:[], ranked:[]};
  }

  /* ── candidate pool by topic ────────────────────────── */
  const inTopic = DATA.filter(u => u.identity.id_topic === intent.topic);

  /* ── STRUCTURAL exclusion, before any scoring ───────── */
  const excluded = [], survivors = [];
  inTopic.forEach(u => {
    if(u.relationships.superseded_by){
      excluded.push({u:u, reason:"superseded by " + u.relationships.superseded_by, rule:"superseded"});
    } else if(u.identity.status !== "published"){
      excluded.push({u:u, reason:"status: " + u.identity.status, rule:"unpublished"});
    } else survivors.push(u);
  });
  const sup = excluded.filter(e => e.rule === "superseded");
  const unp = excluded.filter(e => e.rule === "unpublished");
  if(sup.length){
    guard.push({cls:"block", tag:"fired", name:"Superseded exclusion — structural",
      d:"<b>" + sup.length + " unit" + (sup.length > 1 ? "s" : "") + " removed from the candidate pool before any scoring.</b> " +
        sup.map(e => "<code>" + e.u.id + "</code> → " + e.reason).join("; ") +
        ". A superseded unit never competes on score, however strong its text match — lineage beats similarity, structurally."});
  } else {
    guard.push(G_SUP_CLEAR(intent.topic));
  }
  /* unpublished drafts are dropped by the same structural rule and
     reported under the superseded-exclusion entry. */
  if(unp.length && sup.length) guard[guard.length - 1].d +=
    " Also dropped as unpublished: " + unp.map(e => "<code>" + e.u.id + "</code>").join(", ") + ".";
  else if(unp.length){
    guard[guard.length - 1] = {cls:"block", tag:"fired", name:"Superseded &amp; unpublished exclusion",
      d:"<b>" + unp.length + " source" + (unp.length > 1 ? "s" : "") + " removed from the pool before any scoring</b> — "
        + unp.map(e => "<code>" + e.u.id + "</code> (" + e.reason + ")").join("; ")
        + ". Nothing that isn't live can be served, however strong the text match."};
  }

  /* ── text relevance ─────────────────────────────────── */
  survivors.forEach(u => {
    const ut = new Set(tok(u.canonical_question + " " + u.content.short_answer + " " + u.content.full_detail));
    let hit = 0; const matched = [];
    qt.forEach(t => { if(ut.has(t)){ hit++; matched.push(t); } });
    u._text = qt.size ? Math.min(1, hit / Math.max(3, Math.round(qt.size * 0.55))) : 0.5;
    u._matched = matched.slice(0, 6);
  });

  /* ── applicability filter ───────────────────────────── */
  const nullAll = !!opts.nullMatchesAll;
  const scored = survivors.map(u => {
    const dm = {}; let pass = true, spec = 0;
    DIMS.forEach(d => {
      const r = dimMatch(u.applicability[d], ctx[d], nullAll);
      dm[d] = r; if(!r.pass) pass = false; spec += r.spec;
    });
    return {u:u, pass:pass, dim:dm, spec:spec,
            ver:u.governance.verification === "verified" ? 1 : 0.5,
            rec:Math.max(0, 1 - daysAgo(u.governance.last_reviewed) / 900),
            text:u._text, band:u._text >= 0.45 ? 2 : u._text >= 0.34 ? 1 : 0,
            matched:u._matched};
  });
  /* Applicability filtering still runs on every query — it is simply
     not enumerated as a guardrail in this view. */
  const passed = scored.filter(c => c.pass);

  /* article assembly wants every applicable unit on the page, so the
     relevance gate is chat-only; the ladder still orders them. */
  const REL = mode === "article" ? -1 : 0.34;
  const relevant = passed.filter(c => c.text >= REL);

  if(!relevant.length){
    guard.push(G_PRE_CLEAR);
    guard.push({cls:"block", tag:"fired", name:"Tie / low-confidence guardrail",
      d:"<b>Nothing cleared the confidence threshold, so no answer is given.</b> There is relevant-looking content in <code>"
        + intent.topic + "</code> but none of it is a confident match for this reader. The system says it doesn't cover this yet and logs the question rather than answering from a weak match."});
    return {mode:mode, intent:intent, qTokens:[...qt], guard:guard, outcome:"gap",
            pool:scored, excluded:excluded, ranked:[]};
  }

  /* ── RANKING LADDER ─────────────────────────────────── */
  const ranked = relevant.slice().sort((a, b) =>
    (b.band - a.band) || (b.spec - a.spec) || (b.ver - a.ver) || (b.rec - a.rec) || (b.text - a.text) || a.u.id.localeCompare(b.u.id)
  );
  const BAND = ["C", "B", "A"];
  ranked.forEach((c, i) => {
    c.rank = i + 1;
    if(i === 0){ c.won = "top of ladder"; return; }
    const p = ranked[0];
    c.lost = p.band > c.band ? "⓿ weaker relevance band (" + BAND[c.band] + " vs " + BAND[p.band] + ")"
      : p.spec > c.spec ? "① less specific applicability (" + c.spec + " vs " + p.spec + ")"
      : p.ver  > c.ver  ? "② lower verification (needs-review)"
      : p.rec  > c.rec  ? "③ older last_reviewed"
      : "text similarity tiebreak";
  });
  /* ── prerequisite / ordering logic ──────────────────── */
  const reordered = [];
  for(let pass = 0; pass < ranked.length + 1; pass++){
    let moved = false;
    for(let i = 0; i < ranked.length && !moved; i++){
      const pre = ranked[i].u.relationships.prerequisite_of || [];
      for(const depId of pre){
        const j = ranked.findIndex(c => c.u.id === depId);
        if(j > -1 && j < i){
          const [c] = ranked.splice(i, 1);
          ranked.splice(j, 0, c);
          reordered.push([c.u.id, depId]);
          moved = true; break;
        }
      }
    }
    if(!moved) break;
  }
  ranked.forEach((c, i) => { c.rank = i + 1; });
  /* every prerequisite edge that exists among the cited sources — the
     rule is enforcing an order whether or not it had to swap anything */
  const edges = [];
  ranked.forEach(c => (c.u.relationships.prerequisite_of || []).forEach(dep => {
    if(ranked.some(x => x.u.id === dep)) edges.push([c.u.id, dep]);
  }));
  guard.push(edges.length
    ? {cls:"ok", tag:"fired", name:"Prerequisite &amp; ordering logic",
       d:"Some answers only make sense in order, and that order is recorded rather than inferred. "
         + edges.map(e => "<code>" + e[0] + "</code> has to come before <code>" + e[1] + "</code>").join("; ")
         + ", so it is presented first regardless of which scored higher on its own."
         + (reordered.length ? " <b>The ranking had them the other way round and was overridden.</b>" : "")}
    : {cls:"idle", tag:"clear", name:"Prerequisite &amp; ordering logic",
       d:"None of the sources for this answer has to come before another, so there is no required order to enforce."});

  /* ── ambiguity: handled by the low-confidence guardrail ── */
  if(mode === "chat"){
    const unknown = DIMS.filter(d => ctx[d] == null);
    for(const d of unknown){
      const vals = new Set();
      inTopic.forEach(u => {
        if(u.applicability[d].indexOf("any") === -1 && !u.relationships.superseded_by && u.identity.status === "published"){
          const ut = new Set(tok(u.canonical_question + " " + u.content.short_answer + " " + u.content.full_detail));
          let hit = 0; qt.forEach(t => { if(ut.has(t)) hit++; });
          if(hit / Math.max(3, Math.round(qt.size * 0.55)) >= REL) u.applicability[d].forEach(v => vals.add(v));
        }
      });
      if(vals.size >= 2){
        guard.push({cls:"block", tag:"fired", name:"Tie / low-confidence guardrail",
          d:"<b>The query is too ambiguous to answer safely.</b> It would resolve "
            + vals.size + " different ways depending on the reader's " + DIM_LABEL[d].toLowerCase()
            + ", and that isn't known. Rather than guess, the system asks one clarifying question first."});
        return {mode:mode, intent:intent, qTokens:[...qt], guard:guard, outcome:"disambiguate",
                askDim:d, askVals:[...vals], pool:scored, excluded:excluded, ranked:ranked};
      }
    }
  }

  /* ── genuine tie guardrail ──────────────────────────── */
  const tied = ranked.filter(c => c.band === ranked[0].band && c.spec === ranked[0].spec
    && c.ver === ranked[0].ver && Math.abs(c.rec - ranked[0].rec) < 1e-9);
  if(tied.length >= 2 && mode === "chat"){
    guard.push({cls:"block", tag:"fired", name:"Tie / low-confidence guardrail",
      d:"<b>" + tied.length + " sources are equally strong and the system can't separate them with confidence</b> ("
        + tied.map(c => "<code>" + c.u.id + "</code>").join(" · ") + "). Both are surfaced and the pair is flagged for review, rather than confidently picking one."});
    return {mode:mode, intent:intent, qTokens:[...qt], guard:guard, outcome:"tie",
            tied:tied, pool:scored, excluded:excluded, ranked:ranked};
  }
  guard.push({cls:"idle", tag:"clear", name:"Tie / low-confidence guardrail",
    d:"Confidence cleared the threshold and one source is clearly the best match, so an answer is given — grounded in the "
      + ranked.length + " cited source" + (ranked.length > 1 ? "s" : "") + " and nothing else. "
      + "Below the threshold, or with a query this ambiguous, it would decline and ask instead."});

  return {mode:mode, intent:intent, qTokens:[...qt], guard:guard, outcome:"answer",
          pool:scored, excluded:excluded, ranked:ranked};
}

/* ── COMPOSER (second AI step: grounded assembly) ──────────── */
function compose(res){
  if(res.outcome !== "answer" && res.outcome !== "tie") return null;
  const heads = res.outcome === "tie" ? res.tied : [res.ranked[0]];
  const headIds = heads.map(c => c.u.id);
  const support = res.ranked.filter(c => headIds.indexOf(c.u.id) === -1).slice(0, 3);
  return {
    heads:heads,
    support:support,
    universal:support.filter(c => c.spec === 0),
    specific:support.filter(c => c.spec > 0)
  };
}
