// Merchant account page (account.html). Talks to AccountController.cs.
// - A guest sees the login / sign-up forms.
// - A logged-in merchant sees "my requests" and "my course registrations".
// Staff use their own login page (/academy-login/academy-login.html), not this one.

const guestView = document.getElementById("guestView");
const memberView = document.getElementById("memberView");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const tabLogin = document.getElementById("tabLogin");
const tabRegister = document.getElementById("tabRegister");
const accountError = document.getElementById("accountError");


// ========================================
// 1. التبديل بين تسجيل الدخول وإنشاء حساب
// ========================================

function showForm(showLogin) {
    loginForm.style.display = showLogin ? "block" : "none";
    registerForm.style.display = showLogin ? "none" : "block";
    tabLogin.classList.toggle("active", showLogin);
    tabRegister.classList.toggle("active", !showLogin);
    accountError.style.display = "none";
}

tabLogin.addEventListener("click", () => showForm(true));
tabRegister.addEventListener("click", () => showForm(false));

function showError(text) {
    accountError.textContent = text;
    accountError.style.display = "block";
}

// After login or sign-up: go back to the page the merchant came from (?next=...), or show "my account".
function afterLogin() {
    const next = new URLSearchParams(window.location.search).get("next");
    // Only allow addresses inside this site.
    if (next && next.startsWith("/") && !next.startsWith("//")) {
        window.location.href = next;
    } else {
        // Reload the page, so the navigation bar and "my account" show the logged-in merchant.
        window.location.href = "/account/account.html";
    }
}


// ========================================
// 2. تسجيل الدخول
// ========================================

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    accountError.style.display = "none";

    try {
        await api("/api/account/login", "POST", {
            email: document.getElementById("loginEmail").value.trim(),
            password: document.getElementById("loginPassword").value
        });
        afterLogin();
    } catch (error) {
        // For example: wrong password, or a staff account (staff use their own login page).
        showError(error.message);
    }
});


// ========================================
// 3. إنشاء حساب
// ========================================

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    accountError.style.display = "none";

    const password = document.getElementById("registerPassword").value;
    if (password !== document.getElementById("registerConfirm").value) {
        showError("كلمتا المرور غير متطابقتين.");
        return;
    }

    try {
        await api("/api/account/register", "POST", {
            fullName: document.getElementById("registerName").value.trim(),
            email: document.getElementById("registerEmail").value.trim(),
            password: password
        });
        afterLogin();
    } catch (error) {
        // For example: this email is already registered.
        showError(error.message);
    }
});


// ========================================
// 4. حسابي: الطلبات والتسجيلات
// ========================================

// The bill line under a request or a registration: number, amount, status, and a pay link if unpaid.
function billLineHtml(bill) {
    if (!bill) {
        return "";
    }
    const isPaid = bill.status === "Paid";
    return `
        <div class="member-bill ${isPaid ? "paid" : ""}">
            <i class="fa-solid fa-file-invoice-dollar"></i>
            <span>${esc(billSummary(bill))}</span>
            ${isPaid
                ? '<span class="member-bill-ref">مرجع الدفع: ' + esc(bill.paymentReference) + "</span>"
                : '<a href="' + paymentUrl(bill.billNumber) + '">ادفع الآن</a>'}
        </div>`;
}

async function loadMyRequests() {
    const requestsBox = document.getElementById("myRequests");
    const registrationsBox = document.getElementById("myRegistrations");

    try {
        const data = await api("/api/account/my-requests");

        // esc() keeps the page safe from any code inside the data.
        requestsBox.innerHTML = data.requests.length === 0
            ? '<div class="member-empty">لا توجد طلبات بعد. الطلبات التي ترسلها وأنت مسجل الدخول تظهر هنا.</div>'
            : data.requests.map(r => `
                <div class="member-item">
                    <div class="member-item-top">
                        <strong>${esc(r.requestNumber)}</strong>
                        <span class="badge badge-type">${esc(typeText[r.type] || r.type)}</span>
                        <span class="badge badge-${esc(r.status)}">${esc(statusText[r.status] || r.status)}</span>
                        <a href="/membership-track/membership-track.html?number=${encodeURIComponent(r.requestNumber)}">التفاصيل ←</a>
                    </div>
                    <div class="member-meta">${esc(r.establishmentName)} — ${formatDate(r.createdAt)}</div>
                    ${r.staffNote ? '<div class="member-note">ملاحظة الموظف: ' + esc(r.staffNote) + "</div>" : ""}
                    ${billLineHtml(r.bill)}
                </div>`).join("");

        registrationsBox.innerHTML = data.registrations.length === 0
            ? '<div class="member-empty">لم تسجل في أي دورة بعد.</div>'
            : data.registrations.map(r => `
                <div class="member-item">
                    <div class="member-item-top">
                        <strong>${esc(r.courseTitle)}</strong>
                        <span class="badge badge-${esc(r.status)}">${esc(statusText[r.status] || r.status)}</span>
                    </div>
                    <div class="member-meta">تاريخ التسجيل: ${formatDate(r.createdAt)}</div>
                    ${billLineHtml(r.bill)}
                </div>`).join("");
    } catch (error) {
        requestsBox.innerHTML = '<div class="member-empty">' + esc(error.message) + "</div>";
    }
}


// ========================================
// 5. تشغيل الصفحة
// ========================================

document.addEventListener("DOMContentLoaded", async () => {
    const me = await getMe();

    // A logged-in merchant sees "my account".
    if (me.isLoggedIn && me.role === "Member") {
        document.getElementById("memberName").textContent = me.fullName;
        memberView.style.display = "block";
        loadMyRequests();
        return;
    }

    // A logged-in staff member is sent to the staff pages.
    if (me.isLoggedIn && me.role === "Staff") {
        window.location.href = "/membership-dashboard/membership-dashboard.html";
        return;
    }

    // A guest sees the forms. "?tab=register" opens the sign-up form directly.
    guestView.style.display = "block";
    if (new URLSearchParams(window.location.search).get("tab") === "register") {
        showForm(false);
    }
});
