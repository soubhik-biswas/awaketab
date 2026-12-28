import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RemovedSetup } from '@/components/site/lists/removed';
import { systemMetadata } from '@/components/site/system-page';
import { ROUTES } from '@/lib/routes';
import { englishOnly } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'site.sys.removed' });
  return systemMetadata(t('h1'), t('description'), ROUTES.removed);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  return <RemovedSetup />;
}
