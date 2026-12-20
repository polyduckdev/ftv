import json,base64,re,os
D={}
for f in('all.json','tapes.json','anime.json','niche.json','niche2.json','niche3.json','de.json','mon.json','fan.json','cine.json'):
  if os.path.exists(f):
    for k,v in json.load(open(f)).items():
      if v and (k not in D or len(v)>len(D[k])):D[k]=v
LG=json.load(open('lang.json'))
M={'eng':'en','english':'en','en':'en','ger':'de','german':'de','deu':'de','deutsch':'de','de':'de','jpn':'ja','japanese':'ja','fre':'fr','french':'fr','fra':'fr','ita':'it','italian':'it','spa':'es','spanish':'es','pol':'pl','polish':'pl','dut':'nl','dutch':'nl','hun':'hu','por':'pt','portuguese':'pt','rus':'ru','russian':'ru','swe':'sv','fin':'fi','dan':'da','nor':'no','tur':'tr','chi':'zh','kor':'ko','hin':'hi','ara':'ar','gre':'el','cze':'cs'}
HT=[(r'deutsch|german dub|sat\.?1|\bard\b|\bzdf\b|super rtl|rtl ?2\b|kika|pro ?sieben|folge|viva germany|werbung|tele 5|privatfernsehen','de'),(r'[\u3040-\u30ff]|jo[a-z]{2}-tv|\bnhk\b|japanese comm|fuji tv','ja'),(r'\brai\b|canale 5|italia 1|italian|pubblicit','it'),(r'\btf1\b|antenne 2|canal\+|\bfr3\b|vf\b|publicit|vostfr|français','fr'),(r'\btvp\b|polsat|reklam[ya]?\b.*(tvp|polsat)|polish','pl'),(r'magyar|rtl klub|híradó|reklámok|felv','hu'),(r'telecinco|antena 3|\btve\b|español|canal 13|televisa','es'),(r'\bsvt\b|svensk|swedish','sv'),(r'nederland|veronica|\bnos\b','nl'),(r'россия|ртр|орт|[\u0400-\u04ff]{4}','ru')]
NOL={'vj','t_fire','t_elev','silent','t_cab','t_drive','speed','demo'}
DEF={'t_de':'de','t_srtl':'de','t_rtl2':'de','t_devhs':'de','t_deshow':'de','t_defilm':'de','t_jp':'ja'}
def lg(k,x):
  l=LG.get(x['id'])
  l=l[0] if isinstance(l,list) else l
  if not x['a'] or k in NOL:return 'x'
  if l:
    w=re.split(r'[^a-z]+',str(l).lower())[0]
    if w in M:return M[w]
  if k in('t_anime','t_satanime'):return 'en'
  for p,v in HT:
    if re.search(p,x['t'],re.I):return v
  return DEF.get(k,'en')
RET=re.compile(r"vhs rip\]|\[vhs|walt disney (mini|home)|home video|dub collection|indigo league|complete (series|season|collection)|english subtitled|original vhs|full vhs|\(vhs\)$|^a walt disney|laserdisc|remaster|english dub|america first|panzer dragoon|nick j|dvd quality|blu-?ray|\(\d{4} ?- ?\d{4}\)|export c|mini classics|the movie$|unrated|uncensored|young frankenstein",re.I)
KEEP=re.compile(r"commercial|woc|w/o/c|broadcast|off.?air|recording|blank|werbung|ani-monday|sci-fi channel|toonami",re.I)
drop=set(json.load(open('drop.json'))) if os.path.exists('drop.json') else set()
BAD=re.compile(r"virgin|18\+|adults only|cybersex|how.to.strip|udemy|infinite ?skills|murder-?drones|river.of.-fund|ghibli|4-d witch|13-ghosts|ice-poseidon|thunderstorm generator|blu-?.?ray|web-?.?dl|rarbg|yify|amzn|bdrip|remux|fzmovies|y-2-mate|-fgt$|girls' dorm|ritual|teoli|drug abuse|striptease|tate (andrew|speech)",re.I)
L={};used=set();order=['t_anime','t_satanime','t_mech','t_monster','t_defilm','t_srtl','t_rtl2','t_devhs','t_deshow','t_de','y_cine','t_fantasy']+sorted(D)
for k in dict.fromkeys(order):
  if k not in D:continue
  o=[]
  for x in D[k]:
    q=x['id']+'/'+x['f'];t=x['t'].strip()
    if (q in used and k not in('t_monster','y_cine','t_defilm','horror')) or q in drop or x['id'] in drop or x['d']>15000 or x['d']<12:continue
    if BAD.search(x['id']+' '+t):continue
    if k.startswith('t_') and k not in('t_monster','t_fantasy','t_defilm') and RET.search(t) and not KEEP.search(t):continue
    t=re.sub(r"\(\s*\)|\[\s*\]","",t);t=re.sub(r"^DPV\] ?","",t);t=re.sub(r"\s+([,.:)])",r"\1",t);t=re.sub(r"\s{2,}"," ",t).strip(" -–,|•")
    if t.count('[')!=t.count(']'):t=t.replace('[','').replace(']','')
    if t.count('"')==1:t=t.replace('"','')
    used.add(q);l=lg(k,x)
    if l not in('x',) and k=='t_anime' and l!='en':continue
    o.append([x['id'],x['f'],round(x['d']),t,x['y'],1 if x['a'] else 0]+([l] if l!='en' else []))
  if len(o)>=4:L[k]=o
Y=json.load(open('ytlib.json'))
for k,v in Y.items():L[k]=L.get(k,[])+v
L.setdefault('t_fantasy',[]);MR=json.load(open('merlin.json'));L['y_merlin']=MR
CN={'UPerb922QGM':('Stalker, Andrei Tarkowski',1979),'A-Wr3eyEoLo':('Solaris, Andrei Tarkowski',1972),'EYHv8eJrW2Y':('Kin-dsa-dsa!',1986),'2ieiLy_HrHA':('Der Spiegel, Andrei Tarkowski',1974),'FLm2Aok4VM0':('Kranich am Himmel',1977),'zhohsNDCi1o':('Grausamkeit, Wladimir Skuibin',1959)}
for x in L.get('y_cine',[]):
  if x[0] in CN:x[3],x[4]=CN[x[0]]
spots=[x for x in json.load(open('spots.json')) if x[4]>=1955 or not x[4]]
if spots:L['spots_de']=spots
from cur import curate;L=curate(L,0)
from new import extend;L=extend(L)
json.dump(L,open('lib.out.json','w'),ensure_ascii=False)
F='fx/node_modules/';b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
ff=[('Hanken Grotesk','100 900',F+'@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2'),('Grenze Gotisch','100 900',F+'@fontsource-variable/grenze-gotisch/files/grenze-gotisch-latin-wght-normal.woff2'),('Alegreya Sans','400',F+'@fontsource/alegreya-sans/files/alegreya-sans-latin-400-normal.woff2'),('Alegreya Sans','700',F+'@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2'),('Istok Web','400',F+'@fontsource/istok-web/files/istok-web-latin-400-normal.woff2'),('Istok Web','700',F+'@fontsource/istok-web/files/istok-web-latin-700-normal.woff2')]
fonts=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b(p)}) format('woff2')}}" for n,w,p in ff)
R=lambda p:open('src/'+p).read()
css=R('style.css').replace('/*FONTS*/',fonts+":root{--aero:url(data:image/jpeg;base64,%s);--crypt:url(data:image/webp;base64,%s);--tvf:url(data:image/webp;base64,%s)}"%(b('fx/aero.jpg'),b('fx/crypt.webp'),b('fx/tvfo.webp')))
css=css.replace('url(AERO_BG)','var(--aero)').replace('url(CRYPT_BG)','var(--crypt)').replace('url(TV_FRAME)','var(--tvf)')
js=json.dumps(L,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
import time;V=int(time.strftime('%Y%m%d'))*10+int(os.environ.get('LV','1'))
h=R('index.html');lo=json.loads(R('logo.json'));h=h.replace('/*LOGO*/',lo['L']).replace('/*ICON*/',lo['F'])
for a,c in(('/*CSS*/',css),('/*LIBJ*/',js),('/*LIB*/','let LISTV='+str(V)+',LIB=JSON.parse(document.getElementById("lib").textContent);document.getElementById("lib").remove();let PIX='+open('pix.json').read()+';let TILE='+open('tile.json').read()+';const FLAGS='+open('flag/flags.json').read()+';'),('/*CH*/',R('channels.js').replace('const GROUPS','let GROUPS',1).replace('const CHANNELS','let CHANNELS',1)+'\n'+R('boot.js')),('<!--LEGAL-->',R('legal.html')),('/*APP*/',R('log.js')+'\n'+R('app.js')),('/*OWN*/',R('own.js')+'\n'+R('react.js')+'\n'+R('plus.js')+'\n'+R('look.js')+'\n'+R('account.js')),('/*START*/',R('start.js'))):h=h.replace(a,c)
os.makedirs('out',exist_ok=True);open('out/FTV.html','w').write(h)
import re as r2
keys=set(r2.findall(r"^ +\[\d+, '(\w+)'",R('channels.js'),flags=r2.M))
print(len(L),'Listen',sum(map(len,L.values())),'Videos',round(sum(x[2] for v in L.values() for x in v)/3600),'h',round(len(h)/1e6,2),'MB','ohne Sender:',[k for k in L if k not in keys],'ohne Liste:',[k for k in keys if k not in L])

# Online-Liste für GitHub
import subprocess
ch=json.loads(subprocess.run(['node','-e',"const s=require('fs').readFileSync('src/channels.js','utf8');console.log(JSON.stringify(new Function(s+';return [CHANNELS.map(c=>[c.num,c.key,c.name,c.desc,c.group,c.hue]),GROUPS]')()))"],capture_output=True,text=True).stdout)
P=json.load(open('pix.json'));os.makedirs('out/docs',exist_ok=True)
json.dump({'v':V,'ch':ch[0],'groups':ch[1],'tile':json.load(open('tile.json')),'pix':{k:v for k,v in P.items() if not k.startswith('r')},'lib':L},open('out/docs/list.json','w'),ensure_ascii=False,separators=(',',':'));json.dump({'v':V},open('out/docs/version.json','w'))
