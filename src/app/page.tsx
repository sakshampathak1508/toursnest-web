import Link from "next/link";

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      <section className="relative bg-hero-atlas px-4 pb-28 pt-24 text-cream">
        <div className="pointer-events-none absolute inset-0 bg-grain opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl">
          <p className="animate-rise font-display text-6xl font-800 leading-[0.92] tracking-tight sm:text-8xl md:text-[7.5rem]">
            Tours Nest
          </p>
          <h1 className="animate-rise-delay mt-8 max-w-xl text-balance text-xl text-cream/85 sm:text-2xl">
            Plan group trips together — one shared itinerary, invites, and a
            crew that stays in sync.
          </h1>
          <p
            className="mt-4 max-w-lg animate-rise text-sm text-cream/55 sm:text-base"
            style={{ animationDelay: "0.2s" }}
          >
            Create a trip, drop an invite code, and keep every day of the journey
            clear for everyone.
          </p>
          <div
            className="mt-12 flex flex-wrap gap-3"
            style={{ animation: "rise 0.7s ease-out 0.28s both" }}
          >
            <Link
              href="/signup"
              className="inline-flex items-center rounded-2xl bg-coral px-6 py-3.5 text-sm font-semibold text-white shadow-accent transition hover:bg-coral-hot"
            >
              Start a trip
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-cream backdrop-blur transition hover:bg-white/15"
            >
              Explore public trips
            </Link>
          </div>
        </div>
        <div
          className="pointer-events-none absolute -bottom-1 left-0 right-0 h-24 bg-gradient-to-b from-transparent to-cream dark:to-ocean-navy"
          aria-hidden
        />
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-4 py-20 md:grid-cols-3">
        {[
          {
            title: "Plan as Admin",
            body: "Build day-by-day itineraries, invite co-admins, and keep the crew aligned.",
            accent: "bg-ocean",
          },
          {
            title: "Join with a code",
            body: "Private and unlisted trips stay invite-only. Public trips can require approval.",
            accent: "bg-aquatic",
          },
          {
            title: "Know who’s in",
            body: "Members, join requests, and per-activity RSVPs — so plans don’t live in chat.",
            accent: "bg-coral",
          },
        ].map((item, i) => (
          <div
            key={item.title}
            className="space-y-3"
            style={{ animation: `rise 0.7s ease-out ${0.1 * i}s both` }}
          >
            <div className={`h-1 w-10 rounded-full ${item.accent}`} />
            <h2 className="font-display text-2xl font-700 text-ocean-navy dark:text-cream">
              {item.title}
            </h2>
            <p className="text-sm leading-relaxed text-stone dark:text-cream/65">
              {item.body}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
