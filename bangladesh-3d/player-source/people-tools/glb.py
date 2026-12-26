import json,struct,numpy as np,io
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,p):
        d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];s.j=json.loads(d[20:20+n]);s.b=bytearray(d[28+n:])
    def view(s,i):
        v=s.j['bufferViews'][i];o=v.get('byteOffset',0);return bytes(s.b[o:o+v['byteLength']])
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or n*t().nbytes
        r=np.ndarray((a['count'],n),t,bytes(s.b),o,(st,t().nbytes)).copy()
        return r/np.iinfo(t).max if a.get('normalized') else r
    def prim(s): return s.j['meshes'][0]['primitives'][0]
    def attr(s,k): return s.acc(s.prim()['attributes'][k])
    def tri(s): return s.acc(s.prim()['indices']).reshape(-1,3).astype(int)
    def img(s,i): return np.array(Image.open(io.BytesIO(s.view(s.j['images'][i]['bufferView']))).convert('RGB'))
    def tex(s,i): t=s.j['textures'][i];return t['source'] if 'source' in t else t['extensions']['EXT_texture_webp']['source']
    def add(s,data,**k):
        while len(s.b)%4:s.b.append(0)
        s.j['bufferViews'].append(dict(buffer=0,byteOffset=len(s.b),byteLength=len(data),**k));s.b+=data;return len(s.j['bufferViews'])-1
    def setattr(s,k,arr):
        a=np.asarray(arr);t={'float32':5126,'uint8':5121,'uint16':5123,'uint32':5125}[a.dtype.name];v=s.add(a.tobytes(),target=34963 if k=='indices' else 34962)
        e=dict(bufferView=v,componentType=t,count=len(a),type={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[a.shape[1]])
        if k=='POSITION':e.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        s.j['accessors'].append(e);n=len(s.j['accessors'])-1
        if k=='indices':s.prim()['indices']=n
        else:s.prim()['attributes'][k]=n
        return e
    def setimg(s,i,im,q=88):
        f=io.BytesIO();Image.fromarray(im).save(f,'WEBP',quality=q,method=5);s.j['images'][i]['bufferView']=s.add(f.getvalue());s.j['images'][i]['mimeType']='image/webp'
    def save(s,p):
        while len(s.b)%4:s.b.append(0)
        s.j['buffers'][0]['byteLength']=len(s.b);j=json.dumps(s.j).encode();j+=b' '*(-len(j)%4)
        open(p,'wb').write(struct.pack('<4sII',b'glTF',2,20+8+len(j)+len(s.b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(s.b),0x4E4942)+s.b)
