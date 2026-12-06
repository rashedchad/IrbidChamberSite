// News page: the list of articles, with a type filter (tabs) and a search word.
// The filter lives in the address: news.html?type=Event&q=word

document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get("type") || "";
    const word = params.get("q") || "";

    const searchBox = document.getElementById("search-box");
    searchBox.value = word;

    // Each tab is a link to this page with its own type. The current one is highlighted.
    document.querySelectorAll("#tabs .tab").forEach(tab => {
        const tabType = tab.dataset.type;
        const next = new URLSearchParams();
        if (tabType) {
            next.set("type", tabType);
        }
        if (word) {
            next.set("q", word);
        }
        tab.href = "/news/news.html" + (next.toString() ? "?" + next.toString() : "");
        if (tabType === type) {
            tab.classList.add("active");
        }
    });

    document.getElementById("search-form").addEventListener("submit", (event) => {
        event.preventDefault();
        const next = new URLSearchParams();
        if (type) {
            next.set("type", type);
        }
        if (searchBox.value.trim()) {
            next.set("q", searchBox.value.trim());
        }
        window.location.href = "/news/news.html" + (next.toString() ? "?" + next.toString() : "");
    });

    loadArticles(type, word);
});

async function loadArticles(type, word) {
    const list = document.getElementById("article-list");

    const query = new URLSearchParams();
    if (type) {
        query.set("type", type);
    }
    if (word) {
        query.set("q", word);
    }

    try {
        const articles = await api("/api/articles" + (query.toString() ? "?" + query.toString() : ""));
        if (articles.length === 0) {
            list.innerHTML = '<div class="empty">لا توجد نتائج.</div>';
            return;
        }

        list.innerHTML = articles.map(a => `
            <div class="list-item">
                <h3><a href="/article/article.html?id=${a.id}">${esc(a.title)}</a></h3>
                <div class="meta">
                    <span class="badge badge-type">${esc(articleTypeText[a.type] || a.type)}</span>
                    ${formatDate(a.publishedAt)}
                </div>
                <p class="muted">${esc(a.summary)}</p>
            </div>`).join("");
    } catch (error) {
        list.innerHTML = '<div class="empty">' + esc(error.message) + "</div>";
    }
}
