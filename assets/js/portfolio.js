(() => {
  "use strict";

  const { categories, papers } = window.portfolioPublications;
  const paperList = document.querySelector("#papers");
  const filters = document.querySelector("#categories");
  const search = document.querySelector("#paper-search");
  const count = document.querySelector("#results-count");
  const dialog = document.querySelector("#detail-dialog");
  const dialogContent = document.querySelector("#dialog-content");
  const dialogLabel = document.querySelector("#dialog-label");
  const close = document.querySelector("#detail-dialog .close-dialog");

  const resourceLabels = {
    project: "Project",
    code: "Code",
    dataset: "Dataset",
    venue: "Venue",
    checkpoints: "Weights",
    deployment: "Deployment",
    object_dataset: "Object dataset"
  };

  const factionMeta = {
    vision: {
      emblem: "assets/portfolio/props/emblem-vision.webp",
      subtitle: "Visual lenses, spatial grids & 3D representation learning"
    },
    control: {
      emblem: "assets/portfolio/props/emblem-control.webp",
      subtitle: "Robotic arms, dexterous hands & mobile manipulation trajectories"
    },
    infra: {
      emblem: "assets/portfolio/props/emblem-infra.webp",
      subtitle: "Modular simulation ecosystems, benchmarks & policy toolchains"
    },
    agent: {
      emblem: "assets/portfolio/props/emblem-agent.svg",
      subtitle: "Self-evolving policies, reward synthesis & agentic optimization"
    },
    multimodal: {
      emblem: "assets/portfolio/props/emblem-multimodal.svg",
      subtitle: "Streaming reasoning over video, audio, language & spatial memory"
    }
  };

  const tabIcons = {
    all: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    vision: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/></svg>',
    control: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19h12"/><path d="M9 19v-5l5-5 3 2"/><circle cx="14" cy="9" r="2"/><path d="M17 7l3-2m-1 5l3 1"/></svg>',
    infra: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="7" cy="7" r="1" fill="currentColor"/><circle cx="7" cy="17" r="1" fill="currentColor"/></svg>',
    agent: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3m-2.6-6.4-2.1 2.1m-6.6 6.6-2.1 2.1m0-10.8 2.1 2.1m6.6 6.6 2.1 2.1"/></svg>',
    multimodal: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 5 14 10 6 15 6 5"/><path d="M17 7v10M20 9v6"/></svg>'
  };

  const filterLabels = {
    all: "All papers",
    vision: "Perception & Representation",
    control: "Control & Manipulation",
    infra: "Ecosystems & Infra",
    agent: "Agents & Optimization",
    multimodal: "Multimodal"
  };

  const fineMotion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)");

  let selectedCategory = "all";
  let openTrigger;

  function create(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function button(label, className, onClick) {
    const node = create("button", className, label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function link(url, label) {
    const anchor = create("a", "", label);
    anchor.href = url;
    return anchor;
  }

  function image(paper, className = "") {
    const img = create("img", className);
    img.src = paper.figure;
    img.alt = "Figure from " + paper.id;
    img.loading = "lazy";
    return img;
  }

  function venueClass(status) {
    const s = status.toUpperCase();
    if (s === "UNDER REVIEW") return "pill--review";
    if (s.includes("ICLR")) return "pill--iclr";
    if (s.includes("CVPR")) return "pill--cvpr";
    if (s.includes("AAAI")) return "pill--aaai";
    if (s.includes("ICML")) return "pill--icml";
    if (s.includes("ECCV")) return "pill--eccv";
    if (s.includes("IROS")) return "pill--iros";
    if (s.includes("RA-L")) return "pill--ral";
    if (s.includes("EXPERT SYSTEMS")) return "pill--journal";
    return "pill--venue";
  }

  function badgesBlock(paper) {
    const wrap = create("div", "paper-badges");
    const cls = venueClass(paper.status);
    let label = paper.status === "UNDER REVIEW" ? "Under review" : paper.status;
    if (paper.evidence === "scholar_reported") label += " · Scholar record";
    wrap.append(create("span", "pill " + cls, label));
    if (paper.award) {
      wrap.append(create("span", "award-ribbon", "★ " + paper.award));
    }
    return wrap;
  }

  function byline(paper, full = false) {
    const row = create("p", "authors");
    const self = paper.authors.find(author => author.name === "Qiwei Liang");
    const shown = full || paper.authors.length <= 5 ? [...paper.authors] : paper.authors.slice(0, 3);
    if (self && !shown.includes(self)) shown.push(self);
    shown.forEach(({ name, equal_contribution }, index) => {
      if (index) row.append(", ");
      const text = name + (equal_contribution ? "*" : "");
      row.append(name === "Qiwei Liang" ? create("strong", "", text) : text);
    });
    const remaining = paper.authors.length - shown.length;
    if (remaining) row.append(" + " + remaining + " more");
    return row;
  }

  function resources(paper, full = false) {
    const block = create("div", "resources");
    const main = paper.links.paper;
    block.append(link(main, main.includes("arxiv.org") ? "arXiv" : "Paper"));
    for (const key of full ? Object.keys(resourceLabels) : ["project", "code", "dataset"]) {
      if (paper.links[key]) block.append(link(paper.links[key], resourceLabels[key]));
    }
    return block;
  }

  function openDetails(label, trigger, content) {
    openTrigger = trigger;
    dialogLabel.textContent = label;
    dialogContent.replaceChildren(content);
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus();
  }

  function demonstrations(paper) {
    const section = create("section", "media-block");
    section.append(create("h4", "", "Demonstrations"));
    for (const demo of paper.media) {
      const player = create(demo.type === "mp4" ? "video" : "img", "dialog-media");
      player.src = demo.path;
      if (player instanceof HTMLVideoElement) {
        player.controls = true;
        player.playsInline = true;
        player.preload = "metadata";
        player.setAttribute("aria-label", paper.id + " demonstration");
      } else {
        player.alt = paper.id + " animated demonstration";
      }
      section.append(player);
      const source = create("div", "resources");
      source.append(link(demo.source, "Original demo ↗"));
      section.append(source);
    }
    if (paper.otherDemos.length) {
      const list = create("div", "resources");
      paper.otherDemos.forEach((url, i) => list.append(link(url, "Additional demo " + (i + 1) + " ↗")));
      section.append(list);
    }
    return section;
  }

  function showPaper(paper, trigger, showDemo = false) {
    const dossier = create("article", "paper-dossier");
    dossier.dataset.theme = paper.category;

    const intro = create("div", "dossier-intro");
    const category = categories.find(entry => entry.id === paper.category);
    const metaInfo = factionMeta[paper.category];
    if (metaInfo) {
      const embWrap = create("div", "dossier-emblem");
      const embImg = create("img");
      embImg.src = metaInfo.emblem;
      embImg.alt = "";
      embWrap.append(embImg);
      intro.append(embWrap);
    }
    const introCopy = create("div");
    const title = create("h3", "", paper.title);
    title.id = "dialog-title";
    introCopy.append(create("p", "eyebrow", category.label_en), title);
    intro.append(introCopy);

    const meta = create("div", "dossier-meta");
    const status = create("div");
    status.append(create("p", "field-label", "PUBLICATION STATUS"), badgesBlock(paper));
    const credits = create("div");
    credits.append(create("p", "field-label", "AUTHORS"), byline(paper, true));
    if (paper.authors.some(author => author.equal_contribution)) {
      credits.append(create("p", "authors", "* Equal contribution"));
    }
    const institutions = create("div");
    institutions.append(
      create("p", "field-label", "AFFILIATIONS"),
      create("p", "authors", paper.institutions.join(" · "))
    );
    meta.append(status, credits, institutions);

    const links = resources(paper, true);
    links.classList.add("dossier-links");
    dossier.append(intro, meta, links);

    const figure = create("figure", "media-block");
    figure.append(create("h4", "", "Research figure"), image(paper, "dialog-media"));
    if (paper.figureSource) {
      const caption = create("figcaption");
      caption.append(link(paper.figureSource, "Figure source ↗"));
      figure.append(caption);
    }

    const demo = paper.media.length || paper.otherDemos.length ? demonstrations(paper) : null;
    if (showDemo && demo) dossier.append(demo, figure);
    else {
      dossier.append(figure);
      if (demo) dossier.append(demo);
    }

    openDetails(paper.id + " · " + paper.year, trigger, dossier);
  }

  function attachHoverPreview(card, figureBtn, paper) {
    if (!paper.media || !paper.media.length) return;
    const demo = paper.media[0];
    let mediaEl = null;
    let hoverTimer = null;

    const previewBadge = create("span", "preview-pill", demo.type === "mp4" ? "▶ PREVIEW" : "GIF PREVIEW");
    figureBtn.append(previewBadge);

    function startPreview() {
      if (!hoverCapable.matches) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        if (!mediaEl) {
          if (demo.type === "mp4") {
            const v = create("video", "paper-preview-media");
            v.muted = true;
            v.loop = true;
            v.playsInline = true;
            v.preload = "auto";
            v.setAttribute("aria-hidden", "true");
            v.src = demo.path;
            mediaEl = v;
          } else {
            const g = create("img", "paper-preview-media");
            g.alt = "";
            g.setAttribute("aria-hidden", "true");
            g.src = demo.path;
            mediaEl = g;
          }
          figureBtn.append(mediaEl);
        }
        card.classList.add("is-previewing");
        if (mediaEl instanceof HTMLVideoElement) {
          const playPromise = mediaEl.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {});
          }
        }
      }, 150);
    }

    function stopPreview() {
      clearTimeout(hoverTimer);
      card.classList.remove("is-previewing");
      if (mediaEl instanceof HTMLVideoElement) {
        mediaEl.pause();
        mediaEl.currentTime = 0;
      }
    }

    card.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") startPreview();
    });
    card.addEventListener("pointerleave", stopPreview);
  }

  function attachSubtleTilt(card) {
    card.addEventListener("pointermove", event => {
      if (!fineMotion.matches || event.pointerType !== "mouse") return;
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty("--ry", (px * 5).toFixed(2) + "deg");
      card.style.setProperty("--rx", (-py * 4.5).toFixed(2) + "deg");
    });
    card.addEventListener("pointerleave", () => {
      card.style.removeProperty("--rx");
      card.style.removeProperty("--ry");
    });
  }

  function paperCard(paper) {
    const article = create("article", "paper-card");
    article.dataset.theme = paper.category;

    const face = create("div", "paper-face");
    const nameplate = create("div", "paper-nameplate");
    nameplate.append(create("strong", "paper-name", paper.id));
    const rightTags = create("div", "paper-tags-right");
    if (paper.media.length) {
      rightTags.append(create("span", "paper-demo-chip", paper.media[0].type === "mp4" ? "▶ DEMO" : "GIF"));
    }
    rightTags.append(create("span", "paper-year", String(paper.year)));
    nameplate.append(rightTags);

    const figure = button(undefined, "paper-figure", () => showPaper(paper, figure));
    figure.setAttribute("aria-label", "Open figure and details for " + paper.id);
    figure.append(image(paper, "paper-still"));
    face.append(nameplate, figure);

    const content = create("div", "paper-text");
    const heading = create("h4");
    const title = button(paper.title, "paper-title", () => showPaper(paper, title));
    heading.append(title);

    const actions = create("div", "paper-actions");
    actions.append(resources(paper));
    if (paper.media.length || paper.otherDemos.length) {
      const demo = button("Watch demo ▷", "press demo-link", () => showPaper(paper, demo, true));
      demo.setAttribute("aria-label", "Watch demo for " + paper.id);
      actions.append(demo);
    } else {
      const details = button("Details →", "press", () => showPaper(paper, details));
      details.setAttribute("aria-label", "Open details for " + paper.id);
      actions.append(details);
    }

    content.append(badgesBlock(paper), heading, byline(paper), actions);

    article.append(face, content);
    attachHoverPreview(article, figure, paper);
    attachSubtleTilt(article);
    return article;
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    const visible = papers.filter(paper => {
      if (selectedCategory !== "all" && paper.category !== selectedCategory) return false;
      if (!query) return true;
      return [
        paper.id,
        paper.title,
        paper.status,
        paper.award || "",
        ...paper.authors.map(a => a.name),
        ...(paper.institutions || [])
      ].some(value => value.toLowerCase().includes(query));
    });

    count.textContent = visible.length + (visible.length === 1 ? " paper" : " papers");
    paperList.replaceChildren();

    for (const category of categories) {
      const matches = visible.filter(paper => paper.category === category.id);
      if (!matches.length) continue;

      const section = create("section", "paper-group");
      section.dataset.theme = category.id;

      const head = create("div", "faction-head");
      const meta = factionMeta[category.id];
      if (meta) {
        const emb = create("div", "faction-emblem");
        const img = create("img");
        img.src = meta.emblem;
        img.alt = "";
        img.loading = "lazy";
        emb.append(img);
        head.append(emb);
      }

      const titleWrap = create("div", "faction-title-wrap");
      titleWrap.append(create("h3", "", category.label_en));
      if (meta && meta.subtitle) {
        titleWrap.append(create("p", "faction-sub", meta.subtitle));
      }
      head.append(titleWrap);
      head.append(create("span", "faction-count-pill", matches.length + (matches.length === 1 ? " paper" : " papers")));

      const grid = create("div", "paper-grid");
      grid.append(...matches.map(paper => paperCard(paper)));

      section.append(head, grid);
      paperList.append(section);
    }

    if (!visible.length) {
      const reset = button("Clear filters", "press primary", () => {
        search.value = "";
        choose("all");
        search.focus();
      });
      const empty = create("div", "empty");
      empty.append(create("p", "", "No papers match your search."), reset);
      paperList.append(empty);
    }
  }

  function choose(category) {
    selectedCategory = category;
    for (const btn of filters.children) {
      btn.setAttribute("aria-pressed", String(btn.dataset.category === category));
    }
    render();
  }

  // Build filter tabs with icons and real paper counts
  const categoryEntries = [{ id: "all", label_en: "All papers" }, ...categories];
  for (const { id, label_en } of categoryEntries) {
    const total = id === "all" ? papers.length : papers.filter(p => p.category === id).length;
    const filter = create("button", "filter");
    filter.type = "button";
    filter.dataset.category = id;
    filter.setAttribute("aria-label", label_en + " (" + total + ")");
    filter.innerHTML = (tabIcons[id] || "") + "<span>" + (filterLabels[id] || label_en) + "</span>";
    filter.append(create("span", "filter-count", String(total)));
    filter.addEventListener("click", () => choose(id));
    filters.append(filter);
  }

  search.addEventListener("input", render);

  // Dialog backdrop & close helpers
  function bindDialogClose(dlg) {
    dlg.addEventListener("click", event => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      ) {
        dlg.close();
      }
    });
  }

  close.addEventListener("click", () => dialog.close());
  bindDialogClose(dialog);
  dialog.addEventListener("close", () => {
    dialogContent.replaceChildren();
    openTrigger?.focus();
  });

  // WeChat dialog
  const wechatDialog = document.getElementById("wechat-dialog");
  const wechatLink = document.getElementById("wechat-link");
  if (wechatDialog && wechatLink) {
    bindDialogClose(wechatDialog);
    wechatLink.addEventListener("click", event => {
      if (typeof wechatDialog.showModal === "function" && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        wechatDialog.showModal();
      }
    });
  }

  // Certificates lightbox
  for (const anchor of document.querySelectorAll("[data-certificate]")) {
    anchor.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const frame = create("article", "certificate-dossier");
      const title = create("h3", "", anchor.dataset.certificate);
      title.id = "dialog-title";
      const img = create("img", "dialog-media");
      img.src = anchor.href;
      img.alt = anchor.querySelector("img").alt;
      frame.append(title, img);
      openDetails("CERTIFICATE", anchor, frame);
    });
  }

  // Smooth News collapsible toggle
  const newsToggle = document.getElementById("news-toggle");
  const newsWrap = document.getElementById("news-earlier-wrap");
  if (newsToggle && newsWrap) {
    newsToggle.addEventListener("click", () => {
      const next = newsToggle.getAttribute("aria-expanded") !== "true";
      newsToggle.setAttribute("aria-expanded", String(next));
      newsWrap.dataset.expanded = String(next);
    });
  }

  // Visitors map (real stats4u.net logic preserved)
  if (location.hostname === "kolakivy.github.io") {
    const map = document.querySelector("#traffic-map");
    const status = document.querySelector("#traffic-status");
    const img = map.querySelector("img");
    status.textContent = "Loading the visitor map…";
    img.addEventListener("load", () => {
      status.hidden = true;
      map.hidden = false;
    }, { once: true });
    img.addEventListener("error", () => {
      status.textContent = "The visitor map is unavailable. You can still open the full report.";
    }, { once: true });
    img.src = img.dataset.src;
  }

  // Subtle Hero parallax (pointer-only, clamped 5-15px)
  const hero = document.querySelector(".hero");
  if (hero) {
    hero.addEventListener("pointermove", event => {
      if (!fineMotion.matches || event.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty("--drift-x", ((event.clientX - rect.left - rect.width / 2) / rect.width * 18).toFixed(1) + "px");
      hero.style.setProperty("--drift-y", ((event.clientY - rect.top - rect.height / 2) / rect.height * 14).toFixed(1) + "px");
    });
    hero.addEventListener("pointerleave", () => {
      hero.style.removeProperty("--drift-x");
      hero.style.removeProperty("--drift-y");
    });
  }

  // Topbar scroll-spy (deterministic, instant on jump, clear on Hero)
  const navLinks = [...document.querySelectorAll(".topbar nav a[href^='#']")];
  const trackedSections = navLinks
    .map(a => ({ link: a, el: document.querySelector(a.getAttribute("href")) }))
    .filter(item => item.el);

  if (trackedSections.length) {
    let spyQueued = false;
    function updateScrollSpy() {
      spyQueued = false;
      const y = window.scrollY;
      let activeLink = null;
      if (y >= 260) {
        const triggerY = 170;
        for (const item of trackedSections) {
          if (item.el.getBoundingClientRect().top <= triggerY) {
            activeLink = item.link;
          }
        }
      }
      navLinks.forEach(a => a.classList.toggle("is-active", a === activeLink));
    }
    const scheduleSpy = () => {
      if (!spyQueued) {
        spyQueued = true;
        requestAnimationFrame(updateScrollSpy);
      }
    };
    window.addEventListener("scroll", scheduleSpy, { passive: true });
    window.addEventListener("resize", scheduleSpy, { passive: true });
    updateScrollSpy();
  }

  // Lightweight scroll reveal for major cards (non-blocking, respects reduced motion)
  const revealTargets = document.querySelectorAll(
    ".news-board, .academy-card, .intern-card, .project, .trophy-card, .medal-plaque, .beatbox-card, .game-card, .traffic-frame"
  );
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const ro = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          ro.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    revealTargets.forEach(el => {
      el.classList.add("reveal");
      ro.observe(el);
    });
  }

  choose("all");
})();
