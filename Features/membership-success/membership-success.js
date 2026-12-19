// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Confirmation page: shows the answer the backend gave when the membership form was sent.
// membership.js saved that answer in sessionStorage under "membershipResult".

const requestNumberElement = document.getElementById("requestNumber");
const confirmedOwner = document.getElementById("confirmedOwner");
const confirmedBusiness = document.getElementById("confirmedBusiness");
const requestDateElement = document.getElementById("requestDate");
const trackLink = document.getElementById("trackLink");
const copyButton = document.getElementById("copyRequestNumber");

// قراءة نتيجة الطلب المحفوظة
const savedResult = sessionStorage.getItem("membershipResult");
const result = savedResult ? JSON.parse(savedResult) : null;

if (result) {

    // textContent يعرض النص كما هو (آمن)
    requestNumberElement.textContent = result.requestNumber;
    confirmedOwner.textContent = result.ownerName;
    confirmedBusiness.textContent = result.businessName;

    // تاريخ تقديم الطلب كما سجله الخادم، بتنسيق الأردن
    requestDateElement.textContent = new Date(result.createdAt).toLocaleDateString("ar-JO", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });

    // رابط متابعة هذا الطلب مباشرة
    trackLink.href = "/membership-track/membership-track.html?number=" + encodeURIComponent(result.requestNumber);

} else {

    // في حال فتح صفحة التأكيد مباشرة دون تقديم طلب
    requestNumberElement.textContent = "لا يوجد طلب جديد";
}


// ==========================================
// نسخ الرقم المرجعي للطلب
// ==========================================

copyButton.addEventListener("click", async function () {

    if (!result) {
        alert("لا يوجد رقم طلب لنسخه.");
        return;
    }

    try {
        // نسخ الرقم إلى الحافظة
        await navigator.clipboard.writeText(result.requestNumber);
        copyButton.innerHTML = '<i class="fa-solid fa-check"></i> تم النسخ';
    } catch (error) {
        alert("تعذر نسخ الرقم، يرجى نسخه يدويًا.");
    }
});
