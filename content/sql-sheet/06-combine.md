# Stack and reshape
id: sheet-combine
blurb: UNION and UNION ALL, turning rows into columns and back, and labels made with CASE.

A join puts tables **side by side** and makes rows wider. `UNION` puts results **under each other** and makes the list longer. Both queries must have the same number of columns, in the same order and with the same kind of values. The names come from the first query.

## UNION removes repeats, UNION ALL keeps them
```sql
SELECT city FROM customers WHERE country = 'India'
UNION ALL
SELECT location FROM departments
ORDER  BY city;
```
With `UNION` instead of `UNION ALL`, Delhi, Mumbai and Pune would appear once each. Try it.
> tip Which one should I use: Use `UNION ALL` unless you really want repeats removed. `UNION` has to compare all rows, which takes time, and it can hide rows you wanted to count.

## Pivot: rows into columns
Each value gets its own column. Group by what should stay a row, and write one `SUM(CASE ...)` for each new column.
```sql
SELECT DATE_FORMAT(order_date, '%Y-%m') AS month,
       SUM(CASE WHEN status = 'delivered' THEN amount ELSE 0 END) AS delivered,
       SUM(CASE WHEN status = 'shipped'   THEN amount ELSE 0 END) AS shipped
FROM   orders
GROUP  BY DATE_FORMAT(order_date, '%Y-%m')
ORDER  BY month;
```
The other way round, columns into rows, is one `SELECT` per column, put together with `UNION ALL`.

### Combine Active and Archived Users
level: beginner
tag: UNION
order: yes
terms: UNION, UNION ALL
Users who leave are moved to the table `archived_users`. Some came back, so they are in both tables. Make one list of the ids and names of all users, each user once, sorted by id.

table active_users: user_id int pk, name
1 | Ana
2 | Ben
4 | Dev
table archived_users: user_id int pk, name
2 | Ben
3 | Cleo
test
active_users
9 | Z
8 | Y
archived_users
9 | Z
7 | X
8 | Y
hint: Put one list under the other. Who would appear twice?
way: UNION
Put the two lists under each other and let `UNION` remove the repeats.
```sql
SELECT user_id, name FROM active_users
UNION
SELECT user_id, name FROM archived_users
ORDER  BY user_id;
```
1. The first query gives Ana, Ben and Dev, the second gives Ben and Cleo.
2. `UNION` finds the row (2, Ben) twice and keeps it once.
3. The `ORDER BY` at the end sorts the whole list.
why: A row counts as repeated only if **all** columns are equal. If Ben had another name in the archive, both rows would stay.
remember: One list without repeats is `UNION`. `ORDER BY` comes once, at the very end.

### Combine Sales Records Without Deduplication
level: beginner
tag: UNION ALL
terms: UNION ALL, UNION
A shop keeps its sales in two tables, one per half year. Make one list of product and amount with **every** sale. Two equal sales are two sales, so both must stay.

table sales_first_half: product, amount int
Pen | 10
Pen | 10
Lamp | 90
table sales_second_half: product, amount int
Pen | 10
Desk | 300
test
sales_first_half
A | 1
sales_second_half
A | 1
A | 1
A | 1
hint: Which kind of UNION does not compare anything?
way: UNION ALL
Put the second list under the first and keep everything.
```sql
SELECT product, amount FROM sales_first_half
UNION ALL
SELECT product, amount FROM sales_second_half;
```
1. Take the three rows of the first table.
2. Add the two rows of the second table below them.
3. Nothing is compared and nothing is removed, so there are five rows.
why: With `UNION` the pen for 10 would appear only once, and two sales would be lost. Be careful: `UNION` also removes repeats that were inside **one** of the tables.
remember: "Deduplicate" means remove repeats. Without it, use `UNION ALL`.

### Merge Recent Orders from Multiple Sources
level: easy
tag: UNION ALL · ORDER BY
order: yes
terms: UNION ALL, derived table, ORDER BY
Orders come from the website, the app and the shop. Show the orders placed on or after 1 June 2024 from all three, with a column `source` that says where each one came from (`web`, `app` or `shop`). The newest comes first. On the same day, the smaller order id comes first.

table web_orders: order_id int pk, order_date date, amount int
101 | 2024-05-30 | 40
102 | 2024-06-02 | 55
table app_orders: order_id int pk, order_date date, amount int
201 | 2024-06-05 | 20
202 | 2024-06-01 | 75
table shop_orders: order_id int pk, order_date date, amount int
301 | 2024-06-02 | 15
302 | 2024-04-11 | 99
test
web_orders
1 | 2024-06-01 | 5
app_orders
1 | 2024-05-31 | 5
2 | 2024-07-01 | 5
shop_orders
3 | 2024-06-01 | 5
hint: The source is not in any table. You can write a fixed text as a column.
way: Combine first, then filter once
Make one long list with a fixed text as the source. Filter and sort the list in the outer query.
```sql
SELECT source, order_id, order_date, amount
FROM  (SELECT 'web' AS source, order_id, order_date, amount FROM web_orders
       UNION ALL
       SELECT 'app', order_id, order_date, amount FROM app_orders
       UNION ALL
       SELECT 'shop', order_id, order_date, amount FROM shop_orders) AS all_orders
WHERE  order_date >= '2024-06-01'
ORDER  BY order_date DESC, order_id;
```
1. `'web' AS source` is a fixed text. Every row of that query gets it.
2. `UNION ALL` puts the three lists together.
3. The outer query keeps the orders since June and sorts them.
why: The date is written once, so it can't be different in the three parts by mistake. The name of the column, `source`, is needed only in the first query.
way: Filter in each part
Write the filter into each query.
```sql
SELECT 'web' AS source, order_id, order_date, amount
FROM   web_orders  WHERE order_date >= '2024-06-01'
UNION ALL
SELECT 'app', order_id, order_date, amount
FROM   app_orders  WHERE order_date >= '2024-06-01'
UNION ALL
SELECT 'shop', order_id, order_date, amount
FROM   shop_orders WHERE order_date >= '2024-06-01'
ORDER  BY order_date DESC, order_id;
```
1. Each query reads only the recent rows of its own table.
2. The results are put together and sorted once.
why: Use this when the tables are very large. Each part can use the index on its own date column.
remember: Add a fixed text as a column to remember where a row came from.

### Reshape Products Data
level: easy
tag: unpivot · UNION ALL
terms: pivot, UNION ALL, NULL
The price of each product in three shops is stored in three columns. Show it as rows instead: product, shop and price. Leave out a shop where the product is not sold (`NULL`).

table products: product_id int pk, store1 int, store2 int, store3 int
0 | 95 | 100 | 105
1 | 70 | NULL | 80
test
products
5 | NULL | NULL | 1
6 | NULL | NULL | NULL
7 | 0 | 2 | NULL
hint: One SELECT for each shop column, then put them together.
way: One SELECT per column
Read the table three times, each time with another price column.
```sql
SELECT product_id, 'store1' AS store, store1 AS price FROM products WHERE store1 IS NOT NULL
UNION ALL
SELECT product_id, 'store2', store2 FROM products WHERE store2 IS NOT NULL
UNION ALL
SELECT product_id, 'store3', store3 FROM products WHERE store3 IS NOT NULL;
```
1. The first query gives the prices in store1: 95 and 70.
2. The second gives 100. Product 1 has `NULL` there, so it is left out.
3. The third gives 105 and 80.
why: This is called **unpivot**. A table with one row per price is easier to work with: you can ask for the lowest price, or add a fourth shop, without changing the table.
remember: Columns into rows: one `SELECT` per column with `UNION ALL`.

### Tennis Grand Slam Winners
level: medium
tag: unpivot, then count
terms: UNION ALL, GROUP BY, derived table
Each row holds the winners of the four big tennis tournaments of one year, as player ids. Show the id and name of each player who won at least once, with the number of titles.

table players: player_id int pk, player_name
1 | Nadia
2 | Fedor
3 | Novak
table championships: year int pk, wimbledon int, fr_open int, us_open int, au_open int
2018 | 1 | 1 | 1 | 1
2019 | 1 | 1 | 2 | 2
2020 | 2 | 1 | 2 | 2
test
players
5 | A
6 | B
championships
2001 | 5 | 6 | 6 | 6
hint: The winners are in four columns. Make one long column of winners, then counting is easy.
way: One list of winners
Turn the four columns into one list. Then count how often each id appears.
```sql
SELECT p.player_id, p.player_name,
       COUNT(*) AS grand_slams
FROM  (SELECT wimbledon AS player_id FROM championships
       UNION ALL
       SELECT fr_open FROM championships
       UNION ALL
       SELECT us_open FROM championships
       UNION ALL
       SELECT au_open FROM championships) AS winners
JOIN   players p ON p.player_id = winners.player_id
GROUP  BY p.player_id, p.player_name;
```
1. `winners` is a list of 12 ids: 3 years with 4 titles each.
2. Join it with `players` to get the names. Novak is not in the list and falls out.
3. Group by player and count: 7 titles for Nadia, 5 for Fedor.
why: `UNION` without `ALL` would keep each id once and every count would be 1.
way: Count in each column
For each player, add four small counts.
```sql
SELECT p.player_id, p.player_name,
       SUM((c.wimbledon = p.player_id) + (c.fr_open = p.player_id)
         + (c.us_open = p.player_id) + (c.au_open = p.player_id)) AS grand_slams
FROM   players p
JOIN   championships c
       ON p.player_id IN (c.wimbledon, c.fr_open, c.us_open, c.au_open)
GROUP  BY p.player_id, p.player_name;
```
1. Pair each player with the years in which they won something.
2. In MySQL a test is worth 1 if true and 0 if false, so the four tests add up to the titles of that year.
3. Add up the years.
why: It is short, but adding tests like numbers works only in MySQL and SQLite. In other databases write a `CASE` for each.
remember: The same kind of value in several columns is a sign to unpivot first.

### Football Team Scores
level: medium
tag: LEFT JOIN · CASE · SUM
order: yes
terms: left join, CASE, COALESCE
A win gives 3 points, a draw 1 point and a loss 0. Show each team with its total points. The most points come first, and equal teams are sorted by team id. A team that has not played gets 0.

table teams: team_id int pk, team_name
10 | Lions
20 | Tigers
30 | Bears
40 | Wolves
50 | Hawks
table matches: match_id int pk, host_team int, guest_team int, host_goals int, guest_goals int
1 | 10 | 20 | 3 | 0
2 | 30 | 10 | 2 | 2
3 | 10 | 50 | 5 | 1
4 | 20 | 30 | 1 | 0
5 | 50 | 30 | 1 | 0
test
teams
1 | A
2 | B
3 | C
matches
1 | 1 | 2 | 0 | 2
2 | 2 | 1 | 1 | 1
hint: A match gives points to two teams. Make two lines of it.
way: Two lines per match
List the points of the host and the points of the guest, then add them up for each team.
```sql
WITH points AS (
  SELECT host_team AS team_id,
         CASE WHEN host_goals > guest_goals THEN 3
              WHEN host_goals = guest_goals THEN 1
              ELSE 0 END AS pts
  FROM   matches
  UNION ALL
  SELECT guest_team,
         CASE WHEN guest_goals > host_goals THEN 3
              WHEN guest_goals = host_goals THEN 1
              ELSE 0 END
  FROM   matches
)
SELECT t.team_id, t.team_name,
       COALESCE(SUM(p.pts), 0) AS num_points
FROM   teams t
LEFT   JOIN points p ON p.team_id = t.team_id
GROUP  BY t.team_id, t.team_name
ORDER  BY num_points DESC, t.team_id;
```
1. Match 1 gives the line (10, 3 points) and the line (20, 0 points).
2. Attach the lines to all teams. Wolves have no line.
3. Add up the points. Lions have 3 + 1 + 3 = 7.
4. Sort by points, then by id.
why: `WITH points AS (...)` gives a name to a first step. You can read the second part as if `points` were a real table. This is easier to check than one large query.
remember: A row about two teams becomes two rows about one team.

### Apples vs Oranges
level: easy
tag: pivot · SUM(CASE)
order: yes
terms: conditional aggregation, pivot, GROUP BY
For each day there is one row with the apples sold and one with the oranges sold. Show for each day the number of apples minus the number of oranges, sorted by day.

table sales: sale_date date pk, fruit pk, sold_num int
2024-05-01 | apples | 10
2024-05-01 | oranges | 8
2024-05-02 | apples | 15
2024-05-02 | oranges | 15
2024-05-03 | apples | 20
2024-05-03 | oranges | 0
2024-05-04 | apples | 15
2024-05-04 | oranges | 16
test
sales
2024-02-02 | oranges | 5
2024-02-02 | apples | 1
2024-02-01 | apples | 3
2024-02-01 | oranges | 1
hint: Let apples count as plus and oranges as minus.
way: Plus and minus in one SUM
Count apples as plus and oranges as minus, then add the two rows of each day.
```sql
SELECT sale_date,
       SUM(CASE WHEN fruit = 'apples' THEN sold_num
                ELSE -sold_num END) AS diff
FROM   sales
GROUP  BY sale_date
ORDER  BY sale_date;
```
1. 1 May has the values +10 and -8.
2. The sum of the group is 2.
3. Do the same for each day.
why: This puts two rows into one without a join. The same idea with one `SUM(CASE ...)` per fruit gives a **pivot** with a column for each fruit.
way: Self join
Put the apples row and the oranges row of a day side by side.
```sql
SELECT a.sale_date,
       a.sold_num - o.sold_num AS diff
FROM   sales a
JOIN   sales o ON o.sale_date = a.sale_date
WHERE  a.fruit = 'apples'
  AND  o.fruit = 'oranges'
ORDER  BY a.sale_date;
```
1. `a` is the row with the apples and `o` the row with the oranges.
2. Pair the rows of the same day.
3. Subtract.
why: It is easy to understand, but a day with only one of the two rows would be lost. The first way keeps it.
remember: To compare two rows of a group, use `SUM(CASE ...)` with plus and minus.

### Suggested Pages
level: medium
tag: friends in both directions · UNION
terms: UNION, subquery, DISTINCT
User 1 should get ideas for pages to like. Show the ids of the pages that are liked by friends of user 1 and that user 1 does not like yet. Each friendship is stored once, so user 1 can be in either column. Show each page once.

table friendships: user1_id int pk, user2_id int pk
1 | 2
1 | 3
1 | 4
2 | 3
2 | 4
6 | 1
table likes: user_id int pk, page_id int pk
1 | 88
2 | 23
3 | 24
4 | 56
5 | 11
6 | 33
2 | 77
3 | 77
6 | 88
test
friendships
7 | 1
1 | 8
7 | 9
likes
7 | 1
8 | 2
9 | 3
1 | 2
8 | 1
hint: Who are the friends? Look in both columns.
way: List the friends first
Make a list of all friends, take their pages and remove those that user 1 already likes.
```sql
WITH friends AS (
  SELECT user2_id AS friend_id FROM friendships WHERE user1_id = 1
  UNION
  SELECT user1_id FROM friendships WHERE user2_id = 1
)
SELECT DISTINCT page_id
FROM   likes
WHERE  user_id IN (SELECT friend_id FROM friends)
  AND  page_id NOT IN (SELECT page_id FROM likes WHERE user_id = 1);
```
1. Where user 1 is in the first column, the friend is in the second: 2, 3, 4. Where user 1 is in the second, the friend is in the first: 6.
2. These four like the pages 23, 24, 56, 33, 77 and 88.
3. User 1 already likes 88, so it is removed.
4. Page 77 is liked by two friends. `DISTINCT` shows it once.
why: Looking only at `user1_id = 1` loses friend 6. It is safe to use `NOT IN` here, because `page_id` is part of the primary key and is never `NULL`.
remember: If a pair is stored once, look in both columns and join the two lists with `UNION`.

### Boolean Expression Evaluator
level: medium
tag: CASE · two joins to the same table
terms: self join, CASE, alias
Each expression compares two names, such as `x > y`. The values of the names are in another table. Show every expression with a column `value` that says `true` or `false`.

table variables: name pk, value int
x | 66
y | 77
table expressions: left_operand pk, operator pk, right_operand pk
x | > | y
x | < | y
x | = | y
y | > | x
y | < | x
x | = | x
test
variables
a | 5
b | 5
c | 9
expressions
a | = | b
a | > | b
a | < | c
c | < | a
hint: You need the variables table twice, once for each side.
way: Two joins and a CASE
Look up the left value and the right value. Then test what the sign says.
```sql
SELECT e.left_operand, e.operator, e.right_operand,
       CASE WHEN e.operator = '>' AND l.value > r.value THEN 'true'
            WHEN e.operator = '<' AND l.value < r.value THEN 'true'
            WHEN e.operator = '=' AND l.value = r.value THEN 'true'
            ELSE 'false'
       END AS value
FROM   expressions e
JOIN   variables l ON l.name = e.left_operand
JOIN   variables r ON r.name = e.right_operand;
```
1. `l` is the row of the left name and `r` the row of the right name. For `x > y` they hold 66 and 77.
2. The sign is stored as text, so SQL can't use it directly. `CASE` checks which sign it is and does that comparison.
3. If no line is true, the answer is `false`.
why: The same table is joined twice under two names, because the two sides need two different rows of it.
remember: If a row points twice to the same table, join that table twice.

### Swap Consecutive Seats
level: medium
tag: CASE · MOD
order: yes
terms: CASE, MOD, subquery
The students sit on the seats 1, 2, 3 and so on. Swap each two neighbours: 1 with 2, 3 with 4. If the number of students is odd, the last one stays. Show the seats and names after the swap, sorted by seat.

table seat: id int pk, student
1 | Abbot
2 | Doris
3 | Emer
4 | Green
5 | James
test
seat
1 | A
2 | B
3 | C
4 | D
hint: Do not move the names. Give every student a new seat number.
way: Calculate the new seat number
A student on an odd seat moves one up, a student on an even seat moves one down, and a last odd seat stays.
```sql
SELECT CASE WHEN MOD(id, 2) = 0 THEN id - 1
            WHEN id = (SELECT MAX(id) FROM seat) THEN id
            ELSE id + 1
       END AS id,
       student
FROM   seat
ORDER  BY 1;
```
1. Doris on seat 2 (even) goes to seat 1.
2. Abbot on seat 1 (odd, not the last) goes to seat 2.
3. James on seat 5 is odd and the last one, so James stays.
4. `ORDER BY 1` sorts by the first column of the result, which is the new seat.
why: Numbers are easy to change and names are not, so work on the number. The order of the `WHEN` lines matters: the second line is only reached by odd seats.
way: LEAD and LAG
Keep the seat and fetch the name from the neighbour.
```sql
SELECT id,
       CASE WHEN MOD(id, 2) = 0 THEN LAG(student) OVER (ORDER BY id)
            ELSE COALESCE(LEAD(student) OVER (ORDER BY id), student)
       END AS student
FROM   seat
ORDER  BY id;
```
1. An even seat takes the name from the row before (`LAG`).
2. An odd seat takes the name from the row after (`LEAD`).
3. The last odd seat has no row after it, so `COALESCE` gives its own name.
why: This also works if the ids have holes between them, but then "odd" and "even" would have to come from `ROW_NUMBER`.
remember: To move rows around, calculate a new position.

### Node Classification
level: medium
tag: CASE · tree
terms: CASE, NULL, subquery
A tree is stored as a table: each node has an id and the id of its parent. A node without a parent is the `Root`. A node that has a parent and children is `Inner`. A node with a parent and no children is a `Leaf`. Show the type of each node.

table tree: id int pk, p_id int
1 | NULL
2 | 1
3 | 1
4 | 2
5 | 2
test
tree
9 | NULL
8 | 9
7 | 8
6 | 7
hint: A node has children if its id appears somewhere in the column p_id.
way: CASE from the top down
Check first for the root, then for children. Everything else is a leaf.
```sql
SELECT id,
       CASE WHEN p_id IS NULL THEN 'Root'
            WHEN id IN (SELECT p_id FROM tree) THEN 'Inner'
            ELSE 'Leaf'
       END AS type
FROM   tree;
```
1. Node 1 has no parent, so it is the root.
2. Node 2 has a parent, and 2 appears in `p_id` (for the nodes 4 and 5), so it is inner.
3. The nodes 3, 4 and 5 appear nowhere in `p_id`. They are leaves.
why: `CASE` stops at the first true line. The root also has children, but it never reaches the second line. If you write it the other way round, with `NOT IN`, the `NULL` in `p_id` would spoil the test.
remember: A parent is an id that is used in the parent column.

### System Settings
level: easy
tag: default value with override
order: yes
terms: cross join, left join, COALESCE
An app has a default value for each setting. A user can change a setting, and only these changes are stored. Show for every user the value that is really used for each setting, and a column `changed` with `yes` or `no`. Sort by user id and setting.

table users: user_id int pk, name
1 | Ana
2 | Ben
table settings: setting pk, default_value
language | en
theme | light
table user_settings: user_id int pk, setting pk, value
1 | theme | dark
2 | language | hi
2 | theme | light
test
users
3 | C
settings
a | 1
b | 2
c | 3
user_settings
3 | b | 9
4 | a | 7
hint: Every user with every setting, plus the change if there is one.
way: All pairs, then the change on top
Make all pairs of user and setting with the default value. Attach the user's own value and use it if it exists.
```sql
SELECT u.user_id, s.setting,
       COALESCE(us.value, s.default_value) AS value,
       CASE WHEN us.user_id IS NULL THEN 'no' ELSE 'yes' END AS changed
FROM   users u
CROSS  JOIN settings s
LEFT   JOIN user_settings us ON us.user_id = u.user_id
                            AND us.setting = s.setting
ORDER  BY u.user_id, s.setting;
```
1. Two users and two settings give four pairs.
2. Attach the stored change. Ana has one for the theme, but none for the language.
3. `COALESCE` takes the user's value if there is one, and the default value if not.
4. Ben stored the theme `light`, which is also the default. The row exists, so `changed` is `yes`.
why: Storing only the changes keeps the table small. If the default value changes one day, everyone who never touched the setting gets the new value automatically.
remember: "Own value, or else the default" is `LEFT JOIN` with `COALESCE(own, default)`.

### Top Ratings in Feb 2020
level: medium
tag: two questions, one result
terms: UNION ALL, LIMIT, ORDER BY
Give two answers in one column called `results`. First: the name of the user who rated the most movies. Second: the title of the movie with the best average rating in February 2020. If there is a tie, take the name or title that comes first in the alphabet.

table movies: movie_id int pk, title
1 | Avenue
2 | Frozen Lake
3 | Joking
table users: user_id int pk, name
1 | Daniel
2 | Monica
3 | Maria
4 | James
table ratings: movie_id int pk, user_id int pk, rating int, created_at date
1 | 1 | 3 | 2020-01-12
1 | 2 | 4 | 2020-02-11
1 | 3 | 2 | 2020-02-12
1 | 4 | 1 | 2020-01-01
2 | 1 | 5 | 2020-02-17
2 | 2 | 2 | 2020-02-01
2 | 3 | 2 | 2020-03-01
3 | 1 | 3 | 2020-02-22
3 | 2 | 4 | 2020-02-25
test
movies
1 | Zoo
2 | Zoo
users
1 | Zoo
2 | Bo
ratings
1 | 2 | 1 | 2020-02-01
1 | 1 | 5 | 2020-03-01
2 | 1 | 2 | 2020-02-29
2 | 2 | 1 | 2020-02-28
hint: Solve the two questions one by one, each with LIMIT 1. Then put them together.
way: Two small queries with UNION ALL
Each part counts or averages, sorts, and keeps one row.
```sql
SELECT name AS results
FROM  (SELECT u.name
       FROM   ratings r
       JOIN   users u ON u.user_id = r.user_id
       GROUP  BY u.user_id, u.name
       ORDER  BY COUNT(*) DESC, u.name
       LIMIT  1) AS best_user
UNION ALL
SELECT title
FROM  (SELECT m.title
       FROM   ratings r
       JOIN   movies m ON m.movie_id = r.movie_id
       WHERE  r.created_at >= '2020-02-01'
         AND  r.created_at <  '2020-03-01'
       GROUP  BY m.movie_id, m.title
       ORDER  BY AVG(r.rating) DESC, m.title
       LIMIT  1) AS best_movie;
```
1. Daniel and Monica both rated three movies. Daniel comes first in the alphabet.
2. In February, Frozen Lake has the ratings 5 and 2, an average of 3.5. Joking has 3 and 4, also 3.5. Frozen Lake comes first in the alphabet.
3. `UNION ALL` puts the two answers under each other.
why: Each part needs its own `ORDER BY` and `LIMIT`, so it has to stand in brackets as a derived table. `UNION ALL` matters: a user and a movie could have the same name, and `UNION` would show only one of them.
remember: Two different questions in one result: solve each alone, then `UNION ALL`.
