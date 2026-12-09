import { useMemo, useRef, useState, type DragEvent } from 'react';
import { ArrowRight, CalendarDays, Check, ChevronDown, CircleAlert, FileDown, FileSpreadsheet, Filter, Layers3, ListChecks, LockKeyhole, Printer, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ColumnMapping } from '@/components/ColumnMapping';
import { ChecklistPreview } from '@/components/ChecklistPreview';
import { BrandMark, UploadArt } from '@/components/PrintFlowArt';
import { exampleData, matchHeaders, organizeJobs, parseCsv, validMapping, type Csv, type Mapping } from '@/lib/production';
import '../App.css';

type Import = { fileName: string; csv: Csv; mapping: Mapping };
const exampleMapping = matchHeaders(exampleData.headers);

const Index = () => {
  const [source, setSource] = useState<Import | null>(null);
  const [draft, setDraft] = useState<Import | null>(null);
  const [location, setLocation] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pdfHint, setPdfHint] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const readVersion = useRef(0);
  const { groups, excluded } = useMemo(() => organizeJobs(source?.csv ?? exampleData, source?.mapping ?? exampleMapping), [source]);
  const visibleGroups = useMemo(() => groups.filter(group => location === 'all' || `location:${group.key}` === location), [groups, location]);
  const total = visibleGroups.reduce((count, group) => count + group.jobs.length, 0);
  const scope = location === 'all' ? 'All locations' : visibleGroups[0]?.name ?? 'All locations';

  function applyImport(next: Import | null) {
    setSource(next);
    setDraft(null);
    setLocation('all');
    setError('');
    setPdfHint(false);
  }

  async function importFile(file: File) {
    const version = ++readVersion.current;
    setError('');
    setLoading(true);
    try {
      if (!/\.csv$/i.test(file.name)) throw new Error('Choose a file with the .csv extension.');
      const csv = parseCsv(await file.text());
      if (version !== readVersion.current) return;
      const next = { fileName: file.name, csv, mapping: matchHeaders(csv.headers) };
      if (validMapping(next.mapping)) applyImport(next);
      else setDraft(next);
    } catch (problem) {
      if (version === readVersion.current) setError(problem instanceof Error ? problem.message : 'This file couldn’t be read.');
    } finally {
      if (version === readVersion.current) setLoading(false);
    }
  }

  function dropFile(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const [file] = event.dataTransfer.files;
    if (file) void importFile(file);
  }

  function exportChecklist(pdf: boolean) {
    setPdfHint(pdf);
    const title = document.title;
    document.title = `Production Checklist${source ? '' : ' (Example)'} – ${scope}`;
    try { window.print(); }
    finally { document.title = title; }
  }

  return <div className="flow-app">
    <header className="flow-header screen-only">
      <div className="flow-header-inner flow-width flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandMark className="brand-mark" />
          <div className="brand-name">PrintFlow <span>Organizer</span></div>
        </div>
        <div className="privacy-pill"><LockKeyhole size={13} /> <span>Local processing</span></div>
      </div>
    </header>

    <main className="flow-width">
      <section className="flow-intro screen-only" aria-labelledby="flow-title">
        <div className="eyebrow"><span /> PRODUCTION WORKSPACE</div>
        <h1 id="flow-title">Production checklist<span>.</span></h1>
        <p>Turn your active jobs CSV into a clean, printable checklist organized by location and due date.</p>
      </section>

      <div className="flow-workspace">
        <aside className="setup-card screen-only" aria-label="Checklist setup">
          <section className="setup-step">
            <StepTitle number="01" icon={<Upload size={17} />} title="Import jobs" subtitle="Start with your production CSV." />
            <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void importFile(file);
            }} />
            <div className={`dropzone ${dragging ? 'is-dragging' : ''} ${source ? 'has-file' : ''}`}
              onDragEnter={event => { event.preventDefault(); if (++dragDepth.current === 1) setDragging(true); }}
              onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
              onDragLeave={event => { event.preventDefault(); if (--dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); } }}
              onDrop={dropFile}>
              {source ? <>
                <span className="file-mark"><FileSpreadsheet size={24} /></span>
                <span className="file-name" title={source.fileName}>{source.fileName}</span>
                <span className="file-ok"><Check size={14} /> CSV loaded</span>
              </> : <>
                <UploadArt />
                <strong>Drop your CSV here</strong>
                <span className="drop-caption">or browse to choose a file</span>
              </>}
              <Button type="button" className="flow-button outline-action choose-file" disabled={loading} onClick={() => fileInput.current?.click()}><Upload size={15} /> {loading ? 'Reading CSV…' : source ? 'Replace CSV' : 'Choose CSV file'}</Button>
            </div>
            {error && <p className="import-error" role="alert"><CircleAlert size={16} /> {error}</p>}
            {source ? <div className="csv-actions flex flex-wrap items-center justify-between gap-2">
              <Button variant="link" className="text-action" onClick={() => setDraft(source)}>Match columns</Button>
              <Button variant="link" className="text-action" onClick={() => applyImport(null)}>Show example <ArrowRight size={13} /></Button>
            </div> : <div className="sample-note"><span>Previewing sample jobs</span><span className="sample-dot" /></div>}
          </section>

          <section className="setup-step">
            <StepTitle number="02" icon={<Filter size={17} />} title="Filter by location" subtitle="Print everything or pick a location." />
            <div className="select-wrap">
              <Layers3 size={16} className="select-leading" />
              <select aria-label="Filter by location" className="flow-select location-select" value={location} onChange={event => setLocation(event.target.value)}>
                <option value="all">All locations</option>
                {groups.map(group => <option key={group.key} value={`location:${group.key}`}>{group.name} ({group.jobs.length})</option>)}
              </select>
              <ChevronDown size={16} className="select-trailing" />
            </div>
            <p className="filter-note">“Done Bill” locations are excluded automatically.{source && excluded > 0 ? ` ${excluded} ${excluded === 1 ? 'job' : 'jobs'} excluded.` : ''}</p>
          </section>

          <section className="setup-step">
            <StepTitle number="03" icon={<Printer size={17} />} title="Print or export" subtitle="Ready for the production floor." />
            <Button className="flow-button primary-action w-full" disabled={!total} onClick={() => exportChecklist(false)}><Printer size={17} /> Print checklist</Button>
            <Button className="flow-button outline-action export-secondary w-full" disabled={!total} onClick={() => exportChecklist(true)}><FileDown size={17} /> Save as PDF</Button>
            <p className="filter-note" role={pdfHint ? 'status' : undefined}>{pdfHint ? 'In the print dialog, set Destination to “Save as PDF”, then choose Save.' : 'US Letter · Portrait · Two columns'}</p>
          </section>
          <div className="setup-foot"><LockKeyhole size={14} /> Your CSV stays in this browser.</div>
        </aside>

        <ChecklistPreview key={`${source?.fileName ?? ''}:${location}`} groups={visibleGroups} sample={!source} scope={scope} />
      </div>
      <footer className="flow-footer screen-only flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2"><ListChecks size={15} /> PrintFlow Organizer</span>
        <span className="flex items-center gap-2"><CalendarDays size={14} /> Grouped by location, sorted by due date</span>
      </footer>
    </main>
    {draft && <ColumnMapping csv={draft.csv} mapping={draft.mapping} setMapping={mapping => setDraft({ ...draft, mapping })} onClose={() => setDraft(null)} onApply={() => applyImport(draft)} />}
  </div>;
};

function StepTitle({ number, icon, title, subtitle }: { number: string; icon: React.ReactNode; title: string; subtitle: string }) {
  return <div className="step-title flex items-start gap-3">
    <div className="step-icon">{icon}</div>
    <div className="min-w-0 flex-1"><h2>{title}</h2><p>{subtitle}</p></div>
    <span className="step-number">{number}</span>
  </div>;
}

export default Index;
