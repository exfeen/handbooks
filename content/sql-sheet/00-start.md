# Start here: tables, queries and words
id: sheet-start
blurb: What a table is, how a query is read, how to practise in this chapter, and the meaning of every word you will meet.

You do not need to know anything before this page. A **database** keeps facts in **tables**. A table looks like a sheet in a spreadsheet: each **column** is one kind of fact, and each **row** is one thing. SQL is the language in which you ask a table a question. The question is called a **query**, and the answer is always another small table.

## Your first query
This query asks for the name and salary of everyone who earns more than 7000. Press **try** on the box to run it, then change the number and run it again.
```sql
SELECT name, salary
FROM   employees
WHERE  salary > 7000
ORDER  BY salary DESC;
```
Read it in this order, not from top to bottom:
1. `FROM employees`: take this table.
2. `WHERE salary > 7000`: look at each row and keep it only if the test is true.
3. `SELECT name, salary`: from the rows that are left, show only these two columns.
4. `ORDER BY salary DESC`: sort the answer, largest first.

## The order in which a query really runs
You write `SELECT` first, but the database does it almost last. Most beginner errors come from not knowing this order.
| Step | Part | What it does |
|---|---|---|
| 1 | `FROM` and `JOIN` | collects the rows, and puts matching rows of two tables side by side |
| 2 | `WHERE` | throws away single rows |
| 3 | `GROUP BY` | puts the rows that are left into groups |
| 4 | `HAVING` | throws away whole groups |
| 5 | `SELECT` | works out the columns to show |
| 6 | `ORDER BY` | sorts the result |
| 7 | `LIMIT` | keeps only the first few rows |
> why Why an alias fails in WHERE: A name you give in `SELECT` does not exist yet when `WHERE` runs, because `WHERE` is step 2 and `SELECT` is step 5. `ORDER BY` comes later, so there the name works.

## NULL means "nobody knows"
An empty cell holds `NULL`. It does not mean 0 and it does not mean empty text. It means there is no value. So the test `manager_id = NULL` is never true, even for an empty cell. Ask with `IS NULL` instead.
```sql
SELECT name, manager_id
FROM   employees
WHERE  manager_id IS NULL;
```
> gotcha The most common NULL mistake: `WHERE dept_id <> 2` also drops the people with no department. The database cannot say that an unknown department is different from 2, so the answer is "unknown", and `WHERE` keeps only "true".

## How to practise here
- Read the problem and look at the **result wanted** under the tables. Work out by hand why each row is in it.
- Press **practice**. The editor opens with those tables already loaded. Write your query and press **Run** to see what it gives.
- Press **Submit** when it looks right. Your query is then also run on a second set of tables that you cannot see, so an answer that only fits the example is caught.
- Stuck? Open the **hint** first, then the solution. Every solution explains the words it uses and goes step by step.
- A passed problem gets a tick, and your SQL is kept in this browser.
> tip Build a query in small steps: Run only the `FROM` part first with `SELECT *`. Then add `WHERE`, run, add `GROUP BY`, run. You see at once which step went wrong.

## The practice shop
All small examples in this chapter use these tables. They are also the tables you get when you open **Run SQL**.
@shop

## Every word, explained
Come back to these tables whenever a word is new. The same explanations appear inside each solution.
@words
