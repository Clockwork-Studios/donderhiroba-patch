const assert = require('node:assert/strict');
const { lookup, translateImage, scan, start } = require('../ui/image-buttons.js');
const baseURI = 'https://donderhiroba.jp/score_list.php';
const path = name => '/image/sp/640/' + name + '_640.png';
const dimensions = {
    menu_01: [86, 30],
    obi_mine: [640, 48], obi_friend: [640, 48], obi_other: [640, 48],
    ranking_all_back: [264, 88],
    score_name_good: [30, 40], score_name_ok: [32, 40], score_name_ng: [58, 40],
    score_name_combo: [130, 40], score_name_pound: [96, 40], score_name_stage: [130, 40],
    score_name_clear: [126, 40], score_name_full_combo: [126, 40], score_name_dondaful_combo: [168, 40]
};
for (const genre of ['jpop', 'kids', 'anime', 'vocaloid', 'game', 'variety', 'classic', 'namco']) {
    for (const state of ['on', 'off']) dimensions[`genre_tab_new_${genre}_${state}`] = [280, 52];
}
for (const [name, [width, height]] of Object.entries(dimensions)) {
    const asset = lookup(path(name), baseURI);
    assert.ok(asset, name);
    assert.equal(asset.width, width);
    assert.equal(asset.height, height);
    const svg = decodeURIComponent(asset.uri.split(',')[1]);
    assert.ok(svg.includes(`width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`));
    assert.ok(svg.includes(asset.english === 'Top' ? 'TOP' : asset.english));
    assert.ok(!/[\u3040-\u30ff\u4e00-\u9faf]/.test(svg));
}
assert.equal(Object.keys(dimensions).length, 30);
const header = lookup(path('top_16'),baseURI);
assert.equal(header.width,640);assert.equal(header.height,146);
const png=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../ui/images/top_16_640.png'));
assert.equal(png.readUInt32BE(16),640);assert.equal(png.readUInt32BE(20),146);
assert.equal(lookup('https://example.com' + path('menu_01')), undefined);
assert.equal(lookup(path('btn_g_02')), undefined);
assert.equal(lookup(path('level_icon_1')), undefined);
assert.equal(lookup(path('menu_02')), undefined);

// Fake DOM element tests verify stylesheet overrides and original src
// retention through active/inactive state changes.
const attrs = new Map([['src', path('genre_tab_new_jpop_on')], ['alt', 'ポップス']]);
let css = ['existing', 'important'];
const img = {
    baseURI,
    style: {
        getPropertyValue: () => css[0],
        getPropertyPriority: () => css[1],
        setProperty: (name, value, priority) => { assert.equal(name, 'content'); css = [value, priority]; },
        removeProperty: () => { css = ['', '']; }
    },
    getAttribute: name => attrs.get(name) ?? null,
    setAttribute: (name, value) => attrs.set(name, value),
    removeAttribute: name => attrs.delete(name),
    matches: () => true, querySelectorAll: () => []
};
assert.equal(translateImage(img), true);
assert.equal(attrs.get('src'), path('genre_tab_new_jpop_on'));
assert.equal(attrs.get('alt'), 'Pops');
const activeCss = css[0];
let callback;
global.MutationObserver = class {
    constructor(fn) { callback = fn; }
    observe(root, options) { assert.deepEqual(options.attributeFilter, ['src']); }
};
start(img);
attrs.set('src', path('genre_tab_new_jpop_off'));
callback([{ type: 'attributes', target: img }]);
assert.notEqual(css[0], activeCss);
assert.equal(attrs.get('src'), path('genre_tab_new_jpop_off'));
attrs.set('src', path('menu_02')); // an icon-only asset: restore original style
callback([{ type: 'attributes', target: img }]);
assert.deepEqual(css, ['existing', 'important']);
assert.equal(attrs.get('alt'), 'ポップス');
scan({ querySelectorAll: () => [] });

console.log('30 same-size SVG replacements; source-state changes and restoration passed.');
