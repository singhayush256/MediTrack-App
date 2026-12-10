/*
  MediTrack — Native Capacitor Bridge
  Provides safe hardware integrations (StatusBar, SplashScreen, Haptics, Back Button)
  with graceful no-op fallbacks when running as a PWA or in desktop browsers.
*/

const MediNative = {
    isNative() {
        return typeof window.Capacitor !== "undefined" &&
            typeof window.Capacitor.isNativePlatform === "function" &&
            window.Capacitor.isNativePlatform();
    },

    getPlugin(name) {
        if (typeof window.Capacitor === "undefined" || !window.Capacitor.Plugins) {
            return null;
        }
        return window.Capacitor.Plugins[name] || null;
    },

    async init() {
        const theme = localStorage.getItem("meditrack_theme") || "light";
        await this.syncStatusBar(theme);
        await this.hideSplash();
        this.initBackButton();
    },

    async syncStatusBar(theme) {
        const StatusBar = this.getPlugin("StatusBar");
        if (!StatusBar) return;
        try {
            await StatusBar.setOverlaysWebView({ overlay: false });
            if (theme === "dark") {
                await StatusBar.setBackgroundColor({ color: "#0f172a" });
                await StatusBar.setStyle({ style: "DARK" });
            } else {
                await StatusBar.setBackgroundColor({ color: "#ffffff" });
                await StatusBar.setStyle({ style: "LIGHT" });
            }
        } catch (e) {
            // Ignore on unsupported platforms
        }
    },

    async hideSplash() {
        const SplashScreen = this.getPlugin("SplashScreen");
        if (!SplashScreen) return;
        try {
            await SplashScreen.hide({ fadeOutDuration: 220 });
        } catch (e) {
            // Ignore
        }
    },

    async haptic(kind = "light") {
        const Haptics = this.getPlugin("Haptics");
        if (!Haptics) return;
        try {
            if (kind === "success" || kind === "warning" || kind === "error") {
                await Haptics.notification({ type: kind.toUpperCase() });
            } else if (kind === "medium") {
                await Haptics.impact({ style: "MEDIUM" });
            } else {
                await Haptics.impact({ style: "LIGHT" });
            }
        } catch (e) {
            // Ignore
        }
    },

    initBackButton() {
        const AppPlugin = this.getPlugin("App");
        if (!AppPlugin || typeof AppPlugin.addListener !== "function") return;

        let lastBackTime = 0;
        AppPlugin.addListener("backButton", ({ canGoBack }) => {
            // 1. Close active modal if open
            const activeModal = document.querySelector(".modal-backdrop.active");
            if (activeModal) {
                activeModal.classList.remove("active");
                return;
            }

            // 2. Close notification drawer if open
            const notifDrawer = document.getElementById("notif-drawer");
            if (notifDrawer && notifDrawer.classList.contains("active")) {
                notifDrawer.classList.remove("active");
                return;
            }

            // 3. Close mobile sidebar if open
            const sidebar = document.getElementById("sidebar");
            const overlay = document.getElementById("sidebar-overlay");
            if (sidebar && sidebar.classList.contains("mobile-open")) {
                sidebar.classList.remove("mobile-open");
                if (overlay) overlay.classList.remove("active");
                return;
            }

            const page = window.location.pathname.split("/").pop() || "index.html";
            const rootPages = ["index.html", "doctor.html", "login.html", "onboarding.html"];

            if (!rootPages.includes(page) && canGoBack) {
                window.history.back();
                return;
            }

            if (!rootPages.includes(page)) {
                window.location.href = "index.html";
                return;
            }

            const now = Date.now();
            if (now - lastBackTime < 2000) {
                AppPlugin.exitApp();
            } else {
                lastBackTime = now;
                if (typeof showToast === "function") {
                    showToast("Press back again to exit MediTrack", "info");
                }
            }
        });
    }
};

window.MediNative = MediNative;

document.addEventListener("DOMContentLoaded", () => {
    MediNative.init();
});
