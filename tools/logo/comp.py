from PIL import Image,ImageDraw,ImageFilter,ImageChops
import numpy as np,os
PAL=os.environ.get('PAL','a');T=Image.open(os.environ.get('TVP','tv.png')).convert('RGBA');T=T.crop(T.getbbox());F=Image.open('ftv.png').convert('RGBA');F=F.crop(F.getbbox())
BG={'a':((255,214,84),(255,146,38),(255,240,150),(255,96,80)),'b':((126,214,255),(38,132,232),(214,246,255),(120,110,255)),'c':((70,205,190),(14,112,132),(160,245,225),(255,190,90))}
def bg(w,h):
  a,b,hl,c=BG[PAL]
  y,x=np.mgrid[0:h,0:w].astype(np.float32);x/=w;y/=h;t=np.clip((x*.35+y*.95),0,1)[...,None];o=np.array(a)*(1-t)+np.array(b)*t
  g=np.exp(-(((x-.3)*w/h)**2+(y-.45)**2)/.16)[...,None]*.5;o=o*(1-g)+np.array(hl)*g;g2=np.exp(-(((x-1.0)*w/h)**2+(y-1.05)**2)/.28)[...,None]*.5;o=o*(1-g2)+np.array(c)*g2
  return Image.fromarray(np.clip(o+np.random.default_rng(1).normal(0,.7,o.shape),0,255).astype(np.uint8)).convert('RGBA')
def put(B,I,h,cx,cy,sh=.5):
  w=round(I.width*h/I.height);I=I.resize((w,h),Image.LANCZOS);x=round(cx-w/2);y=round(cy-h/2)
  S=Image.new('RGBA',B.size);m=Image.new('RGBA',I.size,(60,24,10,0));m.putalpha(I.getchannel('A').point(lambda v:int(v*sh)));S.alpha_composite(m,(max(0,x),max(0,y+round(h*.05)))) if x>=0 and y+round(h*.05)+h<=B.height else S.paste(m,(x,y+round(h*.05)),m)
  B.alpha_composite(S.filter(ImageFilter.GaussianBlur(h*.045)));L=Image.new('RGBA',B.size);L.paste(I,(x,y));B.alpha_composite(L)
def banner(w,h):
  W,H=w*2,h*2;B=bg(W,H);put(B,T,round(H*.93),W*.5,H*.478);return B.resize((w,h),Image.LANCZOS).convert('RGB')
def icon(n,r=.225):
  B=bg(n*2,n*2);put(B,T,round(n*2*.86*T.height/T.width),n*1.0,n*.98);B=B.resize((n,n),Image.LANCZOS)
  if r:
    m=Image.new('L',(n*4,n*4));ImageDraw.Draw(m).rounded_rectangle((0,0,n*4-1,n*4-1),n*4*r,fill=255);B.putalpha(m.resize((n,n),Image.LANCZOS))
  return B
R='../apk/res/'
for d,w in(('drawable-xhdpi',320),('drawable-xxhdpi',480),('drawable-xxxhdpi',640)):os.makedirs(R+d,exist_ok=True);banner(w,w*9//16).save(R+d+'/banner.png')
if os.path.exists(R+'drawable-nodpi/banner.png'):os.remove(R+'drawable-nodpi/banner.png')
icon(192).save(R+'mipmap-xxxhdpi/icon.png');bg(432,432).convert('RGB').save(R+'drawable-nodpi/icon_bg.png')
f=Image.new('RGBA',(864,864));put(f,T,round(510*T.height/T.width),432,428);f.resize((432,432),Image.LANCZOS).save(R+'drawable-nodpi/icon_fg.png')
# kleines Symbol für Benachrichtigungen: weiße Silhouette
n=Image.new('L',(96*4,96*4));d=ImageDraw.Draw(n);d.rounded_rectangle((40,130,344,340),56,fill=255);d.line((192,130,118,50),fill=255,width=26);d.line((192,130,266,50),fill=255,width=26);d.ellipse((96,28,140,72),fill=255);d.ellipse((244,28,288,72),fill=255);d.rounded_rectangle((78,168,254,302),36,fill=0);d.ellipse((282,182,314,214),fill=0);d.ellipse((282,236,314,268),fill=0);n=n.resize((96,96),Image.LANCZOS);z=Image.new('RGBA',(96,96),(255,255,255,0));z.putalpha(n);os.makedirs(R+'drawable-xxxhdpi',exist_ok=True);z.save(R+'drawable-xxxhdpi/note.png')
icon(512).save('icon512.png');banner(1280,720).save('banner.png');t=T.copy();t.thumbnail((900,900));t.save('tv_t.png');
o=Image.new('RGB',(1300,900),(32,32,36));o.paste(banner(960,540),(10,10));i=icon(280);o.paste(i,(990,10),i);j=icon(96);o.paste(j,(990,310),j);k=icon(48);o.paste(k,(1110,310),k);o.paste(banner(320,180),(10,570));o.paste(z,(1180,310),z);c=bg(220,220);q=f.resize((330,330));c.alpha_composite(q.crop((55,55,275,275)));o.paste(c,(400,570));o.save('show.png')
