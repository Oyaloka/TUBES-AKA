const CSV_PATH = "./Data/worldcities.csv";

// Konstanta rumus perhitungan manual (dalam detik)
const CMP_SEC = 0.0000004;
const SHIFT_SEC = 0.0000003;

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

  const comps = Number(rawResult?.comparisons);
  const sorted = Array.isArray(rawResult?.sortedCities) ? rawResult.sortedCities : data;

  return {
    sortedCities: sorted,
    comparisons: Number.isFinite(comps) && comps >= 0 ? comps : 0,
  };
}

function calculateManualRuntimeSec(algoKey, n, comparisons, shifts = 0) {
  const safeN = Math.max(1, Number(n) || 1);
  const safeComp = Math.max(0, Number(comparisons) || 0);
  const safeShifts = Math.max(0, Number(shifts) || 0);

  if (algoKey === "merge") {
    const mergeSteps = safeN * Math.log2(safeN + 1);
    return safeComp * CMP_SEC + mergeSteps * SHIFT_SEC;
  }

  return safeComp * CMP_SEC + safeShifts * SHIFT_SEC;
}

function formatSecondsTick(val) {
  if (!Number.isFinite(val) || val <= 0) return "0.0000000001";
  if (val >= 0.0001) return val.toFixed(4);
  if (val >= 0.000001) return val.toFixed(6);
  if (val >= 0.00000001) return val.toFixed(8);
  return val.toFixed(10);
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

function renderMultiScenarioChart(sizes, seriesList) {
  const canvas = document.getElementById("runtimeChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 920;
  const height = canvas.clientHeight || 310;

  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = { top: 20, right: 24, bottom: 44, left: 96 };
  const plotW = Math.max(10, width - pad.left - pad.right);
  const plotH = Math.max(10, height - pad.top - pad.bottom);

  const allValues = seriesList.flatMap((s) => s.values).filter((v) => Number.isFinite(v) && v > 0);
  const minVal = allValues.length ? Math.min(...allValues) * 0.75 : 1e-9;
  const maxVal = allValues.length ? Math.max(...allValues) * 1.25 : 1e-4;

  const logMin = Math.log10(minVal);
  const logMax = Math.log10(maxVal);
  const logSpan = Math.max(0.0001, logMax - logMin);

  function valueToY(v) {
    const safeV = Math.max(minVal, Number(v) || minVal);
    const norm = (Math.log10(safeV) - logMin) / logSpan;
    return pad.top + plotH - Math.min(1, Math.max(0, norm)) * plotH;
  }

  ctx.font = '500 10.5px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  const yTicks = 5;
  for (let i = 0; i <= yTicks; i++) {
    const t = i / yTicks;
    const y = pad.top + plotH - t * plotH;
    const tickVal = Math.pow(10, logMin + t * logSpan);

    ctx.strokeStyle = "rgba(194, 164, 244, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = "#C2A4F4";
    ctx.fillText(formatSecondsTick(tickVal), pad.left - 10, y);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const stepX = sizes.length > 1 ? plotW / (sizes.length - 1) : 0;

  sizes.forEach((n, idx) => {
    const x = pad.left + idx * stepX;
    ctx.fillStyle = "#C2A4F4";
    ctx.fillText(`${n}`, x, pad.top + plotH + 10);
  });

  ctx.font = '600 11px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillStyle = "#F0E8FF";
  ctx.fillText("Input Size (n)", pad.left + plotW / 2, height - 14);

  seriesList.forEach((series) => {
    if (!series.values.length) return;

    const pts = series.values.map((v, idx) => ({
      x: pad.left + idx * stepX,
      y: valueToY(v),
    }));

    ctx.save();
    ctx.setLineDash(series.dash || []);
    ctx.strokeStyle = series.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    pts.forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = series.color;
      ctx.fill();
    });
  });
}

function updateChart() {
  if (!allCities.length) return;

  const sizes = Array.from(sizeSelect.options).map((opt) => Number(opt.value));
  const insStrategy = createStrategy("insertion");
  const mrgStrategy = createStrategy("merge");
  const scenarios = ["best", "average", "worst"];

  const insByScenario = {};
  const mrgByScenario = {};

  scenarios.forEach((sc) => {
    insByScenario[sc] = sizes.map((n) => {
      const sample = buildScenarioSample(activeSample, n, sc);
      const res = executeStrategy(insStrategy, sample);
      return calculateManualRuntimeSec("insertion", n, res.comparisons, res.comparisons);
    });

    mrgByScenario[sc] = sizes.map((n) => {
      const sample = buildScenarioSample(activeSample, n, sc);
      const res = executeStrategy(mrgStrategy, sample);
      return calculateManualRuntimeSec("merge", n, res.comparisons, 0);
    });
  });

  renderMultiScenarioChart(sizes, [
    { label: "Insertion Best", values: insByScenario.best, color: "#9F7AEA", dash: [2, 3] },
    { label: "Insertion Avg", values: insByScenario.average, color: "#C2A4F4", dash: [] },
    { label: "Insertion Worst", values: insByScenario.worst, color: "#F0E8FF", dash: [6, 4] },
    { label: "Merge Best", values: mrgByScenario.best, color: "#6B21A8", dash: [2, 3] },
    { label: "Merge Avg", values: mrgByScenario.average, color: "#8B4AE3", dash: [] },
    { label: "Merge Worst", values: mrgByScenario.worst, color: "#B779F4", dash: [6, 4] },
  ]);
}

function runSorting() {
  if (!allCities.length) return;

  const algoKey = algoSelect.value;
  const n = Number(sizeSelect.value) || 250;
  const scenario = scenarioSelect.value;

  const strategy = createStrategy(algoKey);
  const inputData = buildScenarioSample(activeSample, n, scenario);
  const result = executeStrategy(strategy, inputData);

  const shiftsEstimate = algoKey === "insertion" ? result.comparisons : 0;
  const manualSec = calculateManualRuntimeSec(algoKey, n, result.comparisons, shiftsEstimate);

  const algoName = typeof strategy.getName === "function" ? strategy.getName() : "Sorting";
  activeAlgoLabel.textContent = algoName;
  timeResult.textContent = `${(manualSec * 1000).toFixed(4)} ms`;
  compResult.textContent = result.comparisons.toLocaleString("id-ID");
  countResult.textContent = `${result.sortedCities.length} kota`;

  renderTable(result.sortedCities);
  updateChart();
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
window.addEventListener("DOMContentLoaded", loadDataset);
