// Home page: fills the statistics, the announcements and the news from the backend.

document.addEventListener("DOMContentLoaded", () => {
    loadStats();
    loadArticles();
    setupSearch();
});

// The four numbers in the statistics section. They are counted from the real data.
async function loadStats() {
    try {
        const stats = await api("/api/stats");
        document.getElementById("stat-members").textContent = stats.members;
        document.getElementById("stat-companies").textContent = stats.companies;
        document.getElementById("stat-requests").textContent = stats.requestsThisYear;
        document.getElementById("stat-events").textContent = stats.events;
    } catch (error) {
        // If the backend does not answer, the numbers stay at 0.
    }
}

// The announcements column and the news column.
async function loadArticles() {
    const announcementsBox = document.getElementById("announcements-list");
    const newsBox = document.getElementById("news-list");

    try {
        const articles = await api("/api/articles?limit=30");

        const notices = articles
            .filter(a => a.type === "Announcement" || a.type === "Tender")
            .slice(0, 3);
        const news = articles
            .filter(a => a.type === "News" || a.type === "Event")
            .slice(0, 3);

        announcementsBox.innerHTML = notices.length
            ? notices.map(announcementHtml).join("")
            : '<div class="empty">لا توجد إعلانات حالياً</div>';

        newsBox.innerHTML = news.length
            ? news.map(newsHtml).join("")
            : '<div class="empty">لا توجد أخبار حالياً</div>';
    } catch (error) {
        announcementsBox.innerHTML = '<div class="empty">تعذر تحميل الإعلانات</div>';
        newsBox.innerHTML = '<div class="empty">تعذر تحميل الأخبار</div>';
    }
}

// One announcement card. Clicking it opens and closes the short text.
function announcementHtml(article) {
    const icon = article.type === "Tender" ? "fa-gavel" : "fa-bullhorn";
    return `
    <div class="announcement-card" onclick="this.classList.toggle('open')">
        <i class="fa-solid ${icon}"></i>
        <div class="announcement-content">
            <h3>${esc(article.title)}</h3>
            <p><i class="fa-regular fa-calendar"></i> ${formatDate(article.publishedAt)}</p>
            <div class="announcement-body">
                ${esc(article.summary)}
                <br><a href="/article/article.html?id=${article.id}">قراءة التفاصيل</a>
            </div>
        </div>
        <i class="fa-solid fa-chevron-down"></i>
    </div>`;
}

// One news card.
function newsHtml(article) {
    const icon = article.type === "Event" ? "fa-solid fa-calendar-check" : "fa-regular fa-newspaper";
    return `
    <a href="/article/article.html?id=${article.id}" class="news-card">
        <div class="news-icon"><i class="${icon}"></i></div>
        <div class="news-content">
            <h3>${esc(article.title)}</h3>
            <p><i class="fa-regular fa-calendar"></i> ${formatDate(article.publishedAt)}</p>
        </div>
    </a>`;
}

// The search box on top of the page opens the news page with the searched word.
function setupSearch() {
    const input = document.getElementById("search-input");
    const button = document.getElementById("search-btn");

    function search() {
        const word = input.value.trim();
        window.location.href = word ? "/news/news.html?q=" + encodeURIComponent(word) : "/news/news.html";
    }

    button.addEventListener("click", search);
    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            search();
        }
    });
}
