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
        if (es && es !== en) li.dataset.es = es;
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
      if (data && data.content) applySiteContent(data.content);
    })
    .catch(function () {})
    .then(function () {
      window.clearTimeout(contentTimer);
      startRotators();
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
      company: String(data.get("company") || "")
    };
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    showStatus("", "");

    // Honeypot: real visitors never see or fill this field.
    if (form.elements.company && form.elements.company.value) return;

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

    var endpoint = form.getAttribute("data-endpoint") || DEFAULT_ENDPOINT;
    var payload = buildPayload();
    setSending(true);

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        if (!response.ok) throw new Error("Request failed with status " + response.status);
        return response;
      })
      .then(function () {
        form.reset();
        Object.keys(rules).forEach(function (name) {
          setFieldError(name, "");
        });
        showStatus(t().success(payload.name), "success");
      })
      .catch(function () {
        showStatus(t().sendError, "error");
      })
      .then(function () {
        setSending(false);
      });
  });
})();
