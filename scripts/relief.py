"""由 Natural Earth（公有领域）生成地图底图的细节：海深、城区、山脉阴影、地名。
用法：python scripts/relief.py 目录
目录里放 ne_10m_bathymetry_{K_200,I_2000,G_4000}、ne_50m_urban_areas、ne_50m_geography_marine_polys、
ne_50m_geography_regions_polys、ne_50m_rivers_lake_centerlines、ne_10m_populated_places 各一份 .geojson，
地形晕渲图 SR_50M.tif，以及 inception.json（Wikidata 编号对应建城年，查 P571 得到）。阴影需要 Pillow 和 numpy。

Natural Earth 自带的中文名繁简混杂，这里的海、山、河用人工校订的译名，城市名改动见 FIX。
"""
import json, math, sys
from pathlib import Path

D, SRC = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'src'
load = lambda n: json.loads((D / f'ne_{n}.geojson').read_text(encoding='utf8'))['features']
get = lambda f, k: f['properties'].get(k) or f['properties'].get(k.lower())

# 原名: (中文, 英文, 出现级别)。级别越小越早出现
SEA = {
    'Mediterranean Sea': ('地中海', 'Mediterranean Sea', 1), 'Caribbean Sea': ('加勒比海', 'Caribbean Sea', 1), 'Gulf of Mexico': ('墨西哥湾', 'Gulf of Mexico', 1),
    'Arabian Sea': ('阿拉伯海', 'Arabian Sea', 1), 'Bay of Bengal': ('孟加拉湾', 'Bay of Bengal', 1), 'South China Sea': ('南海', 'South China Sea', 1),
    'Philippine Sea': ('菲律宾海', 'Philippine Sea', 1), 'Sea of Okhotsk': ('鄂霍次克海', 'Sea of Okhotsk', 1), 'Bering Sea': ('白令海', 'Bering Sea', 1),
    'Coral Sea': ('珊瑚海', 'Coral Sea', 1), 'Tasman Sea': ('塔斯曼海', 'Tasman Sea', 1), 'Hudson Bay': ('哈得孙湾', 'Hudson Bay', 1), 'Barents Sea': ('巴伦支海', 'Barents Sea', 1),
    'Weddell Sea': ('威德尔海', 'Weddell Sea', 1), 'Ross Sea': ('罗斯海', 'Ross Sea', 1), 'Norwegian Sea': ('挪威海', 'Norwegian Sea', 1), 'Gulf of Guinea': ('几内亚湾', 'Gulf of Guinea', 1),
    'Black Sea': ('黑海', 'Black Sea', 2), 'Caspian Sea': ('里海', 'Caspian Sea', 2), 'Red Sea': ('红海', 'Red Sea', 2), 'Persian Gulf': ('波斯湾', 'Persian Gulf', 2),
    'Sea of Japan': ('日本海', 'Sea of Japan', 2), 'East China Sea': ('东海', 'East China Sea', 2), 'Yellow Sea': ('黄海', 'Yellow Sea', 2), 'North Sea': ('北海', 'North Sea', 2),
    'Baltic Sea': ('波罗的海', 'Baltic Sea', 2), 'Bay of Biscay': ('比斯开湾', 'Bay of Biscay', 2), 'Labrador Sea': ('拉布拉多海', 'Labrador Sea', 2), 'Baffin Bay': ('巴芬湾', 'Baffin Bay', 2),
    'Gulf of Alaska': ('阿拉斯加湾', 'Gulf of Alaska', 2), 'Greenland Sea': ('格陵兰海', 'Greenland Sea', 2), 'Mozambique Channel': ('莫桑比克海峡', 'Mozambique Channel', 2),
    'Celebes Sea': ('苏拉威西海', 'Celebes Sea', 2), 'Java Sea': ('爪哇海', 'Java Sea', 2), 'Banda Sea': ('班达海', 'Banda Sea', 2), 'Andaman Sea': ('安达曼海', 'Andaman Sea', 2),
    'Arafura Sea': ('阿拉弗拉海', 'Arafura Sea', 2), 'Kara Sea': ('喀拉海', 'Kara Sea', 2), 'Laptev Sea': ('拉普捷夫海', 'Laptev Sea', 2), 'Beaufort Sea': ('波弗特海', 'Beaufort Sea', 2),
    'Drake Passage': ('德雷克海峡', 'Drake Passage', 2), 'Scotia Sea': ('斯科舍海', 'Scotia Sea', 2), 'Great Australian Bight': ('大澳大利亚湾', 'Great Australian Bight', 2),
    'Gulf of Thailand': ('泰国湾', 'Gulf of Thailand', 3), 'Gulf of Aden': ('亚丁湾', 'Gulf of Aden', 3), 'Gulf of Oman': ('阿曼湾', 'Gulf of Oman', 3), 'English Channel': ('英吉利海峡', 'English Channel', 3),
    'Irish Sea': ('爱尔兰海', 'Irish Sea', 3), 'Adriatic Sea': ('亚得里亚海', 'Adriatic Sea', 3), 'Aegean Sea': ('爱琴海', 'Aegean Sea', 3), 'Ionian Sea': ('伊奥尼亚海', 'Ionian Sea', 3),
    'Tyrrhenian Sea': ('第勒尼安海', 'Tyrrhenian Sea', 3), 'Gulf of Bothnia': ('波的尼亚湾', 'Gulf of Bothnia', 3), 'Gulf of Finland': ('芬兰湾', 'Gulf of Finland', 3), 'White Sea': ('白海', 'White Sea', 3),
    'Golfo de California': ('加利福尼亚湾', 'Gulf of California', 3), 'Gulf of Carpentaria': ('卡奔塔利亚湾', 'Gulf of Carpentaria', 3), 'Sulu Sea': ('苏禄海', 'Sulu Sea', 3), 'Timor Sea': ('帝汶海', 'Timor Sea', 3),
    'Bo Hai': ('渤海', 'Bohai Sea', 3), 'Taiwan Strait': ('台湾海峡', 'Taiwan Strait', 3), 'Gulf of Tonkin': ('北部湾', 'Beibu Gulf', 3), 'Korea Strait': ('朝鲜海峡', 'Korea Strait', 3),
    'Inner Sea': ('濑户内海', 'Seto Inland Sea', 4), 'Bristol Channel': ('布里斯托尔湾', 'Bristol Channel', 4), 'Strait of Malacca': ('马六甲海峡', 'Strait of Malacca', 3), 'Balearic Sea': ('巴利阿里海', 'Balearic Sea', 3),
    'Golfe du Lion': ('利翁湾', 'Gulf of Lion', 4), 'Gulf of Saint Lawrence': ('圣劳伦斯湾', 'Gulf of St. Lawrence', 3), 'Gulf of Maine': ('缅因湾', 'Gulf of Maine', 4), 'Strait of Gibraltar': ('直布罗陀海峡', 'Strait of Gibraltar', 4),
    'Río de la Plata': ('拉普拉塔河口', 'Río de la Plata', 3), 'Straits of Florida': ('佛罗里达海峡', 'Straits of Florida', 3), 'Chesapeake Bay': ('切萨皮克湾', 'Chesapeake Bay', 4)}
LAND = {
    'ALPS': ('阿尔卑斯山', 'Alps', 2), 'HIMALAYAS': ('喜马拉雅山脉', 'Himalayas', 1), 'ANDES': ('安第斯山脉', 'Andes', 1), 'ROCKY MOUNTAINS': ('落基山脉', 'Rocky Mountains', 1),
    'URAL MOUNTAINS': ('乌拉尔山脉', 'Ural Mountains', 1), 'CAUCASUS MTS.': ('高加索山脉', 'Caucasus', 2), 'GREAT DIVIDING RANGE': ('大分水岭', 'Great Dividing Range', 2), 'TIAN SHAN': ('天山', 'Tian Shan', 2),
    'PLATEAU OF TIBET': ('青藏高原', 'Tibetan Plateau', 1), 'GOBI DESERT': ('戈壁', 'Gobi Desert', 2), 'AMAZON BASIN': ('亚马孙平原', 'Amazon Basin', 1), 'CONGO BASIN': ('刚果盆地', 'Congo Basin', 2),
    'ETHIOPIAN HIGHLANDS': ('埃塞俄比亚高原', 'Ethiopian Highlands', 2), 'ZAGROS MOUNTAINS': ('扎格罗斯山脉', 'Zagros Mountains', 2), 'ALTAY MOUNTAINS': ('阿尔泰山脉', 'Altai Mountains', 2),
    'GREATER KHINGAN RANGE': ('大兴安岭', 'Greater Khingan', 2), 'PAMIRS': ('帕米尔高原', 'Pamirs', 3), 'HINDU KUSH': ('兴都库什山脉', 'Hindu Kush', 3), 'KARAKORAM RA.': ('喀喇昆仑山脉', 'Karakoram', 3),
    'KUNLUN MOUNTAINS': ('昆仑山脉', 'Kunlun Mountains', 2), 'ATLAS MOUNTAINS': ('阿特拉斯山脉', 'Atlas Mountains', 2), 'APPALACHIAN MTS.': ('阿巴拉契亚山脉', 'Appalachians', 2), 'ALASKA RANGE': ('阿拉斯加山脉', 'Alaska Range', 2),
    'BRAZILIAN HIGHLANDS': ('巴西高原', 'Brazilian Highlands', 2), 'CENTRAL SIBERIAN PLATEAU': ('中西伯利亚高原', 'Central Siberian Plateau', 1), 'MONGOLIAN PLATEAU': ('蒙古高原', 'Mongolian Plateau', 2),
    'DECCAN PLATEAU': ('德干高原', 'Deccan Plateau', 2), 'RUB’ AL KHALI': ('鲁卜哈利沙漠', "Rub' al Khali", 2), 'KALAHARI DESERT': ('卡拉哈迪沙漠', 'Kalahari Desert', 2), 'DRAKENSBERG': ('德拉肯斯山脉', 'Drakensberg', 3),
    'QUILIAN MOUNTAINS': ('祁连山', 'Qilian Mountains', 3), 'Lesser Khingan Range': ('小兴安岭', 'Lesser Khingan', 3), 'Nan Ling Mts.': ('南岭', 'Nanling', 3), 'Wuyi Mts.': ('武夷山', 'Wuyi Mountains', 3), 'Taihang Mts.': ('太行山', 'Taihang Mountains', 3),
    'Qinling Mountains': ('秦岭', 'Qinling', 3), 'YUNGUI PLATEAU': ('云贵高原', 'Yunnan–Guizhou Plateau', 3), 'SICHUAN BASIN': ('四川盆地', 'Sichuan Basin', 3), 'TARIM BASIN': ('塔里木盆地', 'Tarim Basin', 2), 'Loess Plateau': ('黄土高原', 'Loess Plateau', 3),
    'WESTERN GHATS': ('西高止山脉', 'Western Ghats', 3), 'KJØLEN MOUNTAINS': ('斯堪的纳维亚山脉', 'Scandinavian Mountains', 2), 'CARPATHIAN MOUNTAINS': ('喀尔巴阡山脉', 'Carpathians', 3), 'APPENNINI': ('亚平宁山脉', 'Apennines', 3),
    'PYRENEES': ('比利牛斯山脉', 'Pyrenees', 3), 'Dinaric Alps': ('迪纳拉山脉', 'Dinaric Alps', 4), 'Balkan Mts.': ('巴尔干山脉', 'Balkan Mountains', 4), 'SIERRA MADRE OCCIDENTAL': ('西马德雷山脉', 'Sierra Madre Occidental', 3), 'COLORADO PLATEAU': ('科罗拉多高原', 'Colorado Plateau', 3),
    'DESIERTO DE ATACAMA': ('阿塔卡马沙漠', 'Atacama Desert', 3), 'NAMIB DESERT': ('纳米布沙漠', 'Namib Desert', 3), 'GREAT SANDY DESERT': ('大沙沙漠', 'Great Sandy Desert', 2), 'GREAT VICTORIA DESERT': ('维多利亚大沙漠', 'Great Victoria Desert', 2),
    'THAR DESERT': ('塔尔沙漠', 'Thar Desert', 3), 'SYRIAN DESERT': ('叙利亚沙漠', 'Syrian Desert', 3), 'GARAGUM DESERT': ('卡拉库姆沙漠', 'Karakum Desert', 3), 'QIZILQUM DESERT': ('克孜勒库姆沙漠', 'Kyzylkum Desert', 3),
    'NUBIAN DESERT': ('努比亚沙漠', 'Nubian Desert', 3), 'LIBYAN DESERT': ('利比亚沙漠', 'Libyan Desert', 3), 'SOUTHERN ALPS': ('南阿尔卑斯山脉', 'Southern Alps', 3), 'VERKHOYANSK RANGE': ('上扬斯克山脉', 'Verkhoyansk Range', 2),
    'KAZAKH UPLAND': ('哈萨克丘陵', 'Kazakh Uplands', 2), 'Transantarctic Mountains': ('横贯南极山脉', 'Transantarctic Mountains', 1)}
RIVER = {
    'Chang Jiang': ('长江', 'Yangtze', 2), 'Yangtze': ('长江', 'Yangtze', 2), 'Huang': ('黄河', 'Yellow River', 2), 'Nile': ('尼罗河', 'Nile', 2), 'Amazonas': ('亚马孙河', 'Amazon', 2), 'Mississippi': ('密西西比河', 'Mississippi', 2),
    'Donau': ('多瑙河', 'Danube', 3), 'Danube': ('多瑙河', 'Danube', 3), 'Rhein': ('莱茵河', 'Rhine', 4), 'Rhine': ('莱茵河', 'Rhine', 4), 'Volga': ('伏尔加河', 'Volga', 2), 'Congo': ('刚果河', 'Congo', 2), 'Ganges': ('恒河', 'Ganges', 3), 'Mekong': ('湄公河', 'Mekong', 3),
    'Niger': ('尼日尔河', 'Niger', 3), 'Zambezi': ('赞比西河', 'Zambezi', 3), 'Indus': ('印度河', 'Indus', 3), 'Lena': ('勒拿河', 'Lena', 2), 'Yenisey': ('叶尼塞河', 'Yenisei', 2), 'Ob': ('鄂毕河', 'Ob', 2), 'Amur': ('黑龙江', 'Amur', 3), 'Heilong Jiang': ('黑龙江', 'Amur', 3),
    'Dnieper': ('第聂伯河', 'Dnieper', 3), 'Dnipro': ('第聂伯河', 'Dnieper', 3), 'Seine': ('塞纳河', 'Seine', 4), 'Loire': ('卢瓦尔河', 'Loire', 4), 'Elbe': ('易北河', 'Elbe', 4), 'Thames': ('泰晤士河', 'Thames', 4), 'Euphrates': ('幼发拉底河', 'Euphrates', 3), 'Tigris': ('底格里斯河', 'Tigris', 3),
    'Paraná': ('巴拉那河', 'Paraná', 3), 'Orinoco': ('奥里诺科河', 'Orinoco', 3), 'Missouri': ('密苏里河', 'Missouri', 3), 'Yukon': ('育空河', 'Yukon', 3), 'Mackenzie': ('马更些河', 'Mackenzie', 3), 'Darling': ('达令河', 'Darling', 3), 'Murray': ('墨累河', 'Murray', 3)}

# 自动算出的位置偏了的，在这里指定
SPOT = {'德雷克海峡': (-65, -58.5), '直布罗陀海峡': (-5.6, 35.95), '南海': (114.5, 14), '阿尔卑斯山': (9.6, 46.6), '安第斯山脉': (-69.8, -31.5), '阿拉伯海': (64, 14), '挪威海': (2, 68), '青藏高原': (88.5, 33.5), '利比亚沙漠': (24.5, 25.5),
        '亚平宁山脉': (13.6, 42.6), '白海': (37.5, 65.4), '加利福尼亚湾': (-111.5, 27), '红海': (38, 21), '比斯开湾': (-4.5, 45.3), '英吉利海峡': (-2, 50.1), '德拉肯斯山脉': (29, -29), '马六甲海峡': (100.4, 3.6), '朝鲜海峡': (129.2, 34.5), '波斯湾': (51.5, 26.9)}

# 城市：英文名 或 “英文名/国家”: 中文名；空串表示不收
FIX = {
    'Washington,  D.C.': '华盛顿', 'Frankfurt': '法兰克福', 'Auckland': '奥克兰', 'Ho Chi Minh City': '胡志明市', 'Dar es Salaam': '达累斯萨拉姆', 'Ahmedabad': '艾哈迈达巴德', 'Gaborone': '哈博罗内', 'Nur-Sultan': '阿斯塔纳',
    'San José': '圣何塞', 'Kingston': '金斯敦', 'Kingstown': '金斯敦', 'Buffalo': '布法罗', 'Sacramento': '萨克拉门托', 'Guatemala City': '危地马拉城', 'Managua': '马那瓜', 'Praia': '普拉亚', 'Churchill': '丘吉尔', 'Juneau': '朱诺', 'Norfolk': '诺福克',
    'Oklahoma City': '俄克拉何马城', 'El Paso': '埃尔帕索', 'Reno': '里诺', 'Rochester': '罗切斯特', 'Baton Rouge': '巴吞鲁日', 'Djibouti': '吉布提', 'Kigali': '基加利', 'Gaza City': '加沙', 'Port Elizabeth': '伊丽莎白港', 'Victoria/Seychelles': '维多利亚',
    'Kassala': '卡萨拉', 'Naypyidaw': '内比都', 'Kochi': '科钦', 'Kozhikode': '卡利卡特', 'Varanasi': '瓦拉纳西', 'Shiraz': '设拉子', 'Hami': '哈密', 'Hailar': '海拉尔', 'Shache': '莎车', 'Jinxi': '葫芦岛', 'Bose': '百色', 'Leh': '列城', 'Kitwe': '基特韦',
    'Banda Aceh': '班达亚齐', 'Bandar Lampung': '班达楠榜', 'Gorontalo': '哥伦打洛', 'Ternate': '特尔纳特', 'Sundsvall': '松兹瓦尔', 'George/South Africa': '乔治', 'George Town': '乔治市', 'Timbuktu': '廷巴克图', 'Valencia/Spain': '瓦伦西亚', 'Mbabane': '姆巴巴内',
    'Nizhneyansk': '下扬斯克', 'Cruzeiro do Sul': '南克鲁塞罗', 'Lubango': '卢班戈', 'Port Hedland': '黑德兰港', 'Katherine': '凯瑟琳', 'Nalchik': '纳尔奇克', 'Incheon': '仁川', 'Gwangju': '光州', 'Daejeon': '大田', 'Puerto Ayacucho': '阿亚库乔港', 'Dund-Us': '科布多',
    'Tucumán': '图库曼', 'Bariloche': '巴里洛切', 'Vladivostok': '符拉迪沃斯托克（海参崴）', 'Khabarovsk': '哈巴罗夫斯克（伯力）', 'Blagoveshchensk': '布拉戈维申斯克（海兰泡）', 'Rostov': '顿河畔罗斯托夫', 'Petropavlovsk-Kamchatsky': '堪察加彼得罗巴甫洛夫斯克', 'Utqiaġvik': '巴罗',
    'Milan': '米兰', 'Hamilton': '哈密尔顿', 'Mérida/Venezuela': '梅里达', 'Bern': '伯尔尼', 'Miami': '迈阿密', 'Griffith': '', 'Fort Good Hope': '', 'Taloyoak': '', "N'Délé": '', 'Batagay': '', 'Fianarantsoa': '', 'Gulu': '', 'Ayoun el Atrous': '', 'Santiago/Dominican Republic': '', 'Los Angeles/Chile': '',
    'Narsarsuaq': '', 'Kalaburagi': '', 'Raba': '', 'Tmassa': '', 'Cottica': '', 'Niamey/Niger/4': '', 'Sydney/Canada': '', 'Vancouver/United States of America': '', 'Portland/Australia': '', 'Burlington': '', 'Arctic Bay': '', 'Chokurdakh': '', 'Santa Cruz/Dominica': '', 'Bukachacha': '', 'Ambarchik': '', 'Ugolnye Kopi': '', 'Karratha': '', 'Windorah': '', 'Manukau': '', 'Delhi': '德里', 'Santo Domingo': '圣多明各'}
ENGLISH = {'Washington,  D.C.': 'Washington, D.C.', 'Xian': "Xi'an", 'Shenyeng': 'Shenyang', 'Nur-Sultan': 'Astana', 'København': 'Copenhagen', 'Makkah': 'Mecca', 'Bogota': 'Bogotá', 'St.  Petersburg': 'St. Petersburg', 'Ürümqi': 'Urumqi', 'Ōsaka': 'Osaka',
           'Hami': 'Hami', 'Jinxi': 'Huludao', 'Bose': 'Baise', 'Archangel': 'Arkhangelsk', 'Ft.  Worth': 'Fort Worth', 'St.  Paul': 'St. Paul', 'Mt.  Hagen': 'Mount Hagen', 'Dund-Us': 'Khovd', 'Bur Said': 'Port Said', 'Kōchi': 'Kochi', 'Rostov': 'Rostov-on-Don', 'Moçâmedes': 'Moçâmedes',
           'Québec': 'Quebec City', 'Yuzhno Sakhalinsk': 'Yuzhno-Sakhalinsk', 'Huaiyin': "Huai'an", 'Xigaze': 'Shigatse', 'Pingxiang': 'Pingxiang'}
# 建城年记的是现代设市年份的，或查不到的，在这里改；0 表示 1820 年前已有
SINCE = {'Hong Kong': 1842, 'Tokyo': 0, 'Singapore': 0, 'Ōsaka': 0, 'Taipei': 1884, 'Chongqing': 0, 'Changchun': 1865, 'Shenzhen': 1979, 'Zibo': 1955, 'Dongguan': 0, 'Harbin': 1898, 'Hiroshima': 0, 'Sapporo': 1869, 'Dakar': 1857, 'Casablanca': 0, 'New Delhi': 1931,
         'Jeddah': 0, 'Miami': 1896, 'Kaohsiung': 1920, 'Taichung': 1920, 'Nagasaki': 0, 'Fukuoka': 0, 'Nagoya': 0, 'Hakodate': 0, 'Kyoto': 0, 'Sendai': 0, 'Naha': 0, 'Nagano': 0, 'Kōchi': 0, 'Kushiro': 1920, 'Dalian': 1899, 'Linyi': 0, 'Mianyang': 0, 'Yulin': 0, 'Tongliao': 1950, 'Shijiazhuang': 1925,
         'Suzhou': 0, 'Ningbo': 0, 'Yantai': 0, 'Qingdao': 1898, 'Xiamen': 0, 'Xuzhou': 0, 'Wuxi': 0, 'Hefei': 0, 'Guilin': 0, 'Kashgar': 0, 'Hotan': 0, 'Xining': 0, 'Yinchuan': 0, 'Shantou': 1860, 'Dunhuang': 0, 'Nanyang': 0, 'Tianshui': 0, 'Wuwei': 0, 'Zhangye': 0, 'Jilin': 0, 'Handan': 0, 'Wenzhou': 0,
         'Incheon': 1883, 'Busan': 0, 'Gwangju': 0, 'Sinuiju': 1905, 'Lyon': 0, 'Seville': 0, 'Palermo': 0, 'Florence': 0, 'Kraków': 0, 'Belgrade': 0, 'Tallinn': 0, 'Sofia': 0, 'Baku': 0, 'Minsk': 0, 'Glasgow': 0, 'Belfast': 0, 'Le Havre': 0, 'Bilbao': 0, 'Isfahan': 0, 'Tabriz': 0, 'Mosul': 0, 'Jerusalem': 0, 'Beirut': 0, 'Amman': 1878,
         'Kandahar': 0, 'Herat': 0, 'Bukhara': 0, 'Peshawar': 0, 'Multan': 0, 'Varanasi': 0, 'Lucknow': 0, 'Agra': 0, 'Mysuru': 0, 'Colombo': 0, 'Kandy': 0, 'Mandalay': 1857, 'Tunis': 0, 'Kampala': 1890, 'Timbuktu': 0, 'Zanzibar': 0, 'Luxor': 0, 'Aswan': 0, 'Kuala Lumpur': 1857, 'Hagatna': 0,
         'Haiphong': 1887, 'Da Nang': 0, 'Shizuoka': 0, 'Nicosia': 0, 'Izmir': 0, 'Abuja': 1980, 'Yamoussoukro': 1960, 'Putrajaya': 1995, 'Miyazaki': 0, 'Sakata': 0, 'Bergen': 0, 'Dubai': 1833, 'Honolulu': 0, 'Tirana': 0}
# 旧名：[中文, 英文, 起, 止]；现名从最后一个旧名的次年起
PAST = {
    'Wuhan': [('汉口', 'Hankow', 0, 1926)],
    'St.  Petersburg': [('圣彼得堡', 'St. Petersburg', 0, 1913), ('彼得格勒', 'Petrograd', 1914, 1923), ('列宁格勒', 'Leningrad', 1924, 1990)], 'Istanbul': [('君士坦丁堡', 'Constantinople', 0, 1929)], 'Tokyo': [('江户', 'Edo', 0, 1867)],
    'Beijing': [('北京', 'Peking', 0, 1927), ('北平', 'Peiping', 1928, 1948)], 'Ho Chi Minh City': [('西贡', 'Saigon', 0, 1975)], 'Volgograd': [('察里津', 'Tsaritsyn', 0, 1924), ('斯大林格勒', 'Stalingrad', 1925, 1960)], 'Oslo': [('克里斯蒂安尼亚', 'Christiania', 0, 1924)],
    'Kaliningrad': [('柯尼斯堡', 'Königsberg', 0, 1945)], 'Seoul': [('汉城', 'Seoul', 0, 2004)], 'Jakarta': [('巴达维亚', 'Batavia', 0, 1941)], 'Kinshasa': [('利奥波德维尔', 'Léopoldville', 1881, 1965)], 'Shenyeng': [('奉天', 'Mukden', 0, 1928)], 'Chennai': [('马德拉斯', 'Madras', 0, 1995)],
    'Yekaterinburg': [('叶卡捷琳堡', 'Yekaterinburg', 0, 1923), ('斯维尔德洛夫斯克', 'Sverdlovsk', 1924, 1990)], 'Nizhny Novgorod': [('下诺夫哥罗德', 'Nizhny Novgorod', 0, 1931), ('高尔基', 'Gorky', 1932, 1989)], 'Samara': [('萨马拉', 'Samara', 0, 1934), ('古比雪夫', 'Kuybyshev', 1935, 1990)],
    'Harare': [('索尔兹伯里', 'Salisbury', 1890, 1981)], 'Maputo': [('洛伦索-马贵斯', 'Lourenço Marques', 0, 1975)], 'Toronto': [('约克', 'York', 0, 1833)], 'Bratislava': [('普雷斯堡', 'Pressburg', 0, 1918)], 'Tallinn': [('雷瓦尔', 'Reval', 0, 1917)],
    'Bishkek': [('伏龙芝', 'Frunze', 1926, 1990)], 'Dushanbe': [('斯大林纳巴德', 'Stalinabad', 1929, 1960)], 'Gdańsk': [('但泽', 'Danzig', 0, 1944)], 'Santo Domingo': [('圣多明各', 'Santo Domingo', 0, 1935), ('特鲁希略城', 'Ciudad Trujillo', 1936, 1960)], 'Novosibirsk': [('新尼古拉耶夫斯克', 'Novonikolayevsk', 1903, 1925)],
    'Ulaanbaatar': [('库伦', 'Urga', 0, 1923)], 'Hohhot': [('归绥', 'Kweisui', 1913, 1953)], 'Ürümqi': [('迪化', 'Tihwa', 0, 1953)], 'Lubumbashi': [('伊丽莎白维尔', 'Élisabethville', 1910, 1965)], 'Kisangani': [('斯坦利维尔', 'Stanleyville', 1883, 1965)], "N'Djamena": [('拉密堡', 'Fort-Lamy', 1900, 1972)],
    'Podgorica': [('铁托格勒', 'Titograd', 1946, 1991)], 'İzmir': [('士麦那', 'Smyrna', 0, 1929)], 'Yangon': [('仰光', 'Rangoon', 0, 1988)], 'Mumbai': [('孟买', 'Bombay', 0, 1994)], 'Kolkata': [('加尔各答', 'Calcutta', 0, 2000)], 'Guangzhou': [('广州', 'Canton', 0, 1948)], 'Donetsk': [('斯大林诺', 'Stalino', 1924, 1960)]}
SINCE |= {'Kirov': 1934, 'Krasnodar': 1920, 'Ulyanovsk': 1924, 'Dnipro': 2016, 'Kemerovo': 1932, 'Ulan-Ude': 1934, 'Nur-Sultan': 1998, 'Mbandaka': 1966, 'Bujumbura': 1963, 'Malabo': 1973, 'Banjul': 1973, 'Jayapura': 1970, 'Tver': 1990, 'Orenburg': 1957, 'Kananga': 1966}

polys = lambda g: [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []


def slim(p, tol):
    """道格拉斯－普克抽稀。"""
    if len(p) < 3:
        return p
    keep, todo = {0, len(p) - 1}, [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        (x1, y1), (x2, y2) = p[a][:2], p[b][:2]
        l, far, at = math.hypot(x2 - x1, y2 - y1), 0, 0
        for i in range(a + 1, b):
            x, y = p[i][:2]
            d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / l if l else math.hypot(x - x1, y - y1)
            if d > far:
                far, at = d, i
        if far > tol:
            keep.add(at)
            todo += [(a, at), (at, b)]
    return [p[i] for i in sorted(keep)]


def path(features, tol, small, digits):
    out, k = [], 10 ** digits
    for f in features:
        for poly in polys(f['geometry']):
            for ring in poly:
                size = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:]))) / 2
                if size < small:
                    continue
                half = len(ring) // 2
                q = [(round(x * k), round(-y * k)) for x, y in slim(ring[:half + 1], tol)[:-1] + slim(ring[half:], tol)]
                # 用相对坐标，数字短，文件小
                s, (px, py) = f'M{q[0][0]} {q[0][1]}l', q[0]
                step = []
                for x, y in q[1:-1]:
                    if (x, y) != (px, py):
                        step.append(f'{x - px} {y - py}')
                        px, py = x, y
                if len(step) > 1:
                    out.append(s + ' '.join(step).replace(' -', '-') + 'z')
    return ''.join(out)


def inside(ring, x, y):
    ok = False
    for (x1, y1, *_), (x2, y2, *_) in zip(ring, ring[1:]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            ok = not ok
    return ok


def middle(ps):
    """离边最远的点，标名字用。"""
    best = max((p[0] for p in ps), key=lambda r: (max(x for x, *_ in r) - min(x for x, *_ in r)) * (max(c[1] for c in r) - min(c[1] for c in r)))
    r = slim(best, .05)
    x0, x1, y0, y1 = min(c[0] for c in r), max(c[0] for c in r), min(c[1] for c in r), max(c[1] for c in r)
    spot = (-1, 0, 0)
    for i in range(1, 30):
        for j in range(1, 30):
            x, y = x0 + (x1 - x0) * i / 30, y0 + (y1 - y0) * j / 30
            if inside(r, x, y):
                # 名字是横排的，左右留白更要紧
                d = min(math.hypot((x - a) * .55, y - b) for a, b, *_ in r)
                spot = max(spot, (d, x, y))
    return round(spot[1], 1), round(spot[2], 1)


def places(name, table, kind):
    out, done = [], set()
    for f in load(name):
        n = get(f, 'NAME')
        if n in table and table[n][1] not in done and polys(f['geometry']):
            done.add(table[n][1])
            zh, en, level = table[n]
            out.append([*(SPOT.get(zh) or middle(polys(f['geometry']))), zh, en, level, kind])
    miss = {v[1] for v in table.values()} - done
    if miss:
        print('没有找到：', miss)
    return out


def rivers():
    parts = {}
    for f in load('50m_rivers_lake_centerlines'):
        n = get(f, 'NAME')
        if n in RIVER:
            g = f['geometry']
            parts.setdefault(RIVER[n], []).extend(g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']])
    print('没有找到：', {v[1] for v in RIVER.values()} - {k[1] for k in parts})
    out = []
    for (zh, en, level), lines in parts.items():
        line = max(lines, key=lambda l: sum(math.dist(a[:2], b[:2]) for a, b in zip(l, l[1:])))
        x, y = line[len(line) // 2][:2]
        out.append([round(x, 1), round(y, 1), zh, en, level, 'river'])
    return out


def cities():
    born, out, odd = json.loads((D / 'inception.json').read_text(encoding='utf8')), [], []
    for f in load('10m_populated_places'):
        p = f['properties']
        name, rank, land = p['NAME'], p['SCALERANK'], p['ADM0NAME']
        if rank > 4:
            continue
        zh = next((FIX[k] for k in (f'{name}/{land}/{rank}', f'{name}/{land}', name) if k in FIX), p['NAME_ZH'])
        if not zh:
            continue
        try:
            zh.encode('gb2312')
        except UnicodeEncodeError:
            odd.append(name + zh)
            continue
        since = born.get(p['WIKIDATAID'])
        # 查不到年份的大城市按早已存在处理，小城市 1900 年起才标
        since = SINCE[name] if name in SINCE else (0 if rank <= 2 else 1900) if since is None else since
        since = 0 if since <= 1820 else since
        x, y = (round(c, 2) for c in f['geometry']['coordinates'][:2])
        for a, b, start, end in PAST.get(name, []) if rank <= 4 else []:
            out.append([x, y, a, b, rank, start, end])
            since = end + 1
        out.append([x, y, zh, ENGLISH.get(name, name), rank, since])
    print('含繁体字，未收：', odd)
    return sorted(out, key=lambda c: c[4])


def shade():
    import numpy as np
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    img = np.asarray(Image.open(D / 'SR_50M.tif').convert('L').resize((3600, 1800), Image.LANCZOS)).astype(float)
    # 平地与海面的灰度是 206，压成纯白，只留背光坡
    dark = np.clip((202 - img) / 146, 0, 1) ** .85
    Image.fromarray((255 - dark * 255).astype('uint8')).save(SRC / 'shade.webp', quality=35, method=6)


out = {'shelf': path(load('10m_bathymetry_K_200'), .12, .6, 1), 'slope': path(load('10m_bathymetry_I_2000'), .16, 1.5, 1),
       'deep': path(load('10m_bathymetry_G_4000'), .2, 4, 1), 'urban': path(load('50m_urban_areas'), .01, .004, 2)}
names = {'nature': places('50m_geography_marine_polys', SEA, 'sea') + places('50m_geography_regions_polys', LAND, 'land') + rivers(), 'cities': cities()}
for file, value in (('relief.json', out), ('gazetteer.json', names)):
    (SRC / file).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')), encoding='utf8', newline='\n')
shade()
print({k: len(v) // 1024 for k, v in out.items()}, 'KB', {k: len(v) for k, v in names.items()}, {f: (SRC / f).stat().st_size // 1024 for f in ('relief.json', 'gazetteer.json', 'shade.webp')})
