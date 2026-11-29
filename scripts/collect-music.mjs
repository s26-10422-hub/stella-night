// 공식 공개 자료만 읽어 초기 곡 목록을 갱신한다. 키와 조회수는 파일에 남기지 않는다.
import { readFile, writeFile } from 'node:fs/promises';
import { validateSupplementVideo } from './music-supplement-validation.mjs';
const key = process.env.YOUTUBE_API_KEY;
const collectedSince = Date.now();
if (!key) throw new Error('유튜브 연결 필요');
const names = ['강지','아야츠노 유니','사키하네 후야','시라유키 히나','네네코 마시로','아카네 리제','아라하시 타비','텐코 시부키','아오쿠모 린','하나코 나나','유즈하 리코','시즈키 토아','코가네 랑','하나요 히요리','토키노 메리','아이리 칸나'];
const roman = ['Gangzi','Ayatsuno Yuni','Sakihane Huya','Shirayuki Hina','Neneko Mashiro','Akane Lize','Arahashi Tabi','Tenko Shibuki','Aokumo Rin','Hanako Nana','Yuzuha Riko','Shizuki Toa','Cogane Rang','Hanayo Hiyori','Tokino Mary','Airi Kanna'];
const handles = ['@GANGZI1','@ayatsunoyuni','UC0YQnenKBCu5sGb7H61n6HA','@shirayukihina','@neneko_mashiro','@akanelize','@arahashitabi','UCYxLMfeX1CbMBll9MsGlzmw','UCQmcltnre6aG9SkDRYZqFIg','UCcA21_PzN1EhNe7xS4MJGsQ','UCj0c1jUr91dTetIQP2pFeLA','@ShizukiToa','@coganerang','@HanayoHiyori','@TokinoMaryChannel','@airikanna','@stellive_official'];
const decode = s => s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#039;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).trim();
async function text(url) { const r=await fetch(url,{signal:AbortSignal.timeout(30000)}); if(!r.ok) throw new Error(`공식 자료 응답 ${r.status}`); return r.text(); }
async function yt(resource,params) { const u=new URL(`https://www.googleapis.com/youtube/v3/${resource}`);for(const[k,v]of Object.entries({...params,key}))u.searchParams.set(k,v);try{const r=await fetch(u,{signal:AbortSignal.timeout(30000),redirect:'manual'});if(!r.ok)throw new Error();return await r.json();}catch{throw new Error(`유튜브 ${resource} 확인 실패`);} }
async function mapLimit(values,n,fn){let i=0;const out=[];await Promise.all(Array.from({length:n},async()=>{while(i<values.length){const at=i++;out[at]=await fn(values[at],at);}}));return out;}
const html=await text('https://stellive.me/music');
const pages=[...html.matchAll(/<div class="bh_title ff-nn">\s*<a href="\/music\/(\d+)">\s*<span class="bh">(.*?)<\/span>\s*<\/a>\s*<\/div>\s*<div class="name ff-nn">(.*?)<\/div>/gs)].map(m=>({page:+m[1],title:decode(m[2]),artist:decode(m[3])}));
const declared=Number(decode(html).match(/총\s*([\d,]+)건/)?.[1]?.replaceAll(',',''));
if(!declared||pages.length!==declared)throw new Error('공식 전체 목록 수 확인 필요');
const tracks=new Map();const failures=[];
await mapLimit(pages,6,async(p,i)=>{try{const s=await text(`https://stellive.me/music/${p.page}`);const body=s.match(/<!--BeforeDocument[^>]*-->(.*?)<!--AfterDocument/s)?.[1]||'';const ids=[...new Set([...body.matchAll(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/g)].map(m=>m[1]))];if(!ids.length){failures.push(p.page);return;}for(const id of ids){const memberIds=roman.flatMap((n,i)=>p.artist.toLowerCase().includes(n.toLowerCase())?[i]:[]);const unit=/universe/i.test(p.artist)?'2기':/clich/i.test(p.artist)?'3기':/everys/i.test(p.artist)?'1기':null;tracks.set(id,{id,title:p.title.replace(/『.*$/,'').replace(/\s*Cover\s*$/i,'').trim(),artist:memberIds.length?memberIds.map(i=>names[i]).join(' · '):p.artist,memberIds,unit,kind:/cover/i.test(p.title)?'cover':'original',source:`https://stellive.me/music/${p.page}`});}}catch{failures.push(p.page);}if(i%60===0)console.log('공식 상세 확인',i,'/',pages.length);});
const channels=[];const uploads=[];let inspected=0;
const exclude=/shorts?|쇼츠|노래방|노래뱅|歌枠|karaoke|다시보기|풀버전.*방송|하이라이트|티저|teaser|preview|trailer|reaction|리액션|메이킹|making|비하인드|behind|챌린지|challenge|ASMR|1시간|한 시간|한시간|playlist|플레이리스트|노래모음|노래 모음|모아보기|노래 월드컵|작업실|녹음실|녹음 비하인드/i;
for(let memberId=0;memberId<handles.length;memberId++){
 const h=handles[memberId];const c=(await yt('channels',{part:'id,contentDetails,snippet',...(h.startsWith('@')?{forHandle:h}:{id:h})})).items?.[0];if(!c)throw new Error(`공식 채널 확인 필요 ${memberId}`);
 const playlist=c.contentDetails.relatedPlaylists.uploads;channels.push({memberId:memberId===16?null:memberId,id:c.id,playlist,name:memberId===16?'스텔라이브':names[memberId]});
 let pageToken='';let pagesRead=0;
  do{const data=await yt('playlistItems',{part:'snippet,contentDetails',playlistId:playlist,maxResults:'50',...(pageToken?{pageToken}:{})});for(const item of data.items||[]){inspected++;const s=item.snippet;const title=s.title;const id=item.contentDetails.videoId;uploads.push({id,title,memberId:memberId===16?null:memberId,publishedAt:item.contentDetails.videoPublishedAt});if(tracks.has(id)||exclude.test(title))continue;const isCover=/cover|커버|歌ってみた/i.test(title);const original=/\boriginal\b|오리지널|\b(?:MV|M\/V)\b|official\s*(?:music|lyric|audio)|\|\s*Twinkle|별이 시작되는 곳/i.test(title);if(!isCover&&!original)continue;tracks.set(id,{id,title,artist:memberId===16?'스텔라이브':names[memberId],memberIds:memberId===16?[]:[memberId],unit:null,kind:isCover?'cover':'original',source:`https://www.youtube.com/watch?v=${id}`});}pageToken=data.nextPageToken||'';pagesRead++;if(pagesRead>250)throw new Error('채널 목록 확인 범위 초과');}while(pageToken);
 console.log('공식 채널 확인',memberId+1,'/ 17, 후보',tracks.size);
}
// 기존에 사용자가 확인한 추천 영상도 같은 영상 ID로 합친다.
const existing=(await import('node:fs/promises')).readFile;const videos=await existing('src/musicVideos.ts','utf8');
for(const id of [...videos.matchAll(/(?:official\(|channel\(|id: )"([\w-]{11})"/g)].map(m=>m[1]))if(!tracks.has(id))tracks.set(id,{id,title:'',artist:'',memberIds:[],unit:null,kind:'cover',source:`https://www.youtube.com/watch?v=${id}`});
// 공식 채널의 영상 제목·설명과 음악 재생목록으로 확인한 예외도 재수집 시 보존한다.
const supplement = JSON.parse(await readFile('src/musicSupplement.json', 'utf8'));
for (const { external, ...t } of supplement) tracks.set(t.id, { ...tracks.get(t.id), ...t, artist: t.artist ?? t.memberIds.map(i => names[i]).join(' · '), unit: null, source: external?.source ?? `https://www.youtube.com/watch?v=${t.id}` });
await writeFile('/tmp/opencode/music-uploads-audit.json',JSON.stringify(uploads));
await writeFile('/tmp/opencode/music-candidates.json',JSON.stringify({tracks:[...tracks.values()],channels,pages,collectedSince,failures,inspected}));
const ids=[...tracks.keys()];let unavailable=0;
for(let i=0;i<ids.length;i+=50){const batch=ids.slice(i,i+50);const data=await yt('videos',{part:'snippet,status,contentDetails,liveStreamingDetails',id:batch.join(',')});const found=new Set();for(const v of data.items||[]){found.add(v.id);const t=tracks.get(v.id);if(v.status.privacyStatus!=='public'||v.snippet.liveBroadcastContent!=='none'||!/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.test(v.contentDetails.duration)||exclude.test(v.snippet.title)){tracks.delete(v.id);unavailable++;continue;}const match=v.contentDetails.duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);const seconds=+(match[1]||0)*3600+ +(match[2]||0)*60+ +(match[3]||0);if(seconds<60||seconds>1800){tracks.delete(v.id);unavailable++;continue;}t.youtubeTitle=v.snippet.title;t.publishedAt=Date.parse(v.snippet.publishedAt);t.embeddable=!!v.status.embeddable;if(!t.title)t.title=v.snippet.title;const owner=channels.find(c=>c.id===v.snippet.channelId);if(!t.artist){t.artist=owner?.name||v.snippet.channelTitle;t.memberIds=owner?.memberId!=null?[owner.memberId]:[];}t.channelId=v.snippet.channelId;}
 for (const t of supplement.filter(t => batch.includes(t.id))) {
   const video = data.items?.find(v => v.id === t.id);
   if (!video || !tracks.has(t.id)) throw new Error(`보완 영상 확인 필요 ${t.id}`);
   validateSupplementVideo(t, video, channels);
 }
 for(const id of batch)if(!found.has(id)){tracks.delete(id);unavailable++;}
}
const snapshot={checkedAt:Date.now(),collectedSince,officialPages:declared,verifiedPages:pages.length-failures.length,verifiedPageIds:pages.filter(p=>!failures.includes(p.page)).map(p=>p.page),failedPages:failures,inspectedUploads:inspected,channels,tracks:[...tracks.values()].sort((a,b)=>b.publishedAt-a.publishedAt)};
await writeFile('src/musicCatalog.json',JSON.stringify(snapshot,null,2)+'\n');
console.log(JSON.stringify({officialPages:declared,failedPages:failures,tracks:tracks.size,inspectedUploads:inspected,excluded:unavailable}));
