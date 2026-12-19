import zlib,glob,json,os,sys,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from drs_dump import tags,actions
src=sys.argv[1]; out=sys.argv[2]
res={}
for f in sorted(glob.glob(os.path.join(src,'*.drs'))):
    b=zlib.decompress(open(f,'rb').read()[8:])
    title=None; lines=[]
    for code,t in tags(b):
        if code!=12: continue
        for op,v in actions(t,'cp1254'):
            if op!='push': continue
            if len(v)==2 and v[0]=='lessoninfo': title=v[1]
            if len(v)==3 and v[1]==1 and v[2]=='content': lines.append(v[0])
    name=os.path.basename(f)[:-4]
    res[name]={'title':title,'lines':lines}
json.dump(res,open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
chars=set(''.join(''.join(x['lines']) for x in res.values()))
print(len(res),'lessons; chars:',''.join(sorted(chars)))
