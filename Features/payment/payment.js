// Payment portal (payment.html): generate a bill from a request number, bill inquiry, and payment
// (eFAWATEERcom simulation). Talks to PaymentController.cs. No card or bank details are asked for.

const generateForm = document.getElementById("generateForm");
const requestNumberInput = document.getElementById("requestNumber");
const inquiryForm = document.getElementById("inquiryForm");
const billNumberInput = document.getElementById("billNumber");
const tabGenerate = document.getElementById("tabGenerate");
const tabInquiry = document.getElementById("tabInquiry");
const newBillNote = document.getElementById("newBillNote");
const inquiryError = document.getElementById("inquiryError");
const billSection = document.getElementById("billSection");
const payArea = document.getElementById("payArea");
const receiptArea = document.getElementById("receiptArea");
const payBtn = document.getElementById("payBtn");
const confirmModal = document.getElementById("confirmModal");
const confirmPayBtn = document.getElementById("confirmPayBtn");

// The bill shown now (as the server sent it).
let currentBill = null;

// Shows a date and time in Jordanian format.
function showDate(value) {
    return new Date(value).toLocaleDateString("ar-JO", { year: "numeric", month: "long", day: "numeric" });
}


// ========================================
// 1. التبديل: إصدار فاتورة / لدي رقم فاتورة
// ========================================

function showTab(generate) {
    generateForm.style.display = generate ? "block" : "none";
    inquiryForm.style.display = generate ? "none" : "block";
    tabGenerate.classList.toggle("active", generate);
    tabInquiry.classList.toggle("active", !generate);
    inquiryError.style.display = "none";
}

tabGenerate.addEventListener("click", () => showTab(true));
tabInquiry.addEventListener("click", () => showTab(false));

function showError(text) {
    inquiryError.textContent = text;
    inquiryError.style.display = "block";
}


// ========================================
// 2. إصدار فاتورة برقم الطلب
// ========================================

// Gives the request number to the server, which answers with the bill (number + amount).
// If the request already has a bill, the same bill comes back (it is not created twice).
async function generateBill(requestNumber) {
    inquiryError.style.display = "none";
    billSection.style.display = "none";

    try {
        const bill = await api("/api/payment/bills/generate", "POST", { requestNumber: requestNumber });
        showBill(bill);
        newBillNote.style.display = "block";
        // Keep the bill number in the other tab too, for a later inquiry.
        billNumberInput.value = bill.billNumber;
    } catch (error) {
        // For example: the request is still pending, or it was rejected.
        showError(error.message);
    }
}

generateForm.addEventListener("submit", function (event) {
    event.preventDefault();
    generateBill(requestNumberInput.value.trim().toUpperCase());
});


// ========================================
// 3. الاستعلام برقم الفاتورة
// ========================================

async function inquiry(number) {
    inquiryError.style.display = "none";
    billSection.style.display = "none";

    try {
        const bill = await api("/api/payment/bills/" + encodeURIComponent(number));
        showBill(bill);
    } catch (error) {
        showError(error.message);
    }
}

inquiryForm.addEventListener("submit", function (event) {
    event.preventDefault();
    inquiry(billNumberInput.value.trim());
});

// رقم الفاتورة: أرقام فقط
billNumberInput.addEventListener("input", function () {
    this.value = this.value.replace(/[^0-9]/g, "");
});


// ========================================
// 4. عرض الفاتورة (غير مدفوعة: زر الدفع، مدفوعة: الإيصال)
// ========================================

function showBill(bill) {
    currentBill = bill;
    newBillNote.style.display = "none";

    // textContent shows the text as it is (safe).
    document.getElementById("billBiller").textContent = bill.billerName;
    document.getElementById("billNumberText").textContent = bill.billNumber;
    document.getElementById("billDescription").textContent = bill.description;
    document.getElementById("billCreated").textContent = showDate(bill.createdAt);
    document.getElementById("billDue").textContent = showDate(bill.dueDate);
    document.getElementById("billAmount").textContent = bill.amount;

    const isPaid = bill.status === "Paid";
    payArea.style.display = isPaid ? "none" : "block";
    receiptArea.style.display = isPaid ? "block" : "none";

    if (isPaid) {
        document.getElementById("receiptReference").textContent = bill.paymentReference;
        document.getElementById("receiptDate").textContent = showDate(bill.paidAt);
        document.getElementById("receiptAmount").textContent = bill.amount;
    }

    billSection.style.display = "block";
    billSection.scrollIntoView({ behavior: "smooth", block: "start" });
}


// ========================================
// 5. الدفع: نافذة التأكيد ثم إرسال الدفع
// ========================================

payBtn.addEventListener("click", function () {
    if (!currentBill) return;

    document.getElementById("confirmAmount").textContent = currentBill.amount;
    document.getElementById("confirmNumber").textContent = currentBill.billNumber;
    confirmModal.style.display = "flex";
});

document.getElementById("cancelPayBtn").addEventListener("click", function () {
    confirmModal.style.display = "none";
});

confirmModal.addEventListener("click", function (event) {
    if (event.target === confirmModal) {
        confirmModal.style.display = "none";
    }
});

confirmPayBtn.addEventListener("click", async function () {
    confirmPayBtn.disabled = true;

    try {
        const paidBill = await api("/api/payment/bills/" + encodeURIComponent(currentBill.billNumber) + "/pay", "POST");
        confirmModal.style.display = "none";
        showBill(paidBill);
    } catch (error) {
        // For example: the bill was already paid.
        confirmModal.style.display = "none";
        alert(error.message);
    } finally {
        confirmPayBtn.disabled = false;
    }
});


// ========================================
// 6. جدول الرسوم
// ========================================

async function loadFees() {
    const feesBody = document.getElementById("feesBody");
    try {
        const fees = await api("/api/payment/fees");
        feesBody.innerHTML = fees.map(f => `
            <tr>
                <td>${esc(f.service)}</td>
                <td>${f.amount} د.أ</td>
            </tr>`).join("");
    } catch (error) {
        feesBody.innerHTML = '<tr><td colspan="2">' + esc(error.message) + "</td></tr>";
    }
}


// ========================================
// 7. تشغيل الصفحة
// ========================================

loadFees();

const params = new URLSearchParams(window.location.search);

// Opened with ?bill=2026000001 (from the tracking page or my account): show that bill directly.
const presetBill = params.get("bill");
// Opened with ?request=R-2026-0001 (from the tracking page): generate / show the bill of that request.
const presetRequest = params.get("request");

if (presetBill) {
    showTab(false);
    billNumberInput.value = presetBill;
    inquiry(presetBill);
} else if (presetRequest) {
    requestNumberInput.value = presetRequest;
    generateBill(presetRequest.trim().toUpperCase());
}
