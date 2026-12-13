'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [['/', 'Today'], ['/week', 'Week'], ['/goals', 'Goals'], ['/rules', 'Rules'], ['/reports', 'Reports'], ['/settings', 'Settings']];

export default function Nav() {
  const path = usePathname();
  if (path === '/signin') return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white md:static md:border-t-0 md:border-b">
      <ul className="mx-auto flex max-w-6xl justify-between gap-1 px-2 py-2 md:justify-start md:px-4">
        {LINKS.map(([href, label]) => (
          <li key={href}>
            <Link href={href} aria-current={path === href ? 'page' : undefined}
              className={`block rounded-full px-2.5 py-2 text-xs font-semibold md:px-4 md:text-sm ${path === href ? 'bg-lavender text-lavender-ink' : 'text-muted hover:text-ink'}`}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
