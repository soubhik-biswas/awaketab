import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SurfacesBoard } from './surfaces-board';

export const metadata: Metadata = {
  title: 'Mini clock, widgets and wall display · dev',
  robots: { index: false, follow: false },
};

// A review page for development builds only; production answers 404. The dev layout supplies the English words.
export default function DevSurfacesPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <SurfacesBoard />;
}
