// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Code shared by all the pages: talking to the API, small helpers, header and footer.

// ---------- Talking to the API ----------

// Sends a request to the backend and returns the answer as an object.
// The body can be a normal object (sent as JSON) or a FormData (a form with files).
// If the backend answers with an error, this function throws an Error with a message in Arabic.
async function api(url, method, body) {
    const options = { method: method || "GET", headers: {}, credentials: "same-origin" };

    if (body instanceof FormData) {
        // The browser sets the right Content-Type for files by itself.
        options.body = body;
    } else if (body) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    let data = null;
    const text = await response.text();
    if (text) {
        try {
            data = JSON.parse(text);
        } catch (e) {
            data = null;
        }
    }

    if (!response.ok) {
        throw new Error(errorMessage(response.status, data));
    }
    return data;
}

// Chooses the message to show to the user when the backend answers with an error.
function errorMessage(status, data) {
    if (data && data.message) {
        return data.message;
    }
    // Validation errors look like: { errors: { Email: ["message"] } }
    if (data && data.errors) {
        const first = Object.values(data.errors)[0];
        if (first && first.length > 0) {
            return first[0];
        }
    }
    if (status === 401) {
        return "يجب تسجيل الدخول أولاً";
    }
    if (status === 403) {
        return "ليس لديك صلاحية لهذا الإجراء";
    }
    return "حدث خطأ، حاول مرة أخرى";
}

// ---------- Small helpers ----------

// Makes text safe before putting it inside HTML (so nobody can inject code through a form).
function esc(value) {
    return String(value === null || value === undefined ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Shows a date as 2026/11/01. Works for "2026-11-01" and "2026-11-01T10:30:00".
function formatDate(value) {
    if (!value) {
        return "";
    }
    return String(value).substring(0, 10).replace(/-/g, "/");
}

// Today as 2026-11-16 (used for the date inputs).
function todayText() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
}

// Shows a message box (green for success, red for error).
function showMessage(box, text, kind, isHtml) {
    if (isHtml) {
        box.innerHTML = text;
    } else {
        box.textContent = text;
    }
    box.className = "message show " + (kind || "error");
}

function hideMessage(box) {
    box.className = "message";
    box.textContent = "";
}

// The Arabic words for the values the backend sends.
const typeText = { Membership: "تسجيل عضوية", Renewal: "تجديد عضوية", Certificate: "شهادة منشأ" };
const originTypeText = { Foreign: "منشأ أجنبي", ArabLeague: "منشأ جامعة الدول العربية" };
const feedbackKindText = { Feedback: "رأي / اقتراح", Problem: "مشكلة في الموقع" };
const statusText = { Pending: "قيد المراجعة", Accepted: "مقبول", Rejected: "مرفوض" };
const articleTypeText = { News: "خبر", Event: "فعالية", Announcement: "إعلان", Tender: "عطاء" };
const billStatusText = { Unpaid: "غير مدفوعة", Paid: "مدفوعة" };

// The payment portal page for one bill (used by tracking, my account and the dashboards).
function paymentUrl(billNumber) {
    return "/payment/payment.html?bill=" + encodeURIComponent(billNumber);
}

// A short Arabic line about a bill, for example "فاتورة 20261219483726 — 100 د.أ — غير مدفوعة".
function billSummary(bill) {
    if (!bill) {
        return "لا توجد فاتورة بعد";
    }
    return "فاتورة " + bill.billNumber + " — " + bill.amount + " د.أ — " + billStatusText[bill.status];
}

// ---------- Who is logged in ----------

let mePromise = null;

// Asks the backend who is logged in. The answer is remembered, so the backend is asked once per page.
function getMe() {
    if (!mePromise) {
        mePromise = api("/api/auth/me").catch(() => ({ isLoggedIn: false }));
    }
    return mePromise;
}

async function logout() {
    await api("/api/auth/logout", "POST");
    window.location.href = "/home/home.html";
}

// Used by the staff pages. role is "ChamberStaff" (chamber dashboard) or "AcademyStaff" (academy pages).
// Returns true if a staff member with that role is logged in. If not, it shows the "denied" box
// with a link to the right staff login page, and returns false.
// The backend checks the role too, this only decides what the page shows.
async function requireStaff(deniedBox, role) {
    const me = await getMe();
    if (me.isLoggedIn && me.role === role) {
        return true;
    }

    const loginPage = role === "AcademyStaff" ? "/academy-login/academy-login.html" : "/staff-login/staff-login.html";
    const who = role === "AcademyStaff" ? "موظفي مركز التدريب" : "موظفي الغرفة";
    const next = encodeURIComponent(window.location.pathname);
    deniedBox.innerHTML = me.isLoggedIn
        ? "هذه الصفحة خاصة بـ" + who + ' فقط. <a href="' + loginPage + '?next=' + next + '">ادخل بحساب ' + who + "</a>"
        : 'يجب <a href="' + loginPage + '?next=' + next + '">تسجيل الدخول</a> بحساب ' + who + '.';
    deniedBox.style.display = "block";
    return false;
}

// A friendly card used instead of a form when the visitor cannot use a service yet.
function gateCardHtml(icon, title, text, buttonsHtml) {
    return `
        <div class="gate-card">
            <div class="gate-icon"><i class="${icon}"></i></div>
            <h2>${title}</h2>
            <p>${text}</p>
            <div class="gate-actions">${buttonsHtml}</div>
        </div>`;
}

// Used by the merchant services (membership, renewal, certificate of origin, payment).
// Shows the form only to a logged-in merchant; when needMembership is true, only to a chamber member.
// Otherwise it shows a card in gateBox that says what to do. Returns "me" when the form is shown, else null.
// The backend checks the same rules, this only decides what the page shows.
async function memberGate(gateBox, form, needMembership) {
    const me = await getMe();
    const next = encodeURIComponent(window.location.pathname + window.location.search);

    if (!me.isLoggedIn) {
        gateBox.innerHTML = gateCardHtml(
            "fa-solid fa-right-to-bracket",
            "سجّل الدخول أولاً",
            "يجب تسجيل الدخول بحساب التاجر لاستخدام هذه الخدمة. إذا لم يكن لديك حساب، أنشئ حساباً مجانياً خلال دقيقة.",
            `<a class="gate-btn" href="/account/account.html?next=${next}">تسجيل الدخول</a>
             <a class="gate-btn light" href="/account/account.html?tab=register&next=${next}">إنشاء حساب جديد</a>`);
        return null;
    }

    if (me.role !== "Member") {
        gateBox.innerHTML = gateCardHtml(
            "fa-solid fa-user-tie",
            "هذه الخدمة للتجار",
            "أنت مسجل الدخول بحساب موظف. سجّل الخروج ثم ادخل بحساب التاجر لاستخدام هذه الخدمة.",
            '<button type="button" class="gate-btn" onclick="logout()">تسجيل الخروج</button>');
        return null;
    }

    if (needMembership && !me.membershipNumber) {
        gateBox.innerHTML = gateCardHtml(
            "fa-solid fa-id-card",
            "هذه الخدمة لأعضاء الغرفة فقط",
            "يجب أن تكون عضواً مسجلاً في غرفة تجارة إربد ولديك رقم عضوية. قدّم طلب تسجيل عضوية، وبعد قبوله يظهر رقم عضويتك في صفحة حسابي.",
            `<a class="gate-btn" href="/membership/membership.html">تسجيل عضوية</a>
             <a class="gate-btn light" href="/account/account.html">حسابي</a>`);
        return null;
    }

    form.hidden = false;
    return me;
}

// ---------- File boxes (attached documents) ----------

// The file types and the biggest size the forms accept (the backend checks them too).
const allowedFileExtensions = ["pdf", "jpg", "jpeg", "png"];
const maxFileSize = 5 * 1024 * 1024; // 5 MB

// Returns an Arabic error message for a bad file, or "" if the file is fine.
function checkFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    if (!allowedFileExtensions.includes(extension)) {
        return "نوع الملف غير مسموح: " + file.name + "\nيرجى اختيار PDF أو JPG أو PNG.";
    }
    if (file.size > maxFileSize) {
        return "حجم الملف كبير: " + file.name + "\nالحد الأعلى المسموح هو 5 MB.";
    }
    return "";
}

// Shows a file size as KB or MB.
function formatFileSize(bytes) {
    if (bytes < 1024 * 1024) {
        return Math.max(1, Math.round(bytes / 1024)) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// Every <label class="file-box"> holds a hidden file input. When a file is chosen, the box shows
// its name and size in Arabic (instead of the browser's English "Choose File"), and turns green.
function setupFileBoxes(root) {
    root.querySelectorAll(".file-box input[type=file]").forEach(input => {
        const box = input.closest(".file-box");
        const nameText = box.querySelector(".file-name");
        const emptyText = nameText.textContent;

        input.addEventListener("change", () => {
            const file = input.files[0];
            if (file) {
                const error = checkFile(file);
                if (error) {
                    alert(error);
                    input.value = "";
                }
            }

            const chosen = input.files[0];
            box.classList.toggle("has-file", !!chosen);
            nameText.textContent = chosen ? chosen.name + " (" + formatFileSize(chosen.size) + ")" : emptyText;
        });
    });
}

// Empties all the file boxes of a form (after it was sent).
function resetFileBoxes(root) {
    root.querySelectorAll(".file-box input[type=file]").forEach(input => {
        input.value = "";
        input.dispatchEvent(new Event("change"));
    });
}

// Fills the left side of the navigation bar:
// - guest: the merchant login button and a small staff login link (two separate logins)
// - merchant: the name and the "my account" menu
// - chamber staff / academy staff: the name and their own staff menu
async function renderAuthArea() {
    const area = document.getElementById("auth-area");
    if (!area) {
        return;
    }

    const me = await getMe();
    if (!me.isLoggedIn) {
        area.innerHTML = `
            <a class="staff-login-link" href="/staff-login/staff-login.html"><i class="fa-solid fa-user-tie"></i> دخول الموظفين</a>
            <a class="Login_btn" href="/account/account.html">تسجيل الدخول</a>`;
        markActiveLinks(area);
        return;
    }

    if (me.role === "Member") {
        area.innerHTML = `
            <span class="auth-name">${esc(me.fullName)}</span>
            <div class="nav-drop">
                <button type="button" class="Login_btn">حسابي <i class="fa-solid fa-chevron-down"></i></button>
                <ul class="nav-drop-menu">
                    <li><a href="/account/account.html"><i class="fa-solid fa-file-lines"></i> طلباتي</a></li>
                    <li><button type="button" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i> تسجيل الخروج</button></li>
                </ul>
            </div>`;
        markActiveLinks(area);
        return;
    }

    // Each kind of staff sees only its own pages.
    const staffLinks = me.role === "AcademyStaff"
        ? `<li><a href="/academy-dashboard/academy-dashboard.html"><i class="fa-solid fa-clipboard-list"></i> طلبات التسجيل في الدورات</a></li>
           <li><a href="/academy-courses/academy-courses.html"><i class="fa-solid fa-book"></i> إدارة الدورات</a></li>`
        : `<li><a href="/membership-dashboard/membership-dashboard.html"><i class="fa-solid fa-file-circle-check"></i> الطلبات</a></li>
           <li><a href="/membership-dashboard/membership-dashboard.html#feedback"><i class="fa-solid fa-comments"></i> الملاحظات</a></li>
           <li><a href="/membership-dashboard/membership-dashboard.html#news"><i class="fa-solid fa-newspaper"></i> إدارة الأخبار</a></li>`;

    area.innerHTML = `
        <span class="auth-name">${esc(me.fullName)}</span>
        <div class="nav-drop">
            <button type="button" class="Login_btn">لوحة الموظف <i class="fa-solid fa-chevron-down"></i></button>
            <ul class="nav-drop-menu">
                ${staffLinks}
                <li><button type="button" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i> تسجيل الخروج</button></li>
            </ul>
        </div>`;
    markActiveLinks(area);
}

// ---------- Navigation bar and footer ----------

// The navigation bar at the top of every page. Each page has <div id="site-header"></div> where it goes.
function headerHtml() {
    return `
    <header class="main-header">
        <div class="logo">
            <a href="/home/home.html">
                <img src="/images/logo.jpeg" alt="شعار غرفة تجارة إربد">
                <div class="logo-text">
                    <h2>غرفة تجارة إربد</h2>
                    <p>Irbid Chamber of Commerce</p>
                </div>
            </a>
        </div>
        <button type="button" class="menu-btn" id="menu-btn" aria-label="فتح القائمة" aria-expanded="false" aria-controls="main-nav">
            <i class="fa-solid fa-bars"></i>
        </button>
        <nav id="main-nav" aria-label="القائمة الرئيسية">
            <ul>
                <li><a href="/home/home.html">الرئيسية</a></li>
                <li class="nav-drop">
                    <button type="button" class="nav-drop-btn">الخدمات الإلكترونية <i class="fa-solid fa-chevron-down"></i></button>
                    <ul class="nav-drop-menu">
                        <li><a href="/membership/membership.html"><i class="fa-solid fa-building"></i> تسجيل عضوية</a></li>
                        <li><a href="/renewal/renewal.html"><i class="fa-solid fa-rotate"></i> تجديد عضوية</a></li>
                        <li><a href="/certificate/certificate.html"><i class="fa-solid fa-stamp"></i> شهادة المنشأ</a></li>
                        <li><a href="/membership-track/membership-track.html"><i class="fa-solid fa-magnifying-glass"></i> متابعة طلب</a></li>
                        <li><a href="/payment/payment.html"><i class="fa-solid fa-file-invoice-dollar"></i> الدفع الإلكتروني (إي فواتيركم)</a></li>
                    </ul>
                </li>
                <li><a href="/academy/academy.html">أكاديمية التدريب</a></li>
                <li><a href="/news/news.html">الأخبار</a></li>
                <li><a href="/home/home.html#about">عن الغرفة</a></li>
                <li><a href="/home/home.html#contact">اتصل بنا</a></li>
            </ul>
        </nav>
        <div id="auth-area" class="auth-area"></div>
    </header>`;
}

// Highlights the link of the page that is open now (and its drop-down button, if it is inside one).
function markActiveLinks(container) {
    container.querySelectorAll("a[href]").forEach(link => {
        const href = link.getAttribute("href");
        // Links to a part of the home page (#about) are not "the page that is open".
        if (href.includes("#") || href !== window.location.pathname) {
            return;
        }
        link.classList.add("active");
        const drop = link.closest(".nav-drop");
        if (drop) {
            drop.classList.add("active");
        }
    });
}

// Useful government and business links shown in the footer ("روابط مهمة").
const importantLinks = [
    ["غرفة تجارة الأردن", "https://www.jocc.org.jo"],
    ["وزارة الصناعة والتجارة والتموين", "https://www.mit.gov.jo"],
    ["دائرة الجمارك الأردنية", "https://www.customs.gov.jo"],
    ["غرفة صناعة إربد", "https://www.ici.org.jo"],
    ["دائرة ضريبة الدخل والمبيعات", "https://www.istd.gov.jo"],
    ["دائرة مراقبة الشركات", "https://www.ccd.gov.jo"],
    ["المؤسسة العامة للضمان الاجتماعي", "https://www.ssc.gov.jo"],
    ["مؤسسة المواصفات والمقاييس الأردنية", "https://www.jsmo.gov.jo"],
    ["وزارة الخارجية", "https://www.mfa.gov.jo"],
    ["المؤسسة الأردنية لتطوير المشاريع الاقتصادية (JEDCO)", "https://www.jedco.gov.jo"]
];

// The chamber's contact details (phone and email from public directory listings; check before going live).
const chamberPhone = "027242077";
const chamberPhoneText = "02 724 2077";
const chamberEmail = "chamber.irbid@gmail.com";
const chamberFacebook = "https://www.facebook.com/IrbidChamberofCommerce/";
const chamberMapLink = "https://www.google.com/maps/dir/?api=1&destination=GVV5%2BJQV%20Ratib%20Batayna%2C%20Irbid%2C%20Jordan";

// The footer at the bottom of every page. Each page has <div id="site-footer"></div> where it goes.
function footerHtml() {
    const year = new Date().getFullYear();
    const links = importantLinks
        .map(link => `<a href="${link[1]}" target="_blank" rel="noopener noreferrer">${link[0]}</a>`)
        .join("");

    return `
    <footer class="footer">
        <div class="footer-container">
            <div class="footer-column footer-logo">
                <img src="/images/logo.jpeg" alt="شعار غرفة تجارة إربد">
                <h3>غرفة تجارة إربد</h3>
                <p class="footer-en">Irbid Chamber of Commerce</p>
                <p>شريككم في تطوير الأعمال ودعم القطاع التجاري في إربد.</p>
            </div>

            <div class="footer-column">
                <h3>الخدمات الإلكترونية</h3>
                <a href="/membership/membership.html">تسجيل عضوية</a>
                <a href="/renewal/renewal.html">تجديد عضوية</a>
                <a href="/certificate/certificate.html">شهادة المنشأ</a>
                <a href="/membership-track/membership-track.html">متابعة طلب</a>
                <a href="/payment/payment.html">الدفع الإلكتروني</a>
                <a href="/academy/academy.html">أكاديمية التدريب</a>
            </div>

            <div class="footer-column footer-links">
                <h3>روابط مهمة</h3>
                <div class="footer-links-grid">${links}</div>
            </div>

            <div class="footer-column footer-map" id="contact">
                <h3>تواصل معنا</h3>
                <p><i class="fa-solid fa-location-dot"></i> إربد - الأردن</p>
                <a href="tel:+962${chamberPhone.substring(1)}" class="footer-contact"><i class="fa-solid fa-phone"></i> <span dir="ltr">${chamberPhoneText}</span></a>
                <a href="mailto:${chamberEmail}" class="footer-contact"><i class="fa-solid fa-envelope"></i> ${chamberEmail}</a>
                <iframe title="موقع غرفة تجارة إربد على الخريطة" loading="lazy"
                    src="https://www.google.com/maps?q=GVV5%2BJQV%20Ratib%20Batayna%2C%20Irbid%2C%20Jordan&output=embed"></iframe>
                <a class="direction-link" target="_blank" rel="noopener noreferrer" href="${chamberMapLink}">
                    <i class="fa-solid fa-location-arrow"></i> احصل على الاتجاهات
                </a>
                <div class="footer-social" aria-label="تابعونا">
                    <a href="${chamberFacebook}" target="_blank" rel="noopener noreferrer" aria-label="فيسبوك غرفة تجارة إربد" title="فيسبوك"><i class="fa-brands fa-facebook-f"></i></a>
                    <a href="tel:+962${chamberPhone.substring(1)}" aria-label="اتصل بنا" title="اتصل بنا"><i class="fa-solid fa-phone"></i></a>
                    <a href="mailto:${chamberEmail}" aria-label="راسلنا بالبريد" title="البريد الإلكتروني"><i class="fa-solid fa-envelope"></i></a>
                    <a href="${chamberMapLink}" target="_blank" rel="noopener noreferrer" aria-label="الموقع على الخريطة" title="الموقع"><i class="fa-solid fa-map-location-dot"></i></a>
                </div>
            </div>
        </div>

        <div class="footer-bottom">
            <p>جميع الحقوق محفوظة © ${year} غرفة تجارة إربد — نموذج تجريبي لمشروع تخرج جامعي</p>
            <p class="made-by">تصميم وتطوير <span dir="ltr">The_RNJ_Dev</span></p>
        </div>
    </footer>`;
}

// ---------- AI assistant chat (every page) ----------

// The address of our agent in n8n (the "Production" Chat URL of the "When chat message received" node).
// The n8n workflow must be Published for this address to answer. The workflow is saved in docs/n8n/.
const assistantChatUrl = "https://agent-icc-project02.app.n8n.cloud/webhook/f965d8e8-051a-4db6-bbf6-124ed71ab7e7/chat";

// The visitors' assistant (every visitor page): talks to n8n directly, because it only reads public data.
function addAssistantChat() {
    showChatWindow(assistantChatUrl, "مساعد الغرفة", "نرد عليك فوراً، على مدار الساعة", [
        "مرحباً 👋 أنا مساعد غرفة تجارة إربد.",
        "اسألني عن الخدمات الإلكترونية، أو اكتب رقم طلبك (مثل R-2026-0001) لأخبرك بحالته."
    ]);
}

// The chamber staff assistant (staff dashboard only). It talks to OUR server (/api/staff/assistant),
// which checks the staff login and then passes the message to the staff agent in n8n with a secret password.
// (StaffAssistantController.cs)
function addStaffAssistantChat() {
    showChatWindow("/api/staff/assistant", "مساعد الموظف", "ملخصات، مراجعة طلبات، وصياغة نصوص", [
        "مرحباً 👋 أنا مساعدك في لوحة الموظفين.",
        "جرّب مثلاً: «كم طلب معلّق؟»، «لخّص الطلب R-2026-0004»، «اكتب ملاحظة رفض لأن السجل التجاري منتهي»، «شو أكثر شي بيشتكي منه الزوار؟»"
    ]);
}

// Adds n8n's ready-made chat window (@n8n/chat) at the bottom of the screen.
// The message goes to "address", and the answer comes back into the window.
// Its colors and position are in site.css (look for "AI assistant chat").
function showChatWindow(address, title, subtitle, firstMessages) {
    // 1) The chat window's look: n8n's CSS file
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "https://cdn.jsdelivr.net/npm/@n8n/chat/dist/style.css";
    document.head.appendChild(style);

    // 2) The chat window's code. When it has loaded, we create the chat with the agent's address.
    import("https://cdn.jsdelivr.net/npm/@n8n/chat/dist/chat.bundle.es.js")
        .then((chat) => {
            chat.createChat({
                webhookUrl: address,
                mode: "window",            // a round button that opens a small chat window
                showWelcomeScreen: false,   // open straight on the conversation
                initialMessages: firstMessages,
                i18n: {
                    en: {
                        title: title,
                        subtitle: subtitle,
                        footer: "",
                        getStarted: "محادثة جديدة",
                        inputPlaceholder: "اكتب سؤالك هنا...",
                        closeButtonTooltip: "إغلاق"
                    }
                }
            });
        })
        .catch(() => {
            // No internet or the CDN is down: the site works as usual, just without the assistant.
            console.warn("The assistant chat could not be loaded.");
        });

    // 3) Links in the answers: the AI sometimes puts a wrong website name before our page,
    //    e.g. https://www.example.com/news/news.html. When a link is clicked, we keep only the page
    //    part (/news/news.html), so it always opens on our own site.
    document.addEventListener("click", (event) => {
        const link = event.target.closest(".chat-message a");
        const page = link && link.href.match(/\/[a-z-]+\/[a-z-]+\.html/);
        if (page) link.href = page[0];
    }, true);
}

// ---------- Feedback button (every page) ----------

// A small "ملاحظاتك" button at the bottom of the screen. It opens a short form; the notes go to the
// chamber staff dashboard (POST /api/feedback, MembershipDashboardController).
function addFeedbackButton() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "feedback-btn";
    button.innerHTML = '<i class="fa-solid fa-comment-dots"></i> <span>ملاحظاتك</span>';

    const dialog = document.createElement("div");
    dialog.className = "feedback-box";
    dialog.hidden = true;
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-label", "أرسل ملاحظتك");
    dialog.innerHTML = `
        <form class="feedback-form">
            <div class="feedback-head">
                <strong>شاركنا رأيك</strong>
                <button type="button" class="feedback-close" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="feedback-kinds">
                <label><input type="radio" name="kind" value="Feedback" checked> <i class="fa-regular fa-lightbulb"></i> رأي أو اقتراح</label>
                <label><input type="radio" name="kind" value="Problem"> <i class="fa-solid fa-bug"></i> مشكلة في الموقع</label>
            </div>
            <textarea name="message" rows="4" maxlength="2000" required placeholder="اكتب ملاحظتك هنا..."></textarea>
            <div class="feedback-row">
                <input name="name" maxlength="100" placeholder="الاسم (اختياري)">
                <input name="email" type="email" maxlength="200" placeholder="البريد (اختياري)">
            </div>
            <div class="feedback-msg" aria-live="polite"></div>
            <button type="submit" class="feedback-send"><i class="fa-solid fa-paper-plane"></i> إرسال</button>
        </form>`;

    document.body.appendChild(button);
    document.body.appendChild(dialog);

    const form = dialog.querySelector("form");
    const msg = dialog.querySelector(".feedback-msg");

    function toggle(open) {
        dialog.hidden = !open;
        button.classList.toggle("open", open);
        if (open) {
            form.elements.message.focus();
        }
    }

    button.addEventListener("click", () => toggle(dialog.hidden));
    dialog.querySelector(".feedback-close").addEventListener("click", () => toggle(false));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !dialog.hidden) {
            toggle(false);
        }
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        msg.textContent = "";
        msg.className = "feedback-msg";
        try {
            const result = await api("/api/feedback", "POST", {
                kind: form.elements.kind.value,
                message: form.elements.message.value.trim(),
                name: form.elements.name.value.trim(),
                // The email is optional: an empty box is sent as null, because the server refuses "" as an email.
                email: form.elements.email.value.trim() || null,
                pageUrl: window.location.pathname
            });
            form.reset();
            msg.textContent = result.message;
            msg.className = "feedback-msg ok";
            setTimeout(() => toggle(false), 2500);
        } catch (error) {
            msg.textContent = error.message;
            msg.className = "feedback-msg error";
        }
    });
}

// On small screens the ☰ button opens and closes the menu.
function setupMenuButton(header) {
    const bar = header.querySelector(".main-header");
    const button = document.getElementById("menu-btn");

    button.addEventListener("click", () => {
        const isOpen = bar.classList.toggle("menu-open");
        button.setAttribute("aria-expanded", isOpen);
        button.setAttribute("aria-label", isOpen ? "إغلاق القائمة" : "فتح القائمة");
        button.innerHTML = isOpen ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
    });

    // The bar gets a shadow when the page is scrolled down.
    window.addEventListener("scroll", () => {
        bar.classList.toggle("scrolled", window.scrollY > 10);
    });
}

// A round button at the bottom of the screen that goes back to the top of the page.
function addBackToTop() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "to-top";
    button.setAttribute("aria-label", "العودة إلى الأعلى");
    button.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
    button.addEventListener("click", () => window.scrollTo({ top: 0 }));
    document.body.appendChild(button);

    window.addEventListener("scroll", () => {
        button.classList.toggle("show", window.scrollY > 600);
    });
}

// Author mark in the browser console (F12 > Console).
console.log("%cموقع غرفة تجارة إربد © 2026 The_RNJ_Dev. All rights reserved.", "color:#1769aa;font-weight:bold;font-size:13px");

document.addEventListener("DOMContentLoaded", () => {
    const header = document.getElementById("site-header");
    if (header) {
        header.innerHTML = headerHtml();
        markActiveLinks(header);
        setupMenuButton(header);
    }

    const footer = document.getElementById("site-footer");
    if (footer) {
        footer.innerHTML = footerHtml();
    }

    addBackToTop();
    // Staff pages have no feedback button and no assistant (they are for visitors).
    if (!document.body.classList.contains("staff-page")) {
        addFeedbackButton();
        addAssistantChat();
    }
    renderAuthArea();
});
