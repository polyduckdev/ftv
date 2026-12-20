# Titel lesbar machen: Aufnahme-Kram raus, Datum einheitlich, GROSSSCHRIFT weg, Jahr ins Jahresfeld
import re
MO='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
MN={m.lower():i+1 for i,m in enumerate('January February March April May June July August September October November December'.split())}
MN.update({m.lower():i+1 for i,m in enumerate(MO)});MN.update({'sept':9,'januar':1,'februar':2,'märz':3,'maerz':3,'mai':5,'juni':6,'juli':7,'oktober':10,'dezember':12})
MR='('+'|'.join(sorted(MN,key=len,reverse=True))+r')\.?'
AC=set('MTV MTV2 VH1 NBC CBS ABC HBO TV RTL RTL2 ZDF ARD BBC WWF WWE WCW ECW USA UK US NASA CNN PBS TNT TBS ITV CITV VHS DVD PC PS1 PS2 PS3 PS4 PS5 NES SNES MXC GDQ AGDQ SGDQ NDR WDR MDR SWR BR DDR VIVA NFL NBA MLB NHL FBI CIA UFO UFOS DJ II III IV VI VII VIII IX XL XXL AT&T IBM AOL CD MS-DOS DOS TMNT KFC VCR VTR CGI 3D 2D 4K F1 NASCAR WGN WPIX KTLA KTVU FXX FX AMC TLC HGTV SNL TGIF TGS E3 GTA VR AI OK DC WB KIKA SAT RAI TF1 MSNBC C-SPAN CSPAN NHK TBN BMX FOX RCA CBC YTV TVO UPN WWII JFK DX ESPN QVC HSN AV MST3K GCCX CX ID HQ PBA ATV KATZ NRA LSD NWA MGM RKO RTS FPS DIY'.split())-{'FOX','KATZ','KIKA','SAT','HQ'}
FIX={'Fox':'Fox'}
EW=set('WAS WHO WHY WITH WILL WANT WENT WHAT WHEN WELL WEST WILD WAR WARS WAY WOW WIN WOLF WORK KIDS KING KILL KEEP KISS KNOW KID WARM WAVE WIFE WINE WISE WORD WEEK WERE WE WET KEY KIT WEB WALL WAIT WALK WASH WIND WISH WOOD KART KIRA KAI KIM KIND WADE WENT WIDE WINS'.split())
AC|=set('CD-ROM UNIX CES CBBC RTVE TVE MSAT RTS ORF SRF NDW ZDF/ARD G4 G4TV TNN UPN TMC TCM CTV NWA AWA XFL AFI AGDQ MCA VHF UHF NTV TBC ATN ITN TVS LWT STV BSB KSFY KDLT KELO WTBS MMPR GCCX TAS NG DLC HD'.split())
SM={'a','an','and','the','of','in','on','at','to','for','vs','with','or','by','from','und','der','die','das','den','dem','im','am','mit','von','zu','auf'}
def cap(w):
  if '/' in w and len(w)>1:return '/'.join(cap(x) for x in w.split('/'))
  c=re.sub(r"[^\w&-]","",w)
  if c in AC or re.fullmatch(r"[IVX]+",c) or re.search(r"\d",c) or (re.fullmatch(r"[KW][A-Z]{2,3}(-?TV|-?\d+)?",c) and c not in EW) or len(c)<2 or re.fullmatch(r"(?:[A-Z]\.)+[A-Z]?",w):return w
  return re.sub(r"[^\W\d_]+(?:['’][^\W\d_]+)?",lambda m:m[0][:1].upper()+m[0][1:].lower(),w)
def decaps(t):
  if re.search(r'[\u3040-\u9fff]',t):return t
  w=t.split(' ');al=[x for x in w if re.search(r"[^\W\d_]{2}",x)];up=[x for x in al if x==x.upper() and re.sub(r"[^\w&-]","",x) not in AC]
  if al and len(up)>=max(2,len(al)*.5):
    return ' '.join((x.lower() if i and x.lower() in SM and x==x.upper() else cap(x)) if x==x.upper() else x for i,x in enumerate(w))
  # einzelne geschriene Wörter
  t=re.sub(r"(?<=[a-z:] )(THE|AND|OF|FOR|GOT|ALL|NOT|OUT|HIS|HER|YOU|AT|IN|ON|TO|IS|A)\b(?= [A-Za-z])",lambda m:m[0].capitalize() if m[0] not in('THE','AND','OF','FOR','AT','IN','ON','TO','A') or t[m.start()-2]==':' else m[0].lower(),t);w=t.split(' ')
  return ' '.join((x.lower() if i and x.lower() in SM and w[i-1]!=w[i-1].upper() else cap(x)) if x==x.upper() and len(re.sub(r"[^A-ZÄÖÜÉ]","",x))>=4 and re.sub(r"[^\w&-]","",x) not in AC else x for i,x in enumerate(w))
def yr(y):
  y=int(y);return y if y>99 else 1900+y if y>30 else 2000+y
def dm(d,m,y):
  d,m,y=int(d),int(m),yr(y)
  if m>12 and d<=12:d,m=m,d
  if not(1<=m<=12 and 1<=d<=31 and 1930<=y<=2026):return None
  return f"{d} {MO[m-1]} {y}"
def dates(t,eu):
  t=re.sub(r"\b((?:19|20)\d\d)[-./ ](0\d|1[0-2])[-./ ]([0-3]\d)\b",lambda m:dm(m[3],m[2],m[1]) or m[0],t)
  t=re.sub(r"\b(\d{1,2})\.(\d{1,2})\.((?:19|20)\d\d|\d\d)\b",lambda m:dm(m[1],m[2],m[3]) or m[0],t)
  f=(lambda m:dm(m[1],m[2],m[3]) or m[0]) if eu else (lambda m:dm(m[2],m[1],m[3]) or m[0])
  t=re.sub(r"\b(\d{1,2})[-/](\d{1,2})[-/]((?:19|20)\d\d|\d\d)\b",f,t)
  t=re.sub(r"\b(\d{1,2}) (\d{1,2}) ((?:19|20)\d\d)\b",f,t)
  t=re.sub(r"\b"+MR+r" (\d{1,2})(?:st|nd|rd|th)?,? ((?:19|20)\d\d)\b",lambda m:dm(m[2],MN[m[1].lower()],m[3]) or m[0],t,flags=re.I)
  t=re.sub(r"\b(\d{1,2})(?:st|nd|rd|th|\.)? (?:of )?"+MR+r",? ((?:19|20)\d\d)\b",lambda m:dm(m[1],MN[m[2].lower()],m[3]) or m[0],t,flags=re.I)
  return t
DR=r"\d{1,2} (?:"+'|'.join(MO)+r") (?:19|20)\d\d"
META=r"vhs|re-?cord(?:ed|ing)|aufnahme|broadcast|airing|commercials?|w/o/c|w/c|incomplete|partial|complete|rescan\w*|restored|remaster\w*|\d{3,4}p|\bhd\b|\bhq\b|upload|re-?up|quality|transfer|digiti[sz]ed|aspect|capture|rip\b|raw|60 ?fps|subs?\b|subtitle\w*|dub\b|synchro|eng sub|imdb|dir:|master|ideal|tape|read\b|archiv\w*|reconstruct\w*|re-construct\w*|bumpers?|continuity|untertitel|ganze folge|full"
def strip_meta(t):
  t=re.sub(r"\bepisodes? with english subtitles( collection)?",'',t,flags=re.I);t=re.sub(r"\s*[-–]?\s*original TV Tokyo broadcast.*$|\s*\(Japanese TV Show\)|\bwrestling blank\b",lambda m:'Wrestling' if 'lank' in m[0] else '',t,flags=re.I)
  t=re.sub(r"\s*[\(\[]([^()\[\]]*)[\)\]]",lambda m:'' if re.search(r"\b(?:"+META+r")",m[1],re.I) and not re.search(r"\bpart\b|episode|ep\.",m[1],re.I) else m[0],t,flags=re.I)
  # angebrochene Klammer am Ende
  if t.count('(')>t.count(')'):t=re.sub(r"\s*\([^()]*$","",t)
  if t.count('[')>t.count(']'):t=re.sub(r"\s*\[[^\[\]]*$","",t)
  for p in (
    r",?\s*(?:\bfull )?\b(?:with|w/|w|\+|and|&|including|incl\.?|mit)\s*(?:the )?(?:original |some |vintage |retro |tv |all |period |most |old )*(?:bumpers?|commercials?|ads|adverts?|promos?|werbung|commercial breaks?|continuity)(?:\s*(?:&|and|,|/|\+)\s*(?:bumpers?|commercials?|ads|promos?|trailers|more))*\b",
    r"\bw/o/c\b",r"\b(?:full |partial |original |complete |near[- ]complete |ideal |home |free |blank |tv |off[- ]?air |off the air )*(?:vhs )?(?:tape )?recordings?\b(?! artist| studio)",
    r"\brecorded (?:off|from|on|in) (?:of )?(?:tv|air|vhs|television|the tv)(?: vhs)?\b",r"\b(?:vhs[- ]?(?:rips?|archive|tapes?|capture|transfer|aufnahmen?|full|dvd|version|recorded))\b",r"\btape rip\b",r"\bVHS\b",
    r"\b(?:full|whole|complete|entire) (?:episodes?|ideal|airings?|broadcasts?|block|film|movie|show|length|tape|series|race broadcasts?|race)\b(?! of)",r"\b(?:original |tv |us |american |partial |early |television )*(?:broadcasts?|airings?)\b(?= *(?:$|[,(–-]|\d{1,2} ))(?<!News Broadcast)(?<!news broadcast)",
    r"\boff[- ]?air\b",r"\bDVD Transfer \d+\b",r"\bre-?upload\b",r"\bEng(?:lish)?[ -]?sub(?:bed|titled|s|titles)?\b(?: episodes?(?: collection)?)?",r"\bwith english subtitles\b",r"\((?:Dt\. Synchro/)?German Dub\)",r"\bauf Deutsch\b",r"\(restored[^)]*\)",
    r"#\w*[A-Za-z]\w*",r"@\w+",r"\bIncomplete\b",r"\bPartial\b",r"\bTaped material\b",r"[🥂★•|]+(?=\s*$)"):t=re.sub(p,' ',t,flags=re.I if 'News Broadcast' not in p else re.I)
  return t
def tidy(t):
  t=re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27bf\ufe0f\u200d]",' ',t);t=t.replace('•',',').replace('`',"'").replace('…','...')
  t=re.sub(r"\s*[|]\s*",", ",t);t=re.sub(r"\(\s*[-–,;:&/. ]*\s*\)|\[\s*[-–,;:&/. ]*\s*\]","",t)
  t=re.sub(r"\(\s*[,;:–-]+\s*","(",t);t=re.sub(r"\s*[,;:–-]+\s*\)",")",t);t=re.sub(r"\(\s+","(",t);t=re.sub(r"\s+\)",")",t)
  t=re.sub(r"\s+([,.:;!?])(?=\s|$)",r"\1",t);t=re.sub(r"([,;:])\s*(?:[,;:]\s*)+",r"\1 ",t);t=re.sub(r"\s+[-–]\s+(?=[-–,])"," ",t);t=re.sub(r",\s*[-–]\s+",", ",t);t=re.sub(r"!{2,}","!",t);t=re.sub(r"\?{2,}","?",t);t=re.sub(r"(?<!\.)\.{2}(?!\.)",".",t)
  t=re.sub(r"\s{2,}"," ",t).strip();t=re.sub(r"^[\s\-–,;:•&/+.]+(?=\S)","",t) if not re.match(r"\.\w",t) else t
  t=re.sub(r"[\s\-–,;:•&/+]+$","",t);t=re.sub(r"(?<!\.)(?<![A-Z])\.$","",t);t=re.sub(r"~","/",t);t=re.sub(r"\s+(?:and|with|on|from|w/|und|mit|the|of|u\.a\.|in)$","",t,flags=re.I) if len(t)>14 else t
  return t
def split_part(t):
  m=re.search(r"(, Part \d+)$",t);return (t[:m.start()],m[1]) if m else (t,'')
def special(t,k,y):
  if k=='y_speed':
    t=re.sub(r"\s*[-–]\s*Part \d+\b","",t)
    m=re.match(r"^(.+?)\s*(?:speed\s?run)?\s*(?:\[[^\]]*\])?\s+by (.+?)\s+in (\d+:\d\d(?::\d\d)?)\b.*?(?: – (.+))?$",t)
    if m:return f"{m[1].strip(' -,')}: {m[2]} in {m[3]}"
    t=re.sub(r" – Games Done Quick$","",t)
  if k=='y_ranger':
    m=re.match(r"^S0*(\d+)E0*(\d+),? (.+)$",t)
    if m:return f"Power Rangers S{m[1]} E{m[2]}: {m[3]}"
  if k=='y_poke':
    m=re.match(r"^(.+?), POK[ÉE]MON – (\d+)$",t)
    if m:return f"Pokémon {m[2]}: {m[1]}"
  m=re.match(r"^(Winx Club) Folge (\d+) ?[-–:] ?(.+?), Staffel (\d+)$",t)
  if m:return f"Winx Club S{m[4]} E{m[2]}: {m[3]}"
  if k=='vhsads' or 'Werbeblock' in t:
    m=re.match(r"^("+DR+r") (.+?) Werbeblock (bei|nach|vor|von|aus|während)?\s*(.*?)(?:\s*Nr\.? ?(\d+))?$",t,re.I)
    if m:return f"{m[2]} Werbeblock"+(f" {m[3].lower()} {m[4]}" if m[3] and m[4] else f" {m[4]}" if m[4] else '')+(f" #{m[5]}" if m[5] else '')+f", {m[1]}"
  if k=='spots_de':
    t=re.sub(r"^(?:19|20)\d[\dx] ","",t);m=re.match(r"^(.+?) \((.+?)\)$",t)
    if m and m[2].lower().split()[0] in m[1].lower():t=m[1]
  t=re.sub(r"^Late Night With Conan O' ?Brien - (\d{4})$",r"Late Night with Conan O'Brien \1",t)
  t=re.sub(r"^rAw TiMe:? ?","Raw Time: ",t);t=re.sub(r"\bSVES\b","Saturday Evening",t)
  t=re.sub(r"^Game Center CX.*?GameCenter CX","GameCenter CX",t);t=re.sub(r"^Most Extreme Elimination Challenge MXC","MXC: Most Extreme Elimination Challenge,",t)
  t=re.sub(r"^RTL2 ?[-–] ?Verschiedene Kinder- und Anime-Programmblöcke.*$","RTL II: Kinder- und Anime-Block",t)
  t=re.sub(r"^\d\d (\d\d) (\d\d) (?=The Jack Benny)","",t)
  t=re.sub(r"\bS ?(\d{1,2}) ?e ?(\d{1,2})\b",r"S\1 E\2",t);t=re.sub(r"\bS0*(\d+) ?E0*(\d+)\b",r"S\1 E\2",t)
  t=re.sub(r"\bO' (?=[A-Z])","O'",t)
  return t
def short(t,n=66,more=' and more'):
  if len(t)<=n:return t
  o=t;m=re.match(r"^(.{14,}?)\s*\([^()]*\)\s*$",t)
  if m and len(m[1])<=n:return tidy(m[1])
  t=re.sub(r"\s*\([^()]{18,}\)","",t)
  if len(t)<=n:return tidy(t)
  P=[m.start() for m in re.finditer(r",\s| [-–/&+] |: |; | and | und |\. ",t)];L=[p for p in P if 18<=p<=n-4]
  if L:
    c=t[:L[-1]];lst=t.count(',')+t.count(' & ')+t.count('/')>=3
    return tidy(c)+(more if lst and not re.search(r"more$",c) else '')
  return tidy(t[:n].rsplit(' ',1)[0])+'...'
EU={'t_aus','t_uk','t_euro','vhsads','t_de','t_devhs','t_deshow','t_rtl2','t_srtl','t_arzdf','h_xmasde'}
def bal(t):
  for a,b in('()','[]'):
    if t.count(a)>t.count(b):
      i=t.rfind(a);t=t[:i]+(t[i+1:] if len(t)-i>40 and 0 else '')
    elif t.count(b)>t.count(a):t=t.replace(b,'')
  return re.sub(r"[\s,;:–-]+$","",t)
OV=[(r"^Japanese(?: Television)? Broadcasts? ?\(.*$","Japanese TV Broadcasts"),(r"^Legends\. Of\. The\. Hidden\. Temple","Legends of the Hidden Temple"),(r"^The\. Halloween\. Tree\..*","The Halloween Tree"),(r"^Takeshi's Castle - Das Original.*$","Takeshi's Castle: Das Original (DSF)"),(r"^Y 2mate\.com ",""),(r"^\] ",""),(r" \d{3}p?\.? ?3gp$",""),(r"^FB Market Box \d+ Tape \d+ ",""),(r"^VHS FB Market Box \d+ Tape \d+ ",""),(r"^Ourworld:","Our World:"),(r"^Japanese Television Broadcasts.*$","Japanese TV Broadcasts"),(r"^Wiki: ","")]
def pretty(t,y,k,n=66,de=False):
  o=t;b,p=split_part(t)
  for a,c in OV:b=re.sub(a,c,b)
  b=b.replace('"" ','"').replace("''",'"')
  auth='';m=re.search(r"( – [^–]{2,40})$",b)
  if m and k in('y_lets','y_speed') and not re.search(r' by .+ in \d|Games Done Quick',b):auth=m[1];b=b[:m.start()]
  b=dates(b,k in EU);b=special(b,k,y);b=re.sub(r"\s*[–-] Teil \d+ ?(?:bis|-) ?\d+\b|\(\d+ ?[-–] ?\d+\)","",b)
  if k=='t_aus':b=re.sub(r"\b[A-Z]{3}-?\d{1,2},? ?","",b);b=re.sub(r" \(("+DR+r")\)$",r", \1",b)
  if not k.startswith('y_') or k in('y_lets','y_speed'):b=strip_meta(b)
  else:b=re.sub(r"#\w+|@\w+|\((?:Dt\. Synchro/)?German Dub\)|\s*I Die Nordreportage$","",b)
  b=tidy(decaps(b))
  # Jahr ins Jahresfeld, wenn der Titel ohne es noch etwas sagt
  m=re.search(r"(?:,? ?[-–]? ?(?:\(((?:19|20)\d\d)\)|((?:19|20)\d\d)))$",b)
  if m:m=dict(g=m[1] or m[2],s=m.start())
  if m and not re.search(DR+r"\)?$",b) and not re.search(r"(?:19|20)\d\d ?[-/–&] ?\(?(?:19|20)?\d\d\)?$",b) and (not y or y==int(m['g'])) and int(m['g'])<=2026:
    c=tidy(b[:m['s']])
    if len(c)>=13 and not re.search(r"\b(?:"+'|'.join(MO)+r"|January|February|March|April|June|July|August|September|October|November|December|since|of|in|year|anno|space|odyssey|millennium|football|mario|fifa|wwf|raw|summer|spring|fall|winter|christmas|halloween|easter)$",c,re.I):b=c;y=int(m['g'])
    elif not y:y=int(m['g'])
  m=re.match(r"^((?:19|20)\d\d),? (?![-–0-9])(.{10,})$",b)
  if m and (not y or y==int(m[1])) and k!='y_cine':b=tidy(m[2]);y=int(m[1])
  b=re.sub(r" \(("+DR+r")\)$",r", \1",b);b=re.sub(r"(?<=\w) - (?="+DR+"$)",", ",b);b=re.sub(r"(?<=[a-zA-Z)]) (?="+DR+"$)",", ",b)
  if len(b)<4 or not re.search(r"\w{2}",b):b=tidy(split_part(o)[0])
  if b and b[0].islower() and not re.match(r"i[A-Z]|e[A-Z]",b):b=b[0].upper()+b[1:]
  b=re.sub(r'\s*\[('+DR+r')\]',r', \1',b)
  b=tidy(short(b,n-len(p) if not auth else n-14,' & mehr' if de else ' and more')) if len(b)>n-len(p) else tidy(b)
  b=bal(b)
  if b in('Japanese','Japanese TV'):b='Japanese TV Broadcasts'
  if len(b)<7 and len(split_part(o)[0])>=12:b=short(tidy(decaps(dates(split_part(o)[0],k in EU))),n-len(p))
  return b+auth+p,y
def polish_all(L):
  ch=0
  for k,v in L.items():
    N={};old=[x[3] for x in v]
    for x in v:
      t,y=pretty(x[3],x[4],k,66,len(x)>6 and x[6]=='de');x.append(t) if 0 else None;N.setdefault(t.lower(),[]).append((x,t,y))
    for g in N.values():
      n=0
      if len(g)>1 and len({x[3] for x,_,_ in g})==len(g):  # durch Kürzen gleich geworden: länger lassen
        h=[(x,*pretty(x[3],x[4],k,104,len(x)>6 and x[6]=='de')) for x,_,_ in g]
        if len({t for _,t,_ in h})>len({t for _,t,_ in g}):g=h
      for x,t,y in g:
        if sum(z[1]==t for z in g)>1:  # gleiche Titel wieder unterscheidbar machen
          ys={z[2] for z in g};b,p=split_part(t)
          if len(ys)==len(g) and y and str(y) not in b:t=f"{b} ({y}){p}"
          elif not p and len({z[0][3] for z in g})==len(g):n+=1;t=f"{b} #{n}"
        ch+=x[3]!=t;x[3]=t;x[4]=y or x[4]
  print('Titel geändert',ch)
  return L
