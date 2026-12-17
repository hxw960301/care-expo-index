const get = id => document.getElementById(id);
const form = get('filter-form');
const filters = get('filters');
const wide = matchMedia('(min-width: 769px)');
const timeLabels = {morning:'上午', afternoon:'下午', evening:'晚上'};
const periods = {morning:['00:00','12:00'], afternoon:['12:00','18:00'], evening:['18:00','24:00']};
const locationFields = ['continent','country','city'];
const continentOrder = ['亞洲','美洲','歐洲','非洲','大洋洲'];
const careQueries = new Set(['照顧','照顧展','照顧展覽','照護','照護展','照護展覽','照料','照料展','長期照顧','長期照顧展','長期照護','長期照護展','高齡照護展','高齡福祉展','長照展','長照展覽']);
const entryLinks = {
  atlife: {
    exhibitor: 'https://www.chanchao.com.tw/ATLife/exhibitor.asp',
    visitor: 'https://www.chanchao.com.tw/ATLife/visitor.asp'
  },
  'medical-thailand': {
    exhibitor: 'https://www.medicalfair-thailand.com/booth-enquiry/',
    visitor: 'https://www.medicalfair-thailand.com/why-visit/'
  },
  himss: {
    exhibitor: 'https://www.himssconference.com/exhibition-sponsorship-opportunities/',
    visitor: 'https://www.himssconference.com/register/'
  },
  rehacare: {
    exhibitor: 'https://www.rehacare.com/en/Exhibit/Trade_Fair_Participation/Become_an_exhibitor/Become_an_exhibitor',
    visitor: 'https://www.rehacare.com/en/visit/facts-figures'
  },
  'whx-dubai': {
    exhibitor: 'https://www.worldhealthexpo.com/events/healthcare/dubai/exhibit/apply-for-a-stand/',
    visitor: 'https://www.worldhealthexpo.com/events/healthcare/dubai/choose-your-ticket/'
  },
  'medical-taiwan': {
    exhibitor: 'https://www.medicaltaiwan.com.tw/en/menu/DA10C1E913B393ADD0636733C6861689/info.html'
  },
  'smart-kaohsiung': {exhibitor:'https://smartcity.org.tw/vendor.php?k=ks'},
  'care-japan': {exhibitor:'https://www.care-show.com/exhibit/'},
  'care-birmingham': {visitor:'https://www.careshow.co.uk/faqs'},
  'care-xpo': {visitor:'https://www.care-xpo.de/en/visit'},
  'abilities-ny': {visitor:'https://www.abilities.com/new-york/show-info'},
  'abilities-chicago': {visitor:'https://www.abilities.com/chicago/show-info'},
  'abilities-houston': {visitor:'https://www.abilities.com/houston/show-info'},
  dmea: {visitor:'https://dmea.de/en/trade-fair/plan-your-visit/opening-hours/'},
  hospitalar: {visitor:'https://www.hospitalar.com/en/faq/'}
};
const taipei = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'}).format(new Date());
const shift = (date, n) => {const day = new Date(date + 'T12:00:00Z'); day.setUTCDate(day.getUTCDate()+n); return day.toISOString().slice(0,10);};
let data;
let audience;
let showHelp;
let active = new URLSearchParams();
const saved = new Set(JSON.parse(localStorage.getItem('expo-saved') || '[]'));
const tripStamps = new Set(JSON.parse(localStorage.getItem('expo-trip-stamps') || '[]'));
let savedView = 'calendar';
let calendarMonth;
let selectedDay;
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = t(text);
  if (className) node.className = className;
  return node;
};
function theme() {
  const mode = localStorage.getItem('expo-color-mode') === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = mode;
  get('theme').textContent = t(mode === 'dark' ? '切換亮色' : '切換深色');
}
theme();
get('theme').onclick = () => {
  localStorage.setItem('expo-color-mode',document.documentElement.dataset.theme === 'dark' ? 'light':'dark');
  theme();
};
const textSizes = [['normal','標準'],['large','大'],['xl','特大']];
const sizeButton = get('size');
let textSize = Math.max(0,textSizes.findIndex(([key]) => key === localStorage.getItem('expo-size')));
function updateTextSize() {
  const [key,label] = textSizes[textSize];
  const next = textSizes[(textSize+1)%textSizes.length][1];
  document.documentElement.dataset.size = key;
  const description = localized('Aa 字級：'+label+'，按一下切換至'+next,'Aa Text size: '+t(label)+'. Switch to '+t(next)+'.');
  sizeButton.title = description;
  sizeButton.setAttribute('aria-label',description);
}
updateTextSize();
sizeButton.onclick = () => {
  textSize = (textSize+1)%textSizes.length;
  localStorage.setItem('expo-size',textSizes[textSize][0]);
  updateTextSize();
};
function layout() { filters.open = wide.matches; }
layout();
wide.addEventListener('change',layout);
function route() {
  const help = location.hash === '#help';
  const myExpos = location.hash === '#my-expos';
  get('browse').hidden = help || myExpos;
  get('help').hidden = !help;
  get('my-expos').hidden = !myExpos;
  if (myExpos) {
    get('my-expos-link').setAttribute('aria-current','page');
    renderMyExpos();
  } else {
    get('my-expos-link').removeAttribute('aria-current');
    if (!help) render();
  }
  document.title = t(help ? '幫助中心｜展覽索引' : myExpos ? '我的展覽｜展覽索引' : '展覽索引｜台灣與海外展覽');
}
const guideSteps = [
  ['.hero-topics',['選擇參展或參觀','Choose how to attend'],['從這裡選擇身分，查看對應的參展或參觀資訊。','Choose a role here to find exhibitor or visitor information.']],
  ['#expo-search',['搜尋展覽','Search exhibitions'],['可以輸入展名、主題、國家、城市或場館。','Search by name, topic, country, city, or venue.']],
  ['#filters > summary',['條件篩選','Filter exhibitions'],['在這裡依地區、日期、開放時段和主題縮小結果。','Narrow results by location, dates, opening hours, and topic.']],
  ['#events .event-summary, #results-title',['打開展覽詳情','Open exhibition details'],['展覽列顯示日期、地點和主題。點一下，就能展開簡介和官方連結。','Each row shows dates, location, and topics. Open it for the overview and official website.']],
  ['#events .event-actions [aria-pressed]',['標記想參加','Mark an exhibition as interested'],['點「想參加」就會把這場展覽加入你的清單。','Select Interested to save this exhibition to your list.']],
  ['#my-expos-link',['查看我的展覽','View My Exhibitions'],['收藏的場次可以在這裡用月曆或列表查看。','Find your saved exhibitions here in the calendar or list.']]
];
const guide = get('site-guide');
const guidePanel = get('guide-panel');
const guideFocus = get('guide-focus');
const guideStepsForVisit = () => guideSteps.filter((_,index) => index !== 4 || get('events').querySelector('.event-disclosure'));
let guideIndex = 0;
let visitSteps = [];
let exampleDisclosure;
let guideReturn;
let guideTarget;

function placeGuide() {
  if (!guide.open || !guideTarget) return;
  const rect = guideTarget.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.clientHeight;
  const left = Math.max(5,rect.left-6);
  const right = Math.min(width-5,rect.right+6);
  const top = Math.max(5,rect.top-6);
  const bottom = Math.min(height-5,rect.bottom+6);
  guideFocus.hidden = bottom <= top || right <= left;
  guideFocus.style.left = left+'px';
  guideFocus.style.top = top+'px';
  guideFocus.style.width = Math.max(0,right-left)+'px';
  guideFocus.style.height = Math.max(0,bottom-top)+'px';

  const panelHeight = guidePanel.offsetHeight;
  const below = height-bottom-10;
  const above = top-10;
  const panelTop = below >= panelHeight+8 || below >= above
    ? Math.min(bottom+8,height-panelHeight-8)
    : Math.max(8,top-panelHeight-8);
  const idealLeft = (left+right-guidePanel.offsetWidth)/2;
  guidePanel.style.top = Math.max(8,panelTop)+'px';
  guidePanel.style.left = Math.max(8,Math.min(idealLeft,width-guidePanel.offsetWidth-8))+'px';
}
function restoreExample() {
  if (exampleDisclosure) exampleDisclosure.open = false;
  exampleDisclosure = null;
}
function renderGuide() {
  if (!guide.open) return;
  const name = localized('網站導覽','Site Guide');
  const [selector,title,description] = visitSteps[guideIndex];
  const last = guideIndex === visitSteps.length-1;
  get('guide-title').textContent = name;
  get('guide-close').setAttribute('aria-label',localized('關閉導覽','Close guide'));
  get('guide-progress').textContent = (guideIndex+1)+' / '+visitSteps.length;
  get('guide-step-title').textContent = localized(...title);
  get('guide-description').textContent = localized(...description);
  get('guide-back').textContent = localized('上一步','Back');
  get('guide-back').disabled = guideIndex === 0;
  get('guide-next').textContent = last ? localized('完成','Done') : localized('下一步','Next');

  restoreExample();
  if (selector === guideSteps[4][0]) {
    const first = get('events').querySelector('.event-disclosure');
    if (first && !first.open) {
      exampleDisclosure = first;
      first.open = true;
    }
    guideTarget = first?.querySelector('.event-actions [aria-pressed]');
  } else {
    guideTarget = selector === guideSteps[3][0]
      ? document.querySelector('#events .event-summary') || get('results-title')
      : document.querySelector(selector);
  }
  guideTarget?.scrollIntoView({block:'center',behavior:'instant'});
  placeGuide();
}
function openSiteGuide() {
  if (guide.open) return;
  guideReturn = {x:window.scrollX,y:window.scrollY,restoreRoute:get('browse').hidden};
  if (get('browse').hidden) {
    get('help').hidden = true;
    get('my-expos').hidden = true;
    get('browse').hidden = false;
    render();
  }
  visitSteps = guideStepsForVisit();
  guideIndex = 0;
  guide.showModal();
  renderGuide();
  localStorage.setItem('expo-spotlight-guide-seen','true');
}
guide.addEventListener('close',() => {
  restoreExample();
  guideTarget = null;
  if (guideReturn.restoreRoute) route();
  window.scrollTo({left:guideReturn.x,top:guideReturn.y,behavior:'instant'});
});
window.addEventListener('scroll',placeGuide,{passive:true});
window.addEventListener('resize',placeGuide);
get('guide-back').onclick = () => {
  guideIndex -= 1;
  renderGuide();
  if (guideIndex === 0) get('guide-next').focus();
};
get('guide-next').onclick = () => {
  if (guideIndex === visitSteps.length-1) {
    guide.close();
    return;
  }
  guideIndex += 1;
  renderGuide();
};
renderGuide();

const languageButton = get('language');
function updateLanguageButton() {
  languageButton.textContent = localized('English','繁體中文');
  languageButton.lang = localized('en','zh-Hant');
}
updateLanguageButton();
languageButton.onclick = () => {
  language = localized('en','zh-Hant');
  localStorage.setItem('expo-language',language);
  translateInterface();
  renderGuide();
  updateLanguageButton();
  updateTextSize();
  updateAudience();
  theme();
  locationOptions();
  route();
  showHelp?.();
};
function followBrowseAnchor() {
  const anchor = location.hash;
  if (anchor !== '#expo-search' && anchor !== '#filters') return;
  if (anchor === '#filters') filters.open = true;
  get(anchor.slice(1)).scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',() => {
  route();
  followBrowseAnchor();
});
document.querySelector('.footer-links').addEventListener('click',event => {
  const anchor = event.target.closest('a');
  if (anchor?.hash === location.hash) followBrowseAnchor();
});
route();
requestAnimationFrame(followBrowseAnchor);

function dates(type) {
  const today = taipei();
  if (type === '30') return [today,shift(today,29)];
  const weekday = new Date(today+'T12:00:00Z').getUTCDay();
  const saturday = shift(today,weekday === 0 ? -1 : 6-weekday);
  return [saturday,shift(saturday,1)];
}
function setDates(type) {
  const [start,end] = dates(type);
  form.elements.start.value = start;
  form.elements.end.value = end;
  form.elements.end.min = start;
  applyFilters();
}
form.querySelectorAll('[data-date]').forEach(button => button.onclick = () => setDates(button.dataset.date));
form.elements.start.onchange = () => {form.elements.end.min = form.elements.start.value;};
function locationOptions() {
  const {continent,country,city} = form.elements;
  const events = data || [];
  const continents = new Set(events.map(event => event.continent));
  fillLocation(continent,'所有洲別',continentOrder.filter(name => continents.has(name)));
  const countries = events.filter(event => event.continent === continent.value);
  fillLocation(country,continent.value ? '所有國家／地區' : '請先選洲別',locationNames(countries,'country'));
  const cities = countries.filter(event => event.country === country.value);
  fillLocation(city,country.value ? '所有城市' : '請先選國家／地區',locationNames(cities,'city'));
}
function locationNames(events, field) {
  return [...new Set(events.map(event => event[field]).filter(Boolean))].sort((a,b) => a.localeCompare(b,'zh-TW'));
}
function fillLocation(select, prompt, values) {
  const selected = select.value;
  const labels = values.map(t);
  if (select.options[0]?.text !== t(prompt) || [...select.options].slice(1).map(option => option.text).join('|') !== labels.join('|')) {
    select.replaceChildren(new Option(t(prompt),''),...values.map((value,i) => new Option(labels[i],value)));
    if (values.includes(selected)) select.value = selected;
  }
  select.disabled = values.length === 0;
}
function clearLocationChildren(field) {
  for (const child of locationFields.slice(locationFields.indexOf(field)+1)) form.elements[child].value = '';
  locationOptions();
}
form.addEventListener('change', event => {
  const all = event.target.dataset.selectAll;
  if (all) {
    for (const option of form.elements[all]) option.checked = event.target.checked;
  }
  if (locationFields.includes(event.target.name)) clearLocationChildren(event.target.name);
  applyFilters();
});
function updateSelectAll() {
  for (const control of form.querySelectorAll('[data-select-all]')) {
    const items = [...form.elements[control.dataset.selectAll]];
    const selected = items.filter(item => item.checked).length;
    control.checked = selected === items.length;
    control.indeterminate = selected > 0 && selected < items.length;
  }
}
function applyFilters() {
  updateSelectAll();
  if (!form.checkValidity()) return false;
  const next = new URLSearchParams([...new FormData(form)].filter(([,value]) => value));
  if (next.toString() !== active.toString()) {
    active = next;
    render();
  }
  return true;
}
function selectTopic(topic) {
  for (const field of form.elements.topic) field.checked = field.value === topic;
  return applyFilters();
}
function showExhibitionResults() {
  const title = get('results-title');
  title.focus({preventScroll:true});
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  get('exhibition-list').scrollIntoView({block:'start',behavior});
}
const audienceButtons = document.querySelectorAll('[data-audience]');
function updateAudience() {
  get('audience-context').hidden = !audience;
  get('audience-label').textContent = audience ? t(audience === 'exhibitor' ? '廠商參展' : '一般民眾參觀') : '';
  for (const button of audienceButtons) {
    button.setAttribute('aria-pressed',String(button.dataset.audience === audience));
  }
}
for (const button of audienceButtons) {
  button.onclick = () => {
    audience = button.dataset.audience;
    updateAudience();
    render();
    showExhibitionResults();
  };
}
get('change-audience').onclick = () => {
  const button = [...audienceButtons].find(option => option.dataset.audience === audience);
  button.focus({preventScroll:true});
  button.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
};
function matches(event, query) {
  const fields = [event.name,event.venue,event.city,event.country,event.continent,...event.topics];
  const searchable = [...fields,...fields.map(value => english[value] || value),englishEventNames[event.id]].join(' ').toLowerCase();
  const relatedCare = (careQueries.has(query) || /^(care (expo|show)|long[- ]term care( expo)?)$/.test(query)) && event.topics.includes('長照');
  if (query && !searchable.includes(query) && !relatedCare) return false;
  const topics = active.getAll('topic');
  if (locationFields.some(field => active.has(field) && active.get(field) !== event[field])) return false;
  if (topics.length && !topics.some(topic => event.topics.includes(topic))) return false;
  const from = [taipei(), event.start, active.get('start') || ''].sort().at(-1);
  const to = [event.end, active.get('end') || event.end].sort()[0];
  if (from > to) return false;
  const times = active.getAll('time');
  if (!times.length || times.length === Object.keys(periods).length) return true;
  for (let day = from; day <= to; day = shift(day,1)) {
    const hours = event.daily?.[day] || (day === event.end ? event.last || event.hours : event.hours);
    if (hours && times.some(time => hours[0] < periods[time][1] && hours[1] > periods[time][0])) return true;
  }
  return false;
}
function render() {
  updateSelectAll();
  if (!data) return;
  renderExpoOverview();
  const query = get('query').value.trim().toLowerCase();
  const events = data.filter(event => matches(event,query));
  get('results-title').textContent = t(query ? '搜尋結果' : '近期展覽');
  get('count').textContent = exhibitionCount(events.length);
  get('chips').replaceChildren(...[...active].map(([key,value]) => {
    const label = t(timeLabels[value] || value);
    const display = t({start:'起日 ',end:'迄日 '}[key] || '')+label;
    const button = el('button',display+' ×');
    button.setAttribute('aria-label',localized('移除 ','Remove ')+display);
    button.onclick = () => {
      active.delete(key,value);
      const field = form.elements[key];
      if (field instanceof RadioNodeList) [...field].find(input => input.value === value).checked = false;
      else field.value = '';
      if (key === 'start') form.elements.end.min = '';
      if (locationFields.includes(key)) {
        clearLocationChildren(key);
        for (const field of locationFields) {
          if (!form.elements[field].value) active.delete(field);
        }
      }
      render();
    };
    return button;
  }));
  const emptyMessage = '找不到符合條件的展覽。可以調整日期、地區或主題。';
  get('events').replaceChildren(...(events.length ? monthGroups(events) : [el('p',emptyMessage)]));
  showExhibitionPage(1);
  get('discover-expo').disabled = false;
}
const exhibitionsPerPage = 8;
let exhibitionPage = 1;
function showExhibitionPage(page, focusResults = false) {
  const results = get('events');
  const articles = results.querySelectorAll('.event');
  const pageCount = Math.max(1,Math.ceil(articles.length/exhibitionsPerPage));
  exhibitionPage = Math.max(1,Math.min(page,pageCount));
  const start = (exhibitionPage-1)*exhibitionsPerPage;
  articles.forEach((article,index) => {
    article.hidden = index < start || index >= start+exhibitionsPerPage;
  });
  for (const month of results.querySelectorAll('.event-month')) {
    month.hidden = !month.querySelector('.event:not([hidden])');
  }
  get('expo-pagination').hidden = pageCount === 1;
  get('expo-prev-page').disabled = exhibitionPage === 1;
  get('expo-next-page').disabled = exhibitionPage === pageCount;
  get('expo-page-status').textContent = localized(
    '第 '+exhibitionPage+' 頁，共 '+pageCount+' 頁',
    'Page '+exhibitionPage+' of '+pageCount
  );
  if (focusResults) get('results-title').focus();
}
get('expo-prev-page').onclick = () => showExhibitionPage(exhibitionPage-1,true);
get('expo-next-page').onclick = () => showExhibitionPage(exhibitionPage+1,true);
function renderExpoOverview() {
  const today = taipei();
  const current = data.filter(event => event.end >= today);
  const taiwanCount = current.filter(event => event.country === '台灣').length;
  get('expo-count-total').textContent = current.length;
  get('expo-count-taiwan').textContent = taiwanCount;
  get('expo-count-overseas').textContent = current.length-taiwanCount;
  get('expo-overview').hidden = false;
  const latest = data.map(event => event.checkedAt || event.checked).filter(Boolean).sort().at(-1);
  const display = latest?.includes('T')
    ? new Intl.DateTimeFormat(localized('zh-TW','en-GB'),{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Taipei'}).format(new Date(latest))+localized('（台灣時間）',' (Taipei time)')
    : latest;
  get('expo-updated').textContent = display ? localized('資料最後更新時間 ','Data last updated ')+display : '';
}
function monthGroups(events, myExpos = false) {
  const groups = new Map();
  for (const event of events) {
    const month = event.start.slice(0,7);
    if (!groups.has(month)) groups.set(month,[]);
    groups.get(month).push(event);
  }
  return [...groups].map(([month,items]) => {
    const section = el('section',null,'event-month');
    const heading = el(myExpos ? 'h2' : 'h3',monthName(month),'month-heading');
    const grid = el('div',null,'event-grid');
    grid.append(...items.map(event => card(event,myExpos)));
    section.append(heading,grid);
    return section;
  });
}
function renderMyExpos() {
  if (!data) return;
  const events = data.filter(event => saved.has(event.id));
  get('my-expos-count').textContent = localized('已標記 '+exhibitionCount(events.length),exhibitionCount(events.length)+' saved');
  get('show-calendar').setAttribute('aria-pressed',String(savedView === 'calendar'));
  get('show-saved-list').setAttribute('aria-pressed',String(savedView === 'list'));
  get('site-calendar').hidden = savedView !== 'calendar';
  if (savedView === 'calendar') {
    const today = taipei();
    const upcoming = events.find(event => event.end >= today);
    calendarMonth ||= (upcoming && upcoming.start > today ? upcoming.start : today).slice(0,7);
    renderCalendar(events);
    return;
  }
  const list = get('my-expos-list');
  if (events.length) {
    list.replaceChildren(...monthGroups(events,true));
  } else {
    const link = el('a','瀏覽展覽');
    link.href = '#';
    list.replaceChildren(el('p','你還沒有標記展覽。在展覽下方點「想參加」，就會出現在這裡。'),link);
  }
}
function monthName(month) {
  const [year,number] = month.split('-');
  return localized(year+' 年 '+Number(number)+' 月',new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z')));
}
function exhibitionCount(count) {
  return localized(count+' 場展覽',count+(count === 1 ? ' exhibition' : ' exhibitions'));
}
function moveMonth(delta) {
  const month = new Date((calendarMonth || taipei().slice(0,7))+'-01T12:00:00Z');
  month.setUTCMonth(month.getUTCMonth()+delta);
  showMonth(month.toISOString().slice(0,7));
}
function showMonth(month) {
  calendarMonth = month;
  selectedDay = undefined;
  renderMyExpos();
}
function renderCalendar(events) {
  const first = calendarMonth+'-01';
  const last = shift(calendarMonth+'-28',4).slice(0,7)+'-01';
  const monthEvents = events.filter(event => event.start < last && event.end >= first);
  get('calendar-month').textContent = monthName(calendarMonth);
  const cells = [];
  const weekday = new Date(first+'T12:00:00Z').getUTCDay();
  const today = taipei();
  for (let i = 0; i < weekday; i++) cells.push(el('span',null,'calendar-blank'));
  for (let day = first; day < last; day = shift(day,1)) {
    const daily = monthEvents.filter(event => event.start <= day && event.end >= day);
    const cell = el('button',null,'calendar-day');
    cell.type = 'button';
    cell.dataset.day = day;
    cell.setAttribute('aria-label',dateLabel(day)+localized('，',', ')+exhibitionCount(daily.length));
    cell.setAttribute('aria-pressed',String(day === selectedDay));
    if (day === today) cell.setAttribute('aria-current','date');
    cell.append(el('span',String(Number(day.slice(-2))),'calendar-date-number'));
    if (daily.length) {
      cell.classList.add('has-events');
      const short = eventName(daily[0])+(daily.length > 1 ? localized(' 等 '+daily.length+' 場',' +'+(daily.length-1)) : '');
      cell.append(el('span',short,'calendar-event-name'),el('span',String(daily.length),'calendar-event-count'));
    }
    cell.onclick = () => {
      selectedDay = selectedDay === day ? undefined : day;
      renderCalendar(events);
      get('calendar-days').querySelector('[data-day="'+day+'"]').focus({preventScroll:true});
    };
    cells.push(cell);
  }
  while (cells.length % 7) cells.push(el('span',null,'calendar-blank'));
  get('calendar-days').replaceChildren(...cells);
  const visible = selectedDay
    ? monthEvents.filter(event => event.start <= selectedDay && event.end >= selectedDay)
    : monthEvents;
  const list = get('my-expos-list');
  const heading = el('h2',selectedDay ? localized(dateLabel(selectedDay)+'的展覽','Exhibitions on '+dateLabel(selectedDay)) : '本月展覽');
  const month = el('section',null,'event-month');
  const grid = el('div',null,'event-grid');
  grid.append(...visible.map(event => card(event,true)));
  month.append(heading,grid);
  if (visible.length) list.replaceChildren(month);
  else {
    const message = events.length
      ? (selectedDay ? '這一天沒有已標記的展覽。' : '這個月沒有已標記的展覽。')
      : '你還沒有標記展覽。在展覽下方點「想參加」，展期就會顯示在月曆上。';
    list.replaceChildren(heading,el('p',message));
    if (!events.length) {
      const link = el('a','瀏覽展覽');
      link.href = '#';
      list.append(link);
    }
  }
}
get('show-calendar').onclick = () => { savedView = 'calendar';renderMyExpos(); };
get('show-saved-list').onclick = () => { savedView = 'list';renderMyExpos(); };
get('prev-month').onclick = () => moveMonth(-1);
get('next-month').onclick = () => moveMonth(1);
get('current-month').onclick = () => showMonth(taipei().slice(0,7));
window.addEventListener('storage', event => {
  if (event.key !== 'expo-saved') return;
  saved.clear();
  for (const id of JSON.parse(event.newValue || '[]')) saved.add(id);
  if (location.hash === '#my-expos') renderMyExpos();
  else if (location.hash !== '#help') render();
});
function calendarText(value) {
  return value.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([;,])/g,'\\$1');
}
function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  let size = 0;
  let result = '';
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (size + bytes > 75) {result += '\r\n ';size = 1;}
    result += character;
    size += bytes;
  }
  return result;
}
function calendarFile(event, reminder) {
  const date = day => day.replace(/-/g,'');
  const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Expo Index//Exhibitions//ZH','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:'+event.id+'-'+event.start+'@care-expo-index.hxw960301.chatgpt.site','DTSTAMP:'+stamp,
    'DTSTART;VALUE=DATE:'+date(event.start),'DTEND;VALUE=DATE:'+date(shift(event.end,1)),
    'SUMMARY:'+calendarText(eventName(event)),
    'LOCATION:'+calendarText([event.country,event.city,event.venue].filter(Boolean).map(t).join(' · ')),
    'DESCRIPTION:'+calendarText(localized('展覽官網：','Exhibition website: ')+event.url),
    'URL:'+event.url,
    ...(reminder ? ['BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-P'+reminder+'D','DESCRIPTION:'+calendarText(eventName(event)),'END:VALARM'] : []),
    'END:VEVENT','END:VCALENDAR',''
  ].map(foldCalendarLine).join('\r\n');
}
function eventActions(event, myExpos, link) {
  const actions = el('div',null,'event-actions');
  const mark = el('button');
  mark.type = 'button';
  function showMark() {
    mark.setAttribute('aria-pressed',String(saved.has(event.id)));
    mark.textContent = t(saved.has(event.id) ? '已標記想參加' : '想參加');
  }
  showMark();
  mark.onclick = () => {
    if (saved.has(event.id)) {
      saved.delete(event.id);
      if (tripStamps.delete(event.id)) localStorage.setItem('expo-trip-stamps',JSON.stringify([...tripStamps]));
    }
    else saved.add(event.id);
    localStorage.setItem('expo-saved',JSON.stringify([...saved]));
    showMark();
    if (myExpos) {
      renderMyExpos();
      get('my-expos-title').focus({preventScroll:true});
    }
  };
  const calendar = el('button','匯出到個人行事曆');
  calendar.type = 'button';
  calendar.setAttribute('aria-expanded','false');
  const panelId = (myExpos ? 'my-calendar-' : 'calendar-')+event.id;
  calendar.setAttribute('aria-controls',panelId);
  const panel = el('div',null,'calendar-options');
  panel.id = panelId;
  panel.hidden = true;
  const controls = el('div',null,'calendar-controls');
  const label = el('label',t('提醒')+' ');
  const reminder = el('select');
  reminder.append(new Option(t('展前 7 天'),'7',true,true),new Option(t('展前 3 天'),'3'),new Option(t('展前 1 天'),'1'),new Option(t('不提醒'),''));
  label.append(reminder);
  const download = el('button','下載 .ics','primary');
  download.type = 'button';
  download.onclick = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(event,reminder.value)],{type:'text/calendar;charset=utf-8'}));
    const link = el('a');
    link.href = url;
    link.download = event.id+'.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  };
  calendar.onclick = () => {
    panel.hidden = !panel.hidden;
    calendar.setAttribute('aria-expanded',String(!panel.hidden));
  };
  controls.append(label,download);
  panel.append(controls,el('p','下載後匯入行事曆。提醒由行事曆 App 發送，部分 App 需要再確認通知設定。'));
  actions.append(mark,calendar,link);
  return [actions,panel];
}
function dateLabel(date, previous) {
  const [year,month,day] = date.split('-');
  const instant = new Date(date+'T12:00:00Z');
  if (language === 'en') {
    const includeYear = previous && previous.slice(0,4) !== year;
    return new Intl.DateTimeFormat('en',{weekday:'short',month:'short',day:'numeric',...(includeYear ? {year:'numeric'} : {}),timeZone:'UTC'}).format(instant);
  }
  const weekday = '日一二三四五六'[instant.getUTCDay()];
  const showYear = previous && previous.slice(0,4) !== year;
  return (showYear ? year+' 年 ' : '')+
    (!previous || previous.slice(0,7) !== date.slice(0,7) ? Number(month)+' 月 ' : '')+
    Number(day)+' 日（'+weekday+'）';
}
function card(event, myExpos = false) {
  const article = el('article',null,'event');
  const cover = el('div',null,'event-cover');
  cover.setAttribute('aria-hidden','true');
  cover.hidden = !event.image;
  if (event.image) {
    const image = el('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.onload = () => { cover.classList.add('has-image'); };
    image.onerror = () => { cover.hidden = true; };
    image.src = event.image;
    cover.append(image);
  }
  const body = el('div',null,'event-body');
  const range = dateLabel(event.start)+(event.start === event.end ? '' : localized('至 ',' – ')+dateLabel(event.end,event.start));
  const hours = event.hours ? event.hours.join('–')+(event.last ? localized('（末日 '+event.last.join('–')+'）',' (last day: '+event.last.join('–')+')'):'') : '開放時間待公布';
  const location = [event.country,event.city].filter(Boolean).map(t).join(localized('・',' · '))+(event.venue ? localized('｜',' | ')+t(event.venue) : '');
  const disclosure = el('details',null,'event-disclosure');
  disclosure.dataset.expoId = event.id;
  const summary = el('summary',null,'event-summary');
  const title = el('span',null,'event-summary-main');
  title.append(el('strong',eventName(event),'event-title'),el('span',location,'event-location'));
  if (event.topics.length) {
    const topics = el('span',null,'event-summary-topics');
    for (const topic of event.topics) topics.append(el('span',topic,'event-summary-topic'));
    title.append(topics);
  }
  if (event.checkMode === 'manual') title.append(el('small',localized('人工核對','Manually checked'),'event-checked'));
  summary.append(title,el('span',range,'date'));
  if (myExpos && tripStamps.has(event.id)) title.append(el('span','✈ 旅行印章','trip-stamp'));
  body.append(cover,el('p',hours));
  const tags = el('div',null,'tags');
  for (const topic of event.topics) {
    const tag = el(myExpos ? 'span' : 'button',topic,'tag');
    if (!myExpos) {
      tag.type = 'button';
      tag.setAttribute('aria-label',localized('依'+topic+'篩選展覽','Filter by '+t(topic)));
      tag.onclick = () => {
        if (selectTopic(topic)) get('results-title').focus();
      };
    }
    tags.append(tag);
  }
  body.append(tags);
  const overview = el('section',null,'event-overview');
  const descriptions = exhibitionOverviews[event.id];
  const description = descriptions
    ? localized(...descriptions)
    : t('主題：')+event.topics.map(t).join(localized('、',', '));
  overview.append(el('strong','展覽簡介'),el('p',description));
  body.append(overview);
  const direct = entryLinks[event.id]?.[audience];
  const link = el('a',direct ? (audience === 'exhibitor' ? '參展申請／洽詢 ↗' : '查看官方參觀資訊 ↗') : event.announcement ? '查看官方公告 ↗':'前往展覽官網 ↗');
  link.href = direct || event.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  body.append(...eventActions(event,myExpos,link));
  if (audience && !direct) body.append(el('small',audience === 'exhibitor' ? '目前沒有獨立的參展報名連結。' : '目前沒有獨立的參觀連結。','entry-note'));
  if (event.checked) body.append(el('small',localized('最後查核 ','Last checked ')+event.checked,'event-checked'));
  disclosure.append(summary,body);
  article.append(disclosure);
  return article;
}
form.onsubmit = event => {
  event.preventDefault();
  if (!applyFilters()) return;
  if (!wide.matches) {
    filters.open = false;
    get('results-title').focus({preventScroll:true});
  }
};
form.onreset = () => setTimeout(() => {
  form.elements.end.min = '';
  active = new URLSearchParams();
  locationOptions();
  render();
},0);
get('query').oninput = render;
const trip = get('expo-trip');
const boarding = get('trip-boarding');
const tripRoute = [...get('trip-route').children];
let tripIndex = 0;
let tripDestination;
let lastTripId;

function tripLink(label, href) {
  const link = el('a',label);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}
function renderTrip() {
  const {event,row} = tripDestination;
  const stop = get('trip-stop');
  get('trip-flight').dataset.stop = tripIndex;
  tripRoute.forEach((item,index) => {
    const button = item.firstElementChild;
    if (index === tripIndex) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  });
  get('trip-title').textContent = eventName(event);
  get('trip-save').disabled = saved.has(event.id) && tripStamps.has(event.id);
  get('trip-save').textContent = t(get('trip-save').disabled ? '已收藏・取得旅行印章' : '收藏這一站');
  if (tripIndex === 0) {
    stop.replaceChildren(el('p',row.querySelector('.event-location').textContent,'trip-location'),el('p',row.querySelector('.date').textContent));
  } else if (tripIndex === 1) {
    const overview = row.querySelector('.event-overview p').textContent;
    stop.replaceChildren(el('p',overview));
  } else {
    const mapQuery = [event.venue,event.city,event.country].filter(Boolean).map(value => english[value] || value).join(', ');
    const links = el('div',null,'trip-links');
    links.append(
      tripLink('在地圖上查看 ↗','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapQuery)),
      tripLink(entryLinks[event.id]?.visitor ? '查看官方參觀資訊 ↗' : '前往展覽官網 ↗',entryLinks[event.id]?.visitor || event.url)
    );
    stop.replaceChildren();
    if (event.hours) stop.append(el('p',localized('開放時段 ','Opening hours ')+row.querySelector('.event-body > p').textContent));
    stop.append(el('p',localized('出發前，請到官網確認入場方式與最新場館資訊。','Before you go, check the organizer’s website for entry requirements and venue details.')),links);
  }
}
tripRoute.forEach((item,index) => {
  item.firstElementChild.onclick = () => {
    tripIndex = index;
    renderTrip();
  };
});
get('trip-save').onclick = () => {
  const {event,row} = tripDestination;
  if (!saved.has(event.id)) row.querySelector('.event-actions button[aria-pressed]').click();
  tripStamps.add(event.id);
  localStorage.setItem('expo-trip-stamps',JSON.stringify([...tripStamps]));
  renderTrip();
  get('trip-details').focus();
};
get('trip-details').onclick = () => {
  const {row} = tripDestination;
  trip.close();
  const index = [...get('events').querySelectorAll('.event')].indexOf(row.closest('.event'));
  if (index < 0) return;
  showExhibitionPage(Math.floor(index/exhibitionsPerPage)+1);
  row.classList.add('discovered-expo');
  row.open = true;
  const summary = row.querySelector('summary');
  summary.focus({preventScroll:true});
  summary.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
};
get('discover-expo').onclick = () => {
  if (document.querySelector('.page-flight')) return;
  get('trip-boarding-status').textContent = '';
  boarding.showModal();
};
boarding.querySelectorAll('[data-destination]').forEach(button => {
  button.onclick = () => startTrip(button.dataset.destination);
});
async function startTrip(destination) {
  if (document.querySelector('.page-flight')) return;
  const results = get('events');
  const rows = [...results.querySelectorAll('.event-disclosure')].filter(row => {
    const event = data.find(event => event.id === row.dataset.expoId);
    return destination === 'any' || (event.country === '台灣' ? destination === 'taiwan' : destination === 'overseas');
  });
  if (!rows.length) {
    get('trip-boarding-status').textContent = t('目前沒有符合條件的展覽，試試調整搜尋或篩選。');
    return;
  }
  const choices = rows.length > 1 ? rows.filter(row => row.dataset.expoId !== lastTripId) : rows;
  const row = choices[Math.floor(Math.random()*choices.length)];
  const event = data.find(event => event.id === row.dataset.expoId);
  boarding.close();
  results.querySelector('.discovered-expo')?.classList.remove('discovered-expo');
  lastTripId = event.id;
  tripDestination = {event,row};
  tripIndex = 0;
  const cover = get('trip-cover');
  cover.hidden = !event.image;
  cover.onerror = () => {cover.hidden = true;};
  if (event.image) cover.src = event.image;
  else cover.removeAttribute('src');
  renderTrip();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const button = get('discover-expo').getBoundingClientRect();
    const aircraft = el('span',null,'page-flight count-icon count-icon-plane');
    aircraft.setAttribute('aria-hidden','true');
    aircraft.style.left = button.left+button.width/2+'px';
    aircraft.style.top = button.top+button.height/2+'px';
    document.body.append(aircraft);
    const takeoff = aircraft.animate([
      {left:aircraft.style.left,top:aircraft.style.top,transform:'translate(-50%,-50%) rotate(12deg) scale(.45)',opacity:0,offset:0},
      {left:'24vw',top:'66vh',transform:'translate(-50%,-50%) rotate(-10deg) scale(.85)',opacity:1,offset:.3},
      {left:'64vw',top:'21vh',transform:'translate(-50%,-50%) rotate(-18deg) scale(1.15)',opacity:1,offset:.72},
      {left:'108vw',top:'11vh',transform:'translate(-50%,-50%) rotate(-4deg) scale(.75)',opacity:0,offset:1}
    ],{duration:1150,easing:'ease-in-out'});
    try { await takeoff.finished; } finally { aircraft.remove(); }
  }
  if (get('browse').hidden || !row.isConnected) return;
  trip.showModal();
}
get('expo-search').onsubmit = event => {
  event.preventDefault();
  render();
  get('results-title').focus({preventScroll:true});
  get('results-title').scrollIntoView({block:'nearest'});
};
async function load(path) {
  const response = await fetch(path,{cache:'no-cache'});
  if (!response.ok) throw new Error(path);
  return response.json();
}
load('events.json').then(events => {
  data = events.sort((a,b) => a.start.localeCompare(b.start));
  locationOptions();
  render();
  if (location.hash === '#my-expos') renderMyExpos();
}).catch(() => {
  const message = '暫時無法載入展覽。請重新整理頁面。';
  get('events').textContent = t(message);
  get('my-expos-list').textContent = t(message);
}).finally(() => {
  if (!localStorage.getItem('expo-spotlight-guide-seen')) openSiteGuide();
});
load('help.json').then(help => {
  if (help.notice) {get('help-notice').textContent = help.notice;get('help-notice').hidden = false;}
  showHelp = () => {
    const query = get('help-query').value.trim().toLowerCase();
    const cards = help.groups.flatMap(([name,items]) => {
      const matches = items.filter(([question,answer]) => [name,question,answer,t(name),t(question),t(answer)].join(' ').toLowerCase().includes(query));
      if (!matches.length) return [];
      const card = el('section',null,'help-card');
      card.append(el('h2',name));
      for (const [question,answer,shortcut] of matches) {
        const detail = el('details');
        detail.open = Boolean(query);
        detail.append(el('summary',question),el('p',answer));
        if (shortcut) {
          const link = el('a','查看本週末台灣展覽');
          link.href = '#';
          link.onclick = () => {
            for (const input of form.querySelectorAll('input[type=checkbox]')) input.checked = false;
            form.elements.continent.value = '亞洲';
            clearLocationChildren('continent');
            form.elements.country.value = '台灣';
            clearLocationChildren('country');
            get('query').value = '';
            setDates(shortcut);
            form.requestSubmit();
          };
          detail.append(link);
        }
        card.append(detail);
      }
      return [card];
    });
    const content = get('help-content');
    content.className = 'help-grid';
    content.replaceChildren(...(cards.length ? cards : [el('p','找不到相關說明，試試其他關鍵字。')]));
  };
  get('help-query').oninput = showHelp;
  showHelp();
}).catch(() => {get('help-content').textContent = t('暫時無法載入說明。');});
