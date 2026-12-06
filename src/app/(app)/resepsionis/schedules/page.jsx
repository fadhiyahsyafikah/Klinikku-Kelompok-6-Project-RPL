import { SchedulesView } from '@/components/schedules-view';
export const metadata = { title: 'Jadwal Pelayanan' };
export default function Page() {
    return <SchedulesView canEdit={false} showDoctorFilter />;
}
