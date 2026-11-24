"""
Gera fixtures de referência para os testes de lib/astro usando a Swiss Ephemeris (pyswisseph).
Uso só em desenvolvimento: a Swiss Ephemeris NÃO é empacotada no app (licença AGPL).
    pip install pyswisseph && python3 scripts/fixtures-astro.py
"""
import json
from datetime import datetime
from zoneinfo import ZoneInfo

import swisseph as swe

MAPAS = [
    {"id": "sp-1990", "data": "1990-07-14", "hora": "08:15", "lat": -23.5505, "lon": -46.6333, "fusoIana": "America/Sao_Paulo"},
    {"id": "fortaleza-1995", "data": "1995-01-15", "hora": "14:30", "lat": -3.7319, "lon": -38.5267, "fusoIana": "America/Fortaleza"},
    {"id": "rio-1975", "data": "1975-11-02", "hora": "23:50", "lat": -22.9068, "lon": -43.1729, "fusoIana": "America/Sao_Paulo"},
    {"id": "tromso-2000", "data": "2000-03-20", "hora": "12:00", "lat": 69.6492, "lon": 18.9553, "fusoIana": "Europe/Oslo"},
    {"id": "sydney-1999", "data": "1999-12-31", "hora": "23:59", "lat": -33.8688, "lon": 151.2093, "fusoIana": "Australia/Sydney"},
    {"id": "belem-1960", "data": "1960-04-12", "hora": "03:20", "lat": -1.4558, "lon": -48.4902, "fusoIana": "America/Belem"},
    {"id": "manaus-1988", "data": "1988-10-15", "hora": "06:45", "lat": -3.119, "lon": -60.0217, "fusoIana": "America/Manaus"},
    {"id": "lisboa-1940", "data": "1940-06-21", "hora": "18:40", "lat": 38.7223, "lon": -9.1393, "fusoIana": "Europe/Lisbon"},
    {"id": "tokyo-2005", "data": "2005-03-20", "hora": "14:02", "lat": 35.6762, "lon": 139.6503, "fusoIana": "Asia/Tokyo"},
    {"id": "santiago-1985", "data": "1985-09-22", "hora": "11:10", "lat": -33.4489, "lon": -70.6693, "fusoIana": "America/Santiago"},
    {"id": "joanesburgo-2010", "data": "2010-12-21", "hora": "19:35", "lat": -26.2041, "lon": 28.0473, "fusoIana": "Africa/Johannesburg"},
    {"id": "reykjavik-1972", "data": "1972-02-29", "hora": "00:01", "lat": 64.1466, "lon": -21.9426, "fusoIana": "Atlantic/Reykjavik"},
    {"id": "anchorage-2020", "data": "2020-11-01", "hora": "04:20", "lat": 61.2181, "lon": -149.9003, "fusoIana": "America/Anchorage"},
    {"id": "recife-sem-hora", "data": "2001-05-05", "hora": None, "lat": -8.0476, "lon": -34.877, "fusoIana": "America/Recife"},
]

CORPOS = {
    "sol": swe.SUN, "lua": swe.MOON, "mercurio": swe.MERCURY, "venus": swe.VENUS, "marte": swe.MARS,
    "jupiter": swe.JUPITER, "saturno": swe.SATURN, "urano": swe.URANUS, "netuno": swe.NEPTUNE, "plutao": swe.PLUTO,
}

saida = []
for m in MAPAS:
    hora = m["hora"] or "12:00"
    local = datetime.fromisoformat(f"{m['data']}T{hora}").replace(tzinfo=ZoneInfo(m["fusoIana"]))
    utc = local.astimezone(ZoneInfo("UTC"))
    jd = swe.julday(utc.year, utc.month, utc.day, utc.hour + utc.minute / 60 + utc.second / 3600)
    corpos = {}
    for nome, cod in CORPOS.items():
        pos, _ = swe.calc_ut(jd, cod, swe.FLG_MOSEPH | swe.FLG_SPEED)
        corpos[nome] = {"lon": pos[0], "retrogrado": pos[3] < 0}
    no, _ = swe.calc_ut(jd, swe.MEAN_NODE, swe.FLG_MOSEPH)
    item = {**m, "utc": utc.strftime("%Y-%m-%dT%H:%M:%SZ"), "corpos": corpos, "nodoNorte": no[0]}
    if m["hora"]:
        sistema = b"E" if abs(m["lat"]) > 66 else b"P"
        cusps, ascmc = swe.houses(jd, m["lat"], m["lon"], sistema)
        item.update({
            "sistemaCasas": "iguais" if sistema == b"E" else "placidus",
            "asc": ascmc[0], "mc": ascmc[1], "cuspides": list(cusps[:12]),
        })
    saida.append(item)

with open("lib/astro/__fixtures__/mapas.json", "w") as f:
    json.dump(saida, f, indent=2, ensure_ascii=False)
print(f"{len(saida)} mapas gravados")
