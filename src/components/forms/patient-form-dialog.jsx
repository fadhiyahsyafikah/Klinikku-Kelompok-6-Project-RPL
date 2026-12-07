'use client';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { ChoiceField, FormError, TextAreaField, TextField } from '@/components/ui/form';
import { Spinner } from '@/components/ui/feedback';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/client-api';
import { patientSchema, validate } from '@/lib/validators';
import { todayStr } from '@/lib/dates';
const empty = { fullName: '', nikSim: '', birthDate: '', gender: '', address: '', phone: '' };
/** Form registrasi/ubah pasien. Tombol Simpan di kanan bawah, Batal di sebelah kirinya. */
export function PatientFormDialog({ open, onOpenChange, patientId, onSaved }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [dup, setDup] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const edit = !!patientId;
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError(null);
    setDup(null);
    if (!patientId) {
      setV(empty);
      return;
    }
    setLoading(true);
    api(`/api/patients/${patientId}`)
      .then((p) =>
        setV({
          fullName: p.fullName,
          nikSim: p.nik,
          birthDate: p.birthDate,
          gender: p.gender,
          address: p.address ?? '',
          phone: p.phone ?? '',
        }),
      )
      .catch((e) => setFormError(e.message))
      .finally(() => setLoading(false));
  }, [open, patientId]);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  async function save() {
    setFormError(null);
    setDup(null);
    const r = validate(patientSchema, v);
    setErrors(r.errors);
    if (!r.data) return;
    setSaving(true);
    try {
      const p = await api(edit ? `/api/patients/${patientId}` : '/api/patients', {
        method: edit ? 'PATCH' : 'POST',
        body: v,
      });
      toast.success(edit ? 'Data pasien diperbarui' : `Pasien terdaftar: ${p.medicalRecordNo}`, p.fullName);
      qc.invalidateQueries({ queryKey: ['patients'] });
      onOpenChange(false);
      onSaved?.({
        id: p.id,
        medicalRecordNo: p.medicalRecordNo,
        fullName: p.fullName,
        age: p.age,
        gender: p.gender,
      });
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields ?? {});
        setFormError(e.message);
        const d = e.extra?.details ?? null;
        if (e.code === 'NIK_EXISTS' && d?.id)
          setDup({ id: d.id, medicalRecordNo: d.medicalRecordNo, fullName: d.fullName, age: 0, gender: '' });
      }
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={edit ? 'Ubah Data Pasien' : 'Daftarkan Pasien Baru'}
      description={edit ? undefined : 'No. Rekam Medis dibuat otomatis setelah disimpan.'}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            loading={saving}
            icon={<Save className="h-4 w-4" aria-hidden />}
            onClick={save}
            disabled={loading}
          >
            Simpan
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          noValidate
          className="grid gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2 space-y-2">
            <FormError message={formError} />
            {dup && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onOpenChange(false);
                  onSaved?.(dup);
                }}
              >
                Gunakan pasien lama: {dup.fullName}
              </Button>
            )}
          </div>
          <TextField
            label="Nama lengkap"
            required
            className="sm:col-span-2"
            value={v.fullName}
            onChange={set('fullName')}
            error={errors.fullName}
            autoFocus
            autoComplete="off"
          />
          <TextField
            label="NIK (16 digit)"
            required
            inputMode="numeric"
            maxLength={16}
            value={v.nikSim}
            onChange={(e) => setV({ ...v, nikSim: e.target.value.replace(/\D/g, '') })}
            error={errors.nikSim}
            hint="Data simulasi, bukan NIK asli."
            className="font-mono"
          />
          <TextField
            label="Tanggal lahir"
            required
            type="date"
            max={todayStr()}
            value={v.birthDate}
            onChange={set('birthDate')}
            error={errors.birthDate}
          />
          <ChoiceField
            label="Jenis kelamin"
            required
            value={v.gender}
            onChange={(g) => setV({ ...v, gender: g })}
            error={errors.gender}
            options={[
              { value: 'L', label: 'Laki-laki' },
              { value: 'P', label: 'Perempuan' },
            ]}
          />
          <TextField
            label="Nomor telepon"
            type="tel"
            inputMode="tel"
            value={v.phone}
            onChange={set('phone')}
            error={errors.phone}
            hint="Contoh: 081234567890"
          />
          <TextAreaField
            label="Alamat"
            className="sm:col-span-2"
            value={v.address}
            onChange={set('address')}
            error={errors.address}
            maxLength={500}
          />
          <button type="submit" className="hidden" />
        </form>
      )}
    </Modal>
  );
}
