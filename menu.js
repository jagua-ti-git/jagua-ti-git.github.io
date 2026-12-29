"use strict";

const menuButton = document.querySelector(".menu-toggle");
const nav = document.getElementById("nav-menu");
function closeMenu(restoreFocus = false) {
  nav.removeAttribute("data-open");
  menuButton.setAttribute("aria-expanded", "false");
  if (restoreFocus) menuButton.focus();
}
menuButton.addEventListener("click", () => {
  if (nav.hasAttribute("data-open")) closeMenu();
  else {
    nav.setAttribute("data-open", "");
    menuButton.setAttribute("aria-expanded", "true");
  }
});
nav.addEventListener("click", event => {
  if (event.target.closest("a")) closeMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.hasAttribute("data-open")) closeMenu(true);
});
window.matchMedia("(max-width: 900px)").addEventListener("change", () => closeMenu());
