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
function mount(html, pathname = 'score_list.php', origin = 'https://donderhiroba.jp/') {
    const dom = new JSDOM(html, {url:origin + pathname, runScripts:'outside-only', pretendToBeVisual:true});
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
        assert.equal(cards[1].querySelector('.songName').textContent,'Yooi! Star to! Tobidasu School');
        assert.match(cards[1].querySelector('.songName').title,/not verified official/);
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
        assert.equal(doc.title,'Score Details | DonderHiroba');
        assert.equal(doc.querySelector('h2').textContent,'ZETSUBOU ENO TOCCATA');
        assert.equal(doc.querySelector('p').textContent,'絶望へのトッカータ');
    } finally { dom.window.dispatchEvent(new dom.window.Event('pagehide')); dom.window.close(); }
});

test('translates browser title, settings option labels and dynamically numbered UI without changing values', async () => {
    const dom = mount('<title>ドンだーひろば</title><h1>その他設定・編集</h1><a title="フレンド一覧" href="/friend_list.php">フレンド一覧</a><select><option>設定しない（デフォルト）</option><option value="ja">日本</option><option value="easy">かんたん</option></select><p>あと5件挑戦状を送れるドン！</p><p>カード登録 (3枚登録中)</p>', 'mypage_other_setting.php');
    try { await settle(); const doc=dom.window.document;
        assert.equal(doc.title,'Other Settings | DonderHiroba');
        assert.equal(doc.querySelector('select').options[0].textContent,'None (Default)');
        assert.equal(doc.querySelector('select').options[0].value,'設定しない（デフォルト）');
        assert.equal(doc.querySelector('select').options[1].value,'ja');
        assert.equal(doc.querySelector('select').options[2].textContent,'Easy');
        assert.equal(doc.querySelector('a').title,'Friends');
        assert.equal(doc.querySelector('p').textContent,'You can send 5 more challenges!');
        assert.equal(doc.querySelectorAll('p')[1].textContent,'Card Registration (3 registered)');
    } finally { dom.window.dispatchEvent(new dom.window.Event('pagehide')); dom.window.close(); }
});
test('translates title on played-song history and hidden reward song without flattening UI', async () => {
    const dom = mount('<h1>ごほうび一覧</h1><div class="songNameTitleScore"><h2>東京テディベア</h2></div><p>隠し曲「絶望へのトッカータ」</p><p>通算 30プレイ</p>', 'reward_song.php');
    try { await settle(); const doc=dom.window.document;
        assert.equal(doc.querySelector('h2').textContent,'Tokyo Teddy Bear');
        assert.equal(doc.querySelector('p').textContent,'Hidden song: “ZETSUBOU ENO TOCCATA”');
        assert.equal(doc.querySelectorAll('p')[1].textContent,'30 Total Plays');
    } finally { dom.window.dispatchEvent(new dom.window.Event('pagehide')); dom.window.close(); }
});
test('both installers preserve identities and use identical core', () => {
    const canonical=fs.readFileSync(path.join(root,'donderhiroba-patch.user.js'),'utf8');
    const legacy=fs.readFileSync(path.join(root,'donderhiroba.user.js'),'utf8');
    assert.match(canonical,/^\/\/ @name\s+DonderHiroba Translation Patch$/m);
    assert.match(legacy,/^\/\/ @name\s+DonderHiroba Patch$/m);
    assert.match(legacy,/^\/\/ @namespace\s+https:\/\/clockworkstudios.net\/$/m);
    assert.match(legacy,/^\/\/ @version\s+0\.5\.0$/m);
    assert.equal(canonical.split('// ==/UserScript==')[1],legacy.split('// ==/UserScript==')[1]);
});

test('official song-list table translates title and source without destroying child markup', async () => {
    const dom=mount('<table><tr><th>東京テディベア<p>映画「君の名は。」より</p></th></tr></table>','taiko/en/songlist/game.php','https://taiko.namco-ch.net/');
    try {await settle();const doc=dom.window.document;
        assert.match(doc.querySelector('th').textContent,/Tokyo Teddy Bear/);
        assert.match(doc.querySelector('th p').textContent,/From the movie.*Your Name\./);
        assert.ok(doc.querySelector('th p'));
    }finally{dom.window.dispatchEvent(new dom.window.Event('pagehide'));dom.window.close();}
});
