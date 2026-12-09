import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, FileText, LayoutPanelTop } from 'lucide-react';
import { displayDue, shopNames, type Job, type LocationGroup } from '@/lib/production';

type Section = { group: LocationGroup; start: number; split: number; end: number };
type Page = Section[];
const bodyHeight = 842;
const sectionGap = 16;

function paginate(groups: LocationGroup[], rows: Map<number, number>, headers: Map<string, number>): Page[] {
  const pages: Page[] = [];
  let used = 0;
  let page: Page = [];
  function nextPage() {
    if (page.length) pages.push(page);
    page = [];
    used = 0;
  }

  for (const group of groups) {
    if (page.length && page[0].group.shop !== group.shop) nextPage();
    const count = group.jobs.length;
    const prefix = [0];
    for (const job of group.jobs) prefix.push(prefix[prefix.length - 1] + rows.get(job.id)!);
    const header = (continued: boolean) => headers.get(`${continued ? 1 : 0}:${group.key}`)!;

    function columns(start: number, end: number) {
      const target = (prefix[start] + prefix[end]) / 2;
      let low = start + 1;
      let high = end;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (prefix[mid] < target) low = mid + 1;
        else high = mid;
      }
      let split = low;
      if (low > start + 1 && target - prefix[low - 1] < prefix[low] - target) split--;
      return { split, height: Math.max(prefix[split] - prefix[start], prefix[end] - prefix[split]) };
    }

    const whole = columns(0, count);
    if (used && used + sectionGap + header(false) + whole.height > bodyHeight) nextPage();

    let start = 0;
    while (start < count) {
      const gap = page.length ? sectionGap : 0;
      const titleHeight = header(start > 0);
      const available = bodyHeight - used - gap - titleHeight;
      let low = start + 1;
      let high = count;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (columns(start, mid).height <= available) low = mid;
        else high = mid - 1;
      }
      const end = low;
      const { split, height } = columns(start, end);
      page.push({ group, start, split, end });
      used += gap + titleHeight + height;
      start = end;
      if (start < count) nextPage();
    }
  }
  nextPage();
  return pages;
}

export function ChecklistPreview({ groups, sample, printPagesRef }: { groups: LocationGroup[]; sample: boolean; printPagesRef: React.Ref<HTMLDivElement> }) {
  const [pages, setPages] = useState<Page[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [scale, setScale] = useState(0);
  const rig = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const total = groups.reduce((sum, group) => sum + group.jobs.length, 0);
  const current = Math.min(pageIndex, Math.max(pages.length - 1, 0));

  useLayoutEffect(() => {
    const node = measure.current!;
    const rows = new Map([...node.querySelectorAll<HTMLElement>('[data-measure-job]')].map(el => [Number(el.dataset.measureJob), el.getBoundingClientRect().height]));
    const headers = new Map([...node.querySelectorAll<HTMLElement>('[data-measure-header]')].map(el => [el.dataset.measureHeader!, el.getBoundingClientRect().height]));
    setPages(paginate(groups, rows, headers));
    setPageIndex(0);
  }, [groups]);

  useLayoutEffect(() => {
    const node = rig.current;
    if (!node) return;
    const resize = () => setScale(node.getBoundingClientRect().width / 816);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    return () => observer.disconnect();
  }, [total > 0]);

  return <section className="preview-card" aria-label="Checklist preview">
    <div className="screen-only">
      <div className="preview-toolbar flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="step-icon"><ClipboardList size={18} /></div>
          <div><h2>Checklist preview</h2><p className="preview-info" aria-live="polite">{total} {total === 1 ? 'job' : 'jobs'} <span aria-hidden="true">·</span> {groups.length} {groups.length === 1 ? 'location' : 'locations'}</p></div>
        </div>
        <span className={`preview-status ${sample ? '' : 'live'}`}>{sample ? 'SAMPLE DATA' : 'YOUR CSV'}</span>
      </div>
      <div className="preview-desk">
        {total ? <div className="paper-rig" ref={rig}>
          <div className="preview-sheet" style={{ '--paper-scale': scale } as React.CSSProperties}>
            {pages[current] && <Paper page={pages[current]} number={current + 1} pageCount={pages.length} sample={sample} />}
          </div>
        </div> : <div className="empty-checklist"><FileText size={29} /><h3>No active jobs to print</h3><p>“Done Bill” and “Todd C” jobs are left off the checklist. Try a CSV with active jobs.</p></div>}
      </div>
      <div className="preview-pagination flex items-center justify-between gap-3">
        <span className="paper-format flex items-center gap-2"><LayoutPanelTop size={14} /> US Letter <span aria-hidden="true">·</span> Two columns</span>
        <div className="ml-auto flex items-center gap-2.5">
          <button type="button" className="page-btn" aria-label="Previous page" disabled={current <= 0} onClick={() => setPageIndex(current - 1)}><ChevronLeft size={16} /></button>
          <span aria-live="polite">{pages.length ? `Page ${current + 1} of ${pages.length}` : 'No pages'}</span>
          <button type="button" className="page-btn" aria-label="Next page" disabled={current + 1 >= pages.length} onClick={() => setPageIndex(current + 1)}><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
    <div className="print-only" aria-hidden="true" ref={printPagesRef}>
      {pages.map((page, index) => <Paper key={index} page={page} number={index + 1} pageCount={pages.length} sample={sample} />)}
    </div>
    <div className="paper-measure" aria-hidden="true" ref={measure}>
      <div className="paper">
        {groups.map(group => <div key={group.key}>
          <GroupTitle group={group} continued={false} measure />
          <GroupTitle group={group} continued measure />
          <div className="measure-rows">{group.jobs.map(job => <JobLine key={job.id} job={job} measure />)}</div>
        </div>)}
      </div>
    </div>
  </section>;
}

function Paper({ page, number, pageCount, sample }: { page: Page; number: number; pageCount: number; sample: boolean }) {
  const shop = shopNames[page[0].group.shop];
  const jobsOnPage = page.reduce((count, section) => count + section.end - section.start, 0);
  return <article className="paper" aria-label={`${shop} production checklist, page ${number}`}>
    <div className="paper-heading">
      <div className="paper-kicker">PRINTFLOW ORGANIZER</div>
      <h3 className="paper-title">Production Checklist</h3>
      <div className="paper-meta"><span><strong>{shop}</strong> · {jobsOnPage} {jobsOnPage === 1 ? 'job' : 'jobs'} on this page</span>{sample && <span className="paper-example">SAMPLE CHECKLIST</span>}</div>
    </div>
    <div className="paper-body">
      {page.map(({ group, start, split, end }) => <section className="paper-group" key={group.key}>
        <GroupTitle group={group} continued={start > 0} />
        <div className="paper-columns">
          <div>{group.jobs.slice(start, split).map(job => <JobLine key={job.id} job={job} />)}</div>
          <div>{group.jobs.slice(split, end).map(job => <JobLine key={job.id} job={job} />)}</div>
        </div>
      </section>)}
    </div>
    <div className="paper-footer"><span>Production Checklist</span><span>Page {number} of {pageCount}</span></div>
  </article>;
}

function GroupTitle({ group, continued, measure = false }: { group: LocationGroup; continued: boolean; measure?: boolean }) {
  return <h4 className="paper-group-title" data-measure-header={measure ? `${continued ? 1 : 0}:${group.key}` : undefined}>
    <span className="paper-group-name" title={group.name}>{group.name}</span>
    <span className="paper-group-count">{continued ? 'Continued · ' : ''}{group.jobs.length} {group.jobs.length === 1 ? 'job' : 'jobs'}</span>
  </h4>;
}

function JobLine({ job, measure = false }: { job: Job; measure?: boolean }) {
  return <div className="paper-job" data-measure-job={measure ? job.id : undefined}>
    <span className="paper-check" aria-hidden="true" />
    <div className="min-w-0">
      {job.number && <div className="paper-job-number" title={job.number}>{job.number}</div>}
      <div className="paper-job-name" title={job.name}>{job.name}</div>
      {job.customer && <div className="paper-customer" title={job.customer}>{job.customer}</div>}
    </div>
    <span className="paper-due" title={job.due || 'No due date'}>{displayDue(job) || 'No due date'}</span>
  </div>;
}
