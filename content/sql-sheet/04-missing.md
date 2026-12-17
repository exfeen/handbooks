# Find what is missing
id: sheet-missing
blurb: Rows that have no partner: LEFT JOIN with IS NULL, NOT EXISTS and NOT IN.

"Customers without orders", "sellers with no sales", "students who never failed". These questions look for something that is **not there**. You can't find a missing row by looking at it, so you compare with a full list.

## Three ways to ask for "no partner"
All three show the customers who never placed an order.
```sql
SELECT c.name
FROM   customers c
LEFT   JOIN orders o ON o.cust_id = c.cust_id
WHERE  o.order_id IS NULL;
```
Keep all customers, attach orders, and keep those where nothing was attached.
```sql
SELECT c.name
FROM   customers c
WHERE  NOT EXISTS (SELECT 1
                   FROM   orders o
                   WHERE  o.cust_id = c.cust_id);
```
For each customer, ask: is there an order? Keep the customer if the answer is no. The `1` means nothing, because `EXISTS` only looks at whether there is a row.
```sql
SELECT name
FROM   customers
WHERE  cust_id NOT IN (SELECT cust_id FROM orders);
```
Make a list of all customers with orders, and keep those who are not on it.
> gotcha NOT IN breaks when the list holds a NULL: If one order had `NULL` as `cust_id`, the last query would show nobody at all. The database can't be sure that a customer is different from an unknown one. `NOT EXISTS` does not have this problem, so it is the safest habit.

## "Never did X" is not "did something other than X"
This is the most common wrong answer in this part. The query `WHERE colour <> 'RED'` finds people who sold something that was not red. They may have sold something red as well. To say **never**, first find everybody who did it, then take the others.

### Visitors Without Transactions
level: easy
tag: LEFT JOIN · IS NULL
terms: anti join, left join, GROUP BY
People visit a shop. Some of them buy something during the visit, others only look around. Show the customers who visited without buying, and how many times they did that.

table visits: visit_id int pk, customer_id int
1 | 23
2 | 9
4 | 30
5 | 54
6 | 96
7 | 54
8 | 54
table transactions: transaction_id int pk, visit_id int, amount int
2 | 5 | 310
3 | 5 | 300
9 | 5 | 200
12 | 1 | 910
13 | 2 | 970
test
visits
1 | 7
2 | 7
3 | 8
transactions
1 | 3 | 5
hint: Which visits have no transaction? Count those per customer.
way: LEFT JOIN, keep the empty ones, count
Attach the transactions to the visits, keep the visits where nothing was attached, and count per customer.
```sql
SELECT v.customer_id,
       COUNT(*) AS visits_without_buying
FROM   visits v
LEFT   JOIN transactions t ON t.visit_id = v.visit_id
WHERE  t.transaction_id IS NULL
GROUP  BY v.customer_id;
```
1. Visit 5 finds three transactions. Visits 4, 6, 7 and 8 find none.
2. `WHERE t.transaction_id IS NULL` keeps these four visits.
3. Count per customer. Customer 54 has two such visits (7 and 8).
why: Test the **primary key** of the right table. It is never empty in a real row, so `NULL` can only mean "no partner found".
way: NOT EXISTS
Keep a visit if no transaction belongs to it.
```sql
SELECT customer_id,
       COUNT(*) AS visits_without_buying
FROM   visits v
WHERE  NOT EXISTS (SELECT 1
                   FROM   transactions t
                   WHERE  t.visit_id = v.visit_id)
GROUP  BY customer_id;
```
1. For each visit, look for a transaction with the same `visit_id`.
2. Keep the visit if there is none.
3. Count the visits that are left per customer.
why: It reads almost like the question. The database may also stop looking as soon as it finds one transaction.
remember: "Without" is `LEFT JOIN ... WHERE right.id IS NULL`, or `NOT EXISTS`.

### Inactive Sellers
level: easy
tag: anti join with a date
order: yes
terms: anti join, left join, ORDER BY
Show the names of the sellers who sold nothing in the year 2020, sorted by name.

table sellers: seller_id int pk, name
1 | Daniel
2 | Ben
3 | Frank
table orders: order_id int pk, sale_date date, cost int, seller_id int
1 | 2020-03-01 | 1500 | 1
2 | 2020-05-25 | 2400 | 2
3 | 2019-05-25 | 800 | 3
4 | 2020-09-13 | 1000 | 2
5 | 2019-02-11 | 700 | 2
test
sellers
1 | Z
2 | Y
3 | X
orders
1 | 2021-01-01 | 5 | 1
2 | 2020-12-31 | 5 | 2
hint: Frank has an order, but not one from 2020.
way: LEFT JOIN with the year in ON
Attach only orders from 2020. Whoever gets none was inactive.
```sql
SELECT s.name
FROM   sellers s
LEFT   JOIN orders o ON o.seller_id = s.seller_id
                    AND o.sale_date >= '2020-01-01'
                    AND o.sale_date <  '2021-01-01'
WHERE  o.order_id IS NULL
ORDER  BY s.name;
```
1. For each seller, look only for orders from 2020.
2. Daniel and Ben have some. Frank's only order is from 2019, so nothing is attached.
3. Keep the sellers without a partner.
why: The test on the year must be in `ON`. In `WHERE`, it would be checked after the join, where Frank's columns hold the year 2019, and Frank would be lost.
way: NOT EXISTS
Keep a seller if no order from 2020 exists.
```sql
SELECT name
FROM   sellers s
WHERE  NOT EXISTS (SELECT 1
                   FROM   orders o
                   WHERE  o.seller_id = s.seller_id
                     AND  o.sale_date >= '2020-01-01'
                     AND  o.sale_date <  '2021-01-01')
ORDER  BY name;
```
1. For each seller, the inner query looks for an order from 2020.
2. `NOT EXISTS` is true when it finds none.
why: All tests sit together in the inner query, so there is no question of `ON` or `WHERE`.
remember: "Nothing in this period" means: no partner **from this period**.

### Inactive Customers
level: easy
tag: anti join · INTERVAL
terms: anti join, EXISTS, INTERVAL
Today is 30 June 2024. A customer is inactive if there was no order in the last 90 days, or never. An order from exactly 90 days ago still counts as active. Show the id and name of the inactive customers.

table customers: id int pk, name
1 | Maya
2 | Noah
3 | Olga
4 | Pavel
table orders: order_id int pk, customer_id int, order_date date
1 | 1 | 2024-06-02
2 | 2 | 2024-01-15
3 | 1 | 2023-12-01
4 | 3 | 2024-04-01
test
customers
1 | A
2 | B
3 | C
orders
1 | 1 | 2024-04-02
2 | 2 | 2024-03-31
hint: Which date is 90 days before 30 June? Then: no order on or after that date.
way: NOT EXISTS with a date
Keep a customer if there is no order in the last 90 days.
```sql
SELECT c.id, c.name
FROM   customers c
WHERE  NOT EXISTS (
         SELECT 1
         FROM   orders o
         WHERE  o.customer_id = c.id
           AND  o.order_date >= DATE '2024-06-30' - INTERVAL 90 DAY);
```
1. `DATE '2024-06-30' - INTERVAL 90 DAY` is 1 April 2024.
2. Maya ordered in June and Olga on 1 April, so an order is found for both.
3. Noah's order is too old and Pavel never ordered. They are inactive.
why: In real work you would write `CURRENT_DATE` instead of a fixed day. A fixed day is used here so that the result stays the same. Do not look for orders that are **older** than 90 days: Maya has one of those too.
way: Look at the last order
Find the last order of each customer and test that date.
```sql
SELECT c.id, c.name
FROM   customers c
LEFT   JOIN orders o ON o.customer_id = c.id
GROUP  BY c.id, c.name
HAVING MAX(o.order_date) IS NULL
    OR MAX(o.order_date) < DATE '2024-06-30' - INTERVAL 90 DAY;
```
1. Attach all orders and make one group per customer.
2. `MAX(o.order_date)` is the last order, or `NULL` if there was none.
3. Keep the groups where it is missing or too old.
why: This way is useful when you also want to show the date of the last order.
remember: "Not since" means: no row after that day.

### Students Enrolled in Non-Existent Departments
level: easy
tag: anti join
terms: anti join, foreign key, left join
Some departments were closed, but their students are still in the table. Show the id and name of every student whose department does not exist any more.

table departments: id int pk, name
1 | Electrical Engineering
7 | Computer Engineering
13 | Business
table students: id int pk, name, department_id int
23 | Alma | 1
1 | Bo | 7
5 | Jenna | 13
2 | Jon | 14
4 | Jasmin | 77
3 | Steve | 74
6 | Luis | 1
test
departments
5 | X
students
1 | A | 5
2 | B | 6
hint: Look for students who find no partner in departments.
way: LEFT JOIN and IS NULL
Attach the department to each student and keep the students who get none.
```sql
SELECT s.id, s.name
FROM   students s
LEFT   JOIN departments d ON d.id = s.department_id
WHERE  d.id IS NULL;
```
1. Alma, Bo, Jenna and Luis find their department.
2. The departments 14, 77 and 74 do not exist, so `d.id` is `NULL` for Jon, Jasmin and Steve.
3. Keep these three.
why: With a `FOREIGN KEY` rule on `department_id`, the database would have refused to delete a department that still has students. Such rows without a parent are called **orphans**.
way: NOT IN
Make a list of all existing departments.
```sql
SELECT id, name
FROM   students
WHERE  department_id NOT IN (SELECT id FROM departments);
```
1. The inner query gives 1, 7 and 13.
2. Keep the students whose number is not on this list.
why: It is safe here, because `departments.id` is a primary key and is never `NULL`.
remember: A child row without its parent is found with an anti join from child to parent.

### Orphan Employees
level: easy
tag: anti join on the same table
order: yes
terms: anti join, self join, NULL
When managers leave the company, their rows are deleted, but their people still hold the old `manager_id`. Show the ids of the employees whose manager is gone, sorted by id. People who never had a manager are not meant.

table employees: employee_id int pk, name, manager_id int, salary int
3 | Mila | 9 | 60301
12 | Antonella | NULL | 31000
13 | Emery | NULL | 67084
1 | Kalel | 11 | 21241
9 | Mikaela | NULL | 50937
11 | Joziah | 6 | 28485
test
employees
5 | A | 6 | 1
4 | B | 5 | 1
2 | C | 99 | 1
1 | D | NULL | 1
hint: The table must be compared with itself. And what about an empty manager_id?
way: LEFT JOIN to itself
Look up the manager in the same table. Keep the rows that name a manager who can't be found.
```sql
SELECT e.employee_id
FROM   employees e
LEFT   JOIN employees m ON m.employee_id = e.manager_id
WHERE  e.manager_id IS NOT NULL
  AND  m.employee_id IS NULL
ORDER  BY e.employee_id;
```
1. Mila's manager 9 and Kalel's manager 11 are in the table.
2. Joziah's manager 6 is not, so nothing is attached.
3. Antonella, Emery and Mikaela also get nothing, but because they have no manager. `e.manager_id IS NOT NULL` removes them.
why: There are two reasons for a missing partner: the number points to nobody, or there is no number. Only the first one is asked for.
way: NOT IN
Keep the employees whose manager is not on the list of employees.
```sql
SELECT employee_id
FROM   employees
WHERE  manager_id NOT IN (SELECT employee_id FROM employees)
ORDER  BY employee_id;
```
1. The inner query gives all ids that exist.
2. Employees with an empty `manager_id` fall out by themselves, because `NULL NOT IN (...)` is not true.
why: It is short, but it depends on how `NULL` behaves. Write a comment next to it, so that the next reader knows it is on purpose.
remember: Always ask which kind of missing is meant: no value, or a value that points nowhere.

### Incomplete Employee Records
level: easy
tag: missing on both sides · UNION
order: yes
terms: full join, anti join, UNION
Names are stored in one table and salaries in another. An id can be missing in either of them. Show the ids that are in only one of the two tables, sorted by id.

table employees: employee_id int pk, name
2 | Crew
4 | Haven
5 | Kristian
table salaries: employee_id int pk, salary int
5 | 76071
1 | 22517
4 | 63539
test
employees
1 | A
2 | B
3 | C
salaries
3 | 1
4 | 1
0 | 1
hint: Two questions: who has a name but no salary, and who has a salary but no name?
way: Two anti joins with UNION
Look from both sides and put the two lists together.
```sql
SELECT e.employee_id
FROM   employees e
LEFT   JOIN salaries s ON s.employee_id = e.employee_id
WHERE  s.employee_id IS NULL
UNION
SELECT s.employee_id
FROM   salaries s
LEFT   JOIN employees e ON e.employee_id = s.employee_id
WHERE  e.employee_id IS NULL
ORDER  BY employee_id;
```
1. The first query finds 2: a name without a salary.
2. The second query finds 1: a salary without a name.
3. `UNION` joins the lists. `ORDER BY` at the end sorts the whole result.
why: Other databases have `FULL JOIN`, which keeps the lonely rows of both sides. MySQL has not, so we do it in two halves.
way: Count where each id appears
Put all ids of both tables into one list. An id that is in only one table appears once.
```sql
SELECT employee_id
FROM  (SELECT employee_id FROM employees
       UNION ALL
       SELECT employee_id FROM salaries) AS ids
GROUP  BY employee_id
HAVING COUNT(*) = 1
ORDER  BY employee_id;
```
1. `UNION ALL` keeps repeats: 2, 4, 5, 5, 1, 4.
2. Group equal ids. The ids 4 and 5 have two rows, the ids 1 and 2 have one.
3. Keep the groups with one row.
why: It must be `UNION ALL`. Plain `UNION` would remove the repeats, and then every id would appear once. This trick works because the id is unique inside each table.
remember: "In only one of two lists" is `UNION ALL`, then `GROUP BY` and `HAVING COUNT(*) = 1`.

### Salespersons Without RED Orders
level: easy
tag: NOT EXISTS over two tables
terms: EXISTS, anti join, subquery
Show the names of the salespersons who have never sold anything to the company called RED.

table salespersons: sales_id int pk, name
1 | Jona
2 | Amira
3 | Mark
4 | Pam
5 | Alex
table companies: com_id int pk, name
1 | RED
2 | ORANGE
3 | YELLOW
table orders: order_id int pk, com_id int, sales_id int, amount int
1 | 3 | 4 | 10000
2 | 2 | 5 | 5000
3 | 1 | 1 | 50000
4 | 1 | 4 | 25000
test
salespersons
1 | A
2 | B
3 | C
companies
8 | RED
9 | BLUE
orders
1 | 8 | 2 | 1
2 | 9 | 2 | 1
3 | 9 | 1 | 1
hint: Pam sold to YELLOW and to RED. Must Pam be in the list?
way: NOT EXISTS
For each salesperson, look for an order with RED. Keep those for whom there is none.
```sql
SELECT s.name
FROM   salespersons s
WHERE  NOT EXISTS (
         SELECT 1
         FROM   orders o
         JOIN   companies c ON c.com_id = o.com_id
         WHERE  o.sales_id = s.sales_id
           AND  c.name = 'RED');
```
1. The inner query joins orders with companies, so that the name RED can be tested.
2. It finds orders for Jona (order 3) and Pam (order 4).
3. Everyone else stays, also Amira and Mark, who sold nothing at all.
why: The tempting answer is to join all three tables and write `c.name <> 'RED'`. Pam would stay because of the order with YELLOW. The question says **never**, so one RED order must be enough to remove a person.
way: NOT IN a list
First list everyone who sold to RED, then take the others.
```sql
SELECT name
FROM   salespersons
WHERE  sales_id NOT IN (
         SELECT o.sales_id
         FROM   orders o
         JOIN   companies c ON c.com_id = o.com_id
         WHERE  c.name = 'RED');
```
1. The inner query gives the ids 1 and 4.
2. The outer query keeps the salespersons who are not on that list.
why: You can run the inner query alone and check it, which is good when you are learning. Take care that the list can't hold a `NULL`.
remember: "Never did X" is everybody minus those who did X.

### A & B Buyers Without C
level: medium
tag: GROUP BY · conditional count
order: yes
terms: conditional aggregation, HAVING, EXISTS
Show the id and name of the customers who bought both product A and product B, but never product C. Sort by id.

table customers: customer_id int pk, name
1 | Daniel
2 | Diana
3 | Elisa
4 | Jon
table orders: order_id int pk, customer_id int, product
10 | 1 | A
20 | 1 | B
30 | 1 | D
40 | 1 | C
50 | 2 | A
60 | 3 | A
70 | 3 | B
80 | 3 | D
90 | 4 | C
test
customers
1 | P
2 | Q
3 | R
orders
1 | 1 | A
2 | 1 | A
3 | 2 | B
4 | 2 | B
5 | 2 | A
6 | 3 | B
hint: For each customer, count the As, the Bs and the Cs.
way: Count each product inside the group
Make one group per customer and count A, B and C separately.
```sql
SELECT c.customer_id, c.name
FROM   customers c
JOIN   orders o ON o.customer_id = c.customer_id
GROUP  BY c.customer_id, c.name
HAVING SUM(CASE WHEN o.product = 'A' THEN 1 ELSE 0 END) > 0
   AND SUM(CASE WHEN o.product = 'B' THEN 1 ELSE 0 END) > 0
   AND SUM(CASE WHEN o.product = 'C' THEN 1 ELSE 0 END) = 0
ORDER  BY c.customer_id;
```
1. `CASE` writes 1 for a row with product A and 0 for any other row. The sum is the number of As.
2. Do the same for B and C.
3. Daniel has A, B and also C, so Daniel is out. Diana has no B. Elisa has A and B and no C.
why: `WHERE o.product = 'A' AND o.product = 'B'` finds nothing, because one row can't be both. The tests are about the whole group, so they go into `HAVING`.
way: EXISTS three times
Say the question word by word.
```sql
SELECT customer_id, name
FROM   customers c
WHERE  EXISTS     (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.product = 'A')
  AND  EXISTS     (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.product = 'B')
  AND  NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.product = 'C')
ORDER  BY customer_id;
```
1. There is an order for A.
2. There is an order for B.
3. There is no order for C.
why: It is longer, but anyone can read it. With an index on `(customer_id, product)` it is also fast.
remember: "Has this and that but not the other" is a `SUM(CASE ...)` for each of them, tested in `HAVING`.
