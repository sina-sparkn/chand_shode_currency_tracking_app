import type { CurrencyData } from "@/lib/currencies";
import { cn } from "@/lib/utils";

interface AssetIconProps {
  currency: Pick<CurrencyData, "symbol" | "icon" | "category" | "color">;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
}

const SIZE_CLASSES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-lg",
};

export function AssetIcon({ currency, size = "md", priority = false }: AssetIconProps) {
  const isImage = currency.icon.startsWith("/") || currency.icon.startsWith("http");

  return (
    <span
      className={cn(
        "shrink-0 rounded-full border border-border/80 overflow-hidden flex items-center justify-center font-bold tracking-tight bg-secondary text-foreground select-none",
        SIZE_CLASSES[size]
      )}
      aria-hidden="true"
    >
      {isImage ? (
        <img
          src={currency.icon}
          alt=""
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className={cn(
            "h-full w-full",
            currency.symbol === "SHIB" ? "object-contain bg-white p-0.5" : "object-cover"
          )}
        />
      ) : (
        <span>{currency.symbol.slice(0, 2)}</span>
      )}
    </span>
  );
}
