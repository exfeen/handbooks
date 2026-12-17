# Reports: sums, averages and percentages
id: sheet-report
blurb: JOIN and GROUP BY together, counting with a condition, percentages, rounding and dates.

Real reports mix everything so far: join the tables, filter the period, group, and work out numbers. Keep this order in your head and each report is only a few small steps.

## Counting only some rows
Put a `CASE` inside the aggregate. It gives 1 for the rows you want and 0 for the others, so the sum is a count.
```sql
SELECT c.country,
       COUNT(*) AS orders,
       SUM(CASE WHEN o.status = 'delivered' THEN 1 ELSE 0 END) AS delivered
FROM   orders o
JOIN   customers c ON c.cust_id = o.cust_id
GROUP  BY c.country
ORDER  BY c.country;
```

## A percentage is part / whole x 100
```sql
SELECT ROUND(100 * SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) / COUNT(*), 2) AS pct_delivered
FROM   orders;
```
There is a short form, because the average of ones and zeros is exactly this share: `AVG(CASE WHEN ... THEN 1 ELSE 0 END)`.
> tip Multiply by 100 before you divide: In MySQL `/` always gives a number with decimals. In PostgreSQL and SQL Server, 4 / 8 with whole numbers is 0. Writing `100.0 * part / whole` is right everywhere.

## Days, months and periods
```sql
SELECT DATE_FORMAT(order_date, '%Y-%m') AS month,
       SUM(amount) AS total
FROM   orders
WHERE  order_date >= '2024-01-01'
  AND  order_date <  '2024-04-01'
GROUP  BY DATE_FORMAT(order_date, '%Y-%m')
ORDER  BY month;
```
Write a period as "from the first day, up to but not including the day after the last". It is right for dates and also for times.

### Average Experience by Project
level: easy
tag: JOIN · AVG
terms: inner join, aggregate function, ROUND
Show for each project the average number of years of experience of the people who work on it, rounded to 2 digits after the point.

table project: project_id int pk, employee_id int pk
1 | 1
1 | 2
1 | 3
2 | 1
2 | 4
table employees: employee_id int pk, name, experience_years int
1 | Kalil | 3
2 | Alia | 2
3 | Jon | 1
4 | Dora | 2
test
project
5 | 1
5 | 2
5 | 3
6 | 4
employees
1 | A | 1
2 | B | 1
3 | C | 0
4 | D | 7
hint: The years are in the other table. Bring them in, then take the average per project.
way: JOIN, then AVG per project
Attach the employee to each project row and average the years of each group.
```sql
SELECT p.project_id,
       ROUND(AVG(e.experience_years), 2) AS average_years
FROM   project p
JOIN   employees e ON e.employee_id = p.employee_id
GROUP  BY p.project_id;
```
1. After the join, project 1 has the years 3, 2 and 1. Project 2 has 3 and 2.
2. `AVG` gives 6 / 3 = 2 and 5 / 2 = 2.5.
3. `ROUND(..., 2)` keeps two digits after the point.
why: `AVG` skips `NULL`. If the years of one person were unknown, that person would not be counted at all, neither in the sum nor in the number of people.
remember: Join to bring in the number, group by what comes after "for each".

### Query Quality Analysis
level: easy
tag: AVG · percentage
terms: aggregate function, conditional aggregation, ROUND
A search engine stores for each result its position and a rating from 1 to 5. The **quality** of a query name is the average of rating divided by position. A result is **poor** if its rating is below 3. Show for each query name the quality and the percentage of poor results, both rounded to 2 digits.

table queries: query_name, result, position int, rating int
Dog | Golden Retriever | 1 | 5
Dog | German Shepherd | 2 | 5
Dog | Mule | 200 | 1
Cat | Shirazi | 5 | 2
Cat | Siamese | 3 | 3
Cat | Sphynx | 7 | 4
test
queries
A | x | 1 | 1
A | y | 2 | 2
B | z | 4 | 5
hint: Both numbers are averages. For the second one, every row is worth 1 or 0.
way: Two averages
The first is an average of a division. The second is an average of ones and zeros.
```sql
SELECT query_name,
       ROUND(AVG(rating / position), 2) AS quality,
       ROUND(100 * AVG(CASE WHEN rating < 3 THEN 1 ELSE 0 END), 2) AS poor_percentage
FROM   queries
GROUP  BY query_name;
```
1. Dog: 5 / 1, 5 / 2 and 1 / 200 are 5, 2.5 and 0.005. The average is 2.50.
2. Dog has one poor result out of three: the average of 0, 0 and 1 is 0.3333.
3. Multiply by 100 and round: 33.33.
why: Divide inside `AVG`, row by row. `AVG(rating) / AVG(position)` is a different number. The average of ones and zeros is always the share of ones.
remember: Percentage of rows that pass a test: `100 * AVG(CASE WHEN test THEN 1 ELSE 0 END)`.

### Instant Food Delivery
level: easy
tag: percentage
terms: conditional aggregation, ROUND
A customer chooses the day on which the food should come. If that is the day of the order itself, the delivery is called instant, otherwise it is planned. Show the percentage of instant orders, rounded to 2 digits.

table deliveries: delivery_id int pk, customer_id int, order_date date, wanted_date date
1 | 1 | 2024-08-01 | 2024-08-02
2 | 5 | 2024-08-02 | 2024-08-02
3 | 1 | 2024-08-11 | 2024-08-11
4 | 3 | 2024-08-24 | 2024-08-26
5 | 4 | 2024-08-21 | 2024-08-22
6 | 2 | 2024-08-11 | 2024-08-13
test
deliveries
1 | 1 | 2024-01-01 | 2024-01-01
2 | 1 | 2024-01-01 | 2024-01-01
3 | 1 | 2024-01-01 | 2024-01-02
hint: How many orders are instant? How many are there in all?
way: Count part and whole
Count the instant orders and divide by the number of all orders.
```sql
SELECT ROUND(100 * SUM(CASE WHEN order_date = wanted_date THEN 1 ELSE 0 END)
                 / COUNT(*), 2) AS instant_percentage
FROM   deliveries;
```
1. `CASE` gives 1 for the orders 2 and 3, and 0 for the rest.
2. The sum is 2, and `COUNT(*)` is 6.
3. 100 x 2 / 6 = 33.333..., rounded to 33.33.
why: There is no `GROUP BY`, so the whole table is one group and the answer is one row. If you filter with `WHERE order_date = wanted_date`, the other orders are gone and you can't count the whole any more.
remember: Do not filter away the rows you need for "out of all".

### Product Selling Price Report
level: easy
tag: join on a period · weighted average
terms: left join, BETWEEN, COALESCE
The price of a product changes over time. `prices` holds each price with its first and last day. `units_sold` holds the sales. Show the average selling price of each product, rounded to 2 digits, or 0 if it was never sold.

table prices: product_id int pk, start_date date pk, end_date date, price int
1 | 2024-02-17 | 2024-02-28 | 5
1 | 2024-03-01 | 2024-03-22 | 20
2 | 2024-02-01 | 2024-02-20 | 15
2 | 2024-02-21 | 2024-03-31 | 30
3 | 2024-02-21 | 2024-03-31 | 30
table units_sold: product_id int, purchase_date date, units int
1 | 2024-02-25 | 100
1 | 2024-03-01 | 15
2 | 2024-02-10 | 200
2 | 2024-03-22 | 30
test
prices
1 | 2024-01-01 | 2024-01-31 | 10
1 | 2024-02-01 | 2024-02-29 | 40
4 | 2024-01-01 | 2024-01-02 | 9
units_sold
1 | 2024-01-31 | 1
1 | 2024-02-01 | 1
1 | 2024-02-29 | 2
hint: Which price was valid on the day of the sale? And 100 units at 5 count more than 15 units at 20.
way: Join by date, then total money / total units
Give each sale the price that was valid on that day. Then divide all the money by all the units.
```sql
SELECT p.product_id,
       COALESCE(ROUND(SUM(p.price * u.units) / SUM(u.units), 2), 0) AS average_price
FROM   prices p
LEFT   JOIN units_sold u ON u.product_id = p.product_id
                        AND u.purchase_date BETWEEN p.start_date AND p.end_date
GROUP  BY p.product_id;
```
1. The sale of 25 February falls into the period with price 5, the sale of 1 March into the one with price 20.
2. Product 1: (5 x 100 + 20 x 15) / (100 + 15) = 800 / 115 = 6.96.
3. Product 3 has no sales, so the result is `NULL`. `COALESCE` turns it into 0.
why: `AVG(p.price)` would give 12.50 for product 1, as if both sales were equally big. An average in which each price counts as often as it was sold is called a **weighted average**. A join can use any condition, also a range.
remember: Average price = total money / total units. Never the average of the prices.

### Contest Participation Rate
level: easy
tag: percentage of a fixed total
order: yes
terms: subquery, GROUP BY, ROUND
Show for each contest the percentage of all users who registered for it, rounded to 2 digits. The highest percentage comes first, and equal ones are sorted by contest id.

table users: user_id int pk, name
6 | Alisa
2 | Bob
7 | Alex
table register: contest_id int pk, user_id int pk
215 | 6
209 | 2
208 | 2
210 | 6
208 | 6
209 | 7
209 | 6
215 | 7
208 | 7
210 | 2
207 | 2
test
users
1 | A
2 | B
3 | C
4 | D
register
5 | 1
4 | 2
6 | 1
6 | 2
6 | 3
hint: The number of all users is the same for every contest.
way: Divide by a subquery
Count the people in each contest and divide by the number of all users.
```sql
SELECT contest_id,
       ROUND(100 * COUNT(*) / (SELECT COUNT(*) FROM users), 2) AS percentage
FROM   register
GROUP  BY contest_id
ORDER  BY percentage DESC, contest_id;
```
1. `(SELECT COUNT(*) FROM users)` gives one number: 3.
2. Contest 210 has 2 people, so it gets 100 x 2 / 3 = 66.67.
3. Sort by the percentage, then by the id.
why: A subquery that gives exactly one value can stand anywhere a number can. It does not depend on the contest, so the database needs to work it out only once.
remember: Percentage of a fixed total: put the total into its own small subquery.

### Customer Orders Overview
level: easy
tag: LEFT JOIN · several aggregates
order: yes
terms: left join, aggregate function, COALESCE
Show for every customer the number of orders, the total amount and the date of the last order. Customers without orders are shown with 0, 0 and `NULL`. Sort by customer id.

table customers: customer_id int pk, name
1 | Winston
2 | Jonathan
3 | Annabelle
table orders: order_id int pk, customer_id int, order_date date, amount int
1 | 1 | 2024-07-31 | 30
2 | 2 | 2024-07-30 | 40
3 | 1 | 2024-06-10 | 100
test
customers
4 | D
5 | E
orders
1 | 5 | 2024-01-01 | 7
2 | 5 | 2023-01-01 | 8
hint: COUNT(*) counts rows. How many rows does a customer without orders have after a LEFT JOIN?
way: One group, three aggregates
Attach the orders to all customers and work out three numbers for each group.
```sql
SELECT c.customer_id, c.name,
       COUNT(o.order_id)          AS order_count,
       COALESCE(SUM(o.amount), 0) AS total_amount,
       MAX(o.order_date)          AS last_order
FROM   customers c
LEFT   JOIN orders o ON o.customer_id = c.customer_id
GROUP  BY c.customer_id, c.name
ORDER  BY c.customer_id;
```
1. Winston gets two rows, Jonathan one. Annabelle gets one row in which all order columns are `NULL`.
2. `COUNT(o.order_id)` counts only values that are not `NULL`, so Annabelle gets 0.
3. `SUM` and `MAX` of nothing are `NULL`. The problem wants 0 for the amount, so use `COALESCE` there.
why: `COUNT(*)` would give 1 for Annabelle, because the empty row is still a row. This is one of the most common mistakes with `LEFT JOIN`.
remember: After a `LEFT JOIN`, count a column of the **right** table, not `*`.

### Profitable Customers in 2021
level: beginner
tag: SUM · HAVING
terms: GROUP BY, HAVING, aggregate function
Each row is the revenue a customer brought in one year. It can be negative, for example after refunds. Show the customers whose revenue in 2021 was above zero.

table revenues: customer_id int pk, year int pk, revenue int
1 | 2018 | 50
1 | 2021 | 30
1 | 2020 | 70
2 | 2021 | -50
3 | 2018 | 10
3 | 2016 | 50
4 | 2021 | 20
test
revenues
1 | 2021 | 0
2 | 2021 | 1
3 | 2020 | 99
hint: There is only one row per customer and year. Do you even need a group?
way: Two tests in WHERE
The primary key is customer and year, so each customer has at most one row for 2021. Look at that row.
```sql
SELECT customer_id
FROM   revenues
WHERE  year = 2021
  AND  revenue > 0;
```
1. `year = 2021` leaves the customers 1, 2 and 4.
2. `revenue > 0` removes customer 2, who has -50.
why: Read the primary key before you write `GROUP BY`. It tells you that there is nothing to add up.
way: If there could be several rows per year
In a table with one row per sale you have to add them first.
```sql
SELECT customer_id
FROM   revenues
WHERE  year = 2021
GROUP  BY customer_id
HAVING SUM(revenue) > 0;
```
1. Keep only the rows of 2021.
2. Add up the revenue of each customer.
3. Keep the customers with a sum above zero.
why: The year is a test on single rows (`WHERE`). The sum is a test on a group (`HAVING`).
remember: The primary key tells you how many rows there can be.

### Updated Bank Balances
level: medium
tag: money in and out · UNION ALL
order: yes
terms: UNION ALL, left join, CASE
Every user starts with some credit. Each transfer moves money from `paid_by` to `paid_to`. Show the id, the name and the credit after all transfers, and a column `in_debt` with `Yes` if the credit is below 0 and `No` if not. Sort by id.

table users: user_id int pk, name, credit int
1 | Moira | 100
2 | Jona | 200
3 | Wendy | 10000
4 | Levi | 800
table transfers: trans_id int pk, paid_by int, paid_to int, amount int
1 | 1 | 3 | 400
2 | 3 | 2 | 500
3 | 2 | 1 | 200
test
users
1 | A | 0
2 | B | 50
3 | C | 5
transfers
1 | 2 | 1 | 50
2 | 2 | 1 | 1
3 | 1 | 3 | 10
hint: One transfer is two events: minus for one user, plus for the other.
way: One list of plus and minus
Turn each transfer into two lines, one with a minus and one with a plus. Then add up the lines of each user.
```sql
WITH moves AS (
  SELECT paid_by AS user_id, -amount AS change_amount FROM transfers
  UNION ALL
  SELECT paid_to, amount FROM transfers
)
SELECT u.user_id, u.name,
       u.credit + COALESCE(SUM(m.change_amount), 0) AS credit,
       CASE WHEN u.credit + COALESCE(SUM(m.change_amount), 0) < 0 THEN 'Yes'
            ELSE 'No' END AS in_debt
FROM   users u
LEFT   JOIN moves m ON m.user_id = u.user_id
GROUP  BY u.user_id, u.name, u.credit
ORDER  BY u.user_id;
```
1. Transfer 1 becomes two lines: user 1 with -400 and user 3 with +400.
2. Attach the lines to the users. Levi has none, so the change is 0.
3. Moira: 100 - 400 + 200 = -100, which is below 0.
why: It must be `UNION ALL`. If the same user pays the same amount twice, plain `UNION` would drop one of the payments. If you join `transfers` twice instead, once for paid and once for received, rows multiply and the sums are wrong.
remember: Money in and money out: make one list with plus and minus, then add.

### High-Report Managers
level: easy
tag: self join · HAVING
terms: self join, HAVING, GROUP BY
Show the names of the managers who have at least five people reporting to them directly.

table employees: id int pk, name, department, manager_id int
101 | Jona | A | NULL
102 | Dan | A | 101
103 | Jaime | A | 101
104 | Amy | A | 101
105 | Anne | A | 101
106 | Ron | B | 101
107 | Kit | B | 102
test
employees
1 | A | x | NULL
2 | A | x | NULL
3 | c | x | 1
4 | c | x | 1
5 | c | x | 1
6 | c | x | 2
7 | c | x | 2
8 | c | x | 9
9 | M | x | 1
10 | c | x | 9
11 | c | x | 9
12 | c | x | 9
13 | c | x | 9
hint: Group the employees by their manager. Where does the manager's name come from?
way: Join managers with their people
Take the table twice: as managers `m` and as employees `e`. Count the employees of each manager.
```sql
SELECT m.name
FROM   employees m
JOIN   employees e ON e.manager_id = m.id
GROUP  BY m.id, m.name
HAVING COUNT(*) >= 5;
```
1. Jona is paired with five people, Dan with one.
2. Group by the manager and count the pairs.
3. Keep groups of five or more.
why: Group by `m.id` too. Two managers can have the same name, and grouping by name alone would add their people together.
way: Count first, then look up the name
Find the ids of the busy managers in a subquery.
```sql
SELECT name
FROM   employees
WHERE  id IN (SELECT manager_id
              FROM   employees
              GROUP  BY manager_id
              HAVING COUNT(*) >= 5);
```
1. The inner query groups the employees by `manager_id` and gives 101.
2. The outer query shows the name that belongs to this id.
why: You can test the inner query alone. If many people have no manager, the group `NULL` may be on the list, but no id is equal to `NULL`, so it does no harm with `IN`.
remember: Direct reports per manager is `GROUP BY manager_id`.

### CRM Automotive Sales Analysis
level: medium
tag: LEFT JOIN · several measures
order: yes
terms: left join, conditional aggregation, COALESCE
A car dealer keeps people who may buy a car as **leads**. Each lead belongs to one sales rep, and some leads end in a sale. Show for each rep the number of leads, the number of cars sold, the **conversion rate** (the percentage of leads that became a sale, rounded to 1 digit) and the total revenue. The highest revenue comes first, and equal ones are sorted by name.

table reps: rep_id int pk, name
1 | Ravi
2 | Sofia
3 | Tim
table leads: lead_id int pk, rep_id int, source
1 | 1 | web
2 | 1 | phone
3 | 1 | web
4 | 2 | fair
5 | 2 | web
table sales: sale_id int pk, lead_id int, model, price int
1 | 2 | Hatchback | 9000
2 | 4 | SUV | 21000
3 | 5 | Sedan | 15000
test
reps
1 | Z
2 | Y
3 | X
leads
1 | 1 | web
2 | 1 | web
3 | 1 | web
4 | 2 | web
sales
1 | 1 | a | 5
2 | 2 | a | 5
hint: Two LEFT JOINs: from rep to leads, and from lead to sale.
way: Two LEFT JOINs and one group per rep
Keep all reps, attach their leads, attach the sale if there was one, and work out all numbers for each group.
```sql
SELECT r.name,
       COUNT(l.lead_id) AS leads,
       COUNT(s.sale_id) AS sold,
       COALESCE(ROUND(100 * COUNT(s.sale_id) / NULLIF(COUNT(l.lead_id), 0), 1), 0) AS conversion_rate,
       COALESCE(SUM(s.price), 0) AS revenue
FROM   reps r
LEFT   JOIN leads l ON l.rep_id  = r.rep_id
LEFT   JOIN sales s ON s.lead_id = l.lead_id
GROUP  BY r.rep_id, r.name
ORDER  BY revenue DESC, r.name;
```
1. Ravi has three leads, and one of them has a sale.
2. `COUNT(l.lead_id)` counts the leads and `COUNT(s.sale_id)` only those with a sale, because `NULL` is not counted.
3. Ravi's rate is 100 x 1 / 3 = 33.3.
4. Tim has no leads. `NULLIF(0, 0)` gives `NULL`, so nothing is divided by zero, and `COALESCE` makes it 0.
why: `NULLIF(a, b)` gives `NULL` when both are equal. It is the normal guard against dividing by zero. This query is right because each lead has at most one sale. If a lead could have several, its row would be repeated and you would need `COUNT(DISTINCT l.lead_id)`.
remember: Rate = `part / NULLIF(whole, 0)`.

### Kid-Friendly Movies in Last Month
level: easy
tag: DISTINCT · month filter
terms: DISTINCT, inner join, WHERE
Today is in July 2024. Show the titles of the movies for children that were on TV during last month, June 2024. Show each title once. Songs and series do not count.

table tv_program: program_date datetime pk, content_id int pk, channel
2024-06-10 08:00:00 | 1 | Channel A
2024-05-11 12:00:00 | 2 | Channel A
2024-05-12 12:00:00 | 3 | Channel A
2024-05-13 14:00:00 | 4 | Channel B
2024-06-18 14:00:00 | 4 | Channel B
2024-06-30 22:30:00 | 6 | Channel B
2024-07-01 00:00:00 | 5 | Channel B
table content: content_id int pk, title, kids, content_type
1 | Space Cat | N | Movies
2 | Alg for Kids | Y | Series
3 | Big Songs | N | Songs
4 | Aladdin Again | Y | Movies
5 | Cinder Tale | Y | Movies
6 | Moon Bears | Y | Movies
test
tv_program
2024-06-01 00:00:00 | 1 | A
2024-06-02 10:00:00 | 1 | B
2024-07-01 00:00:00 | 2 | A
2024-06-05 10:00:00 | 3 | A
content
1 | One | Y | Movies
2 | Two | Y | Movies
3 | Three | Y | Songs
hint: Four tests: for kids, is a movie, not before 1 June, before 1 July.
way: Join and filter
Attach the content to each program and keep what fits all tests.
```sql
SELECT DISTINCT c.title
FROM   tv_program t
JOIN   content c ON c.content_id = t.content_id
WHERE  c.kids = 'Y'
  AND  c.content_type = 'Movies'
  AND  t.program_date >= '2024-06-01'
  AND  t.program_date <  '2024-07-01';
```
1. The join adds the title, the type and the kids mark to each program.
2. The tests keep Aladdin Again (18 June) and Moon Bears (30 June, late in the evening).
3. Cinder Tale starts at midnight on 1 July, so it is not in June.
4. `DISTINCT` shows a title once, even if it was on TV several times.
why: The column holds a time too. `BETWEEN '2024-06-01' AND '2024-06-30'` would stop at midnight at the start of 30 June and lose Moon Bears.
remember: For a month use `>= first day` and `< first day of the next month`.

### Sales Analysis
level: easy
tag: HAVING over all rows of a group
terms: HAVING, GROUP BY, aggregate function
Show the id and name of the products that were sold **only** in the first three months of 2024, so from 1 January to 31 March and at no other time.

table product: product_id int pk, product_name, unit_price int
1 | S8 | 1000
2 | G4 | 800
3 | iPhone | 1400
table sales: sale_id int pk, product_id int, sale_date date, quantity int
1 | 1 | 2024-01-21 | 2
2 | 2 | 2024-02-17 | 1
3 | 2 | 2024-06-02 | 1
4 | 3 | 2024-05-13 | 2
test
product
1 | a | 1
2 | b | 1
3 | c | 1
sales
1 | 1 | 2023-12-31 | 1
2 | 1 | 2024-01-01 | 1
3 | 2 | 2024-03-31 | 1
4 | 2 | 2024-01-01 | 1
hint: If the first and the last sale are both inside the period, so is everything between them.
way: Look at the first and the last sale
Group by product. If the earliest sale is not too early and the latest is not too late, all sales are inside.
```sql
SELECT p.product_id, p.product_name
FROM   product p
JOIN   sales s ON s.product_id = p.product_id
GROUP  BY p.product_id, p.product_name
HAVING MIN(s.sale_date) >= '2024-01-01'
   AND MAX(s.sale_date) <= '2024-03-31';
```
1. Make one group per product with all its sales.
2. G4 was sold in February and in June. `MAX` is in June, so it is out.
3. S8 has only the sale in January and stays.
why: With `WHERE s.sale_date BETWEEN ...` you would find G4 too, because it has **a** sale in the period. "Only" is a statement about all rows of the product, so it needs the group. A product that was never sold is not shown, because the join finds no row for it.
way: Sold inside, and never outside
Find products with a sale in the period and no sale outside it.
```sql
SELECT DISTINCT p.product_id, p.product_name
FROM   product p
JOIN   sales s ON s.product_id = p.product_id
WHERE  NOT EXISTS (SELECT 1
                   FROM   sales x
                   WHERE  x.product_id = p.product_id
                     AND  (x.sale_date < '2024-01-01' OR x.sale_date > '2024-03-31'));
```
1. The join makes sure that the product was sold at all.
2. `NOT EXISTS` removes every product with a sale outside the period.
3. `DISTINCT` is needed because a product with several sales appears several times.
why: This is the direct translation of "and at no other time".
remember: "Only in this period" is `MIN(date) >= start AND MAX(date) <= end`.

### Safe Investment Countries
level: medium
tag: several joins · compare with the average
terms: UNION ALL, join, subquery
A phone company wants to invest in countries where people talk longer than the world average. A phone number starts with three digits for the country. Every call counts for the caller's country and for the country of the person who is called. Show the countries whose average call is longer than the average of all calls.

table person: id int pk, name, phone_number
3 | Jona | 051-1234567
12 | Elva | 051-7654321
1 | Merek | 212-1234567
2 | Maro | 212-6523651
7 | Meir | 972-1234567
9 | Roni | 972-0011100
table country: name, country_code pk
Peru | 051
Israel | 972
Morocco | 212
Germany | 049
table calls: caller_id int, callee_id int, duration int
1 | 9 | 33
2 | 9 | 4
1 | 2 | 59
3 | 12 | 102
3 | 12 | 330
12 | 3 | 5
7 | 9 | 13
7 | 1 | 3
9 | 7 | 1
1 | 7 | 7
test
person
1 | A | 001-1
2 | B | 002-1
3 | C | 003-1
country
One | 001
Two | 002
Three | 003
calls
1 | 2 | 10
2 | 3 | 20
3 | 3 | 60
hint: First make a list with one line per person and call. Then find the country from the first three digits.
way: List both ends of each call
Write each call twice, once per person. Then find the country and compare the averages.
```sql
WITH ends AS (
  SELECT caller_id AS person_id, duration FROM calls
  UNION ALL
  SELECT callee_id, duration FROM calls
)
SELECT c.name AS country
FROM   ends e
JOIN   person p  ON p.id = e.person_id
JOIN   country c ON c.country_code = LEFT(p.phone_number, 3)
GROUP  BY c.name
HAVING AVG(e.duration) > (SELECT AVG(duration) FROM calls);
```
1. `ends` has 20 lines for 10 calls: one for the caller and one for the person called.
2. `LEFT(phone_number, 3)` takes the first three letters, and the join finds the country.
3. The world average is 557 / 10 = 55.7. Peru has an average of 145.67, Morocco 27.5 and Israel 9.38.
why: A call inside one country counts twice for it, as the problem says. The world average is the same with or without this doubling, because **every** call is doubled. The country code is text, so that the zeros at the front stay.
remember: When a row has two people in it, make two rows of it first.

### Call Count Between Pairs
level: easy
tag: LEAST and GREATEST
terms: GROUP BY, aggregate function, CASE
Show for each pair of people how many calls they made to each other and the total time. It does not matter who called whom. Show the smaller id first.

table calls: from_id int, to_id int, duration int
1 | 2 | 59
2 | 1 | 11
1 | 3 | 20
3 | 4 | 100
3 | 4 | 200
3 | 4 | 200
4 | 3 | 499
test
calls
9 | 1 | 1
1 | 9 | 2
9 | 2 | 3
10 | 9 | 4
hint: The calls 1 to 2 and 2 to 1 must land in the same group. Put the two numbers in a fixed order.
way: LEAST and GREATEST
Write the smaller id always on the left and the larger on the right. Then both directions look the same.
```sql
SELECT LEAST(from_id, to_id)    AS person1,
       GREATEST(from_id, to_id) AS person2,
       COUNT(*)                 AS call_count,
       SUM(duration)            AS total_duration
FROM   calls
GROUP  BY LEAST(from_id, to_id), GREATEST(from_id, to_id);
```
1. `LEAST(2, 1)` is 1 and `GREATEST(2, 1)` is 2, so the call from 2 to 1 becomes the pair (1, 2).
2. Now both calls between 1 and 2 are in one group.
3. Count the calls and add the time: 2 calls, 59 + 11 = 70.
why: `LEAST` and `GREATEST` compare values inside one row. `MIN` and `MAX` compare the rows of a group. They are easy to mix up.
way: CASE
The same idea with `CASE`, which works in every database.
```sql
SELECT CASE WHEN from_id < to_id THEN from_id ELSE to_id END AS person1,
       CASE WHEN from_id < to_id THEN to_id ELSE from_id END AS person2,
       COUNT(*)      AS call_count,
       SUM(duration) AS total_duration
FROM   calls
GROUP  BY person1, person2;
```
1. The first `CASE` gives the smaller id.
2. The second `CASE` gives the larger id.
3. Group by the two new columns.
why: MySQL lets you use the new names in `GROUP BY`. Some other databases do not, and there you repeat the whole `CASE`.
remember: When the direction does not matter, sort the two values inside the row.
