# Smaller copies of the pictures for phones (lean.js asks for them): an iPhone
# closes a page that takes too much memory. python3 -I scan/phone.py <site root>
import sys,os
from PIL import Image
root=sys.argv[1]
SIZE={'dal.webp':.5,'dur.webp':.5,'agacha.webp':.5,'leaves.webp':.5,'akash.webp':.625,'village/labels.jpg':.5,'market/rickshaw-art.jpg':.5}
for n in ['ghash_nor.jpg','mati_nor.jpg','pich_nor.jpg','chhal_nor.jpg','khosha.jpg','lota.jpg','chal.jpg']:SIZE[n]=.5
for m in ['moss','deyal','brick','plank','sheet','earth']:
    for k in ['n','arm','h']:SIZE['market/%s%s.jpg'%(m,k)]=.5
def small(im,k):
    size=(round(im.width*k),round(im.height*k))
    if im.mode!='RGBA':return im.convert('RGB').resize(size,Image.LANCZOS)
    # Colour and outline each by itself, or the leaves get dark rims; a cut-out loses
    # its fine points when it shrinks, so the outline is made a little fuller.
    a=im.getchannel('A').resize(size,Image.BOX).point(lambda v:min(255,int(v*1.18)))
    c=im.convert('RGB').resize(size,Image.LANCZOS);c.putalpha(a);return c
total=0
for n,k in SIZE.items():
    src=os.path.join(root,n)
    if not os.path.exists(src):print('none',n);continue
    im=Image.open(src)
    if max(im.size)<=512:print('small already',n,im.size);continue
    dst=os.path.join(root,'phone',n);os.makedirs(os.path.dirname(dst),exist_ok=True);out=small(im,k)
    out.save(dst,**({'quality':88,'exact':True} if n.endswith('webp') else {'quality':88}));total+=os.path.getsize(dst);print(n,im.mode,im.size,'->',out.size)
print('KB',total//1024)
print(repr(sorted(os.path.relpath(os.path.join(d,f),os.path.join(root,'phone')) for d,_,fs in os.walk(os.path.join(root,'phone')) for f in fs)))
