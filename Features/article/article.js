// Article page: shows one news item, event, announcement or tender. The id comes from the address: article.html?id=3

document.addEventListener("DOMContentLoaded", async () => {
    const box = document.getElementById("article");
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
        box.innerHTML = '<div class="empty">لم يتم تحديد الخبر.</div>';
        return;
    }

    try {
        const article = await api("/api/articles/" + encodeURIComponent(id));
        document.title = article.title + " - غرفة تجارة إربد";
        box.innerHTML = `
        <div class="card">
            <span class="badge badge-type">${esc(articleTypeText[article.type] || article.type)}</span>
            <h1 class="page-title" style="margin-top: 12px;">${esc(article.title)}</h1>
            <p class="meta">${formatDate(article.publishedAt)}</p>
            <div class="article-body">${esc(article.body)}</div>
        </div>`;
    } catch (error) {
        box.innerHTML = '<div class="empty">' + esc(error.message) + "</div>";
    }
});
