// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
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
// 4. حسابي: بطاقة العضوية، الطلبات والتسجيلات
// ========================================

// The membership card at the top: the number and the end date, or "not a member yet".
function showMembershipCard(data) {
    const box = document.getElementById("membershipCard");
    if (!data.membershipNumber) {
        box.innerHTML = `
            <div class="membership-card none">
                <i class="fa-solid fa-id-card"></i>
                <div>
                    <strong>لست عضواً في الغرفة بعد</strong>
                    <span>قدّم طلب تسجيل عضوية، وبعد قبوله يظهر رقم عضويتك هنا وتفتح لك خدمات التجديد وشهادة المنشأ.</span>
                </div>
                <a href="/membership/membership.html">تسجيل عضوية</a>
            </div>`;
        return;
    }

    const days = Math.ceil((new Date(data.membershipExpiresAt) - new Date()) / 86400000);
    const soon = days <= 60;
    box.innerHTML = `
        <div class="membership-card">
            <i class="fa-solid fa-id-badge"></i>
            <div>
                <span class="card-label">عضو في غرفة تجارة إربد${data.establishmentName ? " — " + esc(data.establishmentName) : ""}</span>
                <strong>رقم العضوية: <b dir="ltr">${esc(data.membershipNumber)}</b></strong>
                <span class="${soon ? "expiry soon" : "expiry"}">${days > 0 ? "سارية حتى " + formatDate(data.membershipExpiresAt) + " (" + days + " يوم)" : "العضوية منتهية"}</span>
            </div>
            ${soon ? '<a href="/renewal/renewal.html">جدّد الآن</a>' : ""}
        </div>`;
}

// The steps of a request: sent → under review → decision → fees paid.
function progressHtml(r) {
    const isPaid = r.bill && r.bill.status === "Paid";
    const steps = [
        { text: "تقديم الطلب", done: true },
        { text: "قيد المراجعة", done: true },
        { text: r.status === "Rejected" ? "مرفوض" : "الموافقة", done: r.status !== "Pending", bad: r.status === "Rejected" },
        { text: "دفع الرسوم", done: isPaid }
    ];
    if (r.status === "Rejected") {
        steps.pop();
    }
    return '<ol class="progress">' + steps.map(step =>
        `<li class="${step.bad ? "bad" : step.done ? "done" : ""}"><span></span>${step.text}</li>`).join("") + "</ol>";
}

// The small payment chip / button on a request or a course registration.
function payChipHtml(item, requestNumber) {
    if (item.status !== "Accepted") {
        return "";
    }
    if (item.bill && item.bill.status === "Paid") {
        return '<span class="pay-chip paid"><i class="fa-solid fa-circle-check"></i> الرسوم مدفوعة</span>';
    }
    const link = item.bill
        ? paymentUrl(item.bill.billNumber)
        : "/payment/payment.html" + (requestNumber ? "?request=" + encodeURIComponent(requestNumber) : "");
    return `<a class="pay-chip" href="${link}"><i class="fa-solid fa-credit-card"></i> ادفع الرسوم</a>`;
}

let myRequests = [];
let requestFilter = "all";

// One request card. A click on the card opens its steps and the staff note.
function requestCardHtml(r) {
    return `
        <details class="member-item status-${esc(r.status)}">
            <summary>
                <span class="item-icon"><i class="fa-solid ${r.type === "Renewal" ? "fa-rotate" : r.type === "Certificate" ? "fa-stamp" : "fa-building"}"></i></span>
                <span class="item-main">
                    <strong>${esc(typeText[r.type] || r.type)}${r.originType ? " — " + esc(originTypeText[r.originType]) : ""}</strong>
                    <span class="member-meta">${esc(r.requestNumber)} · ${esc(r.establishmentName)} · ${formatDate(r.createdAt)}</span>
                </span>
                <span class="badge badge-${esc(r.status)}">${esc(statusText[r.status] || r.status)}</span>
                <i class="fa-solid fa-chevron-down item-arrow"></i>
            </summary>
            <div class="item-body">
                ${progressHtml(r)}
                ${r.staffNote ? '<div class="member-note"><i class="fa-solid fa-comment"></i> ملاحظة الموظف: ' + esc(r.staffNote) + "</div>" : ""}
                <div class="item-actions">
                    ${payChipHtml(r, r.requestNumber)}
                    <a class="track-link" href="/membership-track/membership-track.html?number=${encodeURIComponent(r.requestNumber)}">صفحة متابعة الطلب ←</a>
                </div>
            </div>
        </details>`;
}

// The filter chips (with counts) above the requests.
function showRequests() {
    const counts = { all: myRequests.length, Pending: 0, Accepted: 0, Rejected: 0 };
    myRequests.forEach(r => counts[r.status]++);

    const chips = [["all", "الكل"], ["Pending", "قيد المراجعة"], ["Accepted", "مقبول"], ["Rejected", "مرفوض"]];
    document.getElementById("requestFilters").innerHTML = chips.map(chip => `
        <button type="button" class="chip ${requestFilter === chip[0] ? "active" : ""}" data-filter="${chip[0]}" aria-pressed="${requestFilter === chip[0]}">
            ${chip[1]} <b>${counts[chip[0]]}</b>
        </button>`).join("");

    const list = myRequests.filter(r => requestFilter === "all" || r.status === requestFilter);
    document.getElementById("myRequests").innerHTML = myRequests.length === 0
        ? '<div class="member-empty">لا توجد طلبات بعد. ابدأ من الخدمات أعلاه.</div>'
        : list.length === 0
            ? '<div class="member-empty">لا توجد طلبات بهذه الحالة.</div>'
            : list.map(requestCardHtml).join("");
}

document.getElementById("requestFilters").addEventListener("click", event => {
    const chip = event.target.closest("[data-filter]");
    if (chip) {
        requestFilter = chip.dataset.filter;
        showRequests();
    }
});

async function loadMyRequests() {
    const registrationsBox = document.getElementById("myRegistrations");

    try {
        const data = await api("/api/account/my-requests");
        showMembershipCard(data);

        myRequests = data.requests;
        showRequests();

        // esc() keeps the page safe from any code inside the data.
        registrationsBox.innerHTML = data.registrations.length === 0
            ? '<div class="member-empty">لم تسجل في أي دورة بعد. <a href="/academy/academy.html">تصفح الدورات</a></div>'
            : data.registrations.map(r => `
                <div class="member-item course-item">
                    <span class="item-icon"><i class="fa-solid fa-graduation-cap"></i></span>
                    <span class="item-main">
                        <strong>${esc(r.courseTitle)}</strong>
                        <span class="member-meta">تاريخ التسجيل: ${formatDate(r.createdAt)}</span>
                    </span>
                    ${payChipHtml(r, null)}
                    <span class="badge badge-${esc(r.status)}">${esc(statusText[r.status] || r.status)}</span>
                </div>`).join("");
    } catch (error) {
        document.getElementById("myRequests").innerHTML = '<div class="member-empty">' + esc(error.message) + "</div>";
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
    if (me.isLoggedIn && me.role === "ChamberStaff") {
        window.location.href = "/membership-dashboard/membership-dashboard.html";
        return;
    }
    if (me.isLoggedIn && me.role === "AcademyStaff") {
        window.location.href = "/academy-dashboard/academy-dashboard.html";
        return;
    }

    // A guest sees the forms. "?tab=register" opens the sign-up form directly.
    guestView.style.display = "block";
    if (new URLSearchParams(window.location.search).get("tab") === "register") {
        showForm(false);
    }
});
