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
const typeText = { Membership: "تسجيل عضوية", Renewal: "تجديد عضوية", Certificate: "طلب شهادة" };
const statusText = { Pending: "قيد المراجعة", Accepted: "مقبول", Rejected: "مرفوض" };
const articleTypeText = { News: "خبر", Event: "فعالية", Announcement: "إعلان", Tender: "عطاء" };
const billStatusText = { Unpaid: "غير مدفوعة", Paid: "مدفوعة" };

// The payment portal page for one bill (used by tracking, my account and the dashboards).
function paymentUrl(billNumber) {
    return "/payment/payment.html?bill=" + encodeURIComponent(billNumber);
}

// A short Arabic line about a bill, for example "فاتورة 2026000001 — 100 د.أ — غير مدفوعة".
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

// Used by the staff pages (dashboards). Returns true if a staff member is logged in.
// If not, it shows the "denied" box with a link to the staff login page, and returns false.
// The backend checks the role too, this only decides what the page shows.
async function requireStaff(deniedBox) {
    const me = await getMe();
    if (me.isLoggedIn && me.role === "Staff") {
        return true;
    }

    const next = encodeURIComponent(window.location.pathname);
    deniedBox.innerHTML = me.isLoggedIn
        ? "هذه الصفحة للموظفين فقط."
        : 'يجب <a href="/academy-login/academy-login.html?next=' + next + '">تسجيل الدخول</a> بحساب موظف.';
    deniedBox.style.display = "block";
    return false;
}

// Fills the left side of the navigation bar:
// - guest: the merchant login button and a small staff login link (two separate logins)
// - merchant: the name and the "my account" menu
// - staff: the name and the staff menu
async function renderAuthArea() {
    const area = document.getElementById("auth-area");
    if (!area) {
        return;
    }

    const me = await getMe();
    if (!me.isLoggedIn) {
        area.innerHTML = `
            <a class="staff-login-link" href="/academy-login/academy-login.html"><i class="fa-solid fa-user-tie"></i> دخول الموظفين</a>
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

    area.innerHTML = `
        <span class="auth-name">${esc(me.fullName)}</span>
        <div class="nav-drop">
            <button type="button" class="Login_btn">لوحة الموظف <i class="fa-solid fa-chevron-down"></i></button>
            <ul class="nav-drop-menu">
                <li><a href="/membership-dashboard/membership-dashboard.html"><i class="fa-solid fa-file-circle-check"></i> طلبات الانتساب والخدمات</a></li>
                <li><a href="/academy-dashboard/academy-dashboard.html"><i class="fa-solid fa-clipboard-list"></i> طلبات التسجيل في الدورات</a></li>
                <li><a href="/academy-courses/academy-courses.html"><i class="fa-solid fa-book"></i> إدارة الدورات</a></li>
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
            <a href="/home/home.html"><img src="/images/logo.jpeg" alt="شعار غرفة تجارة اربد"></a>
            <div class="logo-text">
                <h2>غرفة تجارة إربد</h2>
                <p>Irbid Chamber Of Commerce</p>
            </div>
        </div>
        <nav>
            <ul>
                <li><a href="/home/home.html">الرئيسية</a></li>
                <li class="nav-drop">
                    <button type="button" class="nav-drop-btn">الخدمات الإلكترونية <i class="fa-solid fa-chevron-down"></i></button>
                    <ul class="nav-drop-menu">
                        <li><a href="/membership/membership.html"><i class="fa-solid fa-building"></i> تسجيل عضوية</a></li>
                        <li><a href="/renewal/renewal.html"><i class="fa-solid fa-rotate"></i> تجديد عضوية</a></li>
                        <li><a href="/certificate/certificate.html"><i class="fa-solid fa-certificate"></i> طلب شهادة</a></li>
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

function footerHtml() {
    return `
    <footer class="footer">
        <div class="footer-bottom">
            <p>جميع الحقوق محفوظة © 2026 غرفة تجارة إربد — نموذج تجريبي لمشروع تخرج جامعي</p>
        </div>
    </footer>`;
}

document.addEventListener("DOMContentLoaded", () => {
    const header = document.getElementById("site-header");
    if (header) {
        header.innerHTML = headerHtml();
        markActiveLinks(header);
    }

    const footer = document.getElementById("site-footer");
    if (footer) {
        footer.innerHTML = footerHtml();
    }

    renderAuthArea();
});
