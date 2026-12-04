"""Build original, versioned educational guide. No customer data or external services."""
from pathlib import Path
import json,hashlib,os
from datetime import datetime,timezone
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.pdfbase.pdfdoc import PDFString
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
root=Path(__file__).resolve().parents[1]
source=json.loads((root/'reading-core/content/birth-chart-foundations.json').read_text())
# Edition date, not wall-clock execution time, keeps the published bytes stable.
os.environ['SOURCE_DATE_EPOCH']=str(int(datetime.fromisoformat(source['date']).replace(tzinfo=timezone.utc).timestamp()))
regular=next((Path(p) for p in [os.getenv('REPORT_FONT_PATH',''),'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','/System/Library/Fonts/Supplemental/Arial.ttf'] if p and Path(p).is_file()),None)
if not regular:raise RuntimeError('A licensed Unicode font is required')
pdfmetrics.registerFont(TTFont('Guide',str(regular)))
out=root/'reading-core/public/shop';out.mkdir(parents=True,exist_ok=True)
manifest={'id':source['id'],'version':source['version'],'releaseStatus':'pending-review','files':{}}
for lang in ['en','es','de','ru']:
 d=source[lang];filename=f'birth-chart-foundations-{lang}.pdf';path=out/filename
 c=canvas.Canvas(str(path),pagesize=(595.28,841.89),pageCompression=1,invariant=1)
 c.setTitle(d['title']);c.setAuthor('Karma Life Design');c.setSubject(d['subtitle']);c.setCreator('Karma Life Design publishing');c._doc.Catalog.Lang=PDFString(lang)
 def para(text,x,y,width=483,size=10,leading=15,color='#253952'):
  p=Paragraph(escape(text),ParagraphStyle('copy',fontName='Guide',fontSize=size,leading=leading,textColor=color))
  _,h=p.wrap(width,740);p.drawOn(c,x,y-h);return y-h
 for index,page in enumerate(d['pages']):
  c.setFillColorRGB(.973,.961,.941);c.rect(0,0,595.28,841.89,fill=1,stroke=0)
  c.setStrokeColorRGB(.61,.46,.24);c.setLineWidth(.7);c.line(56,770,539,770)
  para('KARMA LIFE DESIGN',56,800,size=10);para(f'{d["badge"]} · 1.0',56,785,size=7,color='#7b5b2e')
  y=para(page['title'],56,742,size=24,leading=29)-16
  y=para(page['intro'],56,y,size=10.4,leading=16)-18
  if page.get('fields'):
   for field in page['fields']:
    y=para(field,56,y,size=9,leading=13)-19
    c.setStrokeColorRGB(.78,.74,.66);c.line(56,y,539,y);y-=12
  for title,body in page.get('sections',[]):
   y=para(title,56,y,size=12.3,leading=17)-7
   y=para(body,56,y,size=10.1,leading=15.4)-17
  y=para(page['prompt'],56,y,size=10,leading=15,color='#7b5b2e')-12
  if index==3:y=para(d['references'],56,y,size=7.6,leading=10.4)-8
  if y<108:raise RuntimeError(f'Guide content exceeds page: {lang}/{index+1} ({y})')
  c.setStrokeColorRGB(.82,.78,.70);c.line(56,94,539,94)
  para(d['disclaimer'],56,82,size=7.3,leading=9.7)
  para(d['rights'],56,45,width=440,size=6.9,leading=9)
  para(f'{index+1} / 4',500,45,width=39,size=8)
  c.showPage()
 c.save();data=path.read_bytes();manifest['files'][lang]={'filename':filename,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'pages':4}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
