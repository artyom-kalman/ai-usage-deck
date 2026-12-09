import { makeSlides, ui } from "./slides.js";
import { buildMaps, figureHtml, miniHtml, paintMaps } from "./figures.js";

const TRANSITION_MS = 360;
const params = new URLSearchParams(location.search);
const STATIC = params.has("static");
const $ = (id) => document.getElementById(id);

let lang = params.get("lang") === "en" ? "en" : "ko";
let deck;
let maps;
let slides = [];
let slide = 0;
let destination = 0;
let navigation = 0;
let transition;
let ready = false;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const animated = () => !(reduce || STATIC);

function hashSlide() {
  const n = parseInt(location.hash.replace("#", ""), 10);
  return n >= 1 ? n - 1 : 0;
}

function route() {
  return slides.filter((s) => !s.offRoute);
}

function buildChrome() {
  const t = ui(lang);
  document.documentElement.lang = lang;
  document.title = t.deckTitle.replace("\n", " ");
  $("titleEyebrow").textContent = t.eyebrow;
  $("deckTitle").textContent = t.deckTitle;
  $("titleSub").textContent = t.sub;
  $("presenterLabel").textContent = t.presenter;
  $("studentLabel").textContent = t.student;
  $("planLabel").textContent = t.plan;
  $("codeLabel").textContent = t.code;
  $("lang").textContent = t.lang;
  $("planLine").innerHTML = route()
    .map((s) => `<li><strong>${s.stop}</strong><span>${s.plan}</span></li>`)
    .join("");
  $("zoom").style.setProperty("--stops", route().length);
  $("stops").innerHTML = "";
  slides.forEach((s, i) => {
    if (s.offRoute) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "stop";
    b.dataset.index = String(i);
    b.innerHTML = `<span class="sign">${s.stop}</span><i></i>`;
    b.addEventListener("click", () => go(i));
    $("stops").appendChild(b);
  });
}

function show(index, mapMode) {
  slide = index;
  window.__slide = index;
  const s = slides[index];
  const stage = $("stage");
  stage.classList.toggle("title-mode", !!s.offRoute);
  $("badge").innerHTML = s.offRoute ? "" : `<span>${s.badge} / ${String(route().length).padStart(2, "0")}</span>${s.stop}`;
  $("title").textContent = s.value || "";
  $("title").className = s.bookend ? "bookend-title" : "";
  $("unit").textContent = s.unit || "";
  $("caption").textContent = s.caption || "";
  $("figureTitle").textContent = s.figureTitle || "";
  $("vizLegend").textContent = s.legend || "";
  $("mini").innerHTML = miniHtml(s.id, deck, lang, maps);
  $("method").hidden = !s.code;
  $("code").textContent = s.code || "";
  $("chart").innerHTML = s.map ? "" : figureHtml(s.id, deck, lang);
  $("plot").classList.toggle("has-map", !!s.map);
  if (s.map) {
    const mode = mapMode || s.map;
    $("maps").dataset.mode = mode;
    paintMaps($("maps"), mode, deck, maps, lang);
    if (mode !== s.map) paintMaps($("maps"), s.map, deck, maps, lang);
  }
  const prev = slides[(index + slides.length - 1) % slides.length];
  const next = slides[(index + 1) % slides.length];
  $("prev").textContent = "← " + prev.stop;
  $("next").textContent = next.stop + " →";
  const stop = slides.slice(0, index + 1).filter((x) => !x.offRoute).length - 1;
  $("rail").style.setProperty("--station", Math.max(0, stop));
  [...$("stops").children].forEach((b) => b.classList.toggle("on", Number(b.dataset.index) === index));
  $("announcement").textContent = s.offRoute ? ui(lang).deckTitle : `${s.stop}. ${s.value} ${s.unit}. ${s.caption}`;
  $("slides").scrollTop = 0;
}

function fadePanels() {
  for (const id of ["card", "details", "figureTitle", "vizLegend"]) {
    $(id).animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], {
      duration: TRANSITION_MS,
      easing: "ease-out",
    });
  }
}

function go(index, instant = false, direction = Math.sign(index - destination)) {
  index = (index + slides.length) % slides.length;
  if (index === destination && !instant) return;
  const from = slides[slide];
  const to = slides[index];
  destination = index;
  const ticket = ++navigation;
  transition?.skipTransition();
  transition = null;
  const root = document.documentElement;
  delete root.dataset.titleHandoff;
  history.replaceState(null, "", "#" + (index + 1));
  const animate = animated() && !instant;
  root.style.setProperty("--arrival", direction < 0 ? "8px" : "-8px");
  root.style.setProperty("--covered", direction < 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)");

  // Map to map: the map itself animates (recolor or zoom), so no snapshot transition.
  const mapPair = from.map && to.map;
  const zoomIn = to.map === "korea" && !from.offRoute;
  if (animate && (mapPair || zoomIn)) {
    const mapsEl = $("maps");
    if (!mapPair) {
      mapsEl.classList.add("no-anim");
      show(index, "plain");
      void mapsEl.getBoundingClientRect();
      mapsEl.classList.remove("no-anim");
      mapsEl.dataset.mode = "korea";
    } else show(index);
    fadePanels();
    return;
  }
  if (!animate || !document.startViewTransition) {
    show(index);
    return;
  }
  if (from.offRoute !== to.offRoute) root.dataset.titleHandoff = to.offRoute ? "in" : "out";
  transition = document.startViewTransition(() => {
    if (navigation === ticket) show(index);
  });
  transition.finished.then(() => {
    if (navigation !== ticket) return;
    transition = null;
    delete root.dataset.titleHandoff;
  });
}

function setLang(next) {
  lang = next;
  slides = makeSlides(deck, lang);
  buildChrome();
  show(slide);
}

const next = (dir) => ready && go(destination + dir, false, dir);

async function init() {
  [deck, maps] = await Promise.all([
    fetch("./data/deck.json").then((r) => r.json()),
    fetch("./data/maps.json").then((r) => r.json()),
  ]);
  $("maps").innerHTML = buildMaps(maps);
  slides = makeSlides(deck, lang);
  slide = destination = Math.min(hashSlide(), slides.length - 1);
  document.documentElement.classList.toggle("motion", animated());
  buildChrome();
  show(slide);
  $("load").classList.add("hide");
  ready = true;
  window.__ready = true;
  window.__slides = slides.length;
}

$("prev").addEventListener("click", () => next(-1));
$("next").addEventListener("click", () => next(1));
$("lang").addEventListener("click", () => setLang(lang === "ko" ? "en" : "ko"));

window.addEventListener("keydown", (e) => {
  if (!ready || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === " " && e.target.closest("button, a")) return;
  if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
    e.preventDefault();
    next(1);
  } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
    e.preventDefault();
    next(-1);
  } else if (e.key === "Home") go(0);
  else if (e.key === "End") go(slides.length - 1);
  else if (/^[1-9]$/.test(e.key)) go(parseInt(e.key, 10) - 1);
  else if (e.key === "l" || e.key === "L") setLang(lang === "ko" ? "en" : "ko");
});

window.addEventListener("hashchange", () => {
  if (ready && hashSlide() !== destination) go(hashSlide());
});

// One tooltip for every mark that carries data-tip.
const tip = $("tip");
$("stage").addEventListener("pointermove", (e) => {
  const mark = e.target.closest("[data-tip]");
  if (!mark) {
    tip.hidden = true;
    return;
  }
  const box = $("stage").getBoundingClientRect();
  tip.textContent = mark.dataset.tip;
  tip.hidden = false;
  const x = Math.min(e.clientX - box.left + 14, box.width - tip.offsetWidth - 8);
  tip.style.transform = `translate(${x}px, ${e.clientY - box.top + 16}px)`;
});
$("stage").addEventListener("pointerleave", () => (tip.hidden = true));

window.__go = (i) => go(i, true);
window.__setLang = setLang;

init().catch((err) => {
  $("load").textContent = "Could not load the presentation. Please refresh.";
  console.error(err);
});
