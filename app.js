'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const words = {
  local:['Local only','Локально'],guide:['Guide','Справка'],title:['Auction sandbox','Симулятор аукциона'],
  scenario:['Scenario','Сценарий'],mixed:['Mixed responses','Разные ответы'],second:['Second price','Вторая цена'],
  late:['Timeout','Опоздание'],floor:['Floor CPM ($)','Мин. CPM ($)'],pass:['No bid','Отказ'],
  invalid:['Wrong impression','Чужой показ'],tie:['Equal bids','Равные ставки'],custom:['Custom','Свой сценарий'],
  reset:['Reset','Сбросить'],run:['Run auction','Запустить'],settings:['Auction settings','Параметры'],
  type:['Auction type','Тип аукциона'],first:['First price','Первая цена'],plus:['Second price plus','Вторая цена + шаг'],
  format:['Ad format','Формат'],banner:['Banner','Баннер'],video:['Video','Видео'],ms:['ms','мс'],timeout:['Timeout','Таймаут'],
  bidders:['Bidders','Участники'],add:['Add','Добавить'],price:['Price (CPM $)','Ставка ($)'],latency:['Latency (ms)','Время (мс)'],
  dirty:['Settings changed. Run again to update the results.','Параметры изменены. Запустите аукцион ещё раз.'],
  timeline:['Auction timeline','Ход аукциона'],export:['Export','Экспорт'],won:['Winner','Победа'],
  win:['wins','побеждает'],high:['Highest eligible bid','Лучшая допустимая ставка'],low:['Below floor','Ниже минимума'],
  wrong:['Wrong ID','Чужой ID'],outbid:['Outbid','Проигрыш'],bid:['Valid bid','Ставка'],remove:['Remove bidder','Удалить участника'],
  edit:['Response mode','Тип ответа'],done:['Done','Готово'],cancel:['Close','Закрыть'],
  none:['No winner','Нет победителя'],noEligible:['No eligible bids before the deadline','Нет подходящих ставок к моменту закрытия'],
  log:['Event log','События'],request:['Request JSON','Запрос JSON'],response:['Response JSON','Ответ JSON'],
  copy:['Copy','Копировать'],copied:['Copied','Скопировано'],manual:['Select and copy the text below','Скопируйте текст ниже'],
  start:['Auction','Аукцион'],started:['started','начался'],send:['Bid request sent to','Запрос отправлен'],
  floorShort:['floor','минимум'],end:['Auction ended','Аукцион завершён'],reply:['responded','ответил'],
  cutoff:['Deadline reached','Время истекло'],after:['after timeout','после закрытия'],at:['at','по цене'],
  bidLabel:['Winning bid','Ставка победителя'],
  info:['Try it','Попробуйте'],how:['How the auction clears','Как определяется цена'],
  try:['Run Mixed responses at 120 ms, then set the timeout to 150 ms. Nova’s $4.10 bid arrives at 142 ms and now beats Atlas. Choose … beside any bidder to simulate HTTP 204 or a mismatched impression ID.',
    'В сценарии «Разные ответы» увеличьте таймаут со 120 до 150 мс. Nova отвечает за 142 мс и теперь обходит Atlas со ставкой $4.10. Кнопка «…» задаёт отказ HTTP 204 или неверный ID показа.'],
  rules:['A matching bid at or above the floor counts through the last millisecond. Ties go to the faster reply, then to the first bidder listed. The auction closes when all replies arrive or time runs out. Late replies stay visible for diagnosis.',
    'Ставка с правильным ID проходит, если она не ниже минимума и пришла не позднее дедлайна. При равной цене важны скорость, затем порядок участников. Аукцион закрывается после всех ответов или по таймауту. Опоздавшие ответы видны в журнале.'],
  prices:['First price pays the winning bid. Second price plus pays the next eligible bid plus $0.01, bounded by the floor and the winning bid. A sole eligible bidder pays the floor in this mode. Prices are USD per 1,000 impressions.',
    'При первой цене победитель платит свою ставку. При второй цене берётся следующая допустимая ставка плюс $0.01, от минимума до ставки победителя. При единственной подходящей ставке во втором режиме цена равна минимуму. Цены указаны в долларах за тысячу показов.'],
  privacy:['One synthetic OpenRTB 2.6 impression. No live traffic, tracking, credentials or billing. The clock is simulated. Export saves the last completed run as JSON. Load a report to replay its settings.',
    'Один вымышленный показ OpenRTB 2.6. Нет реального трафика, аналитики, авторизации и платежей. Время условное. Экспорт сохраняет последний запуск в JSON. Загрузите отчёт, чтобы повторить его настройки.'],
  load:['Load report','Загрузить отчёт'],bad:['Choose a valid simulator report up to 256 KiB.','Выберите отчёт симулятора до 256 КиБ.'],
  slow:['All timed out','Все опоздали'],expensive:['High floor','Высокий минимум'],allPass:['All no-bid','Все отказались'],
  noBody:['Empty body','Пустое тело ответа'],sent:['Report downloaded','Отчёт скачан'],
  last:['Last run','Прошлый запуск'],tieTime:['Equal bids, faster reply','Равные ставки, более быстрый ответ'],
  tieOrder:['Equal bids and times, first in list','Равные ставки и время, первый в списке']
};
let lang = navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
const t = key => words[key][lang === 'ru' ? 1 : 0];
const time = ms => ms+' '+t('ms');
const usd = value => '$'+value.toFixed(2);
const seq = n => '#'+String(n).padStart(3,'0');
const fmt = id => {
  const [kind,w,h] = Auction.formats[id];
  return t(kind)+' · '+w+' × '+h;
};
const paths = {
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
  book:'M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1zM12 5v16',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  reset:'M3 5v5h5M3 10a9 9 0 1 1 1 7',
  play:'M5 3l15 9-15 9z',settings:'M2 5h12m4 0h4M2 12h4m4 0h12M2 19h11m4 0h5M18 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  users:'M10 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M1 20v-1a5 5 0 0 1 7-5M10 20c0-8 13-8 13 0z',
  plus:'M4 12h16M12 4v16',chart:'M3 20v-9h3v9zM11 20V3h3v17zM19 20V7h3v13z',
  download:'M12 2v13m-5-5 5 5 5-5M3 15v5h18v-5',copy:'M8 8h13v13H8zM15 5V3H3v12h2',
  close:'M5 5l14 14M19 5 5 19', trophy:'M6 3h12v6a6 6 0 1 1-12 0zM6 5H2q0 6 5 6M18 5h4q0 6-5 6M12 15v6M8 21h8',
  empty:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12h8'
};
function icon(k) {
  const fill = ['chart','play'].includes(k) ? 'currentColor':'none';
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
}
const marks = ['M12 4 22 20H2z','M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0','M12 2 22 12 12 22 2 12z','M4 4h16v16H4z',
  'M12 2 21 7v10l-9 5-9-5V7z','M3 3l9 18 9-18z','M3 12h18M12 3v18','M4 17 10 7l4 10 6-10'];
const colors = ['#1555ff','#7820df','#ff7900','#00b9aa','#d84985','#57871a','#996299','#087dab'];
const color = id => colors[Auction.names.indexOf(id)];
function mark(id) {
  return '<svg class="mark" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="'+color(id)+'" stroke-width="4" stroke-linejoin="round"><path d="'+marks[Auction.names.indexOf(id)]+'"/></svg>';
}
function el(tag,cls,text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function options(select,pairs,value) {
  select.replaceChildren(...pairs.map(([v,label]) => new Option(label,v)));
  select.value = value;
}
function label(node,text) {
  node.title = text;
  node.setAttribute('aria-label',text);
}

let draft, report, scenario, tab = 'log', selected, dirty, noticeTimer;
function notify(msg) {
  const n = $('#notice');
  n.hidden = false;
  n.textContent = msg;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => n.hidden = true,2400);
}
function displayLanguage() {
  $('#notice').hidden = true;
  document.documentElement.lang = lang;
  $('#lang').value = lang;
  $$('[data-t]').forEach(n => n.textContent = t(n.dataset.t));
  for (const id of ['reset','guide','export']) label($('#'+id),t(id));
  label($('#copy'),t('copy'));
  label($('#close'),t('cancel'));
  label($('#scenario'),t('scenario'));
  label($('.local'),t('privacy'));
  const keys = {floor:'expensive',late:'slow',pass:'allPass'};
  const list = Auction.scenarios.map(k => [k,t(keys[k] || k)]);
  options($('#scenario'),[...list,['custom',t('custom')],['load',t('load')]],scenario);
  $('#scenario option[value="custom"]').disabled = true;
  options($('#type'),[[1,t('first')],[2,t('plus')]],draft.type);
  options($('#format'),Object.keys(Auction.formats).map(k => [k,fmt(k)]),draft.format);
  $('#floor').value = Number.isFinite(draft.floor) ? draft.floor.toFixed(2) : '';
  $('#timeout').value = Number.isFinite(draft.timeout) ? draft.timeout : '';
  renderSeats();
}
function renderSeats() {
  $('#seats').replaceChildren();
  $('#add').disabled = draft.bidders.length >= Auction.names.length;
  for (const b of draft.bidders) {
    const row = el('div','bidder');
    const name = el('div','name');
    name.innerHTML = mark(b.id);
    name.append(b.id);
    row.append(name);
    for (const key of ['price','ms']) {
      const isPrice = key === 'price';
      const text = t(isPrice?'price':'latency');
      const field = el('label','field',text);
      const n = el('input');
      Object.assign(n,{type:'number', step:isPrice?'0.01':'1', min:isPrice?'0.01':'0',
        max:isPrice?'9999.99':'9999',inputMode:isPrice?'decimal':'numeric',required:true});
      label(n,b.id+' · '+text);
      n.value = Number.isFinite(b[key]) ? (isPrice ? b[key].toFixed(2): b[key]) : '';
      n.oninput = () => {b[key] = n.valueAsNumber;};
      if (isPrice && b.mode === 'pass') {
        n.disabled = true;
        n.value = '';
        n.placeholder = '204';
      }
      field.append(n);
      row.append(field);
    }
    const menu = el('button','plain more','•••');
    menu.type = 'button';
    label(menu,b.id+' · '+t('edit'));
    menu.onclick = () => editBidder(b);
    row.append(menu);
    if (b.mode !== 'bid') row.append(el('small','mode',b.mode==='pass'?'HTTP 204':t('wrong')));
    $('#seats').append(row);
  }
}
function changed() {
  scenario = 'custom';
  $('#scenario').value = scenario;
  dirty = true;
  $('#dirty').hidden = false;
  $('#number').textContent = t('last')+' '+seq(report.number);
}
function launch(config,source,animate = true) {
  report = Auction.simulate(config,(report?.number || 0)+1);
  draft = Auction.validate(report.config);
  scenario = source;
  dirty = false;
  $('#dirty').hidden = true;
  selected = report.winner || report.rows[0].id;
  displayLanguage();
  render(animate);
}

function outcomeText() {
  const {winner,rows,config} = report;
  if (!winner) return t('noEligible');
  const top = rows.find(r => r.id === winner);
  if (config.type === 2) return t('plus')+' · '+t('bidLabel')+' '+usd(top.price);
  const tie = rows.find(r => r.status === 'outbid' && r.price === top.price);
  return tie ? t(tie.ms === top.ms ? 'tieOrder':'tieTime') : t('high');
}
function render(animate) {
  $('#number').textContent = (dirty ? t('last')+' ':'') + seq(report.number);
  const {winner,cpm,rows,config} = report;
  $('#chart').classList.toggle('wide-prices',rows.some(r => r.price >= 100));
  const outcome = $('#outcome');
  outcome.classList.toggle('unsold',!winner);
  outcome.innerHTML = icon(winner?'trophy':'empty');
  const summary = el('div');
  summary.append(el('strong','',winner ? winner+' '+t('win'):t('none')),el('p','',outcomeText()));
  outcome.append(summary);
  if (winner) outcome.append(el('strong','total',usd(cpm)+' CPM'));

  const chart = $('#chart');
  chart.replaceChildren();
  const max = Math.max(config.timeout,...rows.map(r => r.ms));
  const unit = 10 ** Math.max(0,Math.floor(Math.log10(max/4)));
  const end = Math.ceil(max / (4*unit)) * 4 * unit;
  const stop = config.timeout/end*100;
  const rail = el('div','rail');
  rail.classList.toggle('long-clock',end>=1000);
  for (let n = 0; n <= 4; n++) {
    const grid = el('div','grid');
    grid.style.left = n*25+'%';
    grid.append(el('span','',time(n*end/4)));
    rail.append(grid);
  }
  const deadline = el('div','deadline');
  deadline.style.left = stop+'%';
  const flag = el('span','',t('timeout')+' ('+time(config.timeout)+')');
  if (stop > 80) flag.style.transform = 'translateX(-96%)';
  if (stop < 20) flag.style.transform = 'translateX(-4%)';
  deadline.append(flag);
  rail.append(deadline);
  chart.append(rail);
  rows.forEach(r => {
    const row = el('button','lane');
    row.type = 'button';
    label(row,[r.id,time(r.ms),r.price === null ? 'HTTP 204':usd(r.price),t(r.status),t('response')].join(' · '));
    row.onclick = () => {selected=r.id; showTab('response'); $('#panel').focus({preventScroll:true}); $('#panel').scrollIntoView({block:'nearest'});};
    const name = el('span','name');
    name.innerHTML = mark(r.id);
    name.append(r.id);
    const track = el('span','track');
    const bar = el('span','bar');
    const pct = 100*r.ms/end;
    bar.style.width = pct+'%';
    bar.style.backgroundColor = color(r.id);
    if (r.http === 204) bar.classList.add('striped');
    const value = el('span','value',time(r.ms));
    if (pct > 76 || (pct > 64 && end > 999)) value.classList.add('inside');
    bar.append(value);
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:120+600*r.ms/end,easing:'ease-out'});
    }
    track.append(bar);
    row.append(name,track,el('b','cost',r.price === null ? '—' : usd(r.price)),el('span','status '+r.status,t(r.status)));
    chart.append(row);
  });
  showTab(tab);
}

function eventLine(event) {
  const {config:c,number,rows,winner,cpm} = report;
  switch (event.kind) {
    case 'start': return t('start')+' '+seq(number)+' '+t('started')+' ('+t(c.type===1?'first':'plus')+', '+fmt(c.format)+')';
    case 'send': {
      const who = lang === 'ru'
        ? ['одному участнику','двум участникам','трём участникам','четырём участникам',
           'пяти участникам','шести участникам','семи участникам','восьми участникам'][rows.length-1]
        : rows.length+(rows.length===1 ? ' bidder':' bidders');
      return t('send')+' '+who+' ('+t('floorShort')+' '+usd(c.floor)+', '+t('timeout').toLowerCase()+' '+time(c.timeout)+')';
    }
    case 'timeout': return t('cutoff')+' · '+time(c.timeout);
    case 'close': return t('end')+' · '+(winner ? winner+' '+t('win')+' '+t('at')+' '+usd(cpm)+' CPM':t('none'));
    case 'reply': {
      const row = rows.find(r => r.id===event.id);
      const note = {late:'after',wrong:'wrong',low:'low'}[row.status];
      return row.id+' '+t('reply')+' · '+(row.http===204?'HTTP 204':usd(row.price)+' CPM')+(note?' ('+t(note)+')':'');
    }
  }
}

let clipboardText = '';
function showTab(next) {
  tab = next;
  for (const n of $$('[role=tab]')) {
    n.setAttribute('aria-selected',String(n.id===tab));
    n.tabIndex = n.id===tab ? 0:-1;
  }
  const panel = $('#panel');
  panel.replaceChildren();
  panel.setAttribute('aria-labelledby',tab);
  panel.scrollTop = 0;
  panel.scrollLeft = 0;
  $('#copy').disabled = false;
  if (tab==='log') {
    const lines = [];
    for (const e of report.events) {
      const line = el('div','event');
      const stamp = '[+'+time(e.ms)+']';
      const text = eventLine(e);
      const dot = el('span','dot');
      dot.style.backgroundColor = e.id ? color(e.id) : ({start:'#174fff',send:'#a5afc0',timeout:'#e44130',close:'#168543'})[e.kind];
      line.append(el('span','stamp',stamp),dot,el('span','',text));
      panel.append(line);
      lines.push(stamp+' '+text);
    }
    clipboardText = lines.join('\n');
  } else {
    let body = report.request;
    if (tab==='response') {
      const picker = el('select','seat-select');
      label(picker,t('bidders'));
      options(picker,report.rows.map(r => [r.id,r.id+' · '+t(r.status)+' · HTTP '+r.http]),selected);
      picker.onchange = () => {selected=picker.value; showTab('response'); $('.seat-select').focus();};
      panel.append(picker);
      body = report.rows.find(r => r.id===selected).body;
    }
    clipboardText = body === null ? '' : JSON.stringify(body,null,2);
    $('#copy').disabled = body === null;
    panel.append(el('pre','',clipboardText || 'HTTP 204 · '+t('noBody')));
  }
}

function openModal(title, ...nodes) {
  $('#modal-title').textContent = title;
  $('#dialog').setAttribute('aria-labelledby','modal-title');
  $('#modal').replaceChildren(...nodes);
  $('#dialog').showModal();
}
function editBidder(b) {
  const field = el('label','',t('edit'));
  const select = el('select');
  options(select,Auction.modes.map(k => [k,t(k)+(k==='pass'?' · HTTP 204':k==='wrong'?' · impid':'')]),b.mode);
  field.append(select);
  const actions = el('div','actions');
  const remove = el('button','delete',t('remove'));
  remove.disabled = draft.bidders.length===1;
  remove.onclick = () => {
    draft.bidders = draft.bidders.filter(r => r!==b);
    finish();
  };
  const save = el('button','primary',t('done'));
  save.onclick = () => {
    b.mode = select.value;
    if (b.mode==='pass' && !(b.price>0 && b.price<=9999.99 && Math.round(b.price*100)/100===b.price)) b.price = 1;
    finish();
  };
  function finish() {
    $('#dialog').close();
    renderSeats();
    changed();
  }
  actions.append(remove,save);
  openModal(b.id,field,actions);
}
function pickFile() {
  $('#file').value = '';
  $('#file').click();
}
$('#file').onchange = async () => {
  const file = $('#file').files[0];
  if (!file) return;
  try {
    if (file.size>262144) throw Error();
    const obj = JSON.parse(await file.text());
    launch(Auction.validate(obj.config),'custom');
  } catch { notify(t('bad')); }
};
$('#guide').onclick = () => {
  const load = el('button','',t('load'));
  load.onclick = () => {$('#dialog').close(); pickFile();};
  openModal(t('guide'),el('h3','',t('info')),el('p','',t('try')),el('h3','',t('how')),
    el('p','',t('rules')),el('p','',t('prices')),el('h3','',t('local')),el('p','',t('privacy')),load);
};
$('#close').onclick = () => $('#dialog').close();
$('#dialog').onclick = e => {
  const b = e.currentTarget.getBoundingClientRect();
  if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) $('#dialog').close();
};
$('#copy').onclick = async () => {
  const text = clipboardText;
  try {
    await navigator.clipboard.writeText(text);
    notify(t('copied'));
  } catch {
    const area = el('textarea');
    area.readOnly = true;
    area.value = text;
    openModal(t('manual'),area);
    area.select();
  }
};
$('#export').onclick = () => {
  const a = el('a');
  a.download = report.request.id+'.json';
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
  notify(t('sent'));
};
$('#lang').onchange = e => {
  lang = e.target.value;
  displayLanguage();
  render(false);
};
$('#scenario').onchange = e => {
  const id = e.target.value;
  if (id==='load') {e.target.value=scenario; pickFile(); return;}
  launch(Auction.preset(id),id);
};
$('#reset').onclick = () => {tab='log'; launch(Auction.preset('mixed'),'mixed');};
$('#config').oninput = () => {
  draft.floor = $('#floor').valueAsNumber;
  draft.timeout = $('#timeout').valueAsNumber;
  draft.type = Number($('#type').value);
  draft.format = $('#format').value;
  changed();
};
$('#config').onsubmit = event => {
  event.preventDefault();
  launch(draft,scenario);
  if (matchMedia('(max-width: 900px)').matches) $('#results').scrollIntoView({block:'start'});
};
$('#add').onclick = () => {
  const id = Auction.names.find(n => !draft.bidders.some(b => b.id===n));
  if (!id) return;
  draft.bidders.push({id,price:2,ms:75,mode:'bid'});
  renderSeats();
  changed();
  $('.bidder:last-child input').focus();
};
const tabs = $$('[role=tab]');
tabs.forEach((b,i) => {
  b.onclick = () => showTab(b.id);
  b.onkeydown = e => {
    const next = {ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
    if (typeof next==='number') {e.preventDefault(); tabs[next].focus(); showTab(tabs[next].id);}
  };
});
$$('[data-icon]').forEach(n => n.innerHTML = icon(n.dataset.icon));
launch(Auction.preset('mixed'),'mixed',false);
