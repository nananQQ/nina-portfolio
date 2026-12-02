import {test} from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/portfolio.json' with {type:'json'};
import {normalizePortfolio,escapeHTML,safeUrl} from '../src/schema.js';
test('Three modules yield exactly three scene slots',()=>{
 const d=structuredClone(data);d.modules=d.modules.slice(0,3);
 const {categories}=normalizePortfolio(d);assert.equal(categories.length,3);assert.equal(categories.at(-1).number,'03');
});
test('Unsupported counts and duplicate ids rejected',()=>{
 const d=structuredClone(data);d.modules=d.modules.slice(0,2);assert.throws(()=>normalizePortfolio(d));
 d.modules=structuredClone(data.modules);d.modules[1].id=d.modules[0].id;assert.throws(()=>normalizePortfolio(d));
});
test('Untrusted captions stay text and executable links are not emitted',()=>{
 assert.equal(escapeHTML('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;');
 assert.equal(safeUrl('javascript:alert(1)'), '');assert.equal(safeUrl('data:text/html,abc'),'');
 assert.equal(safeUrl('https://example.org/work'), 'https://example.org/work');
});

test('Empty sections require explicit confirmation and retain all four scene slots',()=>{
 const d=structuredClone(data);
 if(d.modules.length===3) d.modules.push({...structuredClone(d.modules[0]),id:'fourth-section'});
 for (const m of d.modules) m.items=[];
 assert.throws(()=>normalizePortfolio(d));
 for (const m of d.modules) m.emptyConfirmed=true;
 const {categories}=normalizePortfolio(d);
 assert.equal(categories.length,4);
 assert.deepEqual(categories.map(m=>m.number),['01','02','03','04']);
 assert.ok(categories.every(m=>m.items.length===0));
});

test('Role containers support nested cases while validating every leaf and photo',()=>{
 const d=structuredClone(data);
 d.modules[0].items=[{id:'employer',title:'Employer',summary:'Role summary',projects:[
  {id:'case-one',title:'Project',summary:'Case summary',chapters:[{title:'Work',text:'Implemented and tested.'}]}
 ]}];
 const normalized=normalizePortfolio(d).categories[0].items[0];
 assert.equal(normalized.id,'employer');
 assert.equal(normalized.projects[0].id,'case-one');
 assert.equal(normalized.projects[0].chapters[0].id,'chapter-1');
 const project=d.modules[0].items[0].projects[0];
 project.chapters=[];
 assert.throws(()=>normalizePortfolio(d),/need chapters/);
 project.chapters=[{title:'Work',text:'Implemented.',photos:[{image:'/private.png'}]}];
 assert.throws(()=>normalizePortfolio(d),/staged under/);
 project.chapters=[{id:'same',title:'First',text:'One'},{id:'same',title:'Second',text:'Two'}];
 assert.throws(()=>normalizePortfolio(d),/Chapter ids/);
});
