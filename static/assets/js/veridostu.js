/* VeriDostu navigation and catalog: no legacy external-search or layout animations. */
(() => {
  "use strict";
  const body = document.body;
  const sidebar = document.getElementById("sidebar");
  const toggle = document.getElementById("vd-menu-toggle");
  const overlay = document.getElementById("vd-menu-overlay");
  const close = document.getElementById("vd-sidebar-close");
  const mobile = window.matchMedia("(max-width: 767px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function setMenu(open) {
    sidebar.classList.toggle("is-open", open);
    sidebar.classList.toggle("mini-sidebar", !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      open ? "Yan menüyü kapat" : "Yan menüyü aç",
    );
    overlay.hidden = !open;
    close.hidden = !open;
    if (!open) {
      document.getElementById("vd-category-links").hidden = true;
      document
        .getElementById("vd-categories-toggle")
        .setAttribute("aria-expanded", "false");
    }
    body.classList.toggle("vd-menu-open", open && mobile.matches);
    sidebar.inert = mobile.matches && !open;
  }
  toggle.addEventListener("click", () =>
    setMenu(!sidebar.classList.contains("is-open")),
  );
  overlay.addEventListener("click", () => setMenu(false));
  close.addEventListener("click", () => {
    setMenu(false);
    toggle.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
    // Mobile menu is an overlay: keep keyboard focus in its controls until closed.
    if (
      event.key === "Tab" &&
      mobile.matches &&
      sidebar.classList.contains("is-open")
    ) {
      const links = [toggle, ...sidebar.querySelectorAll("a,button")].filter(
        (el) => el.getClientRects().length,
      );
      const first = links[0],
        last = links[links.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  mobile.addEventListener("change", () => setMenu(false));
  setMenu(false);
  const categories = document.getElementById("vd-categories-toggle");
  categories.addEventListener("click", (event) => {
    event.preventDefault();
    const list = document.getElementById("vd-category-links");
    const open = categories.getAttribute("aria-expanded") !== "true";
    if (open) setMenu(true);
    categories.setAttribute("aria-expanded", String(open));
    list.hidden = !open;
  });

  const themeButton = document.getElementById("vd-theme");
  function setTheme(dark) {
    body.classList.toggle("io-black-mode", dark);
    body.classList.toggle("io-grey-mode", !dark);
    themeButton.setAttribute(
      "aria-label",
      dark ? "Açık temaya geç" : "Koyu temaya geç",
    );
    themeButton.innerHTML = `<i class="mode-ico iconfont icon-${dark ? "light" : "night"}" aria-hidden="true"></i>`;
  }
  let savedTheme;
  try {
    savedTheme = localStorage.getItem("vd-theme");
  } catch {
    /* Storage can be disabled. */
  }
  setTheme(savedTheme === "dark");
  themeButton.addEventListener("click", () => {
    const dark = !body.classList.contains("io-black-mode");
    setTheme(dark);
    try {
      localStorage.setItem("vd-theme", dark ? "dark" : "light");
    } catch {
      /* Optional preference. */
    }
  });
  document.querySelectorAll("img[data-fallback]").forEach((img) => {
    const fallback = () => {
      if (img.src !== new URL(img.dataset.fallback, location.href).href)
        img.src = img.dataset.fallback;
    };
    img.addEventListener("error", fallback, { once: true });
    if (img.complete && img.naturalWidth === 0) fallback();
  });

  const search = document.getElementById("search-text");
  if (!search) return;
  const form = document.getElementById("vd-search");
  const count = document.getElementById("vd-count");
  const sections = ["vd-tools", "vd-models", "vd-prices", "vd-glossary"];
  const tabs = [...document.querySelectorAll("#vd-tabs button")];
  const cards = [...document.querySelectorAll("#vd-tools .url-card")];
  const groups = [...document.querySelectorAll(".vd-tool-group")];
  const normalize = (value) =>
    value
      .toLocaleLowerCase("tr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ı/g, "i");
  const haystacks = cards.map((card) =>
    normalize(card.textContent + " " + card.dataset.search),
  );
  let section = "vd-tools";
  let timer;
  function filter() {
    if (section !== "vd-tools") {
      const filters = {
        "vd-models": window.vdFilterModels,
        "vd-prices": window.vdFilterPrices,
        "vd-glossary": window.vdFilterGlossary,
      };
      if (filters[section]) filters[section](search.value);
      else count.textContent = "Bu bölümün verileri henüz alınamadı.";
      return;
    }
    const words = normalize(search.value.trim())
      .split(/\s+/)
      .filter(Boolean)
      .map(
        (word) =>
          ({
            resim: "gorsel",
            fotograf: "gorsel",
            olusturmak: "olustur",
            olusturma: "olustur",
            yazmak: "yaz",
            uretmek: "uret",
          })[word] || word,
      );
    let found = 0;
    cards.forEach((card, index) => {
      const visible = words.every((word) => haystacks[index].includes(word));
      card.hidden = !visible;
      if (visible) found++;
    });
    groups.forEach((group) => {
      group.hidden = ![...group.querySelectorAll(".url-card")].some(
        (card) => !card.hidden,
      );
    });
    document.getElementById("vd-empty").hidden = found > 0;
    count.textContent = `${found} araç bulundu`;
  }
  function selectSection(id) {
    section = sections.includes(id) ? id : "vd-tools";
    sections.forEach((name) => {
      document.getElementById(name).hidden = name !== section;
    });
    tabs.forEach((tab) => {
      const selected = tab.dataset.section === section;
      tab.setAttribute("aria-pressed", String(selected));
      tab.classList.toggle("btn-light", selected);
      tab.classList.toggle("btn-outline-light", !selected);
    });
    search.placeholder =
      section === "vd-tools"
        ? "Araç adı veya kullanım alanı ara…"
        : `${tabs.find((tab) => tab.dataset.section === section).textContent} ara…`;
    filter();
  }
  function updateUrl(hash) {
    const url = new URL(location.href);
    if (search.value.trim()) url.searchParams.set("q", search.value.trim());
    else url.searchParams.delete("q");
    url.hash = hash || (section === "vd-tools" ? "" : section);
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  tabs.forEach((tab) =>
    tab.addEventListener("click", () => {
      selectSection(tab.dataset.section);
      updateUrl();
    }),
  );
  document.querySelectorAll("a[data-section]").forEach((link) =>
    link.addEventListener("click", (event) => {
      event.preventDefault();
      search.value = "";
      selectSection(link.dataset.section);
      const id = link.dataset.category || link.dataset.section;
      updateUrl(id);
      setMenu(false);
      document.getElementById(id)?.scrollIntoView({
        behavior: reduced.matches ? "instant" : "smooth",
        block: "start",
      });
    }),
  );
  function restoreLocation() {
    search.value = new URLSearchParams(location.search).get("q") || "";
    const id = location.hash.slice(1);
    selectSection(sections.includes(id) ? id : "vd-tools");
    if (id)
      requestAnimationFrame(() =>
        document.getElementById(id)?.scrollIntoView({ block: "start" }),
      );
  }
  window.addEventListener("popstate", restoreLocation);
  window.addEventListener("hashchange", restoreLocation);
  search.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      filter();
      updateUrl();
    }, 90);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(timer);
    filter();
    updateUrl();
  });
  document.getElementById("vd-clear-search").addEventListener("click", () => {
    search.value = "";
    filter();
    updateUrl();
    search.focus();
  });
  document.addEventListener("DOMContentLoaded", restoreLocation, {
    once: true,
  });
})();
