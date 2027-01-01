"""Build the Space mode data with Python, numpy and scipy.
Supply a NOAA ETOPO1 DODS download and Natural Earth 10m places GeoJSON.
https://upwell.pfeg.noaa.gov/erddap/griddap/etopo180.dods?altitude[3:6:10799][3:6:21599]
https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson
"""
import gzip,json,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import label
out=Path('public/rain/space')
data=Path(sys.argv[1]).read_bytes().split(b'Data:\n')[1]
dem=np.frombuffer(data,'>i4',6480000,8).reshape(900,2,1800,2).mean(axis=(1,3))
# For each sea level, identify ocean-connected cells, including across the date line.
limits=[0,1,2,3,5,7,10,15,20,25,30,40,50,60,75]+list(range(100,1601,25))
spill=np.full(dem.shape,255,np.uint8)
for i,z in enumerate(limits):
    ids,n=label(dem<=z,structure=np.ones((3,3)))
    pacific=ids[450,100]
    connected={pacific}
    pairs=set(zip(ids[:,0],ids[:,-1]))
    while True:
        before=len(connected)
        for a,b in pairs:
            if a and b and (a in connected or b in connected):
                connected.update([a,b])
        if before==len(connected): break
    spill[(spill==255)&np.isin(ids,list(connected))]=i
lat=np.linspace(-90,90,901)
area=np.diff(np.sin(np.deg2rad(lat)))[:,None]*6371**2*2*np.pi/1800
areas=np.bincount(spill.flatten(),weights=np.broadcast_to(area,spill.shape).flatten(),minlength=256)
# Shaded relief. Gently compress the elevation range for the comic palette.
dy,dx=np.gradient(dem)
shade=np.clip(128+np.tanh((dx-dy)/360)*65+np.clip(dem/100,-54,47),0,255).astype(np.uint8)
(out/'relief.bin.gz').write_bytes(gzip.compress(spill.tobytes()+shade.tobytes(),mtime=0))
curve=[[z,round(a,3)] for z,a in zip(limits,np.cumsum(areas))]
print(curve[0],curve[-1])
(out/'levels.json').write_text(json.dumps(curve))
cities=sorted((f['properties'] for f in json.load(open(sys.argv[2]))['features']),key=lambda p:-p['pop_max'])
rows=[[p['name'],p['adm0name'],round(p['latitude'],4),round(p['longitude'],4)] for p in cities if p['name']]
(out/'cities.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
print(len(rows))
