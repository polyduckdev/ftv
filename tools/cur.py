import re,json,os
KILL='speed frag t_fire t_elev t_drive vj t_avant t_fish hack home t_sign t_cab skate t_pclearn'.split()
G=re.compile(r"slide ?show|long ?play|gameplay|screen ?saver|wallpaper|no commentary|home movies?:|collection: \d|^\d{5,6}S?$|^\d{4,6}[A-Z]?:|\bcan \d{4,5}\b|music mix|loop tape|instagram|penthouse|\+18|viols d|7h9|pagan invasion|lustful|iPod|4K (restor|project)|ice cubes|adults? only|3D test|demo reel|teaser|shiftpop|MacMost|Vlad And Niki|Daniel Larson|360 ?°|Minecraft Pocket|color signal|comp3d|2025|stream \||^10/|Shocker Internet",re.I)
D={
't_gamevhs':r"Evangelion|Morton Jankel|Milk Junkie|3DS eShop",'t_arcade':r"^The Cheat$|Arabic|Cinematech",
't_tech':r"phish|test tube|shadowchaser|NWA |lettermen|converge|ghost in the machine|plan b|psychedelia|LSD|Rage Vault|Y2K PAX|Speed Racer|Dark Side|^Y2K \(USA",
't_para':r"Art Bell|Reich|In Search Of America|Noah|アニメ|Liao Zhai|Chasing Ghosts|Tv Serial|Iranian|Hudson Valley|Das 3",
't_work':r"Self Hypnosis|System 7",'t_howto':r"Keeping Up|Timbuctoo|Hancock|Phil Cool",
't_weather':r"LIVE 9/4|Space Station|Storm Riders?|Debby|When Weather Changed",
't_race':r"Pinchcliffe|Fin dub|AJW|Sega",'t_skatev':r"Bicivoladores",
't_coast':r"Barbie|Wiggles|Kidsongs|^Sing Along Songs, Beach|Winter 1990|Here Comes a Roller|Home movie",
't_space':r"Cosmos \(A Personal|Voyager|Voyag|Pink Shock|25th Anniv|Star Voy",
't_parade':r"Fireworks Woman|Shalom|Bullwinkle|Rotten|HOWARD STERN|New Years Evil|The Boys Wanted|Rinse",
't_hallo':r"HALLOWEEN II 1987|HorrorHabit|BUYER|Fan Recre|^Halloween Special$|Safety Edu",
't_late':r"secret late|Pom-Pom",'t_shop':r"Instructional Tapes|INSP|Integra|More You Know",
't_fit':r"Linnea|Blondie|avonlea|everyday workout|Pregnancy|Penthouse",'t_blank':r"Tangerine|Sick Creation",
't_comic':r"Cartoon Cartoon|Nickelodeon|Duckman|Cartoon Network|Grown Ups",
't_rtl2':r"Chambao|Disney Junior|Little Einst|Curious George|Hugglemon|Lion Guard|Four Junior|Inmortal|1st Annual|Dalmatian|MockingBird",
't_deshow':r"anime|Lembi|기가|Giga Tribe",'t_prime':r"Hokuto|Tick Live|In 2025|Yt 1s",
't_de':r"Jimmy Neutron|Alwin|The Day After|Mon Colle|In Living|VHS FB",
't_fantasy':r"Forbin|Long Swift|Electra Woman|Red Dragon|Four Star|Telephone Time|My Hero|Nike|Wake of|Dragon Lives|Arthur Was a|Miss Robin|Little Princess|One Step|Flash Gordon|Ivan The|Make Me Not|Fairy Snow Queen|Goldmaker$",
't_monster':r"Killer Dill|Made Me a Killer|Phantom of China|Giant of Mar|42nd|Phantom Patrol|Midnight Phantom|Swamp Women|Phantom Express|Bat Masterson|Ma Barker|Invisible Avenger|of the Range|Snow Queen|Beach Girls",
'anim':r"4232|visual machine|da Vinci|Canada 2017|AlJazari|Bitmap|Surround|Staring|Foolproof|Open Source Movies|Mineways",
'stopmo':r"How a Watch|Just Imagine|ONE: A Space|Auto-Lite|Pedestrian|Live and Let|Round and Round|Laff|Making Of|Scooby|Les Roses|Backwards|Reflector|Dope",
'demo':r"Twitter|Select ?BGM|Tips&Tricks|X-Rated|Jenna|Self-Preserv|^Drift$",
'machin':r"Dance Movie|Dracula|Hardcore|Teenagers!|Chemical",
'nature':r"Revival of|One Got Fat|Kittens|Motivation|Chevrolet|Trichinosis|Triple Good|Television Com|Crossroads|#Bfl|school|road",
'fly':r"Stamps|Travel/Cities|The Bridge|Big Bounce|News Footage|Clips",'city':r"Columbia Revolt|Distant Drummer|Break And|For the Living|Hope Is|Let Us Break",
'science':r"Despotism|Powers of Congress|Man and His|Nagasaki|Any Questions|Librarian",'rail':r"Beef|State Fair|New Horizons|Days of Our|California and",
't_euro':r"Nos Amours|Paradis|Viols|Hasni|^\d{4} \d\d \d\d |Panama|Cazafant|Digimon|Nós Vamos|Winnie",
't_uk':r"September 11|Pavarotti|Walking with|WCYB|WTBS|Disney Channel",'xmas':r"Santa Fe|South of Santa|Arthur H",'tvclass':r"Batteries|Wishbone",
'comedy':r"Scarlet|Sing A Song|Three Stooges|Royal Wedding",'t_sport':r"WKYC",'t_mech':r"Evangelion|Fairly|The Movie 1981",'t_kaiju':r"4K|2000: Mill|HBO VHS|Bambi|Final E",
't_jp':r"オウム",'t_toon':r"Road Runner|4Kids Dragon|Destiny",'t_90':r"I Love The 90s|OJ Simpson",
}
KEEP={'t_feed':r"surfing|Boresight|satellite|DX|C-Band",'t_soap':r"World Turns|Another World|Santa Barbara 19|Santa Barbara \(|Guiding|General Hosp|Soaps"}
D.update({
't_jreal':r"Game Center CX (S\d|Season|Specials)|Let's Play With|Shichi Henge series$",'t_rtl2x':r'x',
't_laugh':r"Roseanne Show|Winnie|Behind The Scenes|Superbowl|Reality|Barney|Segments|simpsons.*(tapped|game)|alfred|alf (laylah|poier)|chapelle hill|der film",
't_sat':r"Road Runner Vs|Toonami|TotallySpies.*Part [5-9]",'t_mtv':r"Dream Theater",
't_comic2':r"x",
'h_shark':r"interactive|^Shark Week$|Dr\. Kiki|Came Early|Ratings|Paul de Gelder|RT Immersion|Alien Planet|HGTV|Body Story|Sphinx|Arthur C Clarke|Movie Magic|Aliens Are|Boomerang|Extreme Alaska|Ice Age|Asylum|Animal Face|Human Blood|ISO",
'h_easter':r"This or That|Two Disc|Wixie|HO Easter|home video|TOY STORY|Horizon|Hope TV|KIRO|Granada|Bed Bug|2010 DVD|Watch: Easter|Sri Lanka|Retaliation",
'h_valentine':r"Love Gods|10cc|AVerySpecial|OVERFLOW|Khullja|Jackson 5|Life_Of|Hamtaro",
'h_july':r"Fiedler|Boston Pops Play|New Sound|Gaite|Christmas At|My Arthur|Sesame|Cablevision|FXM|Heavy Me|19891001|NITE FLIGHT|Evening At",
'h_thanks':r"George|Beavis|AVerySpecial|Howard|Reading Budd|Leominster|Rehoneyed|Ozzie|DVD Transfer 220|Emmy|Retro Turkey|NFL",
'h_nye':r"Patch Adams|Millennium Bug|Songs of Praise|Talking It|Vortex|Phish|Hit Parade|Bozo|The Italian Job|^Millennium 2000$|Bug",
'h_summer':r"Storm|Whip Nae|Searsmont|Labor Day \(2007|Radio Shack|NEWSBREAK|Strip|Metallica|undercover",
'h_hallo2':r"Mock|Side A",
't_srtl':r"trailer|^Walt Disney Gooffy$",
})
KEEP['h_xmasde']=r"nikolaus|peanuts|muppets|weihnachtsprogramm|werbe|werbung|Lustige Weihnachten"
D['t_xmas']=r"Cartoon Marathon|Top 10|Best Coke|YouTube Playlist|SCROOGE Marathon|Household|Insider";D['t_hallo']+=r"|Mock|Side A|Jim's"
SOUNDLESS={'silent','t_defilm','rubber','y_cine'}
AN=[('Samstagmorgen auf WUSI 1985','Saturday morning on WUSI 1985'),('Harmony Gold Filme','Harmony Gold films'),('Gundam 0080 & mehr','Gundam 0080 and more'),('Giant Robot Week mit Robotech','Giant Robot Week with Robotech')]
def clean(t):
  for a,b in AN:t=t.replace(a,b)
  t=re.sub(r"\bTeil (\d+)$",r"Part \1",t)
  t=re.sub(r"\(SUPER RARE\) ?|\s*\(?\bISO files?\b\)?|\s*\[?deinterlaced\]? MKV file|\bcomplete & video\b|\.avi$|^Yt \d?s?\.com ?|\b(VHS ?Rip|VHSRip)\b|\(\s*\)|★\S*|\b480p\b|\s*\(\.\)","",t,flags=re.I)
  t=re.sub(r"\(\s+","(",t);t=re.sub(r"\(\s*\)","",t);t=re.sub(r"\s{2,}"," ",t).strip(' -–,|•&.')
  return t or 'Untitled'
MO='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
SM={'a','an','and','the','of','in','on','at','to','for','vs','with','or','by','from','und','der','die','das'}
def tc(t):
  w=t.split();return ' '.join(y if i and y.lower() in SM else y[:1].upper()+y[1:] for i,y in enumerate(w))
def polish(t):
  o=t;part=re.search(r"(, Part \d+)$",t);tail=part[1] if part else '';t=t[:len(t)-len(tail)]
  t=re.sub(r"\.(avi|mp4|mkv|flv|mpg)\b","",t,flags=re.I)
  m=re.match(r"^(.+?) - (\d{4})-(\d\d|XX)-(\d\d|XX)(?: (\d\d:\d\d))?\s*\[?[\dhms ]*VHS [A-Z]P\]?$",t)
  if m:
    d=(f"{int(m[4])} " if m[4]!='XX' else '')+(MO[int(m[3])-1]+' ' if m[3]!='XX' else '')+m[2];return f"{m[1]}, {d}"+(f", {m[5]}" if m[5] else '')+tail
  m=re.match(r"^\[? ?(?:Bikkuri\] ?)?(?:Downtown )?Gaki No Tsukai \((\d{4}) \d\d \d\d\) # ?\d+ (?:SP )?(.+)$",t,re.I)
  if m:return f"Gaki no Tsukai: {m[2]} ({m[1]})"+tail
  t=re.sub(r"\[ ?Xvi ?D[^\]]*\]|\[ ?Bikkuri ?\]|\[(SomethingAwful ?GCCX[^\]]*|SA[- ]?GCCX[^\]]*|Kotaku|Clover|Fixed|TV-Nihon|W/O/C|ALL ENG SUBS[^\]]*)\]|\((Last update|HQ ISO|BQ)[^)]*\)","",t,flags=re.I)
  t=re.sub(r"^Game ?Center CX (?:- )?S\d\dE\d\d ?-? ?","GameCenter CX: ",t)
  m=re.match(r"^mst3k[ :-]*(.+?)(?: incomplete)?(?: (?:cc|comedy central))?(?: incomplete)? ((?:19|20)\d\d)(?: \d\d)*(?: \d+pm)?$",t,re.I)
  if m:return f"MST3K: {tc(m[1])} ({m[2]})"+tail
  t=re.sub(r"^MST3K[ -]+","MST3K: ",t,flags=re.I)
  if re.search(r"80s Japanese comm|90s Japanese comm",t):
    y=re.search(r"(19\d\d)年?",t.split('年代',1)[-1]) or re.search(r"(19\d\d)",t);n=re.search(r"#\s?(\d+)|その ?(\d+)",t);return f"Japanese Commercials"+(f" #{n[1] or n[2]}" if n else '')+(f" ({y[1]})" if y else '')+tail
  t=re.sub(r"^(?:Blank VHS Tape|BLANK VHS|VHS Tape|Used Blank VHS To DVD|Tape #\d+|Beta #\d+)\s*[-:]?\s+(?=\S{3})","",t)
  t=re.sub(r"^((?:19|20)\d\d)[ .-](\d\d)[ .-](\d\d)\s*-?\s*(.{6,})$",r"\4 (\1)",t)
  t=re.sub(r"^(.{6,}?),? ((?:19|20)\d\d) (?:0\d|1[0-2])(?: [0-3]\d)?$",r"\1 (\2)",t)
  t=re.sub(r"\bSP No Laughing","No Laughing",t)
  t=re.sub(r'^[/\-. ]+(14\.-ei )?','',t);t=re.sub(r'((?:19|20)\d\d\b.*?) \((?:19|20)\d\d\)$',lambda m:m[1] if m[0][-5:-1] in m[1] else m[0],t)
  t=re.sub(r'^MST3K: Broadcast Editions: \d+-','MST3K: ',t);t=re.sub(r'^Cbc-y2k$|^cbc-y2k$','CBC: Y2K',t);t=re.sub(r'Tape (\d) Part (\d) Copy 2007 ','Mystery Tape \\1.\\2: ',t);t=re.sub(r'Tape (\d) Copy 2007 ','Mystery Tape \\1: ',t)
  if 'elephants dream' in t.lower():t='Elephants Dream'
  if t==t.lower() and re.search(r"[a-z]{3}",t):t=tc(t)
  t=re.sub(r"\[\s*\]|\(\s*\)","",t);t=re.sub(r"\s{2,}"," ",t).strip(' -–,|•:.')
  return (t or o)+tail if t else o
def norm(t):
  t=t.lower();p=re.findall(r"part \w+|\d+",t)
  return re.sub(r"[^a-z\u3040-\u9fff]","",re.sub(r"\(.*?\)|\bthe\b|\ba\b|\band\b|part \w+","",t))+'|'+'.'.join(p)
def curate(L,keys):
  Q=json.load(open('qual.json')) if os.path.exists('qual.json') else {}
  # Verschieben
  from add import add;L=add(L)
  pc=[x for x in L.get('t_pclearn',[]) if re.search(r"Windows 95 Video|To The Internet|Animation Magic|AOL America|Computer Programme",x[3])];L['t_tech']=L['t_tech']+pc
  hu=[x for x in L['t_de'] if re.search(r"RTL Klub|felvételek|Híradó|\bMSAT\b",x[3])];L['t_de']=[x for x in L['t_de'] if x not in hu]
  for x in hu:
    if len(x)<7:x.append('hu')
    x[6]='hu'
  L['t_euro']+=hu
  jp=[x for x in L['vhsads'] if re.search(r"[\u3040-\u9fff]",x[3])];L['vhsads']=[x for x in L['vhsads'] if x not in jp]
  for x in jp:
    if len(x)<7:x.append('ja')
    else:x[6]='ja'
  L['t_jp']+=jp[:14]
  L['t_tech']=sorted(L['t_tech'],key=lambda x:x[3])
  n0=sum(map(len,L.values()));st=0
  TH=json.load(open('th.json')) if os.path.exists('th.json') else {}
  for k in list(L):
    if k in KILL:del L[k];continue
    yt=lambda x:len(x)>7
    o=[];seen=set()
    for x in L[k]:
      if yt(x):o.append(x);continue
      t=x[3]
      if G.search(t) or (k in D and re.search(D[k],t,re.I)) or (k in KEEP and not re.search(KEEP[k],t,re.I)):continue
      if not x[5] and k not in SOUNDLESS:continue
      h=TH.get(x[0]+'/'+x[1])
      if h and k not in SOUNDLESS and (h[0]<3 or h[2]<6):st+=1;continue
      q=Q.get(x[0])
      if q and q[0] and k not in SOUNDLESS|{'ads','horror','scifi'}:
        m,v,r=q
        if max(m)<1.0 and not(v and max(v)>.6 and k in('cc','netcafe','t_news')):st+=1;continue
        if r and max(r)<25 and len(r)>1:st+=1;continue
      if x[2]<90 and k not in('ads','vhsads','drivein','music','spots_de','rubber','cartoon'):continue
      x[3]=clean(t);z=norm(x[3])
      if z in seen:continue
      seen.add(z);o.append(x)
    L[k]=o
  for k,v in L.items():
    for x in v:
      if len(x)<8:x[3]=polish(x[3])
  print('gekürzt',n0,'->',sum(map(len,L.values())),'davon Standbild/stumm gemessen',st)
  for k in list(L):
    if len(L[k])<6 and k not in('y_merlin','y_toggo'):print('klein:',k,len(L[k]))
  return L
