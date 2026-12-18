/* Inspection request delivery via FormSubmit (AJAX).
   To change where requests are emailed, edit ONLY the address below. */
(function () {
  "use strict";
  var FORM_DESTINATION_EMAIL = "expertexterminatingaz@gmail.com"; // <-- swap in Gregg's email here later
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

  function val(id) { var el = document.querySelector(id); return el ? String(el.value).trim() : ""; }

  function showError() {
    confirmBox.hidden = true;
    form.hidden = false;
    if (alertBox) {
      alertBox.hidden = false;
      alertBox.textContent = "Sorry, we couldn't send your request. Please try again, or call or text (602) 722-2477 and we'll help you schedule.";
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
    if (honey && honey.value) { showSent(); return; } // spam bot caught by honeypot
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
        if (ok) showSent(); else showError();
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
