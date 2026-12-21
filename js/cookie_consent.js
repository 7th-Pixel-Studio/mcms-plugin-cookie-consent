/**
 * Cookie consent for MCMS.
 *
 * Shows a banner with equal Accept and Reject buttons until the visitor
 * chooses, remembers the choice in localStorage for the number of days set
 * in the plugin's settings, and reopens the banner from any element with
 * the plugin hook "cookie_consent:open" or any link to "#cookie-settings".
 *
 * Other scripts read the choice through window.MCMS.consent:
 *
 *   window.MCMS.consent.status();     // "accepted", "rejected" or "unset"
 *   window.MCMS.consent.accepted();   // true only after Accept
 *   window.MCMS.consent.onChange((status) => { ... });
 *   window.MCMS.consent.open();       // show the banner again
 *
 * and a "mcms:consent" event ({detail: {status}}) is sent on window each
 * time the visitor chooses.
 */
(() => {
  "use strict";

  const PLUGIN = "cookie_consent";
  const STORAGE_KEY = "mcms-consent";
  const DAY = 24 * 60 * 60 * 1000;

  /** @type {Record<string, any>} */
  const mcms = (window.MCMS = window.MCMS || {});
  if (mcms.consent) {
    return; // Loaded twice: keep the first.
  }

  /** @type {Record<string, unknown>} */
  const settings = typeof mcms.pluginSettings === "function" ? mcms.pluginSettings(PLUGIN) : {};

  /**
   * @param {string} name
   * @param {string} fallback
   * @returns {string}
   */
  const text = (name, fallback) => {
    const value = settings[name];
    return typeof value === "string" && value.trim() ? value : fallback;
  };

  const days = (() => {
    const value = Number(settings.days);
    return Number.isFinite(value) && value >= 1 ? Math.min(value, 395) : 180;
  })();

  /** @type {Set<(status: string) => void>} */
  const listeners = new Set();
  /** @type {string} */
  let status = "unset";
  /** @type {HTMLElement | null} */
  let banner = null;
  /** @type {Element | null} */
  let returnFocus = null;

  const read = () => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
      if (
        stored &&
        (stored.status === "accepted" || stored.status === "rejected") &&
        typeof stored.expires === "number" &&
        stored.expires > Date.now()
      ) {
        return stored.status;
      }
    } catch {
      // No storage (private mode, blocked): ask on each page.
    }
    return "unset";
  };

  /** @param {string} value */
  const write = (value) => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ status: value, expires: Date.now() + days * DAY }),
      );
    } catch {
      // The choice holds for this page only.
    }
  };

  const close = () => {
    if (!banner) {
      return;
    }
    banner.hidden = true;
    if (returnFocus instanceof HTMLElement && document.contains(returnFocus)) {
      returnFocus.focus();
    }
    returnFocus = null;
  };

  /** @param {string} value */
  const choose = (value) => {
    const changed = value !== status;
    status = value;
    write(value);
    close();
    if (!changed) {
      return;
    }
    listeners.forEach((listener) => {
      try {
        listener(value);
      } catch (error) {
        console.error(error);
      }
    });
    window.dispatchEvent(new CustomEvent("mcms:consent", { detail: { status: value } }));
  };

  /**
   * @param {string} label
   * @param {string} value
   */
  const button = (label, value) => {
    const element = document.createElement("button");
    element.type = "button";
    element.className = "mcms-consent__button";
    element.textContent = label;
    element.addEventListener("click", () => choose(value));
    return element;
  };

  const build = () => {
    const element = document.createElement("section");
    element.className = "mcms-consent";
    if (text("position", "bottom") === "top") {
      element.classList.add("mcms-consent--top");
    }
    element.setAttribute("aria-label", "Cookie consent");
    element.hidden = true;

    const message = document.createElement("p");
    message.className = "mcms-consent__message";
    message.id = "mcms-consent-message";
    message.textContent = text("message", "We use cookies.");
    element.setAttribute("aria-describedby", message.id);

    const policy = text("policy_url", "");
    if (policy) {
      const link = document.createElement("a");
      link.className = "mcms-consent__policy";
      // The setting is checked by MCMS (no javascript: addresses).
      link.href = policy;
      link.textContent = text("policy_label", "Privacy policy");
      message.append(" ", link);
    }

    const actions = document.createElement("div");
    actions.className = "mcms-consent__actions";
    actions.append(
      button(text("reject_label", "Reject"), "rejected"),
      button(text("accept_label", "Accept"), "accepted"),
    );

    element.append(message, actions);
    element.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && status !== "unset") {
        close();
      }
    });
    document.body.append(element);
    return element;
  };

  /** @param {boolean} focus */
  const show = (focus) => {
    if (!document.body) {
      return;
    }
    banner = banner || build();
    banner.hidden = false;
    if (focus) {
      returnFocus = document.activeElement;
      const first = banner.querySelector("button");
      if (first) {
        first.focus();
      }
    }
  };

  /** @param {Event} event */
  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target
      ? target.closest('[data-mcms-plugin="cookie_consent:open"], a[href="#cookie-settings"]')
      : null;
    if (trigger) {
      event.preventDefault();
      show(true);
    }
  };

  status = read();

  mcms.consent = Object.freeze({
    /** @returns {string} "accepted", "rejected" or "unset". */
    status: () => status,
    /** @returns {boolean} */
    accepted: () => status === "accepted",
    /**
     * @param {(status: string) => void} listener Called after each change.
     * @returns {() => void} Removes the listener.
     */
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    open: () => show(true),
  });

  document.addEventListener("click", onClick);

  const start = () => {
    if (status === "unset") {
      show(false);
    }
    if (window.location.hash === "#cookie-settings") {
      show(true);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
