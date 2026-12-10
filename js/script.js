
"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const languageButton = document.querySelector(".language-switcher");

    // Get saved language; default is English
    let currentLanguage = "en";

    try {
        const savedLanguage = localStorage.getItem("edufellow-language");

        if (savedLanguage === "en" || savedLanguage === "mr") {
            currentLanguage = savedLanguage;
        }
    } catch (error) {
        console.warn("Language preference storage is unavailable.");
    }

    // Preserve nested elements such as decorative arrows
    function updateText(element, text) {
        const textNodes = Array.from(element.childNodes).filter(
            node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
        );

        if (textNodes.length > 0) {
            textNodes[0].textContent = text;
            textNodes.slice(1).forEach(node => node.textContent = "");
        } else {
            element.textContent = text;
        }
    }

    function updateLanguage(language) {

        currentLanguage = language;

        // Update HTML language
        document.documentElement.lang = language;

        // Translate elements with data-en and data-mr
        document.querySelectorAll("[data-en][data-mr]").forEach(element => {
            const translatedText = element.dataset[language];

            if (translatedText !== undefined) {
                updateText(element, translatedText);
            }
        });

        // Translate elements using data-i18n keys
        document.querySelectorAll("[data-i18n]").forEach(element => {
            const key = element.dataset.i18n;

            const translations = {
                home: { en: "Home", mr: "मुख्यपृष्ठ" },
                about: { en: "About Us", mr: "आमच्याबद्दल" },
                opportunities: { en: "Opportunities", mr: "संधी" },
                programs: { en: "Programs", mr: "उपक्रम" },
                contact: { en: "Contact", mr: "संपर्क" },
                join: { en: "Join Us", mr: "आमच्यात सहभागी व्हा" }
            };

            if (translations[key]) {
                updateText(element, translations[key][language]);
            }
        });

        // Translate placeholders
        document.querySelectorAll("[data-placeholder-en][data-placeholder-mr]").forEach(element => {
            element.placeholder = element.dataset[`placeholder${language.toUpperCase()}`];
        });

        // Update language switcher
        if (languageButton) {
            languageButton.textContent = language === "en" ? "मराठी" : "English";
            languageButton.setAttribute("aria-pressed", String(language === "mr"));
            languageButton.setAttribute(
    "aria-label",
    language === "en" ? "Switch language to Marathi" : "भाषा इंग्रजीमध्ये बदला"
);
        }

        // Save language preference
        try {
            localStorage.setItem("edufellow-language", language);
        } catch (error) {
            console.warn("Could not save language preference.");
        }
    }

    // Language switch button
    if (languageButton) {
        languageButton.addEventListener("click", () => {
            const nextLanguage = currentLanguage === "en" ? "mr" : "en";
            updateLanguage(nextLanguage);
        });
    }

    // Apply saved language on page load
    updateLanguage(currentLanguage);

    console.log("EduFellow Hub Language System Loaded Successfully!");

});
