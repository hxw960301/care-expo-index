import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const file = new URL('../dist/events.json', import.meta.url);
const months = 'January February March April May June July August September October November December'.split(' ');
const iso = (year, month, day) => {
  const date = [year,month,day].map((part,i) => String(part).padStart(i ? 2 : 4,'0')).join('-');
  if (new Date(date+'T00:00:00Z').toISOString().slice(0,10) !== date) throw new Error('Invalid date');
  return date;
};
const textOf = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&ndash;|&#8211;/gi,'–').replace(/\s+/g,' ');
const clock = (hour, minute, meridiem) => String((Number(hour)%12)+(meridiem.toLowerCase()==='p'?12:0)).padStart(2,'0')+':'+minute;
const whxCalendar = 'https://www.worldhealthexpo.com/events/events/';
const atsaCalendar = 'https://atsa.org.au/';
const calendarTitles = {
  'whx-dubai':'World Health Expo Dubai',
  'whx-tech':'WHX Tech',
  'whx-jakarta':'WHX Jakarta',
  'whx-lagos':'WHX Lagos',
  'whx-miami':'WHX Miami',
  'whx-osaka':'WHX Osaka',
  'whx-kuala-lumpur':'WHX Kuala Lumpur',
  'whx-nairobi':'WHX Nairobi',
  'whx-johannesburg':'WHX Johannesburg'
};
const atsaCities = {'atsa-hobart':'Hobart','atsa-perth':'Perth','atsa-melbourne':'Melbourne'};
const monthNumber = month => {
  const number = months.indexOf(month)+1;
  if (!number) throw new Error('Missing official month');
  return number;
};
export function calendarDates(text, event) {
  const title = calendarTitles[event.id];
  if (title) {
    const match = text.match(new RegExp(title+'\\s+(\\d{1,2})(?:\\s+([A-Z][a-z]+))?\\s*[-–]\\s*(\\d{1,2})\\s+([A-Z][a-z]+)\\s+(20\\d\\d)'));
    if (!match) throw new Error('Missing official calendar dates');
    return {start:iso(match[5],monthNumber(match[2]||match[4]),match[1]),end:iso(match[5],monthNumber(match[4]),match[3])};
  }
  const match = text.match(new RegExp(atsaCities[event.id]+'\\s*[-–]\\s*(\\d{1,2})(?:\\s*[-–]\\s*(\\d{1,2}))?\\s+([A-Z][a-z]+)\\s+(20\\d\\d)'));
  if (!match) throw new Error('Missing official calendar dates');
  return {start:iso(match[4],monthNumber(match[3]),match[1]),end:iso(match[4],monthNumber(match[3]),match[2]||match[1])};
}

export const adapters = {
  'care-japan'(text) {
    const date = text.match(/会\s*期\s*(20\d\d)年\s*(\d{1,2})月\s*(\d{1,2})日[^・]*・\s*(?:\d{1,2}月)?\d{1,2}日[^・]*・\s*(?:(\d{1,2})月)?(\d{1,2})日/);
    const hours = text.match(/時\s*間\s*(\d{2}:\d{2})\s*[～〜–-]\s*(\d{2}:\d{2})/);
    if (!date || !hours || !text.includes('東京ビッグサイト 西ホール')) throw new Error('Missing official date, venue or hours');
    return {start:iso(date[1],date[2],date[3]),end:iso(date[1],date[4]||date[2],date[5]),hours:hours.slice(1)};
  },
  'smart-kaohsiung'(text) {
    const date = text.match(/展出日期\s*[:：]\s*(20\d\d)年\s*(\d{1,2})月\s*(\d{1,2})日\s*[（(][^）)]*[）)]\s*至\s*(\d{1,2})月\s*(\d{1,2})日/);
    if (!date || !text.includes('高雄展覽館')) throw new Error('Missing official date or venue');
    return {start:iso(date[1],date[2],date[3]),end:iso(date[1],date[4],date[5])};
  },
  'medical-thailand'(text) {
    const date = text.match(/Event Date\s+(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Z][a-z]+)\s+(20\d\d)/);
    const hours = [...text.matchAll(/(\d{1,2})[.:](\d{2})\s*([ap])m\s*[-–]\s*(\d{1,2})[.:](\d{2})\s*([ap])m/gi)];
    if (!date || !months.includes(date[3]) || hours.length < 2 || !text.includes('BITEC')) throw new Error('Missing official date, venue or hours');
    const month = months.indexOf(date[3])+1;
    const range = match => [clock(...match.slice(1,4)),clock(...match.slice(4,7))];
    return {start:iso(date[4],month,date[1]),end:iso(date[4],month,date[2]),hours:range(hours[0]),last:range(hours[1])};
  },
  'care-birmingham'(text) {
    const date = text.match(/taking place on\s+\w+\s+(\d{1,2})\s+([A-Z][a-z]+)\s+and\s+\w+\s+(\d{1,2})\s+([A-Z][a-z]+)\s+(20\d\d)\s+at NEC Birmingham/);
    const hours = [...text.matchAll(/:\s*(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})/g)];
    if (!date || !months.includes(date[2]) || !months.includes(date[4]) || hours.length < 2) throw new Error('Missing official date, venue or hours');
    return {start:iso(date[5],months.indexOf(date[2])+1,date[1]),end:iso(date[5],months.indexOf(date[4])+1,date[3]),hours:hours[0].slice(1),last:hours[1].slice(1)};
  },
  atlife(text, event) {
    const date = text.match(/日期\s*[：:]\s*(20\d\d)\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*[（(][^）)]*[）)]\s*[-–~～]\s*(?:(20\d\d)\s*\/\s*)?(\d{1,2})\s*\/\s*(\d{1,2})/);
    const hours = text.match(/時間\s*[：:]\s*(\d{1,2}):(\d{2})\s*([AP])M\s*[~～–-]\s*(\d{1,2}):(\d{2})\s*([AP])M/i);
    const last = text.match(/最終日展至\s*(\d{1,2}:\d{2})/);
    const venue = text.match(/展覽地點\s+([^\s]+)\s+地址/);
    if (!date || !hours || !venue || !last) throw new Error('Missing official date, venue or hours');
    const open = clock(...hours.slice(1,4));
    return {start:iso(date[1],date[2],date[3]),end:iso(date[4]||date[1],date[5],date[6]),venue:venue[1].includes('南港展覽館一館1樓') ? '南港展覽館一館 1 樓':venue[1],hours:[open,clock(...hours.slice(4,7))],last:[open,last[1].padStart(5,'0')],name:event.name.replace(/20\d\d/,date[1])};
  },
  rehacare(text, event) {
    const date = text.match(/Date\s+(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Z][a-z]+)\s+(20\d\d)/);
    const times = [...text.matchAll(/(\d{1,2}):(\d{2})\s*([ap])\.?m\.?\s*[-–]\s*(\d{1,2}):(\d{2})\s*([ap])\.?m\.?/gi)];
    if (!date || !months.includes(date[3]) || times.length < 2 || !/Fair ground Düsseldorf/i.test(text)) throw new Error('Missing official date, venue or hours');
    const month = months.indexOf(date[3])+1;
    const range = match => [clock(...match.slice(1,4)),clock(...match.slice(4,7))];
    return {start:iso(date[4],month,date[1]),end:iso(date[4],month,date[2]),hours:range(times[0]),last:range(times[1]),name:event.name.replace(/20\d\d/,date[4])};
  },
  himss(text, event) {
    const range = text.match(/Conference\s*&(?:amp;)?\s*Exhibition:\s*\w+,\s*([A-Z][a-z]+)\s+(\d{1,2})\s*[-–]\s*\w+,\s*([A-Z][a-z]+)\s+(\d{1,2})/);
    const year = text.match(/(20\d\d)\s*\|\s*McCormick Place/);
    if (!range || !year || !months.includes(range[1]) || !months.includes(range[3])) throw new Error('Missing official exhibition dates or venue');
    return {start:iso(year[1],months.indexOf(range[1])+1,range[2]),end:iso(year[1],months.indexOf(range[3])+1,range[4])};
  }
};
export const checkMode = id => Object.hasOwn(adapters,id) || Object.hasOwn(calendarTitles,id) || Object.hasOwn(atsaCities,id) ? 'auto' : 'manual';

async function sync() {
  const events = JSON.parse(await readFile(file,'utf8'));
  const now = new Date();
  const checked = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'}).format(now);
  const sources = new Map();
  async function sourceText(url) {
    if (!sources.has(url)) sources.set(url,(async () => {
      const response = await fetch(url,{signal:AbortSignal.timeout(30000)});
      if (!response.ok) throw new Error('HTTP '+response.status);
      return textOf(await response.text());
    })());
    return sources.get(url);
  }
  const refreshable = events.filter(event => checkMode(event.id) === 'auto');
  const results = await Promise.allSettled(refreshable.map(async event => {
    const calendar = calendarTitles[event.id] ? whxCalendar : atsaCities[event.id] ? atsaCalendar : null;
    const values = (calendar ? calendarDates : adapters[event.id])(await sourceText(calendar || event.url),event);
    if (values.start > values.end || values.hours?.[0] >= values.hours?.[1] || values.last?.[0] >= values.last?.[1]) throw new Error('Invalid date or hours');
    return {...event,...values,checked,checkedAt:now.toISOString()};
  }));
  const updates = new Map();
  results.forEach((result,i) => {
    if (result.status === 'fulfilled') updates.set(result.value.id,result.value);
    else console.warn(refreshable[i].id+': '+result.reason.message);
  });
  if (!updates.size) throw new Error('All sources failed; preserved previous data.');
  const updated = events.map(event => ({...(updates.get(event.id)||event),checkMode:checkMode(event.id)}));
  await writeFile(file,JSON.stringify(updated,null,2)+'\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await sync();
