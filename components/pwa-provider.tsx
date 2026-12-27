"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { UpdateNotification } from "@/components/update-notification";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface PWAState {
  isInstalled: boolean;
  isInstallable: boolean;
  isOffline: boolean;
  isOnline: boolean;
  showInstallPrompt: () => Promise<void>;
  checkForUpdate: () => Promise<void>;
  hasUpdate: boolean;
  updateApp: () => void;
}

const PWAContext = createContext<PWAState | null>(null);

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function subscribeStandalone(callback: () => void) {
  const mql = window.matchMedia("(display-mode: standalone)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

export function PWAProvider({ children }: { children: ReactNode }) {
  const [installedOverride, setInstalledOverride] = useState(false);
  const [isInstallable, setIsInstallable] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [hasUpdate, setHasUpdate] = useState(false);
  const userRequestedUpdateRef = useRef(false);
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    () => window.matchMedia("(display-mode: standalone)").matches,
    () => false
  );
  const isInstalled = isStandalone || installedOverride;
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => navigator.onLine,
    () => true
  );

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setInstalledOverride(true);
      setIsInstallable(false);
      setInstallPrompt(null);
    };

    let refreshing = false;
    const handleControllerChange = () => {
      if (!userRequestedUpdateRef.current || refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    const cacheLoadedAssets = async () => {
      try {
        const registration = await navigator.serviceWorker.ready;
        const worker = registration.active;
        if (!worker) return;
        const urls = performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter(
            (name) =>
              name.startsWith(`${window.location.origin}/_next/static/`) ||
              name.startsWith(`${window.location.origin}/icons/`)
          );
        if (urls.length > 0) {
          worker.postMessage({ type: "CACHE_ASSETS", urls });
        }
      } catch {
        // Non-critical offline warm-up.
      }
    };

    const registerServiceWorker = async () => {
      if (!("serviceWorker" in navigator)) return;
      if (process.env.NODE_ENV !== "production") {
        // Avoid stale CSS/JS caches from older dev service workers.
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
        return;
      }
      try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        if (registration.waiting && navigator.serviceWorker.controller) {
          setHasUpdate(true);
        }
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              setHasUpdate(true);
            }
          });
        });
        navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
        void cacheLoadedAssets();
      } catch (error) {
        console.error("SW registration failed:", error);
      }
    };

    void registerServiceWorker();
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      }
    };
  }, []);

  const showInstallPrompt = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      setIsInstallable(false);
    } catch (error) {
      console.error("Error showing install prompt:", error);
    }
  };

  const checkForUpdate = async () => {
    if (!("serviceWorker" in navigator)) return;
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update();
  };

  const updateApp = () => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.getRegistration().then((registration) => {
      if (registration?.waiting) {
        userRequestedUpdateRef.current = true;
        registration.waiting.postMessage({ type: "SKIP_WAITING" });
      }
    });
  };

  return (
    <PWAContext.Provider
      value={{
        isInstalled,
        isInstallable,
        isOffline: !isOnline,
        isOnline,
        showInstallPrompt,
        checkForUpdate,
        hasUpdate,
        updateApp,
      }}
    >
      {children}
      <UpdateNotification
        hasUpdate={hasUpdate}
        onUpdate={updateApp}
        onCheckUpdate={checkForUpdate}
      />
    </PWAContext.Provider>
  );
}

export function usePWA(): PWAState {
  const ctx = useContext(PWAContext);
  if (!ctx) {
    throw new Error("usePWA must be used within a PWAProvider");
  }
  return ctx;
}
