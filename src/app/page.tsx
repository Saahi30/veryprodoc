import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-4">
      <div className="text-center">
        <h1 className="text-4xl font-semibold text-slate-900">VeryProDoc</h1>
        <p className="mt-3 text-slate-500">Your healthcare operations suite.</p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Create account
          </Link>
        </div>
      </div>
    </main>
  );
}
