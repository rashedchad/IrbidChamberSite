// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// News page: all the news, events, announcements and tenders from GET /api/articles.
// The list is loaded once; the type tabs and the search box filter it at once in the browser.
// The filter is also kept in the address (news.html?type=Event&q=word), so a link can open it directly.

const typeLooks = {
    News: { icon: "fa-newspaper", label: "الأخبار" },
    Event: { icon: "fa-calendar-days", label: "الفعاليات" },
    Announcement: { icon: "fa-bullhorn", label: "الإعلانات" },
    Tender: { icon: "fa-file-signature", label: "العطاءات" }
};

const arabicMonths = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

let allArticles = [];
let currentType = "";
let currentWord = "";

document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    currentType = params.get("type") || "";
    currentWord = params.get("q") || "";

    const searchBox = document.getElementById("search-box");
    const clearButton = document.getElementById("clear-search");
    searchBox.value = currentWord;

    // Search while typing (a short wait, so it does not run on every key).
    let timer = null;
    searchBox.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            currentWord = searchBox.value.trim();
            showList();
        }, 200);
    });
    document.getElementById("search-form").addEventListener("submit", event => event.preventDefault());
    clearButton.addEventListener("click", () => {
        searchBox.value = "";
        currentWord = "";
        showList();
        searchBox.focus();
    });

    document.getElementById("tabs").addEventListener("click", event => {
        const tab = event.target.closest("[data-type]");
        if (tab) {
            currentType = tab.dataset.type;
            showList();
        }
    });

    try {
        allArticles = await api("/api/articles?limit=100");
        showList();
    } catch (error) {
        document.getElementById("article-list").innerHTML = '<div class="empty">' + esc(error.message) + "</div>";
    }
});

// An event whose date has not come yet.
function isUpcoming(article) {
    return article.type === "Event" && new Date(article.publishedAt) > new Date();
}

// The small "calendar" with the day and the month.
function dateBlockHtml(value) {
    const date = new Date(value);
    return `<span class="date-block"><b>${date.getDate()}</b>${arabicMonths[date.getMonth()]}</span>`;
}

function cardHtml(a, index) {
    const look = typeLooks[a.type] || typeLooks.News;
    return `
        <a class="news-card type-${esc(a.type)}" href="/article/article.html?id=${a.id}" style="animation-delay: ${Math.min(index, 8) * 40}ms">
            <div class="news-card-top">
                ${dateBlockHtml(a.publishedAt)}
                <span class="type-pill"><i class="fa-solid ${look.icon}"></i> ${esc(articleTypeText[a.type] || a.type)}</span>
                ${isUpcoming(a) ? '<span class="soon-pill">قادمة</span>' : ""}
            </div>
            <h3>${esc(a.title)}</h3>
            <p>${esc(a.summary)}</p>
            <span class="read-more">اقرأ المزيد <i class="fa-solid fa-arrow-left"></i></span>
        </a>`;
}

// The newest item of the current filter, shown big at the top.
function featuredHtml(a) {
    const look = typeLooks[a.type] || typeLooks.News;
    return `
        <a class="featured type-${esc(a.type)}" href="/article/article.html?id=${a.id}">
            <div class="featured-art"><i class="fa-solid ${look.icon}"></i></div>
            <div class="featured-text">
                <span class="featured-label">${isUpcoming(a) ? "فعالية قادمة" : "الأحدث"}</span>
                <h2>${esc(a.title)}</h2>
                <p>${esc(a.summary)}</p>
                <div class="featured-meta">
                    <span><i class="fa-regular fa-calendar"></i> ${formatDate(a.publishedAt)}</span>
                    <span><i class="fa-solid ${look.icon}"></i> ${esc(articleTypeText[a.type] || a.type)}</span>
                    <span class="read-more">اقرأ المزيد <i class="fa-solid fa-arrow-left"></i></span>
                </div>
            </div>
        </a>`;
}

// Draws the tabs, the featured item and the cards for the current type and search word.
function showList() {
    const word = currentWord.toLowerCase();
    const matchesWord = a => !word || a.title.toLowerCase().includes(word) || (a.summary || "").toLowerCase().includes(word);

    // Tabs with the number of results of each type.
    const tabs = [["", "الكل", "fa-layer-group"]].concat(Object.keys(typeLooks).map(t => [t, typeLooks[t].label, typeLooks[t].icon]));
    document.getElementById("tabs").innerHTML = tabs.map(tab => {
        const count = allArticles.filter(a => (!tab[0] || a.type === tab[0]) && matchesWord(a)).length;
        const active = tab[0] === currentType;
        return `<button type="button" class="news-tab ${active ? "active" : ""}" data-type="${tab[0]}" aria-pressed="${active}">
                    <i class="fa-solid ${tab[2]}"></i> ${tab[1]} <b>${count}</b>
                </button>`;
    }).join("");

    const list = allArticles.filter(a => (!currentType || a.type === currentType) && matchesWord(a));
    document.getElementById("clear-search").hidden = !currentWord;
    document.getElementById("list-title").textContent = currentType ? typeLooks[currentType].label : "كل الأخبار";
    document.getElementById("result-count").textContent = list.length + " نتيجة";

    // Keep the filter in the address (without reloading).
    const query = new URLSearchParams();
    if (currentType) query.set("type", currentType);
    if (currentWord) query.set("q", currentWord);
    history.replaceState(null, "", "/news/news.html" + (query.toString() ? "?" + query.toString() : ""));

    const featuredBox = document.getElementById("featured");
    const listBox = document.getElementById("article-list");
    if (list.length === 0) {
        featuredBox.innerHTML = "";
        listBox.innerHTML = '<div class="empty news-empty"><i class="fa-regular fa-folder-open"></i><br>لا توجد نتائج. جرّب كلمة أخرى أو نوعاً آخر.</div>';
        return;
    }

    featuredBox.innerHTML = featuredHtml(list[0]);
    listBox.innerHTML = list.slice(1).map(cardHtml).join("");
}
