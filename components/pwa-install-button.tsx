"use client";

import { Button } from "@/components/ui/button";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { usePWA } from "@/hooks/use-pwa";

export function PWAInstallButton() {
  const { isInstallable, isInstalled, showInstallPrompt } = usePWA();

  if (isInstalled) {
    return <></>;
  }

  if (!isInstallable) {
    return null;
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={showInstallPrompt}
      aria-label="Install app"
      className="cursor-pointer h-8 px-2.5 sm:px-3 rounded-full text-xs font-medium text-foreground hover:bg-secondary gap-1.5"
    >
      <DownloadSimpleIcon weight="bold" className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Install</span>
    </Button>
  );
}
