// ==UserScript==
// @name         DonderHiroba Translation Patch
// @namespace    http://tampermonkey.net/
// @version      0.2.0
// @description  Translate DonderHiroba
// @homepageURL  https://github.com/Clockwork-Studios/donderhiroba-patch
// @supportURL   https://github.com/Clockwork-Studios/donderhiroba-patch/issues
// @updateURL    https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/donderhiroba-patch.user.js
// @downloadURL  https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/donderhiroba-patch.user.js
// @match        https://donderhiroba.jp/*
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @require      https://cdn.jsdelivr.net/npm/json5@2.2.1/dist/index.min.js
// @require      https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/ui/image-buttons.js
// ==/UserScript==

(function () {
    'use strict';

    // Independent of the dictionary fetch: image buttons are immediately available.
    if (typeof donderImageButtons !== 'undefined') {
        const imageObserver = donderImageButtons.start(document);
        window.addEventListener('pagehide', event => {
            if (!event.persisted) imageObserver.disconnect();
        });
    }

    const base = 'https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/translations/';
    const dictionaries = ['ui', 'songs', 'rewards', 'artists', 'catalogue'];

    function fetchJSON(name) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: base + name + '.json5',
                onload: response => {
                    if (response.status < 200 || response.status >= 300) {
                        reject(new Error(name + ': HTTP ' + response.status));
                        return;
                    }
                    try { resolve(JSON5.parse(response.responseText)); }
                    catch (error) { reject(error); }
                },
                onerror: reject
            });
        });
    }

    function escapeRegex(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function clean(text) { return text.normalize('NFC').trim(); }

    function makeMap(data) {
        return new Map(Object.entries(data).filter(([key, value]) =>
            key !== 'Placeholder' && typeof value === 'string').map(([key, value]) => [clean(key), value]));
    }

    function getSongNumber(value) {
        try { return new URL(value, location.href).searchParams.get('song_no'); }
        catch { return null; }
    }

    function start({ui, songs, rewards, artists, catalogue}) {
        const songNames = makeMap(songs);
        const artistNames = makeMap(artists);
        const rewardNames = makeMap(rewards);
        const uiNames = makeMap(ui);
        const keys = Array.from(uiNames.keys()).filter(key => key.length > 2).sort((a, b) => b.length - a.length);
        const uiPattern = keys.length ? new RegExp(keys.map(escapeRegex).join('|'), 'g') : null;
        const pagePath = location.pathname;
        const songPage = /\/(?:score|rank)_detail\.php$/.test(pagePath);
        const pageSong = songPage ? getSongNumber(location.href) : null;

        function translateText(node) {
            const parent = node.parentElement;
            if (!parent || parent.closest('script,style,textarea,input,select,[contenteditable],.songNameArea,.dh-patch-artists,[data-dh-song-title]')) return;
            const old = node.nodeValue;
            const key = clean(old);
            if (!key) return;
            // Exact matching only for reward names; song titles/artist names are
            // translated in dedicated catalogue elements, never in user names or
            // arbitrary UI text.
            const replacement = rewardNames.has(key) && parent.closest('[class*="reward"]')
                ? old.replace(key, rewardNames.get(key))
                : uiNames.has(key) ? old.replace(key, uiNames.get(key))
                    : uiPattern ? old.replace(uiPattern, matched => uiNames.get(matched)) : old;
            if (replacement !== old) node.nodeValue = replacement;
        }

        function translateSongTitle(element, songId) {
            const record = songId && catalogue[songId];
            const original = clean(element.textContent);
            const englishTitle = record?.englishTitle || songNames.get(original);
            element.setAttribute('data-dh-song-title', '');
            if (englishTitle && original !== englishTitle) {
                // Preserve nested link/icon markup, if the site adds it.
                if (element.childElementCount === 0 || Array.from(element.children).every(child => child.tagName === 'BR')) {
                    element.textContent = englishTitle;
                } else {
                    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
                    let node;
                    while ((node = walker.nextNode())) {
                        if (clean(node.nodeValue) === original) {
                            node.nodeValue = englishTitle;
                            break;
                        }
                    }
                }
            }
            return record;
        }

        function showArtistCredits(area, record) {
            if (!record?.artists?.length) return;
            const names = record.artists.map(name => artistNames.get(clean(name)) || name).filter(Boolean);
            if (!names.length) return;
            const label = names.join(' / ');
            const existing = area.querySelector('.dh-patch-artists');
            if (existing) {
                if (existing.textContent !== label) existing.textContent = label;
                return;
            }
            const credits = document.createElement('small');
            credits.className = 'dh-patch-artists';
            credits.style.cssText = 'display:block;clear:both;font-size:0.78em;line-height:1.3;opacity:0.85;margin-top:2px;overflow-wrap:anywhere;';
            credits.textContent = label;
            area.appendChild(credits);
        }

        function translatePage() {
            document.querySelectorAll('.songNameArea .songName').forEach(element => {
                const area = element.closest('.songNameArea');
                const row = area.closest('li');
                const link = row?.querySelector('a[href*="song_no="]');
                const record = translateSongTitle(element, link ? getSongNumber(link.href) : null);
                if (record && /\/(?:score|rank)_list\.php$/.test(pagePath)) showArtistCredits(area, record);
            });
            if (pageSong) {
                const heading = document.querySelector('h2');
                if (heading && catalogue[pageSong]) translateSongTitle(heading, pageSong);
            }
            document.querySelectorAll('.artistName,.songArtist,.song-artist,.artist-name').forEach(element => {
                const key = clean(element.textContent);
                if (artistNames.has(key) && element.childElementCount === 0) element.textContent = artistNames.get(key);
            });
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) translateText(node);
        }

        translatePage();
        let pending = 0;
        const observer = new MutationObserver(() => {
            if (pending) return;
            pending = requestAnimationFrame(() => {
                pending = 0;
                translatePage();
            });
        });
        observer.observe(document.body, {childList:true, characterData:true, subtree:true});
        window.addEventListener('pagehide', event => {
            if (event.persisted) return; // BFCache restores the same page.
            observer.disconnect();
            if (pending) cancelAnimationFrame(pending);
        }, {once:true});
    }

    Promise.all(dictionaries.map(async name => {
        try { return [name, await fetchJSON(name)]; }
        catch (error) { console.warn('DonderHiroba translation:', error); return [name, {}]; }
    })).then(entries => start(Object.fromEntries(entries)));
})();
