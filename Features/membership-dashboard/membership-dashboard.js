// Staff dashboard for the requests (membership-dashboard.html). Membership requests are shown first;
// the type list also shows the renewal and certificate requests.
// The requests come from GET /api/staff/requests?type=Membership (MembershipDashboardController.cs).
// Staff can accept or reject a request only while it is Pending, and a rejection needs a reason.
// The backend checks both rules too, the page only makes them easy to follow.

// ========================================
// 1. الحصول على عناصر الصفحة
// ========================================

const membershipTableBody = document.getElementById("membershipTableBody");
const searchMembership = document.getElementById("searchMembership");
const typeFilter = document.getElementById("typeFilter");
const membershipStats = document.getElementById("membershipStats");

// عناصر عرض سبب رفض الطلب / ملاحظة الموظف
const rejectionReasonSection = document.getElementById("rejectionReasonSection");
const detailRejectionReason = document.getElementById("detailRejectionReason");
const noteTitle = document.getElementById("noteTitle");

// عناصر نافذة تفاصيل الطلب
const requestModal = document.getElementById("requestModal");
const closeRequestModal = document.getElementById("closeRequestModal");
const acceptRequestBtn = document.getElementById("acceptRequestBtn");

// عناصر نافذة رفض الطلب
const rejectRequestBtn = document.getElementById("rejectRequestBtn");
const rejectReasonModal = document.getElementById("rejectReasonModal");
const rejectionReason = document.getElementById("rejectionReason");
const closeRejectModal = document.getElementById("closeRejectModal");
const cancelRejectBtn = document.getElementById("cancelRejectBtn");
const confirmRejectBtn = document.getElementById("confirmRejectBtn");

// جميع طلبات الانتساب كما وصلت من الخادم
let membershipRequests = [];

// الطلب المفتوح حالياً في نافذة التفاصيل
let currentRequest = null;


// ========================================
// 2. تحميل الطلبات من الخادم
// ========================================

// Loads the requests of the type chosen in the list (empty value = all the types).
async function loadRequests() {
    const type = typeFilter.value;
    try {
        membershipRequests = await api("/api/staff/requests" + (type ? "?type=" + type : ""));
        displayMembershipStats();
        applySearch();
    } catch (error) {
        membershipTableBody.innerHTML =
            '<tr><td colspan="7" class="empty-message">' + esc(error.message) + "</td></tr>";
    }
}

typeFilter.addEventListener("change", loadRequests);


// ========================================
// 3. عرض الإحصائيات
// ========================================

function displayMembershipStats() {

    const total = membershipRequests.length;
    const pending = membershipRequests.filter(r => r.status === "Pending").length;
    const accepted = membershipRequests.filter(r => r.status === "Accepted").length;
    const rejected = membershipRequests.filter(r => r.status === "Rejected").length;

    membershipStats.innerHTML = `
        <div class="stat-card">
            <i class="fa-solid fa-file-lines"></i>
            <div>
                <h3>${total}</h3>
                <p>إجمالي الطلبات</p>
            </div>
        </div>

        <div class="stat-card review-stat">
            <i class="fa-solid fa-clock"></i>
            <div>
                <h3>${pending}</h3>
                <p>قيد المراجعة</p>
            </div>
        </div>

        <div class="stat-card accepted-stat">
            <i class="fa-solid fa-circle-check"></i>
            <div>
                <h3>${accepted}</h3>
                <p>طلبات مقبولة</p>
            </div>
        </div>

        <div class="stat-card rejected-stat">
            <i class="fa-solid fa-circle-xmark"></i>
            <div>
                <h3>${rejected}</h3>
                <p>طلبات مرفوضة</p>
            </div>
        </div>
    `;
}


// ========================================
// 4. لون الحالة
// ========================================

function getStatusClass(status) {
    switch (status) {
        case "Pending":
            return "status-review";
        case "Accepted":
            return "status-accepted";
        case "Rejected":
            return "status-rejected";
        default:
            return "";
    }
}


// ========================================
// 5. عرض الطلبات في الجدول
// ========================================

function displayMembershipRequests(requests) {

    if (requests.length === 0) {
        membershipTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-message">
                    لا توجد طلبات مطابقة
                </td>
            </tr>
        `;
        return;
    }

    // esc() تحمي الجدول من أي كود داخل بيانات التاجر
    membershipTableBody.innerHTML = requests.map(request => `
        <tr>
            <td>${esc(request.requestNumber)}</td>
            <td>${esc(typeText[request.type] || request.type)}</td>
            <td>${esc(request.ownerName)}</td>
            <td>${esc(request.establishmentName)}</td>
            <td>${formatDate(request.createdAt)}</td>
            <td>
                <span class="status-badge ${getStatusClass(request.status)}">
                    ${esc(statusText[request.status] || request.status)}
                </span>
            </td>
            <td>
                <button type="button" class="view-request-btn" data-id="${request.id}">
                    عرض التفاصيل
                </button>
            </td>
        </tr>
    `).join("");
}


// ========================================
// 6. البحث عن الطلبات
// ========================================

// Shows only the requests that match the search box (number, owner or establishment).
function applySearch() {
    const searchValue = searchMembership.value.trim().toLowerCase();

    const filteredRequests = membershipRequests.filter(request =>
        request.requestNumber.toLowerCase().includes(searchValue) ||
        request.ownerName.toLowerCase().includes(searchValue) ||
        request.establishmentName.toLowerCase().includes(searchValue)
    );

    displayMembershipRequests(filteredRequests);
}

searchMembership.addEventListener("input", applySearch);


// ========================================
// 7. فتح نافذة تفاصيل الطلب
// ========================================

// Puts a value in a field, or "-" when it is empty (older requests do not have every field).
function setText(id, value) {
    document.getElementById(id).textContent = value || "-";
}

function openRequestDetails(id) {

    const request = membershipRequests.find(item => item.id === id);
    if (!request) return;

    currentRequest = request;

    // المعلومات الشخصية
    setText("detailOwnerName", request.ownerName);
    setText("detailNationalId", request.nationalId);
    setText("detailOwnerPhone", request.phone);
    setText("detailOwnerEmail", request.email);

    // معلومات المنشأة
    setText("detailBusinessName", request.establishmentName);
    setText("detailBusinessType", request.businessType);
    setText("detailBusinessActivity", request.businessActivity);
    setText("detailRegistrationNumber", request.commercialRegistrationNumber);
    setText("detailGovernorate", request.governorate);
    setText("detailBusinessAddress", request.businessAddress);

    // الرقم المرجعي والحالة
    setText("detailReference", request.requestNumber);
    setText("detailStatus", statusText[request.status] || request.status);
    setText("detailType", typeText[request.type] || request.type);
    setText("detailDetails", request.details);
    // The bill is created when the request is accepted: show its number, amount and payment status.
    setText("detailBill", request.bill
        ? billSummary(request.bill) + (request.bill.paymentReference ? " (مرجع: " + request.bill.paymentReference + ")" : "")
        : (request.status === "Accepted" ? "لا توجد فاتورة" : "تصدر الفاتورة عند قبول الطلب"));
    setText("detailAccount", request.accountName
        ? request.accountName + " (" + request.accountEmail + ")"
        : "بدون حساب (زائر)");

    // ملاحظة الموظف: سبب الرفض أو ملاحظة القبول
    if (request.staffNote) {
        noteTitle.textContent = request.status === "Rejected" ? "سبب الرفض" : "ملاحظة الموظف";
        detailRejectionReason.textContent = request.staffNote;
        rejectionReasonSection.style.display = "block";
    } else {
        detailRejectionReason.textContent = "";
        rejectionReasonSection.style.display = "none";
    }

    // الوثائق المرفقة: كل رابط يفتح الملف من الخادم (للموظفين فقط)
    const documentsContainer = document.getElementById("detailDocuments");
    documentsContainer.innerHTML = "";

    if (request.documents.length === 0) {
        const none = document.createElement("div");
        none.className = "document-item";
        none.textContent = "لا توجد وثائق مرفقة بهذا الطلب.";
        documentsContainer.appendChild(none);
    }

    // استخدمنا doc بدلاً من document لتجنب التعارض مع كائن الصفحة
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


// ========================================
// 8. تفعيل زر عرض التفاصيل
// ========================================

membershipTableBody.addEventListener("click", function (event) {
    const viewButton = event.target.closest(".view-request-btn");
    if (!viewButton) return;

    openRequestDetails(Number(viewButton.dataset.id));
});


// ========================================
// 9. إغلاق نافذة التفاصيل
// ========================================

closeRequestModal.addEventListener("click", function () {
    requestModal.style.display = "none";
});

requestModal.addEventListener("click", function (event) {
    if (event.target === requestModal) {
        requestModal.style.display = "none";
    }
});


// ========================================
// 10. إرسال القرار إلى الخادم
// ========================================

// Sends the decision, then reloads the list so the table and the numbers are up to date.
async function sendDecision(decision, note) {
    try {
        await api("/api/staff/requests/" + currentRequest.id + "/decision", "POST", {
            decision: decision,
            note: note
        });

        rejectReasonModal.style.display = "none";
        requestModal.style.display = "none";

        alert(decision === "Accepted"
            ? "تم قبول الطلب بنجاح، وأُصدرت فاتورة الرسوم للدفع الإلكتروني."
            : "تم رفض الطلب وحفظ سبب الرفض بنجاح.");

        await loadRequests();
    } catch (error) {
        // For example: another staff member already decided on this request.
        alert(error.message);
    }
}


// ========================================
// 11. زر قبول الطلب
// ========================================

acceptRequestBtn.addEventListener("click", function () {
    if (!currentRequest || currentRequest.status !== "Pending") return;

    if (!confirm("هل أنت متأكد من قبول هذا الطلب؟")) return;

    sendDecision("Accepted", null);
});


// ========================================
// 12. فتح وإغلاق نافذة رفض الطلب
// ========================================

rejectRequestBtn.addEventListener("click", function () {
    if (!currentRequest || currentRequest.status !== "Pending") return;

    rejectionReason.value = "";
    rejectReasonModal.style.display = "flex";
    rejectionReason.focus();
});

closeRejectModal.addEventListener("click", function () {
    rejectReasonModal.style.display = "none";
});

cancelRejectBtn.addEventListener("click", function () {
    rejectReasonModal.style.display = "none";
});

rejectReasonModal.addEventListener("click", function (event) {
    if (event.target === rejectReasonModal) {
        rejectReasonModal.style.display = "none";
    }
});


// ========================================
// 13. تنفيذ رفض الطلب
// ========================================

confirmRejectBtn.addEventListener("click", function () {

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
// 14. تشغيل الصفحة عند فتحها
// ========================================

document.addEventListener("DOMContentLoaded", async () => {

    // Only staff can see this page. Others see a message with a login link.
    const isStaff = await requireStaff(document.getElementById("accessDenied"));
    if (!isStaff) return;

    const me = await getMe();
    document.getElementById("employeeName").textContent = me.fullName;
    document.getElementById("dashboard").style.display = "flex";

    loadRequests();
});
