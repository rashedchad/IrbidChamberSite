// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Course management page (academy-courses.html): the staff add, edit and delete courses.
// Everything is saved in the database through /api/staff/courses.
// The backend refuses: fewer seats than people already registered, and deleting a course that has registrations.

const addCourseBtn = document.getElementById("addCourseBtn");
const courseModal = document.getElementById("courseModal");
const closeCourseModal = document.getElementById("closeCourseModal");
const courseForm = document.getElementById("courseForm");
const coursesTable = document.getElementById("coursesTableBody");
const courseAdminSearch = document.getElementById("courseAdminSearch");
const noCoursesMessage = document.getElementById("noCoursesMessage");
const modalTitle = document.getElementById("courseModalTitle");
const saveCourseBtn = document.getElementById("saveCourseBtn");

// جميع الدورات كما وصلت من الخادم
let courses = [];

// The id of the course being edited, or null when adding a new course.
let editingCourseId = null;


// ========================================
// 1. تحميل الدورات وعرضها
// ========================================

// The category chosen in the tabs ("" = all).
let categoryFilter = "";
const categoryNames = {
    technology: "الدورات التقنية",
    business: "الإدارية والمالية",
    language: "اللغات",
    marketing: "التسويق"
};

async function loadCourses() {
    try {
        courses = await api("/api/courses");
        showStats();
        showRows();
    } catch (error) {
        coursesTable.innerHTML = "";
        noCoursesMessage.textContent = error.message;
        noCoursesMessage.style.display = "block";
    }
}

// Four numbers: the courses, all the seats, the taken seats, and the full courses.
function showStats() {
    const allSeats = courses.reduce((sum, c) => sum + c.seats, 0);
    const taken = courses.reduce((sum, c) => sum + (c.seats - c.seatsLeft), 0);
    const full = courses.filter(c => c.seatsLeft === 0).length;
    const percent = allSeats === 0 ? 0 : Math.round(taken / allSeats * 100);

    document.getElementById("courseStats").innerHTML = `
        <div class="stat-card"><i class="fa-solid fa-book-open"></i><div><h3>${courses.length}</h3><p>عدد الدورات</p></div></div>
        <div class="stat-card review-stat"><i class="fa-solid fa-chair"></i><div><h3>${allSeats}</h3><p>كل المقاعد</p></div></div>
        <div class="stat-card accepted-stat"><i class="fa-solid fa-user-check"></i><div><h3>${taken}</h3><p>مقاعد محجوزة</p></div>
            <span class="stat-percent">${percent}%</span><span class="stat-bar"><i style="width: ${percent}%"></i></span></div>
        <div class="stat-card rejected-stat"><i class="fa-solid fa-door-closed"></i><div><h3>${full}</h3><p>دورات مكتملة</p></div></div>`;

    // The category tabs with the number of courses in each.
    const tabs = [["", "الكل"]].concat(Object.keys(categoryNames).map(key => [key, categoryNames[key]]));
    document.getElementById("categoryTabs").innerHTML = tabs.map(tab => {
        const count = courses.filter(c => !tab[0] || c.category === tab[0]).length;
        const active = categoryFilter === tab[0];
        return `<button type="button" class="type-tab ${active ? "active" : ""}" data-category="${tab[0]}" aria-pressed="${active}">${tab[1]} <b>${count}</b></button>`;
    }).join("");
}

document.getElementById("categoryTabs").addEventListener("click", event => {
    const tab = event.target.closest("[data-category]");
    if (!tab) return;
    categoryFilter = tab.dataset.category;
    showStats();
    showRows();
});

function showRows() {
    const searchValue = courseAdminSearch.value.trim().toLowerCase();

    // The category tab, then the search in the name, the days and the time.
    const rows = courses.filter(c =>
        (!categoryFilter || c.category === categoryFilter) &&
        (c.title + " " + c.days + " " + c.time).toLowerCase().includes(searchValue));

    document.getElementById("courseCount").textContent = rows.length + " دورة";

    coursesTable.innerHTML = rows.map(c => {
        const taken = c.seats - c.seatsLeft;
        const percent = c.seats === 0 ? 0 : Math.round(taken / c.seats * 100);
        // The seats bar turns orange when the course is almost full, red when it is full.
        const level = c.seatsLeft === 0 ? "full" : (percent >= 75 ? "almost" : "");
        return `
        <tr>
            <td><strong>${esc(c.title)}</strong><small class="cell-sub">${esc(categoryNames[c.category] || c.category)}</small></td>
            <td>${esc(c.days)}<small class="cell-sub">${esc(c.time)}</small></td>
            <td>${c.fees} د.أ</td>
            <td>
                <div class="seats-cell ${level}">
                    <span>${taken} / ${c.seats}${c.seatsLeft === 0 ? " · مكتملة" : ""}</span>
                    <span class="seats-track"><i style="width: ${percent}%"></i></span>
                </div>
            </td>
            <td>${formatDate(c.startDate)}</td>
            <td class="row-actions">
                <button type="button" class="mini-btn edit-course" data-id="${c.id}"><i class="fa-solid fa-pen"></i> تعديل</button>
                <button type="button" class="mini-btn danger delete-course" data-id="${c.id}"><i class="fa-solid fa-trash"></i> حذف</button>
            </td>
        </tr>`;
    }).join("");

    // The message when nothing is found.
    noCoursesMessage.textContent = courses.length === 0
        ? "لا توجد دورات بعد"
        : "لا توجد دورات مطابقة لعملية البحث";
    noCoursesMessage.style.display = rows.length === 0 ? "block" : "none";
}

courseAdminSearch.addEventListener("input", showRows);


// ========================================
// 2. فتح وإغلاق نافذة الدورة
// ========================================

function openModal(course) {
    courseForm.reset();
    editingCourseId = course ? course.id : null;

    if (course) {
        // تعبئة الحقول بالبيانات الحالية
        document.getElementById("courseName").value = course.title;
        document.getElementById("courseCategory").value = course.category;
        document.getElementById("courseDays").value = course.days;
        document.getElementById("courseTime").value = course.time;
        document.getElementById("courseFees").value = course.fees;
        document.getElementById("courseSeats").value = course.seats;
        document.getElementById("courseStartDate").value = course.startDate;
        document.getElementById("courseDescription").value = course.description;

        modalTitle.textContent = "تعديل الدورة";
        saveCourseBtn.textContent = "حفظ التعديلات";
    } else {
        document.getElementById("courseStartDate").value = todayText();

        modalTitle.textContent = "إضافة دورة جديدة";
        saveCourseBtn.textContent = "إضافة الدورة";
    }

    courseModal.style.display = "flex";
}

function closeModal() {
    courseModal.style.display = "none";
    editingCourseId = null;
}

addCourseBtn.addEventListener("click", () => openModal(null));
closeCourseModal.addEventListener("click", closeModal);

courseModal.addEventListener("click", function (event) {
    if (event.target === courseModal) {
        closeModal();
    }
});


// ========================================
// 3. حفظ الدورة (إضافة أو تعديل)
// ========================================

courseForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // The names match CourseDto in the backend.
    const data = {
        title: document.getElementById("courseName").value.trim(),
        category: document.getElementById("courseCategory").value,
        days: document.getElementById("courseDays").value.trim(),
        time: document.getElementById("courseTime").value.trim(),
        fees: Number(document.getElementById("courseFees").value),
        seats: Number(document.getElementById("courseSeats").value),
        startDate: document.getElementById("courseStartDate").value,
        description: document.getElementById("courseDescription").value.trim()
    };

    saveCourseBtn.disabled = true;

    try {
        const result = editingCourseId
            ? await api("/api/staff/courses/" + editingCourseId, "PUT", data)
            : await api("/api/staff/courses", "POST", data);

        alert(result.message);
        closeModal();
        await loadCourses();
    } catch (error) {
        // For example: fewer seats than the people already registered.
        alert(error.message);
    } finally {
        saveCourseBtn.disabled = false;
    }
});


// ========================================
// 4. أزرار التعديل والحذف
// ========================================

coursesTable.addEventListener("click", async function (event) {
    const button = event.target.closest("button[data-id]");
    if (!button) return;

    const course = courses.find(c => c.id === Number(button.dataset.id));
    if (!course) return;

    // تعديل
    if (button.classList.contains("edit-course")) {
        openModal(course);
        return;
    }

    // حذف
    if (!confirm("هل أنت متأكد من حذف دورة " + course.title + "؟")) return;

    try {
        const result = await api("/api/staff/courses/" + course.id, "DELETE");
        alert(result.message);
        await loadCourses();
    } catch (error) {
        // For example: the course has registrations, so it cannot be deleted.
        alert(error.message);
    }
});


// ========================================
// 5. تشغيل الصفحة
// ========================================

document.addEventListener("DOMContentLoaded", async () => {

    // Only academy staff can see this page.
    const isStaff = await requireStaff(document.getElementById("accessDenied"), "AcademyStaff");
    if (!isStaff) return;

    document.getElementById("coursesPage").style.display = "flex";
    loadCourses();
});
