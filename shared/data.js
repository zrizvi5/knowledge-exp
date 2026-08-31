/* ══════════════════════════════════════════════════════════════
   HELPBASE — shared data layer
   Knowledge units, controlled vocabulary, authorship model,
   review queue, and the flat "before" articles.
   Applicability dimensions: role · tier · region  (integration cut)
   ══════════════════════════════════════════════════════════════ */

/* ── controlled vocabulary (human-governed) ─────────────────── */
const TOPIC_VOCAB = [
  "Notifications & Comms",
  "Login & Authentication",
  "Bill Pay & Payments",
  "Cards & Expenses",
  "Reimbursements",
  "Accounting & Close",
  "Travel"
];

/* ── field authorship model ─────────────────────────────────── */
const OWN = {
  "content.full_detail":"hum", "content.short_answer":"rev",
  "canonical_question":"rev",
  "applicability.role":"hum","applicability.tier":"hum","applicability.region":"hum",
  "governance.owner":"hum","governance.verification":"rev",
  "governance.source_of_truth":"hum","governance.last_reviewed":"ai",
  "identity.id":"ai","identity.id_topic":"rev","identity.version":"ai",
  "identity.status":"hum","identity.last_reviewed_at":"ai",
  "relationships.superseded_by":"ai","relationships.prerequisite_of":"rev",
  "relationships.related":"rev"
};
const OWN_LABEL = {ai:"AI / system", rev:"AI → human", hum:"human"};

const DIMS = ["role","tier","region"];
const DIM_LABEL = {role:"Role", tier:"Tier", region:"Region"};
const VAL_LABEL = {
  cardholder:"Cardholder", admin:"Admin / Owner", bookkeeper:"Bookkeeper",
  base:"Base", plus:"Plus", us:"US (domestic)", international:"International",
  any:"any"
};
const DIM_VALUES = {
  role:["cardholder","admin","bookkeeper"],
  tier:["base","plus"],
  region:["us","international"]
};
const TODAY = "2026-08-31";

/* ── full_detail is stored as PLAIN TEXT ─────────────────────────
   The seed prose is authored with light markup for readability in
   this file, then flattened on construction so the field an
   operator edits — and every surface renders — is regular text.  */
function deHtml(s){
  let t = String(s || "");
  t = t.replace(/<table[\s\S]*?<\/table>/gi, function(tbl){
    const rows = tbl.match(/<tr>[\s\S]*?<\/tr>/gi) || [];
    return "\n" + rows.map(function(r){
      return (r.match(/<t[hd]>([\s\S]*?)<\/t[hd]>/gi) || [])
        .map(function(c){ return c.replace(/<[^>]*>/g, "").trim(); }).join("  \u2014  ");
    }).join("\n") + "\n";
  });
  t = t.replace(/<(ul|ol)>([\s\S]*?)<\/\1>/gi, function(_, tag, inner){
    const items = (inner.match(/<li>([\s\S]*?)<\/li>/gi) || [])
      .map(function(x){ return x.replace(/<\/?li>/gi, "").trim(); });
    return "\n" + items.map(function(x, i){
      return (tag.toLowerCase() === "ol" ? (i + 1) + ". " : "\u2022 ") + x;
    }).join("\n") + "\n";
  });
  t = t.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "");
  t = t.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  return t.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/* ── SEED KNOWLEDGE UNITS ───────────────────────────────────── */
function ku(id, cq, short, detail, app, gov, ident, rel){
  return {
    id:id,
    content:{ full_detail:deHtml(detail), short_answer:short },
    canonical_question:cq,
    applicability:Object.assign({role:["any"],tier:["any"],region:["any"]}, app),
    governance:Object.assign({owner:"Support Content Ops",verification:"verified",source_of_truth:"",last_reviewed:"2025-07-23"}, gov),
    identity:Object.assign({id_topic:"Notifications & Comms",version:1,status:"published",last_reviewed_at:"2025-07-23"}, ident),
    relationships:Object.assign({superseded_by:null,prerequisite_of:[],related:[]}, rel)
  };
}
const SOT_NOTIF = "app.ramp.com/settings/personal-settings/notifications";
const SOT_LOGIN = "support.ramp.com/hc/articles/1500005527981";
const SOT_BILL  = "support.ramp.com/hc/articles/bill-payment-methods-and-timelines";
const T_NOTIF = "Notifications & Comms", T_LOGIN = "Login & Authentication", T_BILL = "Bill Pay & Payments";

let DATA = [

/* ── Notifications & Comms ──────────────────────────────── */
ku("KU-NOTIF-UNIVERSAL-01",
  "Can I turn off all Ramp notifications?",
  "No — most notifications are yours to control, but a small set are legally mandatory and can't be switched off.",
  "Ramp sends notifications by <b>email, SMS and push</b>. You control almost all of them, but some are mandatory under our Platform Agreement (§3.12) and financial-regulation notice requirements — for example changes to fees, dispute procedures, or privacy rights (UDAAP, EFTA, Reg E, CCPA/CPRA).<ul><li>Mandatory notices are marked in-product and have no opt-out.</li><li>Everything else can be tuned per channel.</li><li>Emails you <i>can</i> control always carry an <b>Update notification preferences</b> link in the footer.</li></ul>",
  {}, {source_of_truth:SOT_NOTIF, verification:"verified", last_reviewed:"2025-07-23"},
  {id_topic:T_NOTIF, version:3, status:"published", last_reviewed_at:"2025-07-23"},
  {related:["KU-NOTIF-CARDHOLDER-01","KU-NOTIF-ADMIN-01"]}),

ku("KU-NOTIF-CARDHOLDER-01",
  "What notifications can I control as a cardholder?",
  "In My Settings → Notifications you can set reminders for receipts, approvals, and Bill Pay alerts on your own activity.",
  "Go to <b>Profile</b> (top right) → <b>My settings</b> → <b>Notifications</b>. Under <i>Personal activity</i> you choose when and how Ramp reminds you about:<ul><li>submitting <b>receipts and memos</b> for your own transactions</li><li><b>approvals</b> you're waiting on — reimbursements, card requests, Bill Pay</li><li><b>Bill Pay alerts</b> on bills you submitted</li></ul>Each row can be set independently for email, SMS and push.",
  {role:["cardholder"]}, {source_of_truth:SOT_NOTIF, verification:"verified", last_reviewed:"2025-07-23"},
  {id_topic:T_NOTIF, version:2, status:"published", last_reviewed_at:"2025-07-23"},
  {related:["KU-NOTIF-ADMIN-01","KU-NOTIF-UNIVERSAL-01"]}),

ku("KU-NOTIF-ADMIN-01",
  "What company notifications can admins manage?",
  "Admins manage company-wide alerts: the daily or weekly email digest, savings insights, spend reports, teammate activity and missing-item alerts.",
  "Under <i>Company activity</i>, admins, card managers and business owners control notifications about the whole organisation:<ul><li><b>Email digest</b> — daily or weekly cadence</li><li><b>Savings updates & savings insights</b></li><li><b>Spend reports</b> and teammate activity</li><li><b>Missing item alerts</b> — receipts and memos your team hasn't submitted</li></ul>These are separate from your personal reminders; you may receive both.",
  {role:["admin"]}, {source_of_truth:SOT_NOTIF, verification:"verified", last_reviewed:"2025-07-23"},
  {id_topic:T_NOTIF, version:2, status:"published", last_reviewed_at:"2025-07-23"},
  {related:["KU-NOTIF-CARDHOLDER-01","KU-NOTIF-SLACK-01"], prerequisite_of:["KU-NOTIF-SLACK-01","KU-NOTIF-DIGEST-PLUS-01"]}),

ku("KU-NOTIF-BOOKKEEPER-01",
  "What notifications can I manage and control as a bookkeeper?",
  "Bookkeepers get close-cycle alerts — missing receipts, uncoded transactions and sync errors — but not company spend digests.",
  "The bookkeeper role is scoped to the accounting workflow, so the Notifications page shows a narrower set:<ul><li><b>Missing receipt / memo</b> alerts across the accounts you're assigned</li><li><b>Uncoded transaction</b> reminders ahead of month-end close</li><li><b>Sync error</b> notifications from the connected ledger</li></ul>Company spend digests and savings insights are admin-only and will not appear for you.",
  {role:["bookkeeper"]}, {source_of_truth:SOT_NOTIF, verification:"needs-review", last_reviewed:"2025-05-02"},
  {id_topic:T_NOTIF, version:1, status:"published", last_reviewed_at:"2025-05-02"},
  {related:["KU-NOTIF-ADMIN-01"]}),

ku("KU-NOTIF-SLACK-01",
  "Can I receive Ramp notifications in Slack?",
  "Yes — the Slack integration pushes real-time card-transaction and bill-approval alerts into Slack. Setup is admin-only.",
  "Ramp's Slack integration delivers real-time alerts for card transactions, bill approvals, receipt requests and more.<ul><li>An <b>admin</b> installs the app and maps Ramp events to channels or DMs.</li><li>Once installed, individual users choose Slack as a delivery channel per notification row.</li></ul>Installation cannot be completed by a cardholder or bookkeeper — it needs admin scope on both Ramp and the Slack workspace.",
  {role:["admin"]}, {source_of_truth:SOT_NOTIF, verification:"verified", last_reviewed:"2025-07-23"},
  {id_topic:T_NOTIF, version:2, status:"published", last_reviewed_at:"2025-07-23"},
  {related:["KU-NOTIF-ADMIN-01"]}),

ku("KU-NOTIF-DIGEST-PLUS-01",
  "Can I customise when spend reports are sent?",
  "On Ramp Plus, admins can schedule custom spend reports and route them to specific recipients instead of the fixed daily or weekly digest.",
  "<b>Available on Ramp Plus.</b> In addition to the standard digest cadence, Plus admins can:<ul><li>build a <b>custom report schedule</b> (any weekday, monthly, or fiscal-period aligned)</li><li>scope a report to a department, location or entity</li><li>route each report to named recipients who don't otherwise receive the digest</li></ul>On Base, the digest cadence is limited to daily or weekly for all admins.",
  {role:["admin"], tier:["plus"]}, {source_of_truth:SOT_NOTIF, verification:"verified", last_reviewed:"2026-02-11"},
  {id_topic:T_NOTIF, version:1, status:"published", last_reviewed_at:"2026-02-11"},
  {related:["KU-NOTIF-ADMIN-01"]}),

ku("KU-NOTIF-NUMBERS-01",
  "Which numbers does Ramp send text messages and notifications from?",
  "Ramp texts from the shortcode HIRAMP (447-267) and the longcode +1 844 331 1023.",
  "Ramp SMS notifications come from:<ul><li>shortcode <b>HIRAMP (447-267)</b></li><li>longcode <b>+1 844 331 1023</b></li></ul>Where your carrier supports <b>RCS</b>, Ramp sends via RCS instead; the contact shows as <i>verified</i> with Ramp's support details. Google Voice numbers can't deliver MMS to the shortcode — use the longcode instead.",
  {}, {source_of_truth:SOT_NOTIF, verification:"verified", last_reviewed:"2025-07-23"},
  {id_topic:T_NOTIF, version:2, status:"published", last_reviewed_at:"2025-07-23"},
  {related:["KU-NOTIF-NUMBERS-INTL-01"]}),

ku("KU-NOTIF-NUMBERS-INTL-01",
  "Which number does Ramp text from outside the US?",
  "For the UK and some international cases, Ramp texts from +44 7883 317746.",
  "Outside the US, Ramp uses <b>+44 7883 317746</b> for the UK and a number of other international routes. Add it to your contacts so notifications and login codes aren't filtered as spam. Inbound replies to Ramp's US numbers are still received.",
  {region:["international"]}, {source_of_truth:SOT_NOTIF, verification:"verified", last_reviewed:"2025-07-23"},
  {id_topic:T_NOTIF, version:1, status:"published", last_reviewed_at:"2025-07-23"},
  {related:["KU-NOTIF-NUMBERS-01"]}),

/* ── Login & Authentication ─────────────────────────────── */
ku("KU-LOGIN-CREDS-01",
  "I forgot my Ramp password or username — how do I sign in?",
  "Use the password reset form. For a forgotten username, sign in with the email address on your Ramp account.",
  "<b>Forgotten username</b> — try the email address associated with your Ramp account. If you're unsure which address was invited, ask your IT team.<br><br><b>Forgotten password</b> — request a reset, then follow the emailed instructions. If the email doesn't arrive, check spam or junk and confirm you used the account email address.<br><br>If you're not sure whether your org uses a password at all, submit the reset form anyway: it will either reset your password <i>or</i> email you to say your organisation uses SSO.",
  {}, {source_of_truth:SOT_LOGIN, verification:"verified", last_reviewed:"2025-07-07"},
  {id_topic:T_LOGIN, version:2, status:"published", last_reviewed_at:"2025-07-07"},
  {related:["KU-LOGIN-SSO-01","KU-LOGIN-ERRORS-01"]}),

ku("KU-LOGIN-ERRORS-01",
  "What does the error message on the Ramp login screen mean?",
  "Each login error maps to a specific cause — locked account, network/VPN, rate limiting, or a device clock out of sync.",
  "<table class='hitable'><thead><tr><th>Message</th><th>What it means</th></tr></thead><tbody>" +
  "<tr><td>We're unable to log you in.</td><td>Account may be locked or deactivated — confirm with your Ramp admin.</td></tr>" +
  "<tr><td>Network error encountered.</td><td>Device or network issue. Try another browser, device or network and disable ad blockers / VPN.</td></tr>" +
  "<tr><td>Too many failed login attempts.</td><td>Rate limited. Wait, then reset your password. The wait time isn't adjustable.</td></tr>" +
  "<tr><td>Your session has expired.</td><td>Often a timezone mismatch — align your device clock with the server.</td></tr>" +
  "<tr><td>We are having trouble authenticating you.</td><td>Usually too many attempts. Reset your password and wait before retrying.</td></tr>" +
  "<tr><td>Oops, something went wrong.</td><td>Contact Support.</td></tr></tbody></table>" +
  "Also make sure your browser allows pop-up windows — blocking them breaks the SSO handoff.",
  {}, {source_of_truth:SOT_LOGIN, verification:"verified", last_reviewed:"2025-07-07"},
  {id_topic:T_LOGIN, version:2, status:"published", last_reviewed_at:"2025-07-07"},
  {related:["KU-LOGIN-CREDS-01"]}),

ku("KU-LOGIN-SSO-01",
  "There's no password option on the login screen — what do I do?",
  "Your org uses SSO. Sign in with the provider shown — Google, Microsoft Entra, Okta, OneLogin or JumpCloud.",
  "If the password field is gone, your account is set up for <b>Single Sign-On</b>.<ol><li>Use one of the providers on the login screen — <b>Google, Microsoft Entra, Okta, OneLogin, JumpCloud</b>.</li><li>If your email is Google Workspace, Google SSO may work automatically even if your company never configured SSO explicitly.</li></ol><b>Google SSO not working?</b> Confirm you picked your work address, not a personal one.<br><b>SAML SSO (Okta / Entra) not working?</b> Ask IT whether Ramp is activated and your address is entitled, then try logging in at Ramp directly rather than through the IdP tile.",
  {}, {source_of_truth:SOT_LOGIN, verification:"verified", last_reviewed:"2025-07-07"},
  {id_topic:T_LOGIN, version:3, status:"published", last_reviewed_at:"2025-07-07"},
  {related:["KU-LOGIN-PASSKEY-01","KU-LOGIN-CREDS-01"]}),

ku("KU-LOGIN-PASSKEY-01",
  "Ramp is asking me for a passkey — what is that?",
  "A passkey replaces your password using your device's built-in security. You'll be prompted for it when no SSO provider is listed.",
  "Passkeys are phishing-resistant and use Face ID, Touch ID, Windows Hello or your device PIN instead of a typed password.<ul><li>If no SSO provider is listed on the login screen, Ramp may prompt for a passkey.</li><li>Register the passkey on the device you normally use to access Ramp.</li><li>Lost the device? Fall back to the password reset form and follow the emailed instructions.</li></ul>",
  {}, {source_of_truth:SOT_LOGIN, verification:"verified", last_reviewed:"2025-07-07"},
  {id_topic:T_LOGIN, version:1, status:"published", last_reviewed_at:"2025-07-07"},
  {related:["KU-LOGIN-SSO-01"]}),

ku("KU-LOGIN-MFA-01",
  "I'm not receiving my Ramp MFA code — what now?",
  "If the phone number is dead, request a change from the login screen. If you lost the authenticator app, request a new setup there too.",
  "<ul><li><b>Number no longer active</b> — request a phone number change directly on the login screen; Ramp verifies you before switching it.</li><li><b>Number is right, codes don't arrive</b> — carrier filtering is the usual cause. Add Ramp's sending numbers to your contacts and retry after a minute; repeated requests can queue behind each other.</li><li><b>Lost the authenticator app</b> — start a new authenticator setup from the login screen. Ramp verifies your identity, then you re-scan a QR code; the old codes stop working immediately.</li></ul>",
  {}, {source_of_truth:SOT_LOGIN, verification:"verified", last_reviewed:"2025-07-07"},
  {id_topic:T_LOGIN, version:2, status:"published", last_reviewed_at:"2025-07-07"},
  {related:["KU-LOGIN-MFA-INTL-01","KU-NOTIF-NUMBERS-01"]}),

ku("KU-LOGIN-MFA-INTL-01",
  "My MFA code isn't arriving and I'm outside the US — what now?",
  "International SMS routes through +44 7883 317746 and is more likely to be carrier-filtered — save the number, or switch to an authenticator app.",
  "Outside the US, Ramp's MFA codes are sent from <b>+44 7883 317746</b>, and international carriers filter machine-sent SMS far more aggressively.<ul><li>Save the number to your contacts before requesting another code.</li><li>Roaming on a foreign network frequently blocks shortcodes entirely — connect to Wi-Fi and use an <b>authenticator app</b> instead, which needs no SMS delivery.</li><li>If your number has a non-US country code, confirm it was stored with the correct prefix; a missing country code is the most common cause of silent failure.</li></ul>",
  {region:["international"]}, {source_of_truth:SOT_LOGIN, verification:"needs-review", last_reviewed:"2026-01-30"},
  {id_topic:T_LOGIN, version:1, status:"published", last_reviewed_at:"2026-01-30"},
  {related:["KU-LOGIN-MFA-01","KU-NOTIF-NUMBERS-INTL-01"]}),

ku("KU-LOGIN-CARDHOLDER-LOCKED-01",
  "My account is locked and I can't log in — how do I get back in?",
  "You can't unlock your own account. Rate-limit locks clear on their own; a deactivated account has to be re-activated by your Ramp admin.",
  "There are two different “locked” states, and only one of them clears by waiting:<ul><li><b>Too many failed attempts</b> — a temporary rate-limit lock. Wait, then reset your password. The wait time isn't something Support can shorten.</li><li><b>Account deactivated</b> — someone at your company removed or suspended your access. Only a <b>Ramp admin at your organisation</b> can re-activate you; Ramp Support cannot do it on your behalf.</li></ul>If you don't know who your admin is, ask your finance or IT team — they hold the Ramp admin seat.",
  {role:["cardholder"]}, {source_of_truth:SOT_LOGIN, verification:"verified", last_reviewed:"2026-01-19"},
  {id_topic:T_LOGIN, version:1, status:"published", last_reviewed_at:"2026-01-19"},
  {related:["KU-LOGIN-ADMIN-UNLOCK-01","KU-LOGIN-ERRORS-01"]}),

ku("KU-LOGIN-ADMIN-UNLOCK-01",
  "How do I unlock a teammate who can't log in?",
  "Admins can re-activate or unlock a user from People → the user's profile, then re-issue an invite.",
  "As an admin: open <b>People</b>, find the user, and check their state. Deactivated users must be re-activated before they can sign in; rate-limit locks clear automatically after the window, or you can re-issue the invite to force a fresh credential flow. If your org uses SAML SSO, also confirm the user is still entitled to the Ramp app in your identity provider — a SCIM de-provision looks identical to a lockout from the user's side.",
  {role:["admin"]}, {source_of_truth:SOT_LOGIN, verification:"verified", last_reviewed:"2026-01-19"},
  {id_topic:T_LOGIN, version:1, status:"published", last_reviewed_at:"2026-01-19"},
  {related:["KU-LOGIN-CARDHOLDER-LOCKED-01","KU-LOGIN-ERRORS-01"]}),

/* ── Bill Pay & Payments ────────────────────────────────── */
ku("KU-BILLPAY-FREE-01",
  "Does Ramp charge a fee to pay a bill?",
  "No. Every Ramp bill payment — check, ACH or card — is free. There are no processing fees.",
  "All Ramp bill payment methods are free of processing fees, including <b>check, ACH and card</b>. Third parties may still apply their own charges — a vendor surcharge for card, or an intermediary-bank fee on a cross-border wire — but Ramp adds nothing on top.",
  {}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-03-04"},
  {id_topic:T_BILL, version:2, status:"published", last_reviewed_at:"2026-03-04"},
  {related:["KU-BILLPAY-ACH-02","KU-BILLPAY-CARD-01"]}),

ku("KU-BILLPAY-ACH-02",
  "How long does an ACH bill payment take to reach my vendor?",
  "A standard ACH bill payment arrives in 2–5 business days once it's fully approved.",
  "Standard <b>ACH</b> settles in <b>2–5 business days</b> from full approval, not from submission — a bill waiting on an approver hasn't started its clock.<ul><li>Payments approved after the daily cut-off begin the next business day.</li><li>Weekends and US bank holidays don't count.</li><li>Eligible bills can be upgraded to <b>same-day ACH</b>.</li></ul>",
  {region:["us"]}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-06-18"},
  {id_topic:T_BILL, version:4, status:"published", last_reviewed_at:"2026-06-18"},
  {related:["KU-BILLPAY-SAMEDAY-01","KU-BILLPAY-FREE-01"]}),

ku("KU-BILLPAY-ACH-OLD",
  "How long does an ACH bill payment take to reach my vendor?",
  "ACH bill payments take 3–7 business days to reach your vendor.",
  "Standard ACH bill payments are delivered in <b>3–7 business days</b>. Same-day ACH is not available. <i>(Retained for audit history only — superseded.)</i>",
  {region:["us"]}, {source_of_truth:SOT_BILL, verification:"needs-review", last_reviewed:"2024-11-08"},
  {id_topic:T_BILL, version:2, status:"deprecated", last_reviewed_at:"2024-11-08"},
  {superseded_by:"KU-BILLPAY-ACH-02", prerequisite_of:["KU-BILLPAY-SAMEDAY-01"]}),

ku("KU-BILLPAY-SAMEDAY-01",
  "What's the fastest way to get a domestic vendor paid?",
  "Same-day ACH on an eligible bill delivers the same business day if it's fully approved before the cut-off.",
  "<b>Same-day ACH</b> is offered on eligible bills at the payment step.<ul><li>Must be <b>fully approved before the same-day cut-off</b> — later approvals roll to the next business day.</li><li>Eligibility depends on the vendor's receiving bank and the payment amount.</li><li>No Ramp fee.</li></ul>",
  {region:["us"]}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-07-15"},
  {id_topic:T_BILL, version:2, status:"published", last_reviewed_at:"2026-07-15"},
  {related:["KU-BILLPAY-ACH-02","KU-BILLPAY-WIRE-DOM-01"]}),

ku("KU-BILLPAY-WIRE-DOM-01",
  "What's the fastest way to get a domestic vendor paid?",
  "A domestic wire is the fastest option — same business day when approved before the wire cut-off.",
  "A <b>domestic wire</b> moves funds the same business day when it clears approval before the wire cut-off. Use it when the vendor's bank can't accept same-day ACH, or when the amount exceeds the same-day ACH limit. Ramp charges no fee; the receiving bank may.",
  {region:["us"]}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-07-15"},
  {id_topic:T_BILL, version:2, status:"published", last_reviewed_at:"2026-07-15"},
  {related:["KU-BILLPAY-SAMEDAY-01"]}),

ku("KU-BILLPAY-INTL-WIRE-01",
  "How long does an international payment to my vendor take?",
  "International wires in USD reach the vendor in 1–3 business days; local-currency cross-border payments take 2–5.",
  "Ramp supports <b>international wires in USD</b> and <b>cross-border payments in local currency</b>.<ul><li><b>USD international wire</b> — 1–3 business days after full approval.</li><li><b>Local-currency cross-border</b> — 2–5 business days; the FX rate is locked when the payment is submitted.</li><li>Intermediary banks can add their own fees and a day of delay outside Ramp's control.</li><li>The vendor's bank details must match the destination country's format (IBAN, SWIFT/BIC, local clearing code).</li></ul>",
  {region:["international"]}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-05-22"},
  {id_topic:T_BILL, version:3, status:"published", last_reviewed_at:"2026-05-22"},
  {related:["KU-BILLPAY-FREE-01"]}),

ku("KU-BILLPAY-CHECK-01",
  "How long does a check bill payment take?",
  "Checks are printed and mailed within 1 business day and typically arrive in 5–10 business days.",
  "Ramp prints and mails the check within <b>1 business day</b> of full approval. USPS delivery is typically <b>5–10 business days</b> and isn't guaranteed. The payment shows as <i>sent</i> once mailed; it clears when the vendor deposits it.",
  {region:["us"]}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-03-04"},
  {id_topic:T_BILL, version:1, status:"published", last_reviewed_at:"2026-03-04"},
  {related:["KU-BILLPAY-FREE-01"]}),

ku("KU-BILLPAY-CARD-01",
  "Can I pay a bill with my Ramp card and earn cashback?",
  "Yes — if the vendor accepts Visa, paying by card earns cashback and there's no Ramp fee.",
  "Where the vendor accepts <b>Visa</b>, you can pay the bill with your Ramp card and earn cashback on the spend. Ramp charges nothing; some vendors add their own card surcharge, so check the invoice terms. Card payments settle on the vendor's card-processing timeline, typically 1–3 business days.",
  {}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-03-04"},
  {id_topic:T_BILL, version:2, status:"published", last_reviewed_at:"2026-03-04"},
  {related:["KU-BILLPAY-FREE-01"]}),

ku("KU-BILLPAY-BOOKKEEPER-01",
  "Can a bookkeeper approve and send a bill payment?",
  "Bookkeepers can create, code and schedule bills but can't release the payment — an approver with payment rights must.",
  "The bookkeeper role separates preparation from disbursement:<ul><li><b>Can</b> — create bills, code them to the ledger, attach documents, schedule the payment date.</li><li><b>Cannot</b> — approve or release funds.</li></ul>A bill sits in <i>pending approval</i> until someone with payment rights approves it; only then does the delivery clock start.",
  {role:["bookkeeper"]}, {source_of_truth:SOT_BILL, verification:"verified", last_reviewed:"2026-04-30"},
  {id_topic:T_BILL, version:1, status:"published", last_reviewed_at:"2026-04-30"},
  {related:["KU-BILLPAY-ACH-02"]}),

/* a live draft — deliberately incomplete, to demonstrate publish validation */
ku("KU-BILLPAY-DRAFT-07",
  "Why is my bill payment still pending?",
  "A payment stays pending until every required approval is complete — the delivery clock starts at final approval, not at submission.",
  "A bill in <b>pending</b> is waiting on one of three things: a missing approval in the chain, a vendor bank-detail validation, or a same-day cut-off it missed. Open the bill's <b>Activity</b> tab to see which. <i>(Draft — decomposed by AI from the source article; applicability not yet assigned by a human.)</i>",
  {}, {source_of_truth:"", verification:"needs-review", owner:"", last_reviewed:"2026-08-29"},
  {id_topic:T_BILL, version:0, status:"draft", last_reviewed_at:"2026-08-29"},
  {})
];

const byId = id => DATA.find(u => u.id === id);

/* ── REVIEW QUEUE (integrity engine output) ─────────────────── */
let QUEUE = [
  {id:"Q1", pri:1, kind:"Contradiction detected", unit:"KU-BILLPAY-ACH-02", other:"KU-BILLPAY-ACH-OLD",
   title:"Two units answer “how long does ACH take” with different numbers",
   detected:"Same <code>id_topic</code>, overlapping applicability (<code>region: us</code>), and the answers disagree beyond the similarity threshold: <b>2–5</b> vs <b>3–7</b> business days.",
   diff:[["del","KU-BILLPAY-ACH-OLD  →  \"3–7 business days\"  (v2, 2024-11-08)"],["ins","KU-BILLPAY-ACH-02  →  \"2–5 business days\"  (v4, 2026-06-18)"]],
   fix:"Set <code>superseded_by: \"KU-BILLPAY-ACH-02\"</code> on the older unit and mark it <code>deprecated</code>. It is then excluded from retrieval structurally — not down-ranked.",
   done:false, note:"AI proposed · already applied in seed", age:"2d ago", signal:"contradiction sweep"},

  {id:"Q2", pri:1, kind:"Source-of-truth change", unit:"KU-NOTIF-ADMIN-01",
   title:"Notifications settings page changed — 3 units cite it",
   detected:"The linked source of truth <code>"+SOT_NOTIF+"</code> changed on <b>2026-08-24</b>. Every unit citing it is flagged for re-check. AI diffed the page and found a renamed control.",
   diff:[["del","\"Savings updates\"  (as written in the unit)"],["ins","\"Savings & insights\"  (as it now appears in-product)"]],
   fix:"AI drafts the corrected <code>full_detail</code> wording; a human approves, version bumps to v3, <code>last_reviewed</code> re-stamps.",
   done:false, note:"AI drafts → human approves", age:"7d ago", signal:"source-of-truth ripple"},

  {id:"Q3", pri:2, kind:"Downvote / chat-failure spike", unit:"KU-LOGIN-ERRORS-01",
   title:"Login error unit driving escalations",
   detected:"41 downvotes in 7 days (vs. a 4/week baseline) and <b>12 chat sessions escalated to a human</b> after this unit was cited. The error table has no entry for the message users are actually pasting in.",
   diff:[["ins","proposed new row: \"Access denied by your administrator.\"  →  SCIM de-provisioned in the IdP"]],
   fix:"Add the missing error row, or split the table into its own unit per error class so retrieval can cite precisely.",
   done:false, note:"needs a human decision on the split", age:"1d ago", signal:"consumer feedback"},

  {id:"Q4", pri:2, kind:"Deprecation ripple", unit:"KU-BILLPAY-SAMEDAY-01", other:"KU-BILLPAY-ACH-OLD",
   title:"Depends on a unit that was just deprecated",
   detected:"<code>KU-BILLPAY-ACH-OLD</code> was deprecated. Every unit it points to via <code>prerequisite_of</code> auto-flags — this one inherits a claim (“same-day ACH is not available”) that the replacement contradicts.",
   fix:"Re-point the prerequisite edge to <code>KU-BILLPAY-ACH-02</code> and re-verify the eligibility wording.",
   done:false, note:"AI detected the ripple; edge fix is human-approved", age:"2d ago", signal:"prerequisite_of graph"},

  {id:"Q5", pri:3, kind:"Stale verification", unit:"KU-NOTIF-BOOKKEEPER-01",
   title:"Bookkeeper unit past its review window",
   detected:"<code>verification: needs-review</code> since <b>2025-05-02</b> — 16 months without a human confirmation, and the bookkeeper notification set has shipped changes since.",
   fix:"Re-verify against the settings page, or narrow applicability if the role no longer sees these rows.",
   done:false, note:"ranks below verified units in the meantime", age:"16mo ago", signal:"verification age"}
];
let GAP_LOG = [];

/* ── page metadata + the flat "before" articles ─────────────── */
const PAGE = {
  [T_NOTIF]:{nav:"Communication preferences", crumb:["Account settings & security","Notifications"],
    title:"Manage your communication preferences", src:"Manage your communication preferences · last edited 2025-07-23"},
  [T_LOGIN]:{nav:"Troubleshooting login", crumb:["Account settings & security","Login & access"],
    title:"Troubleshooting login issues", src:"Troubleshooting Ramp login issues · last edited 2025-07-07"},
  [T_BILL]:{nav:"Bill payment methods", crumb:["Bill Pay","Methods & timelines"],
    title:"Bill payment methods and timelines", src:"Bill payment methods and timelines"}
};
const FLAT = {
  [T_NOTIF]:"<p>Ramp offers a comprehensive notification system that keeps you informed about various activities on the platform through SMS, email, and push notifications. <b>Note:</b> Some notifications are mandatory due to legal obligations, agreements, or requirements from financial institution partners.</p><p>Go to Profile (top right) → My settings → Notifications to manage your preferences. <span class='seam'>Depending on your role on Ramp,</span> you can manage different types of notifications: <b>Personal activity:</b> <span class='seam'>Cardholders</span> can set preferences for when and how Ramp reminds them about things related to their activity on Ramp, including receipts, approvals (reimbursements, cards, Bill Pay), reminders, and Bill Pay alerts. <b>Company activity:</b> <span class='seam'>Admins, card managers, and business owners</span> can manage notifications related to the company's activity, including an email digest (daily or weekly), savings updates, teammate activities, savings insights, spend reports, and notifications about missing items.</p><p><b>FAQs.</b> Which Ramp numbers will I receive communications from? Our shortcode, HIRAMP (447-267); our longcode, +1 844 331 1023; and <span class='seam'>for the UK &amp; some international cases</span>, +44 7883 317746. For devices with RCS support, Ramp sends via RCS instead. Why might Google Messages seem unreliable? Google Voice numbers cannot deliver MMS to our shortcode. How can I identify emails that let me manage preferences? They carry an “Update notification preferences” link. What if I'm not receiving notifications I subscribed to? Check spam or junk, then contact Support. Can I receive Ramp notifications in Slack? Yes — <span class='seam'>follow the steps in our Slack integration guide for Admins</span>. Can I turn off all notifications? Some are mandatory due to legal obligations; our Platform Agreement (§3.12) requires notice of material changes, and some changes are mandated under UDAAP, EFTA, Reg E, or CCPA/CPRA…</p>",
  [T_LOGIN]:"<p>Having trouble logging into Ramp? Follow these steps to get back on track. If you are logging in for the first time, follow this guide. Otherwise, make sure you are using the correct login method: email and password or Single Sign On (SSO).</p><p><b>Jump to:</b> Forgotten credentials · Stolen password · Not receiving password reset email · Phone number for MFA no longer active · MFA SMS delivery issues · Forgotten authenticator app for MFA · Single sign-on (SSO) issues · Understanding Ramp error messages · Additional resources.</p><p><span class='seam'>If you forgot your username</span>, try signing in with the email address associated with your Ramp account. <span class='seam'>If you forgot your password</span>, request a reset. <span class='seam'>If you no longer see the option to sign in with a password</span>, your account may be set up to use SSO — try Google, Microsoft Entra, Okta, OneLogin, or JumpCloud. <span class='seam'>No provider listed?</span> You may be prompted to use a passkey instead. <span class='seam'>If you can no longer access the phone number used for MFA codes</span>, request a change on the login screen. <span class='seam'>If you can't receive MFA codes by SMS</span>, review the steps in this article. <span class='seam'>If you no longer have your authenticator app</span>, request a new setup. <span class='seam'>Google SSO:</span> ensure you're using the correct registered address. <span class='seam'>SAML SSO (Okta, Entra):</span> ask IT whether SSO is activated and your address is enabled.</p><p><b>Error messages.</b> “We're unable to log you in” — <span class='seam'>account locked or deactivated, confirm with your Administrator</span>. “Network error encountered” — device or network issue; try another browser, disable ad blockers or VPNs. “Too many failed login attempts” — wait, then reset. “Your session has expired” — timezone mismatch. “We are having trouble authenticating you” — too many attempts. “Oops, something went wrong” — contact Support. <span class='seam'>Admins can re-activate a user from People</span>. Ensure your browser allows pop-ups…</p>",
  [T_BILL]:"<p>Ramp supports several bill payment methods. <span class='seam'>ACH</span> payments are delivered in 2–5 business days, with same-day ACH available on eligible bills. <span class='seam'>International wires in USD</span> and cross-border payments in local currency are supported; intermediary banks may add fees and delay. <span class='seam'>Card</span> payments earn cashback where the vendor accepts Visa. <span class='seam'>Domestic wires</span> move same business day before cut-off. <span class='seam'>Checks</span> are printed within one business day and typically arrive in 5–10 business days. All Ramp bill payments — check, ACH, or card — are free, with no processing fees.</p><p><b>Note:</b> earlier revisions of this article stated that <span class='seam'>ACH takes 3–7 business days</span> and that same-day ACH was unavailable. Because the article is one flat document with a single version history, a retrieval system chunking it has no way to know which sentence is current.</p><p>Bills must be fully approved before the delivery clock starts. <span class='seam'>Bookkeepers</span> can create, code and schedule bills but cannot release payment; an approver with payment rights must approve first…</p>"
};

/* ══════════════════════════════════════════════════════════════
   DETERMINED ARTICLES
   A determined article is a *pre-packaged*, human-sequenced set of
   knowledge units published at a stable URL. In this model it is a
   deliberate editorial choice, not the default: retrieval decides
   what applies to a reader, the article decides the sequence.
   Everything not worth packaging is simply answered on Ask Ramp.
   ══════════════════════════════════════════════════════════════ */

let ARTICLES = [
  {id:"ART-NOTIF-01", title:"Manage your communication preferences", topic:T_NOTIF,
   slug:"manage-your-communication-preferences", status:"published", owner:"Support Content Ops",
   version:4, last_reviewed:"2025-07-23",
   why:["discovery","compliance"],
   rationale:"Highest-traffic page in the corpus and the surface people browse to before they think to ask. The legally-mandated notice caveat also has to exist as a citable page.",
   units:["KU-NOTIF-CARDHOLDER-01","KU-NOTIF-ADMIN-01","KU-NOTIF-BOOKKEEPER-01","KU-NOTIF-SLACK-01",
          "KU-NOTIF-DIGEST-PLUS-01","KU-NOTIF-UNIVERSAL-01","KU-NOTIF-NUMBERS-01","KU-NOTIF-NUMBERS-INTL-01"],
   metrics:{views:11240, chats:1830, deflect:0.71}},

  {id:"ART-LOGIN-01", title:"Troubleshooting login issues", topic:T_LOGIN,
   slug:"troubleshooting-ramp-login-issues", status:"published", owner:"Support Content Ops",
   version:6, last_reviewed:"2025-07-07",
   why:["discovery","escalation"],
   rationale:"Every reader is logged out by definition, so it must be reachable without auth and findable by search. Wrong guidance here costs a support ticket every time.",
   units:["KU-LOGIN-CREDS-01","KU-LOGIN-CARDHOLDER-LOCKED-01","KU-LOGIN-ADMIN-UNLOCK-01","KU-LOGIN-SSO-01",
          "KU-LOGIN-PASSKEY-01","KU-LOGIN-MFA-01","KU-LOGIN-MFA-INTL-01","KU-LOGIN-ERRORS-01"],
   metrics:{views:9405, chats:2940, deflect:0.42}},

  {id:"ART-BILL-01", title:"Bill payment methods and timelines", topic:T_BILL,
   slug:"bill-payment-methods-and-timelines", status:"published", owner:"Bill Pay Content",
   version:3, last_reviewed:"2026-06-18",
   why:["comparison","compliance"],
   rationale:"Readers are choosing between methods, so they need them side by side rather than one at a time. Timelines are quoted to vendors and need a stable citable page.",
   units:["KU-BILLPAY-FREE-01","KU-BILLPAY-ACH-02","KU-BILLPAY-SAMEDAY-01","KU-BILLPAY-WIRE-DOM-01",
          "KU-BILLPAY-CHECK-01","KU-BILLPAY-CARD-01","KU-BILLPAY-INTL-WIRE-01","KU-BILLPAY-BOOKKEEPER-01",
          "KU-BILLPAY-DRAFT-07"],
   metrics:{views:6180, chats:2210, deflect:0.63}}
];
const artById = id => ARTICLES.find(a => a.id === id);
const articlesWith = uid => ARTICLES.filter(a => a.units.indexOf(uid) > -1);

/* why a theme deserves a pre-packaged article — or doesn't */
const WHY = {
  sequential:{t:"Sequential", d:"Steps must happen in a fixed order; a single answer out of sequence is wrong.", pro:true},
  comparison:{t:"Comparison", d:"The reader is choosing between options and needs them side by side.", pro:true},
  compliance:{t:"Compliance / citable", d:"Has to exist as a stable page someone can link to or audit against.", pro:true},
  discovery:{t:"Discovery", d:"People find it by browsing or search, before they think to ask a question.", pro:true},
  escalation:{t:"High-stakes", d:"A wrong or partial answer reliably costs a support ticket.", pro:true},
  single:{t:"Single fact", d:"One knowledge unit answers it completely — a page adds nothing but a click.", pro:false},
  volatile:{t:"Volatile", d:"Changes often enough that a published page is stale more often than it's right.", pro:false},
  longtail:{t:"Combinatorial", d:"Too many role/tier/region variants to pre-package; assembly on demand is the only sane form.", pro:false}
};

/* ── AI-surfaced article decisions ──────────────────────────────
   Learned from inbound Ask Ramp chats, cross-referenced against
   what already exists in Ramp's help center and what is already
   filed as knowledge units. The operator's job is the decision,
   not the drafting.                                              */
let ART_CANDIDATES = [
  {id:"AC1", kind:"missing", theme:"Getting a new team onboarded onto Ramp cards",
   chats:1240, trend:"+38%", turns:4.6, escalated:0.19,
   existing:null, unitsHave:0, unitsNeed:6,
   rec:"article", why:["sequential","escalation"],
   detected:"1,240 chats in 30 days resolve into the same six-step arc — invite, assign a role, set a limit, order cards, first-transaction receipt rules, then approvals. Median 4.6 turns because <b>the chat has to rebuild the sequence every time</b>, and 19% still escalate.",
   ai:"No Ramp help-center article covers the end-to-end arc; three articles each cover one step. Nothing is filed as a unit yet.",
   decision:null},

  {id:"AC2", kind:"missing", theme:"Why was my card declined?",
   chats:3880, trend:"+12%", turns:2.1, escalated:0.31,
   existing:"Troubleshooting declined transactions", unitsHave:0, unitsNeed:9,
   rec:"article", why:["discovery","escalation"],
   detected:"Highest-volume unresolved theme in the corpus. 3,880 chats, 31% escalate. The decline reasons are a <b>closed set of nine</b> — limit, category block, vendor MCC, expired card, region lock, fraud hold, insufficient funds, wrong CVV, and a deactivated user.",
   ai:"An article already exists on Ramp's help center but <b>zero of it is decomposed into units</b>, so Ask Ramp can't cite it and the applicability seams (admin sees the policy reason, cardholder sees the fix) are invisible.",
   decision:null},

  {id:"AC3", kind:"chat-only", theme:"What's today's ACH cut-off time?",
   chats:610, trend:"+4%", turns:1.2, escalated:0.02,
   existing:null, unitsHave:1, unitsNeed:1,
   rec:"chat", why:["single","volatile"],
   detected:"610 chats, resolved in 1.2 turns, 2% escalation. It is one fact and the reader wants only that fact.",
   ai:"The cut-off moves with bank holidays and daylight-saving. A published page would be <b>wrong several days a year</b>; the existing unit plus a live value is strictly better. Recommend <b>no article</b>.",
   decision:null},

  {id:"AC4", kind:"missing", theme:"Month-end close checklist",
   chats:430, trend:"+61%", turns:5.9, escalated:0.14,
   existing:"Closing your books in Ramp", unitsHave:2, unitsNeed:7,
   rec:"article", why:["sequential","compliance"],
   detected:"Sharp seasonal spike in the last five business days of every month. 5.9 turns — the longest sessions in the corpus — because readers are working a checklist and returning to chat between steps.",
   ai:"Strictly sequential and audited: bookkeepers link it in close documentation. This is the clearest article-shaped theme in the queue. Two units already exist and can be reused.",
   decision:null},

  {id:"AC5", kind:"chat-only", theme:"Can I change my card's spend limit?",
   chats:2100, trend:"−7%", turns:1.4, escalated:0.03,
   existing:"Editing card limits", unitsHave:3, unitsNeed:3,
   rec:"chat", why:["single","longtail"],
   detected:"High volume but trivially resolved: 1.4 turns, 3% escalation. The answer differs only by who is asking — cardholder requests, admin approves, bookkeeper cannot.",
   ai:"Already fully covered by three units with clean role applicability. The existing article is <b>a wrapper that adds a click</b>. Recommend <b>no new article</b>, and consider retiring the existing one.",
   decision:null},

  {id:"AC6", kind:"missing", theme:"SOC 2 and security documentation requests",
   chats:95, trend:"+9%", turns:3.4, escalated:0.88,
   existing:null, unitsHave:0, unitsNeed:3,
   rec:"article", why:["compliance","escalation"],
   detected:"Lowest volume in the queue and the highest consequence: <b>88% escalate to a human</b>, mostly during a prospect's security review.",
   ai:"Volume alone would rank this last. It is recommended because it must exist as a <b>citable page</b> a buyer's security team can be pointed at — chat output can't be attached to a questionnaire.",
   decision:null},

  {id:"AC7", kind:"retire", theme:"Ramp Vendor Portal overview",
   chats:22, trend:"−54%", turns:1.1, escalated:0.0,
   existing:"Ramp Vendor Portal", unitsHave:4, unitsNeed:4,
   rec:"chat", why:["single","longtail"],
   detected:"12 views and 22 chats in 30 days, trending down hard. Every question that reaches it is answered by one of four existing units.",
   ai:"An existing determined article that <b>no longer earns its maintenance cost</b>. Retiring it removes a page from the review queue without removing any knowledge — the units stay and Ask Ramp keeps citing them.",
   decision:null}
];

/* ── usage telemetry (NOT part of the unit record) ─────────────
   Where a unit's knowledge is already being referenced today:
   the questions people actually type, and the pre-packaged
   articles the sentence currently lives inside.                 */
const REFS = {
  "KU-NOTIF-UNIVERSAL-01":{q:[["Can I turn off all Ramp emails?",980],["Why do I keep getting notifications I didn't sign up for?",412],["How do I unsubscribe from Ramp?",233]],a:["Manage your communication preferences","Ramp Platform Agreement summary"]},
  "KU-NOTIF-CARDHOLDER-01":{q:[["How do I stop getting receipt reminders?",806],["Where are my notification settings?",644],["Turn off Bill Pay alerts",190]],a:["Manage your communication preferences","Submitting receipts and memos for your Ramp funds"]},
  "KU-NOTIF-ADMIN-01":{q:[["How do I change the daily digest to weekly?",520],["Who gets the spend report email?",301],["Turn off missing-item alerts for my team",188]],a:["Manage your communication preferences","Admin onboarding checklist"]},
  "KU-NOTIF-BOOKKEEPER-01":{q:[["Why don't I see the spend digest?",96],["Uncoded transaction reminders",71]],a:["Manage your communication preferences","Closing your books in Ramp"]},
  "KU-NOTIF-SLACK-01":{q:[["Can I get Ramp alerts in Slack?",690],["Who can install the Slack app?",145]],a:["Manage your communication preferences","Slack integration guide"]},
  "KU-NOTIF-DIGEST-PLUS-01":{q:[["Schedule a custom spend report",212],["Send the digest to someone who isn't an admin",88]],a:["Manage your communication preferences","Ramp Plus overview"]},
  "KU-NOTIF-NUMBERS-01":{q:[["Is this text from Ramp legit?",1120],["What number does Ramp text from?",640]],a:["Manage your communication preferences","How to contact Ramp's Support team"]},
  "KU-NOTIF-NUMBERS-INTL-01":{q:[["Ramp texted me from a UK number",204],["Ramp SMS outside the US",97]],a:["Manage your communication preferences"]},
  "KU-LOGIN-CREDS-01":{q:[["I forgot my Ramp password",2410],["Reset password email never arrived",890],["What's my Ramp username?",377]],a:["Troubleshooting login issues","Signing in to Ramp for the first time"]},
  "KU-LOGIN-ERRORS-01":{q:[["We're unable to log you in",1330],["Too many failed login attempts",720],["Session has expired error",410]],a:["Troubleshooting login issues"]},
  "KU-LOGIN-SSO-01":{q:[["No password field on the login page",1180],["Okta SSO not working for Ramp",505],["Does Ramp support Google SSO?",362]],a:["Troubleshooting login issues","Setting up SAML SSO"]},
  "KU-LOGIN-PASSKEY-01":{q:[["What is a passkey?",430],["Ramp wants a passkey I don't have",288]],a:["Troubleshooting login issues"]},
  "KU-LOGIN-MFA-01":{q:[["MFA code not arriving",1640],["Lost my authenticator app",612],["Change the phone number for 2FA",470]],a:["Troubleshooting login issues","Managing multi-factor authentication"]},
  "KU-LOGIN-MFA-INTL-01":{q:[["MFA code won't arrive while travelling",233],["No SMS code on a foreign SIM",118]],a:["Troubleshooting login issues"]},
  "KU-LOGIN-CARDHOLDER-LOCKED-01":{q:[["My Ramp account is locked",1010],["Account deactivated — how do I get access back?",470]],a:["Troubleshooting login issues","Understanding user states in Ramp"]},
  "KU-LOGIN-ADMIN-UNLOCK-01":{q:[["How do I reactivate a user?",388],["Unlock a teammate's Ramp account",240]],a:["Troubleshooting login issues","Understanding user states in Ramp","Editing a user's role"]},
  "KU-BILLPAY-FREE-01":{q:[["Does Ramp charge for bill pay?",1290],["Are ACH payments free?",560]],a:["Bill payment methods and timelines","Ramp pricing"]},
  "KU-BILLPAY-ACH-02":{q:[["How long does ACH take?",2180],["When will my vendor get paid?",1440],["Why is my ACH still pending?",690]],a:["Bill payment methods and timelines","Faster Payments"]},
  "KU-BILLPAY-ACH-OLD":{q:[["How long does ACH take?",2180]],a:["Bill payment methods and timelines (v1, archived)"]},
  "KU-BILLPAY-SAMEDAY-01":{q:[["Can I pay a vendor today?",880],["Same-day ACH eligibility",295]],a:["Bill payment methods and timelines","Faster Payments"]},
  "KU-BILLPAY-WIRE-DOM-01":{q:[["Fastest way to pay a vendor",760],["Send a domestic wire from Ramp",310]],a:["Bill payment methods and timelines","Faster Payments"]},
  "KU-BILLPAY-INTL-WIRE-01":{q:[["How long does an international wire take?",640],["Can I pay a vendor in euros?",405]],a:["Bill payment methods and timelines","Cross-border payments"]},
  "KU-BILLPAY-CHECK-01":{q:[["How long does a check take to arrive?",520],["Did Ramp mail my check?",244]],a:["Bill payment methods and timelines"]},
  "KU-BILLPAY-CARD-01":{q:[["Can I pay a bill with my Ramp card?",930],["Do card bill payments earn cashback?",488]],a:["Bill payment methods and timelines","Ramp rewards overview"]},
  "KU-BILLPAY-BOOKKEEPER-01":{q:[["Can my bookkeeper approve payments?",212],["Bookkeeper permissions for Bill Pay",140]],a:["Bill payment methods and timelines","Assigning roles: recommendations and best practices"]},
  "KU-BILLPAY-DRAFT-07":{q:[["Why is my bill payment still pending?",690]],a:[]}
};
const refsFor = id => REFS[id] || {q:[], a:[]};
