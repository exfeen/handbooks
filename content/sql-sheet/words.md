# The table
table: One sheet of data about one kind of thing, such as `employees`. It has columns and rows.
row: One line of a table: one employee, one order. Also called a **record**.
column: One kind of fact kept for every row, such as `salary`. Also called a **field**.
primary key: The column (or columns) whose value is different in every row, so it names exactly one row. `emp_id` is one.
foreign key: A column that holds the primary key of another table. `employees.dept_id` points at `departments.dept_id`.
NULL: The mark for "no value here". It is not zero and not empty text. Nothing is equal to it, not even another `NULL`, so you test it with `IS NULL`.
query: A question you ask the database. It usually starts with `SELECT`.
schema: The plan of a database: which tables exist, their columns and their types.

# Choosing rows
WHERE: Keeps only the rows for which a condition is true.
condition: A test that is true or false for a row, such as `salary > 5000`. With a `NULL` in it, the answer is "unknown", and `WHERE` drops the row.
AND or OR: `AND` needs both tests to be true. `OR` needs at least one. `AND` is done first, so use brackets when you mix them.
alias: A short or nicer name given with `AS`: `COUNT(*) AS total`, or `employees e`.
DISTINCT: Removes repeated rows from the result, so every row shown is different.
ORDER BY: Sorts the result. `ASC` is small to large (the default), `DESC` is large to small.
LIMIT: Shows only the first few rows. `LIMIT 1 OFFSET 2` skips two rows and shows the third.
LIKE: Compares text with a pattern. `%` stands for any letters (or none) and `_` for exactly one letter.
IN: True when a value is in a list: `dept_id IN (1, 2)`.
BETWEEN: True from the first value to the second, with both ends included.
CASE: An if-then-else inside a query. It checks each `WHEN` from the top and gives the first one that is true.
COALESCE: Gives the first value that is not `NULL`. `COALESCE(bonus, 0)` turns a missing bonus into 0. `IFNULL(a, b)` does the same for two values.
MOD: The remainder after a division. `MOD(7, 2)` is 1, so an odd number gives 1 and an even number gives 0. You can also write `7 % 2`.

# Grouping
aggregate function: A function that turns many rows into one value: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`. All of them skip `NULL`, except `COUNT(*)`.
GROUP BY: Puts rows with the same value into one group and gives one result row per group.
HAVING: Like `WHERE`, but for groups. `WHERE` runs before the grouping, `HAVING` after it.
COUNT DISTINCT: `COUNT(DISTINCT x)` counts different values of `x`, so a value that appears five times counts once.
conditional aggregation: Counting or adding only some rows of a group by putting a test inside the function: `SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END)`.
GROUP_CONCAT: Joins the text of all rows of a group into one string, such as `Pen,Ruler`.

# Joins
join: Puts rows of two tables side by side when they match on a condition, usually foreign key = primary key.
inner join: Keeps only the pairs that match. A row without a partner disappears. Plain `JOIN` means this.
left join: Keeps every row of the left table. Where there is no partner, the columns of the right table are `NULL`.
self join: Joining a table to itself, with two aliases, as if it were two copies. Used to compare one row with another row of the same table.
cross join: Pairs every row of one table with every row of the other. 3 rows and 4 rows give 12.
anti join: Finds rows that have **no** partner in another table: a `LEFT JOIN` followed by `WHERE right_table.id IS NULL`, or `NOT EXISTS`.
full join: Keeps the rows without a partner from both sides. MySQL has no `FULL JOIN`, so we write two queries and put them together with `UNION`.

# Queries inside queries
subquery: A query in brackets inside another query. The inner one runs first and its answer is used by the outer one.
correlated subquery: A subquery that uses a value from the outer row, so in effect it runs again for every outer row.
derived table: A subquery in `FROM`, used as if it were a table. It needs an alias.
EXISTS: True as soon as the subquery finds at least one row. `NOT EXISTS` is true when it finds none.
CTE: A named result written before the main query: `WITH big AS (SELECT ...) SELECT ... FROM big`. Short for common table expression. It lets you solve a problem in small named steps.
recursive CTE: A CTE that reads its own result. It starts from a first set of rows and keeps adding more until nothing new comes. Used for number lists and for "boss of the boss".
UNION: Puts the rows of two queries under each other and removes rows that are repeated.
UNION ALL: The same, but keeps every row, repeats included. It is faster, because nothing has to be compared.
pivot: Turning rows into columns, so that each value gets a column of its own. The reverse, columns into rows, is called **unpivot**.

# Window functions
window function: A function with `OVER (...)`. It looks at a group of rows, as `GROUP BY` does, but keeps every row and adds the answer as a new column.
PARTITION BY: Inside `OVER`, splits the rows into groups. The function starts again in each group.
ROW_NUMBER: Numbers the rows 1, 2, 3 in the order you give. Equal rows still get different numbers.
RANK: Equal rows get the same number, and the next number is skipped: 1, 1, 3.
DENSE_RANK: Equal rows get the same number, and no number is skipped: 1, 1, 2.
LAG and LEAD: `LAG(x)` gives the value of `x` from the row before, `LEAD(x)` from the row after. There is no row before the first one, so that gives `NULL`.
window frame: The part of the window that is used for one row, such as "this row and the 6 before it": `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`.
running total: A sum that grows row by row: `SUM(x) OVER (ORDER BY day)`.
gaps and islands: The name for problems about runs of following values. A run is an **island**, and the holes between runs are **gaps**.

# Dates and numbers
DATEDIFF: The number of days between two dates: `DATEDIFF('2024-03-05', '2024-03-01')` is 4. The later date goes first.
INTERVAL: An amount of time to add or take away: `order_date + INTERVAL 7 DAY`.
DATE_FORMAT: Writes a date the way you ask. `DATE_FORMAT(d, '%Y-%m')` turns `2024-03-05` into `2024-03`.
ROUND: `ROUND(x, 2)` keeps two digits after the point.
