let allCities = [];

const strategies = {
  insertion: new InsertionSortStrategy(),
  merge: new MergeSortStrategy(),
};

const sorter = new CitySorter(strategies.insertion);

document.addEventListener("DOMContentLoaded", async () => {
  setupEvents();
  await loadDataset();
});

function setupEvents() {
  const form = document.getElementById("sortForm");
  const sizeInput = document.getElementById("sizeInput");
  const presetBtns = document.querySelectorAll(".preset-btn");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runSorting();
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      presetBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      sizeInput.value = btn.dataset.n;
      runSorting();
    });
  });

  sizeInput.addEventListener("input", () => {
    const val = sizeInput.value;
    presetBtns.forEach((b) => {
      b.classList.toggle("active", b.dataset.n === val);
    });
  });
}

async function loadDataset() {
  const badge = document.getElementById("datasetInfo");
  try {
    const res = await fetch("Data/worldcities.csv");
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const text = await res.text();
    allCities = parseCsv(text);

    badge.textContent = `${allCities.length.toLocaleString("en-US")} Kota Termuat`;
    setStatus("Dataset siap digunakan. Klik Jalankan Sorting untuk menguji.");
    runSorting();
  } catch (err) {
    badge.textContent = "Dataset Gagal Dimuat";
    setStatus(`Gagal memuat Data/worldcities.csv (${err.message}). Jalankan via Live Server.`, true);
  }
}

function parseCsv(csvText) {
  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = parseCsvRow(lines[0]).map((h) => h.trim().toLowerCase());
  const idxCity = headers.indexOf("city");
  const idxCountry = headers.indexOf("country");
  const idxLat = headers.indexOf("lat");
  const idxLng = headers.indexOf("lng");
  const idxPop = headers.indexOf("population");

  const cities = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].trim();
    if (!row) continue;

    const cols = parseCsvRow(row);
    const popNum = Number((cols[idxPop] || "").trim());
    if (!cols[idxPop] || Number.isNaN(popNum) || popNum <= 0) continue;

    cities.push({
      name: (cols[idxCity] || "-").trim(),
      country: (cols[idxCountry] || "-").trim(),
      lat: (cols[idxLat] || "-").trim(),
      lng: (cols[idxLng] || "-").trim(),
      population: Math.round(popNum),
    });
  }
  return cities;
}

function parseCsvRow(line) {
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
      result.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function sampleCities(n) {
  const sampled = [];
  const total = allCities.length;
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * total);
    sampled.push({ ...allCities[idx] });
  }
  return sampled;
}

function buildScenarioData(n, scenario) {
  const baseSample = sampleCities(n);

  // Urutkan acuan descending menggunakan strategi merge sort
  const descendingSorted = strategies.merge.sort(baseSample).sortedCities;

  if (scenario === "best") {
    // Hampir terurut (descending): tukar beberapa pasangan kecil di akhir
    const nearlySorted = descendingSorted.slice();
    const swaps = Math.max(1, Math.floor(nearlySorted.length * 0.05));
    for (let i = nearlySorted.length - 1; i > 0 && swaps > 0; i -= 2) {
      const temp = nearlySorted[i];
      nearlySorted[i] = nearlySorted[i - 1];
      nearlySorted[i - 1] = temp;
    }
    return nearlySorted;
  }

  if (scenario === "worst") {
    // Terurut terbalik (ascending dari populasi terkecil ke terbesar)
    const reversed = [];
    for (let i = descendingSorted.length - 1; i >= 0; i--) {
      reversed.push(descendingSorted[i]);
    }
    return reversed;
  }

  // Average case: acak dari sampel asli
  return baseSample;
}

function runSorting() {
  if (allCities.length === 0) return;

  const algoKey = document.getElementById("algoSelect").value;
  const scenario = document.getElementById("scenarioSelect").value;
  const n = Math.max(1, Math.min(50000, parseInt(document.getElementById("sizeInput").value, 10) || 100));

  const strategy = strategies[algoKey] || strategies.insertion;
  sorter.setStrategy(strategy);

  const inputData = buildScenarioData(n, scenario);
  const result = sorter.executeSort(inputData);

  renderStats(strategy.getName(), n, scenario, result);
  renderTable(result.sortedCities, n);
  setStatus(`Selesai mengurutkan ${n} data kota dengan ${strategy.getName()}.`);
}

function formatScenarioLabel(scenario) {
  if (scenario === "best") return "Hampir Terurut (Best Case)";
  if (scenario === "worst") return "Terurut Terbalik (Worst Case)";
  return "Acak (Average Case)";
}

function renderStats(algoName, n, scenario, result) {
  document.getElementById("statAlgo").textContent = algoName;
  document.getElementById("statN").textContent = `n = ${n}`;
  document.getElementById("statScenario").textContent = formatScenarioLabel(scenario);
  document.getElementById("statTime").textContent = `${result.executionTimeMs.toFixed(4)} ms`;
  document.getElementById("statTimeUs").textContent = `${(result.executionTimeMs * 1000).toFixed(1)} µs (sorting saja)`;
  document.getElementById("statComparisons").textContent = result.comparisons.toLocaleString("en-US");
}

function renderTable(sortedCities, n) {
  const limit = Math.min(sortedCities.length, 50);
  document.getElementById("tableSummary").textContent = `Menampilkan ${limit} dari ${n} data`;

  const tbody = document.getElementById("resultBody");
  if (limit === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-row">Tidak ada data.</td></tr>`;
    return;
  }

  const rows = [];
  for (let i = 0; i < limit; i++) {
    const city = sortedCities[i];
    const rankClass = i < 3 ? "rank-top" : "rank-std";
    rows.push(`
      <tr>
        <td class="num"><span class="rank ${rankClass}">${i + 1}</span></td>
        <td class="city-name">${escapeHtml(city.name)}</td>
        <td>${escapeHtml(city.country)}</td>
        <td class="num pop-val">${city.population.toLocaleString("en-US")}</td>
        <td class="num coord">${escapeHtml(city.lat)}</td>
        <td class="num coord">${escapeHtml(city.lng)}</td>
      </tr>
    `);
  }
  tbody.innerHTML = rows.join("");
}

function setStatus(msg, isError = false) {
  const el = document.getElementById("statusMsg");
  el.textContent = msg;
  el.classList.toggle("error", isError);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
