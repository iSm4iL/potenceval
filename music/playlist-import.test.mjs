import test from 'node:test';
import assert from 'node:assert/strict';
import {collectPlaylist} from './playlist-import.js';
const track = (id, artist, title, preview = 'https://cdns-preview-1.dzcdn.net/a.mp3') => ({
 id:`dz-${id}`,deezerId:id,artist,title,artistNames:[artist],answerKey:`123|${title}`,preview,
});
test('match artist and title and skip remixes, unavailable previews and duplicate requests',async () => {
 const source={title:'List',tracks:[{artist:'Би-2',title:'Полковнику'},{artist:'A',title:'Трек'},{artist:'A',title:'Трек'},{artist:'A',title:'Другое'}]};
 const first=track(1,'Би-2','Полковнику'), second=track(2,'A','Трек');
 const resolved=await collectPlaylist(source,{catalog:[first], check:async()=>first,
  search:async({title})=>title==='Трек' ? [track(3,'Z','Трек'),track(4,'A','Трек (Remix)'),second] : [track(5,'A','Другое','https://invalid.example/a.mp3')]});
 assert.deepEqual(resolved.tracks.map(t=>t.deezerId),[1,2]); assert.equal(resolved.total,3);
 assert.deepEqual(resolved.missed,[{artist:'A',title:'Другое'}]);
});
