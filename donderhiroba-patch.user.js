// ==UserScript==
// @name         DonderHiroba Translation Patch
// @namespace    http://tampermonkey.net/
// @version      0.5.0
// @description  Translate DonderHiroba
// @homepageURL  https://github.com/Clockwork-Studios/donderhiroba-patch
// @supportURL   https://github.com/Clockwork-Studios/donderhiroba-patch/issues
// @icon         https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/icons/donderhiroba.svg
// @updateURL    https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/donderhiroba-patch.user.js
// @downloadURL  https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/donderhiroba-patch.user.js
// @match        https://donderhiroba.jp/*
// @match        https://taiko.namco-ch.net/*
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @require      https://cdn.jsdelivr.net/npm/json5@2.2.1/dist/index.min.js
// @require      https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/ui/image-buttons.js
// ==/UserScript==

(function () {
    'use strict';

    // Both the original CDN identity and the earlier GitHub identity may
    // be installed. Only run one copy in a document.
    if (document.documentElement.dataset.dhPatchActive) return;
    document.documentElement.dataset.dhPatchActive = '0.5.0';

    if (typeof donderImageButtons !== 'undefined') {
        const imageObserver = donderImageButtons.start(document);
        window.addEventListener('pagehide', event => {
            if (!event.persisted) imageObserver.disconnect();
        });
    }

    const base = 'https://raw.githubusercontent.com/Clockwork-Studios/donderhiroba-patch/main/translations/';
    const dictionaries = ['ui', 'songs', 'rewards', 'artists', 'catalogue', 'media', 'legacy-patterns'];
    const japanese = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

    function fetchJSON(name) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET', url: base + name + '.json5',
                onload: response => {
                    if (response.status < 200 || response.status >= 300) return reject(new Error(name + ': HTTP ' + response.status));
                    try { resolve(JSON5.parse(response.responseText)); }
                    catch (error) { reject(error); }
                },
                onerror: reject
            });
        });
    }

    function escapeRegex(text) { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    function clean(text) { return text.normalize('NFC').trim(); }
    function normalized(text) { return clean(text).normalize('NFKC').replace(/\s+/g, ' '); }

    function makeMap(data) {
        const exact = new Map(), normalizedMap = new Map(), conflicts = new Set();
        for (const [key, value] of Object.entries(data || {})) {
            if (key === 'Placeholder' || typeof value !== 'string') continue;
            exact.set(clean(key), value);
            const n = normalized(key);
            if (normalizedMap.has(n) && normalizedMap.get(n) !== value) conflicts.add(n);
            else normalizedMap.set(n, value);
        }
        for (const n of conflicts) normalizedMap.delete(n);
        return {get: key => exact.get(clean(key)) ?? normalizedMap.get(normalized(key)), exact};
    }

    function getSongNumber(value) {
        try { return new URL(value, location.href).searchParams.get('song_no'); }
        catch { return null; }
    }

    function start(data) {
        const {ui, songs, rewards, artists, catalogue, media} = data;
        const songNames = makeMap(songs), artistNames = makeMap(artists), rewardNames = makeMap(rewards);
        const uiNames = makeMap(ui), mediaNames = makeMap(media);
        const keys = Array.from(uiNames.exact.keys()).filter(key => key.length > 2).sort((a,b) => b.length-a.length);
        const uiPattern = keys.length ? new RegExp(keys.map(escapeRegex).join('|'), 'g') : null;
        const artistKeys = Array.from(artistNames.exact.keys()).filter(key => japanese.test(key)).sort((a,b)=>b.length-a.length);
        const artistPattern = artistKeys.length ? new RegExp(artistKeys.map(escapeRegex).join('|'),'g') : null;
        const rules = {};
        for (const [section, entries] of Object.entries(data['legacy-patterns'] || {})) {
            rules[section] = [];
            for (const [pattern,replacement] of entries) {
                try { rules[section].push([new RegExp(pattern,'g'),replacement]); }
                catch (error) { console.warn('DonderHiroba invalid pattern:',section,pattern); }
            }
        }
        const pagePath = location.pathname;
        const isOfficialSite = location.hostname === 'taiko.namco-ch.net';
        const rewardPage = /\/(?:reward_|mypage_title|history_)/.test(pagePath);
        const songPage = /\/(?:score|rank)_detail\.php$/.test(pagePath);
        const pageSong = songPage ? getSongNumber(location.href) : null;

        function translatedCapture(text) {
            if (typeof text !== 'string') return '';
            return songNames.get(text) ?? rewardNames.get(text) ?? artistNames.get(text) ?? mediaNames.get(text) ?? uiNames.get(text) ?? text;
        }

        function applyRules(text, sections) {
            if (text.length > 3000) return text;
            let result = text;
            for (const section of sections) {
                for (const [pattern,replacement] of rules[section] || []) {
                    result = result.replace(pattern, (match,...args) => {
                        if (!japanese.test(match)) return match;
                        // Last two callback arguments are offset and source.
                        const captures = args.slice(0,-2);
                        return replacement.replace(/\$(\d+)/g, (_,index) =>
                            translatedCapture(captures[Number(index)-1] || ''));
                    });
                }
            }
            return result;
        }

        function replaceQuoted(text) {
            return text.replace(/[「『]([^」』]+)[」』]/g, (whole,name) => {
                const value = translatedCapture(name);
                return value === name ? whole : '“'+value+'”';
            });
        }

        function translateUI(old, options = {}) {
            const key = clean(old);
            if (!key || !japanese.test(key)) return old;
            const direct = (options.reward ? rewardNames.get(key) : undefined) ?? uiNames.get(key);
            if (direct !== undefined) return old.replace(key,() => direct);
            let result = applyRules(key,['first',...(options.reward?['rewards']:[]),'ui']);
            if (options.reward) {
                result = replaceQuoted(result);
                const reward = rewardNames.get(result);
                if (reward !== undefined) result = reward;
            }
            if (options.metadata) {
                result = applyRules(result,['media','songs']);
                result = replaceQuoted(result);
                for (const [name, value] of mediaNames.exact) {
                    if (japanese.test(name)) result = result.replaceAll(name,value);
                }
                if (artistPattern) result = result.replace(artistPattern,name=>artistNames.get(name));
            }
            if (uiPattern) result = result.replace(uiPattern,matched=>uiNames.get(matched) ?? matched);
            // Numeric UI values used by settings selects: preserve native values.
            result = result.replace(/^([０-９0-9．.]+)倍(?:(?:（|\()デフォルト(?:）|\)))?$/,(_,n)=>normalized(n)+'×'+(result.includes('デフォルト')?' (Default)':''));
            return result === key ? old : old.replace(key,()=>result);
        }

        function translateText(node) {
            const parent = node.parentElement;
            if (!parent || parent.closest('script,style,textarea,input,select,[contenteditable],.songNameArea,.songNameTitleScore,.dh-patch-artists,[data-dh-song-title],.userName,.donderName,.playerName')) return;
            const old = node.nodeValue;
            // The official song table stores song titles in direct TH text
            // and media/source/artist metadata in a separate paragraph.
            if (isOfficialSite && parent.matches('table th')) {
                const en = songNames.get(clean(old)); if (en !== undefined) { node.nodeValue=old.replace(clean(old),()=>en); return; }
            }
            const replacement = translateUI(old,{reward:rewardPage, metadata:isOfficialSite && !!parent.closest('table th p')});
            if (replacement !== old) node.nodeValue = replacement;
        }

        function translateSongTitle(element,songId) {
            const record = songId && catalogue[songId];
            const original = clean(element.textContent);
            const englishTitle = record?.englishTitle || songNames.get(original) || applyRules(original,['songs']);
            element.setAttribute('data-dh-song-title','');
            if (englishTitle && original !== englishTitle) {
                // Original Japanese stays searchable and visible on hover.
                if (record?.titleSource === 'legacy-cdn' || record?.titleSource === 'readable-fallback') {
                    element.setAttribute('title',record.title+' (English reading / legacy translation; not verified official)');
                }
                if (element.childElementCount === 0 || Array.from(element.children).every(child=>child.tagName==='BR')) {
                    element.textContent = englishTitle;
                } else {
                    const walker = document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
                    let node;
                    while ((node=walker.nextNode())) {
                        if (clean(node.nodeValue)===original) {node.nodeValue=englishTitle;break;}
                    }
                }
            }
            return record;
        }

        function showArtistCredits(area,record) {
            if (!record?.artists?.length) return;
            const label = record.artists.map(name=>artistNames.get(name) ?? (artistPattern?name.replace(artistPattern,n=>artistNames.get(n)):name)).filter(Boolean).join(' / ');
            if (!label) return;
            const existing=area.querySelector('.dh-patch-artists');
            if (existing) {if(existing.textContent!==label)existing.textContent=label;return;}
            const credits=document.createElement('small');
            credits.className='dh-patch-artists';
            credits.style.cssText='display:block;clear:both;font-size:0.78em;line-height:1.3;opacity:0.85;margin-top:2px;overflow-wrap:anywhere;';
            credits.textContent=label;area.appendChild(credits);
        }

        function translateControls() {
            for (const option of document.querySelectorAll('select option')) {
                const old = option.textContent;
                const value = translateUI(old);
                if (value !== old) {
                    if (!option.hasAttribute('value')) option.setAttribute('value',option.value);
                    option.textContent=value;
                }
            }
            for (const element of document.querySelectorAll('[title],[placeholder],[aria-label],img[alt]')) {
                if (element.matches('[data-dh-song-title]')) continue;
                for (const attr of ['title','placeholder','aria-label','alt']) {
                    const old=element.getAttribute(attr);
                    if (!old) continue;
                    const value=translateUI(old);
                    if (value!==old) element.setAttribute(attr,value);
                }
            }
            for (const button of document.querySelectorAll('input[type=button]:not([name]),input[type=submit]:not([name])')) {
                const value=translateUI(button.value);
                if(value!==button.value)button.value=value;
            }
        }

        function translatePage() {
            document.querySelectorAll('.songNameArea .songName').forEach(element=>{
                const area=element.closest('.songNameArea'), row=area.closest('li');
                const link=row?.querySelector('a[href*="song_no="]');
                const record=translateSongTitle(element,link?getSongNumber(link.href):null);
                if(record && /\/(?:score|rank)_list\.php$/.test(pagePath))showArtistCredits(area,record);
            });
            document.querySelectorAll('.songNameTitleScore h2').forEach(element=>translateSongTitle(element,null));
            if(pageSong){
                const heading=document.querySelector('h2');
                if(heading&&catalogue[pageSong])translateSongTitle(heading,pageSong);
            }
            document.querySelectorAll('.artistName,.songArtist,.song-artist,.artist-name').forEach(element=>{
                const key=clean(element.textContent),name=artistNames.get(key);
                if(name&&name!==key&&element.childElementCount===0)element.textContent=name;
            });
            const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
            let node;while((node=walker.nextNode()))translateText(node);
            translateControls();
            if(!isOfficialSite){
                const pageHeading=document.querySelector('h1')?.textContent?.trim();
                const title=pageHeading&&!japanese.test(pageHeading)&&pageHeading!=='DonderHiroba'?pageHeading+' | DonderHiroba':'DonderHiroba';
                if(document.title!==title)document.title=title;
            }
        }

        translatePage();
        let pending=0;
        const observer=new MutationObserver(()=>{
            if(pending)return;
            pending=requestAnimationFrame(()=>{pending=0;translatePage();});
        });
        observer.observe(document.body,{childList:true,characterData:true,subtree:true});
        window.addEventListener('pagehide',event=>{
            if(event.persisted)return;
            observer.disconnect();if(pending)cancelAnimationFrame(pending);
        },{once:true});
    }
    Promise.all(dictionaries.map(async name=>{
        try{return [name,await fetchJSON(name)];}
        catch(error){console.warn('DonderHiroba translation:',error);return [name,{}];}
    })).then(entries=>start(Object.fromEntries(entries)));
})();
