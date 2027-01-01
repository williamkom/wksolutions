"use strict";

// The home page and the cookie policy share the same settings and storage format.
const consentKey = "wk-cookie-consent";
const banner = document.getElementById("cookieBanner");
const reopen = document.getElementById("cbReopen");
const categories = ["analytics", "marketing", "preferences"];
let consent;
try {
  consent = JSON.parse(localStorage.getItem(consentKey));
} catch {
  // If storage is unavailable, choices still apply to this page.
}

function openSettings() {
  for (const key of categories) {
    document.getElementById("cb-" + key).checked = Boolean(consent?.[key]);
  }
  banner.show();
  if (reopen.classList.contains("cb-reopen")) reopen.hidden = true;
}

function saveSettings(action) {
  consent = { essential: true, ts: new Date().toISOString() };
  for (const key of categories) {
    consent[key] = action === "all" || (action === "save" && document.getElementById("cb-" + key).checked);
  }
  try {
    localStorage.setItem(consentKey, JSON.stringify(consent));
  } catch {
    // Continue using the in-memory settings.
  }
}

reopen.hidden = false;
reopen.addEventListener("click", openSettings);
banner.addEventListener("close", () => {
  reopen.hidden = false;
  if (banner.returnValue && banner.returnValue !== "close") saveSettings(banner.returnValue);
  banner.returnValue = "";
});
banner.addEventListener("keydown", event => {
  if (event.key === "Escape") banner.close("close");
});
if (!consent && reopen.classList.contains("cb-reopen")) openSettings();
