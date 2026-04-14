const steps = [
  {
    id: 1,
    title: "Find your salon",
    description:
      "Open Quick Cuts, browse nearby salons, and pick the one that fits your style, budget, and time.",
    icon: "🔍",
    accent: "from-[#3d8cd8] to-[#6d4ad3]",
  },
  {
    id: 2,
    title: "Join the virtual queue",
    description:
      "Check live wait times, choose your preferred service, and join the queue remotely in a tap.",
    icon: "📲",
    accent: "from-[#6d4ad3] to-[#f3a6b3]",
  },
  {
    id: 3,
    title: "Track your turn",
    description:
      "Watch your position move in real time, get smart ETA updates, and plan exactly when to leave home.",
    icon: "⏱️",
    accent: "from-[#f3a6b3] to-[#3d8cd8]",
  },
  {
    id: 4,
    title: "Walk in, sit down",
    description:
      "Arrive just as your turn is near, skip the waiting area, and enjoy a calm, on‑time haircut.",
    icon: "💺",
    accent: "from-[#3d8cd8] to-[#f3a6b3]",
  },
];

const HowItWorks = () => {
  return (
    <section
      id="how-it-works"
      className="relative z-10 overflow-hidden border-b border-slate-100/50 bg-gradient-to-b from-[#f6f4ff]/90 via-white/95 to-[#f9f7ff]/90 backdrop-blur-xl"
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-1/4 h-12 w-12 animate-float1 rounded-full bg-gradient-to-r from-[#3d8cd8]/30 to-[#6d4ad3]/20 blur-xl" />
        <div className="absolute -right-24 top-1/3 h-16 w-16 animate-float2 rounded-full bg-gradient-to-r from-[#f3a6b3]/25 to-[#6d4ad3]/15 blur-xl" />
        <div className="absolute left-1/4 bottom-20 h-10 w-10 animate-float3 rounded-full bg-gradient-to-r from-[#3d8cd8]/20 to-[#f3a6b3]/20 blur-lg" />
      </div>

      <div className="pointer-events-none absolute -left-40 top-20 h-72 w-72 rounded-full bg-gradient-to-br from-[#3d8cd8]/15 via-[#6d4ad3]/10 to-[#f3a6b3]/15 blur-3xl animate-pulse-slow" />
      <div className="pointer-events-none absolute -right-32 bottom-10 h-80 w-80 rounded-full bg-gradient-to-tr from-[#f3a6b3]/12 via-[#6d4ad3]/8 to-[#3d8cd8]/12 blur-3xl [animation-delay:3s] animate-pulse-slow" />

      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-7">
        <div className="mx-auto mb-10 max-w-4xl text-center animate-slideUp">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-xl border border-white/60 bg-white/90 px-5 py-2 text-sm font-bold text-slate-700 shadow-xl backdrop-blur-sm animate-floatIn">
            <div className="flex h-2.5 w-2.5 animate-ping rounded-full">
              <div className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-[#3d8cd8] to-[#6d4ad3]" />
            </div>
            How Quick Cuts works
          </div>
          
          <h2 className="text-4xl font-black leading-[1.1] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
            From{" "}
            <span className="relative bg-gradient-to-r from-[#3d8cd8] via-[#6d4ad3] to-[#f3a6b3] bg-clip-text text-transparent">
              queue chaos
            </span>{" "}
            to calm in 4 steps.
          </h2>
          
          <p className="mt-6 text-lg leading-relaxed text-slate-600 sm:text-xl max-w-2xl mx-auto">
            This is the journey for customers. Salons see the same flow from a
            powerful dashboard on their side.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:gap-12">
          {steps.map((step, idx) => (
            <div
              key={step.id}
              className="group relative flex flex-col rounded-[2.5rem] border border-white/60 bg-white/95 p-8 shadow-[0_25px_70px_rgba(148,163,184,0.15)] backdrop-blur-xl transition-all duration-500 hover:-translate-y-3 hover:shadow-[0_35px_90px_rgba(61,140,216,0.25)]"
              style={{ animationDelay: `${idx * 200}ms` }}
            >
              <div className="mb-6 flex items-center gap-4">
                <div className="relative z-10">
                  <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-900/90 to-slate-800 text-sm font-black text-white shadow-2xl ring-4 ring-white/50 group-hover:scale-110 transition-all duration-300">
                    0{step.id}
                  </div>
                </div>
              </div>

              <div className="mb-6 flex items-start gap-4">
                <div className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl text-2xl shadow-[0_15px_40px_rgba(109,74,211,0.4)] transition-all duration-700 group-hover:scale-110 bg-gradient-to-br ${step.accent}`}>
                  {step.icon}
                </div>
                <div>
                  <h3 className="text-2xl font-black leading-tight text-slate-900 group-hover:text-[#6d4ad3] transition-all duration-300">
                    {step.title}
                  </h3>
                </div>
              </div>

              <p className="text-base leading-relaxed text-slate-600 mb-8 sm:text-lg">
                {step.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
                {idx === 0 && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700 border border-emerald-100">
                    <span className="text-lg">📱</span>
                    Android, iOS, Web
                  </div>
                )}
                {idx === 2 && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-indigo-700 border border-indigo-100">
                    <span className="text-lg">🤖</span>
                    AI ETA updates
                  </div>
                )}
                {idx === 3 && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#3d8cd8]/10 to-[#6d4ad3]/10 px-3 py-1.5 text-[#6d4ad3] border border-[#3d8cd8]/20 font-bold">
                    <span className="text-lg">⚡</span>
                    Zero wait time
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
