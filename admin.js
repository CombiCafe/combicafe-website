(function () {
  "use strict";

  var loginNote = document.getElementById("login-note");
  var pinForm = document.getElementById("pin-form");

  function note(message, bad) {
    loginNote.textContent = message || "";
    loginNote.classList.toggle("is-bad", !!bad);
  }

  function enterSite() {
    window.location.replace("index.html#edit");
  }

  document.getElementById("send-pin").addEventListener("click", function () {
    note("Sending…", false);
    fetch("/api/admin/pin", { method: "POST" })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) throw new Error(result.data.error || "Could not send the PIN.");
        pinForm.hidden = false;
        note("Sent to " + result.data.sentTo + ". It can take a minute to arrive.", false);
        document.getElementById("pin").focus();
      })
      .catch(function (error) {
        note(error.message, true);
      });
  });

  pinForm.addEventListener("submit", function (event) {
    event.preventDefault();
    note("Checking…", false);
    fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: document.getElementById("pin").value.trim() })
    })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) throw new Error(result.data.error || "That PIN did not work.");
        enterSite();
      })
      .catch(function (error) { note(error.message, true); });
  });

  var logoutBtn = document.getElementById("logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      fetch("/api/admin/session", { method: "DELETE" }).finally(function () {
        window.location.reload();
      });
    });
  }

  fetch("/api/admin/session", { cache: "no-store" })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data.ok) enterSite();
    })
    .catch(function () {});
})();
