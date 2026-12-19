// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Renewal page (renewal.html): a logged-in chamber member renews the membership.
// The merchant types the membership number and attaches one file; it is sent to RenewalController.cs.
// memberGate, setupFileBoxes and the other helpers are in /shared/common.js.

const form = document.getElementById("renewal-form");
const numberInput = document.getElementById("membershipNumber");
const numberCheck = document.getElementById("number-check");
const fileInput = document.getElementById("document");
const sendButton = document.getElementById("send-btn");
const errorBox = document.getElementById("form-error");

let myNumber = "";

// Show the form only to a logged-in member, then fill the membership card.
memberGate(document.getElementById("gate"), form, true).then(me => {
    if (!me) {
        return;
    }
    myNumber = me.membershipNumber;
    document.getElementById("card-name").textContent = me.fullName;
    document.getElementById("card-number").textContent = me.membershipNumber;
    showTimeLeft(me.membershipExpiresAt);
});

// The ring on the card: days left until the membership ends (out of one year).
function showTimeLeft(expiresAt) {
    const ring = document.getElementById("time-ring");
    const days = expiresAt ? Math.ceil((new Date(expiresAt) - new Date()) / 86400000) : 0;
    const percent = Math.max(0, Math.min(100, Math.round(days / 365 * 100)));

    ring.style.setProperty("--left", percent);
    ring.classList.toggle("soon", days <= 60);
    document.getElementById("time-left").textContent = days > 0 ? days + " يوم" : "منتهية";
    document.getElementById("time-text").textContent = days > 0
        ? "تنتهي في " + formatDate(expiresAt)
        : "العضوية منتهية، جدّدها الآن";
}

// The step bar and the send button follow what is filled.
function updateSteps() {
    const typed = numberInput.value.trim();
    const numberOk = typed !== "" && typed === myNumber;
    const fileOk = fileInput.files.length > 0;

    numberInput.classList.toggle("ok", numberOk);
    numberInput.classList.toggle("bad", typed.length >= 6 && !numberOk);
    if (numberOk) {
        numberCheck.className = "field-hint ok";
        numberCheck.innerHTML = '<i class="fa-solid fa-circle-check"></i> رقم العضوية صحيح';
    } else if (typed.length >= 6) {
        numberCheck.className = "field-hint bad";
        numberCheck.textContent = "الرقم لا يطابق رقم عضوية حسابك";
    } else {
        numberCheck.className = "field-hint";
        numberCheck.textContent = "رقم العضوية موجود في صفحة حسابي وعلى شهادة العضوية.";
    }

    document.getElementById("step-1").classList.toggle("done", numberOk);
    document.getElementById("step-2").classList.toggle("done", fileOk);
    document.getElementById("step-3").classList.toggle("done", numberOk && fileOk);
    sendButton.disabled = !(numberOk && fileOk);
}

numberInput.addEventListener("input", updateSteps);
fileInput.addEventListener("change", updateSteps);
document.getElementById("fill-number").addEventListener("click", () => {
    numberInput.value = myNumber;
    updateSteps();
});

setupFileBoxes(form);

form.addEventListener("submit", async event => {
    event.preventDefault();
    errorBox.className = "form-error";

    // The names match RenewalDto in the backend.
    const data = new FormData();
    data.append("membershipNumber", numberInput.value.trim());
    data.append("document", fileInput.files[0]);

    sendButton.disabled = true;
    try {
        const result = await api("/api/requests/renewal", "POST", data);
        form.hidden = true;
        showDone(result.requestNumber);
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.className = "form-error show";
        sendButton.disabled = false;
    }
});

// The "request sent" card with the request number.
function showDone(requestNumber) {
    const done = document.getElementById("done");
    done.innerHTML = `
        <div class="done-card">
            <div class="done-icon"><i class="fa-solid fa-check"></i></div>
            <h2>تم إرسال طلب التجديد</h2>
            <p>سيراجع الموظف المختص طلبك، ويمكنك متابعته برقم الطلب التالي:</p>
            <div class="done-number">${esc(requestNumber)}</div>
            <div class="done-actions">
                <a class="gate-btn" href="/membership-track/membership-track.html?number=${encodeURIComponent(requestNumber)}">متابعة الطلب</a>
                <a class="gate-btn light" href="/account/account.html">طلباتي</a>
            </div>
        </div>`;
    done.hidden = false;
}
