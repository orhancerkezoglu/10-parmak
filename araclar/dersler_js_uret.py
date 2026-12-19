# Ham ders JSON'undan web uygulaması için js/dersler.js üretir.
# Eksik 4 ders (f19, f75, q46, q75) burada yeniden yazılır.
import json,sys,os
src,out=sys.argv[1],sys.argv[2]
d=json.load(open(src,encoding='utf-8'))
EK={
 'f19':('F Klavye, Ders 19',[
  'ak tak tek tük tik mal mul maş taş yaş kaş',
  'Hakan, Hale, Hilmi, Hüseyin hemen haber verdi.',
  'Halil hasta oldu. Hemşire hap getirdi, hepsi geçti.',
  'vvv vvv övö vöv var vur ver vay vaha vakit',
  'ev evi av avcı dev deve sev sevgi kav kavga',
  'ova oval öv övgü kova kovan yuva yuvarlak',
  'avlu evlat vatan vali vida vize veda vefa',
  'Veli evde vazo kırdı. Vali avda yorgun düştü.',
  'Avcı ava gitti, av avcıyı avladı dediler.']),
 'q46':('Q Klavye, Ders 46',[
  '" " " " " " " " " " " " " " " " " " " "',
  '"a"a"a"a"a"a"a"a"a"a"a"a"a"a"a',
  've "  ve "  ve "  ve "  ve "  ve "  ve "  ve "',
  'Ali "Veli" Ali "Veli" Ali "Veli" Ali "Veli"',
  '< < < < < < < < < < < < < < < < < < < <',
  '<a<a<a<a<a<a<a<a<a<a<a<a<a<a<a',
  '> > > > > > > > > > > > > > > > > > > >',
  '3 < 5 ve 7 > 2   3 < 5 ve 7 > 2   3 < 5 ve 7 > 2']),
}
ORTA75=['Resimlerinizi yazdırmak da oldukça kolaydır. Resimlerim',
  'klasöründe yazdırmak istediğiniz fotoğrafları seçin, ardından',
  'Resim Yazdırma Sihirbazı\'nı başlatın. Sihirbaz, kağıt boyutunu',
  've sayfa düzenini seçmenize yardım eder; tek bir sayfaya birden',
  'çok fotoğraf yerleştirebilir ya da baskıyı önizleyebilirsiniz.']
EK['f75']=('Orta Düzey, Ders 75',ORTA75)
EK['q75']=('Orta Düzey, Ders 75',ORTA75)
def norm(l): return l.replace('\u2014','-').replace('\u00ae','').rstrip()
res={}
for k,v in d.items(): res[k]={'t':v['title'],'l':[norm(x) for x in v['lines']]}
for k,(t,l) in EK.items(): res[k]={'t':t,'l':l,'yeni':True}
keys=sorted(res,key=lambda k:(k[0],int(k[1:])))
with open(out,'w',encoding='utf-8') as f:
    f.write('// Otomatik üretildi: araclar/dersler_js_uret.py\n// 194 orijinal ders + yeniden yazılan 4 eksik ders (f19, f75, q46, q75)\n')
    f.write('window.DERSLER = ')
    json.dump({k:res[k] for k in keys},f,ensure_ascii=False,indent=0)
    f.write(';\n')
print(len(res),'ders yazildi')
