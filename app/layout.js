import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';
import Nav from '@/components/Nav';

export const metadata = { title: 'Goal planner', description: 'Plan your end goal, week and day.' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 md:pb-12">{children}</main>
      </body>
    </html>
  );
}
