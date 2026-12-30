import json,re,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
SITE=os.environ.get('SITE_ROOT','/workspace/wasafat-bayti')
GEN=os.environ.get('GEN_DIR',os.path.join(HERE,'gen'))
h=open(SITE+'/v14/index.html',encoding='utf-8').read()
d=json.loads(re.search(r'<script id="data"[^>]*>(.*?)</script>',h,re.S).group(1))
dishes=d['dishes'] if isinstance(d,dict) else d
by={x['id']:x for x in dishes}
have={x['id'] for x in dishes if x.get('photo')}
pri=json.load(open(GEN+'/priority.json'))
miss=[p for p in pri if p['id'] not in have]
N=int(sys.argv[1]) if len(sys.argv)>1 else 12
nxt=miss[:N]
json.dump(nxt,open(GEN+'/next.json','w'),ensure_ascii=False,indent=1)
CUIS={'مصري':'Egyptian','شامي':'Levantine','خليجي':'Gulf','عراقي':'Iraqi','مغاربي':'North African','تركي':'Turkish','إيراني':'Persian','هندي':'Indian','صيني':'Chinese','إيطالي':'Italian','فرنسي':'French','إسباني':'Spanish','يوناني':'Greek','أمريكي':'American','مكسيكي':'Mexican','ياباني':'Japanese','كوري':'Korean','إنجليزي':'British','ألماني':'German','بورمي':'Burmese','روسي':'Russian','أوزبكي':'Uzbek','كمبودي':'Cambodian','برتغالي':'Portuguese','بولندي':'Polish','تايلاندي':'Thai','إندونيسي':'Indonesian','لاوسي':'Lao','نمساوي':'Austrian','فيتنامي':'Vietnamese','كازاخي':'Kazakh','تونسي':'Tunisian','بيروفي':'Peruvian','كولومبي':'Colombian','كاميروني':'Cameroonian','كونغولي':'Congolese','مجري':'Hungarian','فلبيني':'Filipino','باكستاني':'Pakistani','برازيلي':'Brazilian','تشيكي':'Czech','سويدي':'Swedish','سويسري':'Swiss','أفغاني':'Afghan','موزمبيقي':'Mozambican','أنغولي':'Angolan','جواتيمالي':'Guatemalan','سلفادوري':'Salvadoran','هندوراسي':'Honduran','زامبي':'Zambian','نيكاراغوي':'Nicaraguan','هولندي':'Dutch','بلجيكي':'Belgian','ماليزي':'Malaysian','كوبي':'Cuban','أرجنتيني':'Argentinian','جورجي':'Georgian','بنمي':'Panamanian','طاجيكي':'Tajik','إيرلندي':'Irish','دنماركي':'Danish','نرويجي':'Norwegian','فنلندي':'Finnish','صربي':'Serbian','بلغاري':'Bulgarian','روماني':'Romanian','كرواتي':'Croatian','بنغلاديشي':'Bangladeshi','سريلانكي':'Sri Lankan','جزائري':'Algerian','كندي':'Canadian','فنزويلي':'Venezuelan','مالطي':'Maltese','سلوفيني':'Slovenian','قيرغيزي':'Kyrgyz','أوكراني':'Ukrainian','بوسني':'Bosnian','سنغافوري':'Singaporean','نيجيري':'Nigerian','جامايكي':'Jamaican','سلوفاكي':'Slovak','ليتواني':'Lithuanian','تركماني':'Turkmen','ألباني':'Albanian','نيبالي':'Nepali','ليبي':'Libyan','إثيوبي':'Ethiopian','جنوب أفريقي':'South African','بورتوريكي':'Puerto Rican','ترينيدادي':'Trinidadian','تشيلي':'Chilean','إكوادوري':'Ecuadorian','أسترالي':'Australian','نيوزيلندي':'New Zealand','فيجي':'Fijian','آيسلندي':'Icelandic','لاتفي':'Latvian','كيني':'Kenyan','دومينيكي':'Dominican','أوروجوياني':'Uruguayan','بوليفي':'Bolivian','سامواني':'Samoan','أرميني':'Armenian','إستوني':'Estonian','هايتي':'Haitian','باهامي':'Bahamian','سوداني':'Sudanese','غاني':'Ghanaian','لوكسمبورغي':'Luxembourgish','بربادوسي':'Barbadian','صومالي':'Somali','سينغالي':'Senegalese','هاوايي':'Hawaiian','كوستاريكي':'Costa Rican','باراغوايي':'Paraguayan','إريتري':'Eritrean','تنزاني':'Tanzanian','تاهيتي':'Tahitian','إيفواري':'Ivorian','مدغشقري':'Malagasy','موريشي':'Mauritian','زيمبابوي':'Zimbabwean','أوغندي':'Ugandan','رواندي':'Rwandan','كاب فيردي':'Cape Verdean','بوتسواني':'Botswanan','ناميبي':'Namibian'}
STYLE='three-quarter overhead view, natural window light from the left, warm wooden table, matte ceramic plate, shallow depth of field, soft shadows, rich appetizing colors, editorial food photography, no text, no watermark, no logos, no people, no hands.'
DRINKSTYLE='eye-level view, tall clear glass on a warm wooden table, natural window light from the left, condensation on the glass, shallow depth of field, soft shadows, rich appetizing colors, editorial drink photography, no text, no watermark, no logos, no people, no hands.'
def build(x):
    cu=CUIS.get(x.get('cuisine',''),'')
    cat=x.get('category','')
    if cat=='مشروبات':
        kind='traditional %s drink'%cu; style=DRINKSTYLE
    elif cat=='حلويات':
        kind='traditional %s sweet'%cu; style=STYLE
    elif cat=='عيش ومعجنات':
        kind='traditional %s bread'%cu; style=STYLE
    elif cat=='مقبلات وسلطات':
        kind='traditional %s starter'%cu; style=STYLE
    else:
        kind='traditional %s %s'%(cu, 'main course')
        style=STYLE
    if not cu: kind=kind.replace('traditional  ','a traditional ')
    ing=', '.join(x.get('ingredients',[])[:6])
    return ('Professional food photography of %s (%s), a %s. %s Ingredients: %s. %s'
            % (x['name'], x['id'].replace('-',' '), kind, x.get('desc',''), ing, style))
os.makedirs(GEN+'/prompts',exist_ok=True)
for p in nxt:
    x=by[p['id']]
    open(GEN+'/prompts/%s.txt'%p['id'],'w').write(build(x))
print('prepared',len(nxt),'missing_total',len(miss))
print('\n'.join(p['id']+' | '+p['name']+' | '+by[p['id']].get('category','') for p in nxt))
