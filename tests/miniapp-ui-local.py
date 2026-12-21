"""Run on local build with VITE_API_URL=/api and tests/ui-local-server.cjs."""
from playwright.sync_api import sync_playwright, expect
import os,json
from pathlib import Path

fixtures=json.loads(Path('/tmp/clb-ui-fixtures.json').read_text())
base='http://127.0.0.1:8137/zapps/1416976365098802130/'
release_url=os.environ.get("RELEASE_API_URL","")
img=Path(__file__).resolve().parent.parent/'miniapp/src/assets/logo.jpg'
passed=[]
def step(label):
    passed.append(label); print('PASS',label,flush=True)
def session(browser, role, size):
    ctx=browser.new_context(viewport={'width':size[0],'height':size[1]},is_mobile=True,has_touch=True)
    # Use only a local in-memory GAS token, never a real user.
    ctx.add_init_script("window.addEventListener('unhandledrejection', e=>console.log('REJECTION', JSON.stringify(e.reason), String(e.reason))); window.addEventListener('error',e=>console.log('BROWSER_ERROR',e.message,JSON.stringify(e.error))); ")
    ctx.add_init_script("localStorage.setItem('gkn_session_v1',"+json.dumps(json.dumps(fixtures[role],ensure_ascii=False))+");")
    def route(r):
        if release_url and r.request.url==release_url:
            response=r.fetch(url='http://127.0.0.1:8137/api')
            r.fulfill(response=response,headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*'})
        elif r.request.url.startswith('http://127.0.0.1:8137'): r.continue_()
        elif r.request.url.startswith('https://lh3.googleusercontent.com/d/'): r.fulfill(path=str(img),content_type='image/jpeg')
        else: r.abort()
    ctx.route('**/*',route)
    return ctx
def field(page,label):
    return page.locator('.field').filter(has=page.get_by_text(label,exact=True))
def save(page):
    with page.expect_response(lambda r:(r.url.endswith('/api') or r.url==release_url) and json.loads(r.request.post_data or '{}').get('action')=='profile.save') as hit:
        page.get_by_text('Lưu hồ sơ',exact=True).click()
    return hit.value.json()
def upload(page):
    page.get_by_text('Ảnh',exact=True).click()
    with page.expect_file_chooser() as picker:
        page.locator('.slot.main').click()
    with page.expect_response(lambda r:(r.url.endswith('/api') or r.url==release_url) and json.loads(r.request.post_data or '{}').get('action')=='photo.upload') as hit:
        picker.value.set_files(str(img))
    return hit.value.json()
with sync_playwright() as p:
    kwargs={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.getenv('CHROMIUM_PATH'): kwargs['executable_path']=os.environ['CHROMIUM_PATH']
    browser=p.chromium.launch(**kwargs)
    ctx=session(browser,'member',(390,844))
    page=ctx.new_page()
    errors=[]
    rejected=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:rejected.append(m.text) if m.text.startswith(('REJECTION','BROWSER_ERROR')) else None)
    page.goto(base)
    expect(page.get_by_text('Hoàn thiện hồ sơ',exact=True)).to_be_visible(timeout=12000)
    step('Trang chủ hội viên chưa hoàn thiện')
    page.get_by_text('Hoàn thiện hồ sơ',exact=True).click()
    expect(page.get_by_text('Lưu hồ sơ',exact=True)).to_be_visible()
    expect(page.get_by_text('Gửi duyệt',exact=True)).to_have_count(0)
    expect(page.get_by_text('Còn thiếu:',exact=False)).to_be_visible()
    step('Màn hồ sơ không có nút gửi duyệt')
    field(page,'Tên hiển thị *').locator('input').fill('Hoi vien V20')
    r=save(page); assert r['ok'] and r['data']['profile']['review_status']=='draft',r
    expect(page.get_by_text('Chưa hoàn thiện',exact=True)).to_be_visible()
    step('Lưu bản nháp khi thiếu trường')
    field(page,'Giới tính *').locator('select').select_option('male')
    field(page,'Ngày sinh *').locator('input').fill('1992-05-10')
    field(page,'Muốn làm quen *').get_by_text('Nữ',exact=True).click()
    field(page,'Tỉnh/thành *').locator('select').select_option(index=1)
    field(page,'Số Zalo *').locator('input').fill('0900000001')
    r=save(page); assert r['ok'] and r['data']['profile']['review_status']=='draft',r
    step('Đủ thông tin nhưng thiếu ảnh vẫn là bản nháp')
    expect(page.get_by_text('Còn thiếu: Ảnh chính.',exact=False)).to_be_visible()
    r=upload(page); assert r['ok'] and r['data']['profile_status']=='approved',r
    expect(page.get_by_text('Đã hoàn thiện',exact=True)).to_be_visible(timeout=10000)
    step('Tải ảnh qua file picker, tự hoàn thiện ngay')
    with page.expect_file_chooser() as picker:
        page.locator('.slot.main').click()
    with page.expect_response(lambda r:(r.url.endswith('/api') or r.url==release_url) and json.loads(r.request.post_data or '{}').get('action')=='photo.upload') as hit:
        picker.value.set_files(str(img))
    r=hit.value.json(); assert r['ok'] and r['data']['profile_status']=='approved',r
    expect(page.get_by_text('Đã hoàn thiện',exact=True)).to_be_visible()
    step('Thay ảnh không phải chờ duyệt')
    page.get_by_text('Thông tin',exact=True).click()
    field(page,'Tên hiển thị *').locator('input').fill('Hoi vien V20 da sua')
    r=save(page); assert r['ok'] and r['data']['profile']['review_status']=='approved',r
    expect(page.get_by_text('Đã hoàn thiện',exact=True)).to_be_visible()
    step('Sửa tên, trạng thái vẫn hoàn thiện')
    field(page,'Ngày sinh *').locator('input').fill('2015-01-01')
    r=save(page); assert not r['ok'] and r['error']['code']=='VALIDATION',r
    step('Từ chối ngày sinh dưới 18 tuổi')
    field(page,'Ngày sinh *').locator('input').fill('1992-05-10')
    assert save(page)['ok']
    page.goto(base)
    expect(page.get_by_text('Gợi ý cho bạn',exact=True).first).to_be_visible(timeout=10000)
    step('Mở lại app thấy trang hội viên đã hoàn thiện')
    # zmp-sdk triggers a browser-only login rejection outside the Zalo WebView.
    assert len(rejected)==len(errors) and all('"api":"login"' in e and '"code":-2000' in e for e in rejected),(errors,rejected)
    print('SDK WebView limitation: browser login unavailable; cached test session used:',len(errors),'events')
    ctx.close()
    ctx=session(browser,'owner',(360,800))
    page=ctx.new_page()
    page.goto(base)
    page.get_by_text('Quản trị',exact=True).first.click()
    expect(page.get_by_text('Khách đăng ký',exact=True)).to_be_visible()
    expect(page.get_by_text('Duyệt hồ sơ',exact=True)).to_have_count(0)
    expect(page.get_by_text('Báo cáo vi phạm',exact=True)).to_be_visible()
    step('Admin không có mục duyệt, vẫn có báo cáo vi phạm')
    browser.close()
print(f'TOTAL {len(passed)} passed')
