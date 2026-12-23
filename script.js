const tabs = document.querySelectorAll(".tab");
const sections = document.querySelectorAll(".tab-content");

// Tab switching
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    sections.forEach((section) => section.classList.remove("active"));

    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});

async function loadFilings() {
   document.getElementById("company-name").textContent =
     "Loading company data..."; 
  try {
    const response = await fetch("./data/filings.json");

    if (!response.ok) {
      throw new Error("Failed to load filings.json");
    }

    const data = await response.json();
    const companyName = data.company;
    const filings = data.filings;

    // Company name
    document.getElementById("company-name").textContent = companyName;

    // Overview summary cards
    document.getElementById("total-filings").textContent = filings.length;

    const latestFiling = filings.reduce((latest, filing) =>
      new Date(filing.filed) > new Date(latest.filed) ? filing : latest,
    );

    document.getElementById("latest-filing").textContent = latestFiling.filed;

    const uniqueForms = new Set(filings.map((filing) => filing.form));
    document.getElementById("filing-types").textContent = uniqueForms.size;

    // Recent five filings
    const recentFilings = [...filings]
      .sort((a, b) => new Date(b.filed) - new Date(a.filed))
      .slice(0, 5);

    document.getElementById("recent-filings-list").innerHTML = recentFilings
      .map(
        (filing) => `
                <div class="filing-item">
                    <div>
                        <strong>${filing.form}</strong>
                        <p>${filing.financial_year || "Financial year not available"}</p>
                    </div>
                    <span>${filing.filed}</span>
                </div>
            `,
      )
      .join("");

    // Financial records and unit normalization
    const financialFilings = filings.filter(
      (filing) => filing.revenue != null && filing.profit != null,
    );

    const normalizedFinancials = financialFilings.map((filing) => ({
      year: filing.financial_year,
      revenue:
        filing.unit === "rupees" ? filing.revenue / 100000 : filing.revenue,
      profit: filing.unit === "rupees" ? filing.profit / 100000 : filing.profit,
    }));

    const yearCounts = {};

    const years = normalizedFinancials.map((item) => {
      yearCounts[item.year] = (yearCounts[item.year] || 0) + 1;

      return yearCounts[item.year] > 1
        ? `${item.year} (${yearCounts[item.year]})`
        : item.year;
    });

    // Reusable chart function
    function createChart(id, labels, datasets) {
      const canvas = document.getElementById(id);

      if (!canvas) {
        throw new Error(`Chart canvas not found: ${id}`);
      }

      new Chart(canvas, {
        type: "line",
        data: { labels, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            intersect: false,
            mode: "index",
          },
          plugins: {
            legend: {
              position: "top",
            },
          },
        },
      });
    }

    // Revenue chart
    createChart("revenue-chart", years, [
      {
        label: "Revenue (₹ lakh)",
        data: normalizedFinancials.map((item) => item.revenue),
        borderColor: "#2563eb",
        backgroundColor: "#2563eb",
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        tension: 0.3,
      },
    ]);

    // Profit chart
    createChart("profit-chart", years, [
      {
        label: "Profit (₹ lakh)",
        data: normalizedFinancials.map((item) => item.profit),
        borderColor: "#16a34a",
        backgroundColor: "#16a34a",
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        tension: 0.3,
      },
    ]);

    // Combined chart
    createChart("combined-chart", years, [
      {
        label: "Revenue (₹ lakh)",
        data: normalizedFinancials.map((item) => item.revenue),
        borderColor: "#2563eb",
        borderWidth: 3,
        pointRadius: 4,
        tension: 0.3,
      },
      {
        label: "Profit (₹ lakh)",
        data: normalizedFinancials.map((item) => item.profit),
        borderColor: "#16a34a",
        borderWidth: 3,
        pointRadius: 4,
        tension: 0.3,
      },
    ]);

    // Directors
    const directorRecord = filings.find((filing) => filing.directors);
    const directors = directorRecord ? directorRecord.directors : [];

    document.getElementById("directors-list").innerHTML = directors
      .map(
        (director) => `
                <div class="director-card">
                    <h3>${director}</h3>
                </div>
            `,
      )
      .join("");

    // Filing search and filter
    const searchInput = document.getElementById("search-filings");
    const filterSelect = document.getElementById("filter-form");
    const allFilingsList = document.getElementById("all-filings-list");

    const formTypes = [...new Set(filings.map((filing) => filing.form))];

    formTypes.forEach((form) => {
      const option = document.createElement("option");
      option.value = form;
      option.textContent = form;
      filterSelect.appendChild(option);
    });

    function displayFilings(records) {
      allFilingsList.innerHTML = records.length
        ? records
            .map(
              (filing) => `
                    <div class="all-filing-item">
                        <div>
                            <strong>${filing.form}</strong>
                            <p>${filing.financial_year || "Financial year not available"}</p>
                        </div>
                        <span>${filing.filed}</span>
                    </div>
                `,
            )
            .join("")
        : "<p>No matching filings found.</p>";
    }

    function filterFilings() {
      const searchText = searchInput.value.toLowerCase();
      const selectedForm = filterSelect.value;

      const filtered = filings.filter((filing) => {
        const matchesSearch =
          filing.form.toLowerCase().includes(searchText) ||
          filing.filed.toLowerCase().includes(searchText) ||
          (filing.financial_year || "").toLowerCase().includes(searchText);

        const matchesForm =
          selectedForm === "all" || filing.form === selectedForm;

        return matchesSearch && matchesForm;
      });

      displayFilings(filtered);
    }

    searchInput.addEventListener("input", filterFilings);
    filterSelect.addEventListener("change", filterFilings);

    displayFilings(filings);
  } catch (error) {
    console.error("Error loading company data:", error);

    document.getElementById("company-name").textContent =
        "Unable to load company data";

    document.getElementById("overview").innerHTML =
        "<p>Something went wrong while loading the company data. Please refresh the page and try again.</p>";
}
}


loadFilings();
