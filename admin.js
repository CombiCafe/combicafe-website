(function () {
  "use strict";

  var GROUPS = [
    { key: "coffee", label: "Coffee" },
    { key: "thrift", label: "Thrift" },
    { key: "studio", label: "Studio" },
    { key: "about", label: "About" }
  ];

  var LIBRARY = [
    ["images/coffee.webp", "Latte"],
    ["images/matcha.webp", "Matcha"],
    ["images/espresso-shot.webp", "Espresso shot"],
    ["images/espresso-bar.webp", "Espresso bar"],
    ["images/cafe-de-olla.webp", "Cafe de olla"],
    ["images/drinks-flatlay.webp", "Drinks"],
    ["images/beans-bag.webp", "Bean bag"],
    ["images/beans-open.webp", "Open beans"],
    ["images/racks.webp", "Clothing racks"],
    ["images/thrift.webp", "Thrift shopper"],
    ["images/market-crowd.webp", "Market crowd"],
    ["images/market-racks.webp", "Market racks"],
    ["images/market-van.webp", "Market van"],
    ["images/market-dj.webp", "Market DJ"],
    ["images/studio.webp", "Studio"],
    ["images/studio-set.webp", "Studio set"],
    ["images/studio-cover.webp", "Studio room"],
    ["images/maria.webp", "Maria"],
    ["images/hero.webp", "Window table"],
    ["images/hero-storefront.webp", "Storefront"],
    ["images/events-cover.webp", "Events"]
  ];

  var DEFAULTS = {
    strip: [
      { en: "Cafecito y chisme", es: "" },
      { en: "Fresh coffee beans, $20 a pound", es: "Café en grano, $20 la libra" },
      { en: "New thrift racks every week", es: "Racks nuevos cada semana" },
      { en: "Studio by the hour", es: "Estudio por hora" },
      { en: "McAllen, Texas", es: "McAllen, Texas" }
    ],
    cards: {
      coffee: ["images/coffee.webp", "images/matcha.webp", "images/espresso-shot.webp"],
      thrift: ["images/racks.webp", "images/thrift.webp", "images/market-crowd.webp"],
      studio: ["images/studio.webp", "images/studio-set.webp", "images/studio-cover.webp"],
      about: ["images/maria.webp", "images/hero.webp"]
    }
  };

  var state = {
    ready: false,
    uploads: [],
    strip: DEFAULTS.strip.map(copyLine),
    cards: copyCards(DEFAULTS.cards)
  };

  var loginCard = document.getElementById("login-card");
  var editor = document.getElementById("editor");
  var loginNote = document.getElementById("login-note");
  var saveNote = document.getElementById("save-note");
  var pinForm = document.getElementById("pin-form");
  var logoutBtn = document.getElementById("logout");

  function copyLine(item) {
    return { en: item.en || "", es: item.es || "" };
  }

  function copyCards(cards) {
    var next = {};
    GROUPS.forEach(function (group) {
      next[group.key] = (cards[group.key] || []).slice();
    });
    return next;
  }

  function note(el, message, bad) {
    el.textContent = message || "";
    el.classList.toggle("is-bad", !!bad);
  }

  function labelFor(src) {
    for (var i = 0; i < LIBRARY.length; i++) {
      if (LIBRARY[i][0] === src) return LIBRARY[i][1];
    }
    for (var j = 0; j < state.uploads.length; j++) {
      if (state.uploads[j].url === src) return state.uploads[j].name;
    }
    return "Photo";
  }

  function renderStrip() {
    var list = document.getElementById("strip-list");
    list.replaceChildren();
    state.strip.forEach(function (item, index) {
      var row = document.createElement("div");
      row.className = "line-row";

      var en = field(item.en, "English", function (value) { state.strip[index].en = value; });
      var es = field(item.es, "Spanish", function (value) { state.strip[index].es = value; });
      row.append(en, es);
      row.append(icon("↑", "Move line up", function () { move(state.strip, index, -1); renderStrip(); }));
      row.append(icon("↓", "Move line down", function () { move(state.strip, index, 1); renderStrip(); }));
      row.append(icon("×", "Remove line", function () {
        if (state.strip.length === 1) return;
        state.strip.splice(index, 1);
        renderStrip();
      }));
      list.appendChild(row);
    });
  }

  function field(value, placeholder, onInput) {
    var input = document.createElement("input");
    input.type = "text";
    input.maxLength = 80;
    input.placeholder = placeholder;
    input.value = value;
    input.setAttribute("aria-label", placeholder);
    input.addEventListener("input", function () { onInput(input.value); });
    return input;
  }

  function icon(text, label, onClick) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "icon-btn";
    button.textContent = text;
    button.setAttribute("aria-label", label);
    button.addEventListener("click", onClick);
    return button;
  }

  function move(list, index, delta) {
    var next = index + delta;
    if (next < 0 || next >= list.length) return;
    var item = list[index];
    list.splice(index, 1);
    list.splice(next, 0, item);
  }

  function renderPhotos() {
    var root = document.getElementById("photo-groups");
    root.replaceChildren();
    GROUPS.forEach(function (group) {
      var section = document.createElement("div");
      section.className = "photo-group";
      var title = document.createElement("h3");
      title.textContent = group.label;
      section.appendChild(title);

      state.cards[group.key].forEach(function (src, index) {
        var row = document.createElement("div");
        row.className = "photo-row";
        var img = document.createElement("img");
        img.className = "thumb";
        img.alt = "";
        img.src = src;
        var name = document.createElement("span");
        name.textContent = labelFor(src);
        row.append(img, name);
        row.append(icon("↑", "Move photo up", function () {
          move(state.cards[group.key], index, -1);
          renderPhotos();
        }));
        row.append(icon("↓", "Move photo down", function () {
          move(state.cards[group.key], index, 1);
          renderPhotos();
        }));
        row.append(icon("×", "Remove photo from this box", function () {
          if (state.cards[group.key].length === 1) return;
          state.cards[group.key].splice(index, 1);
          renderPhotos();
        }));
        section.appendChild(row);
      });

      var tools = document.createElement("div");
      tools.className = "photo-tools";
      var select = document.createElement("select");
      select.setAttribute("aria-label", "Add an existing " + group.label + " photo");
      var placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Add an existing photo";
      select.appendChild(placeholder);
      libraryOptions().forEach(function (item) {
        var option = document.createElement("option");
        option.value = item.src;
        option.textContent = item.label;
        select.appendChild(option);
      });
      select.addEventListener("change", function () {
        if (!select.value) return;
        addPhoto(group.key, select.value);
        select.value = "";
      });

      var upload = document.createElement("input");
      upload.type = "file";
      upload.accept = "image/jpeg,image/png,image/webp,image/gif";
      upload.setAttribute("aria-label", "Upload a photo for " + group.label);
      upload.addEventListener("change", function () {
        var file = upload.files && upload.files[0];
        upload.value = "";
        if (file) uploadPhoto(group.key, file);
      });

      tools.append(select, upload);
      section.appendChild(tools);
      root.appendChild(section);
    });
  }

  function libraryOptions() {
    var options = LIBRARY.map(function (item) {
      return { src: item[0], label: item[1] };
    });
    state.uploads.forEach(function (item) {
      options.push({ src: item.url, label: item.name });
    });
    return options;
  }

  function addPhoto(key, src) {
    if (state.cards[key].indexOf(src) !== -1) return;
    if (state.cards[key].length >= 8) {
      note(saveNote, "Each box can hold 8 photos.", true);
      return;
    }
    state.cards[key].push(src);
    renderPhotos();
  }

  function uploadPhoto(key, file) {
    note(saveNote, "Uploading…", false);
    fetch("/api/upload", {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-Filename": file.name
      },
      body: file
    })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) {
          if (result.data.needsKv) document.getElementById("setup-note").hidden = false;
          throw new Error(result.data.error || "Upload failed.");
        }
        state.uploads.push(result.data);
        addPhoto(key, result.data.url);
        note(saveNote, "Photo added. Save when you are ready.", false);
      })
      .catch(function (error) {
        note(saveNote, error.message, true);
      });
  }

  function showEditor() {
    loginCard.hidden = true;
    editor.hidden = false;
    logoutBtn.hidden = false;
    renderStrip();
    renderPhotos();
  }

  function loadContent() {
    return fetch("/api/site-content", { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        state.ready = !!data.ready;
        state.uploads = data.uploads || [];
        document.getElementById("setup-note").hidden = state.ready;
        if (data.content && data.content.strip) state.strip = data.content.strip.map(copyLine);
        if (data.content && data.content.cards) state.cards = copyCards(data.content.cards);
      });
  }

  document.getElementById("send-pin").addEventListener("click", function () {
    note(loginNote, "Sending…", false);
    fetch("/api/admin/pin", { method: "POST" })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) throw new Error(result.data.error || "Could not send the PIN.");
        pinForm.hidden = false;
        note(loginNote, "Sent to " + result.data.sentTo + ". It can take a minute to arrive.", false);
        document.getElementById("pin").focus();
      })
      .catch(function (error) {
        note(loginNote, error.message, true);
      });
  });

  pinForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var pin = document.getElementById("pin").value.trim();
    note(loginNote, "Checking…", false);
    fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: pin })
    })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) throw new Error(result.data.error || "That PIN did not work.");
        return loadContent();
      })
      .then(showEditor)
      .catch(function (error) {
        note(loginNote, error.message, true);
      });
  });

  document.getElementById("add-line").addEventListener("click", function () {
    if (state.strip.length >= 12) return;
    state.strip.push({ en: "", es: "" });
    renderStrip();
  });

  document.getElementById("save").addEventListener("click", function () {
    note(saveNote, "Saving…", false);
    fetch("/api/site-content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ strip: state.strip, cards: state.cards })
    })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) {
          if (result.data.needsKv) document.getElementById("setup-note").hidden = false;
          throw new Error(result.data.error || "Could not save.");
        }
        note(saveNote, "Saved. Refresh the homepage to see it.", false);
      })
      .catch(function (error) {
        note(saveNote, error.message, true);
      });
  });

  logoutBtn.addEventListener("click", function () {
    fetch("/api/admin/session", { method: "DELETE" }).finally(function () {
      window.location.reload();
    });
  });

  fetch("/api/admin/session", { cache: "no-store" })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (!data.ok) return;
      return loadContent().then(showEditor);
    })
    .catch(function () {});
})();
