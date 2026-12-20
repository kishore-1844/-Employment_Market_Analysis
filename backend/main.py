
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.database import get_connection


# ==========================================
# PROJECT PATHS
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"


# ==========================================
# EMPLOYMENT MARKET ANALYSIS API
# ==========================================

app = FastAPI(
    title="Employment Market Analysis API",
    version="1.1.0"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# HELPER: GET DATABASE COLUMNS
# ==========================================

def get_job_columns(conn):

    rows = conn.execute(
        "PRAGMA table_info(jobs)"
    ).fetchall()

    return {
        row["name"]
        for row in rows
    }


# ==========================================
# 1. HOME PAGE
# ==========================================

@app.get("/")
def home():

    return FileResponse(
        FRONTEND_DIR / "index.html"
    )


# ==========================================
# 2. TOTAL JOB POSTINGS
# ==========================================

@app.get("/total-jobs")
def total_jobs():

    conn = get_connection()

    try:

        result = conn.execute("""
            SELECT COUNT(*) AS total_jobs
            FROM jobs
        """).fetchone()

        return {
            "total_jobs": result["total_jobs"]
        }

    finally:
        conn.close()


# ==========================================
# 3. TOP 10 JOB TITLES
# ==========================================

@app.get("/top-job-titles")
def top_job_titles():

    conn = get_connection()

    try:

        rows = conn.execute("""
            SELECT
                title,
                COUNT(*) AS job_count
            FROM jobs
            WHERE title IS NOT NULL
            GROUP BY title
            ORDER BY job_count DESC
            LIMIT 10
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


# ==========================================
# 4. AVERAGE SALARY
# ==========================================

@app.get("/average-salary")
def average_salary():

    conn = get_connection()

    try:

        result = conn.execute("""
            SELECT
                AVG(maximumSalary) AS average_salary
            FROM jobs
            WHERE maximumSalary > 0
        """).fetchone()

        return {
            "average_salary": result["average_salary"]
        }

    finally:
        conn.close()


# ==========================================
# 5. TOP 10 COMPANIES
# ==========================================

@app.get("/top-companies")
def top_companies():

    conn = get_connection()

    try:

        rows = conn.execute("""
            SELECT
                companyName,
                COUNT(*) AS job_count
            FROM jobs
            WHERE companyName IS NOT NULL
            GROUP BY companyName
            ORDER BY job_count DESC
            LIMIT 10
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


# ==========================================
# 6. TOP 10 LOCATIONS
# ==========================================

@app.get("/top-locations")
def top_locations():

    conn = get_connection()

    try:

        rows = conn.execute("""
            SELECT
                location,
                COUNT(*) AS job_count
            FROM jobs
            WHERE location IS NOT NULL
              AND TRIM(location) != ''
            GROUP BY location
            ORDER BY job_count DESC
            LIMIT 10
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


# ==========================================
# 7. DATABASE COLUMNS
# ==========================================

@app.get("/database-columns")
def database_columns():

    conn = get_connection()

    try:

        rows = conn.execute(
            "PRAGMA table_info(jobs)"
        ).fetchall()

        return [
            {
                "column_name": row["name"],
                "data_type": row["type"]
            }
            for row in rows
        ]

    finally:
        conn.close()


# ==========================================
# 8. SALARY ANALYSIS
# ==========================================

@app.get("/salary-analysis")
def salary_analysis():

    conn = get_connection()

    try:

        rows = conn.execute("""
            SELECT

                CASE

                    WHEN maximumSalary < 300000
                        THEN 'Below 3 Lakh'

                    WHEN maximumSalary < 600000
                        THEN '3 - 6 Lakh'

                    WHEN maximumSalary < 900000
                        THEN '6 - 9 Lakh'

                    WHEN maximumSalary < 1200000
                        THEN '9 - 12 Lakh'

                    ELSE 'Above 12 Lakh'

                END AS salary_range,

                COUNT(*) AS job_count

            FROM jobs

            WHERE maximumSalary > 0

            GROUP BY salary_range

            ORDER BY MIN(maximumSalary)

        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


# ==========================================
# 9. SEARCH JOB OPPORTUNITIES
# ==========================================

@app.get("/search-jobs")
def search_jobs(q: str = ""):

    conn = get_connection()

    try:

        search_term = q.strip()

        if not search_term:
            return []

        columns = get_job_columns(conn)

        searchable_columns = [

            column

            for column in [
                "title",
                "location",
                "companyName"
            ]

            if column in columns

        ]

        if not searchable_columns:

            raise HTTPException(
                status_code=400,
                detail="No searchable columns found"
            )

        conditions = " OR ".join(

            f'CAST("{column}" AS TEXT) LIKE ?'

            for column in searchable_columns

        )

        parameters = [
            f"%{search_term}%"
        ] * len(searchable_columns)

        rows = conn.execute(

            f"""
            SELECT *
            FROM jobs
            WHERE {conditions}
            LIMIT 100
            """,

            parameters

        ).fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


# ==========================================
# 10. FILTER JOB OPPORTUNITIES
# ==========================================

@app.get("/filter-jobs")
def filter_jobs(

    location: str = None,

    min_salary: float = None,

    max_salary: float = None,

    experience: str = None

):

    conn = get_connection()

    try:

        columns = get_job_columns(conn)

        conditions = []

        parameters = []

        # ----------------------------------
        # LOCATION FILTER
        # ----------------------------------

        if location:

            if "location" not in columns:

                raise HTTPException(
                    status_code=400,
                    detail="Location column not found"
                )

            conditions.append(
                'LOWER("location") LIKE LOWER(?)'
            )

            parameters.append(
                f"%{location.strip()}%"
            )

        # ----------------------------------
        # SALARY COLUMN DETECTION
        # ----------------------------------

        max_salary_column = next(

            (
                column

                for column in [
                    "maximumSalary",
                    "max_salary",
                    "maximum_salary"
                ]

                if column in columns

            ),

            None

        )

        min_salary_column = next(

            (
                column

                for column in [
                    "minimumSalary",
                    "min_salary",
                    "minimum_salary"
                ]

                if column in columns

            ),

            None

        )

        # ----------------------------------
        # MINIMUM SALARY FILTER
        # ----------------------------------

        if min_salary is not None:

            if max_salary_column is None:

                raise HTTPException(
                    status_code=400,
                    detail="Maximum salary column not found"
                )

            conditions.append(
                f'CAST("{max_salary_column}" AS REAL) >= ?'
            )

            parameters.append(min_salary)

        # ----------------------------------
        # MAXIMUM SALARY FILTER
        # ----------------------------------

        if max_salary is not None:

            if max_salary_column is None:

                raise HTTPException(
                    status_code=400,
                    detail="Maximum salary column not found"
                )

            if min_salary_column:

                # Job salary range must overlap
                # the requested salary range.

                conditions.append(
                    f"""
                    CAST(
                        COALESCE(
                            NULLIF("{min_salary_column}", ''),
                            "{max_salary_column}"
                        ) AS REAL
                    ) <= ?
                    """
                )

            else:

                conditions.append(
                    f'CAST("{max_salary_column}" AS REAL) <= ?'
                )

            parameters.append(max_salary)

        # ----------------------------------
        # EXPERIENCE FILTER
        # ----------------------------------

        if experience:

            experience_column = next(

                (
                    column

                    for column in [
                        "experience",
                        "experienceRequired",
                        "experience_required",
                        "experienceLevel",
                        "experience_level",
                        "yearsExperience",
                        "years_experience"
                    ]

                    if column in columns

                ),

                None

            )

            if experience_column is None:

                raise HTTPException(
                    status_code=400,
                    detail="Experience column not found. Check /database-columns."
                )

            experience_value = experience.strip()

            if experience_value.lower() == "fresher":

                conditions.append(

                    f"""
                    (
                        LOWER(CAST("{experience_column}" AS TEXT))
                        LIKE '%fresher%'

                        OR

                        CAST(
                            "{experience_column}" AS REAL
                        ) = 0
                    )
                    """

                )

            else:

                try:

                    years = float(
                        experience_value.replace("+", "")
                    )

                except ValueError:

                    raise HTTPException(
                        status_code=422,
                        detail="Invalid experience value"
                    )

                # Numeric experience values are treated
                # as a minimum number of years.

                conditions.append(

                    f"""
                    CAST(
                        REPLACE(
                            REPLACE(
                                CAST("{experience_column}" AS TEXT),
                                '+',
                                ''
                            ),
                            'Years',
                            ''
                        ) AS REAL
                    ) >= ?
                    """

                )

                parameters.append(years)

        # ----------------------------------
        # BUILD FILTER QUERY
        # ----------------------------------

        query = "SELECT * FROM jobs"

        if conditions:

            query += " WHERE " + " AND ".join(conditions)

        query += " LIMIT 100"

        rows = conn.execute(
            query,
            parameters
        ).fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


# ==========================================
# FRONTEND STATIC FILES
# ==========================================

app.mount(
    "/",
    StaticFiles(directory=FRONTEND_DIR),
    name="frontend"
)
