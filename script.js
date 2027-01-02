/* Combi Cafe: shared scripts (navigation, language toggle, studio inquiry form, footer year) */

(function () {
  "use strict";

  /* ---------- Language ---------- */

  var STORAGE_KEY = "combi-lang";
  var lang = "en";
  var root = document.documentElement;
  var metaDesc = document.querySelector('meta[name="description"]');
  var langBtn = document.querySelector("[data-lang-toggle]");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  var TEXT = {
    en: {
      openMenu: "Open menu",
      closeMenu: "Close menu",
      switchLabel: "Español",
      switchTo: "Cambiar a español",
      sending: "Sending...",
      sendLabel: "Send request",
      fixFields: "Please fix the highlighted fields and try again.",
      success: function (name) {
        return "Thanks, " + name + ". Your request is in. We will reply within one business day to confirm your studio time.";
      },
      sendError: "We could not send your request right now. Please try again, or email combicafergv@gmail.com and we will sort it out.",
      errors: {
        name: "Please enter your name.",
        email: "Please enter a valid email address.",
        phone: "Please enter a phone number with area code.",
        date: "Please choose a preferred date.",
        datePast: "Please choose today or a later date.",
        hours: "Enter 1 to 12 whole hours.",
        project: "Please choose a project type."
      }
    },
    es: {
      openMenu: "Abrir menú",
      closeMenu: "Cerrar menú",
      switchLabel: "English",
      switchTo: "Switch to English",
      sending: "Enviando...",
      sendLabel: "Enviar solicitud",
      fixFields: "Corrige los campos marcados e intenta de nuevo.",
      success: function (name) {
        return "Gracias, " + name + ". Recibimos tu solicitud. Te respondemos en un día hábil para confirmar tu horario en el estudio.";
      },
      sendError: "No pudimos enviar tu solicitud ahora. Intenta de nuevo o escribe a combicafergv@gmail.com y lo resolvemos.",
      errors: {
        name: "Escribe tu nombre.",
        email: "Escribe un correo válido.",
        phone: "Escribe un teléfono con clave de área (10 dígitos).",
        date: "Elige una fecha.",
        datePast: "Elige hoy o una fecha posterior.",
        hours: "Escribe de 1 a 12 horas completas.",
        project: "Elige un tipo de proyecto."
      }
    }
  };

  function t() {
    return TEXT[lang];
  }

  function updateYear() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  function swapAttr(el, attr, dataKey) {
    var enKey = "en" + dataKey;
    var esKey = "es" + dataKey;
    if (lang === "es") {
      if (typeof el.dataset[enKey] !== "string") el.dataset[enKey] = el.getAttribute(attr) || "";
      if (el.dataset[esKey]) el.setAttribute(attr, el.dataset[esKey]);
    } else if (typeof el.dataset[enKey] === "string") {
      el.setAttribute(attr, el.dataset[enKey]);
    }
  }

  function applyLanguage(next) {
    lang = next === "es" ? "es" : "en";
    root.lang = lang;

    if (root.dataset.esTitle) {
      if (!root.dataset.enTitle) root.dataset.enTitle = document.title;
      document.title = lang === "es" ? root.dataset.esTitle : root.dataset.enTitle;
    }

    if (metaDesc && root.dataset.esDesc) {
      if (!metaDesc.dataset.enDesc) metaDesc.dataset.enDesc = metaDesc.getAttribute("content") || "";
      metaDesc.setAttribute("content", lang === "es" ? root.dataset.esDesc : metaDesc.dataset.enDesc);
    }

    document.querySelectorAll("[data-es]").forEach(function (el) {
      if (typeof el.dataset.en === "undefined") el.dataset.en = el.innerHTML;
      el.innerHTML = lang === "es" ? el.dataset.es : el.dataset.en;
    });

    document.querySelectorAll("[data-es-alt]").forEach(function (el) {
      swapAttr(el, "alt", "Alt");
    });

    document.querySelectorAll("[data-es-aria-label]").forEach(function (el) {
      swapAttr(el, "aria-label", "AriaLabel");
    });

    if (langBtn) {
      langBtn.textContent = t().switchLabel;
      langBtn.setAttribute("aria-label", t().switchTo);
    }

    if (toggle) {
      var isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-label", isOpen ? t().closeMenu : t().openMenu);
    }

    updateYear();
  }

  if (langBtn) {
    var stored = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      stored = null;
    }
    if (stored === "es") applyLanguage("es");

    langBtn.addEventListener("click", function () {
      var next = lang === "es" ? "en" : "es";
      applyLanguage(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {
        /* storage not available, keep the switch for this page only */
      }
    });
  }

  /* ---------- Mobile navigation ---------- */

  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? t().closeMenu : t().openMenu);
    nav.classList.toggle("is-open", open);
    var headerEl = document.querySelector(".site-header");
    if (headerEl) headerEl.classList.toggle("menu-open", open);
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setNav(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setNav(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setNav(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        toggle.getAttribute("aria-expanded") === "true" &&
        !event.target.closest(".site-nav") &&
        !event.target.closest(".nav-toggle")
      ) {
        setNav(false);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 960) setNav(false);
    });
  }

  /* ---------- Home hero: header state, parallax, scroll reveal ---------- */

  var reduceMotion = !!(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  var header = document.querySelector(".site-header");
  var heroMedia = document.querySelector(".hero-media");
  var isHome = document.body.classList.contains("home");
  var scrollQueued = false;

  function onScrollFrame() {
    scrollQueued = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (isHome && header) header.classList.toggle("is-scrolled", y > 40);
    if (heroMedia && !reduceMotion && window.innerWidth >= 720) {
      var shift = Math.min(y * 0.22, 56);
      heroMedia.style.transform = "translate3d(0, " + shift.toFixed(1) + "px, 0)";
    }
  }

  function queueScrollFrame() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  if (isHome) {
    window.addEventListener("scroll", queueScrollFrame, { passive: true });
    onScrollFrame();
  }

  var revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
    } else {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
      );
      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  /* ---------- Homepage edits from the admin page ---------- */

  function fillStrip(items) {
    var lists = document.querySelectorAll(".strip-list");
    if (!lists.length || !items || !items.length) return;
    lists.forEach(function (ul) {
      ul.replaceChildren();
      items.forEach(function (item) {
        var li = document.createElement("li");
        var en = item.en || "";
        var es = item.es || en;
        li.textContent = en;
        li.dataset.en = en;
        li.dataset.baseEn = en;
        li.dataset.baseEs = es || en;
        if (es) li.dataset.es = es;
        if (lang === "es" && es) li.textContent = es;
        ul.appendChild(li);
      });
    });
  }

  function fillCards(cards) {
    var order = ["coffee", "thrift", "studio", "about"];
    var figures = document.querySelectorAll(".tab-grid [data-rotator]");
    order.forEach(function (key, index) {
      var srcs = cards && cards[key];
      var fig = figures[index];
      if (!fig || !srcs || !srcs.length) return;
      var first = fig.querySelector("img");
      var alt = first ? first.getAttribute("alt") || "" : "";
      var esAlt = first && first.dataset.esAlt ? first.dataset.esAlt : "";
      fig.replaceChildren();
      srcs.forEach(function (src, i) {
        var img = document.createElement("img");
        img.src = src;
        img.alt = alt;
        if (esAlt) img.dataset.esAlt = esAlt;
        img.width = 800;
        img.height = 1000;
        img.decoding = "async";
        if (i === 0) img.className = "is-active";
        else img.loading = "lazy";
        fig.appendChild(img);
      });
    });
  }

  function applySiteContent(content) {
    if (!content) return;
    if (content.strip) fillStrip(content.strip);
    if (content.cards) fillCards(content.cards);
  }

  /* ---------- Rotating photos and facts ---------- */

  function startRotators() {
    if (startRotators.done) return;
    startRotators.done = true;
    var rotators = document.querySelectorAll("[data-rotator]");
    if (rotators.length && !reduceMotion) {
      rotators.forEach(function (fig, index) {
        var imgs = fig.querySelectorAll("img");
        if (imgs.length < 2) return;
        var current = 0;
        var step = function () {
          imgs[current].classList.remove("is-active");
          current = (current + 1) % imgs.length;
          imgs[current].classList.add("is-active");
        };
        window.setTimeout(function () {
          window.setInterval(step, 4200);
        }, 1800 + index * 650);
      });
    }
  }

  var contentController = new AbortController();
  var contentTimer = window.setTimeout(function () {
    contentController.abort();
  }, 2000);

  fetch("/api/site-content", { cache: "no-store", signal: contentController.signal })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      window.__siteBundle = data;
      if (data && data.content) applySiteContent(data.content);
      applyPageEdits(data && data.content);
    })
    .catch(function () {})
    .then(function () {
      window.clearTimeout(contentTimer);
      startRotators();
      setupPageEditor(window.__siteBundle || null);
    });

  var factBox = document.querySelector("[data-facts]");
  if (factBox) {
    var factSlides = factBox.querySelectorAll(".fact-slide");
    var factCount = factBox.querySelector("[data-fact-count]");
    var factIndex = 0;
    var factTimer = null;
    var showFact = function (n) {
      factIndex = (n + factSlides.length) % factSlides.length;
      factSlides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === factIndex);
      });
      if (factCount) factCount.textContent = factIndex + 1 + " / " + factSlides.length;
    };
    var stopFacts = function () {
      if (factTimer) {
        window.clearInterval(factTimer);
        factTimer = null;
      }
    };
    var startFacts = function () {
      if (reduceMotion || factSlides.length < 2) return;
      stopFacts();
      factTimer = window.setInterval(function () {
        showFact(factIndex + 1);
      }, 6500);
    };
    var factPrev = factBox.querySelector("[data-fact-prev]");
    var factNext = factBox.querySelector("[data-fact-next]");
    if (factPrev) {
      factPrev.addEventListener("click", function () {
        showFact(factIndex - 1);
        startFacts();
      });
    }
    if (factNext) {
      factNext.addEventListener("click", function () {
        showFact(factIndex + 1);
        startFacts();
      });
    }
    factBox.addEventListener("mouseenter", stopFacts);
    factBox.addEventListener("mouseleave", startFacts);
    factBox.addEventListener("focusin", stopFacts);
    factBox.addEventListener("focusout", startFacts);
    startFacts();
  }

  /* ---------- Home hero: map choice menu ---------- */

  var mapBtn = document.querySelector("[data-map-toggle]");
  var mapMenu = mapBtn ? document.getElementById(mapBtn.getAttribute("aria-controls") || "") : null;
  if (mapBtn && mapMenu) {
    var setMapMenu = function (open) {
      mapBtn.setAttribute("aria-expanded", String(open));
      mapMenu.hidden = !open;
    };
    mapBtn.addEventListener("click", function () {
      setMapMenu(mapBtn.getAttribute("aria-expanded") !== "true");
    });
    mapMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMapMenu(false);
    });
    document.addEventListener("click", function (event) {
      if (mapBtn.getAttribute("aria-expanded") === "true" && !event.target.closest(".hero-map")) {
        setMapMenu(false);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && mapBtn.getAttribute("aria-expanded") === "true") {
        setMapMenu(false);
        mapBtn.focus();
      }
    });
  }

  /* ---------- On-page editor ---------- */

  var LIBRARY = [
    ["images/coffee.webp", "Latte"],
    ["images/matcha.webp", "Matcha"],
    ["images/espresso-shot.webp", "Espresso"],
    ["images/cafe-de-olla.webp", "Cafe de olla"],
    ["images/beans-bag.webp", "Coffee bag"],
    ["images/racks.webp", "Racks"],
    ["images/thrift.webp", "Thrift"],
    ["images/market-crowd.webp", "Market crowd"],
    ["images/market-van.webp", "Market van"],
    ["images/market-dj.webp", "Live music"],
    ["images/studio.webp", "Studio"],
    ["images/studio-set.webp", "Studio set"],
    ["images/studio-cover.webp", "Studio room"],
    ["images/maria.webp", "Maria"],
    ["images/hero.webp", "Window table"],
    ["images/hero-storefront.webp", "Storefront"],
    ["images/events-cover.webp", "Market"]
  ];

  function pageId() {
    var marked = document.body && document.body.dataset.page;
    if (marked) return marked;
    var part = location.pathname.split("/").filter(Boolean).pop() || "index.html";
    if (part.indexOf(".") === -1) return part === "index" ? "index.html" : part + ".html";
    return part;
  }

  function pageLang() {
    return document.documentElement.lang === "es" ? "es" : "en";
  }

  function ownText(el) {
    var text = "";
    for (var i = 0; i < el.childNodes.length; i++) {
      if (el.childNodes[i].nodeType === 3) text += el.childNodes[i].textContent;
    }
    return text.replace(/\s+/g, " ").trim();
  }

  function setOwnText(el, value) {
    var node = null;
    for (var i = 0; i < el.childNodes.length; i++) {
      if (el.childNodes[i].nodeType === 3 && el.childNodes[i].textContent.trim()) {
        node = el.childNodes[i];
        break;
      }
    }
    if (node) node.textContent = value;
    else if (!el.children.length) el.textContent = value;
  }

  function markFields() {
    var nodes = document.querySelectorAll("main h1, main h2, main h3, main p, main li, main figcaption, main dt, main dd, main small, main span, main a.btn, main a.text-link, main button.eyebrow");
    var index = 0;
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.closest("form, .strip-list, .edit-bar, .edit-pop, [data-no-edit]")) return;
      if (el.hasAttribute("data-no-edit")) return;
      if (!ownText(el) && !el.dataset.baseEn) return;
      if (!el.dataset.editKey) {
        el.dataset.editKey = "t" + index;
        el.dataset.baseEn = el.dataset.en || ownText(el);
        el.dataset.baseEs = el.dataset.es || "";
      }
      index += 1;
    });
    var imageIndex = 0;
    document.querySelectorAll("main img").forEach(function (img) {
      if (img.closest(".tab-grid")) return;
      if (!img.dataset.imgKey) img.dataset.imgKey = "i" + imageIndex;
      imageIndex += 1;
    });
  }

  function oneEmail(value) {
    return String(value || "").replace(/(combicafergv@gmail\.com)(?:[\s.]*\1)+/gi, "$1");
  }

  function applyPageEdits(content) {
    markFields();
    if (!content || !content.pages) return;
    var page = content.pages[pageId()];
    if (!page) return;
    document.querySelectorAll("[data-edit-key]").forEach(function (el) {
      var saved = page.texts && page.texts[el.dataset.editKey];
      if (!saved) return;
      var en = oneEmail(saved.en || "");
      var es = oneEmail(saved.es || "");
      el.dataset.baseEn = en;
      el.dataset.baseEs = es;
      if (en) el.dataset.en = en;
      if (es) el.dataset.es = es;
      var next = pageLang() === "es" && es ? es : (en || es);
      if (/combicafergv@gmail\.com/i.test(next)) el.textContent = next;
      else setOwnText(el, next);
    });
    document.querySelectorAll("[data-img-key]").forEach(function (img) {
      var src = page.images && page.images[img.dataset.imgKey];
      if (src) setImageSrc(img, src);
    });
  }

  function setImageSrc(img, src) {
    img.setAttribute("src", src);
    var picture = img.closest("picture");
    if (!picture) return;
    picture.querySelectorAll("source").forEach(function (source) {
      source.setAttribute("srcset", src);
    });
  }

  function snapshot(el) {
    var value = ownText(el) || el.textContent.replace(/\s+/g, " ").trim();
    if (!value) return;
    if (pageLang() === "es") el.dataset.baseEs = value;
    else el.dataset.baseEn = value;
  }

  function syncStripTwin(li) {
    var lists = document.querySelectorAll(".strip-list");
    if (!lists.length || li.parentElement !== lists[0]) return;
    var index = Array.prototype.indexOf.call(lists[0].children, li);
    var twin = lists[1] && lists[1].children[index];
    if (!twin) return;
    twin.textContent = li.textContent;
    twin.dataset.baseEn = li.dataset.baseEn || "";
    twin.dataset.baseEs = li.dataset.baseEs || "";
    twin.dataset.en = li.dataset.baseEn || twin.dataset.en || "";
    if (li.dataset.baseEs) twin.dataset.es = li.dataset.baseEs;
  }

  function readStrip() {
    var list = document.querySelector(".strip-list");
    if (!list) return null;
    return Array.prototype.map.call(list.children, function (li) {
      snapshot(li);
      return {
        en: li.dataset.baseEn || li.textContent.trim(),
        es: li.dataset.baseEs || li.dataset.baseEn || li.textContent.trim()
      };
    });
  }

  function readCards() {
    var order = ["coffee", "thrift", "studio", "about"];
    var figures = document.querySelectorAll(".tab-grid [data-rotator]");
    if (!figures.length) return null;
    var cards = {};
    order.forEach(function (key, index) {
      var fig = figures[index];
      cards[key] = fig ? Array.prototype.map.call(fig.querySelectorAll("img"), function (img) {
        return img.getAttribute("src");
      }) : [];
    });
    return cards;
  }

  function setupPageEditor(data) {
    if (pageId() === "admin.html" || document.getElementById("edit-bar")) return;
    fetch("/api/admin/session", { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (session) {
        if (!session || !session.ok) return;
        buildEditor(data || {});
      })
      .catch(function () {});
  }

  function buildEditor(data) {
    markFields();
    var editing = false;
    var dirty = false;
    var tools = document.querySelector(".nav-tools");
    if (!tools) return;

    var bar = document.createElement("div");
    bar.className = "edit-tools";
    bar.id = "edit-bar";
    bar.dataset.state = "live";
    bar.innerHTML = '<button type="button" class="edit-switch" id="edit-toggle" aria-pressed="false"><span class="edit-switch-knob" aria-hidden="true"></span><span class="edit-switch-label">Edit</span></button><span class="edit-status">Live</span><button type="button" class="btn btn-primary" id="edit-save" hidden>Save</button><button type="button" class="edit-out" id="edit-logout">Log out</button>';
    tools.insertBefore(bar, tools.firstChild);

    var pop = document.createElement("div");
    pop.className = "edit-pop";
    pop.innerHTML = '<p class="edit-pop-label"></p><input type="text" id="edit-pop-text" maxlength="600"><label class="edit-pop-file">Upload a photo<input type="file" id="edit-pop-file" accept="image/jpeg,image/png,image/webp,image/gif"></label><select id="edit-pop-library" aria-label="Choose an existing photo"></select>';
    document.body.appendChild(pop);
    var popText = pop.querySelector("#edit-pop-text");
    var popFile = pop.querySelector("#edit-pop-file");
    var popLibrary = pop.querySelector("#edit-pop-library");
    var popLabel = pop.querySelector(".edit-pop-label");
    var activeField = null;
    var activeImage = null;

    popLibrary.replaceChildren();
    var firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "Or choose an existing photo";
    popLibrary.appendChild(firstOption);
    LIBRARY.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item[0];
      option.textContent = item[1];
      popLibrary.appendChild(option);
    });
    ((data && data.uploads) || []).forEach(function (item) {
      var option = document.createElement("option");
      option.value = item.url;
      option.textContent = item.name;
      popLibrary.appendChild(option);
    });

    function setStatus(state, label) {
      bar.dataset.state = state;
      var labels = { live: "Live", editing: "Editing", unsaved: "Unsaved", saved: "Saved" };
      bar.querySelector(".edit-status").textContent = label || labels[state] || "Live";
    }

    function closePop() {
      pop.classList.remove("is-open");
      activeField = null;
      activeImage = null;
    }

    function markDirty() {
      dirty = true;
      setStatus("unsaved");
      bar.querySelector("#edit-save").hidden = false;
    }

    function setEditing(next) {
      editing = next;
      document.body.classList.toggle("is-editing", next);
      var toggle = bar.querySelector("#edit-toggle");
      toggle.setAttribute("aria-pressed", String(next));
      toggle.querySelector(".edit-switch-label").textContent = next ? "Editing" : "Edit";
      document.querySelectorAll("[data-edit-key]").forEach(function (el) {
        if (!el.children.length) el.contentEditable = next ? "plaintext-only" : "false";
      });
      var strip = document.querySelector(".strip-list");
      if (strip) {
        strip.querySelectorAll("li").forEach(function (li) {
          li.contentEditable = next ? "plaintext-only" : "false";
        });
      }
      closePop();
      bar.querySelector("#edit-save").hidden = true;
      setStatus(next ? "editing" : "live");
    }

    bar.querySelector("#edit-toggle").addEventListener("click", function () {
      if (editing && dirty && !window.confirm("Leave without saving?")) return;
      if (editing) dirty = false;
      setEditing(!editing);
    });

    document.addEventListener("input", function (event) {
      if (!editing) return;
      var field = event.target.closest("[data-edit-key]");
      var stripItem = event.target.closest(".strip-list li");
      if (field) {
        snapshot(field);
        markDirty();
      }
      if (stripItem) {
        snapshot(stripItem);
        syncStripTwin(stripItem);
        markDirty();
      }
    });

    if (langBtn) {
      langBtn.addEventListener("click", function () {
        document.querySelectorAll("[data-edit-key], .strip-list li").forEach(function (el) {
          snapshot(el);
          if (el.dataset.baseEn) el.dataset.en = el.dataset.baseEn;
          if (el.dataset.baseEs) el.dataset.es = el.dataset.baseEs;
        });
        window.setTimeout(function () {
          if (editing && !dirty) setStatus("editing");
        }, 0);
      }, true);
    }

    document.addEventListener("click", function (event) {
      if (!editing || event.target.closest(".edit-bar, .edit-pop")) return;
      if (event.target.closest("main a")) event.preventDefault();
      var image = event.target.closest("main img");
      if (image) {
        event.preventDefault();
        activeImage = image;
        activeField = null;
        popLabel.textContent = "Replace this photo";
        popText.hidden = true;
        popFile.parentElement.hidden = false;
        popLibrary.hidden = false;
        popLibrary.value = "";
        pop.classList.add("is-open");
        return;
      }
      var field = event.target.closest("[data-edit-key]");
      if (field && field.children.length) {
        activeField = field;
        activeImage = null;
        popLabel.textContent = pageLang() === "es" ? "Spanish" : "English";
        popText.hidden = false;
        popText.value = ownText(field);
        popFile.parentElement.hidden = true;
        popLibrary.hidden = true;
        pop.classList.add("is-open");
        popText.focus();
      } else {
        closePop();
      }
    }, true);

    popText.addEventListener("input", function () {
      if (!activeField) return;
      setOwnText(activeField, popText.value);
      snapshot(activeField);
      markDirty();
    });

    popLibrary.addEventListener("change", function () {
      if (!activeImage || !popLibrary.value) return;
      setImageSrc(activeImage, popLibrary.value);
      markDirty();
      closePop();
    });

    popFile.addEventListener("change", function () {
      var file = popFile.files && popFile.files[0];
      popFile.value = "";
      if (!file || !activeImage) return;
      setStatus("unsaved", "Uploading");
      fetch("/api/upload", {
        method: "POST",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "X-Filename": file.name
        },
        body: file
      })
        .then(function (res) { return res.json().then(function (body) { return { ok: res.ok, body: body }; }); })
        .then(function (result) {
          if (!result.ok) throw new Error(result.body.error || "Upload failed.");
          setImageSrc(activeImage, result.body.url);
          markDirty();
          setStatus("unsaved");
          closePop();
        })
        .catch(function () {
          setStatus("unsaved", "Try again");
        });
    });

    bar.querySelector("#edit-logout").addEventListener("click", function () {
      fetch("/api/admin/session", { method: "DELETE" }).finally(function () {
        window.location.reload();
      });
    });

    bar.querySelector("#edit-save").addEventListener("click", function () {
      document.querySelectorAll("[data-edit-key], .strip-list li").forEach(snapshot);
      var texts = {};
      document.querySelectorAll("[data-edit-key]").forEach(function (el) {
        texts[el.dataset.editKey] = {
          en: oneEmail(el.dataset.baseEn || ownText(el)),
          es: oneEmail(el.dataset.baseEs || "")
        };
      });
      var images = {};
      document.querySelectorAll("[data-img-key]").forEach(function (img) {
        images[img.dataset.imgKey] = img.getAttribute("src");
      });
      var payload = { page: pageId(), texts: texts, images: images };
      if (pageId() === "index.html") {
        var strip = readStrip();
        var cards = readCards();
        if (strip) payload.strip = strip;
        if (cards) payload.cards = cards;
      }
      setStatus("editing", "Saving");
      fetch("/api/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json().then(function (body) { return { ok: res.ok, body: body }; }); })
        .then(function (result) {
          if (!result.ok) throw new Error(result.body.error || "Could not save.");
          dirty = false;
          bar.querySelector("#edit-save").hidden = true;
          setStatus("saved");
        })
        .catch(function () {
          setStatus("unsaved", "Try again");
          bar.querySelector("#edit-save").hidden = false;
        });
    });

    if (pageId() === "index.html" && location.hash === "#edit") setEditing(true);
  }

  /* ---------- Footer year ---------- */

  updateYear();

  /* ---------- Studio inquiry form ---------- */

  // Change this path here or with the form's data-endpoint attribute.
  // The Cloudflare Pages Function or Resend endpoint should accept JSON
  // with the fields: name, email, phone, date, hours, project.
  var DEFAULT_ENDPOINT = "/api/studio-inquiry";

  var form = document.getElementById("studio-form");
  if (!form) return;

  var statusEl = document.getElementById("form-status");
  var submitBtn = form.querySelector("[data-submit]");
  var dateInput = form.querySelector("#date");

  // Do not allow dates in the past.
  if (dateInput) {
    var today = new Date();
    var pad = function (n) {
      return String(n).padStart(2, "0");
    };
    dateInput.min = today.getFullYear() + "-" + pad(today.getMonth() + 1) + "-" + pad(today.getDate());
  }

  // Each rule returns "" when valid, or a key in TEXT[lang].errors.
  var rules = {
    name: function (value) {
      return value.trim().length >= 2 ? "" : "name";
    },
    email: function (value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) ? "" : "email";
    },
    phone: function (value) {
      var digits = value.replace(/\D/g, "");
      return digits.length >= 10 ? "" : "phone";
    },
    date: function (value) {
      if (!value) return "date";
      if (dateInput && dateInput.min && value < dateInput.min) return "datePast";
      return "";
    },
    hours: function (value) {
      var n = Number(value);
      return Number.isInteger(n) && n >= 1 && n <= 12 ? "" : "hours";
    },
    project: function (value) {
      return value ? "" : "project";
    }
  };

  function setFieldError(name, message) {
    var input = form.elements[name];
    var errorEl = form.querySelector('[data-error-for="' + name + '"]');
    if (input) {
      if (message) {
        input.setAttribute("aria-invalid", "true");
        if (errorEl && errorEl.id) input.setAttribute("aria-describedby", errorEl.id);
      } else {
        input.removeAttribute("aria-invalid");
      }
    }
    if (errorEl) errorEl.textContent = message;
  }

  function validateField(name) {
    var input = form.elements[name];
    if (!input || !rules[name]) return true;
    var key = rules[name](input.value);
    setFieldError(name, key ? t().errors[key] : "");
    return !key;
  }

  Object.keys(rules).forEach(function (name) {
    var input = form.elements[name];
    if (!input) return;
    input.addEventListener("blur", function () {
      validateField(name);
    });
    input.addEventListener("input", function () {
      if (input.getAttribute("aria-invalid") === "true") validateField(name);
    });
    input.addEventListener("change", function () {
      if (input.getAttribute("aria-invalid") === "true") validateField(name);
    });
  });

  function showStatus(message, kind) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = "form-status" + (kind ? " is-" + kind : "");
  }

  function setSending(sending) {
    if (!submitBtn) return;
    submitBtn.disabled = sending;
    submitBtn.textContent = sending ? t().sending : t().sendLabel;
  }

  function buildPayload() {
    var data = new FormData(form);
    return {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      date: String(data.get("date") || ""),
      hours: Number(data.get("hours") || 0),
      project: String(data.get("project") || ""),
      occasion: String(data.get("occasion") || "").trim(),
      company: String(data.get("company") || ""),
      turnstile: turnstileToken()
    };
  }

  function turnstileToken() {
    var input = form.querySelector("[name='cf-turnstile-response']");
    return input ? String(input.value || "") : "";
  }

  var turnstileBox = document.getElementById("turnstile-box");
  fetch("/api/studio-inquiry", { headers: { Accept: "application/json" }, cache: "no-store" })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.siteKey || !turnstileBox) return;
      var script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = function () {
        if (!window.turnstile) return;
        turnstileBox.hidden = false;
        window.turnstile.render(turnstileBox, { sitekey: data.siteKey });
      };
      document.head.appendChild(script);
    })
    .catch(function () {});

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    showStatus("", "");

    // Honeypot: real visitors never see or fill this field.
    if (form.elements.company && form.elements.company.value) {
      showStatus(t().sendError, "error");
      return;
    }

    var firstInvalid = null;
    Object.keys(rules).forEach(function (name) {
      var ok = validateField(name);
      if (!ok && !firstInvalid) firstInvalid = form.elements[name];
    });

    if (firstInvalid) {
      firstInvalid.focus();
      showStatus(t().fixFields, "error");
      return;
    }

    if (turnstileBox && !turnstileBox.hidden && !turnstileToken()) {
      showStatus(pageLang() === "es" ? "Completa la verificación y vuelve a enviar." : "Complete the spam check, then send it again.", "error");
      return;
    }

    var endpoint = form.getAttribute("data-endpoint") || DEFAULT_ENDPOINT;
    var payload = buildPayload();
    setSending(true);

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) throw new Error(data.error || "Request failed");
          return data;
        });
      })
      .then(function () {
        form.reset();
        Object.keys(rules).forEach(function (name) {
          setFieldError(name, "");
        });
        showStatus(t().success(payload.name), "success");
      })
      .catch(function (error) {
        var message = error && error.message && error.message.length < 180 ? error.message : t().sendError;
        showStatus(message, "error");
      })
      .then(function () {
        setSending(false);
      });
  });
})();
