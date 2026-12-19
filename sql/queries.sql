
-- Query 1: Total number of job postings
SELECT COUNT(*) AS total_jobs
FROM jobs;


-- Query 2: Top 10 job titles
SELECT title, COUNT(*) AS job_count
FROM jobs
GROUP BY title
ORDER BY job_count DESC
LIMIT 10;


-- Query 3: Top 10 job locations
SELECT location, COUNT(*) AS job_count
FROM jobs
GROUP BY location
ORDER BY job_count DESC
LIMIT 10;


-- Query 4: Top 10 companies posting jobs
SELECT companyName, COUNT(*) AS job_count
FROM jobs
GROUP BY companyName
ORDER BY job_count DESC
LIMIT 10;


-- Query 5: Average maximum salary
SELECT AVG(maximumSalary) AS average_salary
FROM jobs
WHERE maximumSalary > 0;
