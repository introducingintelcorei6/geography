import csv, json, collections
from caps_ru import CAPS
C = json.load(open('countries.json', encoding='utf-8'))
def series(f):
    d = collections.defaultdict(dict)
    for r in csv.DictReader(open(f, encoding='utf-8-sig')):
        try: d[r['Country Code']][int(r['Year'])] = float(r['Value'])
        except: pass
    return d
pop, gdp = series('pop.csv'), series('gdp.csv')
hdi = {}
for r in csv.DictReader(open('hdi.csv', encoding='utf-8')):
    if r['indicator'] == 'hdi' and r['entity_type'] == 'country':
        hdi.setdefault(r['iso3'], {})[int(r['year'])] = float(r['value'])

# Majority religion (Pew 2020, by hand). Default: Christianity
ISL = "AFG ALB DZA AZE BHR BGD BFA TCD COM DJI EGY GMB GIN IRN IRQ JOR KAZ KWT KGZ LBN LBY MYS MDV MLI MRT MAR NER NGA OMN PAK QAT SAU SEN SLE SOM SDN SYR TJK TUN TUR TKM ARE UZB YEM IDN BRN KOS PSE ESH MYT".split()
BUD = "BTN KHM LAO MMR LKA THA MNG JPN TWN HKG MAC".split()
NON = "CHN PRK CZE EST VNM URY".split()
REL = {c: "ислам" for c in ISL}
REL.update({c: "буддизм" for c in BUD}); REL.update({c: "нерелигиозные" for c in NON})
REL.update({"IND": "индуизм", "NPL": "индуизм", "ISR": "иудаизм"})
REL.update({c: "христианство (православие)" for c in "RUS UKR BLR SRB MNE MKD GRC CYP ROU BGR GEO ARM MDA ETH ERI".split()})
REL.update({c: "христианство (католицизм)" for c in "POL ITA ESP PRT FRA AUT HRV SVN SVK HUN LTU IRL BEL LUX MLT MEX BRA ARG CHL COL PER VEN ECU BOL PRY CRI PAN CUB DOM HTI GTM HND SLV NIC PHL TLS AGO GNQ CPV STP SMR MCO LIE AND VAT".split()})
REL.update({c: "христианство (протестантизм)" for c in "DEU NLD GBR USA CAN AUS NZL SWE NOR DNK FIN ISL LVA CHE ZAF NAM BWA ZWE ZMB MWI KEN UGA TZA RWA BDI LSO SWZ GHA LBR FJI PNG WSM TON KIR TUV NRU MHL FSM PLW SLB VUT JAM BHS BRB BLZ GUY SUR TTO ATG DMA GRD KNA LCA VCT SSD CAF COG COD GAB CMR TGO BEN".split()})
REL.update({"KOR": "христианство и нерелигиозные", "SGP": "буддизм", "MUS": "индуизм", "BIH": "ислам", "CIV": "ислам и христианство"})

def cap(c):
    return c.get('capital', [''])[0] if c.get('capital') else ''
def last(d, maxyr=2025):
    ys = [y for y in d if y <= maxyr]
    return (max(ys), d[max(ys)]) if ys else (None, None)

out = []
for c in C:
    if not c.get('unMember') and c['cca3'] not in ('PSE', 'VAT'): continue
    code = c['cca3']
    py, p = last(pop.get(code, {}))
    gy, g = last(gdp.get(code, {}))
    hy, h = last(hdi.get(code, {}))
    gpc = None
    if g and p:
        gpc_pop = pop[code].get(gy) or p
        gpc = round(g / gpc_pop)
    rus = c['translations'].get('rus', {})
    out.append({
        'id': code, 'flag': c['flag'],
        'name_ru': rus.get('common') or c['name']['common'],
        'name_en': c['name']['common'],
        'capital_en': cap(c), 'capital_ru': CAPS.get(code, ''),
        'region': c['region'], 'subregion': c.get('subregion', ''),
        'area_km2': c.get('area'),
        'population': int(p) if p else None, 'population_year': py,
        'gdp_per_capita_usd': gpc, 'gdp_year': gy,
        'hdi': h, 'hdi_year': hy,
        'religion': REL.get(code, 'христианство'),
        'languages': list((c.get('languages') or {}).values()),
        'currencies': [v['name'] for v in (c.get('currencies') or {}).values()],
        'tld': (c.get('tld') or [''])[0], 'landlocked': c.get('landlocked'),
        'borders': c.get('borders', []),
    })
out.sort(key=lambda x: x['name_ru'])
json.dump({'meta': {'sources': ['mledoze/countries', 'World Bank via datasets/population & datasets/gdp', 'UNDP HDR 2025 via datasets/human-development-index', 'Religion: Pew 2020, entered manually'], 'count': len(out)}, 'countries': out}, open('countries.json.out', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out))
miss = collections.Counter()
for x in out:
    for k in ('population', 'gdp_per_capita_usd', 'hdi', 'capital_en', 'area_km2'):
        if not x[k]: miss[k] += 1; print('missing', k, x['id'], x['name_ru'])
print(miss)

