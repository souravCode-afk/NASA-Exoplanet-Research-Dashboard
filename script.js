let planets = [];
let yearChart = null;
let radiusChart = null;

Papa.parse("exoplanets.csv", {
  download: true,
  header: true,
  skipEmptyLines: true,
  complete: function (results) {

    const raw = results.data;

    const unique = new Map();
    raw.forEach(row => {
      const name = row.pl_name?.trim();
      if (name && !unique.has(name)) {
        unique.set(name, row);
      }
    });

    planets = [...unique.values()].map(p => ({
      name: p.pl_name?.trim() || "",
      method: (p.discoverymethod || p.discovery_method || "")
                .trim(),
      year: (p.disc_year || "").toString().trim(),
      facility: (p.disc_facility || "").trim(),

      period: parseFloat(p.pl_orbper),
      semiMajor: parseFloat(p.pl_orbsmax),
      radius: parseFloat(p.pl_rade),
      mass: parseFloat(p.pl_bmasse),
      starMass: parseFloat(p.st_mass)
    }));

    populateDropdowns(planets);
    runAnalysis(planets);
  }
});


function populateDropdowns(data) {
  fillSelect("year", new Set(data.map(p => p.year).filter(Boolean)));
  fillSelect("method", new Set(data.map(p => p.method).filter(Boolean)));
  fillSelect("facility", new Set(data.map(p => p.facility).filter(Boolean)));
}

function fillSelect(id, values) {
  const select = document.getElementById(id);
  select.innerHTML = `<option value="">${select.options[0].text}</option>`;

  [...values].sort().forEach(v => {
    const option = document.createElement("option");
    option.value = v;
    option.textContent = v;
    select.appendChild(option);
  });
}


document.getElementById("search").addEventListener("click", () => {

  const year = document.getElementById("year").value;
  const method = document.getElementById("method").value;
  const facility = document.getElementById("facility").value;

  if (!year && !method && !facility) {
    document.getElementById("error").textContent =
      "Please select at least one filter.";
    return;
  }

  document.getElementById("error").textContent = "";

  const filtered = planets.filter(p =>
    (!year || p.year == year) &&
    (!method || p.method == method) &&
    (!facility || p.facility == facility)
  );

  renderTable(filtered);
  runAnalysis(filtered);
});

document.getElementById("clear").addEventListener("click", () => {

  document.getElementById("year").value = "";
  document.getElementById("method").value = "";
  document.getElementById("facility").value = "";
  document.getElementById("error").textContent = "";

  renderTable([]);
  runAnalysis(planets);
});


function renderTable(data) {
  const tbody = document.querySelector("#results tbody");
  tbody.innerHTML = "";

  if (data.length === 0) return;

  data.forEach(p => {

    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>
        <a href="https://exoplanetarchive.ipac.caltech.edu/overview/${p.name}"
           target="_blank">${p.name}</a>
      </td>
      <td>${p.method || "-"}</td>
      <td>${p.year || "-"}</td>
      <td>${p.facility || "-"}</td>
    `;

    tbody.appendChild(tr);
  });
}


function runAnalysis(data) {

  updateStats(data);
  buildYearChart(data);
  buildRadiusHistogram(data);
}


function updateStats(data) {

  const radiusMass = data.filter(p =>
    !isNaN(p.radius) && !isNaN(p.mass)
  );

  const keplerSet = data.filter(p =>
    !isNaN(p.period) &&
    !isNaN(p.semiMajor) &&
    !isNaN(p.starMass)
  );

  const rmCorr = radiusMass.length > 2
    ? pearson(
        radiusMass.map(p => p.radius),
        radiusMass.map(p => p.mass)
      )
    : 0;

  const keplerCorr = keplerSet.length > 2
    ? pearson(
        keplerSet.map(p => p.period ** 2),
        keplerSet.map(p => (p.semiMajor ** 3) / p.starMass)
      )
    : 0;

  document.getElementById("stats").innerHTML = `
    <div class="stat-card">
      <h3>Total Planets</h3>
      <p>${data.length}</p>
    </div>

    <div class="stat-card">
      <h3>Radius–Mass Correlation</h3>
      <p>${rmCorr.toFixed(3)}</p>
    </div>

    <div class="stat-card">
      <h3>Kepler Law Correlation</h3>
      <p>${keplerCorr.toFixed(3)}</p>
    </div>
  `;
}


function buildYearChart(data) {

  const yearCount = {};

  data.forEach(p => {
    if (!p.year) return;
    yearCount[p.year] = (yearCount[p.year] || 0) + 1;
  });

  const labels = Object.keys(yearCount).sort();
  const values = labels.map(y => yearCount[y]);

  if (yearChart) yearChart.destroy();

  yearChart = new Chart(document.getElementById("yearChart"), {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Discoveries Per Year",
        data: values,
        borderColor: "#4fc3f7",
        fill: false
      }]
    },
    options: {
      responsive: true
    }
  });
}


function buildRadiusHistogram(data) {

  const bins = {
    "0-1": 0,
    "1-2": 0,
    "2-4": 0,
    "4-10": 0,
    "10+": 0
  };

  data.forEach(p => {
    if (isNaN(p.radius)) return;

    if (p.radius <= 1) bins["0-1"]++;
    else if (p.radius <= 2) bins["1-2"]++;
    else if (p.radius <= 4) bins["2-4"]++;
    else if (p.radius <= 10) bins["4-10"]++;
    else bins["10+"]++;
  });

  if (radiusChart) radiusChart.destroy();

  radiusChart = new Chart(document.getElementById("radiusChart"), {
    type: "bar",
    data: {
      labels: Object.keys(bins),
      datasets: [{
        label: "Planet Radius Distribution",
        data: Object.values(bins),
        backgroundColor: "#66bb6a"
      }]
    },
    options: {
      responsive: true
    }
  });
}


function pearson(x, y) {

  const n = x.length;
  if (n === 0) return 0;

  const avgX = average(x);
  const avgY = average(y);

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < n; i++) {
    numerator += (x[i] - avgX) * (y[i] - avgY);
    denomX += (x[i] - avgX) ** 2;
    denomY += (y[i] - avgY) ** 2;
  }

  if (denomX === 0 || denomY === 0) return 0;

  return numerator / Math.sqrt(denomX * denomY);
}

function average(arr) {
  return arr.reduce((sum, val) => sum + val, 0) / arr.length;
}
