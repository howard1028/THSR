import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {calendarBody,updateRegistry} from '../scripts/calendars.mjs';
import subscriptions from '../docs/subscription.js';
import railModule from '../docs/rail.js';
const require=createRequire(import.meta.url);
const snapshot={...require('./reference.json'),verifiedAt:'2027-01-01T06:23:00'};
const registry={custom:[],peakDates:{'2027-02-09':{date:'2027-01-12',time:'00:00'}}};
const fields=(body,key)=>[...body.replaceAll('\r\n ','').matchAll(new RegExp('^'+key+':([^\\r\\n]+)','gm'))].map(m=>m[1]);

test('same URL and event UIDs survive earlier and later official releases',()=>{
  const key=subscriptions.key('2027-02-05','standard',1,'20:00');
  const previous=calendarBody(key,snapshot,registry,railModule.createRail(snapshot));
  assert.deepEqual(fields(previous,'DTSTART'),['20270104T120000Z','20270104T160000Z']);
  for (const [opens,reminder,start] of [['2027-01-03','20270102T120000Z','20270102T160000Z'],
    ['2027-01-09','20270108T120000Z','20270108T160000Z']]) {
    const revised=structuredClone(snapshot);
    revised.holidays.find(r=>r[1]==='2027-02-02')[3]=opens;
    revised.verifiedAt='2027-01-02T18:23:00';
    const current=calendarBody(key,revised,registry,railModule.createRail(revised));
    assert.deepEqual(fields(current,'UID'),fields(previous,'UID'));
    assert.equal(new Set(fields(current,'UID')).size,2);
    assert.deepEqual(fields(current,'DTSTART'),[reminder,start]);
    assert.deepEqual(fields(current,'TRIGGER'),['PT0M','PT0M']);
    assert(+fields(current,'SEQUENCE')[0]>+fields(previous,'SEQUENCE')[0]);
    assert.equal(fields(current,'LAST-MODIFIED')[0],'20270102T102300Z');
    assert(current.split('\r\n').every(l=>Buffer.byteLength(l)<=75));
    assert.equal(subscriptions.urls(key).https,'https://howard1028.github.io/THSR/cal/reserved/2027-02-05/1-2000.ics');
  }
});
test('elapsed advance reminder remains a past event and sale-only has just one alarm',()=>{
  const late={...snapshot,verifiedAt:'2027-01-05T18:23:00'};
  const engine=railModule.createRail(late);
  assert.deepEqual(fields(calendarBody('reserved/2027-02-06/3-0930',late,registry,engine),'DTSTART'),
    ['20270102T013000Z','20270104T160000Z']);
  assert.deepEqual(fields(calendarBody('free/2027-02-06/0',late,registry,engine),'DTSTART'),['20270205T210000Z']);
  assert.equal(subscriptions.key('2027-02-06','business',0,'10:35'),subscriptions.key('2027-02-06','standard',0,'23:59'));
});
test('withdrawn designated service cancels its published events at the original URL',()=>{
  const key='peak/2027-02-09/2-0900';
  const old=calendarBody(key,snapshot,registry,railModule.createRail(snapshot));
  const revised={...snapshot,peak:null,verifiedAt:'2027-01-03T06:23:00'};
  const current=calendarBody(key,revised,registry,railModule.createRail(revised));
  assert.deepEqual(fields(old,'UID'),fields(current,'UID'));
  assert.deepEqual(fields(current,'STATUS'),['CANCELLED','CANCELLED']);
  assert.deepEqual(fields(current,'TRIGGER'),[]);
});
test('custom request parsing deduplicates and preserves exact times and valid date boundaries',()=>{
  const issue=title=>({title:subscriptions.issuePrefix+title});
  const key='reserved/2030-01-02/365-2359';
  const requests=[issue(key),issue(key),issue('free/2027-02-29/0'),issue('reserved/2030-02-02/366-0900'),
    issue('reserved/2030-02-02/3-2445'),issue('reserved/2030-02-02/../test'),{title:'unrelated'}];
  const r=updateRegistry(registry,[requests],railModule.createRail(snapshot),snapshot);
  assert.deepEqual(r.custom,[key]);
  const manifest={custom:r.custom,first:'2027-01-01',last:'2028-01-03',peakDates:[],profiles:subscriptions.profiles};
  assert(subscriptions.available(key,manifest));
  assert(subscriptions.available('reserved/2027-03-12/1-2000',manifest));
  assert(!subscriptions.available('reserved/2027-03-12/3-0911',manifest));
  assert(!subscriptions.available('peak/2027-03-12/0',manifest));
  const link=new URL(subscriptions.urls(key).request);
  assert.equal(link.searchParams.get('title'),subscriptions.issuePrefix+key);
  assert.equal(subscriptions.parseKey('reserved/2027-02-05/0\n'),null);
});
