import zlib,struct,sys
def tags(b):
    # b = uncompressed body after 8-byte header
    nbits=b[0]>>3; rectbytes=(5+4*nbits+7)//8
    p=rectbytes+4
    while p<len(b):
        h=struct.unpack('<H',b[p:p+2])[0]; p+=2
        code=h>>6; ln=h&63
        if ln==63: ln=struct.unpack('<I',b[p:p+4])[0]; p+=4
        yield code,b[p:p+ln]; p+=ln
        if code==0: break
def dec(x,enc):
    try: return x.decode('utf-8')
    except UnicodeDecodeError: return x.decode('cp1254')
def actions(a, enc):
    p=0; pool=[]; ops=[]
    while p<len(a):
        op=a[p]; p+=1
        if op==0: break
        data=b''
        if op>=0x80:
            ln=struct.unpack('<H',a[p:p+2])[0]; p+=2; data=a[p:p+ln]; p+=ln
        if op==0x88:
            n=struct.unpack('<H',data[:2])[0]; pool=data[2:].split(b'\x00')[:n]; pool=[dec(x,enc) for x in pool]
            ops.append(('pool',pool)); continue
        if op==0x96:
            q=0; vals=[]
            while q<len(data):
                t=data[q]; q+=1
                if t==0: e=data.index(b'\x00',q); vals.append(dec(data[q:e],enc)); q=e+1
                elif t==1: vals.append(struct.unpack('<f',data[q:q+4])[0]); q+=4
                elif t in (2,3): vals.append(None)
                elif t==4: vals.append(('reg',data[q])); q+=1
                elif t==5: vals.append(bool(data[q])); q+=1
                elif t==6: vals.append(struct.unpack('<d',data[q+4:q+8]+data[q:q+4])[0]); q+=8
                elif t==7: vals.append(struct.unpack('<i',data[q:q+4])[0]); q+=4
                elif t==8: vals.append(pool[data[q]]); q+=1
                elif t==9: vals.append(pool[struct.unpack('<H',data[q:q+2])[0]]); q+=2
            ops.append(('push',vals)); continue
        ops.append((hex(op),data))
    return ops
if __name__=='__main__':
    d=open(sys.argv[1],'rb').read(); b=zlib.decompress(d[8:])
    for code,t in tags(b):
        if code==12:
            for o in actions(t,sys.argv[2] if len(sys.argv)>2 else 'utf-8'): print(o)
