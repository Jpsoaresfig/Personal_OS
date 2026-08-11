import { BrandMark } from "@/components/brand-logo";
import { getDictionary } from "@/lib/i18n/server";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dict = await getDictionary();

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-foreground text-background lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            background:
              "radial-gradient(circle at 20% 20%, oklch(0.72 0.135 277.6) 0%, transparent 45%), radial-gradient(circle at 80% 60%, oklch(0.62 0.16 300) 0%, transparent 50%), radial-gradient(circle at 40% 90%, oklch(0.55 0.19 277.6) 0%, transparent 45%)",
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="brand-gradient flex size-10 items-center justify-center rounded-xl">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2L13.8 10.2L22 12L13.8 13.8L12 22L10.2 13.8L2 12L10.2 10.2L12 2Z"
                fill="white"
              />
            </svg>
          </div>
          <span className="text-lg font-semibold tracking-tight">
            {dict.brand.name}
          </span>
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="font-heading text-4xl font-semibold leading-tight tracking-tight text-balance">
            {dict.brand.tagline}
          </h1>
          <p className="text-lg text-background/70">
            {dict.landing.heroSubtitle}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {dict.landing.features.map((feature) => (
              <div
                key={feature}
                className="rounded-xl border border-background/15 bg-background/5 px-3 py-2 text-sm backdrop-blur-sm"
              >
                {feature}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-background/50">
          © {new Date().getFullYear()} Personal OS
        </p>
      </div>

      <div className="flex flex-col items-center justify-center px-6 py-12">
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <BrandMark size={32} />
          <span className="font-heading text-lg font-semibold tracking-tight">
            {dict.brand.name}
          </span>
        </div>
        <div className="w-full max-w-sm">{children}</div>
        <p className="mt-8 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Personal OS
        </p>
      </div>
    </div>
  );
}
