(function () {
  "use strict";

  const SUPPORTED_LANGS = ["ko", "en", "zh", "mn"];
  const STORAGE_KEY = "nextstar_lang";

  function resolvePath(obj, path) {
    return path.split(".").reduce((acc, part) => {
      if (acc === undefined || acc === null) return undefined;
      return acc[part];
    }, obj);
  }

  function getInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get("lang") || "").toLowerCase();
    if (SUPPORTED_LANGS.includes(urlLang)) return urlLang;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (SUPPORTED_LANGS.includes(saved)) return saved;
    } catch (_) {}

    return "ko";
  }

  function applyLanguage(lang) {
    const dict = window.NEXTSTAR_I18N && window.NEXTSTAR_I18N[lang];
    if (!dict) return;

    document.documentElement.lang = lang;
    if (dict.metaTitle) {
      document.title = dict.metaTitle;
    }

    // Update all elements with data-i18n
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = resolvePath(dict, key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    // Update all elements with data-i18n-list (renders <li> items)
    document.querySelectorAll("[data-i18n-list]").forEach((el) => {
      const key = el.getAttribute("data-i18n-list");
      const arr = resolvePath(dict, key);
      if (Array.isArray(arr)) {
        el.innerHTML = "";
        arr.forEach((item) => {
          const li = document.createElement("li");
          li.textContent = item;
          el.appendChild(li);
        });
      }
    });

    // Update HUITI top spec list (name = spec)
    const huitiSpecList = document.getElementById("huiti-spec-list");
    if (huitiSpecList && dict.p21 && Array.isArray(dict.p21.items)) {
      huitiSpecList.innerHTML = "";
      dict.p21.items.forEach((item) => {
        const li = document.createElement("li");
        const span = document.createElement("span");
        span.textContent = item.spec;
        li.appendChild(document.createTextNode("- " + item.name + " = "));
        li.appendChild(span);
        huitiSpecList.appendChild(li);
      });
    }

    // Update active state on language buttons
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const isMatch = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });

    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (_) {}

    // Update URL query without reload
    if (window.history && window.history.replaceState) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", lang);
        window.history.replaceState({}, "", url.toString());
      } catch (_) {}
    }
  }

  function setupNavigation() {
    const header = document.getElementById("site-header");
    const progressBar = document.getElementById("scroll-progress");
    const backToTop = document.getElementById("back-to-top");
    const menuToggle = document.getElementById("menu-toggle");
    const mobileDrawer = document.getElementById("mobile-drawer");
    const sections = ["sec-company", "sec-tech", "sec-products", "sec-market", "sec-vision"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    function onScroll() {
      const scrollY = window.scrollY || window.pageYOffset;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;

      if (progressBar) progressBar.style.width = pct + "%";
      if (header) header.classList.toggle("scrolled", scrollY > 40);
      if (backToTop) backToTop.classList.toggle("visible", scrollY > 500);

      // Active section tracking
      let activeId = "";
      const offset = 140;
      for (const sec of sections) {
        if (sec.offsetTop - offset <= scrollY) {
          activeId = sec.id;
        }
      }
      document.querySelectorAll("[data-nav-target]").forEach((link) => {
        link.classList.toggle("active", link.getAttribute("data-nav-target") === activeId);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (backToTop) {
      backToTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    if (menuToggle && mobileDrawer) {
      menuToggle.addEventListener("click", () => {
        const isOpen = mobileDrawer.classList.toggle("open");
        menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });

      mobileDrawer.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          mobileDrawer.classList.remove("open");
          menuToggle.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  function setupLightbox() {
    const lightbox = document.getElementById("lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxClose = document.getElementById("lightbox-close");
    if (!lightbox || !lightboxImg) return;

    function close() {
      lightbox.classList.remove("open");
      lightboxImg.src = "";
      document.body.style.overflow = "";
    }

    document.querySelectorAll(".zoomable").forEach((el) => {
      el.addEventListener("click", () => {
        const img = el.tagName === "IMG" ? el : el.querySelector("img");
        if (!img) return;
        lightboxImg.src = img.currentSrc || img.src;
        lightboxImg.alt = img.alt || "";
        lightbox.classList.add("open");
        document.body.style.overflow = "hidden";
      });
    });

    if (lightboxClose) lightboxClose.addEventListener("click", close);
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("open")) close();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Bind language buttons
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang");
        if (SUPPORTED_LANGS.includes(lang)) {
          applyLanguage(lang);
        }
      });
    });

    applyLanguage(getInitialLang());
    setupNavigation();
    setupLightbox();
  });
})();
