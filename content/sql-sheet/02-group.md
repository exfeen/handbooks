# Count and group
id: sheet-group
blurb: COUNT, SUM, AVG, MIN and MAX, GROUP BY, and the difference between WHERE and HAVING.

Many questions are not about single rows but about **groups** of rows: orders per customer, pupils per class. `GROUP BY` puts the rows that share a value into one pile, and an **aggregate function** turns each pile into one number.

## One row per group
```sql
SELECT dept_id, COUNT(*) AS people, SUM(salary) AS total_pay
FROM   employees
WHERE  dept_id IS NOT NULL
GROUP  BY dept_id
ORDER  BY dept_id;
```
Imagine writing each employee on a card and making one pile per department. `COUNT(*)` counts the cards in a pile, and `SUM(salary)` adds up the salaries on them.
> gotcha The rule of GROUP BY: After grouping, a pile is one row. So `SELECT` may show only the columns you grouped by, and aggregate functions. Asking for `name` makes no sense: which of the names in the pile?

## WHERE or HAVING
`WHERE` looks at single rows before the piles are made. `HAVING` looks at finished piles. If your test uses `COUNT`, `SUM` or another aggregate, it belongs in `HAVING`.
```sql
SELECT dept_id, COUNT(*) AS people
FROM   employees
WHERE  salary > 5000
GROUP  BY dept_id
HAVING COUNT(*) >= 2
ORDER  BY dept_id;
```

## The three kinds of COUNT
| You write | It counts |
|---|---|
| `COUNT(*)` | all rows |
| `COUNT(email)` | the rows where `email` is not `NULL` |
| `COUNT(DISTINCT dept_id)` | how many different values there are |
```sql
SELECT COUNT(*) AS all_rows,
       COUNT(email) AS with_email,
       COUNT(DISTINCT dept_id) AS departments
FROM   employees;
```

### Email Duplicates
level: beginner
tag: GROUP BY · HAVING
terms: GROUP BY, HAVING, aggregate function
Some people signed up more than once. Show every email address that appears more than one time in the table. Show each address once.

table person: id int pk, email
1 | ana@mail.test
2 | ben@mail.test
3 | ana@mail.test
4 | cy@mail.test
5 | ana@mail.test
test
person
1 | x@mail.test
2 | y@mail.test
3 | y@mail.test
4 | z@mail.test
5 | z@mail.test
hint: Make one pile per address. Which piles are interesting?
way: Group, then keep the big groups
Put equal addresses into one group, count the rows of each group and keep the groups with more than one.
```sql
SELECT email
FROM   person
GROUP  BY email
HAVING COUNT(*) > 1;
```
1. `GROUP BY email` makes three groups: ana with 3 rows, ben with 1, cy with 1.
2. `HAVING COUNT(*) > 1` keeps only the group of ana.
3. Each group gives one row, so the address is shown once.
why: The test is about a whole group, so it must be in `HAVING`. `WHERE COUNT(*) > 1` is an error, because the groups do not exist yet when `WHERE` runs.
way: Self join
Compare the table with itself: look for a second row with the same email but another id.
```sql
SELECT DISTINCT a.email
FROM   person a
JOIN   person b ON b.email = a.email
               AND b.id <> a.id;
```
1. Use the table twice, under the names `a` and `b`.
2. Pair rows that have the same email but are not the same row.
3. `DISTINCT` is needed, because ana is found several times.
why: It works, but it builds many pairs when an address appears often. Grouping reads the table once.
remember: "Appears more than once" is always `GROUP BY x HAVING COUNT(*) > 1`.

### Order Count per Customer
level: beginner
tag: GROUP BY · COUNT
order: yes
terms: GROUP BY, aggregate function, alias
For every customer that has placed an order, show the customer id and the number of orders. The customer with the most orders comes first. If two have the same number, the smaller id comes first.

table orders: order_id int pk, customer_id int, amount int
1 | 7 | 250
2 | 3 | 90
3 | 7 | 40
4 | 5 | 310
5 | 3 | 120
6 | 7 | 75
7 | 5 | 60
test
orders
1 | 9 | 1
2 | 8 | 1
3 | 8 | 1
4 | 2 | 1
hint: One row per customer means one group per customer.
way: GROUP BY customer
Make one group per customer and count its rows.
```sql
SELECT customer_id,
       COUNT(*) AS order_count
FROM   orders
GROUP  BY customer_id
ORDER  BY order_count DESC, customer_id;
```
1. The seven orders fall into three groups: customers 3, 5 and 7.
2. `COUNT(*)` counts the rows in each group: 2, 2 and 3.
3. Sort by the count from large to small. Customers 3 and 5 are equal, so the second sort column decides.
why: `AS order_count` gives the number a name, and `ORDER BY` may use that name because it runs after `SELECT`. The amounts play no part, because `COUNT(*)` counts rows and does not add values.
remember: "How many per X" is `SELECT X, COUNT(*) ... GROUP BY X`.

### Unique Subjects per Teacher
level: beginner
tag: COUNT DISTINCT
terms: COUNT DISTINCT, GROUP BY
A teacher can teach the same subject in several departments. Show for each teacher how many different subjects they teach.

table teaching: teacher_id int, subject_id int, dept_id int
1 | 2 | 3
1 | 2 | 4
1 | 3 | 3
2 | 1 | 1
2 | 2 | 1
2 | 3 | 1
2 | 4 | 1
test
teaching
5 | 9 | 1
5 | 9 | 2
5 | 9 | 3
6 | 1 | 1
hint: Teacher 1 has three rows but only two subjects.
way: COUNT(DISTINCT ...)
Make one group per teacher and count the different subjects in it.
```sql
SELECT teacher_id,
       COUNT(DISTINCT subject_id) AS subjects
FROM   teaching
GROUP  BY teacher_id;
```
1. The group of teacher 1 holds the subjects 2, 2 and 3.
2. `DISTINCT` inside the brackets removes the repeat, so 2 and 3 are left.
3. The count is 2.
why: `COUNT(subject_id)` would give 3, because it counts rows. Where the word `DISTINCT` stands matters: here it is inside `COUNT`, so it works within each group.
remember: "How many different" is `COUNT(DISTINCT x)`.

### Large Classes
level: beginner
tag: GROUP BY · HAVING
terms: GROUP BY, HAVING
Show the names of the classes that have at least five students.

table courses: student pk, class pk
A | Math
B | English
C | Math
D | Biology
E | Math
F | Art
G | Math
H | Math
I | Math
test
courses
A | Art
B | Art
C | Art
D | Art
E | Art
A | Music
B | Music
C | Music
D | Music
hint: First make groups, then test the size of each group.
way: HAVING with COUNT
Group by class and keep the groups with five rows or more.
```sql
SELECT class
FROM   courses
GROUP  BY class
HAVING COUNT(*) >= 5;
```
1. The groups are Math with 6 rows, and English, Biology and Art with 1 row each.
2. `HAVING COUNT(*) >= 5` keeps Math.
why: The primary key is student and class together, so a student can't be in the same class twice and every row is a different student. If repeats were possible, you would write `COUNT(DISTINCT student)`.
remember: You can use an aggregate in `HAVING` without showing it in `SELECT`.

### User Follower Count
level: beginner
tag: GROUP BY · COUNT
order: yes
terms: GROUP BY, ORDER BY
Each row says that one user is followed by another. Show for every followed user the number of followers, sorted by user id.

table followers: user_id int pk, follower_id int pk
0 | 1
1 | 0
2 | 0
2 | 1
test
followers
9 | 1
9 | 2
9 | 3
4 | 9
hint: Whose rows do you count, and which column makes the groups?
way: Count the rows of each user
One row is one follower, so count the rows per `user_id`.
```sql
SELECT user_id,
       COUNT(follower_id) AS followers_count
FROM   followers
GROUP  BY user_id
ORDER  BY user_id;
```
1. Group the rows by the user who is followed.
2. Count the followers in each group: user 2 has two.
3. Sort by the user id.
why: The table also has a column for the follower, so it is easy to group by the wrong one. Grouping by `follower_id` would answer another question: how many people does each user follow?
remember: Say the question aloud: "followers **per user**". The word after "per" is the `GROUP BY` column.

### Highest Order Placing Customer
level: easy
tag: GROUP BY · LIMIT
terms: GROUP BY, ORDER BY, LIMIT
Show the customer who has placed the most orders. In these tables there is always exactly one such customer.

table orders: order_id int pk, customer_id int
1 | 1
2 | 2
3 | 3
4 | 3
test
orders
1 | 8
2 | 5
3 | 8
4 | 5
5 | 5
hint: Count, sort, take the first.
way: Sort by the count and take one
Count the orders of each customer, put the highest count on top and keep one row.
```sql
SELECT customer_id
FROM   orders
GROUP  BY customer_id
ORDER  BY COUNT(*) DESC
LIMIT  1;
```
1. Group by customer. The counts are 1, 1 and 2.
2. `ORDER BY COUNT(*) DESC` puts customer 3 on top.
3. `LIMIT 1` shows only the first row.
why: You can sort by an aggregate without showing it. This works well because only one customer can be the winner.
way: Works with ties too
If two customers could share the first place, `LIMIT 1` would hide one of them. Compare each count with the highest count instead.
```sql
SELECT customer_id
FROM   orders
GROUP  BY customer_id
HAVING COUNT(*) = (
         SELECT MAX(order_count)
         FROM  (SELECT COUNT(*) AS order_count
                FROM   orders
                GROUP  BY customer_id) AS counts);
```
1. The innermost query counts the orders per customer: 1, 1, 2.
2. `MAX` around it gives the highest count, 2.
3. `HAVING` keeps every customer whose count is that number.
why: Interviewers often add "and what if there is a tie?" as the next question. This is the answer.
remember: The one biggest group is `ORDER BY COUNT(*) DESC LIMIT 1`. Ask about ties before you use it.

### First Login Analysis
level: beginner
tag: MIN · GROUP BY
terms: GROUP BY, aggregate function
Each row is one day on which a player logged in with some device. Show for each player the date of the first login.

table activity: player_id int pk, device_id int, event_date date pk, games_played int
1 | 2 | 2024-03-01 | 5
1 | 2 | 2024-05-02 | 6
2 | 3 | 2025-06-25 | 1
3 | 1 | 2024-03-02 | 0
3 | 4 | 2026-07-03 | 5
test
activity
1 | 9 | 2025-12-31 | 0
1 | 9 | 2025-02-01 | 0
4 | 1 | 2024-01-01 | 3
hint: The first date is the smallest date.
way: MIN per player
Group by player and take the smallest date of each group.
```sql
SELECT player_id,
       MIN(event_date) AS first_login
FROM   activity
GROUP  BY player_id;
```
1. Make one group per player.
2. `MIN(event_date)` picks the earliest day of the group.
why: Dates can be compared like numbers: an earlier day is smaller. So `MIN` is the first and `MAX` the last. A player with 0 games has still logged in, so those rows count as well.
remember: First is `MIN(date)`, last is `MAX(date)`.

### Latest 2020 Login
level: beginner
tag: WHERE · MAX
terms: GROUP BY, aggregate function, WHERE
Show for each user the last time they logged in during the year 2020. Leave out users who did not log in during 2020.

table logins: user_id int pk, time_stamp datetime pk
6 | 2020-06-30 15:06:07
6 | 2021-04-21 14:06:06
6 | 2019-03-07 00:18:15
8 | 2020-02-01 05:10:53
8 | 2020-12-30 00:46:50
2 | 2020-01-16 02:49:50
14 | 2019-07-14 09:00:00
test
logins
1 | 2020-12-31 23:59:59
1 | 2021-01-01 00:00:00
2 | 2020-01-01 00:00:00
3 | 2019-12-31 23:59:59
hint: First keep only 2020. The last time is the largest time.
way: Filter the year, then MAX
Keep the logins of 2020 first, then take the latest one of each user.
```sql
SELECT user_id,
       MAX(time_stamp) AS last_stamp
FROM   logins
WHERE  time_stamp >= '2020-01-01'
  AND  time_stamp <  '2021-01-01'
GROUP  BY user_id;
```
1. `WHERE` keeps only the rows of 2020. All of user 14's rows are gone.
2. Make one group per user.
3. `MAX` takes the latest time of each group.
why: The end of the range is "before 1 January 2021". With `<= '2020-12-31'` you would lose the logins during the last day, because that date means midnight at its **start**. You could also write `YEAR(time_stamp) = 2020`, but then an index on the column can't be used.
remember: For a period write `>= start AND < next start`.

### Frequent Actor-Director Duos
level: easy
tag: GROUP BY two columns
terms: GROUP BY, HAVING
Show every pair of actor and director that have worked together at least three times.

table movies: actor_id int, director_id int, film_id int pk
1 | 1 | 0
1 | 1 | 1
1 | 1 | 2
1 | 2 | 3
1 | 2 | 4
2 | 1 | 5
2 | 1 | 6
test
movies
3 | 4 | 1
3 | 4 | 2
3 | 4 | 3
3 | 4 | 4
4 | 3 | 5
4 | 3 | 6
4 | 4 | 7
hint: A group can be made by two columns together.
way: Group by both columns
One group for each combination of actor and director.
```sql
SELECT actor_id, director_id
FROM   movies
GROUP  BY actor_id, director_id
HAVING COUNT(*) >= 3;
```
1. Rows go into the same group only if **both** ids are equal.
2. The groups are (1, 1) with 3 rows, (1, 2) with 2 and (2, 1) with 2.
3. `HAVING` keeps the first group.
why: The pairs (1, 2) and (2, 1) are different: in one of them, person 1 is the actor. Grouping by `actor_id` alone would count films with any director.
remember: `GROUP BY a, b` makes one group per different pair.

### Highest Non-Repeating Number
level: easy
tag: subquery · MAX
terms: derived table, HAVING, NULL
Find the largest number that appears exactly once in the table. If there is no such number, show `NULL`.

table numbers: num int
8
8
3
3
1
4
5
6
5
test
numbers
7
7
2
2
hint: First find the numbers that appear once. Then take the largest of them.
way: MAX over a list of single numbers
The inner query makes the list of numbers that appear once. The outer query takes the largest.
```sql
SELECT MAX(num) AS num
FROM  (SELECT num
       FROM   numbers
       GROUP  BY num
       HAVING COUNT(*) = 1) AS singles;
```
1. Inner query: group equal numbers and keep the groups with one row. That leaves 1, 4 and 6.
2. Outer query: `MAX` gives 6.
3. If the inner query finds nothing, `MAX` of nothing is `NULL`. This is exactly what the problem asks for.
why: You can't put `MAX` and `HAVING COUNT(*) = 1` into one query, because `MAX` would then work inside each group and not over all groups. A second step is needed. The inner query is a **derived table** and must have a name, here `singles`.
remember: An aggregate of an aggregate needs two queries, one inside the other.

### Employee Work Time Summary
level: beginner
tag: SUM · GROUP BY two columns
terms: GROUP BY, aggregate function
People enter and leave the office several times a day. The times are given in minutes since midnight. Show for each day and each employee the total number of minutes spent in the office.

table visits: emp_id int pk, event_day date pk, in_time int pk, out_time int
1 | 2024-11-28 | 4 | 32
1 | 2024-11-28 | 55 | 200
1 | 2024-12-03 | 1 | 42
2 | 2024-11-28 | 3 | 33
2 | 2024-12-09 | 47 | 74
test
visits
1 | 2024-01-01 | 0 | 10
1 | 2024-01-01 | 20 | 21
1 | 2024-01-02 | 5 | 6
3 | 2024-01-01 | 100 | 400
hint: How long is one visit? Then add the visits of the same day and person.
way: Sum of the differences
One visit takes `out_time - in_time` minutes. Add these up per day and employee.
```sql
SELECT event_day AS day,
       emp_id,
       SUM(out_time - in_time) AS total_time
FROM   visits
GROUP  BY event_day, emp_id;
```
1. Work out the length of each visit: 28, 145, 41, 30 and 27.
2. Group by day and employee. Employee 1 has two visits on 28 November.
3. `SUM` adds them: 28 + 145 = 173.
why: An aggregate can work on a calculation, not only on a plain column. The calculation is done for each row first, then the results are added.
remember: `SUM(a - b)` first subtracts in every row and then adds.

### All-Product Buyers
level: medium
tag: GROUP BY · HAVING · division
terms: COUNT DISTINCT, HAVING, subquery
Show the customers who have bought every product in the `products` table.

table products: product_key int pk
5
6
7
table purchases: customer_id int, product_key int
1 | 5
2 | 6
3 | 5
3 | 6
1 | 6
1 | 7
3 | 6
1 | 7
test
products
1
2
purchases
4 | 1
4 | 1
5 | 2
5 | 1
5 | 1
hint: If someone bought as many different products as there are, they bought all of them.
way: Compare two counts
Count the different products each customer bought, and compare with the number of products in the shop.
```sql
SELECT customer_id
FROM   purchases
GROUP  BY customer_id
HAVING COUNT(DISTINCT product_key) = (SELECT COUNT(*) FROM products);
```
1. The subquery `(SELECT COUNT(*) FROM products)` gives 3.
2. Customer 1 bought 5, 6 and 7. That is 3 different products.
3. Customer 3 has three rows, but only products 5 and 6. That is 2, so this customer is left out.
why: `DISTINCT` is the important word. Without it, buying the same product three times would look like buying all three. This works because a purchase can only be of a product that exists.
way: No product is missing
Say it the other way round: there is no product that this customer has not bought.
```sql
SELECT DISTINCT c.customer_id
FROM   purchases c
WHERE  NOT EXISTS (
         SELECT 1
         FROM   products p
         WHERE  NOT EXISTS (
                  SELECT 1
                  FROM   purchases b
                  WHERE  b.customer_id = c.customer_id
                    AND  b.product_key = p.product_key));
```
1. For one customer, go through all products.
2. The inner `NOT EXISTS` is true for a product that this customer has never bought.
3. The outer `NOT EXISTS` keeps the customer if no such product is found.
why: It is harder to read, but it stays right even if `purchases` holds products that are no longer in `products`. The name for "has all of them" questions is **relational division**.
remember: "Bought all" means `COUNT(DISTINCT item)` = the number of items.
