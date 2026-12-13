'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { saveTimeZone } from '@/app/actions';

/** Keeps the stored time zone current and re-checks time-based rules every minute. */
export default function LiveClock({ timeZone }) {
  const router = useRouter();
  useEffect(() => {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (local && local !== timeZone) saveTimeZone(local);
  }, [timeZone]);
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 60000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
