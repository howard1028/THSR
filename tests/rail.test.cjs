'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
// Historic examples use a frozen reference, so legitimate fare changes can ship.
const data = require('./reference.json');
const r = require('../docs/rail.js').createRail(data);
const now = Date.parse('2027-01-01T02:00:00+08:00');
const plan = (options={}) => ({from:1, to:11, car:'standard', dates:['2027-02-05'],
  people:{adult:1,student:0,half:0},lead:1,time:'20:00',fee:false,choices:[{},{}],overrides:[],...options});
test('Taipei date independent of local time, leap day and year boundaries',()=>{
  assert.equal(r.today(Date.parse('2026-12-31T15:59:59Z')),'2026-12-31');
  assert.equal(r.today(Date.parse('2026-12-31T16:00:00Z')),'2027-01-01');
  assert.equal(r.add('2028-03-01',-1),'2028-02-29');
  assert.equal(r.add('2027-01-01',-1),'2026-12-31');
  assert.ok(!r.validDate('2027-02-29'));
  assert.throws(()=>r.sale('2027-02-29'));
});
test('standard sale opens 28 days before travel, Saturday and Sunday release on Friday',()=>{
  for (const day of ['2024-02-02','2024-02-03','2024-02-04']) assert.equal(r.sale(day).date,'2024-01-05');
  assert.equal(r.sale('2027-05-17').date,'2027-04-19');
  assert.equal(r.sale('2027-05-20').date,'2027-04-22');
  assert.equal(r.sale('2028-02-29').uncertain,true);
  assert.equal(r.sale('2027-05-20','standard','2027-04-18').date,'2027-04-18');
});
test('every published holiday window is inclusive and takes precedence',()=>{
  for(const [,start,end,sale] of data.holidays) {
    for(let day=start;day<=end;day=r.add(day,1)) assert.equal(r.sale(day).date,sale);
  }
  assert.equal(r.sale('2027-01-04').date,'2026-12-03');
  assert.equal(r.sale('2027-02-11').date,'2027-01-05');
  assert.equal(r.sale('2027-02-12').date,'2027-01-15');
  assert.equal(r.sale('2028-01-03').date,'2027-12-02');
});
test('non-reserved travel and 2027 peak train exception',()=>{
  assert.equal(r.sale('2027-02-09','free').time,'05:00');
  assert.equal(r.sale('2027-02-09','free').date,'2027-02-09');
  assert.equal(r.sale('2027-02-10','peak').date,'2027-01-12');
  assert.throws(()=>r.sale('2027-02-11','peak'));
  assert.equal(r.price(1,11,'peak','half'),720);
});
test('12 stations, all 132 directed routes, ticket types and cabin constraints',()=>{
  let directed = 0;
  for(let a=0;a<12;a++) for(let b=0;b<12;b++){
    if(a===b) { assert.throws(()=>r.price(a,b,'standard')); continue; }
    directed++;
    const full = r.price(a,b,'standard');
    assert.ok(full>0);
    assert.equal(full,r.price(b,a,'standard'));
    for(const [rate,percent] of Object.entries({e65:65,e80:80,e90:90,s50:50,s75:75,s88:88,half:50,night77:77,night88:88})) {
      assert.equal(r.price(a,b,'standard',rate),Math.floor(full*percent/500)*5);
    }
    const free = r.price(a,b,'free');
    assert.equal(free,Math.floor(full*97/500)*5);
    assert.equal(r.price(a,b,'free','half'),Math.floor(free/10)*5);
    if(Math.max(a,b)<3) assert.throws(()=>r.price(a,b,'business'));
    else {
      assert.ok(r.price(a,b,'business')>full);
      assert.equal(r.price(a,b,'business','half'),r.price(b,a,'business')/2);
    }
  }
  assert.equal(directed,132);
  assert.equal(r.price(1,11,'standard'),1490);
  assert.equal(r.price(11,1,'standard','e65'),965);
  assert.equal(r.price(1,11,'business'),2440);
  assert.equal(r.price(1,6,'standard','e65'),455);
  assert.equal(r.price(0,11,'standard','s88'),1345);
});
test('red-eye fares only offered for the two designated 2027 dates',()=>{
  const state=plan({dates:['2027-02-09','2027-02-11'],choices:[{adult:'night77'},{adult:'night88'}]});
  const {legs} = r.calculate(state,now);
  assert.equal(legs[0].amount,1145);
  assert.equal(legs[1].amount,965);
  assert.equal(legs[0].lines[0].options.length,6);
  assert.equal(legs[1].lines[0].options.length,4);
  assert.equal(r.calculate(state,r.taipei('2027-02-08','23:00')).legs[0].amount,1145);
});
test('round trip with mixed tickets, per-leg prices, fee and savings',()=>{
  const state = plan({dates:['2027-02-05','2027-02-16'],people:{adult:2,student:1,half:1},
    choices:[{adult:'e80',student:'s88'},{adult:'full',student:'s75'}],fee:true});
  const result = r.calculate(state,now);
  assert.equal(result.tickets,8);
  assert.equal(result.fees,80);
  assert.equal(result.total,1190*2+1310+745+1490*2+1115+745+80);
  assert.equal(result.saved,1490*8+80-result.total);
  assert.equal(result.bookings.length,2);
  assert.equal(result.legs[1].route,'左營 → 台北');
  const free = r.calculate(plan({car:'free',fee:true}),now);
  assert.equal(free.total,1445);
  assert.equal(free.fees,0);
});
test('early bird is valid through four days before travel, inclusive',()=>{
  const s = plan({dates:['2027-09-01']});
  const first = r.calculate(s,r.taipei('2027-08-28','23:59'));
  const last = r.calculate(s,r.taipei('2027-08-29','00:00'));
  assert.equal(first.total,965);
  assert.equal(last.total,1490);
  assert.equal(last.legs[0].lines[0].options.length,1);
  assert.equal(last.bookings.length,0);
});
test('combine simultaneous releases, skip past releases and skip elapsed alerts',()=>{
  assert.equal(r.calculate(plan({dates:['2027-02-02','2027-02-11']}),now).bookings.length,1);
  assert.equal(r.calculate(plan({dates:['2027-01-07','2027-02-02']}),now).bookings.length,1);
  assert.equal(r.calculate(plan(),r.taipei('2027-01-05','00:00')).bookings.length,0);
  const late = r.calculate(plan({lead:7}),now);
  assert.equal(late.legs[0].status,'late');
  assert.equal(late.bookings[0].notify,late.bookings[0].starts);
  const atSale = r.calculate(plan({lead:0}),now);
  assert.equal(atSale.bookings[0].notify,r.taipei('2027-01-05','00:00'));
});
test('calendar links, UTF-8 folding, Taipei to UTC and alarm offset',()=>{
  const s = plan({dates:['2027-02-05','2027-02-09'],lead:2,time:'09:30'});
  const events = r.events(s,r.calculate(s,now));
  assert.equal(events.length,1);
  const ics = r.ics(events,now);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
  assert.ok(ics.includes('DTSTART:20270104T160000Z'));
  assert.ok(ics.includes('TRIGGER:-PT2310M'));
  assert.ok(ics.includes('TRIGGER:PT0M'));
  const text = ics.replaceAll('\r\n ','');
  assert.ok(text.includes('台北 → 左營') && text.includes('左營 → 台北'));
  const query = new URL(r.google(events[0])).searchParams;
  assert.equal(query.get('dates'),'20270103T013000Z/20270103T014500Z');
  assert.equal(query.get('ctz'),'Asia/Taipei');
  assert.match(query.get('details'),/NT\$ 1,930/);
});
