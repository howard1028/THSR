import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { collect,reconcile,serialize } from '../scripts/sync.mjs';
import { page,holidays,discounts,ordinary,stations,notices,products,youthWindow,conditions } from '../scripts/parse.mjs';

const require=createRequire(import.meta.url);
const frozen=require('./reference.json');
const current=require('../docs/data.js');
const { createRail }=require('../docs/rail.js');
const fakeNow='2027-01-01T06:23:00';
const runDate=fakeNow.slice(0,10);
const row=cells=>'<tr>'+cells.map(t=>'<td>'+t+'</td>').join('')+'</tr>';
function fareTable(name, lower, upper) {
  return '<table><caption>'+name+'</caption>'+row(['車站',...stations])+
    stations.map((station,i)=>row([station,...stations.map((_,j)=>
      i===j ? '-' : i>j ? lower[i][j] : upper ? upper[j][i]??'260*' : '')])).join('')+'</table>';
}
const calendar=rows=>'<table>'+row(['假期名稱','疏運期間','開放預售日期'])+rows.map(([n,s,e,d])=>row([n,s+' ~ '+e,d])).join('')+'</table>';
const normal=({standard,business,free,standardHalf,businessHalf,freeHalf})=>
  fareTable('普通票 / 全票票價表',standard,business)+fareTable('自由座全票票價表',free)
  +fareTable('優待票票價表',standardHalf,businessHalf)+fareTable('自由座優待票價表',freeHalf);
const plan={from:1,to:11,dates:['2027-02-02'],car:'standard',people:{adult:1},lead:1,time:'20:00',fee:true,choices:[{}],overrides:[]};
const now=Date.parse(fakeNow+'+08:00');

test('published candidate agrees with the calculator for every route, fare matrix and sale window',()=>{
  const rail=createRail(current);
  assert.deepEqual(current.stations,stations);
  assert(current.holidays.length>=3 && current.catalog.length>=5);
  assert(current.rules.advance>0 && Number.isInteger(current.rules.ticketFee));
  for(const [,start,end,opens] of current.holidays) {
    for(const d of [start,end]) assert.equal(rail.sale(d).date,opens);
  }
  for (const [key,table] of Object.entries(current.fares)) {
    assert.deepEqual(table.map(r=>r.length),stations.map((_,i)=>i));
    const car=key.replace('Half','');
    const regular=['free','standard','business'].includes(car);
    for(let i=0;i<12;i++) for(let j=0;j<i;j++) {
      const rate=regular ? key.endsWith('Half')?'half':'full' : key;
      for(const [a,b] of [[i,j],[j,i]]) {
        const read=()=>rail.price(a,b,regular?car:'standard',rate);
        if (table[i][j]===null) {
          assert(car==='business' && i<=2);
          assert.throws(read);
        } else {
          assert.equal(read(),table[i][j]);
          assert(Number.isInteger(read())&&read()>0);
        }
      }
    }
  }
  const leg=rail.calculate({...plan,dates:[rail.add(current.checked,40)]},rail.taipei(current.checked,'00:00'));
  assert(Number.isFinite(leg.total) && leg.total>0);
  assert.equal(leg.fees,current.rules.ticketFee);
  assert.doesNotMatch(readFileSync(new URL('../docs/data.js',import.meta.url),'utf8'),/<script/i);
});
test('holiday calendar adds a year, merges duplicates and updates an extended holiday and its alert',()=>{
  const rows=structuredClone(frozen.holidays);
  const spring=rows.find(r=>r[1]==='2027-02-02');
  spring[2]='2027-02-12';
  spring[3]='2027-01-04';
  const more=[rows.at(-1),['春節','2028-01-22','2028-01-31','2027-12-25']];
  const next=holidays(page(calendar(rows)+calendar(more)),frozen.holidays,runDate);
  const rail=createRail({...frozen,holidays:next});
  assert.equal(next.length,rows.length+1);
  assert.equal(rail.sale('2027-02-12').date,'2027-01-04');
  assert.equal(rail.sale('2028-01-24').date,'2027-12-25');
  const result=rail.calculate(plan,now);
  assert.equal(rail.events(plan,result)[0].notify,rail.taipei('2027-01-03','20:00'));
});
test('reject missing future holidays, impossible dates, overlaps and inconsistent duplicate rows',()=>{
  const rows=frozen.holidays;
  for (const extra of [ ['衝突','2027-02-02','2027-02-11','2027-01-07'],
    ['錯誤','2027-02-30','2027-03-01','2027-02-01'], ['重疊','2027-02-07','2027-02-15','2027-01-06'] ]) {
    assert.throws(()=>holidays(page(calendar([...rows,extra])),rows,runDate));
  }
  assert.throws(()=>holidays(page(calendar(rows.slice(0,-1))),rows,runDate));
  assert.throws(()=>holidays(page('<p>Service unavailable</p>'),rows,runDate));
});
test('actual fare change, fee and early bird cutoff propagate to the quote',()=>{
  const fares=structuredClone(frozen.fares);
  fares.standard[11][1]=1510;
  fares.standardHalf[11][1]=755;
  const updated=ordinary(page(normal(fares)));
  const rules=conditions(page('預訂29天內(含乘車當日)，週五及週六至週日'),page('手續費（每張乘車票以 15 元計收）'),page('最晚發售至乘車日（含）前 7 日截止'));
  const rail=createRail({...frozen,rules,fares:{...fares,...updated}});
  const result=rail.calculate({...plan,dates:['2027-01-06']},now);
  assert.equal(result.total,1525);
  assert.equal(result.legs[0].cutoff,'2026-12-31');
  assert.equal(result.legs[0].lines[0].options.length,1);
});
test('new early bird tier replaces retired discounts, ignoring commented tables',()=>{
  const standard=frozen.fares.standard;
  const seventy=standard.map(r=>r.map(v=>Math.floor(v*0.7/5)*5));
  const html='<!--'+fareTable('早鳥 5 折票價表',frozen.fares.s50)+'-->'+fareTable('早鳥 7 折票價表',seventy);
  const incoming=discounts(page(html),standard,'e');
  assert.deepEqual(Object.keys(incoming),['e70']);
  const rail=createRail({...frozen,fares:{standard,...incoming}});
  const result=rail.calculate(plan,now);
  assert.equal(result.legs[0].lines[0].selected.name,'早鳥 7 折');
  assert.equal(result.total,1050);
  assert.match(rail.events(plan,result)[0].detail,/早鳥 7 折/);
});
test('reject truncated, swapped or invalid fare tables, and unmatched discount labels',()=>{
  const doc=normal(frozen.fares);
  for (const html of [doc.slice(0,1000),doc.replace('南港','台中'),doc.replace('1490','0'),doc.replace('1490','14900')]) {
    assert.throws(()=>ordinary(page(html)));
  }
  const bad=fareTable('早鳥 7 折票價表',frozen.fares.e65);
  assert.throws(()=>discounts(page(bad),frozen.fares.standard,'e'));
});
test('youth campaign dates gate the quote separately for each leg',()=>{
  const youth=youthWindow(page('<ul><li>適用對象：12~18 歲</li><li>2027/1/18~2/5 期間，指定車次標準車廂對號座</li></ul>'));
  const rail=createRail({...frozen,youth});
  const result=rail.calculate({...plan,people:{youth:1},dates:[youth.end,'2027-02-06']},now);
  assert.equal(result.legs[0].lines[0].selected.unit,745);
  assert.equal(result.legs[1].lines[0].selected.unit,1490);
});
test('external URLs and inactive notices cannot become official announcements',()=>{
  const valid={Lang:'TW',Title:'開賣',URL:'/ArticleContent/03aa6d6c-8aba-44fd-b382-9d97a2d9b3ce', OnlineTime:'2026-12-29T06:00:00'};
  const input=[valid,{...valid,URL:'https://example.com/'},{...valid,OfflineTime:'2026-12-31'},{...valid,OnlineTime:'2028-01-01'}];
  assert.equal(notices(JSON.stringify(input),fakeNow).length,1);
  assert.throws(()=>products(page('missing')));
  assert(!serialize({title:'<script>alert(1)</script>'}).includes('<script>'));
});
test('a source outage aborts the candidate without mutating the previous snapshot',async()=>{
  const before=structuredClone(current);
  await assert.rejects(collect(current,fakeNow,async()=>{throw Error('timeout')}),/timeout/);
  assert.deepEqual(current,before);
});
test('unchanged checks are idempotent, verified dates roll weekly, new data updates immediately',()=>{
  const {checked,...data}=frozen;
  const first=reconcile(frozen,data,fakeNow).snapshot;
  assert.deepEqual(reconcile(first,data,'2027-01-02T06:23:00').snapshot,first);
  assert.equal(reconcile(first,data,'2027-01-08T06:23:00').snapshot.checked,'2027-01-08');
  const next=reconcile(first,{...data,rules:{...data.rules,ticketFee:15}},'2027-01-02T06:23:00');
  assert.deepEqual(next.changes,['rules']);
  assert.equal(next.snapshot.checked,'2027-01-02');
});
