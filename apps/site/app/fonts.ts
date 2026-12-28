import { Archivo, Geist_Mono, Hanken_Grotesk, Instrument_Serif, Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', axes: ['opsz'] });
const hanken = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-hanken' });
// The interface uses Hanken Grotesk alone; the other families belong to the clock faces.
const serif = Instrument_Serif({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: '400',
  style: 'italic',
  preload: false,
});
const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  weight: ['400', '500', '700'],
  preload: false,
});
// Loaded on demand: Archivo in its widths is the display type of the clock faces.
const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', axes: ['wdth'], preload: false });

export const FONT_VARIABLES = [hanken, inter, serif, geistMono, archivo].map((f) => f.variable).join(' ');
