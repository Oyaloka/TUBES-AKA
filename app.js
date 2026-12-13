async function loadCitiesDataset() {
  try {
    const response = await fetch("./data/worldcities.csv");
    if (!response.ok) {
      throw new Error(`Gagal memuat file (${response.status})`);
    }

    const csvText = await response.text();
    const lines = csvText.split(/\r?\n/).filter((line) => line.trim() !== "");
    if (lines.length < 2) {
      throw new Error("File CSV kosong atau tidak punya data.");
    }

    const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
    const nameIdx = headers.findIndex((h) => h === "city" || h === "city_ascii" || h === "name");
    const countryIdx = headers.findIndex((h) => h === "country");
    const popIdx = headers.findIndex((h) => h === "population");
    const latIdx = headers.findIndex((h) => h === "lat");
    const lngIdx = headers.findIndex((h) => h === "lng");

    const parsed = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCSVLine(lines[i]);
      const population = parseFloat(cols[popIdx]);
      if (!isNaN(population) && population > 0) {
        parsed.push({
          name: cols[nameIdx] || "Unknown",
          country: cols[countryIdx] || "-",
          population: Math.round(population),
          lat: parseFloat(cols[latIdx]) || 0,
          lng: parseFloat(cols[lngIdx]) || 0,
        });
      }
    }

    if (parsed.length === 0) {
      throw new Error("Tidak ada baris populasi valid di CSV.");
    }

    allCities = parsed;
    prepareDataset();
    runSorting();
  } catch (err) {
    console.error("Gagal membaca dataset dari folder data:", err.message);
    tableSubtitle.textContent = "Gagal memuat dataset dari folder data";
    cityTableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 24px; color: #b91c1c;">
          Pastikan path file CSV di folder <strong>data</strong> sudah benar dan jalankan lewat Live Server.
        </td>
      </tr>
    `;
  }
}
