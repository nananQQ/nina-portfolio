import { categories, language, text } from './content.js';
import { escapeHTML as h, safeUrl } from './schema.js';
import { assetUrl } from './asset-url.js';

const states = new Map();
let current;
const keyAt = (items, index) => String(items[index]?.id ?? index);
const selectedIndex = (items, key) => Math.max(0, items.findIndex((item, index) => String(item.id ?? index) === key));

function selectedContent(module, state) {
  const itemIndex = selectedIndex(module.items, state.item);
  const item = module.items[itemIndex];
  const itemKey = keyAt(module.items, itemIndex);
  state.item = itemKey;
  const projects = item.projects || [];
  const projectIndex = projects.length ? selectedIndex(projects, state.projects.get(itemKey)) : 0;
  const content = projects.length ? projects[projectIndex] : item;
  const contentKey = projects.length ? `${itemKey}/${keyAt(projects, projectIndex)}` : itemKey;
  if (projects.length) state.projects.set(itemKey, keyAt(projects, projectIndex));
  const chapters = content.chapters || [];
  const chapterIndex = selectedIndex(chapters, state.chapters.get(contentKey));
  if (chapters.length) state.chapters.set(contentKey, keyAt(chapters, chapterIndex));
  return { item, itemIndex, itemKey, projects, projectIndex, content, contentKey, chapters, chapterIndex };
}

function links(items = []) {
  return items.filter(link => safeUrl(link.url)).map(link =>
    `<a class="action-link" href="${h(safeUrl(link.url))}" target="_blank" rel="noopener noreferrer">${h(link.label || text('查看链接', 'View link'))} ↗</a>`
  ).join('');
}

function metrics(items = []) {
  return items.length ? `<div class="ex-metrics">${items.map(metric =>
    `<div><strong>${h(metric.value)}</strong><span>${h(metric.label)}</span></div>`
  ).join('')}</div>` : '';
}

function picture(item, cls = '') {
  const src = item.image && assetUrl(item.image);
  if (!src) return '';
  const caption = h(item.alt || item.title || '');
  return `<button type="button" class="evidence ${cls}" data-photo="${h(src)}" data-caption="${caption}" aria-label="${h(text('放大：', 'Enlarge: '))}${caption}"><img src="${h(src)}" alt="${caption}" loading="lazy"/><span class="zoom-hint">${h(text('查看原图', 'View image'))} ↗</span></button>`;
}

function fold(title, value, key, state) {
  if (!value) return '';
  return `<details class="field-fold" data-fold="${h(key)}"${state.folds.has(key) ? ' open' : ''}><summary>${h(title)} <span aria-hidden="true">＋</span></summary><p>${h(value)}</p></details>`;
}

function choices(labels, scope, selected, cls = 'choice-strip', label = '') {
  const defaultLabel = scope === 'project' ? text('选择项目案例', 'Choose a project case')
    : scope === 'chapter' ? text('选择章节', 'Choose a chapter') : text('选择内容', 'Choose an item');
  return `<div class="${cls}" aria-label="${h(label || defaultLabel)}">${labels.map((value, index) =>
    `<button type="button" data-pick="${scope}" data-index="${index}" aria-pressed="${index === selected}">${value}</button>`
  ).join('')}</div>`;
}

function careerTimeline(module, state) {
  if (!module.timeline?.length) return '';
  return `<details class="career-fold" data-fold="timeline"${state.folds.has('timeline') ? ' open' : ''}><summary>${h(text('经历时间线', 'Experience timeline'))} <span aria-hidden="true">＋</span></summary><div class="career-timeline">${module.timeline.map(entry =>
    `<article><small>${h(entry.period)}</small><h4>${h(entry.title)}</h4><p>${h(entry.text)}</p></article>`
  ).join('')}</div></details>`;
}

function roleHeading(item) {
  const period = item.period || item.dates || '';
  return `<header class="role-heading">${item.kicker ? `<span class="tiny-label">${h(item.kicker)}</span>` : ''}<h3>${h(item.title)}</h3>${period ? `<p class="role-dates">${h(period)}</p>` : ''}<p class="role-summary">${h(item.summary)}</p>${metrics(item.metrics)}</header>`;
}

function casePanel(module, state, selection, nested = false, role = false) {
  const { content, contentKey, chapters, chapterIndex } = selection;
  const heading = nested ? 'h4' : 'h3';
  const chapterHeading = nested ? 'h5' : 'h4';
  const period = role ? content.period || content.dates || '' : '';
  let view = `<div class="${module.kind === 'research' ? 'journal-cover' : 'project-cover'}"><div>${content.kicker ? `<span class="tiny-label">${h(content.kicker)}</span>` : ''}<${heading} class="case-title">${h(content.title)}</${heading}>${period ? `<p class="role-dates">${h(period)}</p>` : ''}<p class="case-summary">${h(content.summary)}</p>${metrics(content.metrics)}</div></div>`;
  view += picture(content, 'award-photo');
  if (chapters.length) {
    view += choices(chapters.map((chapter, index) => `<b>${String(index + 1).padStart(2, '0')}</b>${h(chapter.title)}`), 'chapter', chapterIndex, 'step-path');
    const chapter = chapters[chapterIndex];
    const photos = chapter.photos?.length ? `<div class="chapter-photos">${chapter.photos.map(photo => picture(photo)).join('')}</div>` : '';
    const progress = text(`第 ${chapterIndex + 1} / ${chapters.length} 节`, `Chapter ${chapterIndex + 1} of ${chapters.length}`);
    view += `<article class="${module.kind === 'research' ? 'research-leaf' : 'case-step'} story-enter"><span class="tiny-label">${h(progress)}</span><${chapterHeading} class="chapter-title">${h(chapter.title)}</${chapterHeading}><p>${h(chapter.text)}</p>${photos}</article>`;
    view += `<div class="case-footer"><span>${chapterIndex + 1} / ${chapters.length}</span>${chapterIndex < chapters.length - 1 ? `<button type="button" data-next>${h(text('继续阅读', 'Continue reading'))} →</button>` : `<span class="trail-complete">${h(text('本案例已读完', 'End of this case'))}</span>`}</div>`;
  }
  view += `<div class="paper-links">${links(content.links || (content.url ? [{ url: content.url, label: content.linkLabel || text('查看项目资料', 'View project') }] : []))}</div>`;
  view += fold(text('复盘笔记', 'Reflections'), content.reflection, `reflection:${contentKey}`, state);
  if (content.sourceNote) view += `<p class="source-note">${h(content.sourceNote)}</p>`;
  return `<section class="project-case${nested ? ' nested-case' : ''}">${view}</section>`;
}

export function mountExhibit(host, id) {
  const module = categories.find(category => category.id === id);
  if (!module) return;
  if (current?.host === host) {
    const previous = states.get(current.id);
    for (const detail of host.querySelectorAll?.('details[data-fold]') || []) {
      if (detail.open) previous?.folds.add(detail.dataset.fold);
      else previous?.folds.delete(detail.dataset.fold);
    }
  }
  current = { host, id };
  host.setAttribute?.('lang', language);
  if (!states.has(id)) states.set(id, { item: null, projects: new Map(), chapters: new Map(), folds: new Set() });
  const state = states.get(id);
  if (!module.items.length) {
    host.innerHTML = `<article class="award-card story-enter"><h3>${h(text('暂无展示内容', 'Nothing to show yet'))}</h3></article>`;
    return;
  }
  const selection = selectedContent(module, state);
  const { item, itemIndex, projects, projectIndex } = selection;
  let view = metrics(module.metrics) + `<div class="account-links">${links(module.links)}</div>`;
  if (module.kind === 'gallery') {
    view += choices(module.items.map(entry => h(entry.title)), 'item', itemIndex);
    view += `<article class="screening story-enter ${item.image ? '' : 'text-only'}">${picture(item, 'poster')}<div class="screening-copy"><span class="tiny-label">${h(item.kicker)}</span><h3>${h(item.title)}</h3><p class="creative-summary">${h(item.summary)}</p>${metrics(item.metrics)}${links(item.url ? [{ url: item.url, label: item.linkLabel || text('查看作品', 'View work') }] : [])}</div></article>`;
    view += fold(text('复盘笔记', 'Reflections'), item.reflection, `reflection:${selection.contentKey}`, state);
    if (item.sourceNote) view += `<p class="source-note">${h(item.sourceNote)}</p>`;
  } else if (module.kind === 'awards') {
    view += choices(module.items.map((entry, index) => `<span class="medal">${h(entry.rank || String(index + 1).padStart(2, '0'))}</span><span>${h(entry.title)}</span>`), 'item', itemIndex, 'medal-shelf');
    view += `<article class="award-card story-enter"><div class="award-heading"><div><span class="tiny-label">${h(item.kicker)}</span><h3>${h(item.title)}</h3></div>${item.result ? `<strong>${h(item.result)}</strong>` : ''}</div>${picture(item, 'award-photo')}<p class="photo-caption">${h(item.summary)}</p>${metrics(item.metrics)}${links(item.url ? [{ url: item.url, label: item.linkLabel || text('查看活动或作品', 'View event or work') }] : [])}</article>`;
    view += fold(text('复盘笔记', 'Reflections'), item.reflection, `reflection:${selection.contentKey}`, state);
    if (item.sourceNote) view += `<p class="source-note">${h(item.sourceNote)}</p>`;
  } else {
    const roles = module.id === 'work-projects' || module.items.some(entry => entry.projects?.length);
    if (!roles) view += careerTimeline(module, state);
    if (module.items.length > 1) {
      view += choices(module.items.map(entry => h(entry.label || entry.title)), 'item', itemIndex, roles ? 'choice-strip role-tabs' : 'choice-strip', roles ? text('选择工作经历', 'Choose an experience') : '');
    }
    if (roles && projects.length) view += roleHeading(item);
    if (projects.length) {
      view += `<p class="case-picker-label">${h(text('项目案例', 'Project cases'))}</p>`;
      view += choices(projects.map(project => h(project.title)), 'project', projectIndex, 'choice-strip project-tabs');
    }
    view += casePanel(module, state, selection, projects.length > 0, roles && !projects.length);
  }
  host.innerHTML = view;
}

function refresh(scope, index) {
  const panel = document.getElementById('work');
  const scroll = panel?.scrollTop;
  mountExhibit(current.host, current.id);
  current.host.querySelector(`[data-pick="${scope}"][data-index="${index}"]`)?.focus({ preventScroll: true });
  if (panel) panel.scrollTop = scroll;
}

document.addEventListener('click', event => {
  const target = event.target;
  if (!current || !target.closest) return;
  const button = target.closest('[data-pick]');
  if (button && current.host.contains(button)) {
    const module = categories.find(category => category.id === current.id);
    if (!module?.items.length) return;
    const state = states.get(current.id);
    const selection = selectedContent(module, state);
    const index = Number(button.dataset.index);
    const scope = button.dataset.pick;
    const items = scope === 'item' ? module.items : scope === 'project' ? selection.projects : scope === 'chapter' ? selection.chapters : [];
    if (!Number.isInteger(index) || index < 0 || index >= items.length) return;
    if (scope === 'item') state.item = keyAt(items, index);
    if (scope === 'project') state.projects.set(selection.itemKey, keyAt(items, index));
    if (scope === 'chapter') state.chapters.set(selection.contentKey, keyAt(items, index));
    refresh(scope, index);
    return;
  }
  const next = target.closest('[data-next]');
  if (next && current.host.contains(next)) {
    const module = categories.find(category => category.id === current.id);
    if (!module?.items.length) return;
    const state = states.get(current.id);
    const selection = selectedContent(module, state);
    const index = selection.chapterIndex + 1;
    if (index < selection.chapters.length) {
      state.chapters.set(selection.contentKey, keyAt(selection.chapters, index));
      refresh('chapter', index);
    }
    return;
  }
  const photo = target.closest('[data-photo]');
  if (photo && current.host.contains(photo)) {
    const dialog = document.getElementById('evidence-dialog');
    if (!dialog?.showModal) return;
    dialog.querySelector('img').src = photo.dataset.photo;
    dialog.querySelector('img').alt = photo.dataset.caption;
    dialog.querySelector('p').textContent = photo.dataset.caption;
    dialog.showModal();
  }
});

const evidence = document.getElementById('evidence-dialog');
document.getElementById('close-evidence')?.addEventListener('click', () => evidence?.close());
evidence?.addEventListener('click', event => { if (event.target === evidence) evidence.close(); });
evidence?.addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
