import test from 'node:test';
import assert from 'node:assert/strict';
import {COUNTRIES as RAW} from './countries.js';
import {FACT_PAIRS,PERSON_ROSTER,editorialFacts} from './editorial.js';
import {EXPANDED_FACTS} from './fact-expansion.js';
import {localizeCountry} from './i18n.js';
import {selectFacts} from './game.js';
import {BRANDS} from './brands.js';
const ids=RAW.map(c=>c.id).sort();
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
test('curated runtime is complete, never revives legacy facts or people and has compatible pairs',()=>{
 assert.deepEqual(Object.keys(FACT_PAIRS).sort(),ids);
 for(const raw of RAW)for(const locale of ['ru','en']){
  const c=localizeCountry(raw,locale),entries=editorialFacts(c.id,locale);
  assert.deepEqual(c.factEntries,entries);assert.deepEqual(c.facts,entries.map(f=>f.text));
  assert.equal(c.person===null,!PERSON_ROSTER[c.id],c.id);
  for(const history of [[],c.facts])for(const n of [0,.3,.9]){
   const pair=selectFacts(entries,history,()=>n,c.personSubjects);assert.equal(pair.length,2,c.id);
   const [a,b]=pair.map(text=>entries.find(e=>e.text===text));assert.notEqual(a.topic,b.topic,c.id);
   assert(!a.subjects.some(s=>b.subjects.includes(s)),c.id);
  }
  for(const text of c.facts){
   assert.doesNotMatch(text,/Азиатск.{0,12}игр|Asian Games|1966|Эз-Зубара|Когурё/iu,c.id);
   if(locale==='ru')for(const name of [raw.name,...raw.aliases])assert.doesNotMatch(text,new RegExp(`(?<![\\p{L}])${escape(name)}(?![\\p{L}])`,'iu'),c.id);
   if(c.person)assert(!text.includes(c.person[0]),c.id);
  }
 }
});

test('known place-name spoilers are absent from active clue text in both languages',()=>{
 const spoilers=/Праге|Prague|Будапеште|Budapest|Сараеве|Sarajevo|Скопье|Skopje|Калькутте|Kolkata|Афинах|Athens|Даугавпилс|Daugavpils|Занзибар|Zanzibar|Арекипе|Arequipa|Монтевидео|Montevideo|Windhoek|Havana Club|Birra Korça/iu;
 for(const raw of RAW)for(const locale of ['ru','en']){
  const c=localizeCountry(raw,locale);
  assert.doesNotMatch([...c.facts,...c.person,...BRANDS[c.id]].join(' '),spoilers,c.id);
 }
});
test('expanded facts have primary source links and each dossier cycles through at least three eligible facts', () => {
 const slugs = new Set();
 for (const [id, facts] of Object.entries(EXPANDED_FACTS)) {
  assert(ids.includes(id), id);
  for (const [slug, topic, difficulty, ru, en, source] of facts) {
   assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
   assert(!slugs.has(`${id}:${slug}`), slug);
   slugs.add(`${id}:${slug}`);
   assert.match(topic, /^[a-z][a-z-]+$/);
   assert(['anchor', 'direct'].includes(difficulty));
   assert(ru === ru.trim() && en === en.trim(), slug);
   assert.equal(new URL(source).protocol, 'https:', slug);
  }
 }
 for (const raw of RAW) for (const locale of ['ru', 'en']) {
  const c = localizeCountry(raw, locale);
  const playable = c.factEntries.filter(f => f.difficulty !== 'reserve' && !f.subjects.some(s => c.personSubjects.includes(s)));
  assert(playable.length >= 3, `${raw.id}: at least three playable facts`);
  const leads = new Set();
  let history = [];
  for (let round = 0; round < playable.length * 3; round++) {
   const pair = selectFacts(c.factEntries, history, () => 0, c.personSubjects);
   leads.add(pair[0]);
   history = [...history.filter(text => !pair.includes(text)), ...pair];
  }
  assert.deepEqual(new Set(history), new Set(playable.map(f => f.text)), `${raw.id}: all playable facts rotate`);
  assert(leads.size >= 2, `${raw.id}: the free clue also rotates`);
 }
});

test('reviewed giveaway facts leave rotation and their replacements carry sources', () => {
 const giveaways = {
  AU: /Кенгуру|kangaroos|Большой Барьерный риф|Great Barrier Reef/iu,
  CA: /Кленовый лист|maple leaf/iu,
  FR: /Мона Лиза|Mona Lisa/iu,
  GB: /Гарри Поттер|Harry Potter|Стоунхендж|Stonehenge/iu,
  RU: /Транссибирская|Trans.Siberian/iu,
  US: /высадились на Луну|first landed on the Moon/iu,
 };
 for (const [id, pattern] of Object.entries(giveaways)) {
  for (const locale of ['ru', 'en']) {
   const entries = editorialFacts(id, locale);
   assert.doesNotMatch(entries.map(f => f.text).join(' '), pattern, id);
   assert(entries.some(f => f.difficulty === 'anchor' && f.source), id);
  }
 }
 const reviewedBaseFacts = Object.entries(FACT_PAIRS).flatMap(([id, facts]) =>
  facts.flatMap(([, , , details], index) => details ? [{id, index, details}] : []));
 assert(reviewedBaseFacts.length > 0);
 for (const {id, index, details} of reviewedBaseFacts) {
  assert.equal(new URL(details.source).protocol, 'https:', id);
  for (const locale of ['ru', 'en']) {
   const entry = editorialFacts(id, locale)[index];
   assert.equal(entry.source, details.source, id);
   assert.equal(entry.difficulty, 'anchor', id);
  }
 }
});

test('footballers remain limited to a small set of internationally recognised players',()=>{
 const players=Object.entries(PERSON_ROSTER).filter(([,p])=>/footballer/i.test(p[3]));
 assert.deepEqual(players.map(([id])=>id).sort(),['AR','CM','PT']);
 assert.deepEqual(Object.keys(PERSON_ROSTER).sort(),ids);
 for(const [id,p] of Object.entries(PERSON_ROSTER)){
  assert(ids.includes(id));assert.equal(p.length,6);assert(p.slice(0,4).every(s=>typeof s==='string'&&s.length>=3));
 }
});
