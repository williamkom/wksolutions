"use strict";

const burger = document.getElementById("navBurger");
const menu = document.getElementById("mobileMenu");

function setMenu(open) {
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? burger.dataset.close : burger.dataset.open);
}

burger.hidden = false;
burger.addEventListener("click", () => {
  const opening = burger.getAttribute("aria-expanded") !== "true";
  setMenu(opening);
  if (opening) menu.querySelector("a").focus();
});
menu.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && burger.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    burger.focus();
  }
});
function closeOutsideMenu(event) {
  if (!menu.contains(event.target) && !burger.contains(event.target)) setMenu(false);
}
document.addEventListener("click", closeOutsideMenu);
document.addEventListener("focusin", closeOutsideMenu);
window.matchMedia("(max-width: 56rem)").addEventListener("change", () => setMenu(false));
document.getElementById("year").textContent = new Date().getFullYear();

// The same section IDs exist in all three versions. Keep alternate metadata unmodified.
function syncLanguageLinks() {
  const hash = document.getElementById(location.hash.slice(1)) ? location.hash : "";
  for (const link of document.querySelectorAll(".lang-switch a")) link.hash = hash;
}
syncLanguageLinks();
window.addEventListener("hashchange", syncLanguageLinks);
