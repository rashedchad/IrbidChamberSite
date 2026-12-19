// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Membership form (membership.html): a logged-in merchant fills the form and attaches the documents,
// then everything is sent to the backend. On success it opens the confirmation page (membership-success.html).
// The login check (memberGate) and the file boxes (setupFileBoxes) are in /shared/common.js.

const membershipForm = document.getElementById("membershipForm");

// The three file fields. The names match MembershipFormDto in the backend.
const idCopyInput = document.getElementById("idCopy");
const commercialRegisterInput = document.getElementById("commercialRegister");
const leaseContractInput = document.getElementById("leaseContract");

// Show the form only to a logged-in merchant (no membership needed: this is how you become a member).
memberGate(document.getElementById("gate"), membershipForm, false).then(me => {
    if (me && me.membershipNumber) {
        // Already a member: nothing to request here.
        membershipForm.hidden = true;
        document.getElementById("gate").innerHTML = gateCardHtml(
            "fa-solid fa-id-badge",
            "أنت عضو في الغرفة",
            "رقم عضويتك هو <strong>" + esc(me.membershipNumber) + "</strong>. يمكنك تجديد العضوية أو طلب شهادة منشأ.",
            '<a class="gate-btn" href="/renewal/renewal.html">تجديد العضوية</a><a class="gate-btn light" href="/account/account.html">حسابي</a>');
    }
});

setupFileBoxes(membershipForm);

membershipForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // الرقم الوطني: 10 أرقام
    const nationalId = document.getElementById("nationalId").value.trim();
    if (!/^[0-9]{10}$/.test(nationalId)) {
        alert("يرجى إدخال رقم وطني صحيح يتكون من 10 أرقام.");
        return;
    }

    // رقم الهاتف الأردني: يبدأ بـ 07 ويتكون من 10 أرقام
    const phone = document.getElementById("ownerPhone").value.trim();
    if (!/^07[0-9]{8}$/.test(phone)) {
        alert("يرجى إدخال رقم هاتف صحيح يبدأ بـ 07 ويتكون من 10 أرقام.");
        return;
    }

    // الموافقة على الإقرار
    if (!document.getElementById("agreeTerms").checked) {
        alert("يرجى الموافقة على الإقرار قبل إرسال الطلب.");
        return;
    }

    // Put the fields and the files in a FormData. The names match MembershipFormDto in the backend.
    const formData = new FormData();
    formData.append("ownerName", document.getElementById("ownerName").value.trim());
    formData.append("nationalId", nationalId);
    formData.append("ownerPhone", phone);
    formData.append("ownerEmail", document.getElementById("ownerEmail").value.trim());
    formData.append("businessName", document.getElementById("businessName").value.trim());
    formData.append("businessType", document.getElementById("businessType").value);
    formData.append("businessActivity", document.getElementById("businessActivity").value.trim());
    formData.append("registrationNumber", document.getElementById("registrationNumber").value.trim());
    formData.append("businessAddress", document.getElementById("businessAddress").value.trim());

    if (idCopyInput.files[0]) {
        formData.append("idCopy", idCopyInput.files[0]);
    }
    if (commercialRegisterInput.files[0]) {
        formData.append("commercialRegister", commercialRegisterInput.files[0]);
    }
    if (leaseContractInput.files[0]) {
        formData.append("leaseContract", leaseContractInput.files[0]);
    }

    // منع الضغط المتكرر على زر الإرسال أثناء الإرسال
    const submitButton = membershipForm.querySelector('button[type="submit"]');
    const buttonHtml = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.textContent = "جارٍ إرسال الطلب...";

    try {
        const result = await api("/api/requests/membership", "POST", formData);

        // Keep the answer for the confirmation page, then open it.
        sessionStorage.setItem("membershipResult", JSON.stringify(result));
        window.location.href = "/membership-success/membership-success.html";

    } catch (error) {
        // For example: a membership request already exists for this commercial registration number.
        alert(error.message);
        submitButton.disabled = false;
        submitButton.innerHTML = buttonHtml;
    }
});
