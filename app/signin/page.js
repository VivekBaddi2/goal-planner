import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { login } from '@/app/actions';

export const dynamic = 'force-dynamic';

export default async function SignInPage() {
  if ((await auth())?.user) redirect('/');
  return (
    <div className="mx-auto mt-16 max-w-md rounded-card bg-lavender p-8 text-center text-lavender-ink">
      <h1 className="text-4xl font-bold">Goal planner</h1>
      <p className="mt-2 mb-6 text-base">Plan the goal, the week and the day, including the days that go sideways.</p>
      <form action={login}><button className="btn-primary">Continue with Google</button></form>
    </div>
  );
}
