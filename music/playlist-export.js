import { playlistLimit } from './playlist-import.js?v=playlist-link-20261217';

const headers = {
  title: new Set(['title','track','track title','track name','song','song name','song title','название','название трека','трек','песня','название песни']),
  artist: new Set(['artist','artists','artist name','artist names','artist name s','artist s','performer','исполнитель','исполнители','имя исполнителя','артист']),
};
const tidy = s => s.trim().slice(0,200);
const headerKey = s => s.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const separators = [',',';','\t'];

function table(source, separator) {
  const rows=[]; let row=[], cell='', quoted=false, closed=false;
  for(let i=0;i<source.length;i++) {
    const c=source[i];
    if(quoted) {
      if(c==='"' && source[i+1]==='"') {cell+='"'; i++;}
      else if(c==='"') {quoted=false;closed=true;}
      else cell+=c;
    } else if(c===separator || c==='\n' || c==='\r') {
      row.push(cell);cell='';closed=false;
      if(c!==separator) {if(c==='\r' && source[i+1]==='\n')i++; rows.push(row);row=[];}
    } else if(closed && c!==' ') throw Error('quotes');
    else if(c==='"' && !cell) quoted=true;
    else if(!closed) cell+=c;
  }
  if(quoted) throw Error('quotes');
  if(row.length || cell) rows.push([...row,cell]);
  return rows;
}

export function parsePlaylistExport(input,{title='',filename=''}={}) {
  if(typeof input!=='string' || input.length>250000) throw Error('size');
  let text=input.replace(/^\uFEFF/,'').trim();
  if(!text) throw Error('empty');
  const sepHint=text.match(/^sep=([,;\t])\r?\n/i);
  if(sepHint) text=text.slice(sepHint[0].length);
  let rows=null, a=-1, t=-1;
  for(const sep of (sepHint ? [sepHint[1]] : separators)) {
    let candidate;
    try {candidate=table(text,sep);} catch {
      const first=text.split(/\r?\n/,1)[0].split(sep).map(headerKey);
      if(first.some(x=>headers.artist.has(x)) && first.some(x=>headers.title.has(x))) throw Error('quotes');
      continue;
    }
    const keys=(candidate[0] || []).map(headerKey);
    a=keys.findIndex(x=>headers.artist.has(x));
    t=keys.findIndex(x=>headers.title.has(x));
    if(a>=0 && t>=0) {rows=candidate.slice(1).map(r=>[r[a],r[t]]);break;}
  }
  if(!rows) {
    if(/\.(csv|tsv)$/i.test(filename) || sepHint) throw Error('headers');
    rows=text.split(/\r\n|\n|\r/).filter(s=>s.trim()).map(line=>{
      const m=line.match(/^\s*(.+?)\s+[-–—]\s+(.+)$/);
      return m ? [m[1],m[2]] : [];
    });
  }
  const tracks=[];
  let skipped=0, eligible=0;
  const seen=new Set();
  for(const [a,t] of rows) {
    if(a===undefined || t===undefined || !a.trim() || !t.trim() || /^https?:\/\//i.test(a.trim()) || /^https?:\/\//i.test(t.trim())) {skipped++;continue;}
    const artist=tidy(a), title=tidy(t), key=(artist+'|'+title).toLowerCase();
    if(seen.has(key)) continue;
    seen.add(key);eligible++;
    if(tracks.length<playlistLimit) tracks.push({artist,title});
  }
  if(!tracks.length) throw Error('empty');
  return {title:tidy(title || filename.replace(/\.(csv|txt|tsv)$/i,'')),tracks,skipped,eligible,truncated:eligible>playlistLimit};
}
