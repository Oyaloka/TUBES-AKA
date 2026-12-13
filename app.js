const DATASET_PATH = "./data/worldcities.csv";

let allCities = [];
let activeSample = [];

const sorter = new CitySorter(new InsertionSortStrategy());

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

function splitCsvLine(line) {
  const values = [];
  let cell = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      values.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }
  values.push(cell.trim());
  return values;
}

async function initDataset() {
  try {
    const res = await fetch(DATASET_PATH);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const rawText = await res.text();
    const lines = rawText.split(/\r?\n/).filter((l) => l.trim() !== "");
    if (lines.length < 2) {
      throw new Error("CSV kosong");
    }

    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
    const nameIdx = headers.findIndex((h) => h === "city" || h === "city_ascii" || h === "name");
    const countryIdx = headers.findIndex((h) => h === "country");
    const popIdx = headers.findIndex((h) => h === "population");
    const latIdx = headers.findIndex((h) => h === "lat");
    const lngIdx = headers.findIndex((h) => h === "lng");

    const loaded = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      const pop = parseFloat(cols[popIdx]);
      if (!Number.isNaN(pop) && pop > 0) {
        loaded.push({
          name: cols[nameIdx] || "-",
          country: cols[countryIdx] || "-",
          population: Math.round(pop),
          lat: parseFloat(cols[latIdx]) || 0,
          lng: parseFloat(cols[lngIdx]) || 0,
        });
      }
    }

    if (loaded.length === 0) {
      throw new Error("Data populasi tidak ditemukan");
    }

    allCities = loaded;
    buildSample();
    renderSortResult();
  } catch (error) {
    console.error("Gagal memuat dataset:", error);
    tableInfo.textContent = "Dataset gagal dimuat";
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-cell">
          Pastikan file CSV ada di <strong>${DATASET_PATH}</strong> dan halaman dibuka melalui server lokal (seperti Live Server).
        </td>
      </tr>
    `;
  }
}

function buildSample() {
  const n = parseInt(sizeSelect.value, 10);
  const scenario = scenarioSelect.value;

  const copy = allCities.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  const sliced = copy.slice(0, Math.min(n, copy.length));

  if (scenario === "best") {
    sliced.sort((a, b) => b.population - a.population);
  } else if (scenario === "worst") {
    sliced.sort((a, b) => a.population - b.population);
  }

  activeSample = sliced;
}

function renderSortResult() {
  if (activeSample.length === 0) return;

  if (algoSelect.value === "merge") {
    sorter.setStrategy(new MergeSortStrategy());
  } else {
    sorter.setStrategy(new InsertionSortStrategy());
  }

  const output = sorter.executeSort(activeSample);

  activeAlgoLabel.textContent = sorter.strategy.getName();
  timeResult.textContent = `${output.executionTimeMs.toFixed(4)} ms`;
  compResult.textContent = output.comparisons.toLocaleString("id-ID");
  countResult.textContent = `${output.sortedCities.length} kota`;

  const maxRows = Math.min(50, output.sortedCities.length);
  tableInfo.textContent = `Menampilkan ${maxRows} dari ${output.sortedCities.length} data`;

  tableBody.innerHTML = "";
  for (let i = 0; i < maxRows; i++) {
    const city = output.sortedCities[i];
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="num-col">${i + 1}</td>
      <td class="bold-col">${escapeText(city.name)}</td>
      <td>${escapeText(city.country)}</td>
      <td class="right-col pop-col">${city.population.toLocaleString("en-US")}</td>
      <td class="right-col muted-col">${city.lat.toFixed(4)}</td>
      <td class="right-col muted-col">${city.lng.toFixed(4)}</td>
    `;
    tableBody.appendChild(tr);
  }
}

function escapeText(str) {
  const span = document.createElement("span");
  span.textContent = str;
  return span.innerHTML;
}

runBtn.addEventListener("click", () => {
  renderSortResult();
});

shuffleBtn.addEventListener("click", () => {
  buildSample();
  renderSortResult();
});

sizeSelect.addEventListener("change", () => {
  buildSample();
  renderSortResult();
});

scenarioSelect.addEventListener("change", () => {
  buildSample();
  renderSortResult();
});

algoSelect.addEventListener("change", () => {
  renderSortResult();
});

initDataset();
