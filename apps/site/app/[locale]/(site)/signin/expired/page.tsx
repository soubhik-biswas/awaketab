import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { SignIn } from '@/components/auth/sign-in';
import { systemMetadata } from '@/components/site/system-page';
import { ROUTES } from '@/lib/routes';
import { englishOnly } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'site.sys.expired' });
  return systemMetadata(t('h1'), t('description'), ROUTES.expired);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  return <SignIn expired />;
}
