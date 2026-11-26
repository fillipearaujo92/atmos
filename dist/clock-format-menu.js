(() => {
  "use strict";

  const format = document.getElementById("city-clock-format");
  const toggle = document.getElementById("city-clock-format-toggle");
  const menu = document.getElementById("city-clock-format-options");
  const options = Array.from(menu.querySelectorAll("button"));
  const control = menu.parentElement;

  function updateOptions() {
    for (const option of options) {
      option.setAttribute("aria-checked", String(option.dataset.clockFormat === format.value));
    }
  }

  function open() {
    menu.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    (options.find((option) => option.dataset.clockFormat === format.value) || options[0]).focus();
  }

  function close(restoreFocus = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) toggle.focus();
  }

  toggle.addEventListener("click", () => {
    if (menu.hidden) open();
    else close(true);
  });

  toggle.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      open();
    }
  });

  menu.addEventListener("click", (event) => {
    const option = event.target.closest("[data-clock-format]");
    if (!option) return;
    format.value = option.dataset.clockFormat;
    format.dispatchEvent(new Event("change", { bubbles: true }));
    close(true);
  });

  menu.addEventListener("keydown", (event) => {
    const index = options.indexOf(document.activeElement);
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
        options[index === last ? 0 : index + 1].focus();
        break;
      case "ArrowUp":
        options[index <= 0 ? last : index - 1].focus();
        break;
      case "Home":
        options[0].focus();
        break;
      case "End":
        options[last].focus();
        break;
      case "Escape":
        event.stopPropagation();
        close(true);
        break;
      case "Tab":
        close(true);
        return;
      default:
        return;
    }
    event.preventDefault();
  });

  control.addEventListener("focusout", (event) => {
    if (!control.contains(event.relatedTarget)) close();
  });

  document.addEventListener("pointerdown", (event) => {
    if (!control.contains(event.target)) close();
  });

  format.addEventListener("change", updateOptions);
  updateOptions();
})();
