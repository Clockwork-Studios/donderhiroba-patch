const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');

const root = path.resolve(__dirname, '..');
const data = name => JSON.parse(fs.readFileSync(path.join(root, 'translations', name + '.json5'), 'utf8'));
const script = fs.readFileSync(path.join(root, 'ui/image-buttons.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'donderhiroba-patch.user.js'), 'utf8');

function row(id, title) {
    return '<li><div class="songNameArea"><span class="songName">' + title +
        '</span></div><div class="buttonArea"><a href="score_detail.php?song_no=' + id + '&level=1&genre=4"><img src="icon.png"></a></div></li>';
}
function mount(html, pathname = 'score_list.php') {
    const dom = new JSDOM(html, {url:'https://donderhiroba.jp/' + pathname, runScripts:'outside-only', pretendToBeVisual:true});
    const {window} = dom;
    window.JSON5 = JSON;
    window.GM_xmlhttpRequest = ({url,onload}) => {
        const name = url.split('/').pop().replace('.json5','');
        onload({status:200,responseText:JSON.stringify(data(name))});
    };
    window.eval(script);
    return dom;
}
const settle = () => new Promise(r => setTimeout(r, 80));

test('catalogue is indexed by unique song IDs and all names are nonempty', () => {
    const catalogue = data('catalogue');
    assert.equal(Object.keys(catalogue).length, 1134);
    for (const [id, entry] of Object.entries(catalogue)) {
        assert.match(id, /^\d+$/);
        assert.ok(entry.title.trim());
        assert.ok(Array.isArray(entry.artists));
        assert.ok(entry.artists.every(a => typeof a === 'string' && a.trim()));
        if (entry.englishTitle) assert.ok(entry.titleSource);
    }
    assert.ok(Object.keys(data('songs')).length > 700);
    assert.ok(Object.keys(data('artists')).length > 250);
});

test('translates a song by ID, preserves markup and adds localised credits once', async () => {
    const dom = mount('<ul>' + row('1511','シャニムニ花火') + row('1548','よ～い！スターと！トビダスクール') + '</ul><a id="nav" href="/"><img src="image/sp/640/menu_01_640.png">マイページ</a><p id="profile">初音ミク</p>');
    try {
        await settle();
        const doc = dom.window.document;
        const cards = doc.querySelectorAll('.songNameArea');
        assert.equal(cards[0].querySelector('.songName').textContent,'Shanimuni Hanabi');
        assert.match(cards[0].querySelector('.dh-patch-artists').textContent,/PinocchioP.*Hatsune Miku/);
        assert.equal(cards[1].querySelector('.songName').textContent,'よ～い！スターと！トビダスクール');
        assert.equal(doc.querySelector('#nav').textContent,'My Page');
        assert.ok(doc.querySelector('#nav img'));
        assert.equal(doc.querySelector('#nav img').getAttribute('alt'),'Top');
        assert.equal(doc.querySelector('#nav img').getAttribute('src'),'image/sp/640/menu_01_640.png');
        assert.equal(doc.querySelector('#profile').textContent,'初音ミク');
        doc.querySelector('ul').insertAdjacentHTML('beforeend',row('605','東京テディベア'));
        await settle();
        assert.equal(doc.querySelector('li:last-child .songName').textContent,'Tokyo Teddy Bear');
        assert.equal(doc.querySelectorAll('.dh-patch-artists').length,3);
        await settle();
        assert.equal(doc.querySelectorAll('.dh-patch-artists').length,3);
    } finally { dom.window.dispatchEvent(new dom.window.Event('pagehide')); dom.window.close(); }
});

test('translates score detail title without modifying unrelated text', async () => {
    const dom = mount('<h1>スコア詳細</h1><h2>絶望へのトッカータ</h2><p>絶望へのトッカータ</p>', 'score_detail.php?song_no=674&level=1');
    try {
        await settle();
        const doc = dom.window.document;
        assert.equal(doc.querySelector('h1').textContent,'Score Details');
        assert.equal(doc.querySelector('h2').textContent,'ZETSUBOU ENO TOCCATA');
        assert.equal(doc.querySelector('p').textContent,'絶望へのトッカータ');
    } finally { dom.window.dispatchEvent(new dom.window.Event('pagehide')); dom.window.close(); }
});
