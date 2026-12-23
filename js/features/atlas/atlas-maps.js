// ============================================================================
// Map Rendering Module (D3 + TopoJSON/GeoJSON)
// ============================================================================

import { DROPDOWN_CONFIG } from "../../core/config.js";
import { t, getProvinceLabel, getCountryLabel } from "../../core/i18n.js";

let thaiZoom = null;
let worldZoom = null;
let cachedThaiGeoData = null;
let thaiGeoLoadPromise = null;

export function getHeatColor(count) {
  if (!count || count <= 0) return "var(--map-empty)"; // 0 ครั้ง
  if (count == 1) return "var(--map-lv1)";             // 1 ครั้ง
  if (count <= 3) return "var(--map-lv2)";             // 2-3 ครั้ง
  if (count <= 9) return "var(--map-lv3)";             // 4-9 ครั้ง (4+)
  return "var(--map-lv4)";                             // 10+ ครั้ง
}

export function getThaiGeoData() {
  return cachedThaiGeoData;
}

export async function loadThaiGeoData() {
  if (cachedThaiGeoData) return cachedThaiGeoData;
  if (thaiGeoLoadPromise) return thaiGeoLoadPromise;

  // const urls = [
  //   "https://raw.githubusercontent.com/apisit/thailand.json/master/thailand.json",
  //   "https://raw.githubusercontent.com/cvibhagool/thailand-map/master/thailand-provinces.geojson"
  // ];
  // โหลดข้อมูลเส้นขอบเขตจังหวัดของประเทศไทยจากไฟล์ในโปรเจกต์
  const urls = [
    "./vendor/thailand.json"
  ];

  thaiGeoLoadPromise = (async () => {
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const raw = await res.json();
        cachedThaiGeoData = raw.type === "Topology"
          ? topojson.feature(raw, raw.objects[Object.keys(raw.objects)[0]])
          : raw;
        return cachedThaiGeoData;
      } catch (e) {}
    }
    return null;
  })();

  try {
    return await thaiGeoLoadPromise;
  } finally {
    if (!cachedThaiGeoData) thaiGeoLoadPromise = null;
  }
}

function getWorldHeatColor(count) {
  if (!count || count <= 0) return "var(--map-empty)";
  if (count <= 2) return "var(--map-lv1)";
  if (count <= 9) return "var(--map-lv3)";
  return "var(--map-lv4)";
}

export function matchThaiProvinceName(props) {
  const raw = (props.name || props.NAME_1 || props.CHA_NE || props.prov_nam_t || "").trim();
  if (!raw) return "";
  const foundTh = DROPDOWN_CONFIG.provinces.find(p => p.th === raw || p.value === raw);
  if (foundTh) return foundTh.value;

  const norm = raw.toLowerCase().replace(/\s+/g, "");
  const aliases = {
    bangkokmetropolis: "กรุงเทพมหานคร",
    bangkok: "กรุงเทพมหานคร",
    chonburi: "ชลบุรี",
    buriram: "บุรีรัมย์",
    sisaket: "ศรีสะเกษ",
    lopburi: "ลพบุรี",
    prachinburi: "ปราจีนบุรี",
    "phang-nga": "พังงา",
    phangnga: "พังงา",
    nongbualamphu: "หนองบัวลำภู"
  };
  if (aliases[norm]) return aliases[norm];
  const foundEn = DROPDOWN_CONFIG.provinces.find(p => p.en.toLowerCase().replace(/\s+/g, "") === norm);
  return foundEn ? foundEn.value : raw;
}

export async function initThailandMap({ getStats, normalizeProvince, onSelectProvince }) {
  const svg = d3.select("#thaiMapSvg");
  const wrap = document.getElementById("thaiMapWrap");
  const width = wrap.clientWidth || 600;
  const height = wrap.clientHeight || 560;

  svg.attr("viewBox", `0 0 ${width} ${height}`);
  const g = svg.append("g").attr("class", "map-layer");

  thaiZoom = d3.zoom()
    .scaleExtent([1, 8]) // จำกัดการซูมไว้ที่ 1 เท่าถึง 8 เท่า
    .on("zoom", (event) => g.attr("transform", event.transform));
  svg.call(thaiZoom);

  document.getElementById("thaiZoomIn").onclick = () => svg.transition().duration(220).call(thaiZoom.scaleBy, 1.45);
  document.getElementById("thaiZoomOut").onclick = () => svg.transition().duration(220).call(thaiZoom.scaleBy, 0.7);
  document.getElementById("thaiZoomReset").onclick = () => svg.transition().duration(280).call(thaiZoom.transform, d3.zoomIdentity);

  const geoData = await loadThaiGeoData();
  if (!geoData) return;

  // ย่อ-ขยายแผนที่ให้พอดีกรอบ (Projection): พิกัดในไฟล์เป็นละติจูด/ลองจิจูดบนทรงกลมโลก จึงต้องแปลงลงบนจอแบน 2 มิติ ด้วยสูตร Projection ที่ต่างกัน:
  const projection = d3.geoMercator().fitExtent([[20, 20], [width - 20, height - 44]], geoData);
  const pathGen = d3.geoPath().projection(projection);

  g.selectAll("path")
    .data(geoData.features)
    .enter()
    .append("path")
    .attr("class", "region-path")
    .attr("d", pathGen)
    .attr("data-prov", d => matchThaiProvinceName(d.properties))
    .on("mousemove", function (event, d) {
      const provKey = matchThaiProvinceName(d.properties);
      const stats = getStats();
      const count = stats.provCounts[provKey] || 0;
      const places = stats.thaiTrips
        .filter(t => normalizeProvince(t.province) === provKey)
        .map(t => t.place);

      const tip = document.getElementById("thaiTooltip");
      tip.innerHTML = `
        <div class="font-bold">${getProvinceLabel(provKey)}</div>
        <div class="text-accent font-semibold text-xs">${t("tooltipVisited", count)}</div>
        ${places.length ? `<div class="text-[11px] text-[var(--text-secondary)] mt-1">• ${places.slice(0, 3).join("<br>• ")}${places.length > 3 ? `<br>${t("tooltipMorePlaces", places.length - 3)}` : ""}</div>` : ""}
      `;
      const rect = wrap.getBoundingClientRect();
      tip.style.left = `${Math.min(rect.width - 200, Math.max(10, event.clientX - rect.left + 12))}px`;
      tip.style.top = `${Math.min(rect.height - 80, Math.max(10, event.clientY - rect.top - 10))}px`;
      tip.classList.add("visible");
    })
    .on("mouseleave", () => {
      document.getElementById("thaiTooltip").classList.remove("visible");
    })
    .on("click", function (event, d) {
      const provKey = matchThaiProvinceName(d.properties);
      onSelectProvince(provKey);
    });
}

export function updateThailandMapColors(provCounts, selectedProvince) {
  d3.select("#thaiMapSvg").selectAll(".region-path")
    .style("fill", function () {
      const prov = this.getAttribute("data-prov");
      return getHeatColor(provCounts[prov] || 0);
    })
    .classed("selected", function () {
      return this.getAttribute("data-prov") === selectedProvince;
    });
}

export async function initWorldMap({ getStats }) {
  const svg = d3.select("#worldMapSvg");
  const wrap = document.getElementById("worldMapWrap");
  const width = wrap.clientWidth || 960;
  const height = wrap.clientHeight || 580;

  svg.attr("viewBox", `0 0 ${width} ${height}`);
  const g = svg.append("g").attr("class", "world-layer");

  worldZoom = d3.zoom()
    .scaleExtent([1, 8])
    .on("zoom", (event) => g.attr("transform", event.transform));
  svg.call(worldZoom);

  document.getElementById("worldZoomIn").onclick = () => svg.transition().duration(220).call(worldZoom.scaleBy, 1.5);
  document.getElementById("worldZoomOut").onclick = () => svg.transition().duration(220).call(worldZoom.scaleBy, 0.68);
  document.getElementById("worldZoomReset").onclick = () => svg.transition().duration(280).call(worldZoom.transform, d3.zoomIdentity);

  let worldGeo = null;
  try {
    // const res = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json");
    const res = await fetch("./vendor/countries-110m.json");
    const topo = await res.json();
    worldGeo = topojson.feature(topo, topo.objects.countries);
  } catch (e) {
    return;
  }

  worldGeo.features = worldGeo.features.filter(f => f.properties.name !== "Antarctica");

  const projection = d3.geoNaturalEarth1().fitExtent([[16, 16], [width - 16, height - 42]], worldGeo);
  const pathGen = d3.geoPath().projection(projection);

  g.selectAll("path")
    .data(worldGeo.features)
    .enter()
    .append("path")
    .attr("class", "region-path")
    .attr("d", pathGen)
    .attr("data-country-en", d => d.properties.name || "")
    .on("mousemove", function (event, d) {
      const enName = d.properties.name || "";
      const match = getCountryVisitCountByEn(enName, getStats().countryCounts);
      const tip = document.getElementById("worldTooltip");
      tip.innerHTML = `
        <div class="font-bold">${match.label}</div>
        <div class="text-accent font-semibold text-xs">
          ${match.count > 0 ? t("tooltipAbroadVisited", match.count) : t("tooltipUnvisited")}
        </div>
      `;
      const rect = wrap.getBoundingClientRect();
      tip.style.left = `${Math.min(rect.width - 200, Math.max(10, event.clientX - rect.left + 12))}px`;
      tip.style.top = `${Math.min(rect.height - 70, Math.max(10, event.clientY - rect.top - 10))}px`;
      tip.classList.add("visible");
    })
    .on("mouseleave", () => {
      document.getElementById("worldTooltip").classList.remove("visible");
    });
}

function getCountryVisitCountByEn(enName, countryCounts) {
  for (const [thCountry, count] of Object.entries(countryCounts)) {
    const cfg = DROPDOWN_CONFIG.countries.find(c => c.value === thCountry || c.th === thCountry);
    const mappedList = cfg ? cfg.mapNames : [thCountry];
    if (mappedList.some(m => m.toLowerCase() === enName.toLowerCase())) {
      return { label: getCountryLabel(thCountry), count };
    }
  }
  return { label: enName, count: 0 };
}

export function updateWorldMapColors(countryCounts) {
  d3.select("#worldMapSvg").selectAll(".region-path")
    .style("fill", function () {
      const enName = this.getAttribute("data-country-en") || "";
      return getWorldHeatColor(getCountryVisitCountByEn(enName, countryCounts).count);
    });
}
