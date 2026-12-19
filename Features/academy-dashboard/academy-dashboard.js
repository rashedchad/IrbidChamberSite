// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Academy staff dashboard (academy-dashboard.html): the course registrations. Academy staff only.
// Clickable status cards, two small charts (months and courses), search, and a window to accept or reject.
// A decision is possible only on a new (Pending) registration. A rejected registration frees its seat.

const registrationsBody = document.getElementById("registrationsBody");
const requestSearch = document.getElementById("requestSearch");
const detailsModal = document.getElementById("detailsModal");
const acceptBtn = document.getElementById("acceptBtn");
const rejectBtn = document.getElementById("rejectBtn");

// All the registrations from the server, and the filters chosen now.
let registrations = [];
let statusFilter = "";   // "" = all, or Pending / Accepted / Rejected
let courseFilter = "";   // "" = all, or a course title (from the chart)
let selectedRegistration = null;

// On this page a Pending registration is called "new".
const registrationStatusText = { Pending: "جديد", Accepted: "مقبول", Rejected: "مرفوض" };
const statusClass = { Pending: "status-review", Accepted: "status-accepted", Rejected: "status-rejected" };
const arabicMonths = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];


// ========================================
// 1. التحميل والرسم
// ========================================

async function loadRegistrations() {
    try {
        registrations = await api("/api/staff/registrations");
        showAll();
    } catch (error) {
        registrationsBody.innerHTML = '<tr><td colspan="8" class="empty-message">' + esc(error.message) + "</td></tr>";
    }
}

function showAll() {
    displayStats();
    drawMonthChart();
    drawCourseChart();
    showRows();

    const pending = registrations.filter(r => r.status === "Pending").length;
    const badge = document.getElementById("pendingBadge");
    badge.textContent = pending;
    badge.hidden = pending === 0;
}


// ========================================
// 2. بطاقات الحالة (تصفية الجدول)
// ========================================

function displayStats() {
    const total = registrations.length;
    const cards = [
        ["", "إجمالي الطلبات", "fa-clipboard-list", "", total],
        ["Pending", "طلبات جديدة", "fa-clock", "review-stat", registrations.filter(r => r.status === "Pending").length],
        ["Accepted", "طلبات مقبولة", "fa-circle-check", "accepted-stat", registrations.filter(r => r.status === "Accepted").length],
        ["Rejected", "طلبات مرفوضة", "fa-circle-xmark", "rejected-stat", registrations.filter(r => r.status === "Rejected").length]
    ];

    document.getElementById("membershipStats").innerHTML = cards.map(card => {
        const percent = total === 0 ? 0 : Math.round(card[4] / total * 100);
        const active = statusFilter === card[0];
        return `
            <button type="button" class="stat-card ${card[3]} ${active ? "active" : ""}" data-status="${card[0]}" aria-pressed="${active}">
                <i class="fa-solid ${card[2]}"></i>
                <div>
                    <h3>${card[4]}</h3>
                    <p>${card[1]}</p>
                </div>
                ${card[0] ? `<span class="stat-percent">${percent}%</span><span class="stat-bar"><i style="width: ${percent}%"></i></span>` : '<span class="stat-percent">عرض الكل</span>'}
            </button>`;
    }).join("");
}

document.getElementById("membershipStats").addEventListener("click", event => {
    const card = event.target.closest("[data-status]");
    if (!card) return;
    statusFilter = card.dataset.status === statusFilter ? "" : card.dataset.status;
    showAll();
});


// ========================================
// 3. الرسوم البيانية
// ========================================

// Registrations in each of the last 6 months (hover a bar to see the numbers).
function drawMonthChart() {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({ year: d.getFullYear(), month: d.getMonth(), count: 0, pending: 0 });
    }
    registrations.forEach(r => {
        const d = new Date(r.createdAt);
        const slot = months.find(m => m.year === d.getFullYear() && m.month === d.getMonth());
        if (slot) {
            slot.count++;
            if (r.status === "Pending") slot.pending++;
        }
    });

    const biggest = Math.max(1, ...months.map(m => m.count));
    document.getElementById("monthNote").textContent = months.reduce((sum, m) => sum + m.count, 0) + " طلب";

    document.getElementById("monthChart").innerHTML = months.map(m => `
        <div class="month-col" tabindex="0" aria-label="${arabicMonths[m.month]} ${m.year}: ${m.count} طلب">
            <span class="month-value">${m.count}</span>
            <span class="month-bar" style="height: ${Math.round(m.count / biggest * 100)}%"></span>
            <span class="month-name">${arabicMonths[m.month]}</span>
            <span class="chart-tip">${arabicMonths[m.month]} ${m.year}<br>${m.count} طلب · ${m.pending} جديد</span>
        </div>`).join("");
}

// The 5 courses with the most registrations. A click shows that course in the table.
function drawCourseChart() {
    const counts = {};
    registrations.forEach(r => {
        const title = r.courseTitle || "-";
        counts[title] = (counts[title] || 0) + 1;
    });
    const top = Object.keys(counts).map(title => ({ title: title, count: counts[title] }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    const biggest = Math.max(1, ...top.map(c => c.count));

    document.getElementById("courseChart").innerHTML = top.length === 0
        ? '<div class="empty-message">لا توجد طلبات بعد.</div>'
        : top.map(c => `
            <button type="button" class="type-row ${courseFilter === c.title ? "active" : ""}" data-course="${esc(c.title)}">
                <span class="type-name" title="${esc(c.title)}"><i class="fa-solid fa-book"></i> ${esc(c.title)}</span>
                <span class="type-track"><span class="type-bar" style="width: ${Math.max(4, Math.round(c.count / biggest * 100))}%"></span></span>
                <span class="type-count">${c.count}</span>
                <span class="chart-tip">${esc(c.title)}: ${c.count} طلب</span>
            </button>`).join("");
}

document.getElementById("courseChart").addEventListener("click", event => {
    const row = event.target.closest("[data-course]");
    if (!row) return;
    courseFilter = row.dataset.course === courseFilter ? "" : row.dataset.course;
    showAll();
});


// ========================================
// 4. الجدول والبحث
// ========================================

function payCellHtml(r) {
    if (r.status !== "Accepted") return '<span class="pay-cell muted">—</span>';
    if (r.bill && r.bill.status === "Paid") return '<span class="pay-cell paid"><i class="fa-solid fa-circle-check"></i> مدفوعة</span>';
    return r.bill
        ? '<span class="pay-cell waiting">فاتورة غير مدفوعة</span>'
        : '<span class="pay-cell waiting">بانتظار المتدرب</span>';
}

function showRows() {
    const searchValue = requestSearch.value.trim().toLowerCase();

    const rows = registrations.filter(r =>
        (!statusFilter || r.status === statusFilter) &&
        (!courseFilter || r.courseTitle === courseFilter) &&
        (r.fullName.toLowerCase().includes(searchValue) ||
            r.phone.includes(searchValue) ||
            (r.courseTitle || "").toLowerCase().includes(searchValue)));

    // The note above the table when a course is chosen from the chart.
    const note = document.getElementById("courseFilterNote");
    note.hidden = !courseFilter;
    note.innerHTML = courseFilter
        ? '<i class="fa-solid fa-filter"></i> دورة: ' + esc(courseFilter) + ' <button type="button" id="clearCourse" aria-label="إلغاء"><i class="fa-solid fa-xmark"></i></button>'
        : "";

    document.getElementById("tableTitle").textContent = statusFilter ? "الطلبات: " + registrationStatusText[statusFilter] : "كل الطلبات";
    document.getElementById("tableCount").textContent = rows.length + " طلب";

    if (rows.length === 0) {
        registrationsBody.innerHTML = '<tr><td colspan="8" class="empty-message">لا توجد طلبات مطابقة.</td></tr>';
        return;
    }

    registrationsBody.innerHTML = rows.map(r => `
        <tr class="${r.status === "Pending" ? "row-pending" : ""}">
            <td><strong>#${r.id}</strong></td>
            <td>${esc(r.fullName)}</td>
            <td dir="ltr">${esc(r.phone)}</td>
            <td>${esc(r.courseTitle)}</td>
            <td>${formatDate(r.createdAt)}</td>
            <td><span class="status-badge ${statusClass[r.status]}">${registrationStatusText[r.status]}</span></td>
            <td>${payCellHtml(r)}</td>
            <td><button type="button" class="view-request-btn" data-id="${r.id}">${r.status === "Pending" ? "مراجعة" : "عرض"}</button></td>
        </tr>`).join("");
}

requestSearch.addEventListener("input", showRows);

document.getElementById("courseFilterNote").addEventListener("click", event => {
    if (event.target.closest("#clearCourse")) {
        courseFilter = "";
        showAll();
    }
});


// ========================================
// 5. نافذة التفاصيل والقرار
// ========================================

registrationsBody.addEventListener("click", event => {
    const button = event.target.closest(".view-request-btn");
    if (!button) return;

    const registration = registrations.find(r => r.id === Number(button.dataset.id));
    if (!registration) return;
    selectedRegistration = registration;

    // textContent shows the text as it is (safe).
    document.getElementById("detailTitle").textContent = "طلب التسجيل #" + registration.id;
    document.getElementById("detailName").textContent = registration.fullName;
    document.getElementById("detailPhone").textContent = registration.phone;
    document.getElementById("detailEmail").textContent = registration.email || "-";
    document.getElementById("detailCourse").textContent = registration.courseTitle || "-";
    document.getElementById("detailDate").textContent = formatDate(registration.createdAt);
    document.getElementById("detailStatus").textContent = registrationStatusText[registration.status];
    document.getElementById("detailBill").textContent = registration.bill
        ? billSummary(registration.bill)
        : (registration.status === "Accepted" ? "لم يصدر المتدرب فاتورة بعد" : "بعد قبول الطلب");

    // Business rule: a decision is possible only on a new (Pending) registration.
    const isPending = registration.status === "Pending";
    acceptBtn.disabled = !isPending;
    rejectBtn.disabled = !isPending;

    detailsModal.style.display = "flex";
});

document.getElementById("closeDetails").addEventListener("click", () => {
    detailsModal.style.display = "none";
});

detailsModal.addEventListener("click", event => {
    if (event.target === detailsModal) {
        detailsModal.style.display = "none";
    }
});

async function decide(decision) {
    if (!selectedRegistration) return;

    const question = decision === "Accepted"
        ? "هل أنت متأكد من قبول طلب التسجيل؟"
        : "هل أنت متأكد من رفض طلب التسجيل؟";
    if (!confirm(question)) return;

    try {
        await api("/api/staff/registrations/" + selectedRegistration.id + "/decision", "POST", { decision: decision });
        detailsModal.style.display = "none";
        alert(decision === "Accepted"
            ? "تم قبول طلب التسجيل. يدفع المتدرب رسوم الدورة من بوابة الدفع الإلكتروني."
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
    // Only academy staff can see this page.
    const isStaff = await requireStaff(document.getElementById("accessDenied"), "AcademyStaff");
    if (!isStaff) return;

    const me = await getMe();
    document.getElementById("employeeName").textContent = me.fullName;
    document.getElementById("dashboard").style.display = "flex";

    loadRegistrations();
});
