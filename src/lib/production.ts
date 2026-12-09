export const fields = {
  location: 'Location',
  due: 'Due date',
  number: 'Job number',
  job: 'Job name',
  customer: 'Customer name',
};

export type Field = keyof typeof fields;
export type Mapping = Record<Field, number>;
export type Csv = { headers: string[]; rows: string[][] };
export type Job = { id: number; number: string; name: string; customer: string; due: string; date: number | null };
export const shopNames = { CC: 'Coal City', M: 'Morris', O: 'Ottawa', P: 'Plainfield', unassigned: 'No shop assigned' } as const;
export type Shop = keyof typeof shopNames;
export const shopOrder = Object.keys(shopNames) as Shop[];
export type LocationGroup = { key: string; name: string; shop: Shop; jobs: Job[] };

export function parseCsv(source: string): Csv {
  const text = source.replace(/^\uFEFF/, '').trimStart();
  const firstRecord = text.match(/^(?:"(?:[^"]|"")*"|[^"\r\n])*/)?.[0] ?? '';
  const outsideQuotes = firstRecord.replace(/"(?:[^"]|"")*"/g, '');
  const counts = [',', ';', '\t'].map(delimiter => ({ delimiter, count: outsideQuotes.split(delimiter).length }));
  const { delimiter } = counts.sort((a, b) => b.count - a.count)[0];
  const records: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  let closed = false;
  const finishValue = () => { row.push(value.trim()); value = ''; closed = false; };
  const finishRow = () => {
    finishValue();
    if (row.some(Boolean)) records.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
    } else if (char === delimiter) finishValue();
    else if (char === '\n' || char === '\r') {
      finishRow();
      if (char === '\r' && text[i + 1] === '\n') i++;
    } else if (char === '"' && !value.trim() && !closed) { value = ''; quoted = true; }
    else if (closed && !/\s/.test(char)) throw new Error('A quoted field contains unexpected text. Re-export the file as a CSV and try again.');
    else if (!closed) value += char;
  }
  if (quoted) throw new Error('A quoted field is missing its closing quote. Re-export the file as a CSV and try again.');
  finishRow();
  const [headers, ...rows] = records;
  if (!headers || headers.length < 2) throw new Error('We couldn’t find a CSV header row. Make sure the first row contains your column names.');
  if (!rows.length) throw new Error('This CSV has column headers but no job rows.');
  if (rows.some(record => record.length > headers.length)) throw new Error('Some rows have more fields than the header. Make sure values containing commas are in quotes.');
  return { headers, rows };
}

const aliases: Record<Field, string[]> = {
  location: ['location', 'productionlocation', 'currentlocation', 'joblocation', 'worklocation', 'department', 'workcenter', 'workcentre', 'station'],
  due: ['wanteddate', 'duedate', 'due', 'jobduedate', 'productionduedate', 'deliverydate', 'daterequired', 'deadline', 'datedue', 'promiseddate', 'requireddate'],
  number: ['documentno', 'documentnumber', 'jobnumber', 'jobno'],
  job: ['documenttitle', 'jobname', 'jobtitle', 'jobdescription', 'job', 'projectname', 'ordername', 'title', 'description'],
  customer: ['account', 'customername', 'customer', 'clientname', 'client', 'companyname', 'company', 'accountname'],
};

export function matchHeaders(headers: string[]): Mapping {
  const normalized = headers.map(header => header.toLowerCase().replace(/[^a-z0-9]/g, ''));
  return Object.fromEntries((Object.keys(fields) as Field[]).map(field => [field,
    aliases[field].map(alias => normalized.indexOf(alias)).find(index => index >= 0) ?? -1,
  ])) as Mapping;
}

export function validMapping({ number, ...required }: Mapping) {
  const columns = Object.values(required);
  if (columns.some(index => index < 0)) return false;
  if (number >= 0) columns.push(number);
  return new Set(columns).size === columns.length;
}

function dateKey(value: string): number | null {
  const iso = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:$|[T\s])/);
  const us = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})(?:$|\s)/);
  if (iso || us) {
    const [year, month, day] = iso ? iso.slice(1).map(Number) : [Number(us![3]), Number(us![1]), Number(us![2])];
    const fullYear = !iso && us![3].length === 2 ? year + (year >= 70 ? 1900 : 2000) : year;
    const time = Date.UTC(fullYear, month - 1, day);
    const parsed = new Date(time);
    return parsed.getUTCFullYear() === fullYear && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day ? time : null;
  }
  const parsed = /[a-z]{3}/i.test(value) && /\d{4}/.test(value) ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

const collator = new Intl.Collator('en-US', { numeric: true, sensitivity: 'base' });
const dueFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const yearFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export function displayDue(job: Job) {
  if (job.date === null) return job.due;
  return (new Date(job.date).getUTCFullYear() === new Date().getFullYear() ? dueFormat : yearFormat).format(job.date);
}

export function organizeJobs(csv: Csv, mapping: Mapping) {
  const groups = new Map<string, LocationGroup>();
  let excluded = 0;
  csv.rows.forEach((row, id) => {
    const location = (row[mapping.location] ?? '').replace(/\s+/g, ' ').trim();
    const key = location.toLowerCase();
    if (/done\s+bill/i.test(location) || key === 'todd c') { excluded++; return; }
    const prefix = location.match(/^(CC|M|O|P)\s*[-–—]\s*/i)?.[1].toUpperCase() as Exclude<Shop, 'unassigned'> | undefined;
    const shop = key === 'laser engraving' ? 'M' : prefix ?? 'unassigned';
    const group = groups.get(key) ?? { key, name: location || 'Unassigned', shop, jobs: [] };
    const due = row[mapping.due] ?? '';
    group.jobs.push({
      id,
      number: row[mapping.number] ?? '',
      name: row[mapping.job] || 'Untitled job',
      customer: row[mapping.customer] ?? '',
      due,
      date: dateKey(due),
    });
    groups.set(key, group);
  });
  return {
    excluded,
    groups: [...groups.values()]
      .sort((a, b) => shopOrder.indexOf(a.shop) - shopOrder.indexOf(b.shop) || Number(!a.key) - Number(!b.key) || collator.compare(a.name, b.name))
      .map(group => ({ ...group, jobs: group.jobs.sort((a, b) => (a.date ?? Infinity) - (b.date ?? Infinity) || a.id - b.id) })),
  };
}

export const exampleCsv = `Location,Wanted Date,Document No.,Document Title,Account
CC - 10 Digital Press,10/14/2026,01001,Autumn product lookbook,Juniper Goods
CC - 10 Digital Press,10/14/2026,01002,New member welcome cards,Fieldwork Studio
CC - 10 Digital Press,10/15/2026,01003,Fall event invitations,The Good Society
CC - 10 Digital Press,10/16/2026,01004,Seasonal menu inserts,Little Olive Kitchen
CC - 10 Digital Press,10/16/2026,01005,Retail shelf talkers,Northline Market
CC - 10 Digital Press,10/19/2026,01006,Studio appointment cards,Morrow Creative
CC - 15 Finishing,10/14/2026,01007,Annual report booklets,Cedar & Co.
CC - 15 Finishing,10/15/2026,01008,Gift box sleeves,Wilder Supply
CC - 15 Finishing,10/16/2026,01009,Product sample folders,Paper Street
CC - 15 Finishing,10/19/2026,01010,Holiday mailer assembly,Brightline Press
O - 4 Wide Format,10/15/2026,01011,Storefront window graphics,Northline Market
O - 4 Wide Format,10/16/2026,01012,Wayfinding signage,Fieldwork Studio
O - 4 Wide Format,10/19/2026,01013,Exhibit display panels,Southbank Gallery
Laser Engraving,10/19/2026,01014,Engraved desk plates,Cedar & Co.
M - 04 Production,10/21/2026,01015,Window decals,Juniper Goods
P - 2 Production,10/21/2026,01016,Welcome signage,Paper Street
,10/19/2026,01017,Thank-you postcards,Little Olive Kitchen
,10/20/2026,01018,Workshop registration packets,The Good Society
CC - 22 Done Bill,10/13/2026,01019,Previous campaign flyers,Juniper Goods`;

export const exampleData = parseCsv(exampleCsv);
