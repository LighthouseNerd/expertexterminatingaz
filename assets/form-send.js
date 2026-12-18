/* Inspection request delivery via FormSubmit (AJAX) with multi-layer spam protection.
   To change where requests are emailed, edit ONLY the address below. */
(function () {
  "use strict";
  var FORM_DESTINATION_EMAIL = "Expert.gregg@gmail.com"; // Inspection requests are emailed here
  var ENDPOINT = "https://formsubmit.co/ajax/" + FORM_DESTINATION_EMAIL;
  var SUBJECT = "New Termite Inspection Request — Expert Exterminating";

  var form = document.querySelector("#inspect-form");
  var confirmBox = document.querySelector("#confirm");
  if (!form || !confirmBox) return;
  var alertBox = document.querySelector("#form-alert");
  var submitBtn = form.querySelector('button[type="submit"]');
  var submitLabel = submitBtn ? submitBtn.textContent : "";
  var honey = form.querySelector("#_honey");
  var sending = false;
  var sent = false;

  // --- Spam Protection Layer 1: Human timing + interaction check ---
  var loadedAt = Date.now();
  var hadHumanInput = false;
  ["pointerdown", "keydown", "touchstart"].forEach(function (evt) {
    form.addEventListener(evt, function () { hadHumanInput = true; }, { passive: true });
  });

  // --- Spam Protection Layer 2: Friendly randomized math check ---
  var mathA = 2 + Math.floor(Math.random() * 7); // 2..8
  var mathB = 1 + Math.floor(Math.random() * 7); // 1..7
  var expectedAnswer = mathA + mathB;

  var spamField = document.createElement("div");
  spamField.className = "field";
  spamField.innerHTML =
    '<label for="spam-check">Quick spam check: What is ' + mathA + " + " + mathB + '? <span class="req" aria-hidden="true">*</span></label>' +
    '<input id="spam-check" name="spam_check" type="text" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="Enter the number" required />' +
    '<p class="field-error" id="spam-check-error"></p>';

  if (submitBtn && submitBtn.parentNode === form) {
    form.insertBefore(spamField, submitBtn);
  } else {
    form.appendChild(spamField);
  }

  var spamInput = form.querySelector("#spam-check");
  var spamError = form.querySelector("#spam-check-error");

  function clearSpamError() {
    if (spamError) spamError.textContent = "";
    if (spamInput) spamInput.removeAttribute("aria-invalid");
  }

  if (spamInput) {
    spamInput.addEventListener("input", clearSpamError);
  }

  // Validate spam check BEFORE the site's main script reveals #confirm
  form.addEventListener("submit", function (e) {
    if (!spamInput) return;
    var raw = String(spamInput.value || "").trim();
    if (!/^\d+$/.test(raw) || parseInt(raw, 10) !== expectedAnswer) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (spamError) {
        spamError.textContent = "Please answer " + mathA + " + " + mathB + " so we know you're a real person.";
      }
      spamInput.setAttribute("aria-invalid", "true");
      spamInput.focus();
    } else {
      clearSpamError();
    }
  }, true);

  function val(id) { var el = document.querySelector(id); return el ? String(el.value).trim() : ""; }

  // --- Spam Protection Layer 3: Link / spam-phrase filter ---
  function looksLikeSpam(text) {
    if (!text) return false;
    var urlPattern = /(https?:\/\/|www\.|[a-z0-9-]+\.(ru|xyz|top|click|shop|bid|loan|work|gq|tk|ml|cf)\b)/i;
    var phrasePattern = /\b(seo\s+services|backlinks|rank\s+#?1|google\s+ranking|web\s+design\s+offer|crypto|bitcoin|casino|viagra|cialis|whatsapp\s*\+|telegram\s*@|guest\s+post|link\s+building|marketing\s+proposal)\b/i;
    return urlPattern.test(text) || phrasePattern.test(text);
  }

  // --- Spam Protection Layer 4: Browser session rate limit ---
  function isRateLimited() {
    try {
      var now = Date.now();
      var last = parseInt(sessionStorage.getItem("ee_last_submit") || "0", 10);
      var count = parseInt(sessionStorage.getItem("ee_submit_count") || "0", 10);
      if (count >= 2) return true;
      if (last && (now - last) < 30000) return true;
    } catch (_) {}
    return false;
  }

  function recordSubmit() {
    try {
      var count = parseInt(sessionStorage.getItem("ee_submit_count") || "0", 10);
      sessionStorage.setItem("ee_last_submit", String(Date.now()));
      sessionStorage.setItem("ee_submit_count", String(count + 1));
    } catch (_) {}
  }

  function showError(msg) {
    confirmBox.hidden = true;
    form.hidden = false;
    if (alertBox) {
      alertBox.hidden = false;
      alertBox.textContent = msg || "Sorry, we couldn't send your request. Please try again, or call or text (602) 722-2477 and we'll help you schedule.";
      alertBox.scrollIntoView({ block: "nearest" });
    }
    if (submitBtn) submitBtn.focus();
  }

  function setSending(on) {
    sending = on;
    if (submitBtn) {
      submitBtn.disabled = on;
      submitBtn.textContent = on ? "Sending…" : submitLabel;
      submitBtn.setAttribute("aria-busy", on ? "true" : "false");
    }
  }

  function showSent() {
    sent = true;
    form.hidden = true;
    confirmBox.hidden = false;
    var title = document.querySelector("#confirm-title");
    if (title) title.focus();
  }

  function send() {
    if (sending) return;

    // Silent bot traps: honeypot filled, submitted in <3s, no real input, or spam links/phrases
    var combinedText = [val("#name"), val("#time-note"), val("#notes")].join(" ");
    if ((honey && honey.value) || (Date.now() - loadedAt) < 3000 || !hadHumanInput || looksLikeSpam(combinedText)) {
      showSent();
      return;
    }

    if (isRateLimited()) {
      showError("We already received your request. If you need immediate help, please call or text (602) 722-2477.");
      return;
    }

    setSending(true);
    var consent = document.querySelector("#consent");
    var payload = {
      _subject: SUBJECT,
      _template: "table",
      _honey: honey ? honey.value : "",
      "Name": val("#name"),
      "Phone": val("#phone"),
      "City": val("#city"),
      "What they are seeing": val("#issue"),
      "Preferred callback time": val("#callback"),
      "Preferred time note": val("#time-note") || "None added",
      "Notes": val("#notes") || "None added",
      "Consent to callback/text": consent && consent.checked ? "Yes" : "No",
      "Consent given at": new Date().toLocaleString("en-US", { timeZone: "America/Phoenix" }) + " (Phoenix time)",
      "Page": window.location.href
    };
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        var ok = res.ok && (data.success === true || data.success === "true");
        setSending(false);
        if (ok) {
          recordSubmit();
          showSent();
        } else {
          showError();
        }
      });
    }).catch(function () {
      setSending(false);
      showError();
    });
  }

  // The site's own script validates the form and then reveals #confirm.
  // Hold that confirmation back until FormSubmit confirms delivery.
  new MutationObserver(function () {
    if (confirmBox.hidden) { sent = false; return; }
    if (sent) return;
    confirmBox.hidden = true;
    form.hidden = false;
    send();
  }).observe(confirmBox, { attributes: true, attributeFilter: ["hidden"] });
})();
