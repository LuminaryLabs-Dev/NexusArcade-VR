from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import math,random,json
root=Path(__file__).resolve().parents[1]; path=root/'Assets/GameArtwork'; path.mkdir(exist_ok=True)
games=[('NXA-000001','Blood Maiden','#a34653'),('NXA-000002','Bubble Raft Assault','#438fb9'),('NXA-000003','Bumble Beez','#c9ae3e'),('NXA-000004','Chroma Break','#b06adb'),('NXA-000005','Gothic Revolt','#927eaf'),('NXA-000006','Knockout Circuit','#ce8150'),('NXA-000007','Rift Runner','#2bd5d5'),('NXA-000008','The Long Haul','#a89769'),('NXA-000009','Stormbound: Shelter Run','#467fb9'),('NXA-000010','Wrong Floor','#829b71'),('NXA-000011','Moonline Express','#7a8dc7'),('NXA-000013','Salvage Workbench','#bf8c55'),('NXA-000014','Soundstage','#ca7aa9'),('NXA-000015','Last Call Café','#c38467'),('NXA-000016','Rooftop Rescue','#78b3c4')]
font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
for i,(gid,title,color) in enumerate(games):
 d=path/gid;d.mkdir(exist_ok=True)
 for kind,size in [('screen',(960,540)),('marquee',(1024,180)),('side',(768,960))]:
  w,h=size; im=Image.new('RGB',size,(9,15,22)); dr=ImageDraw.Draw(im); rng=random.Random(i*13+3)
  # distinct original graphic identity with inset linework, title and motif
  dr.rectangle((8,8,w-9,h-9),outline=color,width=max(2,w//170)); dr.rectangle((18,18,w-19,h-19),outline='#4b4a43',width=1)
  if kind!='marquee':
   cx,cy=w*.5,h*.39; r=min(w,h)*.27
   for n in range(8):
    rr=r*(.42+n*.1);dr.arc((cx-rr,cy-rr,cx+rr,cy+rr),i*23+n*25,i*23+n*25+220,fill=color,width=2)
   shape=3+i%6; pts=[(cx+math.cos(k*math.tau/shape+i)*r*.55,cy+math.sin(k*math.tau/shape+i)*r*.55) for k in range(shape)];dr.polygon(pts,outline=color,width=5)
   for n in range(35):
    x=rng.randrange(30,w-30); y=rng.randrange(30,int(h*.67));dr.ellipse((x,y,x+2,y+2),fill=color)
  fs=min(int(h*.28),int(w/(max(10,len(title))*.55))) if kind=='marquee' else min(int(h*.10),int(w/(max(10,len(title))*.58)))
  f=ImageFont.truetype(font,max(12,fs));
  while dr.textlength(title,font=f)>w*.86 and fs>12:
   fs-=1;f=ImageFont.truetype(font,fs)
  y=h*.48 if kind=='marquee' else h*.74; dr.text((w/2,y),title,font=f,anchor='mm',fill='#f4eedc')
  f2=ImageFont.truetype(regular,max(10,int(h*.055 if kind=='screen' else h*.09 if kind=='marquee' else h*.026)))
  dr.text((w/2,h*.88 if kind!='marquee' else h*.78),f'NEXUS ARCADE  /  {i+1:02}',font=f2,anchor='mm',fill=color)
  im.save(d/(kind+'.png'))
(root/'source/games.json').write_text(json.dumps([dict(id=x[0],title=x[1],accent=x[2]) for x in games],indent=2))
