/* Same-size English SVG replacements for DonderHiroba's Japanese UI artwork.
 * Keep the original src (the site's genre toggles and hover handlers depend on it).
 * No network requests, and no changes to links, IDs, event handlers or dimensions.
 */
const donderImageButtons = (() => {
    'use strict';

    const assets = new Map();
    const esc = value => String(value).replace(/[&<>"']/g, char =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);
    const font = 'Arial Rounded MT Bold,Arial Black,Arial,sans-serif';
    const svg = (width, height, body) =>
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
    const label = (text, x, y, size, fill, stroke = 'none', strokeWidth = 0, fit = 0) =>
        `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${font}" font-weight="900" font-size="${size}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" paint-order="stroke fill"${fit ? ` textLength="${fit}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(text)}</text>`;
    const linear = (id, top, bottom) =>
        `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>`;

    const add = (name, english, width, height, body) => {
        assets.set(`${name}_640.png`, {
            english, width, height,
            uri: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(width, height, body))
        });
    };

    // Genre tabs have a distinctive pill silhouette, white active outline and
    // dark category-specific lettering in their inactive state.
    const genres = [
        ['jpop', 'Pops', '#3bbaca', '#00555e', 100],
        ['kids', 'Kids', '#ffbf00', '#a63400', 91],
        ['anime', 'Anime', '#ff8dd4', '#a11863', 119],
        ['vocaloid', 'VOCALOID Songs', '#c9cddd', '#28364b', 229],
        ['game', 'Game Music', '#d08be5', '#4d1b72', 204],
        ['variety', 'Variety', '#23c83c', '#105624', 141],
        ['classic', 'Classical', '#c7bd00', '#5c4024', 170],
        ['namco', 'NAMCO Original', '#ff742f', '#a52900', 236]
    ];
    for (const [key, text, bg, dark, width] of genres) {
        for (const active of [true, false]) {
            const state = active ? 'on' : 'off';
            const pill = active
                ? `<rect x="1.5" y="1.5" width="277" height="49" rx="24.5" fill="${bg}" stroke="white" stroke-width="3"/>`
                : `<rect width="280" height="52" rx="26" fill="${bg}"/>`;
            add(`genre_tab_new_${key}_${state}`, text, 280, 52,
                pill + label(text, 140, 26, 31, active ? '#fff' : dark,
                    active ? dark : 'none', active ? 7 : 0, width));
        }
    }

    // Score headings use heavy outlines. Narrow Good/OK/Bad labels are
    // deliberately letter-fitted, not resized, to preserve the score grid.
    const score = (key, english, width, top, bottom, fontSize = 28, fit = width - 8) =>
        add('score_name_' + key, english, width, 40,
            linear('ink', top, bottom) + label(english, width / 2, 20, fontSize, 'url(#ink)', '#080808', 5, fit));
    score('good', 'GOOD', 30, '#fff600', '#ff7d00', 19, 25);
    score('ok', 'OK', 32, '#ffffff', '#ffffff', 25, 23);
    score('ng', 'BAD', 58, '#676fff', '#10c5ec', 28, 48);
    score('combo', 'Max Combo', 130, '#ff4f10', '#ffe100', 28, 119);
    score('pound', 'Drumroll', 96, '#fff208', '#ffbb00', 24, 86);
    score('stage', 'Plays', 130, '#ffff8b', '#ffff8b', 28, 98);
    score('clear', 'Clears', 126, '#ff8878', '#ff8878', 28, 105);
    score('full_combo', 'Full Combo', 126, '#ffdf00', '#e89e00', 26, 115);
    add('score_name_dondaful_combo', 'Donderful Combo', 168, 40,
        '<defs><linearGradient id="rainbow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f58cc7"/><stop offset=".34" stop-color="#ffef81"/><stop offset=".68" stop-color="#9eecec"/><stop offset="1" stop-color="#80a8ff"/></linearGradient></defs>' +
        '<rect x="3" y="3" width="162" height="34" fill="#000" stroke="#fff" stroke-width="2"/>' +
        label('Donderful Combo', 84, 19, 23, 'url(#rainbow)', 'none', 0, 151));

    add('menu_01', 'Top', 86, 30,
        linear('menu', '#f59b11', '#8c2500') +
        '<path d="M2 8L8 2H78L84 8V28H2Z" fill="url(#menu)" stroke="#9e2700" stroke-width="2"/>' +
        '<path d="M4 8L9 4H77L82 8" fill="none" stroke="#ffe7a0" stroke-width="1"/>' +
        label('TOP', 32, 15, 19, '#fff', 'none', 0, 40) +
        '<path d="M61 20L70 10L79 20" fill="none" stroke="#fff" stroke-width="2.5"/>');

    // Menu section banners have a repeated geometric pattern and outlined
    // white type. The artwork is recreated at the original 640x48 dimensions.
    for (const [key, text, bg, ink, highlight, outline, fit] of [
        ['mine', 'My Menu', '#f34616', '#b82700', '#ffae75', '#9f0700', 151],
        ['friend', 'Friend Menu', '#85d0db', '#397f94', '#c6eff3', '#084f9e', 190],
        ['other', 'Other Menu', '#7623a9', '#3a125d', '#d994ea', '#46087b', 180]
    ]) {
        add('obi_' + key, text, 640, 48,
            `<defs><pattern id="diamonds" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="${bg}"/><path d="M24 2L46 24L24 46L2 24Z M24 10L38 24L24 38L10 24Z M0 17L7 24L0 31M48 17L41 24L48 31" fill="none" stroke="${ink}" stroke-width="3"/><path d="M24 5L43 24L24 43L5 24Z" fill="none" stroke="${highlight}" stroke-width="1.1"/></pattern></defs><rect width="640" height="48" fill="url(#diamonds)"/><path d="M0 1H640M0 47H640" stroke="${highlight}" stroke-width="2"/>` +
            label(text, 320, 23, 33, '#fff', '#000', 10, fit) +
            label(text, 320, 23, 33, '#fff', outline, 6, fit));
    }

    // Ranking tile: retaining its unused lower half is important; the site
    // overlays the numerical rank there.
    add('ranking_all_back', 'National Ranking', 264, 88,
        linear('card', '#ffffff', '#b5eef5') +
        '<rect x="5" y="7" width="256" height="78" rx="13" fill="#a66c20"/>' +
        '<rect x="2" y="2" width="254" height="79" rx="12" fill="url(#card)" stroke="#21a8dc" stroke-width="3"/>' +
        label('National Ranking', 112, 29, 25, '#9ee9f3', '#222', 5, 188));

    // Preserve the artwork already authored for the original CDN patch.
    assets.set('top_16_640.png', {
        english: 'DonderHiroba (Translated)', width: 640, height: 146,
        uri: 'https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/ui/images/top_16_640.png'
    });

    const originalStyles = new WeakMap();
    function lookup(src, base = 'https://donderhiroba.jp/') {
        try {
            const url = new URL(src, base);
            // Match only assets from the service's 640px UI directory.
            if (url.hostname !== 'donderhiroba.jp') return undefined;
            const match = /^\/image\/sp\/640\/([^/]+)$/.exec(url.pathname);
            return match && assets.get(match[1]);
        } catch {
            return undefined;
        }
    }
    function translateImage(img) {
        const asset = lookup(img.getAttribute('src'), img.baseURI);
        let original = originalStyles.get(img);
        if (!asset) {
            if (original) {
                if (original.content) img.style.setProperty('content', original.content, original.priority);
                else img.style.removeProperty('content');
                if (original.alt === null) img.removeAttribute('alt');
                else img.setAttribute('alt', original.alt);
                originalStyles.delete(img);
            }
            return false;
        }
        if (!original) {
            original = {
                content: img.style.getPropertyValue('content'),
                priority: img.style.getPropertyPriority('content'),
                alt: img.getAttribute('alt')
            };
            originalStyles.set(img, original);
        }
        img.style.setProperty('content', `url("${asset.uri}")`, 'important');
        if (img.getAttribute('alt') !== asset.english) img.setAttribute('alt', asset.english);
        return true;
    }
    function scan(root) {
        if (root.matches?.('img[src]')) translateImage(root);
        root.querySelectorAll?.('img[src]').forEach(translateImage);
    }
    function start(root = document) {
        scan(root);
        const observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === 'attributes') translateImage(record.target);
                else for (const node of record.addedNodes) scan(node);
            }
        });
        observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
        return observer;
    }
    return { start, scan, lookup, translateImage };
})();

// Node-side tests only; harmless in userscript context.
if (typeof module !== 'undefined' && module.exports) module.exports = donderImageButtons;
