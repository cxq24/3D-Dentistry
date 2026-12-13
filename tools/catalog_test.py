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
    assert t.locator('#gallery button').count()==60
    search=t.locator('#librarySearch')
    visible=t.locator('#gallery button:visible')
    def query(value):
        search.fill(value)
        return visible.all_inner_texts()
    for q in ['上颌中切牙','左上颌中切牙','１１','21','FDI 21','maxillary central incisor','门牙','磨牙','智齿','tmj','颞下颌关节','乳牙','根管','犬牙','61']:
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
    t.select_option('[data-field=access]','可分层')
    assert visible.count()==24
    t.select_option('[data-field=access]','本地模型')
    assert visible.count()==31
    t.tap('[data-id=fdi16]')
    loaded()
    assert not t.is_visible('#related button:text("看剖面")')
    t.tap('#libraryTools .clearFilters')
    t.select_option('[data-field=kind]','磨牙')
    assert all('前磨牙' not in s for s in visible.all_inner_texts())
    t.select_option('[data-field=kind]','牙列')
    assert visible.count()==3
    t.tap('[data-id=bothArches]')
    loaded()
    assert '牙弓' in t.inner_text('#lesson')
    t.tap('#libraryTools .clearFilters')
    query('21')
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
    assert len(query("智齿"))==2
    assert len(query("tmj"))==6
    visible.first.tap()
    assert '关节盘' in t.inner_text('#onlineView')
    t.tap('#close')
    t.set_viewport_size(dict(width=320,height=640))
    loaded()
    print("Catalog test passed")
    b.close()
