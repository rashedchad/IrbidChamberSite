// Academy staff dashboard (academy-dashboard.html): the course registrations from the database.
// The staff accept or reject a new (Pending) registration. A rejected registration frees its seat.

const registrationsBody = document.getElementById("registrationsBody");
const requestSearch = document.getElementById("requestSearch");

const detailsModal = document.getElementById("detailsModal");
const closeDetails = document.getElementById("closeDetails");
const acceptBtn = document.getElementById("acceptBtn");
const rejectBtn = document.getElementById("rejectBtn");

// جميع طلبات التسجيل كما وصلت من الخادم
let registrations = [];

// الطلب المفتوح حالياً في نافذة التفاصيل
let selectedRegistration = null;

// The CSS class of each status (from the teammate's design).
const statusClass = { Pending: "new", Accepted: "accepted", Rejected: "rejected" };

// On this page a Pending registration is called "new".
const registrationStatusText = { Pending: "جديد", Accepted: "مقبول", Rejected: "مرفوض" };


// ========================================
// 1. تحميل الطلبات من الخادم
// ========================================

async function loadRegistrations() {
    try {
        registrations = await api("/api/staff/registrations");
        updateStatistics();
        showRows();
    } catch (error) {
        registrationsBody.innerHTML = '<tr><td colspan="8" class="empty-row">' + esc(error.message) + "</td></tr>";
    }
}


// ========================================
// 2. عرض الجدول مع البحث
// ========================================

function showRows() {
    const searchValue = requestSearch.value.trim().toLowerCase();

    // Search by trainee name, phone or course.
    const rows = registrations.filter(r =>
        r.fullName.toLowerCase().includes(searchValue) ||
        r.phone.includes(searchValue) ||
        (r.courseTitle || "").toLowerCase().includes(searchValue)
    );

    if (rows.length === 0) {
        registrationsBody.innerHTML = '<tr><td colspan="8" class="empty-row">لا توجد طلبات تسجيل.</td></tr>';
        return;
    }

    registrationsBody.innerHTML = rows.map(r => `
        <tr>
            <td>#${r.id}</td>
            <td>${esc(r.fullName)}</td>
            <td>${esc(r.phone)}</td>
            <td>${esc(r.courseTitle)}</td>
            <td>${formatDate(r.createdAt)}</td>
            <td><span class="status ${statusClass[r.status]}">${registrationStatusText[r.status]}</span></td>
            <td>${r.bill
                ? '<span class="status ' + (r.bill.status === "Paid" ? "accepted" : "new") + '">' + billStatusText[r.bill.status] + "</span>"
                : "—"}</td>
            <td>
                <button class="view-btn" data-id="${r.id}">عرض</button>
            </td>
        </tr>
    `).join("");
}

requestSearch.addEventListener("input", showRows);


// ========================================
// 3. الإحصائيات
// ========================================

function updateStatistics() {
    document.getElementById("totalCount").textContent = registrations.length;
    document.getElementById("newCount").textContent = registrations.filter(r => r.status === "Pending").length;
    document.getElementById("acceptedCount").textContent = registrations.filter(r => r.status === "Accepted").length;
    document.getElementById("rejectedCount").textContent = registrations.filter(r => r.status === "Rejected").length;
}


// ========================================
// 4. نافذة التفاصيل
// ========================================

registrationsBody.addEventListener("click", function (event) {
    const button = event.target.closest(".view-btn");
    if (!button) return;

    const registration = registrations.find(r => r.id === Number(button.dataset.id));
    if (!registration) return;

    selectedRegistration = registration;

    // textContent يعرض النص كما هو (آمن)
    document.getElementById("detailId").textContent = "#" + registration.id;
    document.getElementById("detailName").textContent = registration.fullName;
    document.getElementById("detailPhone").textContent = registration.phone;
    document.getElementById("detailEmail").textContent = registration.email;
    document.getElementById("detailCourse").textContent = registration.courseTitle;
    document.getElementById("detailDate").textContent = formatDate(registration.createdAt);
    document.getElementById("detailStatus").textContent = registrationStatusText[registration.status];
    document.getElementById("detailBill").textContent = registration.bill
        ? billSummary(registration.bill)
        : "تصدر الفاتورة عند قبول التسجيل";

    // Business rule: a decision is possible only on a new (Pending) registration.
    const isPending = registration.status === "Pending";
    acceptBtn.disabled = !isPending;
    rejectBtn.disabled = !isPending;

    detailsModal.style.display = "flex";
});

// إغلاق النافذة
closeDetails.addEventListener("click", function () {
    detailsModal.style.display = "none";
});

detailsModal.addEventListener("click", function (event) {
    if (event.target === detailsModal) {
        detailsModal.style.display = "none";
    }
});


// ========================================
// 5. قبول / رفض الطلب
// ========================================

async function decide(decision) {
    if (!selectedRegistration) return;

    const question = decision === "Accepted"
        ? "هل أنت متأكد من قبول طلب التسجيل؟"
        : "هل أنت متأكد من رفض طلب التسجيل؟";
    if (!confirm(question)) return;

    try {
        await api("/api/staff/registrations/" + selectedRegistration.id + "/decision", "POST", {
            decision: decision
        });

        detailsModal.style.display = "none";
        alert(decision === "Accepted"
            ? "تم قبول طلب التسجيل، وأُصدرت فاتورة رسوم الدورة للدفع الإلكتروني."
            : "تم رفض طلب التسجيل.");

        await loadRegistrations();
    } catch (error) {
        alert(error.message);
    }
}

acceptBtn.addEventListener("click", () => decide("Accepted"));
rejectBtn.addEventListener("click", () => decide("Rejected"));


// ========================================
// 6. تشغيل الصفحة
// ========================================

document.addEventListener("DOMContentLoaded", async () => {

    // Only staff can see this page.
    const isStaff = await requireStaff(document.getElementById("accessDenied"));
    if (!isStaff) return;

    const me = await getMe();
    document.getElementById("employeeName").textContent = me.fullName;
    document.getElementById("dashboard").style.display = "flex";

    loadRegistrations();
});
