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
    local='.sourceSwitch [data-source=local]'
    online='.sourceSwitch [data-source=online]'
    def tab_count(tab):
        return int(t.inner_text(tab+' small'))
    assert t.get_attribute(local,'aria-pressed')=='true'
    assert tab_count(local)==46 and tab_count(online)==63
    assert t.locator('#gallery button').count()==46
    assert not any('/ref-' in r for r in requests)
    assert t.locator('#gallery button[data-id^=ref-]').count()==0
    t.locator('.library').scroll_into_view_if_needed()
    t.evaluate('document.querySelector(".library").scrollIntoView()')
    t.screenshot(path='/tmp/local-tabs.png')
    search=t.locator('#librarySearch')
    visible=t.locator('#gallery button:visible')
    def query(value):
        before=visible.all_inner_texts()
        search.fill(value)
        assert visible.all_inner_texts()==before
        t.tap('#searchButton')
        return visible.all_inner_texts()
    search.fill("17")
    assert visible.count()==46
    search.press("Enter")
    assert visible.count()==1 and visible.first.get_attribute('data-id')=='fdi17'
    search.fill("牙龈")
    t.tap(online)
    assert search.input_value()=="牙龈" and tab_count(local)==1
    t.tap(local)
    t.tap("#searchButton")
    assert visible.count()==3
    t.tap("#libraryTools .clearFilters")
    for q in ['上颌中切牙','左上颌中切牙','１１','21','FDI 21','maxillary central incisor','门牙','磨牙','犬牙']:
        count=len(query(q))
        print(q,count)
        assert count and (q not in ['左上颌中切牙','１１','21','FDI 21','61'] or count==1)
    assert len(query('上颌中切牙'))==2
    t.select_option('[data-field=side]','左侧')
    assert visible.count()==1 and visible.first.get_attribute('data-id')=='fdi21'
    t.locator('.library').screenshot(path='/tmp/library.png')
    visible.first.tap()
    loaded()
    t.tap('#lessonDetails summary')
    assert all(word in t.inner_text('#explanation') for word in ['FMA55682','牙髓','牙釉质'])
    assert not t.is_visible('#cut') and t.is_visible('#surfaceColor')
    t.tap('#opposite')
    loaded()
    assert '右中切牙' in t.inner_text('h1')
    t.tap('#related button:text("看剖面")')
    loaded()
    assert t.is_visible('#cut') and '分层示意' in t.inner_text('#origin')
    t.tap('#related button:text("看外形")')
    loaded()
    assert '11' in t.inner_text('#origin')
    t.tap('#libraryTools .clearFilters')
    assert not query('不存在')
    t.tap('.library .noModels button')
    t.tap('#types button:text-is("可分层")')
    assert visible.count()==28
    t.tap('#types button:text-is("全部")')
    assert visible.count()==46
    for topic, size in [('恒牙',28),('切牙',8),('尖牙',4),('前磨牙',8),('磨牙',8),('全牙列',3),('分区观察',6),('咬合关系',3),('牙龈',3),('颌骨',3)]:
        t.tap(f'#types button:text-is("{topic}")')
        assert visible.count()==size,(topic,visible.count())
    t.tap('#types button:text-is("全部")')
    for code in ['16','17','26','27']:
        t.tap(f'[data-id=fdi{code}]')
        loaded()
        t.tap('#related button:text("看剖面")')
        loaded()
        assert code in t.inner_text('#origin') and t.is_checked('#cut')
        assert '腭根' in t.inner_text('#lesson') and t.locator('#layers button').count()==4
        t.screenshot(path='/tmp/cut'+code+'.png')
        t.tap('#related button:text("看外形")')
        loaded()
        assert 'FDI '+code in t.inner_text('#origin')
    print('All four upper molars passed')
    for key in ['bothArchGum','lowerArchBone','frontArchPair','upperArchLeft','bothArches']:
        t.tap(f'[data-id={key}]')
        loaded()
        assert t.is_visible('#supportPicker')==key.endswith(('Gum','Bone'))
        t.screenshot(path='/tmp/'+key+'.png')
        t.tap('#related button:text("看剖面")')
        assert t.is_visible('#sectionTools')
        first=t.locator('#scene canvas').screenshot()
        t.fill('#depthPlane','65')
        assert t.locator('#scene canvas').screenshot()!=first
        t.tap('#related button:text("看外形")')
        assert not t.is_visible('#sectionTools')
    t.select_option('#partChoice','fdi17')
    loaded()
    assert '17' in t.inner_text('#origin') and t.is_checked('#cut')
    print("Jaw, gingiva, arch section and tooth selection passed")
    t.tap('#libraryTools .clearFilters')
    t.select_option('[data-field=kind]','磨牙')
    assert all('前磨牙' not in s for s in visible.all_inner_texts())
    t.select_option('[data-field=kind]','牙列')
    assert visible.count()==18
    t.tap('[data-id=bothArches]')
    loaded()
    assert '牙弓' in t.inner_text('#lesson')
    t.tap('#libraryTools .clearFilters')
    assert not query('tmj') and tab_count(online)==6
    t.tap('.library .noModels button')
    assert t.get_attribute(online,'aria-pressed')=='true'
    assert search.input_value()=='tmj' and visible.count()==6
    t.tap('#libraryTools .clearFilters')
    assert visible.count()==63
    assert set(visible.evaluate_all('items=>items.map(e=>e.dataset.id)'))=={'ref-'+r['uid'] for r in json.loads(Path('references.json').read_text())}
    t.evaluate('document.querySelector(".library").scrollIntoView()')
    t.screenshot(path='/tmp/online-tabs.png')
    for q in ['智齿','tmj','颞下颌关节','乳牙','根管','61','FDI 41']:
        assert len(query(q))>0
    assert len(query('21'))==2 and tab_count(local)==1
    t.select_option('[data-field=side]','左侧')
    t.tap(local)
    assert search.input_value()=='21' and visible.count()==1
    assert t.input_value('[data-field=side]')=='左侧'
    t.tap(online)
    assert visible.count()==2 and search.input_value()=='21'
    t.select_option('[data-field=side]','')
    t.tap('#types button:text-is("髓腔与根管")')
    assert visible.count()==1
    assert not any('sketchfab.com/' in r for r in requests)
    t.route('https://sketchfab.com/**',lambda route:route.fulfill(status=200,body='embed'))
    visible.first.tap()
    t.wait_for_selector('iframe')
    assert '99a7eaceeb9448488901b2fb2af3a0c7' in t.get_attribute('iframe','src')
    t.tap('#close')
    assert search.input_value()=='21' and visible.count()==1
    t.tap('#libraryTools .clearFilters')
    assert len(query("智齿"))==4
    assert len(query("tmj"))==6
    visible.first.tap()
    assert '关节盘' in t.inner_text('#onlineView')
    t.tap('#close')
    t.set_viewport_size(dict(width=320,height=640))
    loaded()
    t.tap('#libraryTools .clearFilters')
    loaded()
    t.set_viewport_size(dict(width=1440,height=940))
    t.tap(local)
    loaded()
    t.evaluate('document.querySelector(".library").scrollIntoView()')
    t.screenshot(path='/tmp/desktop-tabs.png')
    for route, expected in [('#references',63),('#library',46)]:
        t.goto(url+route, wait_until='domcontentloaded')
        t.wait_for_function('n=>document.querySelectorAll("#gallery button").length===n',arg=expected)
        loaded()
    print("Catalog test passed")
    b.close()
