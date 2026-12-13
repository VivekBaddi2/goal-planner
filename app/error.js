'use client';

export default function ErrorPage({ reset }) {
  return (
    <div className="card mx-auto max-w-md text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="my-3 text-muted">Check that the database settings in .env.local are correct, then try again.</p>
      <button onClick={reset} className="btn-primary">Try again</button>
    </div>
  );
}
