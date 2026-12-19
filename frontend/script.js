
// ==========================================
// EMPLOYMENT MARKET ANALYSIS DASHBOARD
// ==========================================

const API_URL = "http://127.0.0.1:8000";

// Store chart instances
let jobTitlesChartInstance = null;
let locationsChartInstance = null;
let companiesChartInstance = null;
let salaryChartInstance = null;


// ==========================================
// 1. FETCH API DATA
// ==========================================

async function fetchData(endpoint) {

    try {

        const response = await fetch(`${API_URL}/${endpoint}`);

        if (!response.ok) {
            throw new Error(
                `${endpoint} failed: HTTP ${response.status}`
            );
        }

        return await response.json();

    } catch (error) {

        console.error(`API error (${endpoint}):`, error);
        throw error;

    }
}


// ==========================================
// 2. FORMAT NUMBERS
// ==========================================

function formatNumber(value) {

    if (value === null || value === undefined || value === "") {
        return "Not Available";
    }

    return Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}


// ==========================================
// 3. TOTAL JOB POSTINGS
// ==========================================

async function loadTotalJobs() {

    const element = document.getElementById("totalJobs");

    try {

        const data = await fetchData("total-jobs");

        element.textContent = formatNumber(data.total_jobs);

    } catch (error) {

        element.textContent = "Unable to load";
        console.error("Total jobs error:", error);

    }
}


// ==========================================
// 4. AVERAGE SALARY
// ==========================================

async function loadAverageSalary() {

    const element = document.getElementById("averageSalary");

    try {

        const data = await fetchData("average-salary");

        element.textContent =
            data.average_salary !== null &&
            data.average_salary !== undefined
                ? formatNumber(data.average_salary)
                : "Not Available";

    } catch (error) {

        element.textContent = "Unable to load";
        console.error("Average salary error:", error);

    }
}


// ==========================================
// 5. DISPLAY TABLE
// ==========================================

function displayTable(elementId, data, nameKey) {

    const container = document.getElementById(elementId);

    if (!container) return;

    if (!Array.isArray(data) || data.length === 0) {

        container.textContent = "No data available";
        return;

    }

    const table = document.createElement("table");

    const header = table.insertRow();

    const nameHeader = header.insertCell();
    const countHeader = header.insertCell();

    nameHeader.textContent = "Name";
    countHeader.textContent = "Job Postings";

    data.forEach(item => {

        const row = table.insertRow();

        row.insertCell().textContent =
            item[nameKey] ?? "Unknown";

        row.insertCell().textContent =
            formatNumber(item.job_count);

    });

    container.replaceChildren(table);

}


// ==========================================
// 6. CREATE BAR CHART
// ==========================================

function createBarChart(
    canvasId,
    labels,
    values,
    label,
    chartColor
) {

    const canvas = document.getElementById(canvasId);

    if (!canvas) {
        console.error("Canvas not found:", canvasId);
        return null;
    }

    if (typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return null;
    }

    const existingChart = Chart.getChart(canvas);

    if (existingChart) {
        existingChart.destroy();
    }

    return new Chart(canvas, {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{

                label: label,
                data: values,
                backgroundColor: chartColor,
                borderColor: chartColor,
                borderWidth: 1,
                borderRadius: 5

            }]

        },

        options: {

            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                }

            },

            scales: {

                x: {

                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    },

                    title: {
                        display: true,
                        text: "Number of Job Postings"
                    }

                },

                y: {

                    ticks: {
                        autoSkip: false
                    }

                }

            }

        }

    });

}


// ==========================================
// 7. TOP JOB TITLES
// ==========================================

async function loadJobTitles() {

    try {

        const data = await fetchData("top-job-titles");

        displayTable("jobTitles", data, "title");

        if (Array.isArray(data)) {

            jobTitlesChartInstance = createBarChart(

                "jobTitlesChart",

                data.map(item => item.title),

                data.map(item => Number(item.job_count)),

                "Job Postings",

                "rgba(37, 99, 235, 0.75)"

            );

        }

    } catch (error) {

        document.getElementById("jobTitles").textContent =
            "Unable to load job titles";

        console.error("Job titles error:", error);

    }

}


// ==========================================
// 8. TOP JOB LOCATIONS
// ==========================================

async function loadLocations() {

    try {

        const data = await fetchData("top-locations");

        displayTable("locations", data, "location");

        if (Array.isArray(data)) {

            locationsChartInstance = createBarChart(

                "locationsChart",

                data.map(item => item.location),

                data.map(item => Number(item.job_count)),

                "Job Postings",

                "rgba(16, 185, 129, 0.75)"

            );

        }

    } catch (error) {

        document.getElementById("locations").textContent =
            "Unable to load locations";

        console.error("Locations error:", error);

    }

}


// ==========================================
// 9. TOP HIRING COMPANIES
// ==========================================

async function loadCompanies() {

    try {

        const data = await fetchData("top-companies");

        displayTable("companies", data, "companyName");

        if (Array.isArray(data)) {

            companiesChartInstance = createBarChart(

                "companiesChart",

                data.map(item => item.companyName),

                data.map(item => Number(item.job_count)),

                "Job Postings",

                "rgba(245, 158, 11, 0.75)"

            );

        }

    } catch (error) {

        document.getElementById("companies").textContent =
            "Unable to load companies";

        console.error("Companies error:", error);

    }

}


// ==========================================
// 10. SALARY ANALYSIS
// ==========================================

async function loadSalaryAnalysis() {

    try {

        const data = await fetchData("salary-analysis");

        if (!Array.isArray(data) || data.length === 0) {

            document.getElementById("salaryChart").parentElement
                .textContent = "No salary data available";

            return;

        }

        const canvas = document.getElementById("salaryChart");

        if (typeof Chart === "undefined") {
            console.error("Chart.js is not loaded.");
            return;
        }

        if (Chart.getChart(canvas)) {
            Chart.getChart(canvas).destroy();
        }

        salaryChartInstance = new Chart(canvas, {

            type: "bar",

            data: {

                labels: data.map(item => item.salary_range),

                datasets: [{

                    label: "Number of Job Postings",

                    data: data.map(item => Number(item.job_count)),

                    backgroundColor: "rgba(139, 92, 246, 0.75)",

                    borderColor: "rgba(139, 92, 246, 1)",

                    borderWidth: 1,

                    borderRadius: 5

                }]

            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        display: false
                    }

                },

                scales: {

                    y: {

                        beginAtZero: true,

                        title: {
                            display: true,
                            text: "Number of Job Postings"
                        }

                    },

                    x: {

                        title: {
                            display: true,
                            text: "Salary Range"
                        }

                    }

                }

            }

        });

    } catch (error) {

        console.error("Salary analysis error:", error);

    }

}


// ==========================================
// 11. LOAD ALL DASHBOARD DATA
// ==========================================

async function loadDashboard() {

    await Promise.all([

        loadTotalJobs(),

        loadAverageSalary(),

        loadJobTitles(),

        loadLocations(),

        loadCompanies(),

        loadSalaryAnalysis()

    ]);

}


// ==========================================
// 12. DISPLAY JOB SEARCH / FILTER RESULTS
// ==========================================

function displayJobsTable(container, jobs) {

    if (!Array.isArray(jobs) || jobs.length === 0) {

        container.textContent = "No matching jobs found.";
        return;

    }

    const table = document.createElement("table");

    const headers = [
        "Job Title",
        "Company",
        "Location",
        "Minimum Salary",
        "Maximum Salary",
        "Experience"
    ];

    const headerRow = table.insertRow();

    headers.forEach(header => {

        const th = document.createElement("th");

        th.textContent = header;

        headerRow.appendChild(th);

    });

    jobs.forEach(job => {

        const row = table.insertRow();

        const values = [

            job.title,

            job.companyName ?? job.company_name,

            job.location,

            job.minimumSalary ?? job.min_salary,

            job.maximumSalary ?? job.max_salary,

            job.experience ??
                job.experienceRequired ??
                job.experience_required

        ];

        values.forEach((value, index) => {

            const cell = row.insertCell();

            if (value === null || value === undefined || value === "") {

                cell.textContent = "Not Available";

            } else if (index === 3 || index === 4) {

                cell.textContent = formatNumber(value);

            } else {

                cell.textContent = value;

            }

        });

    });

    container.replaceChildren(table);

}


// ==========================================
// 13. SEARCH JOB OPPORTUNITIES
// ==========================================

async function searchJobs() {

    const searchInput = document.getElementById("searchInput");

    const resultsContainer =
        document.getElementById("searchResults");

    const query = searchInput.value.trim();

    if (!query) {

        resultsContainer.textContent =
            "Please enter a job title, location or company.";

        return;

    }

    resultsContainer.textContent = "Searching jobs...";

    try {

        const response = await fetch(

            `${API_URL}/search-jobs?q=${encodeURIComponent(query)}`

        );

        if (!response.ok) {

            throw new Error(`Search API error: ${response.status}`);

        }

        const jobs = await response.json();

        displayJobsTable(resultsContainer, jobs);

    } catch (error) {

        console.error("Search error:", error);

        resultsContainer.textContent =
            "Unable to search jobs. Check the backend server.";

    }

}


// ==========================================
// 14. FILTER JOB OPPORTUNITIES
// ==========================================

async function filterJobs() {

    const location =
        document.getElementById("locationFilter").value.trim();

    const minSalary =
        document.getElementById("minSalary").value;

    const maxSalary =
        document.getElementById("maxSalary").value;

    const experience =
        document.getElementById("experienceFilter").value;

    const resultsContainer =
        document.getElementById("filterResults");


    // Validate salary range

    if (
        minSalary !== "" &&
        maxSalary !== "" &&
        Number(minSalary) > Number(maxSalary)
    ) {

        resultsContainer.textContent =
            "Minimum salary cannot be greater than maximum salary.";

        return;

    }

    if (
        (minSalary !== "" && Number(minSalary) < 0) ||
        (maxSalary !== "" && Number(maxSalary) < 0)
    ) {

        resultsContainer.textContent =
            "Salary cannot be negative.";

        return;

    }

    resultsContainer.textContent = "Filtering jobs...";

    try {

        const params = new URLSearchParams();

        if (location) {
            params.append("location", location);
        }

        if (minSalary !== "") {
            params.append("min_salary", minSalary);
        }

        if (maxSalary !== "") {
            params.append("max_salary", maxSalary);
        }

        if (experience) {
            params.append("experience", experience);
        }

        const response = await fetch(

            `${API_URL}/filter-jobs?${params.toString()}`

        );

        if (!response.ok) {

            const errorText = await response.text();

            throw new Error(
                `Filter API error ${response.status}: ${errorText}`
            );

        }

        const jobs = await response.json();

        displayJobsTable(resultsContainer, jobs);

    } catch (error) {

        console.error("Filter error:", error);

        resultsContainer.textContent =
            "Unable to filter jobs. Check the backend and browser console.";

    }

}


// ==========================================
// 15. RESET FILTERS
// ==========================================

function resetFilters() {

    document.getElementById("locationFilter").value = "";

    document.getElementById("minSalary").value = "";

    document.getElementById("maxSalary").value = "";

    document.getElementById("experienceFilter").value = "";

    document.getElementById("filterResults").textContent = "";

}


// ==========================================
// 16. ENTER KEY SEARCH
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    const searchInput = document.getElementById("searchInput");

    if (searchInput) {

        searchInput.addEventListener("keydown", function(event) {

            if (event.key === "Enter") {

                searchJobs();

            }

        });

    }

    // Load dashboard data only once

    loadDashboard();

});
