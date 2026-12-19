// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Certificate of origin page (certificate.html): a logged-in chamber member chooses the kind of
// certificate, fills the shipment data and attaches the three documents of that kind.
// It is sent to CertificateController.cs. memberGate and setupFileBoxes are in /shared/common.js.

const form = document.getElementById("certificate-form");
const documentsBox = document.getElementById("documents");
const errorBox = document.getElementById("form-error");

// The documents of each kind (the same list as RequiredDocuments in CertificateController.cs).
const requiredDocuments = {
    Foreign: [
        { icon: "fa-file-invoice", text: "البيان الجمركي" },
        { icon: "fa-receipt", text: "فاتورة الشراء من التاجر الذي استلم البضاعة" },
        { icon: "fa-file-export", text: "فاتورة التصدير صادرة عن نفس التاجر" }
    ],
    ArabLeague: [
        { icon: "fa-industry", text: "شهادة صادرة عن غرفة الصناعة" },
        { icon: "fa-receipt", text: "فاتورة الشراء" },
        { icon: "fa-file-signature", text: "فاتورة التصدير مع عدم ممانعة للتصدير صادرة عن المصنع" }
    ]
};

memberGate(document.getElementById("gate"), form, true);

// Builds the three file boxes of the chosen kind.
function showDocuments() {
    const kind = form.elements.originType.value;
    documentsBox.innerHTML = requiredDocuments[kind].map((doc, i) => `
        <label class="file-box">
            <input type="file" name="document${i + 1}" accept=".pdf,.jpg,.jpeg,.png">
            <i class="fa-solid ${doc.icon}"></i>
            <strong>${doc.text}</strong>
            <span class="file-name">اضغط لاختيار ملف</span>
        </label>`).join("");

    document.getElementById("docs-kind").textContent = originTypeText[kind];
    setupFileBoxes(documentsBox);
    documentsBox.querySelectorAll("input").forEach(input => input.addEventListener("change", countDocuments));
    countDocuments();
}

// "2 / 3 documents attached" and the small green bar.
function countDocuments() {
    const count = [...documentsBox.querySelectorAll("input")].filter(input => input.files.length > 0).length;
    document.getElementById("docs-count").textContent = count + " / 3";
    document.getElementById("docs-bar").style.width = (count / 3 * 100) + "%";
}

form.querySelectorAll("input[name=originType]").forEach(radio => radio.addEventListener("change", showDocuments));
showDocuments();

form.addEventListener("submit", async event => {
    event.preventDefault();
    errorBox.className = "form-error";

    const destination = document.getElementById("destinationCountry").value.trim();
    const goods = document.getElementById("goodsDescription").value.trim();
    const files = [...documentsBox.querySelectorAll("input")].map(input => input.files[0]);

    // All fields and all three documents are needed (the backend checks this too).
    let problem = "";
    if (!destination) {
        problem = "يرجى إدخال بلد الوجهة";
    } else if (!goods) {
        problem = "يرجى إدخال وصف البضاعة";
    } else {
        const missing = files.findIndex(file => !file);
        if (missing >= 0) {
            problem = "يرجى إرفاق: " + requiredDocuments[form.elements.originType.value][missing].text;
        }
    }
    if (problem) {
        errorBox.textContent = problem;
        errorBox.className = "form-error show";
        errorBox.scrollIntoView({ block: "center" });
        return;
    }

    // The names match CertificateDto in the backend.
    const data = new FormData();
    data.append("originType", form.elements.originType.value);
    data.append("destinationCountry", destination);
    data.append("goodsDescription", goods);
    files.forEach((file, i) => data.append("document" + (i + 1), file));

    const button = form.querySelector(".send-btn");
    button.disabled = true;
    try {
        const result = await api("/api/requests/certificate", "POST", data);
        form.hidden = true;
        showDone(result.requestNumber);
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.className = "form-error show";
        button.disabled = false;
    }
});

// The "request sent" card with the request number.
function showDone(requestNumber) {
    const done = document.getElementById("done");
    done.innerHTML = `
        <div class="done-card">
            <div class="done-icon"><i class="fa-solid fa-check"></i></div>
            <h2>تم إرسال طلب شهادة المنشأ</h2>
            <p>سيراجع الموظف المختص الوثائق، وبعد القبول يمكنك دفع الرسوم من بوابة الدفع الإلكتروني. رقم طلبك:</p>
            <div class="done-number">${esc(requestNumber)}</div>
            <div class="done-actions">
                <a class="gate-btn" href="/membership-track/membership-track.html?number=${encodeURIComponent(requestNumber)}">متابعة الطلب</a>
                <a class="gate-btn light" href="/account/account.html">طلباتي</a>
            </div>
        </div>`;
    done.hidden = false;
    window.scrollTo({ top: 0 });
}
