'use strict';

(async function loadProductIndex() {
    const query = document.getElementById('index-query');
    const category = document.getElementById('index-category');
    const status = document.getElementById('index-status');
    const results = document.getElementById('index-results');
    const more = document.getElementById('index-more');
    const pageSize = 50;
    const titles = {
        'broach.html': 'Brooches',
        'curtain-accessories.html': 'Curtain Accessories',
        'eyeletsAndPlier.html': 'Eyelets & Pliers',
        'knittingAndCrochet.html': 'Knitting & Crochet',
        'plasticFastners.html': 'Plastic Fasteners',
        'sizwLabels.html': 'Size Labels',
        'suit&dresscovers.html': 'Suit & Dress Covers',
        'torcanLace.html': 'Torchon Lace'
    };
    const products = new Map();
    try {
        const response = await fetch('product-manifest.json');
        if (!response.ok) throw new Error('Catalogue unavailable');
        const manifest = await response.json();
        for (const row of Array.isArray(manifest) ? manifest : manifest.products) {
            const page = row.page === 'curtain.html' ? 'curtain-accessories.html' : row.page;
            const id = row.product_id || row.id;
            const name = row.name || row.product_name || id;
            if (!page || !/^[\w&-]+\.html$/i.test(page) || !id || !name) continue;
            const label = titles[page] || row.page_title || row.category || page;
            const key = page.toLowerCase() + '|' + name.toLowerCase().replace(/\s+/g, ' ').trim();
            const existing = products.get(key);
            const searchText = [name, id, label, row.category].filter(Boolean).join(' ').toLowerCase();
            // Source records with a named group take priority over manifest aliases.
            if (existing && (existing.hasGroup || !row.group)) {
                existing.searchText += ' ' + searchText;
            } else {
                products.set(key, { page, id, name, label, hasGroup: Boolean(row.group), searchText: (existing?.searchText || '') + ' ' + searchText });
            }
        }
        if (!products.size) throw new Error('Catalogue is empty');
    } catch {
        status.textContent = 'The catalogue could not load. ';
        const link = document.createElement('a');
        link.href = 'home.html#product-showcase';
        link.textContent = 'Browse categories';
        status.append(link);
        return;
    }

    const items = Array.from(products.values()).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const sections = Array.from(new Set(items.map(item => item.label))).sort();
    for (const label of sections) category.add(new Option(label, label));

    let matches = [];
    let rendered = 0;
    function showMore() {
        const batch = document.createDocumentFragment();
        const end = Math.min(rendered + pageSize, matches.length);
        for (const product of matches.slice(rendered, end)) {
            const entry = document.createElement('li');
            const link = document.createElement('a');
            const href = new URL(product.page, location.href);
            href.searchParams.set('product', product.id);
            link.href = href;
            link.textContent = product.name;
            const detail = document.createElement('small');
            detail.textContent = product.label;
            link.append(detail);
            entry.append(link);
            batch.append(entry);
        }
        results.append(batch);
        rendered = end;
        more.hidden = rendered >= matches.length;
        status.textContent = matches.length ? `Showing ${rendered} of ${matches.length} results` : 'No matching products.';
    }

    function search() {
        const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        matches = items.filter(item => (!category.value || item.label === category.value) &&
            terms.every(term => item.searchText.includes(term)));
        results.replaceChildren();
        rendered = 0;
        showMore();
    }

    query.addEventListener('input', search);
    category.addEventListener('change', search);
    more.addEventListener('click', showMore);
    search();
})();
