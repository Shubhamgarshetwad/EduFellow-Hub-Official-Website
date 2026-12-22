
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

const loginForm = document.getElementById("admin-login-form");
const emailInput = document.getElementById("admin-email");
const passwordInput = document.getElementById("admin-password");

const loginMessage = document.getElementById("login-message");
const loginSubmit = document.getElementById("login-submit");

const togglePassword = document.getElementById("toggle-password");
const forgotPassword = document.getElementById("forgot-password");

const mfaSection = document.getElementById("mfa-section");
const mfaCode = document.getElementById("mfa-code");
const verifyMfaButton = document.getElementById("verify-mfa");

const languageEnglish = document.getElementById("language-en");
const languageMarathi = document.getElementById("language-mr");

const adminYear = document.getElementById("admin-year");

if (
    !loginForm ||
    !emailInput ||
    !passwordInput ||
    !loginMessage ||
    !loginSubmit ||
    !togglePassword ||
    !forgotPassword ||
    !mfaSection ||
    !mfaCode ||
    !verifyMfaButton ||
    !languageEnglish ||
    !languageMarathi ||
    !adminYear
) {
    throw new Error("Required login page elements are missing.");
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

let mfaMode = "login";

function updateMfaLanguage() {

    const heading = mfaSection.querySelector("h2");
    const description = mfaSection.querySelector("p");
    const label = mfaSection.querySelector("label");

    if (!heading || !description || !label) {
        return;
    }

    if (mfaMode === "setup") {

        heading.textContent =
            currentLanguage === "en"
                ? "Set Up Two-Factor Authentication"
                : "दुहेरी सुरक्षा सुरू करा";

        description.textContent =
            currentLanguage === "en"
                ? "Scan this QR code using your Authenticator App. Then enter the 6-digit code."
                : "Authenticator App वापरून हा QR Code Scan करा. त्यानंतर 6 अंकी Code टाका.";

        label.textContent =
            currentLanguage === "en"
                ? "Setup Verification Code"
                : "सेटअप पडताळणी कोड";

    } else {

        heading.textContent =
            currentLanguage === "en"
                ? "Two-Factor Verification"
                : "दुहेरी सुरक्षा पडताळणी";

        description.textContent =
            currentLanguage === "en"
                ? "Enter the 6-digit code from your Authenticator App."
                : "Authenticator App मधील 6 अंकी Code टाका.";

        label.textContent =
            currentLanguage === "en"
                ? "Verification Code"
                : "पडताळणी कोड";
    }

    verifyMfaButton.textContent =
        mfaMode === "setup"
            ? (
                currentLanguage === "en"
                    ? "Enable MFA & Continue"
                    : "MFA सुरू करा आणि पुढे जा"
            )
            : (
                currentLanguage === "en"
                    ? "Verify & Continue"
                    : "पडताळणी करून पुढे जा"
            );
}

function applyLanguage(language) {

    currentLanguage = language;

    try {
        localStorage.setItem("edufellow-language", language);
    } catch {
        // Continue without local storage.
    }

    document.documentElement.lang = language;

    document.querySelectorAll("[data-en][data-mr]").forEach(element => {

        element.textContent = element.dataset[language];

    });

    emailInput.placeholder =
        language === "en"
            ? "Enter your email"
            : "तुमचा ईमेल टाका";

    passwordInput.placeholder =
        language === "en"
            ? "Enter your password"
            : "तुमचा पासवर्ड टाका";

    mfaCode.placeholder = "000000";

    togglePassword.textContent =
        passwordInput.type === "password"
            ? (language === "en" ? "Show" : "दाखवा")
            : (language === "en" ? "Hide" : "लपवा");

    togglePassword.setAttribute(
        "aria-label",
        passwordInput.type === "password"
            ? (language === "en" ? "Show password" : "पासवर्ड दाखवा")
            : (language === "en" ? "Hide password" : "पासवर्ड लपवा")
    );

    languageEnglish.classList.toggle("active", language === "en");
    languageMarathi.classList.toggle("active", language === "mr");

    updateMfaLanguage();
}

languageEnglish.addEventListener("click", () => {
    applyLanguage("en");
});

languageMarathi.addEventListener("click", () => {
    applyLanguage("mr");
});

// ======================================
// MESSAGE SYSTEM
// ======================================

function showMessage(en, mr, type = "error") {

    loginMessage.textContent =
        currentLanguage === "en" ? en : mr;

    loginMessage.className = `login-message ${type}`;
}

function clearMessage() {
    loginMessage.textContent = "";
    loginMessage.className = "login-message";
}

// ======================================
// PASSWORD VISIBILITY
// ======================================

togglePassword.addEventListener("click", () => {

    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";

    applyLanguage(currentLanguage);

});

// ======================================
// BUTTON LOADING
// ======================================

function setLoading(button, loading, enText, mrText) {

    button.disabled = loading;

    button.textContent = loading
        ? (
            currentLanguage === "en"
                ? "Please wait..."
                : "कृपया थांबा..."
        )
        : (
            currentLanguage === "en"
                ? enText
                : mrText
        );
}

// ======================================
// MFA STATE
// ======================================

let activeFactorId = null;
let activeChallengeId = null;

let loginInProgress = false;
let verificationInProgress = false;

// ======================================
// MFA CLEANUP
// ======================================

function clearMfaArtifacts() {

    const qrContainer = document.getElementById("mfa-qr-container");

    if (qrContainer) {
        qrContainer.replaceChildren();
        qrContainer.remove();
    }

    mfaCode.value = "";

    activeFactorId = null;
    activeChallengeId = null;
}

function showMfaScreen(mode) {

    mfaMode = mode;

    loginForm.hidden = true;
    mfaSection.hidden = false;

    const qrContainer = document.getElementById("mfa-qr-container");

    if (qrContainer) {
        qrContainer.hidden = mode !== "setup";
    }

    updateMfaLanguage();

    mfaCode.value = "";
    mfaCode.focus();
}

// ======================================
// MFA QR DISPLAY
// ======================================

function displayMfaQr(qrCode, secret) {

    let container = document.getElementById("mfa-qr-container");

    if (!container) {

        container = document.createElement("div");

        container.id = "mfa-qr-container";
        container.style.textAlign = "center";
        container.style.margin = "20px 0";

        mfaSection.insertBefore(container, mfaCode);
    }

    container.replaceChildren();

    const image = document.createElement("img");

    image.alt = "Authenticator setup QR code";

    // Supabase normally returns an image Data URI.
    // Do not encode an existing Data URI again.

    if (qrCode.startsWith("data:image/")) {

        image.src = qrCode;

    } else {

        image.src =
            "data:image/svg+xml;charset=utf-8," +
            encodeURIComponent(qrCode);
    }

    image.style.width = "200px";
    image.style.maxWidth = "100%";
    image.style.background = "#ffffff";
    image.style.padding = "10px";
    image.style.borderRadius = "12px";

    const secretLabel = document.createElement("p");

    secretLabel.textContent =
        currentLanguage === "en"
            ? "Manual setup key (keep it private):"
            : "मॅन्युअल सेटअप Key (गुप्त ठेवा):";

    const secretText = document.createElement("code");

    secretText.textContent = secret;

    secretText.style.display = "block";
    secretText.style.overflowWrap = "anywhere";
    secretText.style.padding = "10px";
    secretText.style.userSelect = "all";

    container.append(
        image,
        secretLabel,
        secretText
    );

    container.hidden = false;
}

// ======================================
// PROFILE AUTHORIZATION
// ======================================

async function verifyAdminProfile(user) {

    const { data: profile, error } = await supabase
        .from("admin_profiles")
        .select("id, role, is_active")
        .eq("id", user.id)
        .maybeSingle();

    if (error || !profile) {
        throw new Error("PROFILE_NOT_FOUND");
    }

    const allowedRoles = [
        "super_admin",
        "secondary_admin"
    ];

    if (
        profile.is_active !== true ||
        !allowedRoles.includes(profile.role)
    ) {
        throw new Error("ACCESS_DENIED");
    }

    return profile;
}

// ======================================
// MFA COMPLETION
// ======================================

async function completeMfaLogin() {

    const {
        data: assuranceData,
        error: assuranceError
    } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (
        assuranceError ||
        !assuranceData ||
        assuranceData.currentLevel !== "aal2"
    ) {
        throw new Error("MFA_NOT_VERIFIED");
    }

    const {
        data: userData,
        error: userError
    } = await supabase.auth.getUser();

    if (userError || !userData.user) {
        throw new Error("USER_NOT_FOUND");
    }

    await verifyAdminProfile(userData.user);

    clearMfaArtifacts();

    window.location.replace("./dashboard.html");
}

// ======================================
// MFA ENROLLMENT
// ======================================

async function startMfaEnrollment() {

    // Find abandoned, unverified TOTP factors.

    const {
        data: factorData,
        error: factorError
    } = await supabase.auth.mfa.listFactors();

    if (factorError) {
        throw factorError;
    }

    const unverifiedFactors = (factorData.totp || []).filter(
        factor => factor.status === "unverified"
    );

    // These are unverified factors belonging to the
    // currently authenticated user only.

    for (const factor of unverifiedFactors) {

        const { error } = await supabase.auth.mfa.unenroll({
            factorId: factor.id
        });

        if (error) {
            throw error;
        }
    }

    const {
        data,
        error
    } = await supabase.auth.mfa.enroll({

        factorType: "totp",

        friendlyName: "EduFellow Hub Admin Authenticator"

    });

    if (error) {
        throw error;
    }

    if (
        !data ||
        !data.id ||
        !data.totp ||
        !data.totp.qr_code ||
        !data.totp.secret
    ) {
        throw new Error("MFA_SETUP_FAILED");
    }

    activeFactorId = data.id;

    const {
        data: challengeData,
        error: challengeError
    } = await supabase.auth.mfa.challenge({

        factorId: activeFactorId

    });

    if (challengeError) {
        throw challengeError;
    }

    activeChallengeId = challengeData.id;

    showMfaScreen("setup");

    displayMfaQr(
        data.totp.qr_code,
        data.totp.secret
    );
}

// ======================================
// LOGIN
// ======================================

loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (loginInProgress) {
        return;
    }

    clearMessage();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {

        showMessage(
            "Enter your email and password.",
            "तुमचा ईमेल आणि पासवर्ड टाका."
        );

        return;
    }

    loginInProgress = true;

    setLoading(
        loginSubmit,
        true,
        "Secure Login",
        "सुरक्षित Login"
    );

    try {

        const {
            data,
            error
        } = await supabase.auth.signInWithPassword({

            email,
            password

        });

        if (error) {
    console.error("Supabase sign-in error:", {
        message: error.message,
        status: error.status,
        code: error.code
    });

    throw new Error("LOGIN_FAILED");
}

if (!data.user) {
    console.error("Supabase returned no user.");
    throw new Error("LOGIN_FAILED");
}

        // Verify admin authorization before MFA enrollment.

        await verifyAdminProfile(data.user);

        const {
            data: factorData,
            error: factorError
        } = await supabase.auth.mfa.listFactors();

        if (factorError) {
            throw factorError;
        }

        const verifiedFactor = (factorData.totp || []).find(
            factor => factor.status === "verified"
        );

        if (!verifiedFactor) {

            await startMfaEnrollment();

            return;
        }

        activeFactorId = verifiedFactor.id;

        const {
            data: challengeData,
            error: challengeError
        } = await supabase.auth.mfa.challenge({

            factorId: activeFactorId

        });

        if (challengeError) {
            throw challengeError;
        }

        activeChallengeId = challengeData.id;

        showMfaScreen("login");

    } catch (error) {

        console.error("Admin login failed:", error);

        clearMfaArtifacts();

        mfaSection.hidden = true;
        loginForm.hidden = false;

        await supabase.auth.signOut();

        showMessage(
            "Login could not be completed. Check your credentials or contact the Super Admin.",
            "Login पूर्ण झाले नाही. तुमची माहिती तपासा किंवा Super Admin शी संपर्क साधा."
        );

    } finally {

        loginInProgress = false;

        setLoading(
            loginSubmit,
            false,
            "Secure Login",
            "सुरक्षित Login"
        );
    }

});

// ======================================
// MFA VERIFICATION
// ======================================

async function verifyMfa() {

    if (verificationInProgress) {
        return;
    }

    clearMessage();

    const code = mfaCode.value.trim();

    if (!/^[0-9]{6}$/.test(code)) {

        showMessage(
            "Enter a valid 6-digit authenticator code.",
            "योग्य 6 अंकी Authenticator Code टाका."
        );

        return;
    }

    if (!activeFactorId || !activeChallengeId) {

        showMessage(
            "Verification session expired. Please sign in again.",
            "पडताळणी Session संपले आहे. पुन्हा Login करा."
        );

        return;
    }

    verificationInProgress = true;

    setLoading(
        verifyMfaButton,
        true,
        "Verify & Continue",
        "पडताळणी करून पुढे जा"
    );

    try {

        const { error } = await supabase.auth.mfa.verify({

            factorId: activeFactorId,

            challengeId: activeChallengeId,

            code

        });

        if (error) {

            // Request a fresh challenge for another attempt.

            const {
                data: challengeData,
                error: challengeError
            } = await supabase.auth.mfa.challenge({

                factorId: activeFactorId

            });

            if (!challengeError && challengeData) {
                activeChallengeId = challengeData.id;
            }

            showMessage(
                "Incorrect or expired code. Please try again.",
                "Code चुकीचा आहे किंवा कालबाह्य झाला आहे. पुन्हा प्रयत्न करा."
            );

            mfaCode.value = "";
            mfaCode.focus();

            return;
        }

        await completeMfaLogin();

    } catch (error) {

        console.error("MFA verification failed:", error);

        showMessage(
            "Verification failed. Please sign in again.",
            "पडताळणी अयशस्वी झाली. पुन्हा Login करा."
        );

        await supabase.auth.signOut();

        clearMfaArtifacts();

        mfaSection.hidden = true;
        loginForm.hidden = false;

    } finally {

        verificationInProgress = false;

        setLoading(
            verifyMfaButton,
            false,
            mfaMode === "setup"
                ? "Enable MFA & Continue"
                : "Verify & Continue",
            mfaMode === "setup"
                ? "MFA सुरू करा आणि पुढे जा"
                : "पडताळणी करून पुढे जा"
        );
    }

}

verifyMfaButton.addEventListener("click", verifyMfa);

mfaCode.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        event.preventDefault();
        verifyMfa();
    }

});

// ======================================
// FORGOT PASSWORD
// ======================================

forgotPassword.addEventListener("click", async () => {

    clearMessage();

    const email = emailInput.value.trim();

    if (!email) {

        showMessage(
            "Enter your registered email address first.",
            "प्रथम तुमचा Registered Email Address टाका."
        );

        emailInput.focus();

        return;
    }

    forgotPassword.disabled = true;

    try {

        const redirectUrl =
    "https://6b2ac654f2a9cef7f5544e5f--edufellow-hub-official-website.netlify.app/admin/reset-password.html";

        const { error } = await supabase.auth.resetPasswordForEmail(
            email,
            {
                redirectTo: redirectUrl
            }
        );

        if (error) {
            throw error;
        }

        showMessage(
            "If the account exists, a password reset email will be sent.",
            "Account उपलब्ध असल्यास Password Reset Email पाठवला जाईल.",
            "success"
        );

    } catch (error) {

        console.error("Password reset request failed:", error);

        showMessage(
            "Password reset could not be started. Please try again later.",
            "Password Reset सुरू करता आले नाही. पुन्हा प्रयत्न करा."
        );

    } finally {

        forgotPassword.disabled = false;
    }

});

// ======================================
// INITIALIZE
// ======================================

applyLanguage(currentLanguage);