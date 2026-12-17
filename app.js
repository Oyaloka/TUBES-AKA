const DEFAULT_CSV_PATH = "./Data/worldcities.csv";
const C_OP_SEC = 0.625e-9; // Samakan konstanta ini dengan hitungan manual di kertas

// Elemen UI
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

let allCities = [];
let activeSample = [];

// ==========================================
// 1. Rumus C(n) dan T(n) Analitis
// ==========================================
function getInsertionCn(n, scenario) {
  const safeN = Math.max(1, Number(n) || 1);
  if (safeN <= 1) return 0;

  if (scenario === "best") {
    return safeN - 1;
  }
  if (scenario === "worst") {
    return (safeN * (safeN - 1)) / 2;
  }
  return (safeN * (safeN - 1)) / 4;
}

function getMergeCn(n, scenario) {
  const safeN = Math.max(1, Number(n) || 1);
  if (safeN <= 1) return 0;

  if (scenario === "best") {
    return Math.floor(safeN / 2) * Math.floor(Math.log2(safeN));
  }
  if (scenario === "worst") {
    const k = Math.ceil(Math.log2(safeN));
    return safeN * k - Math.pow(2, k) + 1;
  }
  return safeN * Math.log2(safeN) - 0.91 * safeN;
}

function getAnalyticalCn(algoKey, n, scenario) {
  const raw =
    algoKey === "insertion"
      ? getInsertionCn(n, scenario)
      : getMergeCn(n, scenario);
  return Math.max(0, Math.round(raw));
}

function getAnalyticalTnSec(algoKey, n, scenario) {
  const cn = getAnalyticalCn(algoKey, n, scenario);
  return C_OP_SEC * cn;
}

// ==========================================
// 2. Algoritma Pengurutan Data Kota (Tabel)
// ==========================================
function insertionSortCities(cities) {
  const arr = cities.slice();
  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j].population > key.population) {
      arr[j + 1] = arr[j];
      j--;
    }
    arr[j + 1] = key;
  }
  return arr;
}

function mergeSortCities(cities) {
  if (cities.length <= 1) return cities.slice();

  const mid = Math.floor(cities.length / 2);
  const left = mergeSortCities(cities.slice(0, mid));
  const right = mergeSortCities(cities.slice(mid));

  const merged = [];
  let i = 0;
  let j = 0;

  while (i < left.length && j < right.length) {
    if (left[i].population <= right[j].population) {
      merged.push(left[i++]);
    } else {
      merged.push(right[j++]);
    }
  }

  while (i < left.length) merged.push(left[i++]);
  while (j < right.length) merged.push(right[j++]);

  return merged;
}

function sortCitiesByAlgorithm(algoKey, cities) {
  return algoKey === "insertion"
    ? insertionSortCities(cities)
    : mergeSortCities(cities);
}

// ==========================================
// 3. Parsing & Upload CSV
// ==========================================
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

function buildScenarioSample(sourceArr, n, scenario) {
  const base = sourceArr.slice(0, Math.min(n, sourceArr.length));
  if (scenario === "best") {
    return base.slice().sort((a, b) => a.population - b.population);
  }
  if (scenario === "worst") {
    return base.slice().sort((a, b) => b.population - a.population);
  }
  return base;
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

// ==========================================
// 4. Render Metrik, Tabel, dan Grafik
// ==========================================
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

  const sizes = Array.from(sizeSelect.options).map((opt) => Number(opt.value));
  const seriesList = [
    {
      label: "Insertion Best",
      color: "#c2a4f4",
      dash: [2, 5],
      values: sizes.map((n) => getAnalyticalTnSec("insertion", n, "best")),
    },
    {
      label: "Insertion Avg",
      color: "#a474f0",
      dash: [],
      values: sizes.map((n) => getAnalyticalTnSec("insertion", n, "average")),
    },
    {
      label: "Insertion Worst",
      color: "#8b4ae3",
      dash: [7, 5],
      values: sizes.map((n) => getAnalyticalTnSec("insertion", n, "worst")),
    },
    {
      label: "Merge Best",
      color: "#f0e8ff",
      dash: [2, 5],
      values: sizes.map((n) => getAnalyticalTnSec("merge", n, "best")),
    },
    {
      label: "Merge Avg",
      color: "#d4b8ff",
      dash: [],
      values: sizes.map((n) => getAnalyticalTnSec("merge", n, "average")),
    },
    {
      label: "Merge Worst",
      color: "#b388ff",
      dash: [7, 5],
      values: sizes.map((n) => getAnalyticalTnSec("merge", n, "worst")),
    },
  ];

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
  const maxVal = Math.max(...allVals, 1e-12);

  // Garis grid horizontal & label sumbu Y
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
    ctx.fillText(val.toExponential(2), padLeft - 10, y);
  }

  // Label sumbu X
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

  // Gambar tiap garis
  seriesList.forEach((s) => {
    ctx.save();
    ctx.strokeStyle = s.color;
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
    ctx.restore();
  });
}

function runSorting() {
  const algoKey = algoSelect.value;
  const n = Number(sizeSelect.value) || 100;
  const scenario = scenarioSelect.value;

  const cn = getAnalyticalCn(algoKey, n, scenario);
  const tnSec = getAnalyticalTnSec(algoKey, n, scenario);

  activeAlgoLabel.textContent =
    algoKey === "insertion" ? "Insertion Sort" : "Merge Sort";
  timeResult.textContent = `${(tnSec * 1000).toFixed(6)} ms`;
  timeSecResult.textContent = `${tnSec.toExponential(4)} detik`;
  compResult.textContent = cn.toLocaleString("id-ID");

  if (activeSample.length > 0) {
    const sample = buildScenarioSample(activeSample, n, scenario);
    const sorted = sortCitiesByAlgorithm(algoKey, sample);
    countResult.textContent = `${sorted.length} kota`;
    renderTable(sorted);
  } else {
    countResult.textContent = `${n} target`;
  }

  renderChart();
}

// ==========================================
// 5. Event Listeners & Inisialisasi
// ==========================================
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
