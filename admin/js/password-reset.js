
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
let recoveryCheckFinished = false;
let passwordUpdateInProgress = false;

// ======================================
// RECOVERY URL CHECK
// ======================================

function hasRecoveryCallback() {

    const searchParams = new URLSearchParams(
        window.location.search
    );

    const hashParams = new URLSearchParams(
        window.location.hash.replace(/^#/, "")
    );

    return (
        searchParams.get("type") === "recovery" ||
        hashParams.get("type") === "recovery" ||
        Boolean(searchParams.get("code"))
    );
}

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
// ENABLE RECOVERY
// ======================================

function enableRecovery() {

    recoveryReady = true;

    resetButton.disabled = false;

    showMessage(
        "Recovery link verified. You can now create a new password.",
        "success"
    );
}

// ======================================
// AUTH STATE LISTENER
// ======================================

const {
    data: authListener
} = supabase.auth.onAuthStateChange((event, session) => {

    if (!session) {
        return;
    }

    if (event === "PASSWORD_RECOVERY") {

        enableRecovery();

        return;
    }

    // PKCE recovery callback.
    // Only accept SIGNED_IN when a recovery callback URL is present.

    if (
        event === "SIGNED_IN" &&
        hasRecoveryCallback()
    ) {
        enableRecovery();
    }

});

// ======================================
// INITIALIZE RECOVERY
// ======================================

async function initializeRecovery() {

    resetButton.disabled = true;

    showMessage(
        "Verifying your recovery link. Please wait...",
        "success"
    );

    try {

        const {
            data: sessionData,
            error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!sessionData.session) {

            showMessage(
                "This password reset link is invalid or expired. Please request a new reset email."
            );

            return;
        }

        const {
            data: userData,
            error: userError
        } = await supabase.auth.getUser();

        if (userError || !userData.user) {
            throw new Error("RECOVERY_USER_VERIFICATION_FAILED");
        }

        // PASSWORD_RECOVERY event may arrive during initialization.
        if (recoveryReady) {
            return;
        }

        // Accept a verified PKCE recovery callback.
        if (hasRecoveryCallback()) {

            enableRecovery();

            return;
        }

        showMessage(
            "Recovery link could not be verified. Please open the latest password reset email link."
        );

    } catch (error) {

        console.error("Recovery verification failed:", error);

        showMessage(
            "Unable to verify the recovery link. Please request a new one."
        );

    } finally {

        recoveryCheckFinished = true;

    }
}

// ======================================
// UPDATE PASSWORD
// ======================================

resetForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!recoveryReady || !recoveryCheckFinished) {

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

        showMessage(
            "The passwords do not match."
        );

        return;
    }

    passwordUpdateInProgress = true;

    setLoading(true);

    try {

        const {
            data,
            error
        } = await supabase.auth.updateUser({
            password: password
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

    if (authListener?.subscription) {
        authListener.subscription.unsubscribe();
    }

});

// ======================================
// START
// ======================================

initializeRecovery();
