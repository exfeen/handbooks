# Choose rows and columns
id: sheet-filter
blurb: SELECT, WHERE, AND, OR, NOT, LIKE, IN, NULL and CASE on a single table.

Every query in this part looks at one table, one row at a time. For each row the database asks: is the condition true? If yes, the row stays. Nothing is counted and nothing is joined yet.

## Conditions you will use all the time
| You want | You write |
|---|---|
| equal, not equal | `=` and `<>` |
| a range, ends included | `salary BETWEEN 5000 AND 8000` |
| one of several values | `country IN ('India', 'UK')` |
| text with a pattern | `name LIKE 'A%'` |
| an empty cell | `email IS NULL` |
| both tests true | `a AND b` |
| at least one test true | `a OR b` |

## AND is done before OR
`AND` is done before `OR`, the same way that multiplying is done before adding. Use brackets and nobody has to remember it.
```sql
SELECT name, dept_id, salary
FROM   employees
WHERE  (dept_id = 1 OR dept_id = 2)
  AND  salary > 8000
ORDER  BY name;
```

## CASE: a choice for each row
`CASE` gives a value that depends on a test. It reads from the top and stops at the first `WHEN` that is true.
```sql
SELECT name,
       CASE WHEN salary >= 8000 THEN 'high'
            WHEN salary >= 5500 THEN 'middle'
            ELSE 'low'
       END AS pay_level
FROM   employees
ORDER  BY name;
```

### Big Countries
level: beginner
tag: WHERE · OR
terms: WHERE, condition, AND or OR
A country counts as big if its area is at least 3,000,000 square km, or if at least 25,000,000 people live there. Show the name, population and area of every big country.

table countries: name pk, continent, area int, population int
Brazil | South America | 8515767 | 203000000
Nepal | Asia | 147516 | 30900000
Iceland | Europe | 103000 | 380000
Australia | Oceania | 7692024 | 26000000
Kuwait | Asia | 17818 | 4300000
test
countries
Edge A | Asia | 3000000 | 10
Edge B | Asia | 10 | 25000000
Small | Asia | 2999999 | 24999999
Both | Asia | 4000000 | 90000000
hint: Two tests, and one of them is enough. Which word joins them?
way: One WHERE with OR
Write both tests and join them with `OR`, because a country needs only one of them to be big.
```sql
SELECT name, population, area
FROM   countries
WHERE  area >= 3000000
   OR  population >= 25000000;
```
1. Take every row of `countries`.
2. Test the area. Brazil and Australia pass.
3. Test the population. Nepal fails the area test but passes this one, so it stays too.
4. Show the three columns that were asked for.
why: `OR` is true when at least one side is true. "At least" includes the number itself, so it is `>=` and not `>`.
way: Two queries with UNION
Find the countries that are big by area, find those that are big by population, and put the two lists together.
```sql
SELECT name, population, area
FROM   countries
WHERE  area >= 3000000
UNION
SELECT name, population, area
FROM   countries
WHERE  population >= 25000000;
```
1. The first query gives Brazil and Australia.
2. The second gives Brazil, Nepal and Australia.
3. `UNION` puts them under each other and removes the repeats.
why: The answer is the same. On a very large table each half can use its own index, which can be faster than one `OR`. On a small table the first way is simpler and better.
remember: "Either of these" is `OR`. "At least" is `>=`.

### Employee Salary
level: beginner
tag: WHERE · AND
order: yes
terms: WHERE, AND or OR, ORDER BY
List the names of the employees who earn more than 2000 a month and have worked here for less than 10 months. Sort them by employee id.

table employees: employee_id int pk, name, months int, salary int
12 | Rosa | 15 | 1968
33 | Anil | 1 | 3443
45 | Lena | 17 | 1608
56 | Tomas | 7 | 1345
74 | Bella | 10 | 2500
78 | Omar | 8 | 4372
83 | Kim | 6 | 2017
test
employees
9 | Zed | 9 | 2001
3 | Amy | 0 | 9000
5 | Bo | 10 | 9000
7 | Cy | 2 | 2000
hint: Both tests must be true. The column you sort by does not have to be shown.
way: WHERE with AND
Keep a row only if both tests are true, then sort by the id.
```sql
SELECT name
FROM   employees
WHERE  salary > 2000
  AND  months < 10
ORDER  BY employee_id;
```
1. `salary > 2000` keeps Anil, Bella, Omar and Kim.
2. `months < 10` then removes Bella, who has exactly 10 months.
3. `ORDER BY employee_id` sorts the rest. The id is used but not shown.
why: "More than 2000" leaves out 2000 itself, and "less than 10" leaves out 10. Without `ORDER BY` the database may give the rows in any order, even if it looks sorted today.
remember: You may sort by a column that is not in `SELECT`.

### Odd Non-Boring Movies
level: beginner
tag: WHERE · MOD
order: yes
terms: MOD, AND or OR, ORDER BY
A cinema wants the movies that have an odd id and whose description is not `boring`. Show all columns, best rating first.

table movies: id int pk, title, description, rating decimal(3,1)
1 | River Song | great story | 8.9
2 | Blue Ice | fiction | 8.5
3 | Long Road | boring | 9.1
4 | Star Map | fiction | 8.6
5 | House Card | interesting | 9.2
test
movies
7 | A | boring | 9.9
9 | B | not boring | 5.1
10 | C | fun | 9.0
11 | D | fun | 7.5
hint: What is left when you divide an odd number by 2?
way: Remainder of the division by 2
An odd number leaves 1 when you divide it by 2. `MOD(id, 2)` gives that remainder.
```sql
SELECT id, title, description, rating
FROM   movies
WHERE  MOD(id, 2) = 1
  AND  description <> 'boring'
ORDER  BY rating DESC;
```
1. `MOD(id, 2) = 1` keeps the ids 1, 3 and 5.
2. `description <> 'boring'` removes movie 3.
3. `ORDER BY rating DESC` puts the highest rating on top.
why: `<>` means "not equal" and compares the whole text, so a description such as `not boring` stays. `DESC` means from large to small. Without it the lowest rating would come first.
remember: Odd is `MOD(x, 2) = 1`, even is `MOD(x, 2) = 0`.

### Non-Referred Customers
level: beginner
tag: WHERE · NULL
terms: NULL, WHERE, condition
Each customer may have been brought in by another customer. Show the names of the customers who were not brought in by customer 2. Customers who came by themselves count too.

table customers: id int pk, name, referred_by int
1 | Wim | NULL
2 | Jana | NULL
3 | Alex | 2
4 | Bilal | NULL
5 | Zara | 1
6 | Mark | 2
test
customers
1 | P | 2
2 | Q | NULL
3 | R | 22
4 | S | 1
hint: What is the answer to "is an unknown number different from 2"?
way: Ask about NULL as well
A customer who came alone has `NULL` in `referred_by`. `referred_by <> 2` is not true for `NULL`, so add a second test for it.
```sql
SELECT name
FROM   customers
WHERE  referred_by <> 2
   OR  referred_by IS NULL;
```
1. `referred_by <> 2` is true only for Zara, who has the value 1.
2. `referred_by IS NULL` is true for Wim, Jana and Bilal.
3. `OR` keeps a row if one of the two is true.
why: `NULL` means unknown. Comparing anything with unknown gives unknown, and `WHERE` keeps only rows where the answer is true. If you forget the second test you get only Zara.
way: Replace NULL first
Turn the empty value into a number that is never a customer id, then one test is enough.
```sql
SELECT name
FROM   customers
WHERE  COALESCE(referred_by, 0) <> 2;
```
1. `COALESCE(referred_by, 0)` gives the value itself, or 0 if it is `NULL`.
2. Now there is a real number in every row, so `<> 2` works for all of them.
why: This is shorter, but an index on `referred_by` can't be used any more, because the column is hidden inside a function. Prefer the first way on large tables.
remember: When a column can be empty, `<>` needs `OR column IS NULL`.

### Find Salaries Outside the Expected Range
level: beginner
tag: WHERE · NOT BETWEEN
terms: BETWEEN, WHERE, NULL
The normal salary for this team is from 4000 to 7000, and both numbers are still normal. Show the id, name and salary of everyone outside that range.

table employees: employee_id int pk, name, salary int
1 | Ines | 3900
2 | Raj | 4000
3 | Mia | 5500
4 | Tom | 7000
5 | Lea | 7100
6 | Sol | NULL
test
employees
1 | A | 6999
2 | B | 7001
3 | C | 3999
4 | D | 0
hint: There is one word for "from this to that", and one word that turns a test around.
way: NOT BETWEEN
`BETWEEN` is true for the normal range with both ends. `NOT` turns it around.
```sql
SELECT employee_id, name, salary
FROM   employees
WHERE  salary NOT BETWEEN 4000 AND 7000;
```
1. `BETWEEN 4000 AND 7000` would keep Raj, Mia and Tom.
2. `NOT` keeps the others: Ines with 3900 and Lea with 7100.
3. Sol has no salary, so the test is unknown and the row is left out.
why: Both ends belong to the range, so 4000 and 7000 are normal and must not be shown.
way: Two tests with OR
Too low, or too high.
```sql
SELECT employee_id, name, salary
FROM   employees
WHERE  salary < 4000
   OR  salary > 7000;
```
1. The first test finds salaries that are too low.
2. The second test finds salaries that are too high.
why: It must be `OR`. No number is below 4000 and above 7000 at the same time, so `AND` would give nothing at all.
remember: `NOT BETWEEN a AND b` is the same as `x < a OR x > b`.

### Exceeding Tweet Length
level: beginner
tag: string length
terms: WHERE, condition
A short message may have at most 15 characters. Show the ids of the messages that are too long.

table tweets: tweet_id int pk, content
1 | Let us code
2 | More than fifteen letters here
3 | Exactly 15 char
4 | Sixteen letters!
test
tweets
1 | 123456789012345
2 | 1234567890123456
3 | नमस्ते दुनिया
4 | x
hint: There is a function that counts the characters of a text. Spaces count too.
way: CHAR_LENGTH
Count the characters of the text and compare the number with 15.
```sql
SELECT tweet_id
FROM   tweets
WHERE  CHAR_LENGTH(content) > 15;
```
1. `CHAR_LENGTH(content)` gives a number for each row: 11, 30, 15 and 16.
2. `> 15` keeps message 2 and message 4. A message of exactly 15 is allowed.
why: MySQL also has `LENGTH`, but that counts **bytes**, the units a text takes up on disk. A Hindi letter or an emoji takes 3 or 4 bytes, so `LENGTH` would call a short Hindi message too long. `CHAR_LENGTH` counts what a person sees as characters.
remember: Use `CHAR_LENGTH` for characters and `LENGTH` for bytes.

### Find Records Excluding a Given Set of Values
level: beginner
tag: NOT IN
terms: IN, NULL, WHERE
Show the id, name and city of every customer who does not live in Delhi, Mumbai or Pune. Leave out customers whose city is not known.

table customers: id int pk, name, city
1 | Asha | Delhi
2 | Ben | London
3 | Chitra | Pune
4 | Dan | Leeds
5 | Esha | NULL
6 | Farid | Mumbai
test
customers
1 | A | New Delhi
2 | B | Delhi
3 | C | NULL
4 | D | Goa
hint: You could write three tests with AND. Is there a shorter way for a list?
way: NOT IN
`IN` is true when the value is in the list, so `NOT IN` is true when it is not.
```sql
SELECT id, name, city
FROM   customers
WHERE  city NOT IN ('Delhi', 'Mumbai', 'Pune');
```
1. Compare the city with the three names in the list.
2. Keep the row only if none of them is equal: London and Leeds.
3. Esha has no city. The test is unknown, so the row is not shown, which is what we want here.
why: `NOT IN ('Delhi', 'Mumbai', 'Pune')` means exactly `city <> 'Delhi' AND city <> 'Mumbai' AND city <> 'Pune'`. It is just shorter to write and read.
remember: Never let a `NULL` get into a `NOT IN` list. `x NOT IN (1, NULL)` is never true, so you get no rows at all.

### Filter Records Excluding a Specific Pattern
level: beginner
tag: NOT LIKE
terms: LIKE, WHERE, AND or OR
Show the id and name of every product whose name does not start with `Test` and does not contain the word `sample`.

table products: id int pk, name
1 | Blue pen
2 | Test pen
3 | Lamp (sample)
4 | Latest lamp
5 | Sample box
6 | Wall clock
test
products
1 | A test
2 | Testing
3 | Re-sampled cloth
4 | Cup
hint: % stands for any text, also for no text. Where does it have to go for "starts with", and where for "contains"?
way: NOT LIKE twice
Write one pattern for "starts with Test" and one for "contains sample", and ask that neither of them fits.
```sql
SELECT id, name
FROM   products
WHERE  name NOT LIKE 'Test%'
  AND  name NOT LIKE '%sample%';
```
1. `'Test%'` means Test, then anything. It fits `Test pen`, but not `Latest lamp`.
2. `'%sample%'` means anything, sample, anything. It fits products 3 and 5.
3. `AND` keeps the rows where neither pattern fits.
why: MySQL normally does not look at capital letters when it compares text, so `sample` also finds `Sample`. It must be `AND`: with `OR` a name would stay if it failed only one pattern.
remember: `'x%'` starts with, `'%x'` ends with, `'%x%'` contains.

### Valid Triangle Check
level: beginner
tag: CASE
terms: CASE, AND or OR
Each row holds the lengths of three sticks. Three sticks form a triangle only if any two of them together are longer than the third. Show the three lengths and a column `triangle` with `Yes` or `No`.

table sticks: x int pk, y int pk, z int pk
13 | 15 | 30
10 | 20 | 15
5 | 5 | 10
7 | 7 | 7
test
sticks
1 | 2 | 3
9 | 4 | 4
4 | 9 | 4
4 | 4 | 7
hint: There are three pairs of sticks, so there are three tests.
way: CASE with three tests
Test all three pairs. If every test is true write Yes, if not write No.
```sql
SELECT x, y, z,
       CASE WHEN x + y > z
             AND x + z > y
             AND y + z > x THEN 'Yes'
            ELSE 'No'
       END AS triangle
FROM   sticks;
```
1. For 13, 15, 30: 13 + 15 is 28, which is not longer than 30. The answer is No.
2. For 10, 20, 15 all three sums are longer than the third stick. The answer is Yes.
3. For 5, 5, 10 the sum is exactly 10. The sticks would lie flat on each other, so the answer is No.
why: `CASE` makes a new column without removing any row. All three pairs must be tested, because the long stick can be in any column.
way: IF
MySQL also has `IF(test, value when true, value when false)`, which is shorter when there are only two answers.
```sql
SELECT x, y, z,
       IF(x + y > z AND x + z > y AND y + z > x, 'Yes', 'No') AS triangle
FROM   sticks;
```
1. The first part is the same test as before.
2. The second part is the value when it is true, the third part when it is not.
why: `IF` exists only in MySQL. `CASE` works in every database, so it is the safer habit.
remember: A new column that depends on a test is `CASE`. `WHERE` removes rows, `CASE` only labels them.

### Special Bonus Calculation
level: beginner
tag: CASE · LIKE
order: yes
terms: CASE, MOD, LIKE
An employee gets a bonus equal to the full salary if the employee id is odd and the name does not start with the letter M. Everyone else gets 0. Show the id and the bonus, sorted by id.

table employees: employee_id int pk, name, salary int
2 | Meir | 3000
3 | Michael | 3800
7 | Addilyn | 7400
8 | Juan | 6100
9 | Kannon | 7700
test
employees
1 | Emma | 100
3 | maya | 200
5 | Tim | 300
6 | Ann | 400
hint: Everybody must be in the result, so this is not a job for WHERE.
way: CASE with two tests
Every employee stays in the list. Only the value in the bonus column changes, so use `CASE`.
```sql
SELECT employee_id,
       CASE WHEN MOD(employee_id, 2) = 1
             AND name NOT LIKE 'M%' THEN salary
            ELSE 0
       END AS bonus
FROM   employees
ORDER  BY employee_id;
```
1. Meir has an even id, so the bonus is 0.
2. Michael has an odd id, but the name starts with M, so the bonus is 0.
3. Addilyn passes both tests and gets the full salary.
why: With `WHERE` the people without a bonus would disappear. `ELSE 0` matters too: without it they would get `NULL`.
remember: "Give everyone a value" is `CASE ... ELSE`. "Show only some" is `WHERE`.
