const fs=require("fs");const strip=o=>{const r={};for(const [k,v] of Object.entries(o)){if(/I18n$/.test(k))continue;r[k]=v;}return r;};
let src="";for(const f of ["js/data-map.js","js/data-map-locations.js","js/data-map-areas.js"]) src+=fs.readFileSync(f,"utf8")+"\n";
const o=new Function(src+";return {mapImage,mapLandmarks,mapPois,mapNpcs,mapShops,mapBusStops,mapAnimals,mapEvents,mapLocationLinks,mapMultiAreaLocations,mapGenericBigAreaLocations,mapLocationEventLinks,mapEventQuestNamePrefixes,mapAreasSmall,mapAreasBig}")();
for(const k of ["mapLandmarks","mapPois","mapNpcs","mapShops","mapAnimals","mapEvents","mapAreasSmall","mapAreasBig"]) o[k]=o[k].map(strip);
fs.writeFileSync(process.argv[2],JSON.stringify(o));
console.log(Object.keys(o.mapAreasSmall[0]), o.mapAreasBig.length, JSON.stringify(o.mapNpcs.slice(0,2)), JSON.stringify(o.mapShops));
