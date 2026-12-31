'use strict';
(() => {
const $ = id => document.getElementById(id);
const {STATIONS, groups, pad, fmt, dow, today, add, money, daysTo, validDate, isPeak, isYouth} = rail;
const paths = {
  down:'m6 9 6 6 6-6', left:'m15 18-6-6 6-6',right:'m9 18 6-6-6-6',x:'M6 6l12 12M18 6 6 18',
  swap:'M3 8h17l-4-4m5 12H4l4 4',
  train:'M5 15V6q0-3 7-3t7 3v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M12 4v7M8 14.5h.5m7 0h.5M8 18l-3 3m11-3 3 3',
  pin:'M19.5 10c0 5.4-7.5 12-7.5 12S4.5 15.4 4.5 10a7.5 7.5 0 1 1 15 0ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-13-3a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9h.01',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5q-2 0-2-2V7q0-2 2-2ZM7.5 3v4m9-4v4M3 10h18',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  alarm:'M20.5 13a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0ZM12 8v5l3 2M6 2 2 6m16-4 4 4M6 20l-2 2m14-2 2 2',
  external:'M6 18 18 6M6 6h12v12',
  seat:'M6 3q2-1 2.5 1l2 8H18q3 0 2 4H9q-2 0-2.5-2L4 5q-.5-2 2-2Zm5 13v4M8 21h10m-5-5v4',
  person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-4 7q8 0 8 7H4q0-7 8-7Z',
  bell:'M5.5 10a6.5 6.5 0 0 1 13 0q0 5 2.5 7H3q2.5-2 2.5-7ZM10 20q2 3 4 0M12 2v1',
  ticket:'M3.5 5h17Q22 5 22 7v2a3 3 0 0 0 0 6v2q0 2-1.5 2h-17Q2 19 2 17v-2a3 3 0 0 0 0-6V7q0-2 1.5-2ZM15 5v2m0 4v2m0 4v2',
  edit:'M14 6l4 4M4 20l4-1L21 6l-4-4L4 15z',
  link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  check:'m4 12 5 5L20 6'
};
paths.calendarPlus = paths.calendar + 'M9 15.5h6m-3-3v6';
const icon = key => '<svg class="icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[key] + '"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
const productSource = title => railData.catalog.find(item=>item.title===title)?.article;
const sources = {
  '票價產品一覽表':'caa6fac8-b875-4ad6-b1e6-96c2902d12a6',
  '對號座開放訂位規則':'d4b49835-e43b-4be8-bc4d-0a1fe74143ff',
  '疏運期間及預售日':'60dbfb79-ac20-4280-8ffb-b09e7c94f043',
  '一般票價與優待票':'743c51ac-124d-4b1a-a57b-1fd820848032',
  '早鳥優惠與票價':productSource('早鳥優惠'),
  '大學生優惠與票價':productSource('大學生優惠'),
  '便利商店購票與費用':'baba745a-d802-440c-b762-3eef37b96b60',
  '網路訂票說明':'dea241a9-fe69-4e9d-b9a5-6caed6e486d6',
  'T-EX 行動購票說明':'4d262503-84bc-4963-a58e-4ca1a6453ad3',
  '時刻表與票價查詢':'A3B630BB-1066-4352-A1EF-58C7B4E8EF7C',
  '自由座購票須知':'1ee878bf-475a-40d0-8f88-44806522427c',
  '2027 春節指定車次與紅眼優惠':'f5bd4c0d-9283-4a1b-8b63-c7b3a3971f20'
};
if (railData.youth) sources['少年優惠與票價']=productSource('少年優惠');
if (!railData.peak) delete sources['2027 春節指定車次與紅眼優惠'];
const sourceLink = label => '<a target="_blank" rel="noopener noreferrer" href="https://www.thsrc.com.tw/ArticleContent/' + sources[label] + '">' + label + icon('external') + '</a>';
$('links').innerHTML = Object.keys(sources).map(sourceLink).join('');
$('updated').textContent = railData.checked.replaceAll('-', '/');
$('verified').textContent = (railData.verifiedAt||railData.checked).replace('T',' ').slice(0,16).replaceAll('-','/');
$('coverage').textContent = railData.holidays.at(-1)[2].replaceAll('-', '/');
$('advance').textContent = railData.rules.advance;
$('fee-label').textContent = '每張加收 '+money(railData.rules.ticketFee);
function bulletin(id,items) {
  for (const {title,article,date,offer} of items) {
    const link = document.createElement('a');
    link.href='https://www.thsrc.com.tw/ArticleContent/'+(article||sources['票價產品一覽表']);
    link.target='_blank';
    link.rel='noopener noreferrer';
    for (const value of [title, date || (offer==='--' ? '詳情' : offer)]) {
      const span=document.createElement('span');
      span.textContent=value;
      link.appendChild(span);
    }
    $(id).appendChild(link);
  }
  if (!items.length) $(id).textContent='目前沒有新公告。';
}
bulletin('news',railData.news);
bulletin('offers',railData.catalog);
const openDialog = id => { $(id).showModal(); $(id).scrollTop = 0; };
document.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (btn?.hasAttribute('data-close')) btn.closest('dialog').close();
  if (btn?.dataset.open) openDialog(btn.dataset.open);
  if (e.target.tagName === 'DIALOG') {
    const box = e.target.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) e.target.close();
  }
});
let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').hidden = true, 3600);
}
const sum = obj => Object.values(obj).reduce((n,x)=>n+x,0);
const defaultState = () => ({
  from:1, to:11, dates:[add(today(),railData.rules.advance+7)], car:'standard', people:{adult:1, student:0, half:0, youth:0},
  choices:[{},{}], fee:false, lead:1, time:'20:00', overrides:['','']
});
let state = defaultState();
let result;
let clockDay = today();

function loadPlan() {
  if (!location.hash.startsWith('#trip=')) return;
  const params = new URLSearchParams(location.hash.slice(1));
  const p = defaultState();
  const [from,to] = params.get('trip').split('-').map(Number);
  const dates = (params.get('days') || '').split(',');
  const car = params.get('car');
  const [adult,student,half,youth=0] = (params.get('qty') || '').split(',').map(Number);
  const count = adult + student + half + youth;
  const lead = Number(params.get('lead'));
  const time = params.get('at');
  if (!STATIONS[from] || !STATIONS[to] || from === to || !Object.hasOwn(rail.carNames,car) ||
      ![adult,student,half,youth].every(n => Number.isInteger(n) && n >= 0) || count < 1 || count > 10 ||
      !dates.every(d => validDate(d) && d >= today() && d <= '9998-12-31') ||
      dates.length > 2 || dates[1] < dates[0] || !Number.isInteger(lead) || lead < 0 || lead > 365 ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    toast('連結已過期或資料不完整，已載入預設行程。');
    return;
  }
  Object.assign(p,{from,to,dates,car,people:{adult,student,half,youth},lead,time,fee:params.get('fee')==='1'});
  dates.forEach((day,i) => {
    const override = params.get('open'+i);
    if (validDate(override) && override <= day) p.overrides[i] = override;
    for (const type of ['adult','student','youth']) p.choices[i][type] = params.get(type+i);
  });
  state = p;
}
function shareURL() {
  const {from,to,dates,car,people,lead,time,fee,overrides} = state;
  const hash = new URLSearchParams({trip:from+'-'+to,days:dates.join(','),car,qty:Object.values(people).join(','),lead,at:time,fee:fee?1:0});
  result.legs.forEach((l,i) => {
    if (overrides[i]) hash.set('open'+i,overrides[i]);
    l.lines.forEach(line=>hash.set(line.type+i,line.selected.rate));
  });
  const url = new URL(location.href);
  url.hash = hash.toString();
  return url.href;
}
$('copy').onclick = async () => {
  const url = shareURL();
  try {
    await navigator.clipboard.writeText(url);
    toast('已複製行程連結');
  } catch { window.prompt('複製下方行程連結', url); }
};
for (const key of ['from','to']) {
  STATIONS.forEach((station,i)=>$(key).add(new Option(station,i)));
  $(key).onchange = () => {
    const other = key === 'from' ? 'to' : 'from';
    const index = Number($(key).value);
    if (index === state[other]) state[other] = state[key];
    state[key] = index;
    render();
  };
}
$('swap').onclick = () => { [state.from,state.to] = [state.to,state.from]; render(); };
$('single').onclick = () => { state.dates.length = 1; state.overrides[1]=''; render(); };
$('return').onclick = () => {
  if (state.dates.length === 1) {
    state.dates.push(add(state.dates[0],2));
    state.choices[1] = {...state.choices[0]};
  }
  render();
};
$('car').onchange = () => {
  state.car = $('car').value;
  state.overrides = ['',''];
  render();
};
$('fee').onchange = () => {state.fee = $('fee').checked; render();};
for (let n=0; n<=365; n++) $('lead').add(new Option(n ? n+' 天前' : '開賣當下',n));
$('lead').onchange = () => { state.lead = Number($('lead').value); render(); };
$('time').oninput = () => { if ($('time').value) {state.time = $('time').value; render();} };
$('time').onblur = () => { if (!$('time').value) render(); };
$('time').onclick = () => { try { $('time').showPicker(); } catch {} };

let draft;
const descriptions = {adult:'可選早鳥優惠',student:'指定車次，需符合在學資格',half:'兒童、敬老、愛心票'};
function passengers() {
  const max = state.car === 'peak' ? 4 : 10;
  const n = sum(draft);
  $('counts').innerHTML = Object.keys(groups).filter(k=>k!=='youth'||state.dates.some(isYouth)).map(k => {
    const disabled = state.car !== 'standard' && ['student','youth'].includes(k);
    if (k==='youth') descriptions.youth=railData.youth.min+'～'+railData.youth.max+' 歲，限指定車次';
    const label = disabled ? '僅限標準車廂對號座' : k === 'adult' && state.car !== 'standard' ? '原價購票' : descriptions[k];
    return `<div class="counter"><div><strong>${groups[k]}</strong><small>${label}</small></div>
      <div><button data-key="${k}" data-by="-1" aria-label="減少${groups[k]}" ${!draft[k]?'disabled':''}>−</button><b>${draft[k]}</b>
      <button data-key="${k}" data-by="1" aria-label="增加${groups[k]}" ${disabled||n>=max?'disabled':''}>＋</button></div></div>`;
  }).join('');
  $('limit').textContent = '每段單程可選 1 至 '+max+' 張。來回行程採分開購票。';
  $('accept').disabled = n === 0;
  $('accept').textContent = '確定（共 '+n+' 張）';
}
$('people').onclick = () => {draft = {...state.people}; passengers();openDialog('passengers');};
$('counts').onclick = e => {
  const target = e.target.closest('button');
  if (!target) return;
  draft[target.dataset.key] += Number(target.dataset.by);
  passengers();
  $('counts').querySelector(`[data-key="${target.dataset.key}"][data-by="${target.dataset.by}"]`).focus();
};
$('accept').onclick = () => {state.people = draft; $('passengers').close(); render();};

let legIndex, month, first;
$('week').innerHTML = [...'日一二三四五六'].map(d=>'<span>'+d+'</span>').join('');
function monthView() {
  const [year,m] = month.split('-').map(Number);
  $('month').textContent = year+' 年 '+m+' 月';
  const last = new Date(Date.UTC(year,m,0)).getUTCDate();
  $('prev').disabled = month <= first.slice(0,7);
  $('next').disabled = month >= '9998-12';
  $('days').innerHTML = '<span></span>'.repeat(rail.weekday(month+'-01')) +
    Array.from({length:last}, (_,i)=>{
      const day = month+'-'+pad(i+1);
      const selected = day === state.dates[legIndex];
      return `<button data-day="${day}" aria-label="${year} 年 ${m} 月 ${i+1} 日 星期${dow(day)}" aria-pressed="${selected}" ${day < first ? 'disabled':''} class="${day===today()?'today':''}">${i+1}</button>`;
    }).join('');
}
function chooseDate(i) {
  legIndex = i;
  first = i ? state.dates[0] : today();
  month = state.dates[i].slice(0,7);
  $('day-heading').textContent = i ? '選擇回程日期' : '選擇乘車日期';
  $('first-day').textContent = i ? '與去程同日' : '今天';
  $('jump').min = first;
  $('jump').max = '9998-12-31';
  $('jump').value = state.dates[i];
  monthView();
  openDialog('day-picker');
  $('days').querySelector('[aria-pressed=true]')?.focus();
}
function setDate(date) {
  if (!validDate(date) || date < first || date > '9998-12-31') return;
  if (state.dates[legIndex] !== date) state.overrides[legIndex] = '';
  state.dates[legIndex] = date;
  if (!legIndex && state.dates[1] < date) {
    state.dates[1] = date;
    state.overrides[1] = '';
    toast('回程已調整為與去程同日，可再選其他日期。');
  }
  $('day-picker').close();
  render();
}
$('date-out').onclick = () => chooseDate(0);
$('date-back').onclick = () => chooseDate(1);
$('prev').onclick = () => {month=add(month+'-01',-1).slice(0,7); monthView();};
$('next').onclick = () => {month=add(month+'-01',31).slice(0,7); monthView();};
$('days').onclick = e=> { if(e.target.dataset.day) setDate(e.target.dataset.day); };
$('first-day').onclick = ()=>setDate(first);
$('jump').onchange = () => { if ($('jump').validity.valid) setDate($('jump').value); };

$('sale').onclick = e => {
  if (!e.target.closest('#pencil')) return;
  $('custom-dates').innerHTML = state.dates.map((day,i)=>`<label>${result.legs[i].segment}開賣日<span class="control"><input id="manual-${i}" type="date" min="${add(day,-365)}" max="${day}" value="${result.legs[i].opening.date}" required></span></label>`).join('');
  openDialog('edit');
};
$('override').onsubmit = e => {
  e.preventDefault();
  state.dates.forEach((day,i)=>{
    const value = $('manual-'+i).value;
    state.overrides[i] = value === rail.sale(day,state.car).date ? '' : value;
  });
  $('edit').close();
  render();
};
$('reset').onclick = () => { state.overrides = ['','']; $('edit').close(); render(); };
$('fares').onchange = e => {
  const {index,type} = e.target.dataset;
  state.choices[index][type] = e.target.value;
  const id = e.target.id;
  render();
  $(id).focus({preventScroll:true});
};
function renderSale() {
  const identical = result.legs.length === 2 && result.legs[0].starts === result.legs[1].starts;
  const legs = identical ? result.legs.slice(0,1) : result.legs;
  const free = state.car === 'free';
  const label = free ? '當日購票時間' : '開賣時間';
  $('sale').innerHTML = legs.map((leg,i) => {
    const {opening:{date,time,rule},status,segment} = leg;
    const badge = status === 'open' ? (free ? '今日到站購票' : '已開賣') : '還有 '+daysTo(today(),date)+' 天';
    return `<div class="sale-leg">
      <div class="sale-label">${icon('calendar')}${identical?'去回程':segment}${label}
      ${!free && !i?'<button id="pencil" title="調整開賣日期" aria-label="調整開賣日期">'+icon('edit')+'</button>':''}
      <span class="badge">${badge}</span></div>
      <div class="sale-time"><strong>${date.replaceAll('-','/')}</strong><b>（${dow(date)}）</b><span>${time}</span></div>
      <div class="sale-rule">${rule}</div></div>`;
  }).join('');
  $('preview').innerHTML = icon('bell')+'<div>'+legs.map(leg=>{
    const prefix = identical ? '去回程' : leg.segment;
    if (leg.status === 'open') return prefix + (free?'請在出發站購票。':'已開賣，可前往高鐵查詢剩餘座位。');
    if (leg.status === 'late') return prefix+'預定提醒時間已過，改於 '+fmt(leg.opening.date)+' '+leg.opening.time+' 提醒。';
    return prefix+'將於 <strong>'+fmt(leg.reminderDay)+' '+leg.reminderTime+'</strong> 提醒';
  }).join('<br>')+'</div>';
  $('preview').classList.toggle('late',legs.some(l=>l.status==='late'));
  $('calendar').hidden = !result.bookings.length;
  $('book-now').hidden = !!result.bookings.length || free;
  $('lead').disabled = !result.bookings.length;
  $('time').disabled = !result.bookings.length || state.lead === 0;
  $('time-text').textContent = state.lead === 0 ? legs[0].opening.time : state.time;
  $('time').value = $('time-text').textContent;
}
function fareRows() {
  const {legs,count,fees,total,saved,tickets} = result;
  const round = legs.length === 2;
  const summary = legs[0].route.replace('→', round ? '↔' : '→');
  $('journey').textContent = summary + ' · ' + tickets + ' 張';
  $('fares').innerHTML = legs.map((leg,i) => leg.lines.map(line => {
    const {type,qty,selected,options} = line;
    const title = round || leg.lines.length > 1 ? '<h3>'+leg.segment+' '+groups[type]+' × '+qty+' 張</h3>' : '';
    return title + '<div class="rate-group">'+options.map(({rate,name,unit,amount,saved:diff})=>{
      const single = options.length===1;
      const active = rate===selected.rate;
      const id = 'rate-'+i+type+rate;
      const radio = single ? '' : `<input type="radio" name="${i+type}" data-index="${i}" data-type="${type}" id="${id}" value="${rate}" ${active?'checked':''}>`;
      const tags = qty > 1 ? '<small class="unit">'+money(unit)+' × '+qty+'</small>' : diff ? '<small>省 $'+diff.toLocaleString('en-US')+'</small>' : '';
      return `<label class="rate ${single?'only':''}">${radio}<span>${name}</span>${tags}<b>${money(amount)}</b></label>`;
    }).join('') + '</div>';
  }).join('')).join('');
  $('charges').hidden = state.car === 'free' || state.car === 'peak';
  $('fee-total').textContent = fees ? '+ '+money(fees) : '';
  $('saved').textContent = saved ? '省 '+money(saved) : '';
  $('saved').hidden = !saved;
  $('amount').textContent = total.toLocaleString('en-US');
  const hasDiscount = legs.some(leg=>leg.lines.some(l=>l.options.length>1));
  $('disclaimer').textContent = hasDiscount ? '優惠限指定車次，未查詢即時餘票。票價以訂票結果為準。' :
    (state.car === 'free' ? '一般自由座限當日到站購買，無法預訂。' : '實際票價與座位以高鐵訂票結果為準。');
}
function renderNotes() {
  const {legs} = result;
  const flags = [], tips = [];
  if (daysTo(railData.checked,today())>9) flags.push('近期未能確認最新資料，請核對高鐵官網公告。');
  if (legs.some(l=>l.opening.uncertain)) flags.push('超出已收錄的疏運日程，依一般規則推估。請核對最新公告。');
  if (state.car === 'standard' && state.people.adult) {
    tips.push(legs.map(l=>l.segment+'早鳥最晚訂票日為 '+fmt(l.cutoff)).join('，')+'。優惠限本人單程搭乘，需攜帶有效證件正本。名額售完可能提前截止。');
    for (const leg of legs) {
      if (today() > leg.cutoff) flags.push(leg.segment+'早鳥優惠已截止。');
    }
  }
  if (state.people.student) tips.push('大學生優惠限指定車次，請備妥實體學生證及所需的當學期在學證明。');
  if (state.people.youth) {
    const y=railData.youth;
    flags.push('少年優惠適用 '+y.start+' 至 '+y.end+' 的指定車次，限 '+y.min+'～'+y.max+' 歲並須攜帶有照片與出生日期的證件正本。'+sourceLink('少年優惠與票價'));
    for(const leg of legs) if(!isYouth(leg.day)) flags.push(leg.segment+'不在少年優惠期間，少年按全票計價。');
  }
  if (state.people.half) tips.push('優待票適用未滿 12 歲兒童、符合資格的敬老或愛心票旅客，請備妥證明文件。');
  if (state.dates.length === 2) tips.push('去回程依兩筆單程計算，請分開訂票。若同時開賣，合併為一則提醒。');
  if (state.car === 'free') tips.push('05:00 是 T-EX「今日自由座」開放時間。乘車日到站後可開啟藍牙使用 App，或依車站營業時間購買。');
  else tips.push('網路預訂對號座通常須在發車前 1 小時完成。付款與取票期限依訂單為準。');
  if (state.dates.some(isPeak) && state.car === 'standard' && state.people.adult) {
    const {start,end,times}=railData.peak;
    flags.push(start+' 至 '+end+' 紅眼優惠依始發站發車時間計算。'+times+'。'+sourceLink('2027 春節指定車次與紅眼優惠'));
  }
  if (state.dates.some(isPeak) && (state.car === 'free' || state.car === 'peak')) {
    const {start,end,from,to}=railData.peak;
    flags.push(start+' 至 '+end+' 始發站 '+from+'–'+to+' 發車的列車須預購指定車次自由座。'+sourceLink('2027 春節指定車次與紅眼優惠'));
  }
  if (state.car === 'peak') tips.push('指定車次自由座限單程，每筆最多 4 張，無超商取票服務。');
  if (state.dates.length===2 && state.dates.some(isPeak) && state.car==='free') tips.push('如需指定車次自由座，請切換「單程」後選擇對應乘車日與車廂。');
  if (state.from<=2 && state.to<=2) flags.push('南港、台北、板橋三站間不發售商務車廂票。');
  $('trip-notes').innerHTML = flags.map(x=>'<p>'+x+'</p>').join('');
  $('notes').innerHTML = tips.map(x=>'<p>'+x+'</p>').join('')+sourceLink('時刻表與票價查詢');
}
function render() {
  const {from,to,dates,people} = state;
  const round = dates.length===2;
  const business = !!railData.fares.business[Math.max(from,to)][Math.min(from,to)];
  const peak = !round && isPeak(dates[0]);
  if ((state.car==='business' && !business) || (state.car==='peak' && !peak)) {
    state.car = 'standard';
    state.overrides = ['',''];
    toast('目前行程不適用原車廂，已改為標準車廂。');
  }
  if (state.car==='peak' && sum(people)>4) {
    state.car='free';
    toast('指定車次自由座每筆最多 4 張，請先減少張數。');
  }
  if (state.car !== 'standard' && people.student) {
    people.adult += people.student;
    people.student = 0;
    toast('此車廂無大學生優惠，已將大學生改為全票。');
  }
  if (people.youth && (state.car!=='standard' || !dates.some(isYouth))) {
    people.adult += people.youth;
    people.youth = 0;
    toast('此行程不適用少年優惠，已將少年改為全票。');
  }
  $('car').options[1].disabled = !business;
  $('car').options[3].hidden = !peak;
  $('car').options[3].disabled = !peak;
  $('car').value = state.car;
  $('single').setAttribute('aria-pressed',!round);
  $('return').setAttribute('aria-pressed',round);
  $('from').value = from;
  $('to').value = to;
  $('date-label').textContent = round?'去程日期':'乘車日期';
  $('return-field').hidden = !round;
  $('out-text').textContent = fmt(dates[0]);
  $('back-text').textContent = round ? fmt(dates[1]) : '';
  $('people-text').textContent = Object.keys(groups).filter(k=>people[k]).length>1 ?
    '混合票種 '+sum(people)+' 張' : groups[Object.keys(groups).find(k=>people[k])]+' '+sum(people)+' 張';
  $('lead').value = state.lead;
  $('fee').checked = state.fee;
  result = rail.calculate(state);
  renderSale();
  fareRows();
  renderNotes();
}
const localTime = ms => fmt(today(ms))+' '+new Date(ms+28800000).toISOString().slice(11,16);
function calendarOptions() {
  checkClock();
  const events = rail.events(state,result);
  if (!events.length) return;
  const rows = events.map((event,i)=>{
    const {starts,notify} = event;
    const links = [...new Set([notify,starts])].map(when =>
      `<a class="calendar-link" href="${rail.google(event,when).replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer">${when===starts?'購票':'提醒'}　${localTime(when)}${icon('external')}</a>`).join('');
    const name = result.bookings[i].legs.length===2 ? '去回程' : result.bookings[i].legs[0].segment;
    return (name ? '<strong>'+name+' · '+event.title+'</strong>':'')+links;
  }).join('');
  $('calendar-content').innerHTML = `<p>${events.length} 個購票事件，以下均為台灣時間。已開賣的行程會略過。</p>
    <button class="primary" id="download">${icon('download')}下載行事曆檔 (.ics)</button>
    <p>適用 Apple 行事曆、Outlook 等。匯入後請確認通知設定，檔案含${events.some(e=>e.notify<e.starts)?'提前提醒與':''}購票當下提醒。部分行事曆會使用自己的預設通知。</p>
    <h3>Google 行事曆</h3><p>點選想加入的時間，分別儲存事件，並將通知設為「活動開始時」。</p>${rows}`;
  $('download').onclick = () => {
    if (events.some(e => e.notify <= Date.now())) {
      $('calendar-options').close();
      render();
      toast('提醒時間已到，請確認更新後的時間。');
      return;
    }
    const url = URL.createObjectURL(new Blob([rail.ics(events)],{type:'text/calendar;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = '高鐵購票-'+state.dates[0]+'.ics';
    document.body.appendChild(a);
    a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  };
  openDialog('calendar-options');
}
$('calendar').onclick = calendarOptions;
let subscriptionTimer;
let subscriptionGeneration=0;
const subscriptionList=$('subscription-list');
const subscriptionStatus=$('subscription-status');
function subscriptionElement(tag,text,className) {
  const el=document.createElement(tag);
  el.textContent=text;
  if(className) el.className=className;
  return el;
}
function subscriptionRow(key,manifest,leg,caption) {
  const section=subscriptionElement('section','','subscription-leg');
  const urls=subscriptions.urls(key);
  const opening=rail.sale(leg.day,state.car);
  section.append(subscriptionElement('h3',caption+fmt(leg.day)),
    subscriptionElement('p',rail.carNames[state.car]+' · '+(state.lead?state.lead+' 天前 '+state.time:'開賣當下')+
      ' · '+fmt(opening.date)+' '+opening.time+' 開放購票'));
  if(state.overrides[state.dates.indexOf(leg.day)]) section.append(subscriptionElement('p','訂閱採用官網時程；自行指定的開賣日僅適用於一次性加入。'));
  if(!subscriptions.available(key,manifest)) {
    section.append(subscriptionElement('p','這組設定可由 GitHub 建立。送出公開申請後，系統會產生網址並在這裡顯示。申請會公開你的 GitHub 帳號、乘車日、購票類別和提醒時間。'));
    const request=subscriptionElement('a','在 GitHub 建立這組訂閱 ↗','secondary');
    Object.assign(request,{href:urls.request,target:'_blank',rel:'noopener noreferrer'});
    section.append(request);
    return section;
  }
  const buttons=subscriptionElement('div','','pair');
  const open=subscriptionElement('a','開啟訂閱','primary');
  open.href=urls.webcal;
  const copy=subscriptionElement('button','複製訂閱網址','secondary');
  const input=document.createElement('input');
  Object.assign(input,{type:'url',value:urls.https,readOnly:true});
  input.setAttribute('aria-label',caption+leg.day+' HTTPS 訂閱網址');
  input.onclick=()=>input.select();
  copy.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(urls.https);
      subscriptionStatus.textContent='已複製 '+leg.day+' 的訂閱網址，請貼到行事曆的網址訂閱欄位。';
    } catch {
      input.focus(); input.select();
      subscriptionStatus.textContent='已選取網址，請使用裝置的複製功能。';
    }
  };
  buttons.append(open,copy);
  section.append(buttons,input);
  return section;
}
async function loadSubscriptionLinks(generation) {
  const manifestURL=new URL('cal/index.json',subscriptions.base);
  manifestURL.searchParams.set('check',Date.now());
  try {
    const response=await fetch(manifestURL,{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw Error('無法讀取訂閱清單');
    const manifest=await response.json();
    if(generation!==subscriptionGeneration) return;
    const seen=new Set();
    const rows=[];
    let pending=false;
    for(const leg of result.legs) {
      const key=subscriptions.key(leg.day,state.car,state.lead,state.time);
      if(seen.has(key)) continue;
      seen.add(key);
      const caption=state.dates.length===2 && state.dates[0]===state.dates[1]?'去回程 ':leg.segment+' ';
      rows.push(subscriptionRow(key,manifest,leg,caption));
      pending ||= !subscriptions.available(key,manifest);
    }
    subscriptionList.replaceChildren(...rows);
    subscriptionStatus.textContent=pending?'此視窗會定期檢查訂閱是否已發布。':
      (seen.size>1?'兩個乘車日各有一個網址，請分別加入。':'');
    if(pending) subscriptionTimer=setTimeout(()=>loadSubscriptionLinks(generation),30000);
  } catch {
    if(generation!==subscriptionGeneration) return;
    subscriptionStatus.textContent='暫時無法取得訂閱網址，稍後會再試。';
    subscriptionTimer=setTimeout(()=>loadSubscriptionLinks(generation),15000);
  }
}
$('subscribe').onclick=()=>{
  checkClock();
  subscriptionList.replaceChildren();
  subscriptionStatus.textContent='正在確認已發布的訂閱網址…';
  openDialog('subscription-options');
  loadSubscriptionLinks(++subscriptionGeneration);
};
$('subscription-options').addEventListener('close',()=>{
  subscriptionGeneration++;
  clearTimeout(subscriptionTimer);
});
function checkClock() {
  const nowDay = today();
  if (clockDay !== nowDay || result.bookings.some(e=>e.notify<=Date.now())) {
    clockDay = nowDay;
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    if (state.dates[0] < nowDay) {
      state.dates = state.dates.map(day=>day<nowDay ? nowDay : day);
      state.overrides = ['',''];
      toast('已跨日，過期的乘車日期已調整至今天。');
    }
    render();
  }
}
loadPlan();
render();
setInterval(checkClock,15000);
document.addEventListener('visibilitychange',()=>{if (!document.hidden) checkClock();});
window.addEventListener('hashchange',()=>{loadPlan(); render();});
})();
