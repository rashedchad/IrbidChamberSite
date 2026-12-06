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

async function loadCourses() {
    try {
        courses = await api("/api/courses");
        document.getElementById("courseCount").textContent = courses.length;
        showRows();
    } catch (error) {
        coursesTable.innerHTML = "";
        noCoursesMessage.textContent = error.message;
        noCoursesMessage.style.display = "block";
    }
}

function showRows() {
    const searchValue = courseAdminSearch.value.trim().toLowerCase();

    // Search in the name, the days and the time.
    const rows = courses.filter(c =>
        (c.title + " " + c.days + " " + c.time).toLowerCase().includes(searchValue)
    );

    coursesTable.innerHTML = rows.map((c, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${esc(c.title)}</td>
            <td>${esc(c.days)}</td>
            <td>${esc(c.time)}</td>
            <td>${c.fees}</td>
            <td>${c.seats - c.seatsLeft} / ${c.seats}</td>
            <td>${formatDate(c.startDate)}</td>
            <td>
                <button class="edit-course" data-id="${c.id}">تعديل</button>
                <button class="delete-course" data-id="${c.id}">حذف</button>
            </td>
        </tr>
    `).join("");

    // إظهار الرسالة إذا لم يتم العثور على أي دورة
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

    // Only staff can see this page.
    const isStaff = await requireStaff(document.getElementById("accessDenied"));
    if (!isStaff) return;

    document.getElementById("coursesPage").style.display = "block";
    loadCourses();
});
