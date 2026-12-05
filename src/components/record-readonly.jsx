'use client';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Lock, PlusCircle } from 'lucide-react';
import { Badge } from '@/components/ui/data';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { FormError, TextAreaField } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/client-api';
import { fmtDateTime } from '@/lib/dates';
import { addendumSchema, validate } from '@/lib/validators';
const VITALS = [
  ['suhu', 'Suhu', '°C'],
  ['nadi', 'Nadi', 'x/mnt'],
  ['napas', 'Napas', 'x/mnt'],
  ['spo2', 'SpO₂', '%'],
  ['berat_badan', 'Berat badan', 'kg'],
  ['tinggi_badan', 'Tinggi badan', 'cm'],
];
function Block({ title, children }) {
  return (
    <div>
      <h4 className="mb-1 text-sm font-semibold text-slate-800">{title}</h4>
      <div className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-base text-slate-800">
        {children || <span className="text-slate-500">—</span>}
      </div>
    </div>
  );
}
export function RecordReadOnly({ record, visitId, canAddendum }) {
  const [open, setOpen] = useState(false);
  const v = record.vitalSigns;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {record.status === 'FINAL' ? (
          <Badge tone="success">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Final · {fmtDateTime(record.finalizedAt)}
          </Badge>
        ) : (
          <Badge tone="warning">Draft</Badge>
        )}
      </div>
      <Block title="Keluhan">{record.complaint}</Block>
      <div>
        <h4 className="mb-1 text-sm font-semibold text-slate-800">Tanda vital</h4>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(v.sistolik || v.diastolik) && (
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-600">Tekanan darah</dt>
              <dd className="font-semibold">
                {v.sistolik ?? '–'}/{v.diastolik ?? '–'} <span className="text-xs font-normal">mmHg</span>
              </dd>
            </div>
          )}
          {VITALS.filter(([k]) => v[k] !== undefined).map(([k, l, u]) => (
            <div key={k} className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-600">{l}</dt>
              <dd className="font-semibold">
                {v[k]} <span className="text-xs font-normal">{u}</span>
              </dd>
            </div>
          ))}
        </dl>
        {!Object.keys(v).length && <p className="rounded-lg bg-slate-50 p-3 text-slate-500">—</p>}
      </div>
      <Block title="Diagnosis">
        {record.diagnosisName && (
          <b>
            {record.diagnosisCode} · {record.diagnosisName}
            {record.diagnosisSim ? '\n' : ''}
          </b>
        )}
        {record.diagnosisSim && record.diagnosisSim !== record.diagnosisName ? record.diagnosisSim : ''}
      </Block>
      <Block title="Tindakan">{record.treatment}</Block>
      <Block title="Catatan resep">{record.prescriptionNote}</Block>
      {record.addenda.length > 0 && (
        <div>
          <h4 className="mb-1 text-sm font-semibold text-slate-800">Catatan tambahan (addendum)</h4>
          <ul className="space-y-2">
            {record.addenda.map((a) => (
              <li key={a.id} className="rounded-lg border border-amber-200 bg-warning-soft p-3">
                <p className="whitespace-pre-wrap text-slate-900">{a.note}</p>
                <p className="mt-1 text-xs text-slate-700">
                  {a.doctorName} · {fmtDateTime(a.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {canAddendum && record.status === 'FINAL' && (
        <Button
          variant="secondary"
          icon={<PlusCircle className="h-4 w-4" aria-hidden />}
          onClick={() => setOpen(true)}
        >
          Tambah catatan koreksi
        </Button>
      )}
      <AddendumDialog open={open} onClose={() => setOpen(false)} recordId={record.id} visitId={visitId} />
    </div>
  );
}
function AddendumDialog({ open, onClose, recordId, visitId }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [err, setErr] = useState(null);
  const [saving, setSaving] = useState(false);
  async function save() {
    const r = validate(addendumSchema, { note });
    if (!r.data) return setErr(r.errors.note);
    setSaving(true);
    try {
      await api(`/api/medical-records/${recordId}/addenda`, { method: 'POST', body: { note } });
      toast.success('Catatan tambahan tersimpan', 'Isi rekam asli tidak diubah.');
      setNote('');
      setErr(null);
      qc.invalidateQueries({ queryKey: ['visit', visitId] });
      qc.invalidateQueries({ queryKey: ['record', visitId] });
      onClose();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Catatan Koreksi (Addendum)"
      description="Rekam yang sudah final tidak diubah. Koreksi dicatat sebagai catatan tambahan."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button loading={saving} onClick={save}>
            Simpan catatan
          </Button>
        </>
      }
    >
      <FormError message={err} />
      <TextAreaField
        label="Isi catatan"
        required
        rows={5}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={2000}
        className="mt-2"
      />
    </Modal>
  );
}
