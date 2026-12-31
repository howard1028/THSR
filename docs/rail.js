// Calendar arithmetic uses civil dates in Taiwan, never the device's local timezone.
function createRail(data) {
  'use strict';
  const DAY = 86400000;
  const STATIONS = data.stations;
  const BOOK = 'https://irs.thsrc.com.tw/IMINT?locale=tw';
  const pad = n => String(n).padStart(2, '0');
  const dateOnly = ms => new Date(ms).toISOString().slice(0, 10);
  const today = (now = Date.now()) => dateOnly(now + 8 * 3600000);
  const add = (date, days) => dateOnly(Date.parse(date) + days * DAY);
  const daysTo = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY;
  const weekday = date => new Date(date).getUTCDay();
  const dow = date => '日一二三四五六'[weekday(date)];
  const fmt = date => date.replaceAll('-', '/') + '（' + dow(date) + '）';
  const taipei = (date, time) => Date.parse(date + 'T' + time + ':00+08:00');
  const money = amount => 'NT$ ' + amount.toLocaleString('en-US');
  const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && dateOnly(Date.parse(date)) === date;
  const carNames = {standard:'標準車廂', business:'商務車廂', free:'一般自由座', peak:'指定車次自由座'};
  const groups = {adult:'全票', student:'大學生', half:'優待票', youth:'少年'};
  const rates = {full:'全票原價',half:'優待票 5 折'};
  const discounts = {e:[],s:[],y:[],night:[]};
  const kinds = {e:'早鳥',s:'大學生',y:'少年',night:'紅眼'};
  const byPercent = (a,b)=>Number(a.slice(-2))-Number(b.slice(-2));
  for (const key of Object.keys(data.fares)) {
    const m=key.match(/^(e|s|y|night)(\d{2})$/);
    if (!m) continue;
    rates[key]=kinds[m[1]]+' '+m[2].replace(/0$/,'')+' 折';
    discounts[m[1]].push(key);
  }
  for (const list of Object.values(discounts)) list.sort(byPercent);
  const within=(day,range)=>!!range && day>=range.start && day<=range.end;
  const isPeak = day => within(day,data.peak);
  const isYouth = day => within(day,data.youth);
  function sale(day, car = 'standard', override = '') {
    if (!validDate(day)) throw new RangeError('日期格式錯誤');
    if (car === 'peak' && !isPeak(day)) throw new RangeError('當天無指定車次自由座');
    if (car === 'free') return {date:day, time:'05:00', rule:'乘車當日到站購買，05:00 起可用 T-EX'};
    const special = data.holidays.find(([,start,end]) => day >= start && day <= end);
    const {advance}=data.rules;
    const offset = advance + (({6:1,0:2})[weekday(day)] || 0);
    const coverage = data.holidays.at(-1)[2];
    let result = {date:add(day, -offset), time:'00:00',
      rule:offset === advance ? '一般預售・乘車日前 '+advance+' 天開放' : '週末預售・提前至週五開賣', uncertain: day > coverage};
    if (special) result = {date:special[3], time:'00:00', rule:special[0] + '疏運・依高鐵公告開賣'};
    if (car === 'peak') result = {date:data.peak.opens, time:data.peak.time, rule:'春節超尖峰・指定車次自由座'};
    if (validDate(override) && override <= day) result = {date:override, time:'00:00', rule:'自行指定開賣日期'};
    return result;
  }

  function price(from, to, car, rate = 'full') {
    if (!STATIONS[from] || !STATIONS[to] || from === to) throw new RangeError('請選擇不同的起訖站');
    const normal = car === 'peak' ? 'free' : car;
    const value = key => data.fares[key][Math.max(from,to)][Math.min(from,to)];
    const full = value(normal);
    if (!full) throw new RangeError('此區間無商務車廂');
    if (rate === 'full') return full;
    if (rate === 'half') return value(normal+'Half');
    if (normal !== 'standard' || !Object.hasOwn(rates,rate)) throw new RangeError('此優惠不適用');
    return value(rate);
  }
  function getRates(type, car, day, nowDay) {
    if (type === 'half') return ['half'];
    if (car !== 'standard') return ['full'];
    if (type === 'student') return [...discounts.s,'full'];
    if (type === 'youth') return isYouth(day) ? [...discounts.y,'full'] : ['full'];
    const early = day >= add(nowDay, data.rules.cutoff) ? discounts.e : [];
    return [...early,...(isPeak(day)?discounts.night:[])].sort(byPercent).concat('full');
  }

  function calculate(state, now = Date.now()) {
    const {from, to, car, people, lead, time, fee, dates, choices, overrides} = state;
    const nowDay = today(now);
    const count = Object.values(people).reduce((a,b) => a+b, 0);
    const free = car === 'peak' || car === 'free';
    const feePerTicket = !free && fee ? data.rules.ticketFee : 0;
    const full = price(from, to, car);
    if (count < 1 || count > (car === 'peak' ? 4 : 10)) throw new RangeError('張數錯誤');
    if (!Number.isInteger(lead) || lead < 0 || lead > 365 ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new RangeError('提醒時間錯誤');
    const legs = dates.map((day, i) => {
      const segment = dates.length === 1 ? '' : (i ? '回程' : '去程');
      const route = (i ? [to,from] : [from,to]).map(idx => STATIONS[idx]).join(' → ');
      const opening = sale(day, car, overrides[i]);
      const starts = taipei(opening.date, opening.time);
      const reminderDay = add(opening.date, -lead);
      const reminderTime = lead === 0 ? opening.time : time;
      const notify = taipei(reminderDay, reminderTime);
      const lines = Object.keys(groups).filter(type => people[type]).map(type => {
        const qty = people[type];
        const options = getRates(type, car, day, nowDay).map(rate => {
          const unit = price(from, to, car, rate);
          return {rate, name:rates[rate], unit, amount:unit * qty, saved:(full - unit) * qty};
        });
        const selected = options.find(row => row.rate === choices[i]?.[type]) || options[0];
        return {type, qty, options, selected};
      });
      const amount = lines.reduce((sum, line) => sum + line.selected.amount, 0) + feePerTicket * count;
      return {segment, route, day, opening, starts, reminderDay, reminderTime, notify,
        status:starts <= now ? 'open' : notify <= now ? 'late' : 'ready',
        lines, amount, cutoff:add(day, -data.rules.cutoff)};
    });
    const total = legs.reduce((sum,leg) => sum + leg.amount, 0);
    const tickets = count * legs.length;
    const fees = feePerTicket * tickets;
    const bookings = [];
    for (const leg of legs) {
      if (leg.starts <= now) continue;
      const existing = bookings.find(item => item.starts === leg.starts);
      if (existing) existing.legs.push(leg);
      else bookings.push({starts:leg.starts, notify:leg.status === 'late' ? leg.starts : leg.notify, legs:[leg]});
    }
    return {legs, tickets, count, total, saved:full * tickets + fees - total, fees, bookings};
  }
  const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15) + 'Z';
  const calendarText = s => s.replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(';','\\;').replaceAll(',','\\,');
  // Fold by octets without splitting a UTF-8 code point (RFC 5545).
  function fold(s) {
    const encoder = new TextEncoder();
    let size = 0, output = '';
    for (const ch of s) {
      const n = encoder.encode(ch).length;
      if (size + n > 75) {
        output += '\r\n ';
        size = 1;
      }
      output += ch;
      size += n;
    }
    return output;
  }
  function events(state, result) {
    return result.bookings.map(({legs, starts, notify}) => {
      const first = legs[0];
      const isFree = state.car === 'free';
      const trip = legs.length > 1 ? first.route.replace('→','↔') : first.route;
      const title = '高鐵' + (isFree ? '到站購票' : '開賣') + '｜' + trip + ' ' + first.day.slice(5).replace('-','/');
      const total = legs.reduce((sum,l) => sum + l.amount, 0);
      const detail = [
        (isFree ? 'T-EX 今日自由座開放' : '開賣') + '（台灣時間）' + fmt(first.opening.date) + ' ' + first.opening.time,
        first.opening.rule,
        ...legs.map(l => [l.segment + '乘車 ' + fmt(l.day) + ' ' + l.route + ' ' + carNames[state.car],
          l.lines.map(({selected,qty}) => selected.name + ' × ' + qty + ' 張').join('、') + '，預估 ' + money(l.amount)].join('\n')),
        '本次合計 ' + money(total) + (result.fees ? '（含超商取票費）' : '') + '，優惠及座位依訂票結果為準。',
        isFree ? '請在車站使用 T-EX 或至窗口、售票機購票。' : '高鐵訂票 ' + BOOK,
        state.car === 'peak' ? '限始發站 '+data.peak.from+' 至 '+data.peak.to+' 發車的指定車次。' : '',
        legs.some(l=>l.lines.some(row=>row.selected.rate.startsWith('night'))) ?
          '紅眼優惠以始發站時間為準。'+data.peak.times+'。' : ''
      ].filter(Boolean).join('\n');
      const id = [state.from, state.to, state.car, ...legs.map(l=>l.day), starts, notify, result.count, total].join('-');
      return {title, detail, starts, notify, uid:id+'@thsr-reminder.local'};
    });
  }
  function ics(items, now = Date.now(), publication) {
    const rows = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//THSR Reminder//Travel Planner//ZH-TW','CALSCALE:GREGORIAN'];
    if (publication) rows.push('NAME:'+calendarText(publication.name),'X-WR-CALNAME:'+calendarText(publication.name),
      'REFRESH-INTERVAL;VALUE=DURATION:PT6H','X-PUBLISHED-TTL:PT6H','X-WR-TIMEZONE:Asia/Taipei');
    for (const e of items) {
      rows.push('BEGIN:VEVENT', 'UID:' + e.uid, 'DTSTAMP:' + stamp(now), 'DTSTART:' + stamp(e.starts),
        'DTEND:' + stamp(e.starts + 15*60000), 'SUMMARY:' + calendarText(e.title), 'DESCRIPTION:' + calendarText(e.detail),
        'TRANSP:TRANSPARENT');
      if (publication) rows.push('SEQUENCE:'+publication.sequence,'LAST-MODIFIED:'+stamp(now),
        'STATUS:'+(e.cancelled?'CANCELLED':'CONFIRMED'));
      for (const when of e.cancelled ? [] : new Set([e.notify,e.starts])) {
        const minutes = (e.starts - when) / 60000;
        rows.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:' + (minutes ? '-PT' + minutes + 'M' : 'PT0M'),
          'DESCRIPTION:' + calendarText(e.title),'END:VALARM');
      }
      rows.push('END:VEVENT');
    }
    rows.push('END:VCALENDAR');
    return rows.map(fold).join('\r\n') + '\r\n';
  }
  function google(e, when = e.notify) {
    const params = new URLSearchParams({action:'TEMPLATE', text:(when < e.starts ? '預告｜' : '') + e.title,
      details:e.detail, dates:stamp(when) + '/' + stamp(when + 900000), ctz:'Asia/Taipei'});
    return 'https://calendar.google.com/calendar/render?' + params;
  }
  return {STATIONS, BOOK, carNames, groups, pad, fmt, dow, today, weekday, add, money, daysTo,
    taipei, validDate, isPeak, isYouth, sale, price, calculate, events, ics, google};
}
const rail = createRail(typeof module !== 'undefined' ? require('./data.js') : railData);
if (typeof module !== 'undefined') module.exports = {...rail,createRail};
