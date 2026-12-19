// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Home page: fills the statistics, the announcements and the news from the backend,
// and the academy courses, and runs the small extras (search, quick tracking, the hero video button, animations).

document.addEventListener("DOMContentLoaded", () => {
    // First, so the sections still appear even if something below fails.
    setupReveal();
    loadStats();
    loadArticles();
    setupSearch();
    setupTracking();
    loadAcademy();
    setupVideo();
});

// True when the visitor asked their device for less motion (we then skip animations and autoplay).
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Statistics ----------

// The four numbers in the statistics section. They are counted from the real data,
// and they count up from 0 when the section appears on the screen.
async function loadStats() {
    try {
        const stats = await api("/api/stats");
        const numbers = {
            "stat-members": stats.members,
            "stat-companies": stats.companies,
            "stat-requests": stats.requestsThisYear,
            "stat-events": stats.events
        };

        const section = document.querySelector(".statistics-section");
        whenVisible(section, () => {
            for (const id in numbers) {
                countUp(document.getElementById(id), numbers[id]);
            }
        });
    } catch (error) {
        // If the backend does not answer, the numbers stay at 0.
    }
}

// Changes the number in the element from 0 to the target in about 1.5 seconds.
function countUp(element, target) {
    if (lessMotion || !target) {
        element.textContent = target;
        return;
    }

    const start = performance.now();
    const duration = 1500;

    function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // fast at first, slow at the end
        element.textContent = Math.round(target * eased);
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }
    requestAnimationFrame(step);
}

// ---------- News and announcements (two moving strips) ----------

async function loadArticles() {
    const newsTrack = document.getElementById("news-list");
    const noticesTrack = document.getElementById("announcements-list");

    try {
        const articles = await api("/api/articles?limit=30");

        const news = articles.filter(a => a.type === "News" || a.type === "Event").slice(0, 10);
        const notices = articles.filter(a => a.type === "Announcement" || a.type === "Tender").slice(0, 10);

        fillStrip(newsTrack, news.map(article => articleCardHtml(article, false)), "لا توجد أخبار حالياً");
        fillStrip(noticesTrack, notices.map(article => articleCardHtml(article, true)), "لا توجد إعلانات حالياً");
    } catch (error) {
        fillStrip(newsTrack, [], "تعذر تحميل الأخبار");
        fillStrip(noticesTrack, [], "تعذر تحميل الإعلانات");
    }
}

// Puts the cards in a moving strip.
// The cards are repeated until there are at least 6 (so the strip is full), and then the whole set
// is added a second time: the strip moves by half its length and starts again, so it never ends.
function fillStrip(track, cards, emptyText) {
    if (cards.length === 0) {
        track.style.animation = "none";
        track.innerHTML = '<div class="empty">' + emptyText + "</div>";
        return;
    }

    let set = [];
    while (set.length < 6) {
        set = set.concat(cards);
    }

    // The second copy is only for the loop: screen readers and the Tab key skip it.
    const copy = set.map(html => html.replace("<a ", '<a aria-hidden="true" tabindex="-1" '));
    track.innerHTML = set.join("") + copy.join("");

    // About 5 seconds for each card, so the speed is the same whatever the number of cards.
    track.style.setProperty("--duration", set.length * 5 + "s");
}

// The Arabic month names, for the small calendar on each card.
const monthNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

// The small label on each card: its icon and color.
const badgeLook = {
    News: { icon: "fa-regular fa-newspaper", color: "blue" },
    Event: { icon: "fa-solid fa-calendar-check", color: "teal" },
    Announcement: { icon: "fa-solid fa-bullhorn", color: "" },
    Tender: { icon: "fa-solid fa-gavel", color: "" }
};

// One card in a strip: the date as a small calendar page, the title and the type.
function articleCardHtml(article, isNotice) {
    const date = new Date(article.publishedAt);
    const look = badgeLook[article.type] || badgeLook.News;
    return `<a href="/article/article.html?id=${article.id}" class="ticker-card ${isNotice ? "notice" : ""}">
        <span class="news-date"><b>${date.getDate()}</b><small>${monthNames[date.getMonth()]}</small></span>
        <span class="news-content">
            <h3>${esc(article.title)}</h3>
            <span class="news-badge ${look.color}"><i class="${look.icon}"></i> ${esc(articleTypeText[article.type])}</span>
        </span>
    </a>`;
}

// ---------- Search and quick tracking ----------

// The search box on top of the page opens the news page with the searched word.
function setupSearch() {
    document.getElementById("search-form").addEventListener("submit", (event) => {
        event.preventDefault();
        const word = document.getElementById("search-input").value.trim();
        window.location.href = word ? "/news/news.html?q=" + encodeURIComponent(word) : "/news/news.html";
    });
}

// The "where is my request?" box opens the tracking page, which searches the number directly.
function setupTracking() {
    document.getElementById("track-form").addEventListener("submit", (event) => {
        event.preventDefault();
        const number = document.getElementById("track-input").value.trim();
        if (number) {
            window.location.href = "/membership-track/membership-track.html?number=" + encodeURIComponent(number);
        }
    });
}

// ---------- Training academy block ----------

const categoryIcons = { technology: "fa-laptop-code", business: "fa-briefcase", language: "fa-language", marketing: "fa-bullhorn" };

// Fills the academy block: three numbers and the next three courses that still have seats.
async function loadAcademy() {
    const list = document.getElementById("academy-list");
    try {
        const courses = await api("/api/courses");

        const categories = new Set(courses.map(c => c.category)).size;
        const seats = courses.reduce((sum, c) => sum + Math.max(0, c.seatsLeft), 0);
        whenVisible(document.getElementById("academy"), () => {
            countUp(document.getElementById("academy-courses"), courses.length);
            countUp(document.getElementById("academy-categories"), categories);
            countUp(document.getElementById("academy-seats"), seats);
        });

        const next = courses
            .filter(c => c.seatsLeft > 0)
            .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
            .slice(0, 3);

        list.innerHTML = next.length === 0
            ? '<p>لا توجد دورات متاحة حالياً.</p>'
            : next.map(c => `
                <a class="course-mini" href="/academy/academy.html">
                    <span class="course-mini-icon"><i class="fa-solid ${categoryIcons[c.category] || "fa-book"}"></i></span>
                    <span class="course-mini-text">
                        <strong>${esc(c.title)}</strong>
                        <small>${esc(c.days)} · يبدأ ${formatDate(c.startDate)} · ${c.seatsLeft} مقعد متبقٍ</small>
                        <span class="seats-bar"><i style="width: ${Math.round((c.seats - c.seatsLeft) / c.seats * 100)}%"></i></span>
                    </span>
                    <span class="course-mini-fee">${c.fees} د.أ</span>
                </a>`).join("");
    } catch (error) {
        list.innerHTML = '<p>' + esc(error.message) + "</p>";
    }
}

// ---------- Video ----------

function setupVideo() {
    const heroVideo = document.getElementById("hero-video");
    const toggle = document.getElementById("video-toggle");

    // The play / pause button on the hero video.
    function showToggle(isPlaying) {
        toggle.innerHTML = isPlaying ? '<i class="fa-solid fa-pause"></i>' : '<i class="fa-solid fa-play"></i>';
        toggle.setAttribute("aria-label", isPlaying ? "إيقاف الفيديو" : "تشغيل الفيديو");
    }

    if (lessMotion) {
        heroVideo.removeAttribute("autoplay");
        heroVideo.pause();
        showToggle(false);
    }

    toggle.addEventListener("click", () => {
        if (heroVideo.paused) {
            heroVideo.play();
            showToggle(true);
        } else {
            heroVideo.pause();
            showToggle(false);
        }
    });
}

// ---------- Animations on scroll ----------

// Runs the function once, the first time the element appears on the screen.
function whenVisible(element, action) {
    if (!("IntersectionObserver" in window)) {
        action();
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            observer.disconnect();
            action();
        }
    }, { threshold: 0.15 });
    observer.observe(element);
}

// Every part with class "reveal" slides up when it appears (see .reveal in home.css).
function setupReveal() {
    document.querySelectorAll(".reveal").forEach((element, index) => {
        // Cards next to each other appear one after the other, not all at once.
        element.style.transitionDelay = (index % 3) * 0.1 + "s";
        whenVisible(element, () => element.classList.add("shown"));
    });
}
