import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-bold text-gray-900">BookMe</h1>
        <p className="mt-2 text-gray-500">
          Let clients book appointments through your own link
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/onboarding"
            className="rounded-lg bg-black px-6 py-2.5 text-sm font-medium text-white
                       transition hover:bg-gray-800"
          >
            Create your booking page
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-gray-100 px-6 py-2.5 text-sm font-medium text-gray-700
                       transition hover:bg-gray-200"
          >
            Log in
          </Link>
        </div>
      </div>
    </main>
  );
}
