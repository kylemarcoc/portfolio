import { connection } from 'next/server';
import { SanitiserWorkflowPage } from '@/features/workflow';
import { getPrivateStorageBaseUrl } from '@/server/db';

export default async function Page() {
  await connection();
  return <SanitiserWorkflowPage storageBaseUrl={getPrivateStorageBaseUrl()} />;
}
