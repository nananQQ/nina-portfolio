import "./style.css";
import "./exhibits.css";
import { mountExhibit } from "./exhibits.js";
import { categories, themes, profile, language, setLanguage, text } from "./content.js";
import { renderInterfaceCopy } from "./interface-copy.js";
import { escapeHTML } from "./schema.js";
import { createIsland } from "./island.js";
import { ForestAudio } from "./audio.js";
const $ = (id) => document.getElementById(id),
  visited = new Set(),
  audio = new ForestAudio();
let island,
  active = -1,
  toastTimer,
  webglFailed = false;
const defaultWalkStatus = () => text("点击地面，自由探索", "Click the ground to explore");
let walkStatus = defaultWalkStatus;

setLanguage(new URLSearchParams(location.search).get("lang"));

const categoryControls = categories.map((c, i) => {
  const label = document.createElement("button");
  label.className = "camp-label";
  label.dataset.camp = i;
  $("camp-labels").append(label);
  const nav = document.createElement("button");
  nav.dataset.camp = i;
  $("category-nav").append(nav);
  const dot = document.createElement("button");
  dot.className = "map-site";
  dot.dataset.camp = i;
  dot.style.left = `${50 + (c.arrival[0] / 28) * 100}%`;
  dot.style.top = `${50 + (c.arrival[1] / 28) * 100}%`;
  $("map-sites").append(dot);
  return { label, nav, dot };
});

function setWalkStatus(message) {
  walkStatus = message;
  $("walk-status").textContent = message();
}

function renderThemeCopy() {
  const theme = themes[document.body.dataset.theme];
  $("theme-english").textContent = theme.english;
  $("theme-caption").textContent = text(theme.caption, theme.captionEn);
}

function renderSoundLabel() {
  $("sound").setAttribute("aria-label", audio.enabled
    ? text("关闭环境音", "Mute ambient sound")
    : text("开启环境音", "Enable ambient sound"));
}

function renderLanguage() {
  const english = language === "en";
  document.documentElement.lang = english ? "en" : "zh-CN";
  $("lang").textContent = english ? "中文" : "EN";
  $("lang").lang = english ? "zh-CN" : "en";
  $("lang").setAttribute("aria-label", english ? "切换到中文" : "Switch to English");
  document.title = `${profile.title} · ${text("个人作品集", "Portfolio")}`;
  document.querySelector(".brand-copy").innerHTML = `${escapeHTML(profile.title)}<small>${escapeHTML(profile.subtitle)}</small>`;
  document.querySelector(".welcome h1").innerHTML = `${text("欢迎来到", "Welcome to")}<br /><span>${escapeHTML(profile.title)}<span class="title-dot">${text("。", ".")}</span></span>`;
  document.querySelector(".welcome-story").textContent = profile.intro;
  document.querySelector('meta[name="description"]').content = profile.intro;
  $("world").setAttribute("aria-label", text(`${profile.title} 三维场景`, `${profile.title} 3D island`));
  $("camp-total").textContent = String(categories.length).padStart(2, "0");
  $("channel").hidden = !profile.links.length;
  categoryControls.forEach(({ label, nav, dot }, i) => {
    const category = categories[i];
    label.innerHTML = `<span>${category.number}</span>${escapeHTML(category.short)}<i></i>`;
    nav.innerHTML = `<span>${category.number}</span>${escapeHTML(category.name)}`;
    label.setAttribute("aria-label", text(`走向${category.name}`, `Walk to ${category.name}`));
    nav.setAttribute("aria-label", text(`前往${category.name}`, `Open ${category.name}`));
    dot.setAttribute("aria-label", text(`地图：${category.name}`, `Map: ${category.name}`));
  });
  renderInterfaceCopy();
  renderThemeCopy();
  renderSoundLabel();
  setWalkStatus(walkStatus);
  if (active >= 0) {
    const panel = $("work");
    const scroll = panel.scrollTop;
    renderWork();
    panel.scrollTop = scroll;
  }
}

$("lang").addEventListener("click", () => {
  setLanguage(language === "en" ? "zh" : "en");
  const url = new URL(location.href);
  if (language === "en") url.searchParams.set("lang", "en");
  else url.searchParams.delete("lang");
  history.replaceState(history.state, "", url);
  $("toast").hidden = true;
  renderLanguage();
});
renderLanguage();
function toast(text) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 3600);
}
function begin() {
  document.body.classList.add("exploring");
  $("welcome").setAttribute("inert", "");
  setWalkStatus(() => text("点击地面行走 · 拖动环顾", "Click to walk · Drag to look around"));
}
function closeWork() {
  active = -1;
  $("work").hidden = true;
  document.body.classList.remove("panel-open");
  document
    .querySelectorAll("#category-nav button")
    .forEach((b) => b.classList.remove("active"));
}
function renderWork() {
  const c = categories[active];
  $("panel-number").textContent = c.number;
  $("panel-english").textContent = c.english;
  $("panel-category").textContent = `${text("作品展区", "Exhibit")} / ${c.number}`;
  $("work-title").textContent = c.name;
  $("work-intro").textContent = c.intro;
  $("work-description").textContent = c.description;
  mountExhibit($("work-sections"), c.id);
}

function openWork(i, { focus = false } = {}) {
  begin();
  active = i;
  visited.add(i);
  $("work").hidden = false;
  document.body.classList.add("panel-open");
  renderWork();
  $("work").scrollTop = 0;
  $("visited-count").textContent = String(visited.size).padStart(2, "0");
  document.querySelectorAll("[data-camp]").forEach((b) => {
    const idx = Number(b.dataset.camp);
    b.classList.toggle("visited", visited.has(idx));
    b.classList.toggle("active", idx === i);
  });
  setWalkStatus(() => text(`已抵达 · ${categories[i].short}`, `At ${categories[i].short}`));
  if (focus) $("close-work").focus({ preventScroll: true });
}
function navigate(i) {
  begin();
  closeWork();
  if (webglFailed) {
    openWork(i);
    return;
  }
  island?.travelTo(i);
  setWalkStatus(() => text(`正在走向 · ${categories[i].short}`, `Walking to ${categories[i].short}`));
}
document
  .querySelectorAll("[data-camp]")
  .forEach((button) => button.addEventListener("click", () => {
    const index = Number(button.dataset.camp);
    if (button.closest("#category-nav")) {
      island?.stop();
      openWork(index, { focus: true });
    } else {
      navigate(index);
    }
  }));
$("explore").addEventListener("click", begin);
$("experience").addEventListener("click", () => {
  island?.stop();
  openWork(0, { focus: true });
});
$("close-work").addEventListener("click", closeWork);
$("continue").addEventListener("click", closeWork);
$("overview").addEventListener("click", () => {
  closeWork();
  island?.overview();
  setWalkStatus(() => text(`全岛视角 · ${categories.length} 个展区`, `Island overview · ${categories.length} exhibits`));
});
$("home").addEventListener("click", () => {
  closeWork();
  island?.stop();
  island?.overview();
  document.body.classList.remove("exploring");
  $("welcome").removeAttribute("inert");
  setWalkStatus(defaultWalkStatus);
});
$("channel").addEventListener("click", () => { const link = profile.links[0]; if(link) window.open(link.url,"_blank","noopener,noreferrer"); });
const help = $("help-dialog");
$("help").addEventListener("click", () => {
  island?.stop();
  help.showModal();
});
$("close-help").addEventListener("click", () => help.close());
$("help-done").addEventListener("click", () => help.close());
help.addEventListener("click", (e) => {
  if (e.target === help) {
    const r = help.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      help.close();
  }
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !help.open && !$("evidence-dialog").open)
    closeWork();
});
document.querySelectorAll(".theme-picker button").forEach((b) =>
  b.addEventListener("click", () => {
    const id = b.dataset.theme;
    document.body.dataset.theme = id;
    document.documentElement.style.setProperty("--accent", themes[id].accent);
    document
      .querySelectorAll(".theme-picker button")
      .forEach((btn) => btn.setAttribute("aria-pressed", String(btn === b)));
    renderThemeCopy();
    const art = $("panel-art");
    const drawings = {
      forest:
        '<path d="m38 98 74-75 76 75H38Zm74-75v75m0-47-30 47m30-47 28 47M27 99h178"/><circle cx="184" cy="30" r="12"/>',
      desert:
        '<path d="M8 94q45-44 90-5t130-9M7 110q80-43 146-5M121 81V31m0 20q-19 0-19-18m19 7q17 0 17-17"/><circle cx="190" cy="31" r="17"/>',
      ocean:
        '<path d="M12 84q18-12 36 0t36 0t36 0t36 0t36 0t36 0M12 104q18-12 36 0t36 0t36 0t36 0t36 0t36 0M91 65l20-17-20-17q49-24 72 17-23 39-72 17Z"/><circle cx="147" cy="45" r="2"/><circle cx="187" cy="22" r="5"/>',
    };
    art.innerHTML = `<g stroke="currentColor" stroke-width="1.5" fill="none">${drawings[id]}</g>`;
    island?.setTheme(id);
    audio.setNight(id === "ocean");
  }),
);
$("sound").addEventListener("click", async () => {
  try {
    const enabled = await audio.toggle();
    $("sound").setAttribute("aria-pressed", String(enabled));
    renderSoundLabel();
    $("sound-waves").setAttribute(
      "d",
      enabled ? "M15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14" : "m16 9 5 6m0-6-5 6",
    );
  } catch {
    toast(text("当前浏览器暂时无法播放环境音。", "Ambient sound is unavailable in this browser."));
  }
});
document.addEventListener("visibilitychange", () => {
  if (audio.context) {
    if (document.hidden) audio.context.suspend();
    else if (audio.enabled) audio.context.resume();
  }
});
document.querySelectorAll(".touch-pad button").forEach((b) => {
  const [x, z] = b.dataset.dir.split(",").map(Number);
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    begin();
    island?.setTouchDirection(x, z);
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    b.addEventListener(event, () => island?.setTouchDirection(0, 0));
});
try {
  island = createIsland($("world"), {
    onReady: () => {
      $("loading").classList.add("loaded");
      setTimeout(() => ($("loading").hidden = true), 800);
    },
    onArrive: openWork,
    onLeave: () => {
      if (active >= 0) closeWork();
    },
    onMove: () => {
      begin();
      closeWork();
    },
    onBoundary: toast,
  });
} catch (error) {
  console.error(error);
  webglFailed = true;
  $("loading").hidden = true;
  $("fallback").hidden = false;
  $("camp-labels").hidden = true;
}
