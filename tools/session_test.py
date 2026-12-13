"""Ensure color controls affect only this page, including across reloads."""
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4176/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'),
                                args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    pages = [browser.new_page(viewport=dict(width=390, height=844)) for _ in range(2)]
    errors, writes = [], []
    for page in pages:
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: writes.append(r.url) if r.method not in ('GET','HEAD') else None)

    def loaded(page):
        page.wait_for_selector('#status[hidden]', state='attached', timeout=45000)
        assert not errors, errors

    def state(page):
        return page.evaluate("""()=>({
          colors: [...document.querySelectorAll('input[type=color]')].map(n=>n.value),
          hidden: document.querySelectorAll('.layer.off').length,
          cut: document.querySelector('#cut').checked,
          real: document.querySelector('#real').getAttribute('aria-pressed')
        })""")

    def recolor(page, target, hex_color):
        page.locator(target).evaluate("""(el,color)=>{
            el.value=color; el.dispatchEvent(new Event('input',{bubbles:true}))
        }""", hex_color)
        assert page.input_value(target)==hex_color

    a,b=pages
    for key, fields in [('lowerCanine',['#enamel','#dentin','#pulp','#cement']),
                        ('bothArchGum',['#surfaceColor','#supportColor']),
                        ('levatorArch',['#surfaceColor','#supportColor'])]:
        for page in pages:
            page.goto(url+'#tooth='+key, wait_until='domcontentloaded')
            page.wait_for_function('name => document.querySelector("#poster").src.includes(name+".webp")',arg=key)
            loaded(page)
        defaults=state(b)
        assert state(a)==defaults and defaults['real']=='true'
        a.click('#study')
        if key=='lowerCanine':
            a.locator('.layer button').first.click()
            a.click('#cut')
        for i,field in enumerate(fields):
            recolor(a,field,'#02334'+str(i))
        assert state(a)!=defaults and state(b)==defaults
        assert a.evaluate("""async()=>!localStorage.length && !sessionStorage.length &&
                                  !(await indexedDB.databases()).length""")
        a.reload(wait_until='domcontentloaded')
        loaded(a)
        assert state(a)==defaults and state(b)==defaults
        recolor(a,fields[-1],'#56aacd')
        a.click('#restore')
        assert state(a)==defaults
        print('Session isolation, reload and restore passed',key)
    assert not writes and not errors,(writes, errors)
    browser.close()
