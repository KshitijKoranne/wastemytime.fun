// Draw the shower in geographic coordinates, including across the date line.
import {radius,distance,rainAt} from './impact.mjs'
export function localMap(target,failed){
  const map=L.map('map',{preferCanvas:true,zoomControl:false,attributionControl:true,worldCopyJump:true,minZoom:2,maxZoom:18})
  map.attributionControl.setPrefix(false)
  L.control.zoom({position:'bottomleft'}).addTo(map)
  L.control.scale({imperial:false,position:'bottomright'}).addTo(map)
  let errors=0,loaded=0
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map)
  const box=map.getContainer()
  tiles.on('loading',()=>box.classList.add('waiting'))
  tiles.on('load',()=>box.classList.remove('waiting'))
  tiles.on('tileload',()=>loaded++)
  tiles.on('tileerror',()=>{if(++errors>=4&&!loaded)failed()})
  const layer=L.layerGroup().addTo(map)
  new ResizeObserver(()=>map.invalidateSize()).observe(map.getContainer())
  let result
  map.on('click',({latlng})=>{
    const {lat,lng}=latlng
    if(!result)return target(lng,lat)
    const km=distance(result.lat,result.lon,lat,lng)
    const value=rainAt(km,result)
    const box=document.createElement('div'),button=document.createElement('button')
    box.className='probe'
    box.textContent=(value?+value.toPrecision(3)+' m of rain':'Outside shower')+' · '+(+km.toPrecision(3))+' km from centre'
    button.textContent='Aim here'
    button.onclick=()=>target(lng,lat)
    box.append(button)
    L.popup({maxWidth:220}).setLatLng(latlng).setContent(box).openOn(map)
  })
  return (lat,lon,shot,focus)=>{
    const point=[lat,lon]
    map.invalidateSize()
    result=shot
    map.closePopup()
    layer.clearLayers()
    if(focus){
      const zoom=shot?Math.log2(Math.min(...[map.getSize().x,map.getSize().y])*2*Math.PI*radius*Math.cos(lat*Math.PI/180)/(256*shot.reach*2.6)):7
      map.setView(point,Math.min(14,Math.max(2,Math.floor(zoom))),{animate:false})
    }
    if(shot){
      for(const [portion,color] of [[1,'#079ae0'],[.5,'#3651db'],[.2,'#4013c7']]){
        L.circle(point,{radius:shot.reach*1000*portion,color,weight:2,fillOpacity:.28,interactive:false}).addTo(layer)
      }
    }
    L.circleMarker(point,{radius:8,weight:3,color:'#132944',fillColor:'#ffd840',fillOpacity:1,interactive:false}).addTo(layer)
  }
}
