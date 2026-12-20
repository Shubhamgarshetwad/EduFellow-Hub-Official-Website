
"use strict";

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

import {
    SUPABASE_URL,
    SUPABASE_ANON_KEY
} from "../supabase-config.js";

// Supabase Client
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

// Elements
const resetForm = document.getElementById("reset-password-form");
const newPassword = document.getElementById("new-password");
const confirmPassword = document.getElementById("confirm-password");
const resetMessage = document.getElementById("reset-message");
const resetButton = document.getElementById("reset-submit");

document.getElementById("admin-year").textContent =
    new Date().getFullYear();

// Recovery session status
let recoveryReady = false;

// Message
function showMessage(message, type = "error") {
    resetMessage.textContent = message;
    resetMessage.className = `login-message ${type}`;
}

// Loading
function setLoading(loading) {
    resetButton.disabled = loading;

    resetButton.textContent = loading
        ? "Please wait..."
        : "Update Password";
}

// Listen for password recovery
supabase.auth.onAuthStateChange((event, session) => {

    if (event === "PASSWORD_RECOVERY" && session) {
        recoveryReady = true;

        resetButton.disabled = false;

        showMessage(
            "Recovery link verified. You can now create a new password.",
            "success"
        );
    }

});

// Check existing recovery session
async function initializeRecovery() {

    resetButton.disabled = true;

    try {

        const { data, error } = await supabase.auth.getSession();

        if (error) {
            throw error;
        }

        if (!data.session) {

            showMessage(
                "This password reset link is invalid or expired. Please request a new reset email."
            );

            return;
        }

        // Wait for PASSWORD_RECOVERY event before allowing password change.
        if (!recoveryReady) {
            showMessage(
                "Verifying your recovery link. Please wait..."
            );
        }

    } catch (error) {

        showMessage(
            "Unable to verify the recovery link. Please request a new one."
        );

    }
}

// Update password
resetForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!recoveryReady) {

        showMessage(
            "Your recovery session is not verified. Please open the latest reset email link."
        );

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

    setLoading(true);

    try {

        const { error } = await supabase.auth.updateUser({
            password: password
        });

        if (error) {
            throw error;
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

        showMessage(
            "Password update failed. Please request a new reset link or try again."
        );

        setLoading(false);

    }

});

// Start
initializeRecovery();
