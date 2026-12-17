const CSV_PATH = "./Data/worldcities.csv";

let allCities = [];
let activeSample = [];

const algoSelect = document.getElementById("algoSelect");
const sizeSelect = document.getElementById("sizeSelect");
const scenarioSelect = document.getElementById("scenarioSelect");
const runBtn = document.getElementById("runBtn");
const shuffleBtn = document.getElementById("shuffleBtn");

const activeAlgoLabel = document.getElementById("activeAlgoLabel");
const timeResult = document.getElementById("timeResult");
const compResult = document.getElementById("compResult");
const countResult = document.getElementById("countResult");
const tableInfo = document.getElementById("tableInfo");
const tableBody = document.getElementById("tableBody");

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCitiesCSV(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = parseCSVLine(lines[0]).map((h) => h.replace(/^"|"$/g, "").toLowerCase());
  const cityIdx = headers.indexOf("city_ascii") !== -1 ? headers.indexOf("city_ascii") : headers.indexOf("city");
  const countryIdx = headers.indexOf("country");
  const popIdx = headers.indexOf("population");
  const latIdx = headers.indexOf("lat");
  const lngIdx = headers.indexOf("lng");

  const cities = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]).map((c) => c.replace(/^"|"$/g, ""));
    const population = Number(cols[popIdx]);
    const lat = Number(cols[latIdx]);
    const lng = Number(cols[lngIdx]);

    if (!Number.isFinite(population) || population <= 0) continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    cities.push({
      city: cols[cityIdx] || `Kota ${i}`,
      country: cols[countryIdx] || "-",
      population,
      lat,
      lng,
    });
  }

  return cities;
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildScenarioSample(sourceCities, n, scenario) {
  const safeN = Math.max(1, Number(n) || 100);
  const limit = Math.min(safeN, sourceCities.length);
  const sample = sourceCities.slice(0, limit).map((item) => ({ ...item }));

  if (scenario === "best") {
    sample.sort((a, b) => a.population - b.population);
  } else if (scenario === "worst") {
    sample.sort((a, b) => b.population - a.population);
  }

  return sample;
}

function createStrategy(algoKey) {
  if (algoKey === "merge") {
    if (typeof MergeSortStrategy !== "undefined") return new MergeSortStrategy();
    if (typeof MergeSort !== "undefined") return new MergeSort();
  }
  if (typeof InsertionSortStrategy !== "undefined") return new InsertionSortStrategy();
  if (typeof InsertionSort !== "undefined") return new InsertionSort();
  return null;
}

function executeStrategy(strategy, data) {
  if (!strategy) {
    throw new Error("Strategy belum terdefinisi di strategies.js");
  }

  let rawResult;
  if (typeof strategy.sort === "function") {
    rawResult = strategy.sort(data);
  } else if (typeof strategy.sorting === "function") {
    rawResult = strategy.sorting(data);
  } else {
    throw new Error("Method sort() / sorting() tidak ditemukan");
  }

  const execTime = Number(rawResult?.executionTimeMs);
  const comps = Number(rawResult?.comparisons);
  const sorted = Array.isArray(rawResult?.sortedCities) ? rawResult.sortedCities : data;

  return {
    sortedCities: sorted,
    executionTimeMs: Number.isFinite(execTime) && execTime >= 0 ? execTime : 0,
    comparisons: Number.isFinite(comps) && comps >= 0 ? comps : 0,
  };
}

function renderTable(cities) {
  if (!cities.length) {
    tableBody.innerHTML = `<tr><td colspan="6" class="empty-msg">Tidak ada data untuk ditampilkan.</td></tr>`;
    tableInfo.textContent = "Menampilkan 0 dari 0 data";
    return;
  }

  const previewLimit = Math.min(cities.length, 100);
  const rowsHtml = cities
    .slice(0, previewLimit)
    .map(
      (c, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${c.city}</td>
        <td>${c.country}</td>
        <td class="right-col">${c.population.toLocaleString("id-ID")}</td>
        <td class="right-col">${c.lat.toFixed(4)}</td>
        <td class="right-col">${c.lng.toFixed(4)}</td>
      </tr>
    `
    )
    .join("");

  tableBody.innerHTML = rowsHtml;
  tableInfo.textContent = `Menampilkan ${previewLimit} dari ${cities.length} data`;
}

function renderRuntimeChart(sizes, insertionTimes, mergeTimes, scenarioLabel) {
  const canvas = document.getElementById("runtimeChart");
  const subtitle = document.getElementById("chartSubtitle");
  if (!canvas) return;

  if (subtitle) {
    subtitle.textContent = `Perbandingan waktu eksekusi (ms) • Skenario: ${scenarioLabel}`;
  }

  const cleanIns = insertionTimes.map((v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0));
  const cleanMrg = mergeTimes.map((v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0));

  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 900;
  const height = canvas.clientHeight || 260;

  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = { top: 20, right: 24, bottom: 36, left: 68 };
  const plotW = Math.max(10, width - pad.left - pad.right);
  const plotH = Math.max(10, height - pad.top - pad.bottom);

  const maxVal = Math.max(...cleanIns, ...cleanMrg, 0.01);
  const yMax = maxVal * 1.15;

  ctx.font = '500 11px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  const rows = 4;
  for (let r = 0; r <= rows; r++) {
    const ratio = r / rows;
    const y = pad.top + plotH - ratio * plotH;
    const val = (yMax * ratio).toFixed(2);

    ctx.strokeStyle = "rgba(194, 164, 244, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = "#C2A4F4";
    ctx.fillText(`${val} ms`, pad.left - 8, y);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const stepX = sizes.length > 1 ? plotW / (sizes.length - 1) : 0;

  sizes.forEach((n, idx) => {
    const x = pad.left + idx * stepX;
    ctx.fillStyle = "#C2A4F4";
    ctx.fillText(`${n}`, x, pad.top + plotH + 10);
  });

  function drawLine(values, color, fill) {
    if (!values.length) return;
    const pts = values.map((v, idx) => ({
      x: pad.left + idx * stepX,
      y: pad.top + plotH - (v / yMax) * plotH,
    }));

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pad.top + plotH);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, pad.top + plotH);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    pts.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
  }

  drawLine(cleanIns, "#C2A4F4", "rgba(194, 164, 244, 0.16)");
  drawLine(cleanMrg, "#8B4AE3", "rgba(139, 74, 227, 0.24)");
}

function updateChart(scenario, scenarioLabel) {
  if (!allCities.length) return;

  const sizes = Array.from(sizeSelect.options).map((opt) => Number(opt.value));
  const insStrategy = createStrategy("insertion");
  const mrgStrategy = createStrategy("merge");

  const insertionTimes = sizes.map((n) => {
    const data = buildScenarioSample(activeSample, n, scenario);
    return executeStrategy(insStrategy, data).executionTimeMs;
  });

  const mergeTimes = sizes.map((n) => {
    const data = buildScenarioSample(activeSample, n, scenario);
    return executeStrategy(mrgStrategy, data).executionTimeMs;
  });

  renderRuntimeChart(sizes, insertionTimes, mergeTimes, scenarioLabel);
}

function runSorting() {
  if (!allCities.length) return;

  const algoKey = algoSelect.value;
  const n = Number(sizeSelect.value) || 250;
  const scenario = scenarioSelect.value;
  const scenarioLabel = scenarioSelect.options[scenarioSelect.selectedIndex].text;

  const strategy = createStrategy(algoKey);
  const inputData = buildScenarioSample(activeSample, n, scenario);
  const result = executeStrategy(strategy, inputData);

  const algoName = typeof strategy.getName === "function" ? strategy.getName() : "Sorting";
  activeAlgoLabel.textContent = algoName;
  timeResult.textContent = `${result.executionTimeMs.toFixed(4)} ms`;
  compResult.textContent = result.comparisons.toLocaleString("id-ID");
  countResult.textContent = `${result.sortedCities.length} kota`;

  renderTable(result.sortedCities);
  updateChart(scenario, scenarioLabel);
}

function handleShuffleSample() {
  if (!allCities.length) return;
  activeSample = shuffleArray(allCities);
  runSorting();
}

async function loadDataset() {
  try {
    tableInfo.textContent = "Memuat CSV...";
    const res = await fetch(CSV_PATH);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const text = await res.text();
    allCities = parseCitiesCSV(text);

    if (!allCities.length) {
      throw new Error("Data populasi kosong");
    }

    activeSample = shuffleArray(allCities);
    runSorting();
  } catch (err) {
    tableInfo.textContent = "Gagal memuat CSV";
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-msg">
          Cek file di ${CSV_PATH} lewat Live Server (${err.message}).
        </td>
      </tr>
    `;
  }
}

runBtn.addEventListener("click", runSorting);
shuffleBtn.addEventListener("click", handleShuffleSample);

algoSelect.addEventListener("change", () => {
  activeAlgoLabel.textContent = algoSelect.value === "merge" ? "Merge Sort" : "Insertion Sort";
});

window.addEventListener("DOMContentLoaded", loadDataset);
