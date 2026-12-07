import { PatientsView } from '@/components/patients-view';
export const metadata = { title: 'Pasien' };
export default function Page() {
  return <PatientsView canEdit={false} />;
}
