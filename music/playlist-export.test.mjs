import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePlaylistExport} from './playlist-export.js';
test('Soundiiz title,artist export ignores album, provider links and quoted commas',()=>{
 const raw='\uFEFFtitle,artist,album,isrc,platform,trackId,duration,addedDate,addedBy,url\r\n"One, Two","Да ""нет""",A,XYZ,yandex,1,,,"private user",https://example.com/1\r\n,,A,,,,,';
 const d=parsePlaylistExport(raw,{filename:'Rock.csv'});
 assert.equal(d.title,'Rock'); assert.equal(d.skipped,1);
 assert.deepEqual(d.tracks,[{artist:'Да "нет"',title:'One, Two'}]);
});
test('Tune My Music headers, explicit delimiters and rows copied from plain text',()=>{
 const csv='sep=;\r\nTrack Name;Artist Name;Album Name\r\n"Во;т";Тест;Альбом';
 assert.deepEqual(parsePlaylistExport(csv).tracks,[{artist:'Тест',title:'Во;т'}]);
 const text='Артист — Трек-1\nArtist - Song - Live\nСтрока без артиста';
 assert.deepEqual(parsePlaylistExport(text).tracks,[{artist:'Артист',title:'Трек-1'},{artist:'Artist',title:'Song - Live'}]);
 assert.equal(parsePlaylistExport(text).skipped,1);
});
test('rejects URL-only lists and malformed CSV and caps unique tracks',()=>{
 assert.throws(()=>parsePlaylistExport('https://open.spotify.com/track/1'),/empty/);
 assert.throws(()=>parsePlaylistExport('title,artist\n"unfinished,Artist',{filename:'Example.csv'}),/quotes/);
 assert.throws(()=>parsePlaylistExport('album,url\n1,2',{filename:'Example.csv'}),/headers/);
 const large=Array.from({length:61},(_,i)=>'X — Track '+i).join('\n');
 assert.equal(parsePlaylistExport(large).tracks.length,60);
 assert.equal(parsePlaylistExport(large).truncated,true);
});
