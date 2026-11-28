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
  const close = document.querySelector(".close-dialog");
  const resourceLabels = {
    project: "Project", code: "Code", dataset: "Dataset", venue: "Venue",
    checkpoints: "Weights", deployment: "Deployment", object_dataset: "Object dataset"
  };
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

  function badge(paper) {
    if (paper.status === "UNDER REVIEW") return create("span", "pill review", "Under review");
    if (paper.evidence === "scholar_reported") return create("span", "pill qualified", paper.status + " · Scholar record");
    return create("span", "pill", paper.status);
  }

  function byline(paper, full = false) {
    const row = create("p", "authors");
    const self = paper.authors.find(author => author.name === "Qiwei Liang");
    const shown = full || paper.authors.length <= 5 ? paper.authors : paper.authors.slice(0, 3);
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
    const title = create("h3", "", paper.title);
    title.id = "dialog-title";
    intro.append(create("p", "eyebrow", category.label_en), title);
    const meta = create("div", "dossier-meta");
    const status = create("div");
    status.append(create("p", "field-label", "PUBLICATION STATUS"), badge(paper));
    if (paper.award) status.append(create("p", "authors", paper.award));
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
    openDetails(paper.id, trigger, dossier);
  }

  function paperCard(paper) {
    const article = create("article", "paper-card");
    article.dataset.theme = paper.category;
    const face = create("div", "paper-face");
    const nameplate = create("div", "paper-nameplate");
    nameplate.append(create("strong", "paper-name", paper.id), create("span", "paper-year", paper.year));
    const figure = button(undefined, "paper-figure", () => showPaper(paper, figure));
    figure.setAttribute("aria-label", "Open figure and details for " + paper.id);
    figure.append(image(paper));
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
    content.append(badge(paper), heading, byline(paper), actions);
    article.append(face, content);
    return article;
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    const visible = papers.filter(paper => {
      if (selectedCategory !== "all" && paper.category !== selectedCategory) return false;
      return [paper.id, paper.title, paper.status, ...paper.authors.map(a => a.name)]
        .some(value => value.toLowerCase().includes(query));
    });
    count.textContent = visible.length + (visible.length === 1 ? " paper" : " papers");
    paperList.replaceChildren();
    for (const category of categories) {
      const matches = visible.filter(paper => paper.category === category.id);
      if (!matches.length) continue;
      const section = create("section", "paper-group");
      section.dataset.theme = category.id;
      const title = create("h3", "", category.label_en);
      if (selectedCategory !== "all") title.classList.add("sr-only");
      const grid = create("div", "paper-grid");
      grid.append(...matches.map(paperCard));
      section.append(title, grid);
      paperList.append(section);
    }
    if (!visible.length) {
      const reset = button("Clear filters", "filter", () => {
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
    for (const btn of filters.children) btn.setAttribute("aria-pressed", btn.dataset.category === category);
    render();
  }

  const filterLabels = {
    vision: "Perception & Representation",
    control: "Control & Manipulation",
    infra: "Ecosystems & Infrastructure",
    agent: "Agents & Optimization"
  };
  for (const { id, label_en } of [{ id: "all", label_en: "All papers" }, ...categories]) {
    const filter = button(filterLabels[id] ?? label_en, "filter", () => choose(id));
    filter.dataset.category = id;
    filter.setAttribute("aria-label", label_en);
    filters.append(filter);
  }
  search.addEventListener("input", render);
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    dialogContent.replaceChildren();
    openTrigger?.focus();
  });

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

  const hero = document.querySelector(".hero");
  const motion = window.matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
  hero.addEventListener("pointermove", event => {
    if (!motion.matches || event.pointerType !== "mouse") return;
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty("--drift-x", ((event.clientX - rect.left - rect.width / 2) / rect.width * 22) + "px");
    hero.style.setProperty("--drift-y", ((event.clientY - rect.top - rect.height / 2) / rect.height * 16) + "px");
  });
  hero.addEventListener("pointerleave", () => {
    hero.style.removeProperty("--drift-x");
    hero.style.removeProperty("--drift-y");
  });
  choose("all");
})();

document.getElementById("wechat-link").addEventListener("click", event => {
  const dialog = document.getElementById("wechat-dialog");
  if (typeof dialog.showModal === "function" && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    dialog.showModal();
  }
});
