const CSV_PATH = "./data/worldcities.csv";

let allCities = [];
let sampleData = [];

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

function getStrategy() {
  if (algoSelect.value === "merge") {
    return typeof MergeSort === "function" ? new MergeSort() : new MergeSortStrategy();
  }
  return typeof InsertionSort === "function" ? new InsertionSort() : new InsertionSortStrategy();
}

function executeStrategy(strategy, data) {
  return typeof strategy.sorting === "function" ? strategy.sorting(data) : strategy.sort(data);
}

function parseCsvLine(line) {
  const cols = [];
  let val = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { cols.push(val.trim()); val = ""; }
    else val += ch;
  }
  cols.push(val.trim());
  return cols;
}

async function loadDataset() {
  try {
    const res = await fetch(CSV_PATH);
    if (!res.ok) throw new Error("Gagal ambil CSV");
    const lines = (await res.text()).split(/\r?\n/).filter((l) => l.trim() !== "");
    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());

    const iName = headers.findIndex((h) => h === "city" || h === "city_ascii" || h === "name");
    const iCountry = headers.findIndex((h) => h === "country");
    const iPop = headers.findIndex((h) => h === "population");
    const iLat = headers.findIndex((h) => h === "lat");
    const iLng = headers.findIndex((h) => h === "lng");

    allCities = lines.slice(1).map((line) => {
      const c = parseCsvLine(line);
      const pop = parseFloat(c[iPop]);
      return Number.isNaN(pop) || pop <= 0 ? null : {
        name: c[iName] || "-",
        country: c[iCountry] || "-",
        population: Math.round(pop),
        lat: parseFloat(c[iLat]) || 0,
        lng: parseFloat(c[iLng]) || 0,
      };
    }).filter(Boolean);

    createSample();
    runAndRender();
  } catch (err) {
    tableInfo.textContent = "Gagal memuat CSV";
    tableBody.innerHTML = `<tr><td colspan="6" class="empty-cell">Cek file di ${CSV_PATH} lewat Live Server.</td></tr>`;
  }
}

function createSample() {
  const n = parseInt(sizeSelect.value, 10);
  const scenario = scenarioSelect.value;
  const pool = allCities.slice();

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  let picked = pool.slice(0, Math.min(n, pool.length));
  if (scenario === "best") {
    picked = executeStrategy(new InsertionSort(), picked).sortedCities;
  } else if (scenario === "worst") {
    picked = executeStrategy(new InsertionSort(), picked).sortedCities.reverse();
  }
  sampleData = picked;
}

function runAndRender() {
  if (!sampleData.length) return;
  const strategy = getStrategy();
  const res = executeStrategy(strategy, sampleData);

  activeAlgoLabel.textContent = typeof strategy.getName === "function" ? strategy.getName() : algoSelect.value;
  timeResult.textContent = `${res.executionTimeMs.toFixed(4)} ms`;
  compResult.textContent = res.comparisons.toLocaleString("id-ID");
  countResult.textContent = `${res.sortedCities.length} kota`;

  const showCount = Math.min(50, res.sortedCities.length);
  tableInfo.textContent = `Menampilkan ${showCount} dari ${res.sortedCities.length} data`;

  tableBody.innerHTML = res.sortedCities.slice(0, showCount).map((city, idx) => `
    <tr>
      <td class="num-col">${idx + 1}</td>
      <td class="bold-col">${city.name}</td>
      <td>${city.country}</td>
      <td class="right-col pop-col">${city.population.toLocaleString("en-US")}</td>
      <td class="right-col muted-col">${city.lat.toFixed(4)}</td>
      <td class="right-col muted-col">${city.lng.toFixed(4)}</td>
    </tr>
  `).join("");
}

runBtn.addEventListener("click", runAndRender);
shuffleBtn.addEventListener("click", () => { createSample(); runAndRender(); });
sizeSelect.addEventListener("change", () => { createSample(); runAndRender(); });
scenarioSelect.addEventListener("change", () => { createSample(); runAndRender(); });
algoSelect.addEventListener("change", runAndRender);

loadDataset();
function getStrategyRunner(strategy) {
  return typeof strategy.sort === "function"
    ? strategy.sort.bind(strategy)
    : strategy.sorting.bind(strategy);
}

function buildScenarioData(baseCities, n, scenario) {
  const sample = baseCities.slice(0, n).map((city) => ({ ...city }));

  if (scenario === "best") {
    sample.sort((a, b) => a.population - b.population);
  } else if (scenario === "worst") {
    sample.sort((a, b) => b.population - a.population);
  }

  return sample;
}

function renderRuntimeChart(sizes, insertionTimes, mergeTimes, scenarioText) {
  const canvas = document.getElementById("runtimeChart");
  const subtitle = document.getElementById("chartSubtitle");
  if (!canvas) return;

  if (subtitle) {
    subtitle.textContent = `Perbandingan waktu eksekusi (ms) • Skenario: ${scenarioText}`;
  }

  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const cssWidth = canvas.clientWidth || 920;
  const cssHeight = canvas.clientHeight || 270;

  canvas.width = cssWidth * dpr;
  canvas.height = cssHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const pad = { top: 24, right: 24, bottom: 38, left: 56 };
  const plotW = cssWidth - pad.left - pad.right;
  const plotH = cssHeight - pad.top - pad.bottom;

  const maxVal = Math.max(...insertionTimes, ...mergeTimes, 0.01);
  const yMax = maxVal * 1.15;

  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  const rows = 4;
  for (let r = 0; r <= rows; r++) {
    const ratio = r / rows;
    const y = pad.top + plotH - ratio * plotH;
    const val = (yMax * ratio).toFixed(2);

    ctx.strokeStyle = "rgba(176, 24, 61, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();

    ctx.fillStyle = "#7A3B4A";
    ctx.fillText(`${val} ms`, pad.left - 8, y);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const stepX = sizes.length > 1 ? plotW / (sizes.length - 1) : 0;

  sizes.forEach((n, idx) => {
    const x = pad.left + idx * stepX;
    ctx.fillStyle = "#7A3B4A";
    ctx.fillText(`${n}`, x, pad.top + plotH + 10);
  });

  function drawSeries(values, strokeColor, fillColor) {
    if (!values.length) return;

    const points = values.map((v, idx) => ({
      x: pad.left + idx * stepX,
      y: pad.top + plotH - (v / yMax) * plotH,
    }));

    ctx.beginPath();
    ctx.moveTo(points[0].x, pad.top + plotH);
    points.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(points[points.length - 1].x, pad.top + plotH);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();

    ctx.beginPath();
    points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    points.forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();
    });
  }

  drawSeries(insertionTimes, "#FF5E5E", "rgba(255, 94, 94, 0.14)");
  drawSeries(mergeTimes, "#B0183D", "rgba(176, 24, 61, 0.12)");
}

function updateRuntimeChartFromDataset(baseCities, scenario, scenarioText) {
  const sizeSelect = document.getElementById("sizeSelect");
  const sizes = sizeSelect
    ? Array.from(sizeSelect.options).map((opt) => Number(opt.value))
    : [100, 250, 400, 600, 800, 1000];

  const insertion = new InsertionSortStrategy();
  const merge = new MergeSortStrategy();
  const runInsertion = getStrategyRunner(insertion);
  const runMerge = getStrategyRunner(merge);

  const insertionTimes = sizes.map(
    (n) => runInsertion(buildScenarioData(baseCities, n, scenario)).executionTimeMs
  );
  const mergeTimes = sizes.map(
    (n) => runMerge(buildScenarioData(baseCities, n, scenario)).executionTimeMs
  );

  renderRuntimeChart(sizes, insertionTimes, mergeTimes, scenarioText);
}
