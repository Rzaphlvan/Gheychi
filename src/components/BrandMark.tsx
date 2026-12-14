import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  compact?: boolean;
  className?: string;
  logoClassName?: string;
  wordClassName?: string;
  latin?: boolean;
  latinText?: string;
  idSuffix?: string;
  priority?: boolean;
};

/**
 * Official Tiyma.ir brand: the transparent ribbon mark plus the Persian wordmark
 * cut from the owner's lockup. The file is generated at the display size, so the
 * logo can never render at 640 px if a style class is lost.
 */
export function BrandMark({ compact = false, className, logoClassName, wordClassName, priority = false }: BrandMarkProps) {
  const markHeight = compact ? 32 : 40;

  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2.5", className)} dir="rtl">
      <Image
        src="/brand/tiyma-logo.png"
        alt="تایما | Tiyma.ir"
        width={markHeight}
        height={markHeight}
        priority={priority}
        sizes={`${markHeight}px`}
        className={cn("block select-none", compact ? "h-8 w-8" : "h-10 w-10", logoClassName)}
      />
      {compact ? null : (
        <span className="flex flex-col items-start gap-1 leading-none">
          <Image
            src="/brand/tiyma-word-navy.png"
            alt="تایما"
            width={51}
            height={22}
            priority={priority}
            sizes="51px"
            className={cn("block h-auto w-[51px] select-none dark:hidden", wordClassName)}
          />
          <Image
            src="/brand/tiyma-word-white.png"
            alt=""
            aria-hidden="true"
            width={51}
            height={22}
            priority={priority}
            sizes="51px"
            className={cn("hidden h-auto w-[51px] select-none dark:block", wordClassName)}
          />
          <span className="text-[9px] font-semibold tracking-[0.2em] text-muted-foreground" dir="ltr">Tiyma.ir</span>
        </span>
      )}
    </span>
  );
}
