import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHTML } from '../src/schema.js';

const listeners = new Map();
const panel = { scrollTop: 24 };
const dialog = { addEventListener() {}, close() {} };
globalThis.document = {
  addEventListener(type, listener) { listeners.set(type, listener); },
  getElementById(id) { return id === 'work' ? panel : dialog; },
};
const content = await import('../src/content.js');
const { mountExhibit } = await import('../src/exhibits.js');
after(() => { delete globalThis.document; });

function makeHost() {
  return {
    innerHTML: '',
    contains() { return true; },
    setAttribute() {},
    querySelectorAll() { return []; },
    querySelector() { return { focus() {} }; },
  };
}
function pick(scope, index) {
  const button = { dataset: { pick: scope, index: String(index) } };
  listeners.get('click')({ target: { closest(selector) { return selector === '[data-pick]' ? button : null; } } });
}
function isSelected(host, scope, index) {
  return host.innerHTML.includes(`data-pick="${scope}" data-index="${index}" aria-pressed="true"`);
}

test('Confirmed empty sections render neutrally, then allow real content', () => {
  content.setLanguage('zh');
  const host = makeHost();
  for (const module of content.categories) {
    const items = module.items;
    try {
      module.items = [];
      mountExhibit(host, module.id);
      assert.match(host.innerHTML, /暂无展示内容/);
      assert.ok(!host.innerHTML.includes(items[0].title));
      module.items = items;
      mountExhibit(host, module.id);
      assert.ok(!host.innerHTML.includes('暂无展示内容'));
    } finally { module.items = items; }
  }
});

test('Role tabs contain four i-Search cases; internships retain complete case panels', () => {
  content.setLanguage('zh');
  const module = content.categories.find(category => category.id === 'work-projects');
  const host = makeHost();
  mountExhibit(host, module.id);
  pick('item', 0);
  assert.equal((host.innerHTML.match(/data-pick="item"/g) || []).length, 3);
  assert.equal((host.innerHTML.match(/data-pick="project"/g) || []).length, 4);
  assert.match(host.innerHTML, /class="role-heading"/);
  assert.ok(!host.innerHTML.includes('conversation-card'));
  pick('project', 2);
  pick('chapter', 1);
  assert.ok(host.innerHTML.includes(escapeHTML(module.items[0].projects[2].chapters[1].text)));
  assert.equal(panel.scrollTop, 24);

  pick('item', 1);
  const internship = module.items[1];
  assert.ok(!host.innerHTML.includes('data-pick="project"'));
  assert.ok(host.innerHTML.includes(escapeHTML(internship.kicker)));
  assert.equal(host.innerHTML.split(escapeHTML(internship.summary)).length - 1, 1);
  pick('chapter', 1);
  assert.ok(host.innerHTML.includes(escapeHTML(internship.chapters[1].text)));

  content.setLanguage('en');
  mountExhibit(host, module.id);
  const english = content.categories.find(category => category.id === module.id);
  assert.ok(isSelected(host, 'item', 1));
  assert.ok(isSelected(host, 'chapter', 1));
  assert.ok(host.innerHTML.includes(escapeHTML(english.items[1].chapters[1].text)));
  assert.ok(host.innerHTML.includes('End of this case'));

  pick('item', 0);
  assert.ok(isSelected(host, 'project', 2));
  assert.ok(isSelected(host, 'chapter', 1));
  assert.ok(host.innerHTML.includes(escapeHTML(english.items[0].projects[2].chapters[1].text)));
});

test('Language remounts retain case and chapter by ID even when order changes', () => {
  content.setLanguage('zh');
  const host = makeHost();
  mountExhibit(host, 'work-projects');
  pick('item', 0);
  pick('project', 2);
  pick('chapter', 1);
  const chinese = content.categories.find(category => category.id === 'work-projects');
  const projectId = chinese.items[0].projects[2].id;
  const chapterId = chinese.items[0].projects[2].chapters[1].id;

  content.setLanguage('en');
  const english = content.categories.find(category => category.id === 'work-projects');
  const original = english.items;
  try {
    english.items = original.map((item, index) => index ? item : {
      ...item,
      projects: [...item.projects].reverse().map(project => project.id === projectId ? { ...project, chapters: [...project.chapters].reverse() } : project),
    });
    mountExhibit(host, english.id);
    const projectIndex = english.items[0].projects.findIndex(project => project.id === projectId);
    const project = english.items[0].projects[projectIndex];
    const chapterIndex = project.chapters.findIndex(chapter => chapter.id === chapterId);
    assert.ok(isSelected(host, 'project', projectIndex));
    assert.ok(isSelected(host, 'chapter', chapterIndex));
    assert.ok(host.innerHTML.includes(escapeHTML(project.chapters[chapterIndex].text)));
  } finally {
    english.items = original;
    content.setLanguage('zh');
  }
});

test('Photo controls and chapter status use the current language', () => {
  content.setLanguage('en');
  try {
    const module = content.categories.find(category => category.id === 'research');
    const host = makeHost();
    mountExhibit(host, module.id);
    const chapterIndex = module.items[0].chapters.findIndex(chapter => chapter.photos?.length);
    assert.ok(chapterIndex >= 0);
    pick('chapter', chapterIndex);
    assert.match(host.innerHTML, /aria-label="Enlarge: /);
    assert.ok(host.innerHTML.includes('View image'));
    assert.ok(host.innerHTML.includes(`Chapter ${chapterIndex + 1} of`));
    assert.ok(!host.innerHTML.includes('查看原图'));
  } finally { content.setLanguage('zh'); }
});
