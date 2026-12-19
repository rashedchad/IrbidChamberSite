// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Payment portal (payment.html): eFAWATEERcom SIMULATION. Talks to PaymentController.cs.
// 1) Issue a bill: the logged-in merchant picks an accepted request or course, types the amount,
//    and gets a 14-digit bill number.
// 2) Inquiry: show a bill by its number. 3) Pay it (no card or bank details are asked for).

const issueForm = document.getElementById("issueForm");
const issueGate = document.getElementById("issueGate");
const issueError = document.getElementById("issueError");
const payItemsBox = document.getElementById("payItems");
const amountInput = document.getElementById("amountInput");
const feeHint = document.getElementById("feeHint");
const inquiryForm = document.getElementById("inquiryForm");
const billNumberInput = document.getElementById("billNumber");
const newBillNote = document.getElementById("newBillNote");
const inquiryError = document.getElementById("inquiryError");
const billSection = document.getElementById("billSection");
const payArea = document.getElementById("payArea");
const receiptArea = document.getElementById("receiptArea");
const payBtn = document.getElementById("payBtn");
const confirmModal = document.getElementById("confirmModal");
const confirmPayBtn = document.getElementById("confirmPayBtn");

// The bill shown now (as the server sent it), and the services the merchant can pay for.
let currentBill = null;
let payItems = [];

// Shows a date in Jordanian format. The server saves times in UTC; a time read back from the database
// has no "Z" at the end, so we add it, otherwise the browser would read it as local time.
function showDate(value) {
    let text = String(value);
    if (text.includes("T") && !/(Z|[+-]\d\d:\d\d)$/.test(text)) {
        text += "Z";
    }
    return new Date(text).toLocaleDateString("ar-JO", { year: "numeric", month: "long", day: "numeric" });
}

// 20261219483726 → "2026 1219 4837 26": easier to read.
function groupDigits(number) {
    return String(number).replace(/(\d{4})(?=\d)/g, "$1 ");
}

function showError(box, text) {
    box.textContent = text;
    box.style.display = "block";
}


// ========================================
// 1. إصدار فاتورة جديدة
// ========================================

const itemIcons = { Membership: "fa-building", Renewal: "fa-rotate", Certificate: "fa-stamp", Course: "fa-graduation-cap" };

// Loads the accepted, unpaid services of the logged-in merchant and shows them as choices.
async function loadPayItems(presetRequest) {
    const me = await getMe();
    const next = encodeURIComponent(window.location.pathname + window.location.search);

    if (!me.isLoggedIn || me.role !== "Member") {
        issueGate.innerHTML = gateCardHtml(
            "fa-solid fa-right-to-bracket",
            "سجّل الدخول لإصدار فاتورة",
            "إصدار الفواتير متاح للتاجر بعد تسجيل الدخول. إذا كان لديك رقم فاتورة، استعلم عنه وادفعه من المربع التالي.",
            `<a class="gate-btn" href="/account/account.html?next=${next}">تسجيل الدخول</a>`);
        return;
    }

    try {
        payItems = await api("/api/payment/payables");
    } catch (error) {
        showError(issueError, error.message);
        return;
    }

    if (payItems.length === 0) {
        issueGate.innerHTML = gateCardHtml(
            "fa-regular fa-face-smile",
            "لا توجد رسوم بانتظار الدفع",
            "تظهر هنا طلباتك وتسجيلاتك في الدورات بعد قبولها من الموظف المختص.",
            '<a class="gate-btn light" href="/account/account.html">طلباتي</a>');
        return;
    }

    payItemsBox.innerHTML = payItems.map((item, i) => `
        <label class="pay-item">
            <input type="radio" name="payItem" value="${i}">
            <span class="pay-item-icon"><i class="fa-solid ${itemIcons[item.type] || "fa-file-invoice"}"></i></span>
            <span class="pay-item-text">
                <strong>${esc(item.type === "Course" ? "دورة تدريبية" : typeText[item.type])} — ${esc(item.title)}</strong>
                <small>${item.kind === "request" ? "رقم الطلب " + esc(item.number) : "تسجيل في دورة"}${item.bill ? " · فاتورة غير مدفوعة: " + esc(item.bill.billNumber) : ""}</small>
            </span>
            <span class="pay-item-fee">${item.officialFee} د.أ<small>الرسوم المعتمدة</small></span>
        </label>`).join("");
    issueForm.hidden = false;

    payItemsBox.querySelectorAll("input").forEach(radio => radio.addEventListener("change", chooseItem));

    // Opened with ?request=R-2026-0002 (from tracking or my account): choose that request.
    let preset = 0;
    if (presetRequest) {
        const found = payItems.findIndex(item => item.number === presetRequest);
        preset = found >= 0 ? found : 0;
    }
    payItemsBox.querySelectorAll("input")[preset].checked = true;
    chooseItem();
}

// When a service is chosen: show its official fee as a hint, with a button that fills it in.
function chooseItem() {
    const item = selectedItem();
    if (!item) {
        return;
    }
    feeHint.innerHTML = 'الرسوم المعتمدة لهذه الخدمة: <strong>' + item.officialFee + ' د.أ</strong>'
        + '<button type="button" class="fee-chip" id="useFee">استخدم هذا المبلغ</button>';
    document.getElementById("useFee").addEventListener("click", () => {
        amountInput.value = item.officialFee;
        amountInput.focus();
    });
}

function selectedItem() {
    const checked = payItemsBox.querySelector("input:checked");
    return checked ? payItems[Number(checked.value)] : null;
}

issueForm.addEventListener("submit", async event => {
    event.preventDefault();
    issueError.style.display = "none";

    const item = selectedItem();
    const amount = Number(amountInput.value);
    if (!item) {
        showError(issueError, "يرجى اختيار الخدمة المراد دفعها");
        return;
    }
    if (!amount || amount <= 0) {
        showError(issueError, "يرجى كتابة مبلغ صحيح أكبر من صفر");
        amountInput.focus();
        return;
    }

    const button = document.getElementById("issueBtn");
    button.disabled = true;
    try {
        const bill = await api("/api/payment/bills/issue", "POST", { itemKind: item.kind, itemId: item.id, amount: amount });
        billNumberInput.value = bill.billNumber;
        showBill(bill);
        newBillNote.style.display = "block";
        amountInput.value = "";
        loadPayItems(item.number);
    } catch (error) {
        showError(issueError, error.message);
    } finally {
        button.disabled = false;
    }
});


// ========================================
// 2. الاستعلام برقم الفاتورة
// ========================================

async function inquiry(number) {
    inquiryError.style.display = "none";
    billSection.style.display = "none";

    try {
        const bill = await api("/api/payment/bills/" + encodeURIComponent(number));
        showBill(bill);
    } catch (error) {
        showError(inquiryError, error.message);
    }
}

inquiryForm.addEventListener("submit", event => {
    event.preventDefault();
    const number = billNumberInput.value.trim();
    if (number.length !== 14) {
        showError(inquiryError, "رقم الفاتورة يتكون من 14 رقماً");
        return;
    }
    inquiry(number);
});

// رقم الفاتورة: أرقام فقط
billNumberInput.addEventListener("input", function () {
    this.value = this.value.replace(/[^0-9]/g, "");
});


// ========================================
// 3. عرض الفاتورة (غير مدفوعة: زر الدفع، مدفوعة: الإيصال)
// ========================================

function showBill(bill) {
    currentBill = bill;
    newBillNote.style.display = "none";

    // textContent shows the text as it is (safe).
    document.getElementById("billBiller").textContent = bill.billerName;
    document.getElementById("billNumberText").textContent = groupDigits(bill.billNumber);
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
// 4. الدفع: نافذة التأكيد ثم إرسال الدفع
// ========================================

payBtn.addEventListener("click", () => {
    if (!currentBill) return;

    document.getElementById("confirmAmount").textContent = currentBill.amount;
    document.getElementById("confirmNumber").textContent = groupDigits(currentBill.billNumber);
    confirmModal.style.display = "flex";
});

document.getElementById("cancelPayBtn").addEventListener("click", () => {
    confirmModal.style.display = "none";
});

confirmModal.addEventListener("click", event => {
    if (event.target === confirmModal) {
        confirmModal.style.display = "none";
    }
});

confirmPayBtn.addEventListener("click", async () => {
    confirmPayBtn.disabled = true;

    try {
        const paidBill = await api("/api/payment/bills/" + encodeURIComponent(currentBill.billNumber) + "/pay", "POST");
        confirmModal.style.display = "none";
        showBill(paidBill);
        loadPayItems();
    } catch (error) {
        // For example: the bill was already paid.
        confirmModal.style.display = "none";
        alert(error.message);
    } finally {
        confirmPayBtn.disabled = false;
    }
});


// ========================================
// 5. تشغيل الصفحة
// ========================================

const params = new URLSearchParams(window.location.search);

// ?request=R-2026-0002 (from tracking or my account): that request is chosen in step 1.
loadPayItems(params.get("request"));

// ?bill=20261219483726 (from tracking or my account): show that bill directly.
const presetBill = params.get("bill");
if (presetBill) {
    billNumberInput.value = presetBill;
    inquiry(presetBill);
}
