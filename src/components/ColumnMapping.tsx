import { ArrowRight, Columns3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { fields, validMapping, type Csv, type Field, type Mapping } from '@/lib/production';

export function ColumnMapping({ csv, mapping, setMapping, onClose, onApply }: {
  csv: Csv;
  mapping: Mapping;
  setMapping: (mapping: Mapping) => void;
  onClose: () => void;
  onApply: () => void;
}) {
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="mapping-dialog rounded-2xl p-6 sm:p-7">
      <DialogHeader className="text-left">
        <div className="step-icon mb-2"><Columns3 size={18} /></div>
        <DialogTitle className="text-xl font-bold">Match your CSV columns</DialogTitle>
        <DialogDescription>Choose the column that supplies each field on the printed checklist.</DialogDescription>
      </DialogHeader>
      <form className="grid gap-3" onSubmit={event => { event.preventDefault(); if (validMapping(mapping)) onApply(); }}>
        {(Object.keys(fields) as Field[]).map(field => <label key={field} className="grid gap-1.5 text-sm font-semibold">
          {fields[field]}
          <select className="flow-select font-normal" value={mapping[field]} onChange={event => setMapping({ ...mapping, [field]: Number(event.target.value) })}>
            <option value={-1} disabled={field !== 'number'}>{field === 'number' ? 'No job number column' : 'Select a column'}</option>
            {csv.headers.map((header, index) => <option key={index} value={index} disabled={Object.entries(mapping).some(([other, selected]) => other !== field && selected === index)}>{header || `Unnamed column ${index + 1}`}</option>)}
          </select>
        </label>)}
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" className="flow-button outline-action" onClick={onClose}>Cancel</Button>
          <Button className="flow-button primary-action" disabled={!validMapping(mapping)}>Apply columns <ArrowRight size={16} /></Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
