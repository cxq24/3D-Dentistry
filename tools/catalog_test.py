"""Mobile search, provenance, model switching and opt-in official embeds."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys,shutil
url=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4222/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    t=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
    errors=[];requests=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('request',lambda r:requests.append(r.url))
    t.on("console",lambda m:print(m.text[:200]) if m.type=="error" else None)
    t.goto(url,wait_until="domcontentloaded")
    def loaded():
        t.wait_for_selector('#status[hidden]',state='attached',timeout=40000)
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
    loaded()
    assert t.locator('#gallery button').count()==43
    search=t.locator('#librarySearch')
    visible=t.locator('#gallery button:visible')
    def query(value):
        search.fill(value)
        return visible.all_inner_texts()
    for q in ['上颌中切牙','左上颌中切牙','１１','21','FDI 21','maxillary central incisor','门牙','磨牙','智齿']:
        print(q,len(query(q)))
    assert len(query('上颌中切牙'))==3
    t.select_option('#libraryTools select[data-field=group]','数据库外形')
    t.select_option('#libraryTools select[data-field=side]','左侧')
    assert visible.count()==1
    assert visible.first.get_attribute('data-id')=='fdi21'
    t.locator('.library').screenshot(path='/tmp/library.png')
    visible.first.tap()
    loaded()
    t.wait_for_timeout(600)
    t.screenshot(path='/tmp/atlas21.png')
    assert 'FMA55682' in t.inner_text('#atlasDetail')
    assert not t.is_visible('#cut') and t.is_visible('#surfaceColor')
    t.tap('#crown')
    t.tap('#reset')
    t.tap('#related button:text("对侧牙")')
    loaded()
    assert '右中切牙' in t.inner_text('h1')
    t.tap('#related button:text("分层示意")')
    loaded()
    assert t.is_visible('#cut') and '分层示意' in t.inner_text('#origin')
    t.tap('#libraryTools .clearFilters')
    assert len(query('不存在'))==0
    t.tap('.library .noModels button')
    t.tap('#types button:text-is("磨牙")')
    assert all('前磨牙' not in s for s in visible.all_inner_texts())
    t.tap('#types button:text-is("牙列")')
    assert visible.count()==3
    t.tap('[data-id=bothArches]')
    loaded()
    t.wait_for_timeout(600)
    t.screenshot(path='/tmp/arches.png')
    t.tap('#extra')
    refs=t.locator('#refGrid button:visible')
    assert refs.count()==len(json.loads(Path('references.json').read_text()))
    t.screenshot(path='/tmp/refs-new.png')
    t.fill('#refSearch','21')
    t.select_option('#refTools select[data-field=group]','髓腔与根管')
    assert refs.count()==1 and '中切牙' in refs.first.inner_text()
    assert not any('sketchfab.com/' in r for r in requests)
    t.route('https://sketchfab.com/**',lambda route:route.fulfill(status=200,body='embed'))
    refs.first.tap()
    t.wait_for_selector('iframe')
    assert '99a7eaceeb9448488901b2fb2af3a0c7' in t.get_attribute('iframe','src')
    t.tap('#back')
    assert t.input_value('#refSearch')=='21' and refs.count()==1
    t.tap('#refTools .clearFilters')
    for q in ['智齿','tmj','颞下颌关节','乳牙','根管','上颌中切牙','犬牙','61']:
        t.fill('#refSearch',q)
        print(q,refs.count())
        assert refs.count()>0
    t.tap('#close')
    t.tap('#libraryTools .clearFilters')
    assert not query("智齿")
    t.tap('#libraryTools .crossLibrary')
    assert t.input_value('#refSearch')=='智齿' and refs.count()==4
    t.fill('#refSearch','FDI 21')
    t.tap('#refTools .crossLibrary')
    assert t.input_value('#librarySearch')=='FDI 21' and visible.count()==2
    assert not errors,errors
    print("Catalog test passed")
    b.close()
