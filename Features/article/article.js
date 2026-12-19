// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
// Article page: one news item, event, announcement or tender. The id comes from the address: article.html?id=3
// It shows the header, the text (one paragraph per empty line), a small info box with share links,
// and other items of the same type.

const articleLooks = {
    News: { icon: "fa-newspaper", list: "الأخبار" },
    Event: { icon: "fa-calendar-days", list: "الفعاليات" },
    Announcement: { icon: "fa-bullhorn", list: "الإعلانات" },
    Tender: { icon: "fa-file-signature", list: "العطاءات" }
};

document.addEventListener("DOMContentLoaded", async () => {
    const box = document.getElementById("article");
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
        box.innerHTML = '<div class="article-loading">لم يتم تحديد الخبر. <a href="/news/news.html">كل الأخبار</a></div>';
        return;
    }

    try {
        const article = await api("/api/articles/" + encodeURIComponent(id));
        document.title = article.title + " - غرفة تجارة إربد";
        box.innerHTML = articleHtml(article);
        setupShare(article);
        loadRelated(article);
    } catch (error) {
        box.innerHTML = '<div class="article-loading">' + esc(error.message) + ' — <a href="/news/news.html">كل الأخبار</a></div>';
    }
});

function articleHtml(a) {
    const look = articleLooks[a.type] || articleLooks.News;
    const typeName = articleTypeText[a.type] || a.type;

    // One <p> for each part of the text that is separated by an empty line.
    const paragraphs = a.body.split(/\n\s*\n/).map(part => "<p>" + esc(part.trim()) + "</p>").join("");

    // About 200 words a minute.
    const minutes = Math.max(1, Math.round(a.body.split(/\s+/).length / 200));
    const upcoming = a.type === "Event" && new Date(a.publishedAt) > new Date();

    return `
        <header class="article-head type-${esc(a.type)}">
            <div class="article-head-inner">
                <nav class="breadcrumb" aria-label="مسار الصفحة">
                    <a href="/home/home.html">الرئيسية</a> <i class="fa-solid fa-chevron-left"></i>
                    <a href="/news/news.html">الأخبار والإعلانات</a> <i class="fa-solid fa-chevron-left"></i>
                    <a href="/news/news.html?type=${encodeURIComponent(a.type)}">${look.list}</a>
                </nav>
                <span class="article-type"><i class="fa-solid ${look.icon}"></i> ${esc(typeName)}</span>
                <h1>${esc(a.title)}</h1>
                <div class="article-meta">
                    <span><i class="fa-regular fa-calendar"></i> ${formatDate(a.publishedAt)}</span>
                    <span><i class="fa-regular fa-clock"></i> ${minutes} دقيقة قراءة</span>
                    <span><i class="fa-solid fa-building-columns"></i> غرفة تجارة إربد</span>
                </div>
            </div>
        </header>

        <main class="article-layout">
            <article class="article-card type-${esc(a.type)}">
                <div class="article-cover"><i class="fa-solid ${look.icon}"></i></div>
                <div class="article-body">${paragraphs}</div>
                <a class="back-link" href="/news/news.html"><i class="fa-solid fa-arrow-right"></i> كل الأخبار والإعلانات</a>
            </article>

            <aside class="article-side">
                <div class="side-box">
                    <h3>معلومات</h3>
                    <div class="side-row"><span>النوع</span><strong>${esc(typeName)}</strong></div>
                    <div class="side-row"><span>${a.type === "Event" ? "موعد الفعالية" : "تاريخ النشر"}</span><strong>${formatDate(a.publishedAt)}</strong></div>
                    ${upcoming ? '<div class="side-soon"><i class="fa-solid fa-hourglass-half"></i> فعالية قادمة</div>' : ""}
                </div>

                <div class="side-box">
                    <h3>مشاركة</h3>
                    <div class="share-row">
                        <a id="share-whatsapp" target="_blank" rel="noopener noreferrer" aria-label="مشاركة عبر واتساب"><i class="fa-brands fa-whatsapp"></i></a>
                        <a id="share-facebook" target="_blank" rel="noopener noreferrer" aria-label="مشاركة على فيسبوك"><i class="fa-brands fa-facebook-f"></i></a>
                        <button type="button" id="share-copy" aria-label="نسخ الرابط"><i class="fa-solid fa-link"></i></button>
                    </div>
                    <span class="copy-note" id="copy-note" aria-live="polite"></span>
                </div>

                <div class="side-box">
                    <h3>من ${look.list} أيضاً</h3>
                    <div id="related" class="related-list"><span class="muted">...</span></div>
                </div>
            </aside>
        </main>`;
}

// The share buttons: WhatsApp, Facebook, and copy the link.
function setupShare(article) {
    const url = window.location.href;
    document.getElementById("share-whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(article.title + " " + url);
    document.getElementById("share-facebook").href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);
    document.getElementById("share-copy").addEventListener("click", async () => {
        const note = document.getElementById("copy-note");
        try {
            await navigator.clipboard.writeText(url);
            note.textContent = "تم نسخ الرابط";
        } catch (error) {
            note.textContent = url;
        }
    });
}

// Up to three other items of the same type.
async function loadRelated(article) {
    const box = document.getElementById("related");
    try {
        const items = await api("/api/articles?type=" + encodeURIComponent(article.type) + "&limit=4");
        const others = items.filter(item => item.id !== article.id).slice(0, 3);
        box.innerHTML = others.length === 0
            ? '<span class="muted">لا توجد عناصر أخرى.</span>'
            : others.map(item => `
                <a href="/article/article.html?id=${item.id}">
                    <strong>${esc(item.title)}</strong>
                    <small>${formatDate(item.publishedAt)}</small>
                </a>`).join("");
    } catch (error) {
        box.innerHTML = "";
    }
}
