// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Tracking page (membership-track.html): anyone types a request number and sees its status.
// The data comes from GET /api/requests/track/{number}. It works for every request type.

// الحصول على عناصر الصفحة
const trackForm = document.getElementById("trackForm");
const referenceInput = document.getElementById("referenceNumber");
const trackResult = document.getElementById("trackResult");

// For each status: the CSS class, the icon and the sentence shown to the member.
const statusLook = {
    Pending: {
        className: "status-review",
        icon: "fa-clock",
        message: "طلبك حالياً قيد المراجعة من قبل الموظف المختص."
    },
    Accepted: {
        className: "status-accepted",
        icon: "fa-circle-check",
        message: "تمت الموافقة على طلبك بنجاح."
    },
    Rejected: {
        className: "status-rejected",
        icon: "fa-circle-xmark",
        message: "نعتذر، تم رفض طلبك. يمكنك الاطلاع على سبب الرفض أدناه."
    }
};

// البحث عن الطلب في الخادم وعرض النتيجة
async function trackRequest(number) {

    trackResult.hidden = false;
    trackResult.innerHTML = '<p class="status-message">جارٍ البحث عن الطلب...</p>';

    try {
        const request = await api("/api/requests/track/" + encodeURIComponent(number));
        showRequest(request);

    } catch (error) {
        // لم يتم العثور على الطلب (أو خطأ آخر من الخادم)
        trackResult.innerHTML = `
            <div class="result-message not-found">
                <i class="fa-solid fa-circle-exclamation"></i>
                <h3>لم يتم العثور على الطلب</h3>
                <p>${esc(error.message)}</p>
            </div>
        `;
    }
}

// عرض تفاصيل الطلب وحالته. esc() تمنع إدخال كود عن طريق البيانات.
function showRequest(request) {

    const look = statusLook[request.status] || statusLook.Pending;

    trackResult.innerHTML = `
        <div class="request-details">

            <h2>تفاصيل الطلب</h2>

            <div class="detail-row">
                <span>الرقم المرجعي:</span>
                <strong>${esc(request.requestNumber)}</strong>
            </div>

            <div class="detail-row">
                <span>نوع الطلب:</span>
                <strong>${esc(typeText[request.type] || request.type)}</strong>
            </div>

            ${request.originType ? `<div class="detail-row"><span>نوع الشهادة:</span><strong>${esc(originTypeText[request.originType])}</strong></div>` : ""}

            <div class="detail-row">
                <span>اسم التاجر:</span>
                <strong>${esc(request.ownerName)}</strong>
            </div>

            <div class="detail-row">
                <span>اسم المنشأة:</span>
                <strong>${esc(request.establishmentName)}</strong>
            </div>

            <div class="detail-row">
                <span>تاريخ تقديم الطلب:</span>
                <strong>${formatDate(request.createdAt)}</strong>
            </div>

            <div class="status-box ${look.className}">
                <i class="fa-solid ${look.icon}"></i>
                <strong>${esc(statusText[request.status] || request.status)}</strong>
            </div>

            <p class="status-message">${look.message}</p>

        </div>
    `;

    // The note the staff wrote: the rejection reason (red box) or a note on an accepted request (green box).
    if (request.staffNote) {
        const isRejected = request.status === "Rejected";

        const noteBox = document.createElement("div");
        noteBox.className = isRejected ? "rejection-reason-box" : "staff-note-box";

        const noteTitle = document.createElement("h3");
        noteTitle.textContent = isRejected ? "سبب رفض الطلب" : "ملاحظة الموظف";

        const noteText = document.createElement("p");
        noteText.textContent = request.staffNote;

        noteBox.append(noteTitle, noteText);
        trackResult.querySelector(".request-details").appendChild(noteBox);
    }

    // Fees and payment (payment portal): the merchant issues the bill there, so the box shows
    // either the bill (paid / not paid) or a link to issue one once the request is accepted.
    const details = trackResult.querySelector(".request-details");
    if (request.bill) {
        const bill = request.bill;
        const isPaid = bill.status === "Paid";

        details.insertAdjacentHTML("beforeend", `
            <div class="bill-box ${isPaid ? "paid" : ""}">
                <h3><i class="fa-solid fa-file-invoice-dollar"></i> الرسوم والدفع (إي فواتيركم)</h3>
                <div class="detail-row"><span>رقم الفاتورة:</span><strong dir="ltr">${esc(bill.billNumber)}</strong></div>
                <div class="detail-row"><span>المبلغ:</span><strong>${bill.amount} د.أ</strong></div>
                <div class="detail-row"><span>حالة الدفع:</span><strong>${billStatusText[bill.status]}</strong></div>
                ${isPaid
                    ? '<div class="detail-row"><span>رقم مرجع الدفع:</span><strong>' + esc(bill.paymentReference) + "</strong></div>"
                    : '<a class="bill-pay-link" href="' + paymentUrl(bill.billNumber) + '"><i class="fa-solid fa-credit-card"></i> ادفع الفاتورة الآن</a>'}
            </div>
        `);
    } else if (request.status === "Accepted") {
        details.insertAdjacentHTML("beforeend", `
            <div class="bill-box">
                <h3><i class="fa-solid fa-file-invoice-dollar"></i> الرسوم والدفع (إي فواتيركم)</h3>
                <p class="status-message">تمت الموافقة على طلبك. لدفع الرسوم: ادخل بوابة الدفع الإلكتروني، اختر هذا الطلب واكتب المبلغ، وسيصدر لك رقم فاتورة من 14 رقماً.</p>
                <a class="bill-pay-link" href="/payment/payment.html?request=${encodeURIComponent(request.requestNumber)}">
                    <i class="fa-solid fa-file-circle-plus"></i> إصدار فاتورة ودفع الرسوم
                </a>
            </div>
        `);
    } else if (request.status === "Pending") {
        details.insertAdjacentHTML("beforeend", `
            <div class="bill-box waiting">
                <h3><i class="fa-solid fa-file-invoice-dollar"></i> الرسوم والدفع</h3>
                <p class="status-message">يمكنك دفع الرسوم بعد موافقة الموظف المختص على الطلب.</p>
            </div>
        `);
    }
}

// عند إرسال نموذج البحث
trackForm.addEventListener("submit", function (event) {
    event.preventDefault();
    trackRequest(referenceInput.value.trim().toUpperCase());
});

// If the page was opened with ?number=R-2026-0001 (from the confirmation page), search directly.
const presetNumber = new URLSearchParams(window.location.search).get("number");
if (presetNumber) {
    referenceInput.value = presetNumber;
    trackRequest(presetNumber.trim().toUpperCase());
}
