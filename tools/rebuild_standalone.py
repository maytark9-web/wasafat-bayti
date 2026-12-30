import json
import os
ROOT=os.environ.get('SITE_ROOT','/workspace/wasafat-bayti')
rec=json.load(open(ROOT+'/v13/recipes.json'))
app=open(ROOT+'/v13/app.js',encoding='utf-8').read()
p=ROOT+'/v13/wasafat-bayti.html'
t=open(p,encoding='utf-8').read()
# data
i=t.find('window.RECIPES_DATA = '); j=t.find('</script>', i)
t=t[:i]+'window.RECIPES_DATA = '+json.dumps(rec,ensure_ascii=False,separators=(',',':'))+'\n'+t[j:]
# app code
k=t.find('<script>', t.find('window.RECIPES_DATA')); e=t.rfind('</script>')
assert k>0 and e>k
t=t[:k+8]+app+t[e:]
# note css
if '.note{' not in t:
    assert t.count('</style>')==1
    t=t.replace('</style>', '.note{margin:0 0 14px;font-size:12px;color:#7a6a5d}\n</style>')
open(p,'w',encoding='utf-8').write(t)
print('standalone rebuilt', len(t))
