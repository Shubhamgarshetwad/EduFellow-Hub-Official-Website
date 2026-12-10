
/* =========================================
   EDUFELLOW HUB
   Main JavaScript
   Learn • Lead • Transform
========================================= */

"use strict";

document.addEventListener("DOMContentLoaded", () => {

    // 1. UPDATE FOOTER YEAR

    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // 2. SMOOTH SCROLL FOR INTERNAL LINKS

    const internalLinks = document.querySelectorAll('a[href^="#"]');

    internalLinks.forEach((link) => {

        link.addEventListener("click", (event) => {

            const targetId = link.getAttribute("href");

            if (!targetId || targetId === "#") {
                return;
            }

            const target = document.querySelector(targetId);

            if (target) {

                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            }

        });

    });


    // 3. MOBILE HAMBURGER NAVIGATION

    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {

            const isOpen = navLinks.classList.toggle("open");

            menuToggle.classList.toggle("active", isOpen);

            menuToggle.setAttribute("aria-expanded", String(isOpen));

            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Close navigation menu" : "Open navigation menu"
            );

        });


        navLinks.querySelectorAll("a").forEach((link) => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("open");
                menuToggle.classList.remove("active");

                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Open navigation menu");

            });

        });


        document.addEventListener("keydown", (event) => {

            if (event.key === "Escape") {

                navLinks.classList.remove("open");
                menuToggle.classList.remove("active");

                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Open navigation menu");

            }

        });

    }


    // 4. TOAST NOTIFICATION SYSTEM

    const toastContainer = document.getElementById("toast-container");

    function showToast(message, type = "info") {

        if (!toastContainer) {
            console.warn("Toast container not found.");
            return;
        }

        const toast = document.createElement("div");
        toast.className = `toast ${type}`;

        const content = document.createElement("span");
        content.className = "toast-content";
        content.textContent = message;

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "toast-close";
        closeButton.textContent = "×";
        closeButton.setAttribute("aria-label", "Close notification");

        toast.appendChild(content);
        toast.appendChild(closeButton);

        toastContainer.appendChild(toast);

        // Show notification

        requestAnimationFrame(() => {
            toast.classList.add("show");
        });

        // Remove notification

        let removeTimer;

        function removeToast() {

            clearTimeout(removeTimer);

            toast.classList.remove("show");

            setTimeout(() => {
                toast.remove();
            }, 300);

        }

        closeButton.addEventListener("click", removeToast);

        removeTimer = setTimeout(removeToast, 4500);

    }


    // 5. CONTACT FORM SUBMISSION HANDLING

    const contactForm = document.getElementById("contact-form");
    const formNotice = document.querySelector(".form-notice");

    if (contactForm) {

        contactForm.addEventListener("submit", (event) => {

            event.preventDefault();

            const currentLanguage = document.documentElement.lang;

            let message;

            if (currentLanguage === "mr") {

                message =
                    "तुमची माहिती फॉर्ममध्ये सुरक्षित आहे. संदेश पाठवण्याची सुविधा अद्याप कार्यान्वित केलेली नाही.";

            } else {

                message =
                    "Your information is still in the form. Message submission is not available yet.";

            }

            if (formNotice) {
                formNotice.textContent = message;
            }

            // Show informational notification

            showToast(message, "info");

            console.log(
                "Contact form submission prevented. Backend is not connected yet."
            );

        });

    }


    // 6. CONSOLE MESSAGE

    console.log(
        "EduFellow Hub JavaScript Loaded Successfully!"
    );

});
