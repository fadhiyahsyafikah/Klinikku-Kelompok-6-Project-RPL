import { RecordFormView } from '@/components/record-form';
export const metadata = { title: 'Rekam Pelayanan' };
export default async function Page({ params }) {
  const { visitId } = await params;
  return <RecordFormView visitId={visitId} />;
}