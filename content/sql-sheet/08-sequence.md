# Streaks, gaps and levels
id: sheet-sequence
blurb: LAG and LEAD, moving averages, gaps and islands, and queries that call themselves.

These are the questions that decide interviews. The rows belong together because they **follow each other**: free seats in a row, days with the same result, a boss of a boss. There are only a few tricks, and each of them appears several times here.

## Look at the neighbour row
```sql
SELECT order_id, order_date, amount,
       LAG(amount)  OVER (ORDER BY order_date) AS amount_before,
       LEAD(amount) OVER (ORDER BY order_date) AS amount_after
FROM   orders
WHERE  order_id <= 104
ORDER  BY order_date;
```
`LAG` looks one row back and `LEAD` one row ahead. The first row has nothing before it, so it gets `NULL`.

## Add up as you go
With `ORDER BY` inside `OVER`, a sum grows row by row. A **frame** says how many rows it may use.
```sql
SELECT order_date, amount,
       SUM(amount) OVER (ORDER BY order_date) AS running_total,
       SUM(amount) OVER (ORDER BY order_date
                         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS last_three
FROM   orders
WHERE  order_id <= 105
ORDER  BY order_date;
```

## The trick for runs: value minus row number
Take the numbers 1, 2, 3, 7, 8 and count the rows beside them.
| number | row number | number - row number |
|---|---|---|
| 1 | 1 | 0 |
| 2 | 2 | 0 |
| 3 | 3 | 0 |
| 7 | 4 | 3 |
| 8 | 5 | 3 |
As long as the numbers go up by 1, both columns grow together and the difference stays the same. After a hole the difference jumps. So every run has its own difference, and you can **group by it**. This is called **gaps and islands**.

## A query that feeds itself
A **recursive CTE** has two parts: where to start, and how to get the next rows from the last ones. It stops when nothing new comes.
```sql
WITH RECURSIVE counter AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM counter WHERE n < 5
)
SELECT n FROM counter;
```
> gotcha Always write the stop: Without `WHERE n < 5` the query would go on forever. MySQL stops it with an error after 1000 rounds.

### Restaurant Payment Trends
level: medium
tag: moving 7-day average
order: yes
terms: window frame, window function, CTE
A restaurant wants to see its trend. For each day, show the total that all guests paid in the 7 days up to and including that day, and the average per day, rounded to 2 digits. Start with the first day that has 7 full days. There is at least one guest every day. Sort by day.

table payments: guest_id int pk, name, visited_on date pk, amount int
1 | Jona | 2024-01-01 | 100
2 | Dan | 2024-01-02 | 110
3 | Jaime | 2024-01-03 | 120
4 | Kai | 2024-01-04 | 130
5 | Wim | 2024-01-05 | 110
6 | Elva | 2024-01-06 | 140
7 | Anna | 2024-01-07 | 150
8 | Maria | 2024-01-08 | 80
9 | Jaze | 2024-01-09 | 110
1 | Jona | 2024-01-10 | 130
3 | Jaime | 2024-01-10 | 150
test
payments
1 | A | 2024-02-25 | 7
2 | B | 2024-02-25 | 7
1 | A | 2024-02-26 | 1
1 | A | 2024-02-27 | 1
1 | A | 2024-02-28 | 1
1 | A | 2024-02-29 | 1
1 | A | 2024-03-01 | 1
1 | A | 2024-03-02 | 1
2 | B | 2024-03-02 | 4
1 | A | 2024-03-03 | 10
hint: 10 January has two guests. Make one row per day first, then look at 7 rows.
way: One row per day, then a frame of 7 rows
Add up each day. Then let a window add the current day and the 6 days before it.
```sql
WITH days AS (
  SELECT visited_on, SUM(amount) AS day_total
  FROM   payments
  GROUP  BY visited_on
),
moving AS (
  SELECT visited_on,
         SUM(day_total) OVER (ORDER BY visited_on
                              ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS amount,
         ROW_NUMBER() OVER (ORDER BY visited_on) AS day_no
  FROM   days
)
SELECT visited_on, amount,
       ROUND(amount / 7, 2) AS average_amount
FROM   moving
WHERE  day_no >= 7
ORDER  BY visited_on;
```
1. `days` has one row per day. 10 January becomes 130 + 150 = 280.
2. `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` means this row and the 6 rows before it, so 7 days.
3. The first six days do not have 7 days yet. `day_no >= 7` removes them.
4. 7 January: 100 + 110 + 120 + 130 + 110 + 140 + 150 = 860, and 860 / 7 = 122.86.
why: A frame counts **rows**, not days. That is why we need exactly one row per day first. Such a value is called a **moving average**. It smooths out single good or bad days, so the trend can be seen.
way: Self join by date
Pair each day with all payments of the 7 days that end on it.
```sql
SELECT d.visited_on,
       SUM(p.amount) AS amount,
       ROUND(SUM(p.amount) / 7, 2) AS average_amount
FROM  (SELECT DISTINCT visited_on FROM payments) AS d
JOIN   payments p ON p.visited_on BETWEEN d.visited_on - INTERVAL 6 DAY AND d.visited_on
WHERE  d.visited_on >= (SELECT MIN(visited_on) FROM payments) + INTERVAL 6 DAY
GROUP  BY d.visited_on
ORDER  BY d.visited_on;
```
1. `d` is the list of days.
2. Each day finds the payments from 6 days before up to itself.
3. The first 6 days are left out with a test on the date.
why: This one counts real days, so it would still be right if a day were missing. It is slower, because each payment is read up to 7 times.
remember: Last 7 days: one row per day, then `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`.

### Find the Largest Window Between User Visits
level: medium
tag: LEAD · DATEDIFF
order: yes
terms: LAG and LEAD, DATEDIFF, COALESCE
Today is 1 January 2021. For each user, look at the number of days between one visit and the next, and between the last visit and today. Show the largest of these numbers for each user, sorted by user id.

table user_visits: user_id int pk, visit_date date pk
1 | 2020-11-28
1 | 2020-10-20
1 | 2020-12-03
2 | 2020-10-05
2 | 2020-12-09
3 | 2020-11-11
test
user_visits
1 | 2020-12-31
2 | 2020-12-30
2 | 2020-12-20
3 | 2020-01-01
3 | 2020-01-02
hint: Put the next visit next to each visit. What is "next" for the last one?
way: LEAD with a default value
Fetch the date of the next visit. The last visit gets today as its next date.
```sql
WITH windows AS (
  SELECT user_id,
         DATEDIFF(
           COALESCE(LEAD(visit_date) OVER (PARTITION BY user_id ORDER BY visit_date),
                    '2021-01-01'),
           visit_date) AS days_until_next
  FROM   user_visits
)
SELECT user_id, MAX(days_until_next) AS biggest_window
FROM   windows
GROUP  BY user_id
ORDER  BY user_id;
```
1. User 1 has visits on 20 October, 28 November and 3 December.
2. `LEAD` gives 28 November, 3 December and `NULL`. `COALESCE` turns the `NULL` into 1 January.
3. The differences are 39, 5 and 29 days. The largest is 39.
why: `PARTITION BY user_id` is needed, or the last visit of user 1 would be followed by the first visit of user 2. You can also give `LEAD` a default value directly: `LEAD(visit_date, 1, '2021-01-01')`.
remember: Distance to the next row is `DATEDIFF(LEAD(date), date)`.

### Available Seat Streaks
level: medium
tag: neighbours
order: yes
terms: LAG and LEAD, self join, gaps and islands
A row of cinema seats is numbered 1, 2, 3 and so on. `free` is 1 if a seat is free. Show all free seats that have at least one free seat right next to them, sorted by seat number.

table cinema: seat_id int pk, free int
1 | 1
2 | 0
3 | 1
4 | 1
5 | 1
6 | 0
7 | 1
test
cinema
1 | 1
2 | 1
3 | 0
4 | 1
5 | 0
6 | 0
7 | 1
8 | 1
hint: A seat is good if it is free and the seat before or the seat after is free too.
way: LAG and LEAD
Look at the seat before and the seat after.
```sql
WITH seats AS (
  SELECT seat_id, free,
         LAG(free)  OVER (ORDER BY seat_id) AS free_before,
         LEAD(free) OVER (ORDER BY seat_id) AS free_after
  FROM   cinema
)
SELECT seat_id
FROM   seats
WHERE  free = 1
  AND (free_before = 1 OR free_after = 1)
ORDER  BY seat_id;
```
1. Seat 3 is free and seat 4 after it is free, so seat 3 stays.
2. Seat 5 is free and seat 4 before it is free, so seat 5 stays.
3. Seats 1 and 7 are free, but their neighbours are not.
why: Seat 1 has no seat before it, so `free_before` is `NULL`. `NULL = 1` is not true, which is right here.
way: Self join
Pair each seat with a neighbour whose number differs by 1.
```sql
SELECT DISTINCT a.seat_id
FROM   cinema a
JOIN   cinema b ON ABS(a.seat_id - b.seat_id) = 1
WHERE  a.free = 1
  AND  b.free = 1
ORDER  BY a.seat_id;
```
1. `ABS(x)` drops the minus sign, so a difference of 1 in both directions fits.
2. Keep the pairs in which both seats are free.
3. Seat 4 has two free neighbours and is found twice, so use `DISTINCT`.
why: It is short, but `ABS(...)` can't use an index, so it gets slow with many rows.
remember: Direct neighbours: `LAG` and `LEAD`. Whole runs: gaps and islands, as in the next problem.

### Find Continuous Ranges in Logs
level: medium
tag: gaps and islands
order: yes
terms: gaps and islands, ROW_NUMBER, GROUP BY
Some log numbers were deleted. Show the ranges of numbers that are still there without a hole: the first and the last number of each range, sorted by the first.

table logs: log_id int pk
1
2
3
7
8
10
test
logs
5
6
8
12
13
14
hint: Write the row number next to each log number and subtract. What do you notice?
way: Number minus row number
The difference is the same for all numbers of one run. Group by it.
```sql
WITH marked AS (
  SELECT log_id,
         log_id - ROW_NUMBER() OVER (ORDER BY log_id) AS grp
  FROM   logs
)
SELECT MIN(log_id) AS start_id,
       MAX(log_id) AS end_id
FROM   marked
GROUP  BY grp
ORDER  BY start_id;
```
1. The row numbers are 1 to 6. The differences are 0, 0, 0, 3, 3 and 4.
2. Equal differences belong to the same run: {1, 2, 3}, {7, 8} and {10}.
3. The smallest number of a group is the start, the largest is the end.
why: Inside a run, the log number and the row number both grow by 1, so the difference does not change. At a hole the log number jumps and the row number does not. The value of `grp` means nothing by itself. It is only a label for the run.
remember: Runs of following numbers: `GROUP BY value - ROW_NUMBER()`.

### Track Continuous Periods of Task Failures and Successes
level: hard
tag: gaps and islands with dates
order: yes
terms: gaps and islands, UNION ALL, ROW_NUMBER
A task runs once a day and either fails or succeeds. Each day is in one of the two tables. For the year 2019, show the periods of days in a row with the same result: the state (`failed` or `succeeded`), the first day and the last day. Sort by the first day.

table failed: fail_date date pk
2018-12-28
2018-12-29
2019-01-04
2019-01-05
table succeeded: success_date date pk
2018-12-30
2018-12-31
2019-01-01
2019-01-02
2019-01-03
2019-01-06
test
failed
2019-12-31
2020-01-01
2019-02-28
2019-03-01
succeeded
2019-02-27
2019-03-02
hint: Put both tables into one list with the state. Then use the trick of the last problem, separately for each state.
way: Date minus row number
Make one list of days with their state. Number the days inside each state. Day minus number is the same for a whole run.
```sql
WITH days AS (
  SELECT 'failed' AS period_state, fail_date AS day FROM failed
  UNION ALL
  SELECT 'succeeded', success_date FROM succeeded
),
marked AS (
  SELECT period_state, day,
         DATE_SUB(day, INTERVAL ROW_NUMBER() OVER (PARTITION BY period_state
                                                   ORDER BY day) DAY) AS grp
  FROM   days
  WHERE  day BETWEEN '2019-01-01' AND '2019-12-31'
)
SELECT period_state,
       MIN(day) AS start_date,
       MAX(day) AS end_date
FROM   marked
GROUP  BY period_state, grp
ORDER  BY start_date;
```
1. `days` is one list of all days, each with its state. `WHERE` keeps only 2019.
2. The good days are 1, 2, 3 and 6 January with the numbers 1, 2, 3 and 4.
3. Take the number away from the date: 31 December, 31 December, 31 December, 2 January. The first three are one run.
4. Group by state and by this date, and take the first and the last day.
why: It is the same trick as with plain numbers. Taking 1 day, 2 days, 3 days away from three following days always lands on the same day. Group by the state as well, because a failed run and a good run can land on the same date by chance.
remember: Runs of days: `GROUP BY state, date - ROW_NUMBER() days`.

### Suspended Accounts
level: medium
tag: overlapping times · self join
terms: self join, DISTINCT, BETWEEN
An account must be suspended if it was used from two different internet addresses at the same moment. Each row is one session with its start and end. Show the ids of these accounts, each once.

table sessions: account_id int, ip_address int, login datetime, logout datetime
1 | 1 | 2024-02-01 09:00:00 | 2024-02-01 09:30:00
1 | 2 | 2024-02-01 08:00:00 | 2024-02-01 11:30:00
2 | 6 | 2024-02-01 20:30:00 | 2024-02-01 22:00:00
2 | 7 | 2024-02-02 20:30:00 | 2024-02-02 22:00:00
3 | 9 | 2024-02-01 16:00:00 | 2024-02-01 16:59:59
3 | 13 | 2024-02-01 17:00:00 | 2024-02-01 17:59:59
4 | 10 | 2024-02-01 16:00:00 | 2024-02-01 17:00:00
4 | 11 | 2024-02-01 17:00:00 | 2024-02-01 17:59:59
test
sessions
1 | 1 | 2024-01-01 10:00:00 | 2024-01-01 12:00:00
1 | 1 | 2024-01-01 11:00:00 | 2024-01-01 13:00:00
2 | 1 | 2024-01-01 10:00:00 | 2024-01-01 12:00:00
3 | 2 | 2024-01-01 10:00:00 | 2024-01-01 12:00:00
4 | 5 | 2024-01-01 10:00:00 | 2024-01-01 12:00:00
4 | 6 | 2024-01-01 11:00:00 | 2024-01-01 11:10:00
hint: When do two periods overlap? One of them starts while the other one is still running.
way: Pair the sessions of one account
Look for two sessions of the same account with different addresses, where the second one starts during the first.
```sql
SELECT DISTINCT a.account_id
FROM   sessions a
JOIN   sessions b ON b.account_id = a.account_id
                 AND b.ip_address <> a.ip_address
                 AND b.login BETWEEN a.login AND a.logout;
```
1. Account 1: the session from 09:00 starts while the session from 08:00 to 11:30 is running. They overlap.
2. Account 2 used its addresses on different days.
3. Account 3: one session ends at 16:59:59 and the next starts at 17:00:00. They do not touch.
4. Account 4: one ends at 17:00:00 and the other starts in the same second. `BETWEEN` includes the ends, so this counts.
why: If two periods overlap, the one that starts later always starts during the other. So this single test is enough: the join tries each pair both ways.
way: The general test for overlap
Two periods overlap if each one starts before the other one ends.
```sql
SELECT DISTINCT a.account_id
FROM   sessions a
JOIN   sessions b ON b.account_id = a.account_id
                 AND b.ip_address > a.ip_address
                 AND a.login <= b.logout
                 AND b.login <= a.logout;
```
1. `b.ip_address > a.ip_address` looks at each pair only once.
2. `a.login <= b.logout` and `b.login <= a.logout` together mean "they share at least one moment".
why: Learn this pair of tests. It works for bookings, meetings and price periods.
remember: A and B overlap when `A.start <= B.end AND B.start <= A.end`.

### Minimum Distance Between Points
level: medium
tag: self join · distance
terms: self join, aggregate function, ROUND
Each row is a point on a flat map. Show the shortest distance between any two points, rounded to 2 digits. The distance between two points is the square root of (difference in x) squared plus (difference in y) squared.

table points: x int pk, y int pk
-1 | -1
0 | 0
-1 | -2
test
points
0 | 0
0 | 3
5 | 5
-4 | 9
hint: Pair each point with every other point, but not with itself.
way: All pairs, then the smallest
Join the table to itself without pairing a point with itself, calculate each distance, take the smallest.
```sql
SELECT ROUND(SQRT(MIN(POWER(a.x - b.x, 2) + POWER(a.y - b.y, 2))), 2) AS shortest
FROM   points a
JOIN   points b ON a.x <> b.x OR a.y <> b.y;
```
1. `ON a.x <> b.x OR a.y <> b.y` means the points differ in at least one number, so they are not the same point.
2. `POWER(n, 2)` is n times n. A negative difference becomes positive, so the direction does not matter.
3. The smallest sum is 1, for (-1, -1) and (-1, -2). Its square root is 1.
why: Without the `ON` test each point is also paired with itself, and the answer is always 0. It must be `OR`: with `AND`, points with the same x would be skipped. Take the square root once at the end, because the smallest square also has the smallest root.
way: Each pair only once
(a, b) and (b, a) have the same distance. Look at only one of them.
```sql
SELECT ROUND(MIN(SQRT(POWER(a.x - b.x, 2) + POWER(a.y - b.y, 2))), 2) AS shortest
FROM   points a
JOIN   points b ON a.x < b.x
                OR (a.x = b.x AND a.y < b.y);
```
1. A point is paired only with points further right, or straight above it.
2. Now each pair appears once.
why: That is half the work. With 1000 points there are still about 500,000 pairs, because every point meets every other point.
remember: All pairs of one table: a self join with a test that keeps a row away from itself.

### Find All Employees Reporting to the Head of the Company
level: medium
tag: recursive CTE
order: yes
terms: recursive CTE, self join, UNION ALL
The head of the company has the id 1 and is stored as their own manager. Show the ids of all employees who report to the head, directly or through other managers, sorted by id. Do not show the head.

table employees: employee_id int pk, name, manager_id int
1 | Boss | 1
3 | Alma | 3
2 | Bo | 1
4 | Daniel | 2
7 | Luis | 4
8 | Jon | 3
9 | Angela | 8
77 | Robert | 1
test
employees
1 | Z | 1
2 | A | 1
3 | B | 2
4 | C | 3
5 | D | 4
6 | E | 5
7 | F | 7
hint: Start with the people directly under the head. Then find the people under those, and so on.
way: Recursive CTE
Start with the direct reports. In each round, add the people who report to somebody already on the list.
```sql
WITH RECURSIVE team AS (
  SELECT employee_id
  FROM   employees
  WHERE  manager_id = 1
    AND  employee_id <> 1
  UNION ALL
  SELECT e.employee_id
  FROM   employees e
  JOIN   team t ON e.manager_id = t.employee_id
)
SELECT employee_id
FROM   team
ORDER  BY employee_id;
```
1. Start: the employees 2 and 77 report directly to 1.
2. Round 1: who reports to 2 or 77? Employee 4.
3. Round 2: who reports to 4? Employee 7.
4. Round 3: nobody reports to 7, so it stops.
why: The boss is their own manager. Without `employee_id <> 1`, the boss would be found again in every round and the query would never end. Alma leads another group, so Alma, Jon and Angela are not found.
way: A fixed number of joins
If there are never more than five levels under the head, four joins are enough.
```sql
SELECT e1.employee_id
FROM   employees e1
LEFT   JOIN employees e2 ON e2.employee_id = e1.manager_id
LEFT   JOIN employees e3 ON e3.employee_id = e2.manager_id
LEFT   JOIN employees e4 ON e4.employee_id = e3.manager_id
LEFT   JOIN employees e5 ON e5.employee_id = e4.manager_id
WHERE  e1.employee_id <> 1
  AND  1 IN (e1.manager_id, e2.manager_id, e3.manager_id, e4.manager_id, e5.manager_id)
ORDER  BY e1.employee_id;
```
1. `e2` is the manager, `e3` the manager of the manager, and so on.
2. Keep the employee if the number 1 appears anywhere in this chain.
why: It is easy to follow, but every new level in the company needs another join. The recursive query works for any depth.
remember: "Directly or indirectly" means a recursive CTE.

### Find Missing Subtasks for Each Task
level: hard
tag: recursive CTE · anti join
order: yes
terms: recursive CTE, anti join, left join
Each task has a number of subtasks, numbered from 1. The table `executed` holds the subtasks that are done. Show all subtasks that are not done yet, sorted by task and subtask.

table tasks: task_id int pk, subtasks_count int
1 | 3
2 | 2
3 | 4
table executed: task_id int pk, subtask_id int pk
1 | 2
3 | 1
3 | 2
3 | 3
3 | 4
test
tasks
5 | 1
6 | 5
executed
6 | 5
6 | 1
hint: The missing numbers are in no table. You have to make the full list yourself.
way: Make all numbers, then find the missing ones
Build the list 1, 2, 3 and so on for each task with a recursive CTE. Then keep the numbers that were not executed.
```sql
WITH RECURSIVE all_subtasks AS (
  SELECT task_id, 1 AS subtask_id, subtasks_count
  FROM   tasks
  UNION ALL
  SELECT task_id, subtask_id + 1, subtasks_count
  FROM   all_subtasks
  WHERE  subtask_id < subtasks_count
)
SELECT a.task_id, a.subtask_id
FROM   all_subtasks a
LEFT   JOIN executed e ON e.task_id    = a.task_id
                      AND e.subtask_id = a.subtask_id
WHERE  e.task_id IS NULL
ORDER  BY a.task_id, a.subtask_id;
```
1. Start with subtask 1 of each task.
2. In each round add 1, as long as the number is below `subtasks_count`. Task 2 stops at 2, task 3 at 4.
3. Attach the executed subtasks to the full list.
4. Keep the rows without a partner: 1 and 3 of task 1, and 1 and 2 of task 2.
why: You can only find what is missing if you have a full list to compare with. Here no table holds that list, so we create it.
remember: Missing numbers: make the full list with a recursive CTE, then an anti join.
