import { parse } from 'parse5';
import assert from 'node:assert/strict';

export const stations = '南港 台北 板橋 桃園 新竹 苗栗 台中 彰化 雲林 嘉義 台南 左營'.split(' ');
const attr = (node,key) => node.attrs?.find(a => a.name === key)?.value;
const clean = s => s.normalize('NFKC').replace(/\s+/g, ' ').trim();
const compact = s => clean(s).replaceAll(' ','');
const ignore = n => ['script','style','template','noscript','#comment'].includes(n.nodeName)
  || attr(n,'hidden') !== undefined || /display\s*:\s*none/i.test(attr(n,'style') || '') && n.tagName !== 'caption';
function nodes(n, tag) {
  if (ignore(n)) return [];
  if (n.tagName === tag) return tag==='li' ? [n,...n.childNodes.flatMap(c=>nodes(c,tag))] : [n];
  return (n.childNodes || []).flatMap(c => nodes(c,tag));
}
const content = n => !n || ignore(n) ? '' : n.value ?? (n.childNodes || []).map(content).join(' ');
const label = n => compact(content(n));
export function page(html) {
  const root = parse(html);
  const tables = nodes(root, 'table').map(table => ({
    caption: label(nodes(table,'caption')[0]),
    rows: nodes(table,'tr').map(row => ({
      cells: row.childNodes.filter(cell=>['th','td'].includes(cell.tagName)).map(label),
      href: attr(nodes(row,'a')[0] || {},'href')
    }))
  }));
  return {tables, text:label(root), items:nodes(root,'li').map(label)};
}

const day = (y,m,d) => {
  const date = [y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
  assert(/^(20\d\d)-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0,10)===date, 'Invalid date: '+date);
  return date;
};
function datesIn(s) {
  return [...s.matchAll(/(20\d\d)[/.-](\d{1,2})[/.-](\d{1,2})(?:\(([日一二三四五六])\))?/g)].map(([,y,m,d,w])=>{
    const date=day(y,m,d);
    if (w) assert.equal('日一二三四五六'[new Date(date).getUTCDay()],w,'Weekday mismatch: '+date);
    return date;
  });
}
export function holidays(doc, before, today) {
  const list = [];
  for (const table of doc.tables) {
    if (!table.rows[0]?.cells.join('').match(/假期名稱疏運期間開放預售日期/)) continue;
    for (const {cells} of table.rows.slice(1)) {
      if (!cells.join('')) continue;
      assert.equal(cells.length,3,'Unexpected holiday columns');
      const name = cells[0].replace(/^\d{4}年/,'');
      assert(/^[\p{Script=Han}\dA-Za-z、()暨·&・/.-]{1,50}$/u.test(name),'Invalid holiday name');
      const span = datesIn(cells[1]), sale = datesIn(cells[2]);
      assert(span.length===2 && sale.length===1,'Missing holiday dates: '+name);
      const [start,end] = span;
      const [opens] = sale;
      assert(opens<=start && start<=end && Date.parse(end)-Date.parse(opens)<120*86400000,'Unexpected holiday range');
      const row = [name,start,end,opens];
      const same = list.find(r=>r[1]===start);
      if (same) assert.deepEqual(same,row,'Conflicting cross-year release');
      else list.push(row);
    }
  }
  list.sort((a,b)=>a[1].localeCompare(b[1]));
  assert(list.length>=3 && list.length<200,'Missing annual table');
  list.forEach((r,i)=>{ if(i) assert(list[i-1][2]<r[1],'Overlapping sale windows'); });
  // A truncated response must not quietly revert a known future holiday to the general rule.
  for (const [,start,end] of before) {
    if (end>=today) assert(list.some(r=>r[1]<=end && r[2]>=start),'Future holiday lost: '+start);
  }
  return list;
}

function tableFor(doc,pattern) {
  const tables=doc.tables.filter(t=>pattern.test(t.caption));
  assert.equal(tables.length,1,'Expected one table for '+pattern);
  return tables[0];
}
function matrix(table, upper=false, business=false) {
  const {caption,rows} = table;
  const [header,...body] = rows;
  const station = s => s.replaceAll('臺','台');
  assert.deepEqual(header.cells.map(station),['車站',...stations],caption+' station headers');
  assert.equal(body.filter(r=>stations.includes(station(r.cells[0]||''))).length,12,caption+' station rows');
  return stations.map((name,i)=>{
    const cells=body[i].cells;
    assert.equal(cells.length,13,caption+' incomplete row');
    assert.equal(station(cells[0]),name,caption+' row order');
    assert(/^[-—–]$/.test(cells[i+1]),caption+' diagonal');
    return stations.slice(0,i).map((_,j)=>{
      const raw = upper ? body[j].cells[i+1] : cells[j+1];
      if (business && i<=2 && /^(?:\d+\*|[-—–])$/.test(raw)) return null;
      assert(/^(?:\d{1,3}(?:,\d{3})+|\d+)$/.test(raw),caption+' invalid fare near '+name);
      const price = Number(raw.replaceAll(',',''));
      assert(price>=5 && price<=15000,caption+' out-of-range fare');
      return price;
    });
  });
}
const amounts = table => table.flat();
const every = (a,b,test) => {
  const other = amounts(b);
  return amounts(a).every((price,i)=>test(price,other[i],i));
};
const conforms = (part,full,percent) => every(part,full,(p,f)=>
  f===null ? p===null : p!==null && p<=f && Math.abs(p-f*percent/100)<5.001);
export function ordinary(doc) {
  const combined=tableFor(doc,/普通票.*全票票價表/);
  const half=tableFor(doc,/^優待票票價表/);
  const prices = {
    standard:matrix(combined), business:matrix(combined,true,true),
    standardHalf:matrix(half), businessHalf:matrix(half,true,true),
    free:matrix(tableFor(doc,/^自由座全票票價表/)),
    freeHalf:matrix(tableFor(doc,/^自由座優待票價表/))
  };
  for (const group of ['standard','business','free']) {
    assert(conforms(prices[group+'Half'],prices[group],50),group+' concession mismatch');
  }
  assert(every(prices.free,prices.standard,(v,f)=>v<=f && v>=f*0.7),'Free seat fare mismatch');
  assert(every(prices.business,prices.standard,(v,f)=>v===null||v>=f),'Business fare mismatch');
  return prices;
}
function percentages(text) {
  return [...text.matchAll(/(\d{1,2})折/g)].map(([,digits])=>Number(digits.padEnd(2,'0')));
}
export function discounts(doc,full,prefix) {
  const result={};
  for (const t of doc.tables) {
    const rates=percentages(t.caption);
    if (!rates.length || !t.caption.includes('票價表')) continue;
    assert(rates.length<=2 && rates.every(n=>n>0&&n<100),'Unsupported discount format');
    const tables=[matrix(t)];
    if (rates.length===2) tables.push(matrix(t,true));
    for (const priceTable of tables) {
      // The two sides of a combined table may be listed in either order in its caption.
      const fits=rates.filter(n=>conforms(priceTable,full,n));
      assert.equal(fits.length,1,'Inconsistent prices in '+t.caption);
      const key=prefix+fits[0];
      assert(!result[key],'Duplicate discount '+key);
      result[key]=priceTable;
    }
  }
  const keys=Object.keys(result);
  assert(keys.length>0 && keys.length<=12,'Missing '+prefix+' discount tables');
  const advertised=doc.items.find(s=>prefix==='e'?s.startsWith('早鳥優惠提供指定車次'):s.includes('指定車次標準車廂對號座')&&s.includes('折優惠'));
  if(advertised) {
    const offered=new Set(percentages(advertised.split(/[;。]/)[0]).map(n=>prefix+n));
    if(offered.size) assert.deepEqual(new Set(keys),offered,'Text and fare tables disagree');
  }
  return result;
}
export function conditions(rule,fee,early) {
  const days=Number(rule.text.match(/預訂(\d+)天內\(含乘車當日\)/)?.[1]);
  assert(days>=8 && days<=91 && /週五及週六.*週日/.test(rule.text),'Unrecognized reservation rule');
  const ticketFee=Number(fee.text.match(/手續費\(每張乘車票以(\d+)元計收\)/)?.[1]);
  assert(ticketFee>=0 && ticketFee<=100,'Missing store pickup fee');
  const cutoff=Number(early.text.match(/最晚發售至乘車日\(含\)前(\d+)日截止/)?.[1]);
  assert(cutoff>=1 && cutoff<=days,'Unrecognized early bird cutoff');
  return {advance:days-1, ticketFee, cutoff:cutoff-1};
}
export function youthWindow(doc) {
  const line = doc.items.find(item=>item.includes('指定車次標準車廂對號座') && item.includes('期間'));
  const match=line?.match(/(20\d\d)\/(\d{1,2})\/(\d{1,2})[~至-](?:(20\d\d)\/)?(\d{1,2})\/(\d{1,2})期間/);
  assert(match,'Missing youth promotion dates');
  const [,y,m,d,year,month,end]=match;
  const age=doc.text.match(/適用對象:(\d{1,2})[~至-](\d{1,2})歲/);
  assert(age&&Number(age[1])<=Number(age[2]),'Missing age range');
  const window={start:day(y,m,d),end:day(year||y,month,end),min:+age[1],max:+age[2]};
  assert(window.start<=window.end,'Unexpected youth date range');
  return window;
}
const guid=/^\/ArticleContent\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
export function products(doc) {
  const rows=tableFor(doc,/優惠產品列表/).rows.slice(1);
  assert(rows.length>=5,'Missing promotion catalog');
  return rows.map(({cells,href})=>{
    const title=cells.at(-4), offer=cells.at(-3);
    assert(title && title.length<=65 && offer.length<65,'Unknown promotion row');
    const url = new URL(href || '/', 'https://www.thsrc.com.tw');
    const article=url.origin==='https://www.thsrc.com.tw' && url.pathname.match(guid)?.[1];
    return {title,offer,article:article||null};
  });
}
export function notices(json,now) {
  const raw=JSON.parse(json);
  assert(Array.isArray(raw)&&raw.some(n=>n.Lang==='TW'&&n.Title),'Missing public news list');
  return raw.filter(n=>n.Lang==='TW' && guid.test(n.URL) && typeof n.Title==='string'
      && /優惠|票價|折扣|開賣|預售|疏運|早鳥|購票/.test(n.Title)
      && n.OnlineTime<=now && (!n.OfflineTime||now<n.OfflineTime))
    .sort((a,b)=>b.OnlineTime.localeCompare(a.OnlineTime))
    .slice(0,6).map(n=>({date:n.OnlineTime.slice(0,10),title:clean(n.Title).slice(0,120),article:n.URL.match(guid)[1]}));
}
export function spring(doc,standard) {
  const window=doc.items.find(s=>s.startsWith('實施期間:20'))?.match(/(20\d\d)\/(\d+)\/(\d+).*?至(\d+)\/(\d+).*?(\d\d:\d\d)至\d\d:\d\d\((\d\d:\d\d)\)/);
  const release=doc.items.find(s=>s.startsWith('開放售票:'))?.match(/(20\d\d)\/(\d+)\/(\d+).*?(\d\d:\d\d)/);
  assert(window && release,'Unknown spring timetable');
  const [,y,m,d,m2,d2,from,to]=window;
  const start=day(y,m,d), end=day(y,m2,d2), opens=day(...release.slice(1,4));
  assert(opens<start && start<=end && end<=y+'-03-31','Invalid peak release');
  const tiers=doc.items.filter(x=>/^\d{1,2}折:.*自始發站出發/.test(x));
  assert(tiers.length===2,'Unknown off-peak rules');
  const fares={}, times=[];
  for (const line of tiers) {
    const [pct]=percentages(line);
    const clocks=[...line.matchAll(/(\d{1,2}):(\d\d)/g)].map(([,h,min])=>h.padStart(2,'0')+':'+min);
    assert([3,4].includes(clocks.length)&&pct>0&&pct<100,'Invalid off-peak rate');
    times.push(line.split('折')[0]+' 折 '+clocks[0]+'–'+clocks[1]+'、'+clocks[2]+(clocks[3]?'–'+clocks[3]:' 起'));
    // THSR publishes this particular matrix as an image. Round down to the NT$5 step
    // verified against all 66 cells for the 2027 campaign.
    fares['night'+pct]=standard.map(row=>row.map(f=>Math.floor(f*pct/500)*5));
  }
  return {fares,peak:{start,end,opens,time:release[4],from,to,times:times.join('，')}};
}
