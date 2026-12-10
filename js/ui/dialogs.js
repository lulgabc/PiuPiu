import { tr } from "../core/state.js";

const dialogMeta = new WeakMap();
let armedButton = null;
let armedTimer = 0;
let supportsDisplayTransition;

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    supportsDisplayTransition = false;
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.CSS?.supports?.("overlay", "auto")) &&
    canTransitionDisplay()
  );
}

export function clearArmedDelete() {
  if (armedTimer) {
    clearTimeout(armedTimer);
    armedTimer = 0;
  }
  if (armedButton) {
    delete armedButton.dataset.confirmArmed;
    armedButton.classList.remove("is-armed");
    if (armedButton._origNodes) {
      armedButton.replaceChildren(...armedButton._origNodes);
      delete armedButton._origNodes;
    }
    if (armedButton._origAria !== undefined) {
      armedButton.setAttribute("aria-label", armedButton._origAria);
      delete armedButton._origAria;
    }
    armedButton = null;
  }
}

export function armOrConfirmDelete(button, onConfirm, confirmKey = "player.confirmDelete") {
  if (!button) return false;
  if (button.dataset.confirmArmed === "true") {
    clearArmedDelete();
    onConfirm();
    return true;
  }
  clearArmedDelete();
  armedButton = button;
  button.dataset.confirmArmed = "true";
  button.classList.add("is-armed");
  button._origNodes = Array.from(button.childNodes);
  button._origAria = button.getAttribute("aria-label") || "";
  const label = tr(confirmKey);
  button.textContent = label;
  button.setAttribute("aria-label", label);
  armedTimer = window.setTimeout(() => {
    clearArmedDelete();
  }, 3000);
  return false;
}

export function isDialogOpen(el) {
  if (!el) return false;
  if (el.tagName === "DIALOG") return Boolean(el.open);
  return !el.classList.contains("is-hidden");
}

function restoreDialogFocus(dialogEl) {
  const meta = dialogMeta.get(dialogEl);
  if (!meta) return;
  const opener = meta.opener;
  meta.opener = null;
  if (
    opener &&
    document.contains(opener) &&
    !opener.classList.contains("is-hidden") &&
    typeof opener.focus === "function"
  ) {
    opener.focus({ preventScroll: true });
  }
}

function bindDialogOnce(dialogEl) {
  if (!dialogEl || dialogMeta.has(dialogEl)) return;
  const meta = { opener: null, onClose: null };
  dialogMeta.set(dialogEl, meta);

  dialogEl.addEventListener("cancel", (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeDialogModal(dialogEl);
    }
  });

  if (typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
    const isOutside = (event) => {
      const r = dialogEl.getBoundingClientRect();
      return (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      );
    };
    let pressedOutside = false;
    dialogEl.addEventListener("pointerdown", (event) => {
      if (!isDialogOpen(dialogEl)) return;
      pressedOutside = isOutside(event);
    });
    dialogEl.addEventListener("pointerup", (event) => {
      if (!isDialogOpen(dialogEl)) return;
      if (pressedOutside && isOutside(event)) {
        closeDialogModal(dialogEl);
      }
      pressedOutside = false;
    });
  }

  dialogEl.addEventListener("close", () => {
    clearArmedDelete();
    dialogEl.removeAttribute("data-closing");
    if ("returnValue" in dialogEl) {
      dialogEl.returnValue = "";
    }
    if (typeof meta.onClose === "function") {
      try {
        meta.onClose();
      } catch {}
    }
    restoreDialogFocus(dialogEl);
  });
}

export function openDialogModal(dialogEl, { opener = null, focusEl = null, onClose = null } = {}) {
  if (!dialogEl) return;
  bindDialogOnce(dialogEl);
  const meta = dialogMeta.get(dialogEl);
  meta.opener =
    opener ||
    (document.activeElement &&
    document.activeElement !== document.body &&
    typeof document.activeElement.focus === "function"
      ? document.activeElement
      : null);
  meta.onClose = onClose || null;

  dialogEl.removeAttribute("data-closing");
  dialogEl.classList.remove("is-hidden");
  dialogEl.removeAttribute("aria-hidden");
  if (dialogEl.tagName === "DIALOG") {
    if (!dialogEl.open && typeof dialogEl.showModal === "function") {
      dialogEl.showModal();
    }
  }
  const card = dialogEl.firstElementChild;
  if (card) card.scrollTop = 0;

  if (focusEl && typeof focusEl.focus === "function") {
    window.setTimeout(() => {
      if (isDialogOpen(dialogEl)) {
        focusEl.focus({ preventScroll: true });
      }
    }, 0);
  }
}

export async function closeDialogModal(dialogEl) {
  if (!dialogEl || !isDialogOpen(dialogEl)) return;
  clearArmedDelete();
  if (dialogEl.tagName === "DIALOG" && typeof dialogEl.close === "function") {
    if (!supportsTopLayerExit() && typeof dialogEl.getAnimations === "function") {
      dialogEl.setAttribute("data-closing", "");
      const animations = dialogEl.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 350)),
        ]);
      }
      if (!dialogEl.hasAttribute("data-closing")) return;
      dialogEl.removeAttribute("data-closing");
    }
    if (dialogEl.open) dialogEl.close();
    return;
  }
  dialogEl.classList.add("is-hidden");
  dialogEl.setAttribute("aria-hidden", "true");
  restoreDialogFocus(dialogEl);
}
