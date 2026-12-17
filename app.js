const CSV_PATHS = ["./Data/worldcities.csv", "./worldcities.csv"];
const SIZES = [100, 250, 400, 600, 800, 1000];

let allCities = [];
let currentData = [];

const strategies = {
  insertion: new InsertionSortStrategy(),
  merge: new MergeSortStrategy(),
};
const sorter = new CitySorter(strategies.merge);

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("id-ID");

function splitCSVLine(line) {
  const out = [];
  let val = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && line[i + 1] === '"') { val += '"'; i++; }
    else if (c === '"') { quoted = !quoted; }
    else if (c === "," && !quoted) { out.push(val.trim()); val = ""; }
    else { val += c; }
  }
  out.push(val.trim());
  return out;
}
function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCSVLine(lines[0]).map((h) => h.toLowerCase());
  const iCity = headers.includes("city_ascii") ? headers.indexOf("city_ascii") : headers.indexOf("city");
  const iCountry = headers.indexOf("country");
  const iPop = headers.indexOf("population");
  const iLat = headers.indexOf("lat");
  const iLng = headers.indexOf("lng");

  const list = [];
  for (let i = 1; i < lines.length; i++) {
    const col = splitCSVLine(lines[i]);
    const name = col[iCity];
    const pop = Number(col[iPop]);
    const lat = iLat !== -1 ? Number(col[iLat]) : null;
    const lng = iLng !== -1 ? Number(col[iLng]) : null;

    if (!name || !Number.isFinite(pop) || pop <= 0) continue;
    list.push({
      name: iCountry !== -1 && col[iCountry] ? `${name}, ${col[iCountry]}` : name,
      population: pop,
      lat: Number.isFinite(lat) ? lat : null,
      lng: Number.isFinite(lng) ? lng : null,
    });
  }
  return list;
}
function getSample(n) {
  const pool = allCities.slice().sort(() => Math.random() - 0.5);
  const sample = [];
  for (let i = 0; i < n; i++) {
    sample.push({ ...pool[i % pool.length] });
  }
  return sample;
}
function makeScenario(items, mode) {
  const arr = items.map((x) => ({ ...x }));
  if (mode === "average") return arr.sort(() => Math.random() - 0.5);

  arr.sort((a, b) => b.population - a.population);
  if (mode === "best") {
    const swaps = Math.max(1, Math.floor(arr.length * 0.05));
    for (let s = 0; s < swaps; s++) {
      const k = Math.floor(Math.random() * (arr.length - 1));
      [arr[k], arr[k + 1]] = [arr[k + 1], arr[k]];
    }
    return arr;
  }
  return arr.reverse(); 
}

function renderCities(list, title, meta = "") {
  if ($("total-count")) $("total-count").textContent = fmt(allCities.length);
  if ($("table-title")) $("table-title").textContent = title;
  if ($("active-meta")) $("active-meta").textContent = meta;
  if (!$("city-tbody")) return;

  $("city-tbody").innerHTML = list.length
    ? list.map((c, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${c.name}</strong></td>
          <td class="num-cell">${fmt(c.population)}</td>
          <td class="num-cell">${c.lat !== null ? c.lat.toFixed(4) : "-"}</td>
          <td class="num-cell">${c.lng !== null ? c.lng.toFixed(4) : "-"}</td>
        </tr>`).join("")
    : `<tr><td colspan="5" class="empty-cell">Data kosong.</td></tr>`;
}

function drawChart(rows) {
  const canvas = $("exec-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);

  const pL = 65, pR = 25, pT = 20, pB = 38;
  const plotW = w - pL - pR;
  const plotH = h - pT - pB;
  const maxMs = Math.max(...rows.map((r) => Math.max(r.insMs, r.mergeMs)), 0.01);

  ctx.font = "12px sans-serif";
  ctx.strokeStyle = "#334155";
  ctx.fillStyle = "#94a3b8";

  for (let i = 0; i <= 4; i++) {
    const y = pT + plotH - (i / 4) * plotH;
    ctx.beginPath(); ctx.moveTo(pL, y); ctx.lineTo(w - pR, y); ctx.stroke();
    ctx.fillText(`${((maxMs / 4) * i).toFixed(2)} ms`, 6, y + 4);
  }

  const step = rows.length > 1 ? plotW / (rows.length - 1) : 0;
  rows.forEach((r, i) => ctx.fillText(`n=${r.n}`, pL + i * step - 16, h - 12));

  const drawLine = (pick, color) => {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5;
    ctx.beginPath();
    rows.forEach((r, i) => {
      const x = pL + i * step;
      const y = pT + plotH - (pick(r) / maxMs) * plotH;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    rows.forEach((r, i) => {
      const x = pL + i * step;
      const y = pT + plotH - (pick(r) / maxMs) * plotH;
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    });
  };

  drawLine((r) => r.insMs, "#3b82f6");
  drawLine((r) => r.mergeMs, "#8b5cf6");
}

function loadSample() {
  if (!allCities.length) return;
  const n = Number($("sample-size-select")?.value || 100);
  const mode = $("scenario-select")?.value || "average";
  currentData = makeScenario(getSample(n), mode);
  renderCities(currentData, `Sampel (${mode}) — n = ${n}`, "Dari worldcities.csv");
}

function sortSelected() {
  if (!currentData.length) loadSample();
  if (!currentData.length) return;

  const key = $("strategy-select")?.value || "insertion";
  sorter.setStrategy(strategies[key]);
  const res = sorter.executeSort(currentData);

  if (key === "insertion") {
    if ($("ins-time")) $("ins-time").textContent = `${res.executionTimeMs.toFixed(4)} ms`;
    if ($("ins-comp")) $("ins-comp").textContent = fmt(res.comparisons);
  } else {
    if ($("merge-time")) $("merge-time").textContent = `${res.executionTimeMs.toFixed(4)} ms`;
    if ($("merge-comp")) $("merge-comp").textContent = fmt(res.comparisons);
  }
  renderCities(res.sortedCities, `Hasil — ${strategies[key].getName()}`, `Comp: ${fmt(res.comparisons)} | Time: ${res.executionTimeMs.toFixed(4)} ms`);
}

function compareBoth() {
  if (!currentData.length) loadSample();
  if (!currentData.length) return;

  sorter.setStrategy(strategies.insertion);
  const ins = sorter.executeSort(currentData);
  sorter.setStrategy(strategies.merge);
  const mrg = sorter.executeSort(currentData);

  if ($("ins-time")) $("ins-time").textContent = `${ins.executionTimeMs.toFixed(4)} ms`;
  if ($("ins-comp")) $("ins-comp").textContent = fmt(ins.comparisons);
  if ($("merge-time")) $("merge-time").textContent = `${mrg.executionTimeMs.toFixed(4)} ms`;
  if ($("merge-comp")) $("merge-comp").textContent = fmt(mrg.comparisons);

  renderCities(mrg.sortedCities, `Perbandingan (n = ${currentData.length})`, `Insertion: ${ins.executionTimeMs.toFixed(4)} ms | Merge: ${mrg.executionTimeMs.toFixed(4)} ms`);
}

function runBenchmark() {
  if (!allCities.length) return;
  const mode = $("scenario-select")?.value || "average";
  const rows = SIZES.map((n) => {
    const input = makeScenario(getSample(n), mode);
    sorter.setStrategy(strategies.insertion);
    const ins = sorter.executeSort(input);
    sorter.setStrategy(strategies.merge);
    const mrg = sorter.executeSort(input);
    return { n, mode, insMs: ins.executionTimeMs, insComp: ins.comparisons, mergeMs: mrg.executionTimeMs, mergeComp: mrg.comparisons };
  });

  if ($("benchmark-tbody")) {
    $("benchmark-tbody").innerHTML = rows.map((r) => `
      <tr>
        <td><strong>${r.n}</strong></td>
        <td>${r.mode}</td>
        <td class="num-cell">${r.insMs.toFixed(4)}</td>
        <td class="num-cell">${fmt(r.insComp)}</td>
        <td class="num-cell">${r.mergeMs.toFixed(4)}</td>
        <td class="num-cell">${fmt(r.mergeComp)}</td>
      </tr>`).join("");
  }
  drawChart(rows);
}

async function init() {
  for (const path of CSV_PATHS) {
    try {
      const res = await fetch(path);
      if (!res.ok) continue;
      allCities = parseCSV(await res.text());
      if (allCities.length) { loadSample(); runBenchmark(); return; }
    } catch (_) {}
  }
  renderCities([], "CSV belum termuat", "Jalankan lewat Live Server atau klik Upload CSV");
}

$("load-sample-btn")?.addEventListener("click", loadSample);
$("sort-btn")?.addEventListener("click", sortSelected);
$("compare-btn")?.addEventListener("click", compareBoth);
$("run-benchmark-btn")?.addEventListener("click", runBenchmark);
$("sample-size-select")?.addEventListener("change", loadSample);
$("scenario-select")?.addEventListener("change", () => { loadSample(); runBenchmark(); });
$("csv-file-input")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    allCities = parseCSV(String(ev.target?.result || ""));
    loadSample();
    runBenchmark();
  };
  reader.readAsText(file);
});

init();
