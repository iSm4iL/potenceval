import { normalize, isPreviewUrl } from './catalog.js';
export const playlistLimit = 60;
const MAX_TRACKS = playlistLimit;

const clean = v => typeof v === 'string' ? v.trim().slice(0,200) : '';
const key = (artist,title) => normalize(artist) + '|' + normalize(title);
const titleKeys = track => [...new Set([normalize(track.title)].filter(Boolean))];
const artistKeys = track => [...new Set([track.artist, ...(track.artistNames || [])].map(normalize).filter(Boolean))];

export async function collectPlaylist(source, {catalog = [], search, check, signal} = {}) {
  if (!Array.isArray(source?.tracks)) throw Error('Invalid playlist contents');
  const inputs = new Map(), index = new Map();
  for (const raw of source.tracks.slice(0,MAX_TRACKS)) {
    const artist = clean(raw?.artist), title = clean(raw?.title);
    if (normalize(artist) && normalize(title)) inputs.set(key(artist,title),{artist,title});
  }
  for (const entry of catalog) for (const artist of artistKeys(entry)) for (const title of titleKeys(entry)) {
    const k = key(artist,title);
    if (!index.has(k)) index.set(k,[]);
    index.get(k).push(entry);
  }
  const input = [...inputs.values()], output = new Array(input.length);
  let cursor = 0;
  async function worker() {
    while (cursor < input.length) {
      signal?.throwIfAborted();
      const position = cursor++, row = input[position], k = key(row.artist,row.title);
      const accept = q => q && Number.isSafeInteger(q.deezerId) && q.deezerId > 0 && isPreviewUrl(q.preview) &&
        artistKeys(q).includes(normalize(row.artist)) && titleKeys(q).includes(normalize(row.title));
      let found, failed = false;
      for (const candidate of (index.get(k) || []).slice(0,2)) {
        try {
          const verified = await check(candidate.deezerId,{signal});
          if (accept(verified)) { found = verified; break; }
        } catch { signal?.throwIfAborted(); }
      }
      if (!found && search) {
        try { found = (await search(row,{signal})).find(accept); }
        catch { signal?.throwIfAborted(); failed = true; }
      }
      output[position] = {row,found,failed};
    }
  }
  await Promise.all(Array.from({length:Math.min(input.length,3)},worker));
  signal?.throwIfAborted();
  const tracks = [], missed = [], seen = new Set();
  let errors = 0;
  for (const {row,found,failed} of output) {
    if (!found) { missed.push(row); if (failed) errors++; continue; }
    if (!seen.has(found.answerKey) && !seen.has(found.id)) { tracks.push(found); seen.add(found.answerKey); seen.add(found.id); }
  }
  return {title:clean(source.title).slice(0,64),tracks,missed,errors,total:input.length,truncated:source.tracks.length>MAX_TRACKS || source.truncated===true};
}
