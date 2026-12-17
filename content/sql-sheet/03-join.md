# Join two tables
id: sheet-join
blurb: INNER JOIN, LEFT JOIN, SELF JOIN and CROSS JOIN, with small tables you can match by hand.

A good database keeps each fact in one place: the department's name is in `departments`, and an employee only holds the number `dept_id`. To show a name next to its department, put the matching rows side by side. That is a **join**.

## INNER JOIN: only matching rows
```sql
SELECT e.name, d.dept_name
FROM   employees e
JOIN   departments d ON d.dept_id = e.dept_id
ORDER  BY e.name;
```
The database takes each employee and looks for a department for which the `ON` condition is true. `e` and `d` are short names, so that `e.dept_id` and `d.dept_id` can be told apart. Hugo has no department, so Hugo is not in the result.

## LEFT JOIN: keep every row on the left
```sql
SELECT e.name, d.dept_name
FROM   employees e
LEFT   JOIN departments d ON d.dept_id = e.dept_id
ORDER  BY e.name;
```
Now Hugo is there, with `NULL` where the department name should be. "Left" means the table written before the word `JOIN`.

## Which join do I need?
| The question says | Use |
|---|---|
| employees **with** their department | `JOIN` |
| **all** employees, and the department if there is one | `LEFT JOIN` |
| employees **without** a department | `LEFT JOIN`, then `WHERE d.dept_id IS NULL` |
| compare an employee with the manager | the same table twice (self join) |
| every possible pair | `CROSS JOIN` |
> gotcha One row can become many: A customer with three orders appears three times after a join with `orders`. That is right, but if you then add up something from the customer's own row, you count it three times.

### Table Join Operation
level: beginner
tag: LEFT JOIN
terms: join, left join, foreign key
Show the first name, last name, city and state of every person. A person without an address must also be in the list, with `NULL` for the city and state.

table person: person_id int pk, first_name, last_name
1 | Adam | Wong
2 | Beata | Alves
3 | Cora | Lind
table address: address_id int pk, person_id int, city, state
1 | 2 | Pune | Maharashtra
2 | 3 | Austin | Texas
test
person
1 | A | B
2 | C | D
address
7 | 9 | Goa | Goa
hint: "Every person" tells you which table must keep all its rows.
way: LEFT JOIN from person
Start with `person`, because all its rows must stay, and add the address where there is one.
```sql
SELECT p.first_name, p.last_name, a.city, a.state
FROM   person p
LEFT   JOIN address a ON a.person_id = p.person_id;
```
1. Take each person.
2. Look for an address with the same `person_id`.
3. Beata and Cora have one. Adam has none, so the address columns are `NULL`.
why: `address.person_id` is a **foreign key**: it holds the primary key of the person it belongs to. With a plain `JOIN`, Adam would be missing.
remember: "Show all X, and Y if there is one" is `FROM x LEFT JOIN y`.

### Match Employees With Their Salaries
level: beginner
tag: INNER JOIN
terms: inner join, alias
Names and salaries are kept in two tables. Show the name and salary of each employee. Leave out an employee without a salary, and a salary without an employee.

table employees: emp_id int pk, name
1 | Asha
2 | Ben
3 | Carlos
4 | Dina
table salaries: emp_id int pk, salary int
1 | 5000
2 | 6200
4 | 4800
9 | 7000
test
employees
5 | E
6 | F
salaries
6 | 10
7 | 20
hint: Which column is in both tables?
way: INNER JOIN on emp_id
Put each employee next to the salary row with the same `emp_id`.
```sql
SELECT e.name, s.salary
FROM   employees e
JOIN   salaries s ON s.emp_id = e.emp_id;
```
1. Asha has id 1. The salary row with id 1 says 5000. They match.
2. Carlos has id 3 and there is no such salary row, so Carlos disappears.
3. The salary row with id 9 has no employee, so it disappears too.
why: An inner join keeps only complete pairs. Plain `JOIN` is the same as `INNER JOIN`. If you forget the `ON` part, every employee is paired with every salary.
remember: "Only those in both tables" is `JOIN ... ON`.

### Employees With Confirmed Salary Records
level: beginner
tag: INNER JOIN · WHERE
terms: inner join, WHERE
HR enters a salary first as `draft` and later as `confirmed`. Show the id, name and salary of the employees who have a confirmed salary.

table employees: emp_id int pk, name
1 | Asha
2 | Ben
3 | Carlos
4 | Dina
table salary_records: record_id int pk, emp_id int, salary int, status
10 | 1 | 5000 | confirmed
11 | 2 | 6200 | draft
12 | 4 | 4500 | draft
13 | 4 | 4800 | confirmed
test
employees
1 | A
2 | B
salary_records
1 | 1 | 10 | draft
2 | 2 | 20 | confirmed
3 | 3 | 30 | confirmed
hint: Join first, then keep only the confirmed rows.
way: Join, then filter
Put employees and salary records side by side and keep the confirmed ones.
```sql
SELECT e.emp_id, e.name, r.salary
FROM   employees e
JOIN   salary_records r ON r.emp_id = e.emp_id
WHERE  r.status = 'confirmed';
```
1. The join gives four pairs. Dina appears twice, once per record.
2. `WHERE` removes the two draft rows.
3. Asha and Dina are left. Ben has only a draft, and Carlos has no record.
why: With an inner join, it makes no difference if the test on `status` is in `ON` or in `WHERE`. With a `LEFT JOIN` it does, as the next problem shows.
remember: `ON` says how rows belong together, `WHERE` says which ones you want.

### Employees With or Without Salary Records
level: easy
tag: LEFT JOIN · COALESCE
terms: left join, COALESCE, NULL
Show the id and name of every employee with the confirmed salary. If an employee has no confirmed salary, show 0.

table employees: emp_id int pk, name
1 | Asha
2 | Ben
3 | Carlos
table salary_records: record_id int pk, emp_id int, salary int, status
10 | 1 | 5000 | confirmed
11 | 2 | 6200 | draft
test
employees
1 | A
2 | B
3 | C
salary_records
1 | 3 | 7 | confirmed
2 | 1 | 8 | draft
hint: If the test on status is in WHERE, what happens to an employee whose status is NULL?
way: LEFT JOIN with the test in ON
Keep all employees. Attach only confirmed records. Turn a missing salary into 0.
```sql
SELECT e.emp_id, e.name,
       COALESCE(r.salary, 0) AS salary
FROM   employees e
LEFT   JOIN salary_records r ON r.emp_id = e.emp_id
                            AND r.status = 'confirmed';
```
1. For each employee, look for a record with the same id **and** the status confirmed.
2. Asha has one. Ben has only a draft, so nothing is attached. Carlos has nothing.
3. For Ben and Carlos `r.salary` is `NULL`, and `COALESCE` turns it into 0.
why: With `WHERE r.status = 'confirmed'` Ben and Carlos would vanish: their status is `NULL` after the join, and `NULL = 'confirmed'` is not true. The left join would silently become an inner join.
remember: In a `LEFT JOIN`, tests about the right table go into `ON`.

### Employees and Their Departments
level: beginner
tag: LEFT JOIN
order: yes
terms: left join, COALESCE, ORDER BY
Show every employee with the name of the department, sorted by employee name. If an employee has no department, show `No department`.

table departments: dept_id int pk, dept_name
1 | Engineering
2 | Sales
3 | Legal
table employees: emp_id int pk, name, dept_id int
1 | Maya | 1
2 | Leo | 2
3 | Nils | NULL
4 | Ivy | 1
test
departments
5 | Ops
6 | Art
employees
1 | Z | 5
2 | B | 8
3 | A | NULL
hint: Nils must stay in the list.
way: LEFT JOIN and COALESCE
Keep all employees, add the department name, and fill the gap with a text.
```sql
SELECT e.name,
       COALESCE(d.dept_name, 'No department') AS department
FROM   employees e
LEFT   JOIN departments d ON d.dept_id = e.dept_id
ORDER  BY e.name;
```
1. Match each employee with the department that has the same `dept_id`.
2. Nils has no `dept_id`, so `d.dept_name` is `NULL`.
3. `COALESCE` gives the first value that is not `NULL`, so Nils gets the text.
why: Legal has no employees and is not shown, because the list starts from `employees`. If the question were "every department with its people", `departments` would stand on the left.
remember: The table whose rows must all appear comes first.

### Students Enrolled in Courses
level: easy
tag: three tables
order: yes
terms: join, foreign key, primary key
A student can take many courses, and a course has many students, so a third table holds the pairs. Show each student's name with the title of each course they take, sorted by student and then by course.

table students: student_id int pk, name
1 | Amir
2 | Bela
3 | Chloe
table courses: course_id int pk, title
10 | Algebra
20 | Biology
30 | Chess
table enrolments: student_id int pk, course_id int pk
1 | 10
1 | 30
2 | 10
test
students
1 | S
2 | R
courses
5 | B
6 | A
enrolments
1 | 5
1 | 6
2 | 6
hint: Start in the middle: the table with the pairs knows both sides.
way: Two joins through the middle table
Go from the student to the pairs, and from the pairs to the course.
```sql
SELECT s.name, c.title
FROM   students s
JOIN   enrolments e ON e.student_id = s.student_id
JOIN   courses c    ON c.course_id  = e.course_id
ORDER  BY s.name, c.title;
```
1. The first join puts each student next to their enrolments. Amir now has two rows.
2. The second join adds the course title to each of these rows.
3. Chloe takes no course, so Chloe is not in the result.
why: `enrolments` is called a **bridge table** (or junction table). It is the normal way to store "many to many". Its primary key is the pair, so nobody can be enrolled in the same course twice.
remember: Many to many needs three tables and two joins.

### Low Bonus Employees
level: easy
tag: LEFT JOIN · NULL
terms: left join, NULL, AND or OR
Show the name and bonus of every employee whose bonus is less than 1000. Someone who got no bonus at all counts as well.

table employees: emp_id int pk, name, salary int
1 | Johan | 1000
2 | Dan | 2000
3 | Brita | 4000
4 | Thea | 4000
table bonuses: emp_id int pk, bonus int
2 | 500
4 | 2000
test
employees
1 | A | 1
2 | B | 1
3 | C | 1
bonuses
1 | 1000
2 | 999
hint: What is in the bonus column for someone who has no row in bonuses?
way: LEFT JOIN, then two tests
Keep all employees, then ask for a small bonus or no bonus.
```sql
SELECT e.name, b.bonus
FROM   employees e
LEFT   JOIN bonuses b ON b.emp_id = e.emp_id
WHERE  b.bonus < 1000
   OR  b.bonus IS NULL;
```
1. After the join, Johan and Brita have `NULL` as their bonus.
2. `b.bonus < 1000` keeps Dan.
3. `b.bonus IS NULL` keeps Johan and Brita.
why: `NULL < 1000` is not true, because the value is unknown. So the second test is needed, or the people without a bonus disappear again.
remember: After a `LEFT JOIN`, a missing partner shows up as `NULL`. Test for it.

### Employees Earning More Than Their Manager
level: easy
tag: SELF JOIN
terms: self join, alias
The manager of an employee is also an employee in the same table. Show the names of the employees who earn more than their own manager.

table employees: id int pk, name, salary int, manager_id int
1 | Jonas | 70000 | 3
2 | Henna | 80000 | 4
3 | Samir | 60000 | NULL
4 | Maxi | 90000 | NULL
test
employees
1 | A | 10 | 2
2 | B | 10 | 3
3 | C | 5 | NULL
4 | D | 11 | 1
hint: Imagine you have two copies of the table: one for employees, one for managers.
way: The same table twice
Use the table once as `e` for the employee and once as `m` for the manager.
```sql
SELECT e.name AS employee
FROM   employees e
JOIN   employees m ON m.id = e.manager_id
WHERE  e.salary > m.salary;
```
1. For each employee `e`, find the row `m` whose id is the employee's `manager_id`.
2. Jonas (70000) is put next to Samir (60000), and Henna (80000) next to Maxi (90000).
3. `WHERE` keeps the pair in which the employee earns more: Jonas.
why: The two names `e` and `m` are needed, or the database does not know which copy you mean. Samir and Maxi have no manager, so they find no partner and drop out, which is right.
remember: To compare two rows of one table, join the table to itself.

### Warmer Days
level: easy
tag: SELF JOIN · dates
terms: self join, DATEDIFF, LAG and LEAD
Show the ids of the days that were warmer than the day before. Some days can be missing in the table, and "the day before" means the day before on the calendar.

table weather: id int pk, record_date date, temperature int
1 | 2024-01-01 | 10
2 | 2024-01-02 | 25
3 | 2024-01-03 | 20
4 | 2024-01-04 | 30
5 | 2024-01-06 | 35
test
weather
3 | 2024-02-29 | 5
1 | 2024-03-01 | 6
2 | 2024-03-02 | 6
4 | 2024-02-27 | 1
hint: Pair each day with the row whose date is one day earlier.
way: Self join on the date
Put each day next to the day before and compare the two temperatures.
```sql
SELECT today.id
FROM   weather today
JOIN   weather yesterday
       ON DATEDIFF(today.record_date, yesterday.record_date) = 1
WHERE  today.temperature > yesterday.temperature;
```
1. `DATEDIFF(a, b) = 1` means that `a` is exactly one day after `b`.
2. 2 January (25) is paired with 1 January (10). It is warmer, so it stays.
3. 6 January has no partner, because 5 January is missing. It is not shown.
why: Do not use `today.id = yesterday.id + 1`. The ids only happen to follow each other here. The date is what the question is about.
way: LAG
Look back one row with a window function, then check that it really is the day before.
```sql
WITH days AS (
  SELECT id, record_date, temperature,
         LAG(temperature) OVER (ORDER BY record_date) AS prev_temperature,
         LAG(record_date) OVER (ORDER BY record_date) AS prev_date
  FROM   weather
)
SELECT id
FROM   days
WHERE  temperature > prev_temperature
  AND  DATEDIFF(record_date, prev_date) = 1;
```
1. Sort by date. `LAG` fetches the temperature and the date from the row before.
2. Keep the rows that are warmer than the row before.
3. Check the date too, because the row before may be several days back.
why: `LAG` reads the table only once, which is faster on a large table. The result of a window function can't be used in `WHERE` of the same query, so it is put into a named step first (`WITH`).
remember: "The day before" needs a date test. "The row before" is `LAG`.

### Generate All Possible User-Category Pairs
level: beginner
tag: CROSS JOIN
order: yes
terms: cross join, left join, COALESCE
A report needs one row for every user and every category, also if the user never bought anything in it. Show the user, the category and the amount spent (0 if nothing). Sort by user and category.

table users: user_id int pk, name
1 | Aki
2 | Bo
table categories: category pk
Books
Games
Music
table purchases: purchase_id int pk, user_id int, category, amount int
1 | 1 | Books | 20
2 | 1 | Books | 15
3 | 2 | Music | 40
test
users
5 | Y
6 | X
categories
B
A
purchases
1 | 6 | A | 3
2 | 5 | C | 9
hint: First make all pairs. Then look up what was spent.
way: CROSS JOIN, then LEFT JOIN
`CROSS JOIN` makes all pairs. The left join adds the purchases where there are any.
```sql
SELECT u.name, c.category,
       COALESCE(SUM(p.amount), 0) AS spent
FROM   users u
CROSS  JOIN categories c
LEFT   JOIN purchases p ON p.user_id  = u.user_id
                       AND p.category = c.category
GROUP  BY u.user_id, u.name, c.category
ORDER  BY u.name, c.category;
```
1. 2 users and 3 categories give 6 pairs. A cross join has no `ON`, because everything is paired with everything.
2. Attach the purchases that fit the user and the category. Aki and Books find two rows.
3. Group by the pair and add up the amounts. A pair without purchases has the sum `NULL`, so make it 0.
why: If you start from `purchases`, the pairs that never happened can't appear. Reports with zeros always need a full list first.
remember: To show zeros, build all pairs with `CROSS JOIN` and then `LEFT JOIN` the facts.

### Warehouse Stock Manager
level: easy
tag: JOIN · SUM
terms: inner join, GROUP BY, aggregate function
Each warehouse holds some units of several products. The size of one unit is given as width, length and height. Show for each warehouse the total volume of everything in it.

table warehouse: name pk, product_id int pk, units int
North | 1 | 1
North | 2 | 10
North | 3 | 5
South | 1 | 2
South | 2 | 2
East | 4 | 1
table products: product_id int pk, product_name, width int, length int, height int
1 | TV box | 5 | 50 | 40
2 | Key ring | 5 | 5 | 5
3 | Phone | 2 | 10 | 10
4 | Shirt box | 4 | 10 | 20
test
warehouse
W | 1 | 3
W | 2 | 1
V | 2 | 5
products
1 | a | 1 | 2 | 3
2 | b | 2 | 2 | 2
3 | c | 9 | 9 | 9
hint: What is the volume of one unit? And of all units of that product?
way: Join, multiply, add
Bring the size of the product into each stock row, work out the volume of the row and add up per warehouse.
```sql
SELECT w.name AS warehouse_name,
       SUM(w.units * p.width * p.length * p.height) AS volume
FROM   warehouse w
JOIN   products p ON p.product_id = w.product_id
GROUP  BY w.name;
```
1. The join adds width, length and height to each stock row.
2. One TV box is 5 x 50 x 40 = 10000. Ten key rings are 10 x 125 = 1250. Five phones are 5 x 200 = 1000.
3. North has 10000 + 1250 + 1000 = 12250.
why: The multiplication happens in each row, before the adding. Adding the units first and multiplying later would mix products of different sizes.
remember: Work out the value of a row inside `SUM( )`.

### Most Frequent Travellers
level: easy
tag: LEFT JOIN · SUM
order: yes
terms: left join, GROUP BY, COALESCE
Show the name of every user and the total distance they travelled, or 0 if they never travelled. The longest distance comes first, and equal distances are sorted by name.

table users: id int pk, name
1 | Alma
2 | Boris
3 | Alex
4 | Donna
7 | Lee
table rides: id int pk, user_id int, distance int
1 | 1 | 120
2 | 2 | 317
3 | 3 | 222
4 | 7 | 100
5 | 7 | 130
6 | 7 | 70
test
users
1 | Sam
2 | Sam
3 | Al
rides
1 | 1 | 5
2 | 2 | 8
3 | 2 | 1
hint: Two different users may have the same name.
way: LEFT JOIN and SUM
Keep all users, add up their rides and turn a missing sum into 0.
```sql
SELECT u.name,
       COALESCE(SUM(r.distance), 0) AS travelled
FROM   users u
LEFT   JOIN rides r ON r.user_id = u.id
GROUP  BY u.id, u.name
ORDER  BY travelled DESC, u.name;
```
1. Attach the rides to each user. Donna has none, so one row with `NULL` is kept.
2. Group by user and add the distances. Lee has 100 + 130 + 70 = 300.
3. The sum for Donna is `NULL`, so `COALESCE` makes it 0.
4. Sort by distance, then by name.
why: Group by `u.id` and not only by the name. Two people called Sam are two users, and grouping by name alone would add their rides together.
remember: Group by the id. The name comes along because it belongs to the id.
