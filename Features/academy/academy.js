// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Academy page (academy.html): shows the courses from the database, with search and categories,
// and lets a logged-in account register in a course (no membership needed).
// Seats are limited: a full course shows a disabled button, and the backend refuses it too.

// تحديد عناصر الصفحة
const coursesGrid = document.getElementById("coursesGrid");
const searchInput = document.getElementById("courseSearch");
const categoryButtons = document.querySelectorAll(".category-btn");
const noCourses = document.getElementById("noCourses");

// عناصر نافذة التسجيل
const registerModal = document.getElementById("registerModal");
const closeModal = document.getElementById("closeModal");
const selectedCourse = document.getElementById("selectedCourse");
const registerForm = document.getElementById("registerForm");
const phoneInput = document.getElementById("studentPhone");

// جميع الدورات كما وصلت من الخادم
let courses = [];

// التصنيف المختار حالياً
let selectedCategory = "all";

// الدورة التي يسجل فيها المستخدم الآن
let currentCourseId = null;

// The icon of each course, chosen by its category.
const categoryIcons = {
    technology: "fa-solid fa-laptop-code",
    business: "fa-solid fa-briefcase",
    language: "fa-solid fa-language",
    marketing: "fa-solid fa-bullhorn"
};


// ========================================
// 1. تحميل الدورات من الخادم
// ========================================

async function loadCourses() {
    try {
        courses = await api("/api/courses");
        filterCourses();
    } catch (error) {
        coursesGrid.innerHTML = "";
        noCourses.textContent = error.message;
        noCourses.style.display = "block";
    }
}


// ========================================
// 2. بطاقة الدورة
// ========================================

function courseCardHtml(course) {
    const isFull = course.seatsLeft <= 0;

    // esc() تحمي البطاقة من أي كود داخل بيانات الدورة
    return `
        <div class="course-card">
            <div class="course-icon"><i class="${categoryIcons[course.category] || "fa-solid fa-book"}"></i></div>
            <h3>${esc(course.title)}</h3>
            <p><i class="fa-regular fa-calendar"></i> ${esc(course.days)}</p>
            <p><i class="fa-regular fa-clock"></i> ${esc(course.time)}</p>
            <p><i class="fa-solid fa-money-bill-wave"></i> ${course.fees} د.أ</p>
            <p><i class="fa-solid fa-play"></i> تبدأ في ${formatDate(course.startDate)}</p>
            <p><i class="fa-solid fa-chair"></i> المقاعد المتبقية: ${course.seatsLeft} من ${course.seats}</p>
            <button class="course-details" data-id="${course.id}" ${isFull ? "disabled" : ""}>
                ${isFull ? "الدورة مكتملة" : "سجّل الآن"}
            </button>
        </div>
    `;
}


// ========================================
// 3. البحث والتصنيفات
// ========================================

function filterCourses() {

    const searchText = searchInput.value.trim().toLowerCase();

    // Keep a course when its name matches the search and its category matches the chosen one.
    const visibleCourses = courses.filter(course =>
        course.title.toLowerCase().includes(searchText) &&
        (selectedCategory === "all" || course.category === selectedCategory)
    );

    coursesGrid.innerHTML = visibleCourses.map(courseCardHtml).join("");

    // إظهار رسالة إذا لم توجد نتائج
    noCourses.textContent = "عذراً، لا توجد دورات مطابقة لبحثك.";
    noCourses.style.display = visibleCourses.length === 0 ? "block" : "none";
}

searchInput.addEventListener("input", filterCourses);

categoryButtons.forEach(button => {
    button.addEventListener("click", function () {

        // إزالة التحديد عن جميع الأزرار ثم تحديد الزر المضغوط
        categoryButtons.forEach(btn => btn.classList.remove("active"));
        this.classList.add("active");

        selectedCategory = this.dataset.category;
        filterCourses();
    });
});


// ========================================
// 4. نافذة التسجيل
// ========================================

// One listener for all the "register" buttons (the cards are created again after each search).
coursesGrid.addEventListener("click", async function (event) {
    const button = event.target.closest(".course-details");
    if (!button || button.disabled) return;

    const course = courses.find(c => c.id === Number(button.dataset.id));
    if (!course) return;

    // Registering needs a logged-in account (no membership needed). Guests are asked to log in first.
    const me = await getMe();
    if (!me.isLoggedIn || me.role !== "Member") {
        if (confirm("يجب تسجيل الدخول أو إنشاء حساب للتسجيل في الدورة. هل تريد الانتقال إلى صفحة تسجيل الدخول؟")) {
            window.location.href = "/account/account.html?next=" + encodeURIComponent("/academy/academy.html");
        }
        return;
    }

    // Fill the name from the account, so the merchant types less.
    const nameInput = document.getElementById("studentName");
    if (!nameInput.value) {
        nameInput.value = me.fullName;
    }

    currentCourseId = course.id;
    selectedCourse.value = course.title;
    registerModal.style.display = "flex";
});

// إغلاق النافذة عند الضغط على ×
closeModal.addEventListener("click", function () {
    registerModal.style.display = "none";
});

// إغلاق النافذة عند الضغط خارج الصندوق
registerModal.addEventListener("click", function (event) {
    if (event.target === registerModal) {
        registerModal.style.display = "none";
    }
});

// رقم الهاتف: أرقام فقط
phoneInput.addEventListener("input", function () {
    this.value = this.value.replace(/[^0-9]/g, "");
});


// ========================================
// 5. إرسال طلب التسجيل إلى الخادم
// ========================================

registerForm.addEventListener("submit", async function (event) {

    // منع تحديث الصفحة
    event.preventDefault();

    const submitButton = registerForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
        const result = await api("/api/courses/" + currentCourseId + "/register", "POST", {
            fullName: document.getElementById("studentName").value.trim(),
            phone: phoneInput.value.trim(),
            email: document.getElementById("studentEmail").value.trim()
        });

        alert(result.message);

        registerModal.style.display = "none";
        registerForm.reset();

        // Reload, so the seats left are up to date.
        loadCourses();

    } catch (error) {
        // For example: the course is full, or this phone is already registered in it.
        alert(error.message);
    } finally {
        submitButton.disabled = false;
    }
});


// تشغيل الصفحة
loadCourses();
