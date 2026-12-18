const DEFAULT_CSV_PATH = "./Data/worldcities.csv";

const algoSelect = document.getElementById("algoSelect");
const sizeSelect = document.getElementById("sizeSelect");
const scenarioSelect = document.getElementById("scenarioSelect");
const csvFileInput = document.getElementById("csvFileInput");
const runBtn = document.getElementById("runBtn");
const shuffleBtn = document.getElementById("shuffleBtn");

const timeResult = document.getElementById("timeResult");
const timeSecResult = document.getElementById("timeSecResult");
const compResult = document.getElementById("compResult");
const activeAlgoLabel = document.getElementById("activeAlgoLabel");
const countResult = document.getElementById("countResult");
const tableInfo = document.getElementById("tableInfo");
const tableBody = document.getElementById("tableBody");
const chartCanvas = document.getElementById("complexityChart");
const chartLegend = document.getElementById("chartLegend");

const insertionStrategy = new InsertionSortStrategy();
const mergeStrategy = new MergeSortStrategy();

let allCities = [];
let activeSample = [];

function executeFromStrategies(algoKey, cities) {
  const dataCopy = cities.slice();

  if (algoKey === "insertion") {
    const startTime = performance.now();
    const comparisons = insertionStrategy.sort(dataCopy);
    const executionTimeMs = performance.now() - startTime;

    return {
      sortedCities: dataCopy,
      comparisons,
      executionTimeMs,
    };
  }

  const startTime = performance.now();
  const res = mergeStrategy.sort(dataCopy);
  const executionTimeMs = performance.now() - startTime;

  return {
    sortedCities: res.sortedCities,
    comparisons: res.comparisons,
    executionTimeMs,
  };
}

function splitCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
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

  if (lines.length < 2) {
    throw new Error("CSV kosong atau tidak memiliki baris data");
  }

  const headers = splitCSVLine(lines[0]).map((h) => h.toLowerCase());
  const cityIdx = headers.findIndex((h) =>
    ["city", "city_ascii", "name", "kota"].includes(h)
  );
  const countryIdx = headers.findIndex((h) =>
    ["country", "country_name", "negara"].includes(h)
  );
  const popIdx = headers.findIndex((h) =>
    ["population", "pop", "populasi"].includes(h)
  );
  const latIdx = headers.findIndex((h) => ["lat", "latitude"].includes(h));
  const lngIdx = headers.findIndex((h) =>
    ["lng", "lon", "longitude"].includes(h)
  );

  if (popIdx === -1) {
    throw new Error("Kolom 'population' tidak ditemukan pada CSV");
  }

  const cities = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCSVLine(lines[i]);
    const rawPop = Number(String(cols[popIdx] ?? "").replace(/[^\d.-]/g, ""));
    if (!Number.isFinite(rawPop) || rawPop <= 0) continue;

    cities.push({
      city: cityIdx !== -1 && cols[cityIdx] ? cols[cityIdx] : `Kota ${i}`,
      country:
        countryIdx !== -1 && cols[countryIdx] ? cols[countryIdx] : "-",
      population: rawPop,
      lat: latIdx !== -1 && cols[latIdx] ? cols[latIdx] : "-",
      lng: lngIdx !== -1 && cols[lngIdx] ? cols[lngIdx] : "-",
    });
  }

  if (!cities.length) {
    throw new Error("Tidak ada baris dengan nilai populasi valid");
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

function buildMergeWorstInput(sortedAsc) {
  if (sortedAsc.length <= 1) return sortedAsc;

  const left = [];
  const right = [];
  for (let i = 0; i < sortedAsc.length; i++) {
    if (i % 2 === 0) left.push(sortedAsc[i]);
    else right.push(sortedAsc[i]);
  }

  return buildMergeWorstInput(left).concat(buildMergeWorstInput(right));
}

function buildScenarioSample(sourceArr, n, scenario, algoKey) {
  if (scenario === "best") {
    const base = allCities.slice(0, Math.min(n, allCities.length));
    return base.slice().sort((a, b) => a.population - b.population);
  }
  if (scenario === "worst") {
    const pool = algoKey === "insertion" ? allCities : sourceArr;
    const base = pool.slice(0, Math.min(n, pool.length));
    if (algoKey === "merge") {
      const asc = base.slice().sort((a, b) => a.population - b.population);
      return buildMergeWorstInput(asc);
    }
    return base.slice().sort((a, b) => b.population - a.population);
  }
  return sourceArr.slice(0, Math.min(n, sourceArr.length));
}

function applyLoadedCities(cities, sourceLabel) {
  allCities = cities;
  activeSample = shuffleArray(allCities);
  tableInfo.textContent = `Sumber: ${sourceLabel} (${allCities.length} kota)`;
  runSorting();
}

async function handleCsvUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    tableInfo.textContent = `Membaca ${file.name}...`;
    const text = await file.text();
    const parsed = parseCitiesCSV(text);
    applyLoadedCities(parsed, file.name);
  } catch (err) {
    tableInfo.textContent = "Gagal memuat CSV";
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-msg">Error: ${err.message}</td>
      </tr>
    `;
  }
}

async function loadDefaultDataset() {
  try {
    const res = await fetch(DEFAULT_CSV_PATH);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const text = await res.text();
    const parsed = parseCitiesCSV(text);
    applyLoadedCities(parsed, "worldcities.csv");
  } catch (err) {
    tableInfo.textContent = "Silakan upload file CSV";
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-msg">
          Dataset default belum terbaca (${err.message}). Gunakan tombol <strong>Upload CSV</strong> di atas.
        </td>
      </tr>
    `;
    renderChart();
  }
}

function renderTable(sortedCities) {
  const preview = sortedCities.slice(0, 25);
  if (!preview.length) {
    tableBody.innerHTML = `<tr><td colspan="6" class="empty-msg">Tidak ada data</td></tr>`;
    return;
  }

  tableBody.innerHTML = preview
    .map(
      (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${item.city}</td>
        <td>${item.country}</td>
        <td>${Number(item.population).toLocaleString("id-ID")}</td>
        <td>${item.lat}</td>
        <td>${item.lng}</td>
      </tr>
    `
    )
    .join("");
}

function renderChart() {
  const ctx = chartCanvas.getContext("2d");
  const width = chartCanvas.width;
  const height = chartCanvas.height;

  ctx.clearRect(0, 0, width, height);

  if (!activeSample.length) {
    ctx.fillStyle = "#b9a5dc";
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "Upload atau muat CSV terlebih dahulu untuk menampilkan grafik.",
      width / 2,
      height / 2
    );
    return;
  }

  const sizes = Array.from(sizeSelect.options).map((opt) => Number(opt.value));

  const seriesConfig = [
    { label: "Insertion Best", algo: "insertion", scenario: "best", color: "#c2a4f4", dash: [2, 5] },
    { label: "Insertion Avg", algo: "insertion", scenario: "average", color: "#a474f0", dash: [] },
    { label: "Insertion Worst", algo: "insertion", scenario: "worst", color: "#8b4ae3", dash: [7, 5] },
    { label: "Merge Best", algo: "merge", scenario: "best", color: "#f0e8ff", dash: [2, 5] },
    { label: "Merge Avg", algo: "merge", scenario: "average", color: "#d4b8ff", dash: [] },
    { label: "Merge Worst", algo: "merge", scenario: "worst", color: "#b388ff", dash: [7, 5] },
  ];

  const seriesList = seriesConfig.map((cfg) => {
    const values = sizes.map((n) => {
      if (cfg.scenario === "average") {
      const bestSample = buildScenarioSample(activeSample, n, "best", cfg.algo);
      const worstSample = buildScenarioSample(activeSample, n, "worst", cfg.algo);
      const bestRes = executeFromStrategies(cfg.algo, bestSample);
      const worstRes = executeFromStrategies(cfg.algo, worstSample);
      return ((Number(bestRes.executionTimeMs) || 0) + (Number(worstRes.executionTimeMs) || 0)) / 2;
    }

    const sample = buildScenarioSample(activeSample, n, cfg.scenario, cfg.algo);
    const res = executeFromStrategies(cfg.algo, sample);
    return Number(res.executionTimeMs) || 0;
  });
  return { ...cfg, values };
});

  chartLegend.innerHTML = seriesList
    .map(
      (s) => `
      <span class="legend-item">
        <span class="legend-line" style="border-top-color:${s.color}; border-top-style:${
        s.dash.length === 0 ? "solid" : s.dash[0] === 2 ? "dotted" : "dashed"
      };"></span>
        ${s.label}
      </span>
    `
    )
    .join("");

  const padLeft = 86;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allVals = seriesList.flatMap((s) => s.values);
  const maxVal = Math.max(...allVals, 1e-6);

  ctx.font = "11px sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const ticks = 5;

  for (let i = 0; i <= ticks; i++) {
    const ratio = i / ticks;
    const y = padTop + plotH - ratio * plotH;
    const val = maxVal * ratio;

    ctx.strokeStyle = "rgba(194, 164, 244, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(padLeft + plotW, y);
    ctx.stroke();

    ctx.fillStyle = "#b9a5dc";
    ctx.fillText(`${val.toFixed(3)} ms`, padLeft - 10, y);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  sizes.forEach((n, idx) => {
    const x =
      sizes.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (sizes.length - 1)) * plotW;
    ctx.fillStyle = "#b9a5dc";
    ctx.fillText(String(n), x, padTop + plotH + 10);
  });

  ctx.fillStyle = "#f0e8ff";
  ctx.font = "12px sans-serif";
  ctx.fillText("Input Size (n)", padLeft + plotW / 2, height - 16);

  seriesList.forEach((s) => {
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = 2.2;
    ctx.setLineDash(s.dash);
    ctx.beginPath();

    s.values.forEach((v, idx) => {
      const x =
        sizes.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (sizes.length - 1)) * plotW;
      const y = padTop + plotH - (v / maxVal) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.setLineDash([]);
    s.values.forEach((v, idx) => {
      const x =
        sizes.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (sizes.length - 1)) * plotW;
      const y = padTop + plotH - (v / maxVal) * plotH;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  });
}

function runSorting() {
  if (!activeSample.length) {
    renderChart();
    return;
  }

  const algoKey = algoSelect.value;
  const n = Number(sizeSelect.value) || 100;
  const scenario = scenarioSelect.value;

  const sample = buildScenarioSample(activeSample, n, scenario, algoKey);
  let result;
if (scenario === "average") {
  const bestRes = executeFromStrategies(
    algoKey,
    buildScenarioSample(activeSample, n, "best", algoKey)
  );
  const worstRes = executeFromStrategies(
    algoKey,
    buildScenarioSample(activeSample, n, "worst", algoKey)
  );
  result = {
    sortedCities: bestRes.sortedCities,
    comparisons: (Number(bestRes.comparisons) + Number(worstRes.comparisons)) / 2,
    executionTimeMs: (Number(bestRes.executionTimeMs) + Number(worstRes.executionTimeMs)) / 2,
  };
} else {
  result = executeFromStrategies(
    algoKey,
    buildScenarioSample(activeSample, n, scenario, algoKey)
  );
}
  const timeMs = Number(result.executionTimeMs) || 0;

  activeAlgoLabel.textContent =
    algoKey === "insertion"
      ? insertionStrategy.getName()
      : mergeStrategy.getName();
  timeResult.textContent = `${timeMs.toFixed(6)} ms`;
  timeSecResult.textContent = `${(timeMs / 1000).toExponential(4)} detik`;
  compResult.textContent = Number(result.comparisons).toLocaleString("id-ID");
  countResult.textContent = `${result.sortedCities.length} kota`;

  renderTable(result.sortedCities);
  renderChart();
}

runBtn.addEventListener("click", runSorting);
shuffleBtn.addEventListener("click", () => {
  if (!allCities.length) return;
  activeSample = shuffleArray(allCities);
  runSorting();
});
algoSelect.addEventListener("change", runSorting);
sizeSelect.addEventListener("change", runSorting);
scenarioSelect.addEventListener("change", runSorting);
csvFileInput.addEventListener("change", handleCsvUpload);

loadDefaultDataset();
