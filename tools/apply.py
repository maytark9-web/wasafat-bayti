import json, os, subprocess, shutil
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.environ.get('SITE_ROOT','/workspace/wasafat-bayti'); GEN=os.environ.get('GEN_DIR',os.path.join(HERE,'gen'))
approved=json.load(open(GEN+'/approved.json'))   # {"id": "path to source image"}
LABEL='صورة توضيحية مولّدة بالذكاء الاصطناعي، مش صورة حقيقية للطبق.'
def conv(src,dst,fmt,w=900,q=80):
    subprocess.run(['convert',src,'-resize','%dx%d>'%(w,w),'-strip','-quality',str(q),fmt+':'+dst],check=True)
def rep(t,old,new,label):
    assert t.count(old)==1, '%s: %d hits for %r'%(label,t.count(old),old[:60])
    return t.replace(old,new)
def patch_once(t,old,new,label,marker):
    if marker in t: return t
    return rep(t,old,new,label)

# ---------- v14 ----------
p=ROOT+'/v14/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('<script id="data"'); j=s.find('</script>', i)
D=json.loads(s[s.find('>',i)+1:j]); by={d['id']:d for d in D['dishes']}
n=0
for did,src in approved.items():
    if did not in by: continue
    if by[did].get('photo'): print('skip v14 (has photo):',did); continue
    conv(src, ROOT+'/v14/images/%s.webp'%did, 'webp')
    by[did]['photo']='images/%s.webp'%did; by[did]['ai']=True; n+=1
s=s[:s.find('>',i)+1]+json.dumps(D,ensure_ascii=False,separators=(',',':'))+s[j:]
# label on recipe page
s=patch_once(s, """'<span class="printnote">هيفتح نافذة الطباعة، اختار «حفظ كـ PDF».</span></div></div></div>';""",
        """'<span class="printnote">هيفتح نافذة الطباعة، اختار «حفظ كـ PDF».</span></div></div></div>';
    if (d.ai) h += '<p class="note">%s</p>';""" % LABEL, 'v14 recipe label', 'd.ai')
# label in print sheet
s=patch_once(s, """var credit = d.photo ? '' : '<p class="credit">رسم توضيحي للطبق، مفيش صورة متاحة.</p>';""",
        """var credit = d.ai ? '<p class="credit">%s</p>' : (d.photo ? '' : '<p class="credit">رسم توضيحي للطبق، مفيش صورة متاحة.</p>');""" % LABEL, 'v14 print label', 'd.ai ?')
# css
s=patch_once(s, ".wrap { max-width:1040px;", ".note { margin:0 0 10px; font-size:12px; color:var(--ink2); }\n.wrap { max-width:1040px;", 'v14 css', '.note {')
open(p,'w',encoding='utf-8').write(s)
shutil.copyfile(p, ROOT+'/v14/wasafat-bayti.html')

# ---------- v13 ----------
p=ROOT+'/v13/app.js'
s=open(p,encoding='utf-8').read()
s=patch_once(s, """          '<div class="action-row">' +""",
        """          (r.ai ? '<p class="note">%s</p>' : '') +
          '<div class="action-row">' +""" % LABEL, 'v13 label', 'r.ai')
open(p,'w',encoding='utf-8').write(s)
p=ROOT+'/v13/style.css'
s=open(p,encoding='utf-8').read()
if '.note{' not in s: s=s.rstrip()+'\n.note{margin:0 0 14px;font-size:12px;color:#7a6a5d}\n'
open(p,'w',encoding='utf-8').write(s)
# v13 data
p=ROOT+'/v13/recipes.json'
rec=json.load(open(p)); by13={r['id']:r for r in rec}; m=0
for did,src in approved.items():
    if did not in by13: continue
    if by13[did].get('image'): print('skip v13 (has image):',did); continue
    conv(src, ROOT+'/v13/images/%s.jpg'%did, 'jpeg')
    by13[did]['image']='images/%s.jpg'%did; by13[did]['ai']=True; m+=1
json.dump(rec, open(p,'w'), ensure_ascii=False, separators=(',',':'))
subprocess.run(['python3','/workspace/imgwork/rebuild_standalone.py'],check=True)
print('applied v14',n,'v13',m)
