# First, last and top N per group
id: sheet-rank
blurb: ROW_NUMBER, RANK and DENSE_RANK, and the first, the last or the best few rows of each group.

"The newest order of each customer." "The three best-paid people of each department." With `GROUP BY` you get the highest salary of a group, but not the **name** that belongs to it. For this there are **window functions**.

## What a window function does
It looks at a group of rows, as `GROUP BY` does, but all rows stay. The answer is added as a new column.
```sql
SELECT name, dept_id, salary,
       ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, name) AS row_num,
       RANK()       OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dense_rnk
FROM   employees
WHERE  dept_id = 1
ORDER  BY row_num;
```
Read `OVER (PARTITION BY dept_id ORDER BY salary DESC)` as: "within each department, with the highest salary first".

## Which of the three?
| Salaries | 9200 | 8800 | 8800 | 7000 |
|---|---|---|---|---|
| `ROW_NUMBER` | 1 | 2 | 3 | 4 |
| `RANK` | 1 | 2 | 2 | 4 |
| `DENSE_RANK` | 1 | 2 | 2 | 3 |
- Exactly one row per group: `ROW_NUMBER`. Add a second column to `ORDER BY` so that ties are decided.
- All rows that share the first place: `RANK`.
- The three highest **values**, no matter how many people have them: `DENSE_RANK`.

## The recipe
A window function is worked out after `WHERE`, so you can't filter by it in the same query. Number the rows in a first step, then keep the numbers you want.
```sql
WITH ranked AS (
  SELECT name, dept_id, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, name) AS rn
  FROM   employees
  WHERE  dept_id IS NOT NULL
)
SELECT dept_id, name, salary
FROM   ranked
WHERE  rn = 1
ORDER  BY dept_id;
```

### Top Grade per Student
level: medium
tag: ROW_NUMBER
order: yes
terms: window function, PARTITION BY, ROW_NUMBER
Show for each student the highest grade and the course it was in. If a student has the same highest grade in several courses, take the smallest course id. Sort by student.

table enrollments: student_id int pk, course_id int pk, grade int
2 | 2 | 95
2 | 3 | 95
1 | 1 | 90
1 | 2 | 99
3 | 1 | 80
3 | 2 | 75
3 | 3 | 82
test
enrollments
9 | 5 | 1
9 | 4 | 1
9 | 6 | 0
8 | 1 | 50
hint: Number the courses of each student, best grade first. Which number do you keep?
way: ROW_NUMBER, then keep number 1
Number the rows of each student: the highest grade first, and for equal grades the smaller course id first.
```sql
WITH ranked AS (
  SELECT student_id, course_id, grade,
         ROW_NUMBER() OVER (PARTITION BY student_id
                            ORDER BY grade DESC, course_id) AS rn
  FROM   enrollments
)
SELECT student_id, course_id, grade
FROM   ranked
WHERE  rn = 1
ORDER  BY student_id;
```
1. `PARTITION BY student_id` starts the numbering again for each student.
2. Student 2 has 95 in the courses 2 and 3. The second sort column puts course 2 first.
3. Keep the rows with number 1.
why: `ROW_NUMBER` never gives the same number twice within a group, so each student has exactly one row. The tie rule goes into `ORDER BY`.
way: Two steps with GROUP BY
Find the highest grade of each student, then the smallest course with that grade.
```sql
SELECT e.student_id, MIN(e.course_id) AS course_id, e.grade
FROM   enrollments e
JOIN  (SELECT student_id, MAX(grade) AS top_grade
       FROM   enrollments
       GROUP  BY student_id) AS best
       ON  best.student_id = e.student_id
       AND best.top_grade  = e.grade
GROUP  BY e.student_id, e.grade
ORDER  BY e.student_id;
```
1. The inner query gives the top grade of each student.
2. The join finds all courses with that grade. For student 2 there are two.
3. `MIN(course_id)` takes the smaller one.
why: This is how it was done before window functions existed. It reads the table twice.
remember: One best row per group is `ROW_NUMBER() ... WHERE rn = 1`.

### Find the First Device Logged In by Each Player
level: easy
tag: ROW_NUMBER
terms: ROW_NUMBER, PARTITION BY, subquery
Show for each player the device they used on the day of their first login.

table activity: player_id int pk, device_id int, event_date date pk, games_played int
1 | 2 | 2024-03-01 | 5
1 | 3 | 2024-05-02 | 6
2 | 3 | 2025-06-25 | 1
3 | 1 | 2024-03-02 | 0
3 | 4 | 2026-07-03 | 5
test
activity
1 | 1 | 2024-12-01 | 0
1 | 9 | 2024-01-01 | 0
2 | 5 | 2024-01-01 | 0
2 | 4 | 2024-01-02 | 0
hint: MIN gives the first date. But you need another column from the same row.
way: ROW_NUMBER by date
Number the logins of each player by date and keep the first.
```sql
WITH ranked AS (
  SELECT player_id, device_id,
         ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY event_date) AS rn
  FROM   activity
)
SELECT player_id, device_id
FROM   ranked
WHERE  rn = 1;
```
1. For each player, sort the logins by date and number them.
2. Number 1 is the first login.
3. The row still has all its columns, so the device is there too.
why: `SELECT player_id, device_id, MIN(event_date) ... GROUP BY player_id` is an error: the database does not know which device of the group you want. `MIN(device_id)` would run, but it gives the smallest device, not the first.
way: Pairs with IN
Find the first date of each player, then the row with that player and that date.
```sql
SELECT player_id, device_id
FROM   activity
WHERE  (player_id, event_date) IN (SELECT player_id, MIN(event_date)
                                   FROM   activity
                                   GROUP  BY player_id);
```
1. The inner query gives pairs, such as (1, 2024-03-01).
2. The outer query keeps the rows whose player **and** date are one of these pairs.
why: You can compare two columns at once by putting them in brackets. A player has one row per day, so there can't be two first rows.
remember: To get another column of the row with the smallest value, use `ROW_NUMBER`, not `MIN`.

### Find the Most Recent Order for Each Product
level: medium
tag: RANK
order: yes
terms: RANK, PARTITION BY, window function
Show the most recent order or orders of each product. If a product was ordered several times on its last day, show all of them. Sort by product name, product id and order id. Products that were never ordered are left out.

table products: product_id int pk, product_name
1 | keyboard
2 | mouse
3 | screen
4 | hard disk
table orders: order_id int pk, order_date date, customer_id int, product_id int
1 | 2024-07-31 | 1 | 1
2 | 2024-07-30 | 2 | 2
3 | 2024-08-29 | 3 | 3
4 | 2024-07-29 | 4 | 1
5 | 2024-06-10 | 1 | 2
6 | 2024-08-01 | 2 | 1
7 | 2024-08-01 | 3 | 1
test
products
1 | b
2 | a
orders
5 | 2024-01-01 | 1 | 1
4 | 2024-01-01 | 1 | 1
3 | 2023-01-01 | 1 | 2
hint: Several orders can share the last day. Which function gives them the same number?
way: RANK by date
Rank the orders of each product with the newest day first. Equal days get the same rank.
```sql
WITH ranked AS (
  SELECT product_id, order_id, order_date,
         RANK() OVER (PARTITION BY product_id ORDER BY order_date DESC) AS rnk
  FROM   orders
)
SELECT p.product_name, r.product_id, r.order_id, r.order_date
FROM   ranked r
JOIN   products p ON p.product_id = r.product_id
WHERE  r.rnk = 1
ORDER  BY p.product_name, r.product_id, r.order_id;
```
1. The keyboard has the orders 1, 4, 6 and 7. The newest day is 1 August.
2. Orders 6 and 7 are both from that day, so both get rank 1.
3. Keep rank 1 and add the product name.
why: `ROW_NUMBER` would give 1 to only one of the two orders and lose the other. Read the question for "all of them if there is a tie".
remember: Ties stay: `RANK`. Exactly one row: `ROW_NUMBER`.

### Employees with the Highest Salary in Each Department
level: medium
tag: RANK
terms: RANK, join, subquery
Show for each department who earns the most: department, employee and salary. If several people share the highest salary, show all of them.

table employees: id int pk, name, salary int, dept_id int
1 | Joe | 70000 | 1
2 | Jim | 90000 | 1
3 | Henna | 80000 | 2
4 | Sam | 60000 | 2
5 | Max | 90000 | 1
table departments: id int pk, name
1 | IT
2 | Sales
3 | Legal
test
employees
1 | A | 5 | 1
2 | B | 9 | 2
3 | C | 5 | 2
departments
1 | X
2 | Y
hint: In IT, two people earn the highest salary.
way: RANK per department
Rank the people of each department by salary and keep everyone on place 1.
```sql
WITH ranked AS (
  SELECT name, salary, dept_id,
         RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM   employees
)
SELECT d.name AS department, r.name AS employee, r.salary
FROM   ranked r
JOIN   departments d ON d.id = r.dept_id
WHERE  r.rnk = 1;
```
1. In IT, Jim and Max earn 90000. Both get rank 1, and Joe gets rank 3.
2. In Sales, Henna gets rank 1.
3. Add the department name and keep rank 1. Legal has no people and is not shown.
why: `GROUP BY dept_id` with `MAX(salary)` finds the amount, but not who earns it.
way: Compare with the highest salary
Keep a person if their salary is the highest of their own department.
```sql
SELECT d.name AS department, e.name AS employee, e.salary
FROM   employees e
JOIN   departments d ON d.id = e.dept_id
WHERE  e.salary = (SELECT MAX(x.salary)
                   FROM   employees x
                   WHERE  x.dept_id = e.dept_id);
```
1. For each employee `e`, the inner query finds the highest salary in the same department.
2. Compare it with the salary of `e`.
why: The inner query uses `e.dept_id` from the outer row, so it is a **correlated subquery**. If you leave out that line, everyone is compared with the highest salary of the whole company.
remember: "Who has the maximum" is `RANK() = 1`.

### Top 3 Salaries per Department
level: hard
tag: DENSE_RANK
terms: DENSE_RANK, PARTITION BY, CTE
Show the people who earn one of the three highest **different** salaries in their department: department, employee and salary.

table employees: id int pk, name, salary int, dept_id int
1 | Joe | 85000 | 1
2 | Henna | 80000 | 2
3 | Sam | 60000 | 2
4 | Max | 90000 | 1
5 | Janet | 69000 | 1
6 | Randy | 85000 | 1
7 | Will | 70000 | 1
table departments: id int pk, name
1 | IT
2 | Sales
test
employees
1 | A | 9 | 1
2 | B | 9 | 1
3 | C | 9 | 1
4 | D | 8 | 1
5 | E | 7 | 1
6 | F | 6 | 1
departments
1 | Z
hint: Two people with the same salary use up only one of the three places.
way: DENSE_RANK up to 3
Rank by salary without leaving out numbers, and keep the ranks 1 to 3.
```sql
WITH ranked AS (
  SELECT name, salary, dept_id,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM   employees
)
SELECT d.name AS department, r.name AS employee, r.salary
FROM   ranked r
JOIN   departments d ON d.id = r.dept_id
WHERE  r.rnk <= 3;
```
1. IT has the salaries 90000, 85000, 85000, 70000 and 69000.
2. Their dense ranks are 1, 2, 2, 3 and 4.
3. Keep 1 to 3: Max, Joe, Randy and Will. Janet has the fourth highest salary.
why: With `RANK` the numbers would be 1, 2, 2, 4, 5 and Will would be lost. With `ROW_NUMBER` you would get three people, not three salaries.
way: Count the higher salaries
A salary is in the top three if fewer than three different salaries are higher.
```sql
SELECT d.name AS department, e.name AS employee, e.salary
FROM   employees e
JOIN   departments d ON d.id = e.dept_id
WHERE (SELECT COUNT(DISTINCT x.salary)
       FROM   employees x
       WHERE  x.dept_id = e.dept_id
         AND  x.salary > e.salary) < 3;
```
1. For Will, the higher salaries in IT are 90000 and 85000. That is 2, so Will stays.
2. For Janet there are three higher ones, so Janet is out.
why: It works without window functions, but it counts again for every employee, which is slow on a large table.
remember: "Top N different values" is `DENSE_RANK() <= N`.

### Most Recent Three Orders for Each Customer
level: medium
tag: ROW_NUMBER
order: yes
terms: ROW_NUMBER, PARTITION BY, CTE
Show the three most recent orders of each customer, or all of them if there are fewer. A customer places at most one order a day. Sort by customer name, then customer id, then the newest order first.

table customers: customer_id int pk, name
1 | Winston
2 | Jonathan
3 | Annabelle
table orders: order_id int pk, order_date date, customer_id int, cost int
1 | 2024-07-31 | 1 | 30
2 | 2024-07-30 | 2 | 40
3 | 2024-07-31 | 3 | 70
4 | 2024-07-29 | 1 | 100
5 | 2024-06-10 | 1 | 1010
6 | 2024-08-01 | 2 | 102
7 | 2024-08-01 | 3 | 111
8 | 2024-08-03 | 1 | 99
test
customers
1 | Z
2 | A
orders
1 | 2024-01-04 | 2 | 1
2 | 2024-01-03 | 2 | 1
3 | 2024-01-02 | 2 | 1
4 | 2024-01-01 | 2 | 1
hint: Number the orders of each customer from new to old.
way: ROW_NUMBER up to 3
Number the orders of each customer with the newest first, and keep the numbers 1 to 3.
```sql
WITH ranked AS (
  SELECT order_id, order_date, customer_id,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS rn
  FROM   orders
)
SELECT c.name, c.customer_id, r.order_id, r.order_date
FROM   ranked r
JOIN   customers c ON c.customer_id = r.customer_id
WHERE  r.rn <= 3
ORDER  BY c.name, c.customer_id, r.order_date DESC;
```
1. Winston has four orders. From new to old they are 8, 1, 4 and 5.
2. They get the numbers 1 to 4, and `rn <= 3` drops order 5.
3. Jonathan and Annabelle have only two orders, so both stay.
why: `LIMIT 3` would give three rows for the whole result, not three per customer. There is no "limit per group", so we number the rows ourselves.
remember: "The last N per group" is `ROW_NUMBER() ... WHERE rn <= N`.

### Most Experienced Employees in Each Project
level: medium
tag: RANK after a join
terms: RANK, inner join, PARTITION BY
Show for each project the employee with the most years of experience. If several have the same highest number of years, show all of them.

table project: project_id int pk, employee_id int pk
1 | 1
1 | 2
1 | 3
2 | 1
2 | 4
table employees: employee_id int pk, name, experience_years int
1 | Kalil | 3
2 | Alia | 2
3 | Jon | 3
4 | Dora | 2
test
project
7 | 1
7 | 2
8 | 2
employees
1 | A | 1
2 | B | 5
hint: The years and the project are in different tables. Join first.
way: Join, then RANK
Bring the years into each project row, rank inside the project, keep rank 1.
```sql
WITH ranked AS (
  SELECT p.project_id, p.employee_id,
         RANK() OVER (PARTITION BY p.project_id
                      ORDER BY e.experience_years DESC) AS rnk
  FROM   project p
  JOIN   employees e ON e.employee_id = p.employee_id
)
SELECT project_id, employee_id
FROM   ranked
WHERE  rnk = 1;
```
1. After the join, project 1 has the years 3, 2 and 3.
2. Kalil and Jon share rank 1, and Alia gets rank 3.
3. In project 2, Kalil has 3 years and Dora 2, so Kalil is first.
why: Kalil is in two projects and is ranked in each of them separately, because `PARTITION BY` starts again for every project.
remember: A window function works on the result of the join, so you can sort by columns of both tables.

### Most Frequently Ordered Product(s) for Each Customer
level: medium
tag: GROUP BY, then RANK
terms: GROUP BY, RANK, CTE
Show for each customer the product or products they ordered most often: customer id, product id and product name.

table products: product_id int pk, product_name
1 | keyboard
2 | mouse
3 | screen
table orders: order_id int pk, order_date date, customer_id int, product_id int
1 | 2024-07-31 | 1 | 1
2 | 2024-07-30 | 2 | 2
3 | 2024-08-29 | 3 | 3
4 | 2024-07-29 | 3 | 1
5 | 2024-06-10 | 1 | 2
6 | 2024-08-01 | 2 | 1
7 | 2024-08-01 | 3 | 3
8 | 2024-08-03 | 1 | 2
9 | 2024-08-07 | 2 | 3
test
products
1 | a
2 | b
orders
1 | 2024-01-01 | 5 | 1
2 | 2024-01-02 | 5 | 1
3 | 2024-01-03 | 5 | 2
4 | 2024-01-03 | 6 | 2
hint: First count the orders for each customer and product. Then rank these counts.
way: Count, rank, keep the first
Group by customer and product to get the counts, and rank the counts of each customer.
```sql
WITH counts AS (
  SELECT customer_id, product_id,
         COUNT(*) AS times,
         RANK() OVER (PARTITION BY customer_id ORDER BY COUNT(*) DESC) AS rnk
  FROM   orders
  GROUP  BY customer_id, product_id
)
SELECT c.customer_id, c.product_id, p.product_name
FROM   counts c
JOIN   products p ON p.product_id = c.product_id
WHERE  c.rnk = 1;
```
1. Group by customer and product. Customer 1 has the mouse 2 times and the keyboard 1 time.
2. `RANK` sorts these counts within each customer. The mouse gets rank 1.
3. Customer 2 ordered three products once each. All three share rank 1, so all are shown.
why: The grouping happens first and the window function after it. That is why `COUNT(*)` may stand inside `OVER (...)`.
remember: "Most frequent per group" is count first, then `RANK` over the counts.

### Find Transactions with Maximum Amount Per Day
level: medium
tag: RANK by day
order: yes
terms: RANK, window function, subquery
Show the ids of the transactions that have the highest amount of their day. If several share it, show all of them. Sort by id.

table transactions: transaction_id int pk, day datetime, amount int
8 | 2024-04-03 15:57:28 | 57
9 | 2024-04-28 08:47:25 | 21
1 | 2024-04-29 13:28:30 | 58
5 | 2024-04-28 16:39:59 | 40
6 | 2024-04-29 23:39:28 | 58
test
transactions
1 | 2024-01-01 00:00:00 | 5
2 | 2024-01-01 23:59:59 | 6
3 | 2024-01-02 00:00:00 | 1
hint: The column holds a date and a time. What belongs to the same day?
way: RANK inside each day
Cut off the time, rank the amounts of each day, keep rank 1.
```sql
WITH ranked AS (
  SELECT transaction_id,
         RANK() OVER (PARTITION BY DATE(day) ORDER BY amount DESC) AS rnk
  FROM   transactions
)
SELECT transaction_id
FROM   ranked
WHERE  rnk = 1
ORDER  BY transaction_id;
```
1. `DATE(day)` keeps only the date, so 13:28 and 23:39 on 29 April belong together.
2. Both transactions of that day have 58, so both get rank 1.
3. On 28 April, 40 is higher than 21, so transaction 5 stays.
why: If you partition by `day` itself, every moment is its own group and every transaction is the highest of its group.
way: Compare with the highest of the day
Use `MAX` as a window function. It puts the highest amount of the day next to each row.
```sql
SELECT transaction_id
FROM  (SELECT transaction_id, amount,
              MAX(amount) OVER (PARTITION BY DATE(day)) AS day_max
       FROM   transactions) AS t
WHERE  amount = day_max
ORDER  BY transaction_id;
```
1. For each row, `MAX(amount) OVER (...)` gives the highest amount of its day.
2. Keep the rows whose own amount is equal to it.
why: Every aggregate can be a window function. Add `OVER (PARTITION BY ...)` and the rows are not folded together.
remember: "Per day" with a date and time column needs `DATE(column)`.

### Immediate First Orders Percentage
level: medium
tag: first row, then a percentage
terms: ROW_NUMBER, conditional aggregation, ROUND
A delivery is immediate if the wanted date is the order date. Look only at the **first** order of each customer. Show the percentage of these first orders that are immediate, rounded to 2 digits. A customer never has two orders on the same day.

table deliveries: delivery_id int pk, customer_id int, order_date date, wanted_date date
1 | 1 | 2024-08-01 | 2024-08-02
2 | 2 | 2024-08-02 | 2024-08-02
3 | 1 | 2024-08-11 | 2024-08-12
4 | 3 | 2024-08-24 | 2024-08-24
5 | 3 | 2024-08-21 | 2024-08-22
6 | 2 | 2024-08-11 | 2024-08-13
7 | 4 | 2024-08-09 | 2024-08-09
test
deliveries
1 | 1 | 2024-01-05 | 2024-01-05
2 | 1 | 2024-01-04 | 2024-01-06
3 | 2 | 2024-01-01 | 2024-01-01
4 | 3 | 2024-01-01 | 2024-01-01
hint: Two steps: find the first orders, then work out the percentage over them.
way: First orders, then the average of ones and zeros
Number the orders of each customer by date, keep number 1 and take the percentage.
```sql
WITH first_orders AS (
  SELECT order_date, wanted_date,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn
  FROM   deliveries
)
SELECT ROUND(100 * AVG(CASE WHEN order_date = wanted_date THEN 1 ELSE 0 END), 2)
         AS immediate_percentage
FROM   first_orders
WHERE  rn = 1;
```
1. The first orders are 1, 2, 5 and 7, one for each customer.
2. Orders 2 and 7 are immediate.
3. The average of 0, 1, 0 and 1 is 0.5, so 50 percent.
why: Order 4 is immediate too, but it is not customer 3's first order. Ids do not say what came first. The date does.
remember: Break it into "which rows count" and "what do I calculate with them".

### Follow-up Game Activity
level: medium
tag: day after the first
terms: CTE, INTERVAL, left join
Show the share of players who came back on the day right after their first login, rounded to 2 digits. With 1 player out of 3 the answer is 0.33.

table activity: player_id int pk, device_id int, event_date date pk, games_played int
1 | 2 | 2024-03-01 | 5
1 | 2 | 2024-03-02 | 6
2 | 3 | 2025-06-25 | 1
3 | 1 | 2024-03-02 | 0
3 | 4 | 2026-07-03 | 5
test
activity
1 | 1 | 2024-02-28 | 0
1 | 1 | 2024-02-29 | 0
2 | 1 | 2024-01-31 | 0
2 | 1 | 2024-02-01 | 0
3 | 1 | 2024-01-01 | 0
3 | 1 | 2024-05-01 | 0
3 | 1 | 2024-05-02 | 0
hint: Find the first day of each player. Then look for a row exactly one day later.
way: First day, then look one day ahead
Make a list with the first day of each player. Attach a login from the next day if there is one.
```sql
WITH first_days AS (
  SELECT player_id, MIN(event_date) AS first_day
  FROM   activity
  GROUP  BY player_id
)
SELECT ROUND(COUNT(a.player_id) / COUNT(*), 2) AS fraction
FROM   first_days f
LEFT   JOIN activity a ON a.player_id  = f.player_id
                      AND a.event_date = f.first_day + INTERVAL 1 DAY;
```
1. `first_days` has one row for each player.
2. The left join finds a login on the next day for player 1, and nothing for the players 2 and 3.
3. `COUNT(a.player_id)` counts the hits (1) and `COUNT(*)` all players (3). 1 / 3 = 0.33.
why: It must be the day after the **first** login. In the hidden tables a player has two days in a row later on, and that does not count. `LEFT JOIN` keeps all players, so `COUNT(*)` is right.
remember: "Came back the next day" is first day + 1, with a `LEFT JOIN` so that nobody is lost.

### Find Quiet Students in All Exams
level: hard
tag: RANK from both ends
order: yes
terms: RANK, conditional aggregation, HAVING
A student is **quiet** if they took at least one exam and never had the highest or the lowest score in any exam. Show the id and name of the quiet students, sorted by id.

table students: student_id int pk, student_name
1 | Daniel
2 | Jade
3 | Stella
4 | Jonathan
5 | Will
table exams: exam_id int pk, student_id int pk, score int
10 | 1 | 70
10 | 2 | 80
10 | 3 | 90
20 | 1 | 80
30 | 1 | 70
30 | 3 | 80
30 | 4 | 90
40 | 1 | 60
40 | 2 | 70
40 | 4 | 80
test
students
1 | A
2 | B
3 | C
4 | D
exams
1 | 1 | 5
1 | 2 | 6
1 | 3 | 6
1 | 4 | 7
2 | 3 | 1
2 | 2 | 2
2 | 1 | 3
2 | 4 | 2
hint: Rank each exam from the top and from the bottom. Who is never on place 1?
way: Two ranks, then check the whole group
Give every score a place from the top and a place from the bottom. Keep the students who are never first in either.
```sql
WITH ranked AS (
  SELECT student_id,
         RANK() OVER (PARTITION BY exam_id ORDER BY score DESC) AS from_top,
         RANK() OVER (PARTITION BY exam_id ORDER BY score)      AS from_bottom
  FROM   exams
)
SELECT s.student_id, s.student_name
FROM   ranked r
JOIN   students s ON s.student_id = r.student_id
GROUP  BY s.student_id, s.student_name
HAVING SUM(CASE WHEN r.from_top = 1 OR r.from_bottom = 1 THEN 1 ELSE 0 END) = 0
ORDER  BY s.student_id;
```
1. In exam 10, Stella is first from the top and Daniel first from the bottom. Jade is in the middle.
2. In exam 20 there is only Daniel, who is first from both ends.
3. For each student, count how often they were on an end. For Jade it is 0.
4. Will took no exam, so there is no row for Will and nothing is shown.
why: "Never" is about all exams of a student, so the test belongs in `HAVING`. Filtering with `WHERE from_top > 1 AND from_bottom > 1` would keep every student who was in the middle just once.
way: List the loud ones, take the rest
Find everyone who was on an end in some exam, and remove them.
```sql
SELECT DISTINCT s.student_id, s.student_name
FROM   students s
JOIN   exams e ON e.student_id = s.student_id
WHERE  s.student_id NOT IN (
         SELECT x.student_id
         FROM   exams x
         JOIN  (SELECT exam_id, MAX(score) AS hi, MIN(score) AS lo
                FROM   exams
                GROUP  BY exam_id) AS ends
                ON ends.exam_id = x.exam_id
         WHERE  x.score IN (ends.hi, ends.lo))
ORDER  BY s.student_id;
```
1. `ends` holds the highest and the lowest score of each exam.
2. The query around it lists every student who had one of these scores.
3. The outer query keeps the others, if they took an exam.
why: "Never" can always be written as "not on the list of those who did".
remember: "Never in any group" is a count of bad cases that must be 0.

### Find Team Size for Each Employee
level: easy
tag: COUNT OVER
terms: window function, PARTITION BY, GROUP BY
Show for each employee how many people are in their team, the employee included.

table employees: employee_id int pk, team_id int
1 | 8
2 | 8
3 | 8
4 | 7
5 | 9
6 | 9
test
employees
1 | 1
2 | 2
3 | 2
4 | 2
5 | 2
hint: You want to count per team, but still see every employee.
way: COUNT as a window function
Count the rows of the team and write the number next to each employee.
```sql
SELECT employee_id,
       COUNT(*) OVER (PARTITION BY team_id) AS team_size
FROM   employees;
```
1. `PARTITION BY team_id` looks at all rows of the same team.
2. `COUNT(*)` counts them: 3 for team 8.
3. The rows are not folded together, so each employee keeps a row of their own.
why: This is the simplest way to see the difference: `GROUP BY` gives one row per team, `OVER (PARTITION BY ...)` gives one row per employee.
way: GROUP BY and a join
Count the teams first and attach the number to each employee.
```sql
SELECT e.employee_id, t.team_size
FROM   employees e
JOIN  (SELECT team_id, COUNT(*) AS team_size
       FROM   employees
       GROUP  BY team_id) AS t ON t.team_id = e.team_id;
```
1. The inner query gives one row per team with its size.
2. The join gives each employee the size of their own team.
why: It gives the same answer with the tools of the earlier parts. The window function saves you the join.
remember: A group number next to every row is `aggregate OVER (PARTITION BY ...)`.
