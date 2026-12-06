import { SchedulesView } from '@/components/schedules-view';
export const metadata = { title: 'Jadwal Saya' };
export default function Page() {
    return <SchedulesView canEdit={false} showDoctorFilter={false} />;
}
