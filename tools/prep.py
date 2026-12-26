import json
data=json.load(open('cache/data.json'))
v14={d['id']:d for d in data['v14']['dishes']}
v13=data['v13']
CUIS={'مصري':'Egyptian','شامي':'Levantine','خليجي':'Gulf','عراقي':'Iraqi','مغاربي':'North African','تركي':'Turkish','إيراني':'Persian','هندي':'Indian','صيني':'Chinese','إيطالي':'Italian','فرنسي':'French','إسباني':'Spanish','يوناني':'Greek','أمريكي':'American','مكسيكي':'Mexican','ياباني':'Japanese','كوري':'Korean','إنجليزي':'British','ألماني':'German','بورمي':'Burmese'}
CAT={'فطار وعشا':'breakfast or supper dish','أطباق رئيسية':'main course','مقبلات وسلاطات':'starter or salad','مشويات':'grilled dish','عيش ومعجنات':'bread or pastry','بحري':'seafood dish','حلويات':'sweet dessert','مشروبات':'drink'}
CUIS_PRI=['مصري','شامي','خليجي','عراقي','مغاربي']
CAT_PRI=['فطار وعشا','أطباق رئيسية','مشويات','مقبلات وسلاطات','عيش ومعجنات','بحري','حلويات','مشروبات']
def key(d):
    c=d.get('cuisine',''); g=d.get('category','')
    return (0 if d['id'] in {r['id'] for r in v13} else 1,
            CUIS_PRI.index(c) if c in CUIS_PRI else 9,
            CAT_PRI.index(g) if g in CAT else 9,
            d['name'])
v13order=[r['id'] for r in v13]
order=[i for i in v13order if i in v14]+[d['id'] for d in sorted(v14.values(), key=key) if d['id'] not in set(v13order)]
order=[i for i in order if i in v14]
# dedupe keep order
seen=set(); final=[]
for i in order:
    if i in seen: continue
    seen.add(i); final.append(i)
def prompt(d):
    name=' '.join(w.capitalize() for w in d['id'].replace('-',' ').split())
    cu=CUIS.get(d.get('cuisine',''),'Arab'); cat=CAT.get(d.get('category',''),'dish')
    return ('Professional food photography of %s, a traditional %s %s, served on a simple ceramic plate, '
            'natural side daylight, shallow depth of field, warm home-kitchen mood, appetizing and realistic, '
            'no text, no watermark, no people, no hands.') % (name, cu, cat)
plan=[{'id':i,'name':v14[i]['name'],'prompt':prompt(v14[i]),'in_v13':i in v13order} for i in final]
json.dump(plan, open('gen/priority.json','w'), ensure_ascii=False, indent=1)
print('total', len(plan), 'v13-first', sum(1 for p in plan if p['in_v13']))
print(json.dumps(plan[:3], ensure_ascii=False, indent=1))
