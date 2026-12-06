// Membership form (membership.html): checks the fields and the files, then sends everything
// to the backend. On success it opens the confirmation page (membership-success.html).

// ==========================================
// 1. تحديد عناصر وحقول رفع الملفات
// ==========================================

// تحديد نموذج تسجيل العضوية
const membershipForm = document.getElementById("membershipForm");

// تحديد حقول الملفات الثلاثة
const ownerDocumentInput = document.getElementById("ownerDocument");
const businessDocumentInput = document.getElementById("businessDocument");
const additionalDocumentsInput = document.getElementById("additionalDocuments");
const fileInputs = [ownerDocumentInput, businessDocumentInput, additionalDocumentsInput];

// أنواع الملفات المسموح بها (الخادم يتحقق منها أيضاً)
const allowedExtensions = ["pdf", "jpg", "jpeg", "png"];

// الحد الأعلى لحجم الملف (5 ميجابايت)
const maxFileSize = 5 * 1024 * 1024;

// تحديد عناصر معاينة الملفات
const filePreview = document.getElementById("filePreview");
const fileList = document.getElementById("fileList");


// ==========================================
// 2. تحويل حجم الملف إلى KB أو MB
// ==========================================

function formatFileSize(bytes) {
    if (bytes < 1024) {
        return bytes + " بايت";
    }
    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}


// ==========================================
// 3. عرض الملفات المختارة في صفحة العضوية
// ==========================================

function updateFilePreview() {

    // مسح القائمة القديمة
    fileList.innerHTML = "";

    // جمع الملفات من جميع الحقول
    let selectedFiles = [];
    fileInputs.forEach(function (input) {
        selectedFiles = selectedFiles.concat(Array.from(input.files));
    });

    // إخفاء المعاينة إذا لم توجد ملفات
    if (selectedFiles.length === 0) {
        filePreview.style.display = "none";
        return;
    }

    filePreview.style.display = "block";

    // إنشاء عنصر لكل ملف (textContent يحمي من أسماء ملفات فيها كود)
    selectedFiles.forEach(function (file) {
        const listItem = document.createElement("li");

        const fileIcon = document.createElement("i");
        fileIcon.className = file.name.toLowerCase().endsWith(".pdf")
            ? "fa-solid fa-file-pdf"
            : "fa-solid fa-file-image";

        const fileName = document.createElement("span");
        fileName.textContent = file.name;

        const fileSize = document.createElement("small");
        fileSize.textContent = formatFileSize(file.size);

        listItem.appendChild(fileIcon);
        listItem.appendChild(fileName);
        listItem.appendChild(fileSize);
        fileList.appendChild(listItem);
    });
}


// ==========================================
// 4. التحقق من الملفات
// ==========================================

// Returns an error message for the first bad file, or "" if all files are fine.
function checkFiles(files) {
    for (const file of files) {
        const extension = file.name.split(".").pop().toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            return "نوع الملف غير مسموح: " + file.name + "\nيرجى اختيار PDF أو JPG أو PNG.";
        }
        if (file.size > maxFileSize) {
            return "حجم الملف كبير: " + file.name + "\nالحد الأعلى المسموح هو 5 MB.";
        }
    }
    return "";
}

// عند اختيار ملف: نتحقق منه مباشرة
fileInputs.forEach(function (input) {
    input.addEventListener("change", function () {
        const error = checkFiles(Array.from(input.files));
        if (error) {
            alert(error);
            input.value = "";
        }
        updateFilePreview();
    });
});


// ==========================================
// 5. إرسال نموذج العضوية إلى الخادم
// ==========================================

membershipForm.addEventListener("submit", async function (event) {

    // منع تحديث الصفحة تلقائيًا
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

    // التحقق النهائي من جميع الملفات قبل الإرسال
    for (const input of fileInputs) {
        const error = checkFiles(Array.from(input.files));
        if (error) {
            alert(error);
            return;
        }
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
    formData.append("governorate", document.getElementById("governorate").value);
    formData.append("businessAddress", document.getElementById("businessAddress").value.trim());

    if (ownerDocumentInput.files[0]) {
        formData.append("ownerDocument", ownerDocumentInput.files[0]);
    }
    if (businessDocumentInput.files[0]) {
        formData.append("businessDocument", businessDocumentInput.files[0]);
    }
    for (const file of additionalDocumentsInput.files) {
        formData.append("additionalDocuments", file);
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
