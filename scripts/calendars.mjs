import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import data from '../docs/data.js';
import railModule from '../docs/rail.js';
import subscriptions from '../docs/subscription.js';

const registryURL = new URL('../calendar/registry.json',import.meta.url);
const directoryURL = new URL('../docs/cal/',import.meta.url);
const kindNames = {reserved:'對號座',free:'一般自由座',peak:'指定車次自由座'};

export function updateRegistry(previous, issuePages, rail, snapshot) {
  const first = rail.add(snapshot.checked,-45);
  const peakDates = Object.fromEntries(Object.entries(previous.peakDates).filter(([day])=>day>=first));
  if (snapshot.peak) {
    for(let day=snapshot.peak.start;day<=snapshot.peak.end;day=rail.add(day,1)) {
      peakDates[day]={date:snapshot.peak.opens,time:snapshot.peak.time};
    }
  }
  const custom = new Set(previous.custom);
  for (const issue of issuePages.flat()) {
    if(issue.pull_request || typeof issue.title!=='string' || !issue.title.startsWith(subscriptions.issuePrefix)) continue;
    const key=issue.title.slice(subscriptions.issuePrefix.length);
    const entry=subscriptions.parseKey(key);
    if(entry && entry.day>=first && (entry.kind!=='peak' || peakDates[entry.day])) custom.add(key);
  }
  return {custom:[...custom].filter(key=>{
    const entry=subscriptions.parseKey(key);
    assert(entry,'Invalid stored calendar identifier');
    return entry.day>=first;
  }).sort(),peakDates};
}

export function calendarBody(key, snapshot, registry, rail) {
  const {kind,day,days,time} = subscriptions.parseKey(key);
  const cancelled = kind==='peak' && !rail.isPeak(day);
  const sale = cancelled ? registry.peakDates[day] : rail.sale(day,kind==='reserved'?'standard':kind);
  assert(sale,'Missing peak calendar record');
  const saleTime=rail.taipei(sale.date,sale.time);
  const name='高鐵 '+day+' '+kindNames[kind];
  const action=kind==='free'?'到站購票':'開賣';
  const description=[
    '乘車日 '+rail.fmt(day)+'，'+kindNames[kind],
    action+'時間 '+rail.fmt(sale.date)+' '+sale.time+'（台灣時間）',
    sale.rule || '原指定車次方案已取消或調整。',
    '訂票 '+rail.BOOK
  ].join('\n');
  const events=[];
  function event(id,start,title) {
    // Identity is tied to the travel date and the chosen profile across reschedules.
    events.push({uid:key.replaceAll('/','-')+'-'+id+'@howard1028.github.io',title,detail:description,
      starts:start,notify:start,cancelled});
  }
  if(days>0) event('reminder',rail.taipei(rail.add(sale.date,-days),time),'高鐵購票提醒｜'+day+' '+kindNames[kind]);
  event('opening',saleTime,'高鐵'+action+'｜'+day+' '+kindNames[kind]);
  const revision=Date.parse(snapshot.verifiedAt+'+08:00');
  assert(Number.isFinite(revision),'Snapshot verification time is required');
  return rail.ics(events,revision,{name,sequence:Math.floor((revision-Date.UTC(2020,0,1))/1000)});
}

export async function build(snapshot, registry, out=directoryURL) {
  const rail=railModule.createRail(snapshot);
  const manifest={
    first:rail.add(snapshot.checked,-45),last:rail.add(snapshot.checked,400),
    profiles:subscriptions.profiles,peakDates:Object.keys(registry.peakDates).sort(),custom:registry.custom
  };
  const keys=new Set(registry.custom);
  for(let day=manifest.first;day<=manifest.last;day=rail.add(day,1)) {
    const kinds=['reserved','free'];
    if(registry.peakDates[day]) kinds.push('peak');
    for(const kind of kinds) for(const profile of manifest.profiles) keys.add(kind+'/'+day+'/'+profile);
  }
  const ordered=[...keys].sort();
  // Check the build's content even when the set of URLs did not change.
  const digest=createHash('sha256');
  for(let start=0;start<ordered.length;start+=40) {
    const batch=ordered.slice(start,start+40);
    const parents=new Set(batch.map(key=>key.slice(0,key.lastIndexOf('/')+1)));
    await Promise.all([...parents].map(p=>mkdir(new URL(p,out),{recursive:true})));
    await Promise.all(batch.map(key=>{
      const body=calendarBody(key,snapshot,registry,rail);
      digest.update(key+'\n'+body);
      return writeFile(new URL(key+'.ics',out),body);
    }));
  }
  manifest.count=ordered.length;
  manifest.digest=digest.digest('hex');
  manifest.samples=[
    'reserved/'+snapshot.checked+'/1-2000','free/'+manifest.last+'/0',
    ...manifest.peakDates.filter(d=>d>=manifest.first && d<=manifest.last).slice(0,1).map(day=>'peak/'+day+'/0'),
    ...registry.custom.slice(-1)
  ];
  await writeFile(new URL('index.json',out),JSON.stringify(manifest,null,2)+'\n');
  console.log('Built '+manifest.count+' calendar feeds, including '+registry.custom.length+' custom requests.');
  return manifest;
}

async function main() {
  const previous=JSON.parse(await readFile(registryURL,'utf8'));
  const pages=process.env.CALENDAR_ISSUES_FILE ? JSON.parse(await readFile(process.env.CALENDAR_ISSUES_FILE,'utf8')) : [];
  assert(Array.isArray(pages),'Invalid public request list');
  if(process.env.CALENDAR_REQUEST) {
    assert(subscriptions.parseKey(process.env.CALENDAR_REQUEST),'Invalid calendar request');
    pages.push([{title:subscriptions.issuePrefix+process.env.CALENDAR_REQUEST}]);
  }
  const registry=updateRegistry(previous,pages,railModule,data);
  await build(data,registry);
  await writeFile(registryURL,JSON.stringify(registry,null,2)+'\n');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main();
