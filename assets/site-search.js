const searchForm = document.getElementById('site-search-form');
const searchInput = document.getElementById('site-search-input');
const searchResults = document.getElementById('site-search-results');
const searchStatus = document.getElementById('site-search-status');
const loginPageEntry = {
    title: 'Staff sign-in and account requests',
    text: 'Sign in to the staff portal or register to request an account. New accounts require administrator approval.',
    href: 'login.html'
};

function normalizeText(value) {
    return value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function collectPublicSearchEntries() {
    const entries = [];
    document.querySelectorAll('main section').forEach((section) => {
        const heading = section.querySelector('h1, h2');
        if (!heading) return;

        const anchor = section.id || heading.id;
        const href = anchor ? `index.html#${anchor}` : 'index.html';
        const sectionContent = section.cloneNode(true);
        sectionContent.querySelectorAll('article, .portal-visual').forEach((element) => element.remove());
        const sectionText = sectionContent.textContent.replace(/\s+/g, ' ').trim();
        entries.push({
            title: heading.textContent.replace(/\s+/g, ' ').trim(),
            text: sectionText,
            href
        });

        section.querySelectorAll('article').forEach((article) => {
            const articleHeading = article.querySelector('h3, h4');
            if (!articleHeading) return;
            entries.push({
                title: articleHeading.textContent.replace(/\s+/g, ' ').trim(),
                text: article.textContent.replace(/\s+/g, ' ').trim(),
                href
            });
        });
    });

    entries.push(loginPageEntry);
    return entries;
}

function createSearchExcerpt(text, term) {
    const plainText = text.replace(/\s+/g, ' ').trim();
    const matchIndex = plainText.toLocaleLowerCase().indexOf(term);
    const start = matchIndex > 80 ? matchIndex - 55 : 0;
    const excerpt = plainText.slice(start, start + 145).trim();
    return `${start > 0 ? '…' : ''}${excerpt}${start + 145 < plainText.length ? '…' : ''}`;
}

function hideSearchResults() {
    searchResults.hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
}

function renderSearchResults() {
    const query = normalizeText(searchInput.value);
    searchResults.replaceChildren();
    if (!query) {
        searchStatus.textContent = '';
        hideSearchResults();
        return;
    }

    const terms = query.split(/\s+/).filter(Boolean);
    const matches = collectPublicSearchEntries()
        .map((entry) => {
            const title = normalizeText(entry.title);
            const text = normalizeText(entry.text);
            const searchableText = `${title} ${text}`;
            if (!terms.every((term) => searchableText.includes(term))) return null;
            const score = terms.reduce((total, term) => total + (title.includes(term) ? 4 : 1), 0);
            return { ...entry, score };
        })
        .filter(Boolean)
        .sort((left, right) => right.score - left.score)
        .slice(0, 6);

    if (matches.length === 0) {
        const emptyState = document.createElement('p');
        emptyState.className = 'site-search-empty';
        emptyState.textContent = 'No public pages match your search.';
        searchResults.append(emptyState);
        searchStatus.textContent = 'No public pages match your search.';
    } else {
        const list = document.createElement('ul');
        list.className = 'site-search-list';
        matches.forEach((match) => {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.className = 'site-search-result';
            link.href = match.href;

            const title = document.createElement('strong');
            title.className = 'site-search-result-title';
            title.textContent = match.title;
            const excerpt = document.createElement('span');
            excerpt.className = 'site-search-result-excerpt';
            excerpt.textContent = createSearchExcerpt(match.text, terms[0]);
            link.append(title, excerpt);
            item.append(link);
            list.append(item);
        });
        searchResults.append(list);
        searchStatus.textContent = `${matches.length} public page result${matches.length === 1 ? '' : 's'} found.`;
    }

    searchResults.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
}

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    renderSearchResults();
});
searchInput.addEventListener('input', renderSearchResults);
searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideSearchResults();
    if (event.key === 'ArrowDown' && !searchResults.hidden) {
        event.preventDefault();
        searchResults.querySelector('a')?.focus();
    }
});
document.addEventListener('pointerdown', (event) => {
    if (!searchForm.contains(event.target)) hideSearchResults();
});
searchResults.addEventListener('click', (event) => {
    if (event.target.closest('a')) hideSearchResults();
});

fetch('login.html')
    .then((response) => {
        if (!response.ok) throw new Error(`The public sign-in page returned HTTP ${response.status}.`);
        return response.text();
    })
    .then((html) => {
        const loginDocument = new DOMParser().parseFromString(html, 'text/html');
        const loginContent = loginDocument.querySelector('.auth-card');
        if (!loginContent) throw new Error('The public sign-in page content could not be indexed.');
        loginPageEntry.text = `${loginDocument.title} ${loginContent.textContent.replace(/\s+/g, ' ').trim()}`;
        if (searchInput.value.trim()) renderSearchResults();
    })
    .catch((error) => {
        console.error('Unable to index public sign-in page content:', error);
    });
