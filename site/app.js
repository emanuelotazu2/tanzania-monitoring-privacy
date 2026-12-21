/* Medir sin exponer a nadie: interactions. No libraries.
   Texts live in i18n/{es,pt,en}.json; index.html carries the Spanish version, tagged with data-i18n keys.
   The language comes from ?desde=es|pt|en (the same parameter the portfolio uses), then from this tab's last choice, then Spanish.
   Everything works without this file: the checklist is plain checkboxes and the downloads are plain links. */
(function () {
  "use strict";
  const root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js-ready");

  const LANGS = ["es", "pt", "en"];
  const HOME = { es: "https://emanuelotazu.com/", pt: "https://emanuelotazu.com/pt/", en: "https://emanuelotazu.com/en/" };
  const ANCHOR = "#tanzania";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- language ---------- */
  function initialLang() {
    const q = new URLSearchParams(location.search).get("desde");
    if (LANGS.includes(q)) return q;
    try { const s = sessionStorage.getItem("desde"); if (LANGS.includes(s)) return s; } catch (e) { /* storage blocked */ }
    return "es";
  }
  let lang = initialLang();
  let dict = null;
  const cache = {};
  function load(l) {
    if (!cache[l]) {
      cache[l] = fetch(`i18n/${l}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
      cache[l].catch(() => { delete cache[l]; });
    }
    return cache[l];
  }

  // "Back to portfolio" is a plain link (no history.back()): to this project's card on the home page,
  // or in "All projects" when the portfolio sent ?pag=todos.
  const fromArchive = new URLSearchParams(location.search).get("pag") === "todos";
  function backHref(l) { return HOME[l] + (fromArchive ? "archive.html" : "") + ANCHOR; }
  function updateBack() { document.querySelectorAll("[data-back]").forEach((a) => { a.href = backHref(lang); }); }
  updateBack();

  function setMeta(sel, v) { const m = document.querySelector(sel); if (m && v) m.setAttribute("content", v); }

  function apply(d) {
    dict = d;
    root.lang = d.meta.lang;
    document.title = d.meta.title;
    setMeta('meta[name="description"]', d.meta.description);
    setMeta('meta[property="og:title"]', d.meta.ogTitle);
    setMeta('meta[property="og:description"]', d.meta.ogDescription);
    setMeta('meta[property="og:locale"]', d.meta.ogLocale);
    setMeta('meta[property="og:image:alt"]', d.meta.ogImageAlt);
    document.querySelectorAll("[data-i18n]").forEach((n) => {
      const v = d.html[n.dataset.i18n];
      if (v != null && n.innerHTML !== v) n.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach((n) => {
      const [attr, key] = n.dataset.i18nAttr.split(":");
      if (d.attr[key] != null) n.setAttribute(attr, d.attr[key]);
    });
    document.querySelectorAll("[data-back]").forEach((a) => {
      a.href = backHref(lang);
      const s = a.querySelector("span:not(.arr)");
      if (s) s.textContent = d.js.back;
    });
    document.querySelectorAll(".lang-switch").forEach((g) => {
      g.setAttribute("aria-label", d.js.langLabel);
      g.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    });
    updateCount(true);
  }

  function setLang(l, first) {
    lang = l;
    try { sessionStorage.setItem("desde", l); } catch (e) { /* storage blocked */ }
    if (!first) {
      const u = new URL(location.href);
      u.searchParams.set("desde", l);
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    }
    updateBack();
    return load(l).then((d) => {
      apply(d);
      if (!first) {
        const st = document.getElementById("lang-status");
        if (st) st.textContent = d.js.langDone;
      }
    })
      .catch(() => { /* keep the page as served (Spanish) */ })
      .finally(() => {
        root.classList.remove("i18n-wait");
        // a shared link to a section (#plantillas…): land there once the text is in place
        if (first && location.hash.length > 1) {
          const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
          if (t) requestAnimationFrame(() => t.scrollIntoView({ behavior: "instant", block: "start" }));
        }
      });
  }

  document.querySelectorAll(".lang-switch button").forEach((b) => {
    b.addEventListener("click", () => { if (b.dataset.lang !== lang) setLang(b.dataset.lang); });
  });

  /* ---------- checklist ---------- */
  const form = document.getElementById("checklist");
  const count = document.getElementById("ck-count");
  const boxes = form ? Array.from(form.querySelectorAll('input[type="checkbox"]')) : [];
  function updateCount(silent) {
    if (!count) return;
    const n = boxes.filter((b) => b.checked).length;
    const tpl = dict ? dict.js.count : "Revisados: {n} de {t}";
    const txt = tpl.replace("{n}", n).replace("{t}", boxes.length);
    if (silent) {
      // language change: update without making the live region speak again
      count.removeAttribute("aria-live");
      count.textContent = txt;
      requestAnimationFrame(() => count.setAttribute("aria-live", "polite"));
    } else {
      count.textContent = txt;
    }
  }
  if (form) {
    form.addEventListener("change", () => updateCount(false));
    form.addEventListener("reset", () => setTimeout(() => { updateCount(false); boxes[0] && boxes[0].focus(); }, 0));
    form.addEventListener("submit", (e) => e.preventDefault());
    const pr = document.getElementById("ck-print");
    if (pr) pr.addEventListener("click", () => {
      root.classList.add("print-checklist");
      const done = () => { root.classList.remove("print-checklist"); window.removeEventListener("afterprint", done); };
      window.addEventListener("afterprint", done);
      window.print();
      setTimeout(done, 1000);
    });
  }

  /* ---------- hero: scattered dots settle into rows (decorative, aria-hidden) ---------- */
  (function heroArt() {
    const host = document.getElementById("hero-art");
    if (!host) return;
    const NS = "http://www.w3.org/2000/svg";
    const W = 360, H = 300, COLS = 8, ROWS = 6, gap = 36, ox = 54, oy = 50;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("focusable", "false");
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let r = 0; r < ROWS; r++) {
      const ln = document.createElementNS(NS, "line");
      const y = oy + r * gap;
      ln.setAttribute("x1", ox - 22); ln.setAttribute("x2", ox + (COLS - 1) * gap + 22);
      ln.setAttribute("y1", y); ln.setAttribute("y2", y); ln.setAttribute("class", "rule");
      svg.appendChild(ln);
    }
    const dots = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = ox + c * gap, y = oy + r * gap;
      const d = document.createElementNS(NS, "circle");
      d.setAttribute("cx", x); d.setAttribute("cy", y); d.setAttribute("r", 7);
      d.setAttribute("class", "dot" + ((r * COLS + c) % 7 === 3 ? " m" : ""));
      const dx = (rnd() * W) - x, dy = (rnd() * H) - y;
      d.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      d.style.transitionDelay = `${Math.round(rnd() * 500)}ms`;
      svg.appendChild(d); dots.push(d);
    }
    host.appendChild(svg);
    const settle = () => dots.forEach((d) => { d.style.transform = ""; });
    if (reduceMotion.matches) { settle(); return; }
    // start scattered, then settle once the hero is on screen
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(settle, 250)));
  })();

  setLang(lang, true);

  /* ---------- page index ---------- */
  const toc = document.getElementById("toc");
  if (toc) {
    const btn = toc.querySelector(".toc-btn");
    const links = [...toc.querySelectorAll(".toc-list a")];
    const secs = links.map((a) => document.getElementById(a.hash.slice(1)));
    const bar = document.querySelector(".toc-progress i");
    const isOpen = () => toc.classList.contains("open");
    function close(refocus) {
      toc.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
      if (refocus) btn.focus();
    }
    btn.addEventListener("click", () => {
      if (isOpen()) return close(false);
      toc.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
      (links.find((a) => a.hasAttribute("aria-current")) || links[0]).focus();
    });
    links.forEach((a) => a.addEventListener("click", () => {
      close(false);
      // move keyboard focus with the jump, so Tab continues from the section
      const t = document.getElementById(a.hash.slice(1));
      if (t) { if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1"); setTimeout(() => t.focus({ preventScroll: true }), 0); }
    }));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) close(true); });
    document.addEventListener("click", (e) => { if (isOpen() && !toc.contains(e.target)) close(false); });
    toc.addEventListener("focusout", (e) => { if (isOpen() && !toc.contains(e.relatedTarget)) close(false); });
    let queued = false;
    function update() {
      queued = false;
      const line = innerHeight * 0.35;
      let cur = 0;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) cur = i; });
      links.forEach((a, i) => { if (i === cur) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current"); });
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    }
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    update();
  }
})();
