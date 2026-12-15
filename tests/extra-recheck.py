import browser as b
from browser import *
import shutil
def theme(page,t):
 page.evaluate('(v)=>{localStorage.setItem("ntpure-menu-theme",v);window.dispatchEvent(new Event("ntpure-menu-theme-restored"))}',t)
def open_settings(page):
 page.locator('#open-settings').tap()
 if page.locator('[data-ntpure-quick-open]').count():
  page.locator('[data-ntpure-quick-open]').get_by_role('button',name='NTPure Settings').tap()
 expect(page.locator('#settings-sheet')).to_have_attribute('aria-hidden','false')
 return page.frame_locator('#settings-frame')
def grid_themes(page):
 seed(page);setprefs(page,{'layoutStyle':'grouped'})
 for t in ['dark','light']:
  theme(page,t)
  for w,h in [(393,852),(852,393),(800,1100),(1100,800)]:
   page.set_viewport_size({'width':w,'height':h});m=[]
   for x,y in [(0,0),(10,20),(20,40)]:
    setprefs(page,{'gridColumns':4,'iconSize':46,'gapX':x,'gapY':y});a=geometry(page)['a'];m.append((a[1]['x']-a[0]['x'],a[4]['y']-a[0]['y'],a[0]['icon']))
   check(m[0][0]<m[1][0]<m[2][0] and m[0][1]<m[1][1]<m[2][1] and len(set(i[2] for i in m))==1,f'{w}x{h} {t} gap and icon geometry')
def embedded_recall(page,worker):
 urls=['https://long-example-website-name.example/one','https://long-example-website-name.example/two','https://long-example-website-name.example/pinned']
 worker.evaluate('''urls=>{const now=Date.now(),pages={},details={};urls.forEach((url,i)=>{pages[SenseResume.identity(url)]={url,title:'Article '+i,at:now-i,slot:i+1,...(i===2?{pinned:true}:{})};details['recallDetail:'+(i+1)]={position:{x:0,y:100+i}}});return chrome.storage.local.set({resumeEnabled:true,resumeScroll:true,quickAccessMode:'menu',resumePages:pages,...details})}''',urls)
 page.set_viewport_size({'width':393,'height':852});page.reload()
 expect(page.locator('#open-settings')).to_have_attribute('aria-label','Open NTPure menu',timeout=15000)
 page.locator('#open-settings').tap()
 expect(page.locator('[data-ntpure-quick-open]')).to_be_visible()
 page.locator('[data-ntpure-quick-open]').tap(position={'x':5,'y':5});expect(page.locator('[data-ntpure-quick-open]')).to_have_count(0)
 check(True,'Quick Access outside tap')
 page.locator('#open-settings').tap()
 page.locator('[data-ntpure-quick-open]').get_by_role('button',name='Recall',exact=True).tap()
 rf=page.frame_locator('[data-ntpure-recall-open] iframe')
 expect(rf.locator('.recall-group-toggle')).to_be_visible(timeout=15000)
 page.wait_for_timeout(500)
 for t in ['dark','light']:
  theme(page,t);expect(rf.locator('html')).to_have_attribute('data-ntpure-menu-theme',t)
  page.wait_for_timeout(250)
  # Let the auto-height opening motion settle before injecting a trusted touch.
  rf.locator('.recall-group-toggle').tap()
  try:expect(rf.locator('.recall-group-toggle')).to_have_attribute('aria-expanded','true',timeout=2500)
  except AssertionError:
   page.screenshot(path=str(SHOTS/('embedded-tap-recheck-'+t+'.png')))
   raise
  expect(rf.locator('.recall-group-delete')).to_be_visible()
  a=rf.locator('.recall-group-delete').bounding_box();c=rf.locator('.recall-chevron').bounding_box()
  check(9<=c['x']-a['x']-a['width']<=15,'embedded Recall '+t+' chevron clearance')
  page.wait_for_timeout(650)
  page.screenshot(path=str(SHOTS/('recall-embedded-'+t+'.png')))
  frame_box=page.locator('[data-ntpure-recall-open] iframe').bounding_box()
  card_box=rf.locator('.recall-group-head').bounding_box();check(card_box['y']>=frame_box['y'] and card_box['y']+card_box['height']<=frame_box['y']+frame_box['height']+1,'settled '+t+' expanded title inside actual iframe')
  page.wait_for_timeout(300);rf.locator('.recall-group-delete').tap();expect(rf.locator('.recall-group-confirm')).to_be_visible()
  page.wait_for_timeout(300);rf.locator('.recall-group-toggle').tap();expect(rf.locator('.recall-group-confirm')).to_have_count(0)
  check(True,'embedded Recall '+t+' confirmation cleared on collapse')
 page.wait_for_timeout(300);rf.locator('#close-dashboard').tap();expect(page.locator('[data-ntpure-recall-open]')).to_have_count(0)
 check(True,'Quick Access Recall open and close')
def settings_features(page):
 page.set_viewport_size({'width':393,'height':852})
 sf=open_settings(page);expect(sf.locator('#tab-general')).to_be_visible()
 sf.locator('#reduce-visual-effects').check();expect(page.locator('html')).to_have_attribute('data-ntpure-reduce-effects','true')
 check(True,'Reduced effects settings propagated')
 im=Image.new('RGB',(96,96),'#446688');buf=io.BytesIO();im.save(buf,format='PNG')
 sf.locator('#wallpaper-file').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':buf.getvalue()})
 expect(page.locator('#wall-adjust')).to_be_visible(timeout=15000);page.locator('#wall-save').tap()
 expect(page.locator('#wall-adjust')).to_be_hidden()
 check(page.evaluate('()=>!!JSON.parse(localStorage.getItem("ntp-am-wallpaper-v1")||"null")?.image'),'wallpaper upload and save')
 if page.locator('#settings-sheet').get_attribute('aria-hidden')=='true':sf=open_settings(page)
 sf.locator('.theme-presets>details>summary').tap()
 sf.locator('#theme-name').fill('R14 test theme');sf.locator('#theme-save').tap()
 expect(sf.locator('#theme-status')).to_have_text('Theme saved.',timeout=10000)
 check(True,'saved theme written to IndexedDB')
 sf.locator('#tab-shortcuts').tap();expect(sf.locator('#page-shortcuts')).to_be_visible()
 with page.expect_download(timeout=15000) as dl:sf.locator('#export-backup').tap()
 backup=pathlib.Path(dl.value.path()).read_bytes();data=json.loads(backup)
 check(data['backupVersion']==3 and bool(data['wallpaper']) and len(data['themes'])==1,'backup contains wallpaper and saved theme')
 before=page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',KEY)
 page.eval_on_selector('#settings-frame','(e)=>e.contentWindow.localStorage.setItem("amoled-ntp-shortcuts-v2",JSON.stringify(Array(90).fill(null)))')
 page.once('dialog',lambda d:d.accept())
 sf.locator('#backup-file').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':backup})
 expect(sf.locator('#status')).to_contain_text('Backup restored successfully.',timeout=15000)
 check(page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',KEY)==before,'backup restored existing shortcuts and folders')
 page.locator('#close-settings').tap();expect(page.locator('#settings-sheet')).to_have_attribute('aria-hidden','true')
 check(True,'Quick Access Settings and Shortcuts close')

def drag_standard(page):
 page.set_viewport_size({'width':393,'height':852});seed(page)
 # Long press then drag an existing item into an empty Standard slot.
 src=page.locator('#shortcuts .slot').nth(0).bounding_box()
 dst=page.locator('#shortcuts .slot').nth(10).bounding_box()
 page.mouse.move(src['x']+src['width']/2,src['y']+src['height']/2);page.mouse.down();page.wait_for_timeout(520)
 page.mouse.move(dst['x']+dst['width']/2,dst['y']+dst['height']/2,steps=12);page.mouse.up()
 page.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k))[10]?.name==="Site 0"',arg=KEY)
 check(page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))[0]===null',KEY),'Standard long-press drag preserves shortcut')
 seed(page)
def swipe_settings(ctx,page):
 sf=open_settings(page);expect(sf.locator('#tab-general')).to_be_visible();page.wait_for_timeout(500)
 zone=page.locator('#settings-sheet > div[aria-hidden=true]')
 expect(zone).to_be_visible()
 r=zone.bounding_box();x=int(r['x']+r['width']/2);y=int(r['y']+r['height']/2)
 check(zone.evaluate('(e,[x,y])=>document.elementFromPoint(x,y)===e',[x,y]),'settings swipe target is visible and hittable')
 cd=ctx.new_cdp_session(page)
 page.evaluate('''()=>{window.gestureEvents=[];for(const k of ['pointerdown','pointerup','pointercancel','touchstart','touchmove','touchend','touchcancel'])document.addEventListener(k,e=>window.gestureEvents.push([k,e.isTrusted,e.clientY??e.changedTouches?.[0]?.clientY]),{capture:true,passive:true})}''')
 cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
 for d in [20,45,80,100]:
  page.wait_for_timeout(40);cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y+d,'id':1}]})
 page.wait_for_timeout(20);cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 print('Touch events observed:',page.evaluate('window.gestureEvents'),flush=True)
 expect(page.locator('#settings-sheet')).to_have_attribute('aria-hidden','true',timeout=5000)
 check(True,'trusted touch swipe-down dismisses settings')

def toolbar(ctx,worker):
 worker.evaluate('()=>chrome.storage.local.set({resumeEnabled:true,quickAccessMode:"menu"})')
 for view in ['general','shortcuts','recall']:
  action=ctx.new_page();action.goto('chrome-extension://'+ID+'/action.html')
  expect(action.locator('#'+view)).to_be_enabled()
  with ctx.expect_page(timeout=15000) as opened:action.locator('#'+view).click()
  target=opened.value
  if view=='recall':
   expect(target.locator('[data-ntpure-recall-open]')).to_be_visible(timeout=15000)
   target.frame_locator('[data-ntpure-recall-open] iframe').locator('#close-dashboard').click()
   expect(target.locator('[data-ntpure-recall-open]')).to_have_count(0)
  else:
   expect(target.locator('#settings-sheet')).to_have_attribute('aria-hidden','false',timeout=15000)
   expect(target.frame_locator('#settings-frame').locator('#tab-'+view)).to_have_attribute('aria-selected','true')
   target.locator('#close-settings').click();expect(target.locator('#settings-sheet')).to_have_attribute('aria-hidden','true')
  check(True,'extension action '+view+' opens and closes')
  target.close()
  if not action.is_closed():action.close()
def upgrade(pw):
 with tempfile.TemporaryDirectory() as td:
  profile=pathlib.Path(td)/'profile';extension=pathlib.Path(td)/'extension'
  shutil.copytree(ROOT/'base/ext',extension)
  args=['--disable-extensions-except='+str(extension),'--load-extension='+str(extension)]
  def launch():return pw.chromium.launch_persistent_context(str(profile),channel='chromium',headless=True,args=args,viewport={'width':393,'height':852},service_workers='allow')
  b.web_root=ROOT/'base/web';c=launch()
  try:
   c.route('**/*',route);p=c.new_page();p.goto(HOME);seed(p)
   setprefs(p,{'layoutStyle':'grouped','gapX':7,'gapY':11})
   p.evaluate('()=>{localStorage.setItem("ntpure-menu-theme","light");localStorage.setItem("ntpure-reduce-effects","true")}')
   before=p.evaluate('()=>Object.fromEntries(Object.entries(localStorage))')
   sw=c.service_workers[0] if c.service_workers else c.wait_for_event('serviceworker',timeout=30000)
   check(sw.evaluate('chrome.runtime.getManifest().version')=='3.5.0.12','baseline installed in persistent Chromium profile')
   sw.evaluate('''()=>{const url='https://example.org/saved';return chrome.storage.local.set({resumeEnabled:true,resumeScroll:false,resumePages:{[SenseResume.identity(url)]:{url,title:'Pinned',at:Date.now(),pinned:true,slot:1}},'recallDetail:1':{position:{x:0,y:120}}})}''')
   old=sw.evaluate('()=>chrome.storage.local.get(["resumePages","recallDetail:1"])')
  finally:c.close()
  shutil.copytree(EXT,extension,dirs_exist_ok=True);b.web_root=WEB;c=launch()
  try:
   c.route('**/*',route);p=c.new_page();p.goto(HOME)
   sw=c.service_workers[0] if c.service_workers else c.wait_for_event('serviceworker',timeout=30000)
   check(sw.evaluate('chrome.runtime.getManifest().version')=='3.5.0.14' and ID in sw.url,'same profile upgraded to R14 with original ID')
   after=p.evaluate('()=>Object.fromEntries(Object.entries(localStorage))')
   check(all(after.get(k)==before[k] for k in [KEY,PREF,'ntpure-menu-theme','ntpure-reduce-effects']),'actual persistent profile preserves web preferences and shortcuts')
   check(sw.evaluate('()=>chrome.storage.local.get(["resumePages","recallDetail:1"])')==old,'actual persistent profile preserves Recall pin and detail')
   check(sw.evaluate('()=>new Promise(r=>chrome.extension.isAllowedIncognitoAccess(r))')==False,'actual installed extension incognito access disabled by default')
  finally:c.close();b.web_root=WEB
def main():
 failures=[]
 with sync_playwright() as pw,tempfile.TemporaryDirectory() as prof:
  c=pw.chromium.launch_persistent_context(prof,channel='chromium',headless=True,args=['--disable-extensions-except='+str(EXT),'--load-extension='+str(EXT)],viewport={'width':393,'height':852},has_touch=True,service_workers='allow',accept_downloads=True)
  c.route('**/*',route)
  worker=c.service_workers[0] if c.service_workers else c.wait_for_event('serviceworker',timeout=30000)
  page=c.new_page();page.goto(HOME);page.set_default_timeout(10000)
  for fn in [lambda:drag_standard(page),lambda:grid_themes(page),lambda:embedded_recall(page,worker),lambda:settings_features(page),lambda:swipe_settings(c,page),lambda:toolbar(c,worker)]:
   try:fn()
   except Exception as e:
    failures.append(str(e));traceback.print_exc()
    try:page.reload()
    except:pass
  c.close()
  try:upgrade(pw)
  except Exception as e:failures.append(str(e));traceback.print_exc()
 print('Additional Chromium checks:',b.checks,'Failures:',len(failures),flush=True)
 if failures:sys.exit(1)
if __name__=='__main__':main()
