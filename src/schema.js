const kinds = new Set(['gallery','awards','research','projects']);
const slots = [
 {position:[-6.7,3.4],arrival:[-5.4,4.9],color:'#e99364'},
 {position:[6.6,3],arrival:[5,4.6],color:'#a38bbf'},
 {position:[5.4,-5.8],arrival:[4,-4.3],color:'#79a8b8'},
 {position:[-5.9,-5.8],arrival:[-4.4,-4.2],color:'#d7aa53'}
];
export function safeUrl(value) {
 if (!value) return '';
 try { const u = new URL(value); return ['https:','http:','mailto:'].includes(u.protocol) ? value : ''; } catch { return ''; }
}
export function escapeHTML(value='') {return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function checkImage(item) {
 if (item.image && !/^\/assets\/[a-zA-Z0-9_.-]+$/.test(item.image)) throw new Error('Images must be staged under /assets/');
}

function normalizeItems(items, needsChapters, prefix = 'item') {
 const ids = new Set();
 return items.map((item, index) => {
  if (!item?.title || !item.summary) throw new Error('Each item needs a title and summary');
  const id = item.id ?? `${prefix}-${index + 1}`;
  if (typeof id !== 'string' || !id || ids.has(id)) throw new Error('Item ids must be unique nonempty strings');
  ids.add(id);
  checkImage(item);
  if (item.projects !== undefined && !Array.isArray(item.projects)) throw new Error('Projects must be an array');
  const projects = item.projects?.length ? normalizeItems(item.projects, true, 'project') : undefined;
  if (item.chapters !== undefined && !Array.isArray(item.chapters)) throw new Error('Chapters must be an array');
  if (needsChapters && !projects && !item.chapters?.length) throw new Error('Research and projects need chapters');
  const chapterIds = new Set();
  const chapters = item.chapters?.map((chapter, chapterIndex) => {
   if (!chapter?.title || !chapter.text) throw new Error('Each chapter needs a title and text');
   const chapterId = chapter.id ?? `chapter-${chapterIndex + 1}`;
   if (typeof chapterId !== 'string' || !chapterId || chapterIds.has(chapterId)) throw new Error('Chapter ids must be unique nonempty strings');
   chapterIds.add(chapterId);
   if (chapter.photos !== undefined && !Array.isArray(chapter.photos)) throw new Error('Chapter photos must be an array');
   chapter.photos?.forEach(checkImage);
   return { ...chapter, id: chapterId };
  });
  return { ...item, id, ...(projects ? { projects } : {}), ...(chapters ? { chapters } : {}) };
 });
}

export function normalizePortfolio(data) {
 if (!data || data.version !== 1) throw new Error('portfolio.version must be 1');
 if (!data.profile?.name || !data.profile?.title) throw new Error('Profile name and website title are required');
 if (!Array.isArray(data.modules) || ![3,4].includes(data.modules.length)) throw new Error('Choose 3 or 4 modules');
 const ids = new Set();
 const categories = data.modules.map((m,i)=>{
  if(!/^[a-z][a-z0-9-]*$/.test(m.id)||ids.has(m.id)) throw new Error('Module ids must be unique lowercase slugs');
  ids.add(m.id);
  if (!m.name || !m.short || !kinds.has(m.kind)) throw new Error('Module name, short label and supported kind are required');
  if (!Array.isArray(m.items) || (!m.items.length && m.emptyConfirmed !== true)) throw new Error('Provide real items or explicitly confirm an empty section');
  const items = normalizeItems(m.items, ['research','projects'].includes(m.kind));
  return {...m,items,...slots[i],number:String(i+1).padStart(2,'0'),english:m.english||'',intro:m.intro||'',description:m.description||''};
 });
 return {profile:{...data.profile,links:(data.profile.links||[]).filter(l=>safeUrl(l.url))},categories};
}
