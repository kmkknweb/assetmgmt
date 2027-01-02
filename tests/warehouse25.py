"""Run with python tests/warehouse25.py and Playwright. All HTTP handled locally."""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import shutil, json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
place = dict(id=1, name='S1-A1-14')
assets = [dict(id=i, asset_tag=f'T-{i}', name='โต๊ะ', rtd_location=place,
               notes='เดิม [VISUAL_STORAGE_WIDTH:2]', status_label={'status_type':'deployable'},
               assigned_to={'id':3, 'name':'สมชาย'} if i==1 else None) for i in range(1,5)]
assets[0].update(rtd_location=None, notes='เดิม [VISUAL_STORAGE_WIDTH:3]')
assets.append(dict(id=20,asset_tag='LG-20',name='โต๊ะพับใหญ่',rtd_location={'id':402,'name':'S4-02'},
    assigned_to={'id':3,'name':'สมชาย'},notes='เดิม [VISUAL_FLOOR:S4:2,3,5,6]'))
supply = dict(id=8,name='กระดาษ',qty=28,checkedout=20,location_id=1)
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (390, 1366):
        page = browser.new_page(viewport=dict(width=width,height=900))
        page.set_default_timeout(3500)
        errors, writes = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        def intercept(route):
            url = urlparse(route.request.url)
            if url.hostname=='local.test' and url.path.endswith(('.html','.js','.css')):
                return route.fulfill(path=root/url.path.lstrip('/'))
            query=parse_qs(url.query)
            if 'endpoint' not in query:
                return route.abort()
            path,_,params=query['endpoint'][0].partition('?')
            offset=int(parse_qs(params).get('offset',[0])[0])
            status=503 if width==390 and path=='accessories' else 200
            rows={'locations':[place]+[dict(id=i,name='S'+str(i)) for i in (3,4,5)]+[dict(id=100*r+i,name=f"S{r}-{i:02d}") for r,size in [(3,8),(4,6),(5,10)] for i in range(1,size+1)],'hardware':assets,'accessories':[dict(id=10,name='กล่องใหญ่',qty=4,location_id=4)], 'consumables':[supply],
                  'users':[dict(id=1,name='หนึ่ง'),dict(id=2,name='สอง')]}.get(path,[])
            payload=dict(rows=rows[offset:offset+1] if path=='users' else rows,total=len(rows))
            if path=='consumables/8':
                payload=supply
            if path=='reports/activity':
                payload=dict(rows=[dict(id=4,item=dict(id=1,type='asset'),target=dict(id=3,type='user'),
                    action_type='เช็คเอาท์',log_meta={'ตำแหน่งปัจจุบัน':{'old':'[id: 1] S1-A1-14'}})])
            if path=='hardware/2':
                payload=assets[1]
            if path=='hardware/1':
                payload=assets[0]
            if path=='locations/1':
                payload=place
            if query['method'][0]!='GET':
                if query['method'][0]=='PATCH':
                    assert json.loads(query['body'][0])==dict(location_id=1,rtd_location_id=1)
                writes.append(path)
                if width==390:
                    return route.abort()
                payload={'status':'success'}
            route.fulfill(json=payload,status=status,headers={'Access-Control-Allow-Origin':'*'})
        page.route('**/*',intercept)
        page.goto('https://local.test/store/visual-storage-v25.html')
        page.wait_for_function("data.length>0")
        assert page.locator('#statusWarning').is_visible()==(width==390)
        assert page.evaluate('document.body.scrollWidth')<=width
        assert page.locator('#nav').bounding_box()['width'] >= width-2
        page.emulate_media(reduced_motion='reduce')
        page.evaluate("highlightSlot(4,1)")
        assert page.locator('#rackCells .focus').count()==1
        assert page.locator('#slotHighlight').count()==0
        assert page.locator('#shelf').is_hidden()
        assert page.evaluate("items.getBoundingClientRect().top-rackCells.getBoundingClientRect().bottom") < 20
        page.locator('#rackCells .focus').wait_for(state='detached',timeout=4500)
        assert 'จองคืน' in page.inner_text('#rackCells')
        assert page.evaluate("data.find(g=>g.loan).w") == 3
        assert page.evaluate("async()=>{let x={id:1,assigned_to:{id:77}};await recoverHome(x);return !returnHome(x)}")
        for code in ['S3','S4','S5']:
            page.click('#'+code.lower())
            assert page.evaluate('rack')=='GENERAL'
            assert code in page.inner_text('#roomDescription')
            page.locator("#floorBoard").scroll_into_view_if_needed()
            points=page.eval_on_selector_all("#floorBoard button b","els=>els.map(e=>{const {x,y,width,height}=e.getBoundingClientRect();return [Math.round(x+width/2),Math.round(y+height/2)]})")
            assert points and page.evaluate("ps=>ps.every(([x,y],i)=>document.elementFromPoint(x,y)?.closest(\"button\")===document.querySelectorAll(\"#floorBoard button\")[i])",points)
            if code=="S3":
                assert points[3][0]==points[7][0] and points[0][1]==points[3][1]
                assert page.evaluate("connected(\"S3\",[4,5]) && !connected(\"S3\",[1,5])")
            else:
                assert (points[0][1]>points[2][1]) if code=="S4" else (points[0][1]<points[4][1])
            assert page.locator('#floorBoard button').count()==dict(S3=8,S4=6,S5=10)[code]
            assert page.evaluate("parseLive('S5-10').n===10 && !parseLive('S4-07')")
            assert page.evaluate("connected('S4',[1,2,4,5]) && !connected('S4',[3,4])")
            assert page.evaluate("placementNotes('เดิม\\n[VISUAL_FLOOR:S4:1,2]',0,null)")=='เดิม'
            assert page.is_disabled('#floorBoard button[data-slot="1"]')
            assert not page.is_visible('#floorAll')
            assert '✓' not in page.inner_text('#floorBoard')
            assert not page.is_visible('#plan') and not page.is_visible('#shelf')
            assert page.evaluate('document.body.scrollWidth')<=width
            if code=='S4':
                assert page.locator('#floorBoard mark').count()==4
                page.click('#floorBoard [data-slot="6"]')
                assert page.is_visible('#dlg') and 'S4-06' in page.inner_text('#info')
                assert 'โต๊ะพับใหญ่' in page.inner_text('#actions')
                assert not page.locator('#floorBoard [aria-pressed]').count()
                page.keyboard.press('Escape')
            if width==1366 and code=='S4':
                assert 'กล่องใหญ่' in page.inner_text('#items')
        if width==1366:
            for code,kind,cells in [('S3','accessory',[4,5]),('S4','consumable',[1,4]),('S5','asset',[1,2,7])]:
                page.click('#'+code.lower())
                page.click('#nav button:has-text("เพิ่มของ")')
                page.select_option('#newLiveType',kind)
                page.click('button[onclick="beginLiveAdd()"]')
                for n in cells:
                    page.click(f'#floorBoard button[data-slot="{n}"]')
                assert page.evaluate('destinationFloor().cells')==cells
                assert page.locator('#floorBoard [aria-pressed=true]').count()==len(cells)
                assert 'เลือกแล้ว' in page.inner_text('#floorBoard')
                assert page.evaluate("""() => {
                    const f=destinationFloor();
                    return floorCells(parseLive(floorDestination().name),{type:placementEdit.g.type,notes:placementNotes('',0,f)})
                }""")==cells
                page.click('#returnNotice button:has-text("ยกเลิก")')
            page.click('#nav button:has-text("เพิ่มของ")')
            page.click('button[onclick="beginLiveAdd()"]')
            assert 'ยืนยันเก็บใน S5' in page.inner_text('#returnNotice')
            page.click('#floorBoard button[data-slot="1"]')
            page.click('#floorBoard button[data-slot="6"]')
            assert page.evaluate("floorDestination().id")==501
            assert 'S5-06' in page.inner_text('#returnNotice')
            page.click('#returnNotice button:has-text("ยกเลิก")')
        page.click('#s2')
        assert page.evaluate('scrollY') == 0
        page.wait_for_function("room==='S2' && rack==='A1'")
        page.click('#s1')
        page.wait_for_function("room==='S1' && rack==='A1'")
        if width==390:
            page.locator('#plan g').filter(has_text='A1').first.click()
            page.wait_for_function('scrollY > 0')
            page.click('#rackCells button:not([disabled])')
            page.click('#actions button[onclick^="sendReturn"]')
            assert page.evaluate('scrollY') == 0
            assert page.locator('#returnNotice').bounding_box()['y'] < 250
            page.click('button[onclick="cancelVisualReturn()"]')
        if width==1366:
            page.click('#nav button:has-text("เพิ่มของ")')
            page.click('button[onclick="beginLiveAdd()"]')
            assert page.locator('#shelf').is_visible()
            page.click('g[onclick="choosePlacement(1,1)"]')
            assert page.evaluate("placementEdit.cells")==[1]
            page.click('#returnNotice button:has-text("ยกเลิก")')
        page.fill('#globalSearch','T-2')
        page.click('.issue')
        page.check('#pick2')
        page.click('#actions button:has-text("เพิ่มลงตะกร้า")')
        assert page.evaluate('scrollY') == 0
        assert page.locator('#cartLines').bounding_box()['y'] < 320
        assert page.inner_text('#cartCount')=='1'
        if width==1366:
            page.click('button[onclick="sendCheckout()"]')
            page.fill('.person-search','สอง')
            page.select_option('#transaction-popup select','2')
            page.get_by_text('ยืนยันการเบิก',exact=True).click()
            page.get_by_text('ผลการดำเนินการ',exact=True).wait_for()
            assert writes==['hardware/2/checkout']
            writes.clear()
            page.keyboard.press('Escape')
        else:
            page.click('#cartLines button:has-text("ลบ")')
        assert 'จองคืน' in page.inner_text('#rackCells')
        page.fill('#globalSearch','กระดาษ')
        assert 'คงเหลือ 8' in page.inner_text('#globalResults')
        page.click('.issue')
        page.fill('#transferQty','3')
        page.click('#actions button')
        page.evaluate('render()')
        assert page.inner_text('#cartCount')=='3'
        page.click('button[onclick="sendCheckout()"]')
        page.fill('.person-search','สอง')
        page.select_option('#transaction-popup select','2')
        page.get_by_text('ยืนยันการเบิก',exact=True).click()
        page.get_by_text('ผลการดำเนินการ',exact=True).wait_for()
        assert writes==['consumables/8/checkout']
        assert page.locator('#uncertainList').is_visible()==(width==390)
        page.keyboard.press('Escape')
        page.click('#nav button:has-text("รับคืนพัสดุ")')
        page.check('[data-return-id="1"]')
        page.click('button[onclick="batchSetup()"]')
        assert 'คืนตามประวัติก่อนเบิก' in page.inner_text('#transaction-popup')
        assert 'S1-A1-14' in page.inner_text('#transaction-popup')
        if width==1366:
            page.click('#transaction-popup button:has-text("เปลี่ยนที่เก็บ")')
            page.click('#s3')
            page.click('#floorBoard button[data-slot="3"]')
            for n in [4,5,4,8]:
                page.click(f'#floorBoard button[data-slot="{n}"]')
            assert page.evaluate("destinationFloor().cells")==[3,4,5]
            page.click('#useRoom')
            assert page.evaluate("batchPlans.get(1).floor.cells")==[3,4,5]
            assert 'S3-05' in page.inner_text('#transaction-popup')
            assert page.evaluate("batchPlans.get(1).loc")==303
            assert 'S3' in page.inner_text('#transaction-popup')
            assert page.evaluate('batchPlans.get(1).width')==0
            page.click('#transaction-popup button:has-text("ใช้ที่เดิม")')
            page.locator('#transaction-popup button').filter(has_text='ยืนยัน').first.click()
            page.get_by_text('ผลการดำเนินการ',exact=True).wait_for()
            assert writes[1:]==['hardware/1/checkin','hardware/1']
        assert not errors,errors
        print(width,'passed',writes)
        page.close()
    browser.close()
