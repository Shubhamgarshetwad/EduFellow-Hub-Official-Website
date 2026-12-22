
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

const resetForm = document.getElementById("reset-password-form");
const newPassword = document.getElementById("new-password");
const confirmPassword = document.getElementById("confirm-password");
const resetMessage = document.getElementById("reset-message");
const resetButton = document.getElementById("reset-submit");
const adminYear = document.getElementById("admin-year");

if (
    !resetForm ||
    !newPassword ||
    !confirmPassword ||
    !resetMessage ||
    !resetButton ||
    !adminYear
) {
    throw new Error("Required password reset elements are missing.");
}

adminYear.textContent = new Date().getFullYear();

// ======================================
// RECOVERY STATE
// ======================================

let recoveryReady = false;
let passwordUpdateInProgress = false;

// ======================================
// MESSAGE
// ======================================

function showMessage(message, type = "error") {
    resetMessage.textContent = message;
    resetMessage.className = `login-message ${type}`;
}

// ======================================
// LOADING
// ======================================

function setLoading(loading) {
    resetButton.disabled = loading;
    resetButton.textContent = loading
        ? "Please wait..."
        : "Update Password";
}

// ======================================
// VERIFY RECOVERY SESSION
// ======================================

async function verifyRecoverySession() {
    resetButton.disabled = true;

    showMessage(
        "Verifying your recovery link. Please wait...",
        "success"
    );

    try {
        // Allow Supabase time to process the URL callback.
        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!sessionData.session) {
            throw new Error("RECOVERY_SESSION_NOT_FOUND");
        }

        // Verify the authenticated user with Supabase.
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData.user) {
            throw userError || new Error("RECOVERY_USER_NOT_FOUND");
        }

        // Require a recovery callback in the current URL.
        const searchParams = new URLSearchParams(
            window.location.search
        );

        const hashParams = new URLSearchParams(
            window.location.hash.replace(/^#/, "")
        );

        const hasRecoveryType =
            searchParams.get("type") === "recovery" ||
            hashParams.get("type") === "recovery";

        const hasPkceCode = searchParams.has("code");

        if (!hasRecoveryType && !hasPkceCode) {
            throw new Error("RECOVERY_CALLBACK_MISSING");
        }

        recoveryReady = true;
        resetButton.disabled = false;

        showMessage(
            "Recovery link verified. You can now create a new password.",
            "success"
        );

        // Remove callback parameters from the visible address bar.
        window.history.replaceState(
            {},
            document.title,
            window.location.pathname
        );

    } catch (error) {
        console.error("Recovery verification failed:", error);

        recoveryReady = false;
        resetButton.disabled = true;

        showMessage(
            "This password reset link is invalid or expired. Please request a new reset email."
        );
    }
}

// ======================================
// AUTH STATE LISTENER
// ======================================

const { data: authListener } =
    supabase.auth.onAuthStateChange((event, session) => {

        if (
            event === "PASSWORD_RECOVERY" &&
            session
        ) {
            recoveryReady = true;
            resetButton.disabled = false;

            showMessage(
                "Recovery link verified. You can now create a new password.",
                "success"
            );
        }
    });

// ======================================
// UPDATE PASSWORD
// ======================================

resetForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!recoveryReady) {
        showMessage(
            "Your recovery session is not verified. Please open the latest reset email link."
        );
        return;
    }

    if (passwordUpdateInProgress) {
        return;
    }

    const password = newPassword.value;
    const confirmation = confirmPassword.value;

    if (password.length < 12) {
        showMessage(
            "Password must contain at least 12 characters."
        );
        return;
    }

    if (password !== confirmation) {
        showMessage("The passwords do not match.");
        return;
    }

    passwordUpdateInProgress = true;
    setLoading(true);

    try {
        // Confirm the recovery session is still valid.
        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError || !sessionData.session) {
            throw sessionError || new Error("RECOVERY_SESSION_EXPIRED");
        }

        const { data, error } = await supabase.auth.updateUser({
            password
        });

        if (error) {
            throw error;
        }

        if (!data.user) {
            throw new Error("PASSWORD_UPDATE_NOT_CONFIRMED");
        }

        recoveryReady = false;
        resetForm.reset();

        showMessage(
            "Password updated successfully. Please return to Admin Login.",
            "success"
        );

        resetButton.textContent = "Password Updated";
        resetButton.disabled = true;

        const loginLink = document.createElement("a");

        loginLink.href = "./login.html";
        loginLink.textContent = "Go to Admin Login";
        loginLink.className = "text-button";
        loginLink.style.display = "inline-block";
        loginLink.style.marginTop = "18px";

        resetForm.appendChild(loginLink);

    } catch (error) {
        console.error("Password update failed:", error);

        showMessage(
            "Password update failed. Please request a new reset link or try again."
        );

        setLoading(false);

    } finally {
        passwordUpdateInProgress = false;
    }
});

// ======================================
// CLEANUP
// ======================================

window.addEventListener("pagehide", () => {
    authListener?.subscription?.unsubscribe();
});

// ======================================
// START
// ======================================

// Start after Supabase client initialization.
verifyRecoverySession();
