// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Chamber staff dashboard (membership-dashboard.html). Chamber staff only. Three parts, opened from the side menu:
// 1) Requests: membership, renewal and certificate of origin, with clickable number cards, two small charts,
//    type tabs, search, and the details window to accept or reject.
// 2) Feedback: the notes visitors send with the "ملاحظاتك" button.
// 3) News: add, edit and delete the news, events, announcements and tenders.
// Everything comes from MembershipDashboardController.cs. The backend checks every rule too.

// ========================================
// 1. عناصر الصفحة والبيانات
// ========================================

const membershipTableBody = document.getElementById("membershipTableBody");
const searchMembership = document.getElementById("searchMembership");
const membershipStats = document.getElementById("membershipStats");

const rejectionReasonSection = document.getElementById("rejectionReasonSection");
const detailRejectionReason = document.getElementById("detailRejectionReason");
const noteTitle = document.getElementById("noteTitle");

const requestModal = document.getElementById("requestModal");
const acceptRequestBtn = document.getElementById("acceptRequestBtn");
const rejectRequestBtn = document.getElementById("rejectRequestBtn");
const rejectReasonModal = document.getElementById("rejectReasonModal");
const rejectionReason = document.getElementById("rejectionReason");

// All the requests (all types), as the server sent them, and the filters chosen now.
let allRequests = [];
let statusFilter = "";   // "" = all, or Pending / Accepted / Rejected (the number cards)
let typeFilter = "";     // "" = all, or Membership / Renewal / Certificate (the tabs)
let currentRequest = null;

const typeTabs = [
    ["", "كل الطلبات", "fa-layer-group"],
    ["Membership", "العضوية", "fa-building"],
    ["Renewal", "التجديد", "fa-rotate"],
    ["Certificate", "شهادات المنشأ", "fa-stamp"]
];

const arabicMonths = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];


// ========================================
// 2. التنقل بين أقسام اللوحة (الطلبات / الملاحظات / الأخبار)
// ========================================

const views = {
    requests: { title: "الطلبات", subtitle: "طلبات العضوية والتجديد وشهادات المنشأ" },
    feedback: { title: "الملاحظات والأعطال", subtitle: "آراء الزوار والمشاكل التي يبلّغون عنها في الموقع" },
    news: { title: "الأخبار والفعاليات", subtitle: "إضافة وتعديل وحذف ما يظهر في صفحة الأخبار والصفحة الرئيسية" }
};

// The part is chosen by the address (#requests, #feedback, #news), so the header menu links work too.
function showView() {
    // Close any open window when moving to another part.
    document.querySelectorAll(".request-modal, .reject-modal").forEach(modal => { modal.style.display = "none"; });
    const name = views[location.hash.substring(1)] ? location.hash.substring(1) : "requests";
    for (const key in views) {
        document.getElementById("view-" + key).hidden = key !== name;
    }
    document.querySelectorAll(".sidebar-menu a[data-view]").forEach(link => {
        link.classList.toggle("active", link.dataset.view === name);
    });
    document.getElementById("viewTitle").textContent = views[name].title;
    document.getElementById("viewSubtitle").textContent = views[name].subtitle;
}

window.addEventListener("hashchange", showView);


// ========================================
// 3. الطلبات: التحميل والبطاقات والرسوم
// ========================================

async function loadRequests() {
    try {
        allRequests = await api("/api/staff/requests");
        showRequestsPart();
    } catch (error) {
        membershipTableBody.innerHTML = '<tr><td colspan="8" class="empty-message">' + esc(error.message) + "</td></tr>";
    }
}

// Draws everything of the requests part again (after loading, a filter change or a decision).
function showRequestsPart() {
    // The cards and the charts follow the type tab; the table follows the type tab and the card.
    const ofType = allRequests.filter(r => !typeFilter || r.type === typeFilter);
    displayStats(ofType);
    drawMonthChart(ofType);
    drawTypeChart();
    displayTypeTabs();
    applySearch();

    const pending = allRequests.filter(r => r.status === "Pending").length;
    const badge = document.getElementById("pendingBadge");
    badge.textContent = pending;
    badge.hidden = pending === 0;
}

// The four number cards. A click on a card shows only that status in the table (click again = all).
function displayStats(requests) {
    const total = requests.length;
    const cards = [
        ["", "إجمالي الطلبات", "fa-file-lines", "", total],
        ["Pending", "قيد المراجعة", "fa-clock", "review-stat", requests.filter(r => r.status === "Pending").length],
        ["Accepted", "طلبات مقبولة", "fa-circle-check", "accepted-stat", requests.filter(r => r.status === "Accepted").length],
        ["Rejected", "طلبات مرفوضة", "fa-circle-xmark", "rejected-stat", requests.filter(r => r.status === "Rejected").length]
    ];

    membershipStats.innerHTML = cards.map(card => {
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

membershipStats.addEventListener("click", event => {
    const card = event.target.closest("[data-status]");
    if (!card) return;
    statusFilter = card.dataset.status === statusFilter ? "" : card.dataset.status;
    showRequestsPart();
});

// Chart 1: how many requests came in each of the last 6 months (bars). Hover a bar to see the numbers.
function drawMonthChart(requests) {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({ year: d.getFullYear(), month: d.getMonth(), count: 0, pending: 0 });
    }
    requests.forEach(r => {
        const d = new Date(r.createdAt);
        const slot = months.find(m => m.year === d.getFullYear() && m.month === d.getMonth());
        if (slot) {
            slot.count++;
            if (r.status === "Pending") slot.pending++;
        }
    });

    const biggest = Math.max(1, ...months.map(m => m.count));
    const total = months.reduce((sum, m) => sum + m.count, 0);
    document.getElementById("monthNote").textContent = total + " طلب";

    document.getElementById("monthChart").innerHTML = months.map(m => `
        <div class="month-col" tabindex="0"
             aria-label="${arabicMonths[m.month]} ${m.year}: ${m.count} طلب، منها ${m.pending} قيد المراجعة">
            <span class="month-value">${m.count}</span>
            <span class="month-bar" style="height: ${Math.round(m.count / biggest * 100)}%"></span>
            <span class="month-name">${arabicMonths[m.month]}</span>
            <span class="chart-tip">${arabicMonths[m.month]} ${m.year}<br>${m.count} طلب · ${m.pending} قيد المراجعة</span>
        </div>`).join("");
}

// Chart 2: how many requests of each type (horizontal bars with the name and the number on them).
// A click on a bar opens that type in the table.
function drawTypeChart() {
    const types = typeTabs.slice(1).map(tab => ({
        type: tab[0],
        name: tab[1],
        icon: tab[2],
        count: allRequests.filter(r => r.type === tab[0]).length,
        pending: allRequests.filter(r => r.type === tab[0] && r.status === "Pending").length
    }));
    const biggest = Math.max(1, ...types.map(t => t.count));

    document.getElementById("typeChart").innerHTML = types.map(t => `
        <button type="button" class="type-row ${typeFilter === t.type ? "active" : ""}" data-type="${t.type}">
            <span class="type-name"><i class="fa-solid ${t.icon}"></i> ${t.name}</span>
            <span class="type-track"><span class="type-bar" style="width: ${Math.max(4, Math.round(t.count / biggest * 100))}%"></span></span>
            <span class="type-count">${t.count}</span>
            <span class="chart-tip">${t.name}: ${t.count} طلب · ${t.pending} قيد المراجعة</span>
        </button>`).join("");
}

document.getElementById("typeChart").addEventListener("click", event => {
    const row = event.target.closest("[data-type]");
    if (!row) return;
    typeFilter = row.dataset.type === typeFilter ? "" : row.dataset.type;
    showRequestsPart();
});

// The type tabs above the table, with the number of requests of each type.
function displayTypeTabs() {
    document.getElementById("typeTabs").innerHTML = typeTabs.map(tab => {
        const count = allRequests.filter(r => !tab[0] || r.type === tab[0]).length;
        const active = typeFilter === tab[0];
        return `<button type="button" class="type-tab ${active ? "active" : ""}" data-type="${tab[0]}" aria-pressed="${active}">
                    <i class="fa-solid ${tab[2]}"></i> ${tab[1]} <b>${count}</b>
                </button>`;
    }).join("");
}

document.getElementById("typeTabs").addEventListener("click", event => {
    const tab = event.target.closest("[data-type]");
    if (!tab) return;
    typeFilter = tab.dataset.type;
    showRequestsPart();
});


// ========================================
// 4. جدول الطلبات والبحث
// ========================================

function getStatusClass(status) {
    switch (status) {
        case "Pending": return "status-review";
        case "Accepted": return "status-accepted";
        case "Rejected": return "status-rejected";
        default: return "";
    }
}

// The payment column: paid / bill issued / waiting for the merchant to pay.
function payCellHtml(request) {
    if (request.status !== "Accepted") {
        return '<span class="pay-cell muted">—</span>';
    }
    if (request.bill && request.bill.status === "Paid") {
        return '<span class="pay-cell paid"><i class="fa-solid fa-circle-check"></i> مدفوعة</span>';
    }
    return request.bill
        ? '<span class="pay-cell waiting">فاتورة غير مدفوعة</span>'
        : '<span class="pay-cell waiting">بانتظار التاجر</span>';
}

function displayMembershipRequests(requests) {
    document.getElementById("tableCount").textContent = requests.length + " طلب";

    let title = typeFilter ? typeTabs.find(t => t[0] === typeFilter)[1] : "كل الطلبات";
    if (statusFilter) {
        title += " — " + statusText[statusFilter];
    }
    document.getElementById("tableTitle").textContent = title;

    if (requests.length === 0) {
        membershipTableBody.innerHTML = '<tr><td colspan="8" class="empty-message">لا توجد طلبات مطابقة</td></tr>';
        return;
    }

    // esc() keeps the table safe from any code inside the merchant's data.
    membershipTableBody.innerHTML = requests.map(request => `
        <tr class="${request.status === "Pending" ? "row-pending" : ""}">
            <td><strong>${esc(request.requestNumber)}</strong></td>
            <td>${esc(typeText[request.type] || request.type)}${request.originType ? '<small class="cell-sub">' + esc(originTypeText[request.originType]) + "</small>" : ""}</td>
            <td>${esc(request.ownerName)}</td>
            <td>${esc(request.establishmentName)}</td>
            <td>${formatDate(request.createdAt)}</td>
            <td><span class="status-badge ${getStatusClass(request.status)}">${esc(statusText[request.status] || request.status)}</span></td>
            <td>${payCellHtml(request)}</td>
            <td><button type="button" class="view-request-btn" data-id="${request.id}">${request.status === "Pending" ? "مراجعة" : "عرض التفاصيل"}</button></td>
        </tr>`).join("");
}

// Shows only the requests that match the type tab, the status card and the search box.
function applySearch() {
    const searchValue = searchMembership.value.trim().toLowerCase();

    const list = allRequests.filter(request =>
        (!typeFilter || request.type === typeFilter) &&
        (!statusFilter || request.status === statusFilter) &&
        (request.requestNumber.toLowerCase().includes(searchValue) ||
            request.ownerName.toLowerCase().includes(searchValue) ||
            request.establishmentName.toLowerCase().includes(searchValue)));

    displayMembershipRequests(list);
}

searchMembership.addEventListener("input", applySearch);


// ========================================
// 5. نافذة تفاصيل الطلب
// ========================================

// Puts a value in a field, or "-" when it is empty (not every request type has every field).
function setText(id, value) {
    document.getElementById(id).textContent = value || "-";
}

function openRequestDetails(id) {
    const request = allRequests.find(item => item.id === id);
    if (!request) return;

    currentRequest = request;
    document.getElementById("modalTitle").textContent = "تفاصيل طلب " + (typeText[request.type] || "") + " — " + request.requestNumber;

    setText("detailOwnerName", request.ownerName);
    setText("detailNationalId", request.nationalId);
    setText("detailOwnerPhone", request.phone);
    setText("detailOwnerEmail", request.email);

    setText("detailBusinessName", request.establishmentName);
    setText("detailBusinessType", request.businessType);
    setText("detailBusinessActivity", request.businessActivity);
    setText("detailRegistrationNumber", request.commercialRegistrationNumber);
    setText("detailMembershipNumber", request.membershipNumber);
    setText("detailBusinessAddress", request.businessAddress);

    setText("detailReference", request.requestNumber);
    setText("detailStatus", statusText[request.status] || request.status);
    setText("detailType", typeText[request.type] || request.type);
    setText("detailOrigin", request.originType
        ? originTypeText[request.originType] + (request.destinationCountry ? " — إلى " + request.destinationCountry : "")
        : "");
    setText("detailDetails", request.details);
    setText("detailBill", request.bill
        ? billSummary(request.bill) + (request.bill.paymentReference ? " (مرجع: " + request.bill.paymentReference + ")" : "")
        : (request.status === "Accepted" ? "لم يصدر التاجر فاتورة بعد" : "بعد قبول الطلب"));
    setText("detailAccount", request.accountName
        ? request.accountName + " (" + request.accountEmail + ")"
        : "بدون حساب (بيانات تجريبية)");

    // The staff note: the rejection reason or a note on an accepted request.
    if (request.staffNote) {
        noteTitle.textContent = request.status === "Rejected" ? "سبب الرفض" : "ملاحظة الموظف";
        detailRejectionReason.textContent = request.staffNote;
        rejectionReasonSection.style.display = "block";
    } else {
        detailRejectionReason.textContent = "";
        rejectionReasonSection.style.display = "none";
    }

    // The attached documents: each link opens the file from the server (staff only).
    const documentsContainer = document.getElementById("detailDocuments");
    documentsContainer.innerHTML = "";

    if (request.documents.length === 0) {
        const none = document.createElement("div");
        none.className = "document-item";
        none.textContent = "لا توجد وثائق مرفقة بهذا الطلب.";
        documentsContainer.appendChild(none);
    }

    // doc, not document, so it does not clash with the page's document object.
    request.documents.forEach(doc => {
        const documentItem = document.createElement("div");
        documentItem.className = "document-item";

        const documentName = document.createElement("span");
        documentName.textContent = doc.kind + ": " + doc.originalName;

        const documentLink = document.createElement("a");
        documentLink.href = doc.url;
        documentLink.target = "_blank";
        documentLink.rel = "noopener noreferrer";
        documentLink.textContent = "عرض الوثيقة";

        documentItem.appendChild(documentName);
        documentItem.appendChild(documentLink);
        documentsContainer.appendChild(documentItem);
    });

    // Business rule: a decision is possible only on a Pending request.
    const isPending = request.status === "Pending";
    acceptRequestBtn.disabled = !isPending;
    rejectRequestBtn.disabled = !isPending;

    requestModal.style.display = "flex";
}

membershipTableBody.addEventListener("click", event => {
    const viewButton = event.target.closest(".view-request-btn");
    if (viewButton) {
        openRequestDetails(Number(viewButton.dataset.id));
    }
});

document.getElementById("closeRequestModal").addEventListener("click", () => {
    requestModal.style.display = "none";
});

requestModal.addEventListener("click", event => {
    if (event.target === requestModal) {
        requestModal.style.display = "none";
    }
});


// ========================================
// 6. القبول والرفض
// ========================================

// Sends the decision, then reloads the list so the table, the cards and the charts are up to date.
async function sendDecision(decision, note) {
    try {
        const result = await api("/api/staff/requests/" + currentRequest.id + "/decision", "POST", {
            decision: decision,
            note: note
        });

        rejectReasonModal.style.display = "none";
        requestModal.style.display = "none";

        if (decision === "Rejected") {
            alert("تم رفض الطلب وحفظ سبب الرفض بنجاح.");
        } else if (currentRequest.type === "Membership" && result.membershipNumber) {
            alert("تم قبول الطلب. رقم العضوية الجديد للتاجر: " + result.membershipNumber + "\nيدفع التاجر الرسوم من بوابة الدفع الإلكتروني.");
        } else {
            alert("تم قبول الطلب. يدفع التاجر الرسوم من بوابة الدفع الإلكتروني.");
        }

        await loadRequests();
    } catch (error) {
        // For example: another staff member already decided on this request.
        alert(error.message);
    }
}

acceptRequestBtn.addEventListener("click", () => {
    if (!currentRequest || currentRequest.status !== "Pending") return;
    if (!confirm("هل أنت متأكد من قبول هذا الطلب؟")) return;
    sendDecision("Accepted", null);
});

rejectRequestBtn.addEventListener("click", () => {
    if (!currentRequest || currentRequest.status !== "Pending") return;
    rejectionReason.value = "";
    rejectReasonModal.style.display = "flex";
    rejectionReason.focus();
});

document.getElementById("closeRejectModal").addEventListener("click", () => {
    rejectReasonModal.style.display = "none";
});

document.getElementById("cancelRejectBtn").addEventListener("click", () => {
    rejectReasonModal.style.display = "none";
});

rejectReasonModal.addEventListener("click", event => {
    if (event.target === rejectReasonModal) {
        rejectReasonModal.style.display = "none";
    }
});

document.getElementById("confirmRejectBtn").addEventListener("click", () => {
    // Business rule: a rejection needs a reason.
    const reason = rejectionReason.value.trim();
    if (reason === "") {
        alert("يرجى كتابة سبب رفض الطلب.");
        rejectionReason.focus();
        return;
    }
    sendDecision("Rejected", reason);
});


// ========================================
// 7. الملاحظات (زر «ملاحظاتك»)
// ========================================

let allFeedback = [];
let feedbackFilter = "open";

async function loadFeedback() {
    try {
        allFeedback = await api("/api/staff/feedback");
        showFeedback();
    } catch (error) {
        document.getElementById("feedbackList").innerHTML = '<div class="empty-message">' + esc(error.message) + "</div>";
    }
}

function showFeedback() {
    const open = allFeedback.filter(f => !f.isDone).length;
    const badge = document.getElementById("feedbackBadge");
    badge.textContent = open;
    badge.hidden = open === 0;

    const chips = [
        ["open", "غير منجزة", f => !f.isDone],
        ["Problem", "أعطال الموقع", f => f.kind === "Problem"],
        ["Feedback", "آراء واقتراحات", f => f.kind === "Feedback"],
        ["all", "الكل", () => true]
    ];
    document.getElementById("feedbackFilters").innerHTML = chips.map(chip => `
        <button type="button" class="chip ${feedbackFilter === chip[0] ? "active" : ""}" data-filter="${chip[0]}" aria-pressed="${feedbackFilter === chip[0]}">
            ${chip[1]} <b>${allFeedback.filter(chip[2]).length}</b>
        </button>`).join("");

    const test = chips.find(chip => chip[0] === feedbackFilter)[2];
    const list = allFeedback.filter(test);

    document.getElementById("feedbackList").innerHTML = list.length === 0
        ? '<div class="empty-message"><i class="fa-regular fa-face-smile"></i> لا توجد ملاحظات هنا.</div>'
        : list.map(f => `
            <div class="feedback-item ${f.kind === "Problem" ? "problem" : ""} ${f.isDone ? "done" : ""}">
                <span class="feedback-icon"><i class="fa-solid ${f.kind === "Problem" ? "fa-bug" : "fa-lightbulb"}"></i></span>
                <div class="feedback-main">
                    <div class="feedback-top">
                        <strong>${esc(feedbackKindText[f.kind])}</strong>
                        <span>${formatDate(f.createdAt)}</span>
                        ${f.pageUrl ? '<span class="feedback-page">الصفحة: ' + esc(f.pageUrl) + "</span>" : ""}
                        ${f.isDone ? '<span class="done-tag">منجزة</span>' : ""}
                    </div>
                    <p>${esc(f.message)}</p>
                    ${f.name || f.email ? '<small>' + esc(f.name || "") + (f.email ? " · " + esc(f.email) : "") + "</small>" : ""}
                </div>
                <div class="feedback-actions">
                    <button type="button" class="mini-btn" data-done="${f.id}">${f.isDone ? "إرجاع" : "تمت المعالجة"}</button>
                    <button type="button" class="mini-btn danger" data-delete-feedback="${f.id}" aria-label="حذف"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>`).join("");
}

document.getElementById("feedbackFilters").addEventListener("click", event => {
    const chip = event.target.closest("[data-filter]");
    if (chip) {
        feedbackFilter = chip.dataset.filter;
        showFeedback();
    }
});

document.getElementById("feedbackList").addEventListener("click", async event => {
    const doneButton = event.target.closest("[data-done]");
    const deleteButton = event.target.closest("[data-delete-feedback]");
    try {
        if (doneButton) {
            await api("/api/staff/feedback/" + doneButton.dataset.done + "/done", "POST");
            await loadFeedback();
        } else if (deleteButton && confirm("هل تريد حذف هذه الملاحظة؟")) {
            await api("/api/staff/feedback/" + deleteButton.dataset.deleteFeedback, "DELETE");
            await loadFeedback();
        }
    } catch (error) {
        alert(error.message);
    }
});


// ========================================
// 8. الأخبار: إضافة وتعديل وحذف
// ========================================

let allArticles = [];
let editingArticleId = null;
const articleModal = document.getElementById("articleModal");
const articleForm = document.getElementById("articleForm");

async function loadArticles() {
    const body = document.getElementById("newsTableBody");
    try {
        allArticles = await api("/api/articles?limit=100");
        body.innerHTML = allArticles.length === 0
            ? '<tr><td colspan="4" class="empty-message">لا توجد أخبار بعد.</td></tr>'
            : allArticles.map(a => `
                <tr>
                    <td><a class="news-link" href="/article/article.html?id=${a.id}" target="_blank" rel="noopener">${esc(a.title)}</a></td>
                    <td><span class="news-type type-${esc(a.type)}">${esc(articleTypeText[a.type] || a.type)}</span></td>
                    <td>${formatDate(a.publishedAt)}</td>
                    <td class="row-actions">
                        <button type="button" class="mini-btn" data-edit="${a.id}"><i class="fa-solid fa-pen"></i> تعديل</button>
                        <button type="button" class="mini-btn danger" data-delete-article="${a.id}"><i class="fa-solid fa-trash"></i> حذف</button>
                    </td>
                </tr>`).join("");
    } catch (error) {
        body.innerHTML = '<tr><td colspan="4" class="empty-message">' + esc(error.message) + "</td></tr>";
    }
}

// Opens the form empty (add) or filled with one article (edit). The list has only a summary,
// so for editing we ask the server for the full text.
async function openArticleForm(id) {
    editingArticleId = id;
    articleForm.reset();
    document.getElementById("articleFormTitle").textContent = id ? "تعديل الخبر" : "إضافة خبر";
    document.getElementById("articleDate").value = todayText();

    if (id) {
        try {
            const article = await api("/api/articles/" + id);
            document.getElementById("articleTitle").value = article.title;
            document.getElementById("articleType").value = article.type;
            document.getElementById("articleDate").value = String(article.publishedAt).substring(0, 10);
            document.getElementById("articleBody").value = article.body;
        } catch (error) {
            alert(error.message);
            return;
        }
    }
    articleModal.style.display = "flex";
    document.getElementById("articleTitle").focus();
}

document.getElementById("addArticleBtn").addEventListener("click", () => openArticleForm(null));
document.getElementById("closeArticleModal").addEventListener("click", () => { articleModal.style.display = "none"; });
document.getElementById("cancelArticleBtn").addEventListener("click", () => { articleModal.style.display = "none"; });
articleModal.addEventListener("click", event => {
    if (event.target === articleModal) {
        articleModal.style.display = "none";
    }
});

articleForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = {
        title: document.getElementById("articleTitle").value.trim(),
        type: document.getElementById("articleType").value,
        publishedAt: document.getElementById("articleDate").value,
        body: document.getElementById("articleBody").value.trim()
    };
    try {
        const result = editingArticleId
            ? await api("/api/staff/articles/" + editingArticleId, "PUT", data)
            : await api("/api/staff/articles", "POST", data);
        articleModal.style.display = "none";
        alert(result.message);
        loadArticles();
    } catch (error) {
        alert(error.message);
    }
});

document.getElementById("newsTableBody").addEventListener("click", async event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete-article]");
    if (editButton) {
        openArticleForm(Number(editButton.dataset.edit));
    } else if (deleteButton) {
        const article = allArticles.find(a => a.id === Number(deleteButton.dataset.deleteArticle));
        if (!confirm("هل تريد حذف «" + (article ? article.title : "") + "»؟ لا يمكن التراجع عن الحذف.")) return;
        try {
            await api("/api/staff/articles/" + deleteButton.dataset.deleteArticle, "DELETE");
            loadArticles();
        } catch (error) {
            alert(error.message);
        }
    }
});


// ========================================
// 9. تشغيل الصفحة
// ========================================

document.addEventListener("DOMContentLoaded", async () => {
    // Only chamber staff can see this page. Others see a message with a login link.
    const isStaff = await requireStaff(document.getElementById("accessDenied"), "ChamberStaff");
    if (!isStaff) return;

    const me = await getMe();
    document.getElementById("employeeName").textContent = me.fullName;
    document.getElementById("dashboard").style.display = "flex";

    // The staff AI assistant (chat button at the bottom). See addStaffAssistantChat() in common.js.
    addStaffAssistantChat();

    showView();
    loadRequests();
    loadFeedback();
    loadArticles();
});
