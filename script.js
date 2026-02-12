let planets = [];

Papa.parse("exoplanets.csv", {
  download: true,
  header: true,
  skipEmptyLines: true,
  complete: function (results) {
    planets = results.data.filter(p => p.hostname);

    const map = new Map();
    planets.forEach(p => {
      if (!map.has(p.hostname)) {
        map.set(p.hostname, p);
      }
    });
    planets = [...map.values()];

    populateDropdowns(planets);
    console.log("Loaded planets:", planets.length);
  }
});

function populateDropdowns(data) {
  fillSelect("year", new Set(data.map(p => p.disc_year)));
  fillSelect("method", new Set(data.map(p => p.discoverymethod)));
  fillSelect("facility", new Set(data.map(p => p.disc_facility)));
}

function fillSelect(id, values) {
  const select = document.getElementById(id);
  [...values].filter(Boolean).sort().forEach(v => {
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

  const results = planets.filter(p =>
    (!year || p.disc_year == year) &&
    (!method || p.discoverymethod === method) &&
    (!facility || p.disc_facility === facility)
  );

  renderTable(results);
});

document.getElementById("clear").addEventListener("click", () => {
  document.getElementById("year").value = "";
  document.getElementById("method").value = "";
  document.getElementById("facility").value = "";
  document.getElementById("error").textContent = "";
  document.querySelector("#results tbody").innerHTML = "";
});

function renderTable(data) {
  const tbody = document.querySelector("#results tbody");
  tbody.innerHTML = "";

  data.forEach(p => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>
        <a href="https://exoplanetarchive.ipac.caltech.edu/overview/${p.hostname}"
           target="_blank">${p.hostname}</a>
      </td>
      <td>${p.discoverymethod}</td>
      <td>${p.disc_year}</td>
      <td>${p.disc_facility}</td>
    `;

    tbody.appendChild(tr);
  });
}
