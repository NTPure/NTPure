from browser import *
from extra_recheck import theme, open_settings
import browser as b

PHONE=[(393,740),(393,852),(320,640),(852,393)]
TABLET=[(800,1100),(1100,800)]
SIZES=PHONE+TABLET
def groups(n):return [{'id':'g-test'+str(i),'name':['Social','Work','Private'][i] if i<3 else 'Group '+str(i+1)} for i in range(n-1)]
def wait_panel(p):p.wait_for_timeout(350)
def bounds(p,selector):return p.locator(selector).first.bounding_box()
def layout(p,selector):
 return p.locator(selector).evaluate('''e=>({height:e.clientHeight,scrollHeight:e.scrollHeight,scrollTop:e.scrollTop,top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom})''')
def settings(p):
 f=open_settings(p);expect(f.locator('#tab-shortcuts')).to_be_visible();f.locator('#tab-shortcuts').tap()
 expect(f.locator('#page-shortcuts')).to_be_visible();wait_panel(p)
 return f
def edit_bar(p,installed):
 seed(p);setprefs(p,{'layoutStyle':'grouped','groups':[],'iconStyle':'glass','showClock':False,'gapX':0,'gapY':0})
 for t in ['dark','light']:
  theme(p,t)
  for w,h in SIZES:
   p.set_viewport_size({'width':w,'height':h})
   f=settings(p);f.locator('#edit-shortcuts').tap();expect(p.locator('#settings-sheet')).to_have_attribute('aria-hidden','true')
   expect(p.locator('#edit-mode-bar')).to_be_visible();wait_panel(p)
   a=bounds(p,'#edit-mode-bar');g=bounds(p,'#shortcuts');gap=g['y']-(a['y']+a['height'])
   check(0<=gap<=13 and abs(a['x']+a['width']/2-g['x']-g['width']/2)<2 and a['width']<=g['width']+1 and (w<393 or a['width']<g['width']),f'{installed} {t} {w}x{h} edit bar directly above centred grid, gap {gap:.1f}, widths {a["width"]:.1f}/{g["width"]:.1f}')
   if (w,h) in [(393,740),(1100,800)]:p.screenshot(path=str(SHOTS/f'r15-{installed}-{t}-{w}-edit-bar.png'))
   p.locator('#shortcuts .slot[data-index="0"]').tap();expect(p.locator('#modal')).to_be_visible()
   p.locator('#close-modal').tap();p.locator('#finish-editing').tap();expect(p.locator('#edit-mode-bar')).to_be_hidden()
  p.set_viewport_size({'width':393,'height':740})
  p.locator('#shortcuts .slot[data-index="0"]').click(button='right');expect(p.locator('#modal')).to_be_visible();p.locator('#close-modal').tap()
  check(True,f'{installed} {t} grouped context-menu editor still works')
 # standard Settings entry retained
 setprefs(p,{'layoutStyle':'standard'});f=settings(p);f.locator('#edit-shortcuts').tap();expect(p.locator('#edit-mode-bar')).to_be_visible();wait_panel(p)
 a=bounds(p,'#edit-mode-bar');g=bounds(p,'#shortcuts');check(abs(g['y']-(a['y']+a['height'])-12)<=2,f'{installed} standard edit bar unchanged')
 p.locator('#finish-editing').tap()

def light_surfaces(p,installed):
 p.set_viewport_size({'width':393,'height':852})
 for reduced in [False,True]:
  for t in ['dark','light']:
   theme(p,t)
   p.evaluate('''r=>{localStorage.setItem("ntpure-reduce-effects",String(r));window.dispatchEvent(new Event("ntpure-menu-theme-restored"))}''',reduced)
   f=settings(p)
   if installed=='installed':expect(f.locator('.ntpure-display-card')).to_be_visible()
   expect(f.locator('html')).to_have_attribute('data-ntpure-menu-theme',t)
   wait_panel(p)
   names=['#grid-layout-details summary','#edit-shortcuts','#export-backup','#choose-backup']
   if installed=='installed':names+=['.ntpure-display-card','.backup']
   vals=[f.locator(x).evaluate('e=>getComputedStyle(e).backgroundColor') for x in names]
   # Extension grid summary is transparent in dark mode, its parent provides the card colour.
   if vals[0]=='rgba(0, 0, 0, 0)':vals[0]=f.locator('#grid-layout-details').evaluate('e=>getComputedStyle(e).backgroundColor')
   check(len(set(vals))==1,f'{installed} {t} reduced={reduced} shared settings surfaces {vals}')
   if not reduced:p.screenshot(path=str(SHOTS/f'r15-{installed}-{t}-settings.png'))
   p.locator('#close-settings').tap();expect(p.locator('#settings-sheet')).to_have_attribute('aria-hidden','true')
 p.evaluate('()=>{localStorage.setItem("ntpure-reduce-effects","false");window.dispatchEvent(new Event("ntpure-menu-theme-restored"))}')

def picker(p,installed):
 seed(p);setprefs(p,{'layoutStyle':'grouped','iconStyle':'glass','showClock':False,'groups':groups(4)})
 for t in ['dark','light']:
  theme(p,t)
  for w,h in SIZES:
   p.set_viewport_size({'width':w,'height':h})
   p.get_by_role('button',name='Add shortcut to General',exact=True).tap();expect(p.locator('#modal')).to_be_visible()
   original=layout(p,'#modal > .modal')
   trigger=p.locator('#shortcut-group-trigger');trigger.tap()
   menu=p.locator('#shortcut-group-menu');expect(menu).to_be_visible()
   after=layout(p,'#modal > .modal');m=layout(p,'#shortcut-group-menu');print(f'GEOMETRY {installed} {t} {w}x{h} closed={original} open={after} menu={m}',flush=True)
   if (w,h) in [(393,740),(393,852),(800,1100),(1100,800)]:
    check(after['scrollHeight']<=after['height']+1 and after['scrollTop']==0,f'{installed} {t} {w}x{h} four-group dialog fits without scrollbar')
    check(m['scrollHeight']<=m['height']+1,f'{installed} {t} {w}x{h} all four group options visible')
    a=bounds(p,'#modal-title');z=bounds(p,'#shortcut-form .modal-actions');check(a['y']>=after['top'] and z['y']+z['height']<=after['bottom']+1,f'{installed} {t} {w}x{h} header and actions unclipped')
   if (w,h) in [(393,740),(852,393),(800,1100)]:p.screenshot(path=str(SHOTS/f'r15-{installed}-{t}-{w}-{h}-four-groups.png'))
   menu.get_by_role('option',name='Private').tap();expect(trigger).to_have_text('Private');expect(menu).to_be_hidden()
   trigger.tap();p.keyboard.press('Escape');expect(menu).to_be_hidden();expect(p.locator('#modal')).to_be_visible()
   trigger.tap();p.locator('#cancel-modal').tap();expect(p.locator('#modal')).to_be_hidden()
  # maximum # groups: scroll only when content really requires it
  p.set_viewport_size({'width':393,'height':740});setprefs(p,{'groups':groups(12)})
  p.get_by_role('button',name='Add shortcut to General',exact=True).tap()
  p.locator('#shortcut-group-trigger').tap();menu=p.locator('#shortcut-group-menu');expect(menu.get_by_role('option')).to_have_count(12)
  m=layout(p,'#shortcut-group-menu');check(m['scrollHeight']>m['height'],f'{installed} {t} twelve-group list scrolls when necessary')
  menu.get_by_role('option',name='Group 11',exact=True).tap();expect(p.locator('#shortcut-group-trigger')).to_have_text('Group 11')
  p.locator('#site-name').fill('New test');p.locator('#site-url').fill('https://example.org/new-r15');p.locator('#shortcut-form button[type=submit]').tap();expect(p.locator('#modal')).to_be_hidden()
  check(p.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).some(s=>s?.name==="New test"&&s.groupId==="g-test10")',KEY),f'{installed} {t} last group saves a new shortcut')
  seed(p);setprefs(p,{'layoutStyle':'grouped','groups':groups(4),'iconStyle':'glass','showClock':False})
  # Switching between each picker and tapping outside doesn't lose the user's interaction.
  p.locator('#shortcuts .slot[data-index="0"]').click(button='right');expect(p.locator('#modal')).to_be_visible()
  p.locator('#icon-source-trigger').tap();expect(p.locator('#icon-source-menu')).to_be_visible()
  p.locator('#shortcut-group-trigger').tap();expect(p.locator('#icon-source-menu')).to_be_hidden();expect(p.locator('#shortcut-group-menu')).to_be_visible()
  p.locator('#site-name').tap();expect(p.locator('#shortcut-group-menu')).to_be_hidden();expect(p.locator('#site-name')).to_be_focused()
  p.locator('#close-modal').tap()
  p.locator('#shortcuts .slot[data-index="1"]').click(button='right');expect(p.locator('#folder-overlay')).to_be_visible()
  p.locator('#folder-group-trigger').tap();p.locator('#folder-group-menu').get_by_role('option',name='Private').tap()
  check(p.evaluate('(k)=>{const s=JSON.parse(localStorage.getItem(k))[1];return s.name==="Folder"&&s.groupId==="g-test2"&&s.items.length===2}',KEY),f'{installed} {t} folder contents preserved after group pick')
  p.locator('#folder-close').tap()
def main():
 failures=[]
 with sync_playwright() as pw,tempfile.TemporaryDirectory() as prof:
  for installed in ['installed','standalone']:
   if installed=='installed':
    c=pw.chromium.launch_persistent_context(prof,channel='chromium',headless=True,args=['--disable-extensions-except='+str(EXT),'--load-extension='+str(EXT)],viewport={'width':393,'height':740},has_touch=True)
   else:
    chrome=pw.chromium.launch(headless=True);c=chrome.new_context(viewport={'width':393,'height':740},has_touch=True)
   c.route('**/*',route);p=c.new_page();p.goto(HOME);p.set_default_timeout(8000)
   for func in [edit_bar,light_surfaces,picker]:
    try:func(p,installed)
    except Exception as e:
     failures.append(str(e));traceback.print_exc()
     p.screenshot(path=str(SHOTS/f'r15-{installed}-{func.__name__}-failure.png'))
     p.reload()
   c.close()
   if installed=='standalone':chrome.close()
 print('R15 targeted Chromium checks',b.checks,'failures',len(failures),flush=True)
 if failures:sys.exit(1)
if __name__=='__main__':main()
