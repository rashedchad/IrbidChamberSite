// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Academy staff login page (academy-login.html). Academy staff only: POST /api/auth/academy-login (AcademyLoginController.cs).
// After login it opens the staff page the user came from, or the academy dashboard.
// Chamber staff log in on /staff-login/staff-login.html, merchants on /account/account.html.

const loginForm = document.getElementById("employeeLoginForm");
const emailInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginError = document.getElementById("loginError");

// The page to open after login: the "next" address (only inside this site), or the academy dashboard.
function nextPage() {
    const next = new URLSearchParams(window.location.search).get("next");
    return next && next.startsWith("/") && !next.startsWith("//") ? next : "/academy-dashboard/academy-dashboard.html";
}

function showError(text) {
    loginError.textContent = text;
    loginError.style.display = "block";
}

// إظهار / إخفاء كلمة المرور
togglePassword.addEventListener("click", function () {
    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        this.classList.remove("fa-eye");
        this.classList.add("fa-eye-slash");
    } else {
        passwordInput.type = "password";
        this.classList.remove("fa-eye-slash");
        this.classList.add("fa-eye");
    }
});

// تسجيل الدخول
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    loginError.style.display = "none";

    try {
        // The server accepts only academy staff accounts here.
        await api("/api/auth/academy-login", "POST", {
            email: emailInput.value.trim(),
            password: passwordInput.value
        });

        window.location.href = nextPage();
    } catch (error) {
        showError(error.message);
    }
});

// If an academy staff member is already logged in, go straight to the dashboard.
getMe().then(me => {
    if (me.isLoggedIn && me.role === "AcademyStaff") {
        window.location.href = nextPage();
    }
});
