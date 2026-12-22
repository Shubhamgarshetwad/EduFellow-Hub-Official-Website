
"use strict";

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

import {
    SUPABASE_URL,
    SUPABASE_ANON_KEY
} from "../supabase-config.js";

// ======================================
// SUPABASE CLIENT
// ======================================

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
            flowType: "pkce"
        }
    }
);

// ======================================
// DOM ELEMENTS
// ======================================

const loading = document.getElementById("dashboard-loading");
const dashboardContent = document.getElementById("dashboard-content");
const dashboardMessage = document.getElementById("dashboard-message");

const adminName = document.getElementById("admin-name");
const adminRole = document.getElementById("admin-role");
const logoutButton = document.getElementById("logout-button");
const adminYear = document.getElementById("admin-year");

const welcomeAdminName = document.getElementById("welcome-admin-name");
const settingsAdminName = document.getElementById("settings-admin-name");
const settingsAdminRole = document.getElementById("settings-admin-role");
const profileAvatar = document.querySelector(".profile-avatar");

const sidebar = document.getElementById("admin-sidebar");
const mobileMenuButton = document.getElementById("mobile-menu-button");

if (
    !loading ||
    !dashboardContent ||
    !dashboardMessage ||
    !adminName ||
    !adminRole ||
    !logoutButton ||
    !adminYear
) {
    throw new Error("Required dashboard elements are missing.");
}

adminYear.textContent = new Date().getFullYear();

// ======================================
// LANGUAGE SYSTEM
// ======================================

let currentLanguage = "en";

try {
    const savedLanguage = localStorage.getItem("edufellow-language");

    if (savedLanguage === "en" || savedLanguage === "mr") {
        currentLanguage = savedLanguage;
    }
} catch {
    currentLanguage = "en";
}

function translate(en, mr) {
    return currentLanguage === "en" ? en : mr;
}

function applyDashboardLanguage() {

    document.documentElement.lang = currentLanguage;

    document.querySelectorAll("[data-en][data-mr]").forEach(element => {
        element.textContent = element.dataset[currentLanguage];
    });

    if (adminRole.dataset.role) {
        adminRole.textContent = getRoleLabel(adminRole.dataset.role);
    }

    if (settingsAdminRole && adminRole.dataset.role) {
        settingsAdminRole.textContent = getRoleLabel(adminRole.dataset.role);
    }

    if (dashboardMessage.dataset.en && dashboardMessage.dataset.mr) {
        dashboardMessage.textContent = translate(
            dashboardMessage.dataset.en,
            dashboardMessage.dataset.mr
        );
    }

    if (mobileMenuButton) {
        mobileMenuButton.setAttribute(
            "aria-label",
            translate("Toggle navigation", "नेव्हिगेशन उघडा किंवा बंद करा")
        );
    }
}

function getRoleLabel(role) {

    const roles = {
        super_admin: {
            en: "Super Admin",
            mr: "मुख्य प्रशासक"
        },
        secondary_admin: {
            en: "Secondary Admin",
            mr: "दुय्यम प्रशासक"
        }
    };

    return roles[role]
        ? roles[role][currentLanguage]
        : translate("Unknown Role", "अज्ञात भूमिका");
}

// ======================================
// LANGUAGE CHANGE EVENT
// ======================================

window.addEventListener("storage", event => {

    if (event.key !== "edufellow-language") {
        return;
    }

    if (event.newValue === "en" || event.newValue === "mr") {
        currentLanguage = event.newValue;
        applyDashboardLanguage();
    }

});

// ======================================
// MESSAGE SYSTEM
// ======================================

function showMessage(en, mr, type = "error") {

    dashboardMessage.textContent = translate(en, mr);

    dashboardMessage.dataset.en = en;
    dashboardMessage.dataset.mr = mr;

    dashboardMessage.className = `login-message ${type}`;
}

function clearMessage() {

    dashboardMessage.textContent = "";

    delete dashboardMessage.dataset.en;
    delete dashboardMessage.dataset.mr;

    dashboardMessage.className = "login-message";
}

// ======================================
// MOBILE SIDEBAR
// ======================================

function closeMobileSidebar() {

    if (!sidebar || !mobileMenuButton) {
        return;
    }

    sidebar.classList.remove("mobile-open");

    mobileMenuButton.setAttribute("aria-expanded", "false");
}

function toggleMobileSidebar() {

    if (!sidebar || !mobileMenuButton) {
        return;
    }

    const isOpen = sidebar.classList.toggle("mobile-open");

    mobileMenuButton.setAttribute(
        "aria-expanded",
        String(isOpen)
    );
}

if (sidebar && mobileMenuButton) {

    mobileMenuButton.addEventListener("click", toggleMobileSidebar);

    // Close menu after selecting a navigation link.

    sidebar.querySelectorAll(".admin-nav-link").forEach(link => {

        link.addEventListener("click", () => {

            closeMobileSidebar();

            sidebar.querySelectorAll(".admin-nav-link").forEach(navLink => {
                navLink.classList.remove("active");
            });

            link.classList.add("active");

        });

    });

    // Close menu with Escape key.

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeMobileSidebar();
        }

    });

    // Close mobile menu when switching to desktop width.

    window.addEventListener("resize", () => {

        if (window.innerWidth > 760) {
            closeMobileSidebar();
        }

    });

}

// ======================================
// REDIRECT
// ======================================

function redirectToLogin() {

    if (window.location.pathname.endsWith("/login.html")) {
        return;
    }

    window.location.replace("./login.html");
}

// ======================================
// LOADING SCREEN
// ======================================

function showLoading() {

    loading.hidden = false;
    dashboardContent.hidden = true;
}

function hideLoading() {

    loading.hidden = true;
}

// ======================================
// SESSION VERIFICATION
// ======================================

let verificationStarted = false;
let dashboardAuthorized = false;
let logoutInProgress = false;

async function verifyDashboardAccess() {

    if (verificationStarted) {
        return;
    }

    verificationStarted = true;

    showLoading();
    clearMessage();

    try {

        // 1. Check authenticated session.

        const {
            data: sessionData,
            error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError || !sessionData.session) {
            redirectToLogin();
            return;
        }

        // 2. Verify current user with Supabase Auth.

        const {
            data: userData,
            error: userError
        } = await supabase.auth.getUser();

        if (userError || !userData.user) {
            redirectToLogin();
            return;
        }

        const user = userData.user;

        // 3. Verify MFA Assurance Level.

        const {
            data: assuranceData,
            error: assuranceError
        } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (
            assuranceError ||
            !assuranceData ||
            assuranceData.currentLevel !== "aal2"
        ) {
            redirectToLogin();
            return;
        }

        // 4. Verify admin profile.

        const {
            data: profile,
            error: profileError
        } = await supabase
            .from("admin_profiles")
            .select("id, full_name, email, role, is_active")
            .eq("id", user.id)
            .maybeSingle();

        if (profileError || !profile) {
            throw new Error("PROFILE_NOT_FOUND");
        }

        // 5. Validate admin status and role.

        const allowedRoles = [
            "super_admin",
            "secondary_admin"
        ];

        if (
            profile.id !== user.id ||
            profile.is_active !== true ||
            !allowedRoles.includes(profile.role)
        ) {
            throw new Error("ACCESS_DENIED");
        }

        // 6. Display authorized admin information.

        const displayName = profile.full_name || "Admin";
        const roleLabel = getRoleLabel(profile.role);

        adminName.textContent = displayName;
        adminRole.dataset.role = profile.role;
        adminRole.textContent = roleLabel;

        if (welcomeAdminName) {
            welcomeAdminName.textContent = displayName;
        }

        if (settingsAdminName) {
            settingsAdminName.textContent = displayName;
        }

        if (settingsAdminRole) {
            settingsAdminRole.textContent = roleLabel;
        }

        if (profileAvatar) {
            profileAvatar.textContent = displayName
                .trim()
                .charAt(0)
                .toUpperCase() || "A";
        }

        dashboardAuthorized = true;

        applyDashboardLanguage();

        hideLoading();
        dashboardContent.hidden = false;

    } catch (error) {

        console.error("Dashboard verification failed:", error);

        dashboardAuthorized = false;

        hideLoading();
        dashboardContent.hidden = true;

        showMessage(
            "Unable to verify your secure session. Please sign in again.",
            "तुमचे सुरक्षित Session तपासता आले नाही. कृपया पुन्हा Login करा."
        );

        await supabase.auth.signOut();

        redirectToLogin();

    } finally {

        verificationStarted = false;

    }
}

// ======================================
// AUTH STATE MONITORING
// ======================================

const {
    data: authListener
} = supabase.auth.onAuthStateChange((event) => {

    if (
        event === "SIGNED_OUT" &&
        !logoutInProgress
    ) {
        dashboardAuthorized = false;
        redirectToLogin();
    }

});

// ======================================
// SECURE LOGOUT
// ======================================

logoutButton.addEventListener("click", async () => {

    if (logoutInProgress) {
        return;
    }

    logoutInProgress = true;

    logoutButton.disabled = true;

    logoutButton.textContent = translate(
        "Signing out...",
        "Logout होत आहे..."
    );

    try {

        const { error } = await supabase.auth.signOut();

        if (error) {
            throw error;
        }

        dashboardAuthorized = false;

        redirectToLogin();

    } catch (error) {

        console.error("Logout failed:", error);

        logoutInProgress = false;

        showMessage(
            "Logout failed. Please try again.",
            "Logout अयशस्वी झाले. कृपया पुन्हा प्रयत्न करा."
        );

        logoutButton.disabled = false;

        logoutButton.textContent = translate(
            "Secure Logout",
            "सुरक्षित Logout"
        );

    }

});

// ======================================
// CLEANUP
// ======================================

window.addEventListener("pagehide", () => {

    if (authListener && authListener.subscription) {
        authListener.subscription.unsubscribe();
    }

});

// ======================================
// INITIALIZE DASHBOARD
// ======================================

applyDashboardLanguage();

verifyDashboardAccess();
