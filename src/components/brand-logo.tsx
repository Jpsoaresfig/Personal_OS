import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  size = 28,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <div
      className={cn(
        "brand-gradient flex shrink-0 items-center justify-center rounded-xl shadow-sm",
        className
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg
        width={size * 0.55}
        height={size * 0.55}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2L13.8 10.2L22 12L13.8 13.8L12 22L10.2 13.8L2 12L10.2 10.2L12 2Z"
          fill="white"
        />
      </svg>
    </div>
  );
}

export function BrandLogo({
  className,
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark />
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-heading text-[15px] font-semibold tracking-tight">
            Personal OS
          </span>
          <span className="text-[10px] font-medium text-muted-foreground tracking-wide">
            Sua vida. Organizada pela IA.
          </span>
        </div>
      )}
    </div>
  );
}
