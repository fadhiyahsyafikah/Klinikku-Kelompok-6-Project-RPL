'use client';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { fmtDate } from '@/lib/dates';
/** Tiket antrean dengan nomor besar; versi cetak hitam-putih kontras tinggi (FR-ANT-08). */
export function TicketDialog({ ticket, onClose, extraActions }) {
  return (
    <Modal
      open={!!ticket}
      onOpenChange={(o) => !o && onClose()}
      title="Tiket Antrean"
      size="sm"
      footer={
        <>
          {extraActions}
          <Button
            variant="secondary"
            icon={<Printer className="h-4 w-4" aria-hidden />}
            onClick={() => window.print()}
          >
            Cetak tiket
          </Button>
          <Button onClick={onClose}>Selesai</Button>
        </>
      }
    >
      {ticket && (
        <div className="print-ticket rounded-xl border-2 border-primary-200 bg-primary-50 p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary-900">Nomor Antrean</p>
          <p
            className="my-2 font-mono text-7xl font-bold leading-none text-primary-900"
            aria-label={`Nomor antrean ${ticket.number}`}
          >
            {ticket.number}
          </p>
          <p className="text-lg font-semibold text-slate-900">{ticket.doctorName}</p>
          {ticket.specialty && <p className="text-slate-700">Poli {ticket.specialty}</p>}
          <hr className="my-4 border-primary-200" />
          <p className="font-medium text-slate-900">{ticket.patientName}</p>
          <p className="font-mono text-xs text-slate-700">{ticket.medicalRecordNo}</p>
          <p className="mt-1 text-sm text-slate-700">{fmtDate(ticket.date)}</p>
          {ticket.remaining !== undefined && (
            <p className="mt-3 text-xs text-slate-600">Sisa kuota dokter hari ini: {ticket.remaining}</p>
          )}
          <p className="mt-3 text-xs text-slate-600">Mohon menunggu hingga nomor Anda dipanggil.</p>
        </div>
      )}
    </Modal>
  );
}
