import { HtmlLang } from '@/components/useLocale';
import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import './globals.css';
import { CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  metadataBase: new URL(CONFIG.SHARE_BASE_URL),
  title: 'Realm Wrapped',
  description: 'Your Mainnet Season 1 on gno.land, unwrapped.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAFAFD' },
    { media: '(prefers-color-scheme: dark)', color: '#0A0A14' },
  ],
  viewportFit: 'cover',
};

// Before first paint: gw-js (scroll-reveal content starts hidden without a flash; without JS nothing
// is hidden) and the theme (the visitor's choice from the toggle, else the OS), so neither flashes.
const BOOT = "var d=document.documentElement;d.classList.add('gw-js');try{var t=localStorage.getItem('rw-theme');}catch(e){}"
  + "d.dataset.theme=t==='light'||t==='dark'?t:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');";

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body><HtmlLang />{children}</body>
    </html>
  );
}
