# Version 1.2: neue Sender, Titel, Museum, River Monsters, Weihnachtsmann & Co. KG
import json,re
from title import polish_all,decaps,tidy,short
def ytitle(t):
  t=re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27bf\u2b00-\u2bff\ufe0f\u200d▦]","",t);y=0
  m=re.search(r"\(([^()]*?)((?:19|20)\d\d)\)\s*$",t)
  if m:y=int(m[2]);t=t[:m.start()]
  t=re.sub(r"^(?:[WK][A-Z]{2,3}(?:-TV)?(?: Channel \d+)?(?: \[[^\]]*\])?|(?:NBC|ABC|CBS|PBS) Network|Channel \d+)\s*-\s*","",t.strip())
  t=re.sub(r"\s*-\s*(?:(?:[WK][A-Z]{2,3}(?:-TV)?(?: Channel \d+)?|(?:WLS|WBBM|WMAQ|WGN|WFLD)[^-\"]*)(?: \[[^\]]*\])?)\s*$","",t)
  t=re.sub(r" - (?=[\"“'])",": ",t);t=re.sub(r"\s*\[(?!Part)[^\]]*\]","",t);t=re.sub(r"\((?:inc|first|last|complete|mostly)[^)]*\)","",t,flags=re.I)
  return short(tidy(decaps(t)),72),y
def extend(L):
  G=json.load(open('gapok.json'));TH=json.load(open('th.json'));H=json.load(open('head.json'));bad=0
  mst=[x for x in L['t_comic'] if re.search(r"mst3k|mystery science",x[3],re.I)];L['t_comic']=[x for x in L['t_comic'] if x not in mst]
  G['g_mst']=mst+G['g_mst'];have={(x[0],x[1]) for k,v in L.items() for x in v}
  for k,v in G.items():
    o=[];s=set()
    for x in v:
      q=(x[0],x[1]);h=TH.get(x[0]+'/'+x[1])
      if q in s or (q in have and k!='g_mst') or H.get(x[0]+'/'+x[1]) is False:bad+=1;continue
      if h and k not in('g_seat','g_bob') and (h[0]<3 or h[2]<6):bad+=1;continue
      s.add(q);x=list(x);x[3]=re.sub(r"^MST3K-Broadcast Editions: \d+-","MST3K: ",x[3]);x[3]=re.sub(r"^(MST3K.*?) (?:CC|Comedy Central|Sci-? ?Fi(?: Channel)?)(?: Incomplete)? (\d{4}) \d\d.*$",r"\1 (\2)",x[3],flags=re.I);x[3]=re.sub(r"^mst3k:? ","MST3K: ",x[3],flags=re.I)
      x[3]=re.sub(r"\b(\d{4}) (\d\d) (\d\d) 0?7?3?0?PM$",r"\1-\2-\3",x[3]);x[3]=re.sub(r"^((?:\S+ )?(?:The )?Outer Limits) s(\d+)e(\d+) cbs kyw3 (\d{4}) \d\d$",r"\1 S\2 E\3 (\4)",x[3],flags=re.I);x[3]=re.sub(r"^the outer limits","The Outer Limits",x[3])
      x[3]=re.sub(r"^One Step Beyond ?[,:-]? ?S ?\d* ?E ?\d+ ","One Step Beyond: ",x[3]);x[3]=re.sub(r"^One Step Beyond ?:? ?-? ?",'One Step Beyond: ',x[3]).replace('One Step Beyond: s','One Step Beyond S') if x[3].startswith('One Step') and len(x[3])>18 else x[3]
      x[3]=re.sub(r" \(English Subs\)(?: FINAL EPISODE)?","",x[3]);x[3]=re.sub(r"\((?:DVD|VHS|W/O/C|High Quality|better quality)\)","",x[3],flags=re.I).strip();x[3]=re.sub(r"^Bob Ross - (.+?) \(Season (\d+) Episode (\d+)\)",r"Bob Ross: \1 (S\2 E\3)",x[3])
      if k=='g_mst':
        a,b=x[3].split(': ',1) if ': ' in x[3] else ('',x[3]);b=re.sub(r' \((\d{4})\)$','',b) if x[4] else b
        if b==b.lower():
          from cur import tc;b=tc(b)
        x[3]=(a+': ' if a else '')+b
      if k=='g_bob':x[4]=0
      x[3]=x[3].replace('One Step Beyond: episodes','One Step Beyond').replace('Straned','Stranded')
      if k=='g_doc' and re.search(r'cosmos|stouffer|wild america',x[3],re.I):bad+=1;continue
      o.append(x)
    L[k]=o
  Y=json.load(open('ytx2.json'));yt=lambda i,t,d,y,l:[i,"",d,t,y,1,l,"yt"]
  for x in Y['W']:
    m=re.search(r"Staffel 1 Folge (\d+)",x[1]);t=f"Weihnachtsmann & Co. KG, Folge {m[1]}" if m else re.sub(r"Weihnachtsmann (?:und|&) C[oO]\.? *K[gG]\.?[,: -]*","Weihnachtsmann & Co. KG: ",re.sub(r"\((?:TOGGO.*?)\)","",x[1]));t=re.sub(r": (?:Folge )?(\d+) +",r", Folge \1: ",t);t=re.sub(r"KG: (S1|ganze|Episode)",r"KG, \1",tidy(t));L['h_xmasde'].append(yt(x[0],t,x[2],1997,'de'))
  mus=[];news=[]
  for i,t,d in Y['F']:
    if re.search(r"faith 20|abortion|marijuana|abuse|occult|vineyard|exotic|stripper|trashy|promotional|flashcards|meditation|sod |chlorella|tourism|souvenir|aerobics|camcorder|living room jam|education with|bikes, skate|cctv|runaways|hotline|parade \(incomplete|rape|suicide|murder",t,re.I) or d>4*3600:continue
    n,y=ytitle(t);q=yt(i,n,d,y,'en')
    (news if re.search(r"news|night beat|vote|election|presidential|eyewitness|inaugura",t,re.I) and not re.search(r"special\)|monsters",t,re.I) else mus).append(q)
  L['y_museum']=mus;L['y_musnews']=news;L['y_river']=json.load(open('river.json'));L['y_creep']=json.load(open('creep.json'));L['y_dprk']=[x[:6] if x[6]=='en' else x for x in json.load(open('nk.json'))]
  for x in L['y_river']:x[3]=short(tidy(decaps(re.sub(r"^River Monsters Full Episode - Season (\d+), Episode (\d+) - ",r"River Monsters S\1 E\2: ",x[3]))),72)
  print('neue Sender:',{k:(len(L[k]),round(sum(x[2] for x in L[k])/3600)) for k in list(G)+['y_museum','y_musnews','y_river','y_creep','y_dprk']},'aussortiert',bad)
  return polish_all(L)
