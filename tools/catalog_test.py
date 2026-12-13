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
    assert tab_count(local)==100 and tab_count(online)==248
    assert t.locator('#gallery button').count()==100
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
    assert visible.count()==100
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
    assert t.is_visible('#cut') and t.inner_text('#origin')=='牙位 · FDI 11'
    t.tap('#related button:text("看外形")')
    loaded()
    assert '11' in t.inner_text('#origin')
    t.tap('#libraryTools .clearFilters')
    assert not query('不存在')
    t.tap('.library .noModels button')
    t.tap('#types button:text-is("可分层")')
    assert visible.count()==52
    t.tap('#types button:text-is("全部")')
    assert visible.count()==100
    for topic, size in [('恒牙',32),('乳牙',20),('切牙',16),('尖牙',8),('前磨牙',8),('磨牙',20),('颌面骨',3),('颞下颌关节',1),('口底与舌',3),('舌骨上肌',5),('唾液腺',3),('全牙列',3),('分区观察',6),('咬合关系',3),('牙龈',3),('颌骨',3),('鼻腔与上颌',3),('软腭与咽',7),('舌骨与吞咽',5)]:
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
    assert len(query('tmj'))==1 and tab_count(online)>=10
    assert not query('关节盘') and tab_count(online)>0
    t.tap('.library .noModels button')
    assert t.get_attribute(online,'aria-pressed')=='true'
    assert search.input_value()=='关节盘' and visible.count()>=1
    t.tap('#libraryTools .clearFilters')
    assert visible.count()==248
    assert set(visible.evaluate_all('items=>items.map(e=>e.dataset.id)'))=={'ref-'+r['uid'] for r in json.loads(Path('references.json').read_text())}
    t.evaluate('document.querySelector(".library").scrollIntoView()')
    t.screenshot(path='/tmp/online-tabs.png')
    for q in ['窝洞分类','固定修复','活动义齿','牙体缺损','神经与血管','智齿','tmj','颞下颌关节','乳牙','根管','61','FDI 41']:
        assert len(query(q))>0
    assert len(query('21'))==5 and tab_count(local)==1
    t.select_option('[data-field=side]','左侧')
    t.tap(local)
    assert search.input_value()=='21' and visible.count()==1
    assert t.input_value('[data-field=side]')=='左侧'
    t.tap(online)
    assert visible.count()==5 and search.input_value()=='21'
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
    assert len(query("智齿"))>=8
    assert len(query("tmj"))>=10
    visible.first.tap()
    assert '关节盘' in t.inner_text('#onlineView')
    t.tap('#close')
    t.tap('#libraryTools .clearFilters')
    query('82')
    visible.first.tap()
    assert '镜像' in t.inner_text('#scopeHint')
    t.tap('#compareLocal button:text("看剖面")')
    loaded()
    assert t.is_checked('#cut') and t.inner_text('#origin')=='牙位 · FDI 82'
    t.tap('#related button:text("看外形")')
    loaded()
    assert not t.is_checked('#cut')
    t.tap('#opposite')
    loaded()
    assert t.inner_text('#origin')=='牙位 · FDI 72'
    t.tap('#opposite')
    loaded()
    assert t.inner_text('#origin')=='牙位 · FDI 82'
    t.tap('#related button:text("教学参考")')
    t.locator('#resourceChoices button:text("牙体外形")').first.tap()
    assert '对侧同名牙' in t.inner_text('#scopeHint')
    t.tap('#close')
    for code in ('33','43','18','55','71','81','85','16'):
        assert len(query(code))==1
        visible.first.tap()
        loaded()
        for text in ['看剖面','看外形']:
            t.tap(f'#related button:text("{text}")')
            loaded()
            assert t.inner_text('#origin')=='牙位 · FDI '+code
        label=t.inner_text('#related button:text("教学参考")')
        t.tap('#related button:text("教学参考")')
        assert label=='教学参考' and t.locator('#onlineView iframe').count()==1
        assert t.locator('#sourceInfo:not([open])').count()==1
        assert t.inner_text('#lesson p')!=t.inner_text('.onlineLesson').replace('观察要点','').strip()
        assert t.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth')
        if code=='33':
            assert t.inner_text('#title')=='下颌左尖牙 · FDI 33'
            assert not t.is_visible('#scopeHint') and not t.is_visible('#compareLocal')
            assert t.inner_text('#content').count('邓迪大学牙科学院')==1
            t.tap('#resourceChoices button:text("牙髓解剖")')
            assert '髓角' in t.inner_text('.onlineLesson')
            t.tap('#sourceInfo summary')
            assert 'Endodontic' in t.inner_text('#sourceInfo')
        if code=='43':
            assert not t.is_visible('#scopeHint')
            t.tap('#resourceChoices button:text("牙髓解剖")')
            assert '对侧同名牙' in t.inner_text('#scopeHint')
        if t.is_visible('#resourceChoices select'):
            t.select_option('#resourceChoices select',index=1)
            assert t.locator('#onlineView iframe').count()==1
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
    for route, expected in [('#references',248),('#library',100)]:
        t.goto(url+route, wait_until='domcontentloaded')
        t.wait_for_function('n=>document.querySelectorAll("#gallery button").length===n',arg=expected)
        loaded()
    print("Catalog test passed")
    b.close()
