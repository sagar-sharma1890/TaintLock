(() => {
  const controllerKey = "__taintlockProtectionController";
  const existingController = globalThis[controllerKey];
  if (existingController) {
    existingController.enable();
    return;
  }

  let protectionEnabled = true;
  const openDialogs = new Set();

  const patterns = [
    { type: "Email", expression: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, replacement: "[EMAIL]" },
    { type: "Phone", expression: /\+?\d(?:[\s().-]*\d){6,14}/g, replacement: "[PHONE]" },
    { type: "API key", expression: /\b(?:sk|pk|api)[_-](?:demo[_-])?[A-Z0-9_-]{8,}\b/gi, replacement: "[API KEY]" }
  ];

  const getTextFields = (form) => Array.from(form.querySelectorAll("input, textarea")).filter((field) => {
    if (field instanceof HTMLTextAreaElement) return true;
    return ["text", "email", "tel", "search", "url"].includes(field.type);
  });

  const inspectFields = (fields, destination) => {
    const found = new Set();
    const fieldsWithSignals = [];

    for (const field of fields) {
      const value = field.value || "";
      const fieldSignals = [];
      for (const pattern of patterns) {
        const expression = new RegExp(pattern.expression.source, pattern.expression.flags);
        if (expression.test(value)) {
          found.add(pattern.type);
          fieldSignals.push(pattern.type);
        }
      }
      if (fieldSignals.length) fieldsWithSignals.push(field);
    }

    const signals = patterns.map((pattern) => pattern.type).filter((type) => found.has(type));
    const risk = signals.includes("API key")
      ? "critical"
      : signals.length && destination !== location.hostname
        ? "high"
        : signals.length
          ? "medium"
          : "low";
    return { signals, risk, fieldsWithSignals };
  };

  const recordEvent = (signals, risk, decision, destination) => {
    chrome.runtime.sendMessage({
      type: "TAINTLOCK_EVENT",
      summary: { signals, risk, decision, destination }
    }).catch(() => {});
  };

  const maskSensitiveValues = (fields) => {
    for (const field of fields) {
      let maskedValue = field.value || "";
      for (const pattern of patterns) {
        maskedValue = maskedValue.replace(
          new RegExp(pattern.expression.source, pattern.expression.flags),
          pattern.replacement
        );
      }
      field.value = maskedValue;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };

  const resumeForm = (form, submitter) => {
    form.dataset.taintlockApproved = "true";
    if (submitter instanceof HTMLElement && submitter.form === form) form.requestSubmit(submitter);
    else form.requestSubmit();
  };

  const showStatus = (form, message, kind) => {
    const status = form.closest("[data-taintlock-local-demo]")?.querySelector("[data-demo-status]");
    if (status) {
      status.textContent = message;
      status.dataset.kind = kind;
      return;
    }

    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      .notice { position: fixed; right: 18px; bottom: 18px; z-index: 2147483647; max-width: min(380px, calc(100vw - 36px)); padding: 13px 16px; border: 1px solid ${kind === "error" ? "#8c5a50" : "#3c7860"}; border-radius: 11px; background: #111c2b; color: ${kind === "error" ? "#ffd8d1" : "#d5f2df"}; box-shadow: 0 14px 40px rgba(0, 0, 0, .3); font: 600 12px/1.5 system-ui, sans-serif; }
      @media (prefers-reduced-motion: no-preference) { .notice { animation: enter .18s ease-out; } @keyframes enter { from { opacity: 0; transform: translateY(6px); } } }
    `;
    const notice = document.createElement("div");
    notice.className = "notice";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    notice.textContent = message;
    shadow.append(style, notice);
    document.documentElement.append(host);
    window.setTimeout(() => host.remove(), 4200);
  };

  const showDecisionDialog = ({ form, signals, risk, fieldsWithSignals, destination, submitter }) => {
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      .veil { position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center; padding: 20px; background: rgba(4, 10, 17, .72); font: 14px/1.5 system-ui, sans-serif; }
      .dialog { width: min(440px, 100%); padding: 25px; border: 1px solid #34485d; border-radius: 18px; background: #111c2b; color: #edf2f7; box-shadow: 0 24px 80px rgba(0, 0, 0, .42); }
      .eyebrow { margin: 0 0 9px; color: #83c7d4; font-size: 10px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
      h2 { margin: 0 0 8px; font-size: 23px; letter-spacing: -.04em; }
      p { margin: 0 0 16px; color: #b8c3ce; }
      .risk { display: inline-flex; margin: 0 0 15px; padding: 5px 10px; border: 1px solid #8c5a50; border-radius: 999px; background: #39272a; color: #f0aaa0; font-size: 11px; font-weight: 750; text-transform: uppercase; }
      .flow { display: flex; flex-wrap: wrap; gap: 7px; margin: 0 0 15px; color: #a5b1c0; font-size: 10px; }
      .flow span { padding: 5px 8px; border: 1px solid #293849; border-radius: 7px; background: #0b121c; overflow-wrap: anywhere; }
      .signals { margin: 0 0 18px; padding: 13px 14px; border: 1px solid #293849; border-radius: 10px; background: #0b121c; }
      .signals b { display: block; margin-bottom: 3px; color: #edf2f7; font-size: 12px; }
      .signals span { color: #a5b1c0; font-size: 12px; }
      .local-note { margin: 0 0 19px; color: #8dcba0; font-size: 11px; }
      .actions { display: grid; gap: 9px; }
      button { min-height: 42px; padding: 0 14px; border: 1px solid #3a5264; border-radius: 9px; background: #182737; color: #edf2f7; cursor: pointer; font: 700 12px system-ui, sans-serif; }
      button:hover, button:focus-visible { border-color: #83c7d4; outline: 2px solid rgba(131, 199, 212, .35); outline-offset: 1px; }
      button.primary { border-color: #246d85; background: #246d85; }
      button.danger { border-color: #8c5a50; background: #39272a; color: #ffd8d1; }
      @media (prefers-reduced-motion: no-preference) { .dialog { animation: enter .18s ease-out; } @keyframes enter { from { opacity: 0; transform: translateY(8px) scale(.98); } } }
    `;

    const veil = document.createElement("div");
    veil.className = "veil";
    veil.innerHTML = `
      <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="taintlock-dialog-title">
        <p class="eyebrow">TaintLock · form protection</p>
        <h2 id="taintlock-dialog-title">Sensitive details found</h2>
        <p>TaintLock detected these categories before the form submitted.</p>
        <span class="risk" data-risk></span>
        <div class="flow"><span data-source></span><span data-destination></span></div>
        <div class="signals"><b>Detected categories</b><span data-signals></span></div>
        <p class="local-note">Only categories, site, risk, and your decision are saved locally. Form values are not sent to TaintLock.</p>
        <div class="actions">
          <button type="button" class="danger" data-decision="blocked">Block submission</button>
          <button type="button" data-decision="masked">Mask details, then submit</button>
          <button type="button" class="primary" data-decision="allowed">Allow submission</button>
        </div>
      </section>
    `;
    shadow.append(style, veil);
    document.documentElement.append(host);
    openDialogs.add(host);
    shadow.querySelector("[data-risk]").textContent = `${risk} risk`;
    shadow.querySelector("[data-signals]").textContent = signals.join(" · ");
    shadow.querySelector("[data-source]").textContent = `Source: ${location.hostname}`;
    shadow.querySelector("[data-destination]").textContent = `Destination: ${destination}`;

    shadow.querySelectorAll("[data-decision]").forEach((button) => {
      button.addEventListener("click", () => {
        const decision = button.dataset.decision;
        if (decision === "blocked") {
          showStatus(form, "Blocked by TaintLock. The form was not submitted.", "error");
        } else {
          if (decision === "masked") maskSensitiveValues(fieldsWithSignals);
          if (form.hasAttribute("data-taintlock-local-demo")) {
            showStatus(
              form,
              decision === "masked"
                ? "Sensitive details were masked locally. No form data was sent."
                : "Allowed for this demo. The local form did not send anything.",
              "success"
            );
          } else {
            showStatus(form, decision === "masked" ? "Sensitive details masked. Submitting the edited form." : "Submission allowed by you.", "success");
            resumeForm(form, submitter);
          }
        }
        recordEvent(signals, risk, decision, destination);
        openDialogs.delete(host);
        host.remove();
      });
    });

    shadow.querySelector("button").focus();
  };

  document.addEventListener("submit", (event) => {
    if (!protectionEnabled) return;
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.dataset.taintlockApproved === "true") {
      delete form.dataset.taintlockApproved;
      return;
    }

    let destination = location.hostname;
    try {
      destination = new URL(form.getAttribute("action") || location.href, location.href).hostname || location.hostname;
    } catch {
      destination = location.hostname;
    }

    const result = inspectFields(getTextFields(form), destination);
    if (!result.signals.length) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    showDecisionDialog({ ...result, form, destination, submitter: event.submitter });
  }, true);

  const disable = () => {
    protectionEnabled = false;
    openDialogs.forEach((host) => host.remove());
    openDialogs.clear();
  };
  const enable = () => { protectionEnabled = true; };
  globalThis[controllerKey] = { enable, disable };

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "TAINTLOCK_SET_ENABLED") return;
    if (message.enabled) enable();
    else disable();
    sendResponse({ ok: true });
  });
})();
