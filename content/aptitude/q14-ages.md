title: Problems on Ages

Every person gets one year older every year, so the difference between two people's ages never changes. Write each age as an unknown, turn "x years ago" and "in y years" into plus and minus, and the question becomes one or two simple equations.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Present age | call it x | always start here |
| x years ago | age - x | the question looks back |
| In y years | age + y | the question looks forward |
| The age gap | stays the same for ever | two people's ages are compared at different times |
| Ages in a ratio p : q | p parts and q parts, ages px and qx | "the ratio of their ages is..." |
| Sum and difference | bigger = (sum + diff) ÷ 2 | you know both the sum and the gap |
| A group's average age | sum of ages = average × number of people | averages, people joining or leaving |
| A group after n years | the sum grows by n × the number of people | the same group, later or earlier |

> remember Words first: **Present age** is the age now. **The ratio of ages** compares two ages by division: 3 : 5 means the first is 3 parts when the second is 5 parts of the same size. The **average age** of a group is the sum of their ages ÷ the number of people.

## Now, before and later
Write the present age as a letter, say x. Then:

- "5 years ago" is x - 5.
- "In 8 years" (also "after 8 years" or "8 years hence") is x + 8.
- "Twice as old" means 2 × the other age, at the same moment in time.

The one fact that makes age questions easy: **the gap between two people never changes**. If a father is 30 years older than his son, he is 30 years older at every moment of their lives, because both of them gain one year every year. In the drawing, press play: both bars grow by the same amount, so the red gap keeps its length while the ratio changes.

```sim q14-years
a=40
b=10
years=5
```

> tip Use the gap: When the gap is known and the question says "A is k times as old as B" at some moment, then at that moment the gap is (k - 1) times B's age. One division gives B's age then.

### Ravi is 4 years older than Meena, and their ages add up to 30. How old is Ravi?
level: easy
options: 13 | 15 | 17 | 19
answer: c
check: (30 + 4) / 2
1. Let Meena be x. Then Ravi is x + 4.
2. x + (x + 4) = 30, so 2x = 26 and x = 13.
3. Ravi = 13 + 4 = **17**.
shortcut: The bigger of two numbers = (sum + difference) ÷ 2 = (30 + 4) ÷ 2 = 17.

### A father is 30 years older than his son. In 5 years, the father will be three times as old as the son. How old is the son now?
level: easy
options: 5 | 10 | 12 | 15
answer: b
check: 30 / (3 - 1) - 5
sim: q14-years a=40 b=10 years=5
1. The gap is 30 years, now and in 5 years.
2. In 5 years the father is 3 × the son, so the gap is 3 - 1 = 2 times the son's age then.
3. Son in 5 years = 30 ÷ 2 = 15. So the son now = 15 - 5 = **10**.
trap: 15 is the son's age in 5 years, not now.

### A is 25 years old and B is 15. How old was B when A was twice as old as B?
level: easy
options: 5 | 10 | 15 | 20
answer: b
check: (25 - 15) / (2 - 1)
sim: q14-years a=25 b=15 years=-5
1. The gap is 25 - 15 = 10 years, always.
2. When A is twice B, the gap equals B's age (2 - 1 = 1 times B).
3. So B was **10**, which was 5 years ago (A was 20).

### The ages of a mother and her daughter add up to 50. Five years ago, the mother was 7 times as old as the daughter. How old is the mother now?
level: medium
options: 35 | 40 | 42 | 45
answer: b
check: (50 - 2 * 5) / (7 + 1) * 7 + 5
sim: q14-years a=40 b=10 years=-5
1. Five years ago each of them was 5 years younger, so their ages added up to 50 - 10 = 40.
2. Then the mother was 7 parts and the daughter 1 part: 8 parts = 40, so 1 part = 5.
3. Mother then = 7 × 5 = 35. Mother now = 35 + 5 = **40**.
trap: Taking off 5 only once gives the wrong sum. Two people means 2 × 5 years off the sum.

### A man is three times as old as his son. Ten years ago he was five times as old as his son. How old is the son now?
level: medium
options: 10 | 15 | 20 | 25
answer: c
check: 10 * (5 - 1) / (5 - 3)
sim: q14-years a=60 b=20 years=-10
1. Let the son be x now. The man is 3x, so the gap is 2x.
2. Ten years ago the son was x - 10 and the man 5 times that, so the gap was 4(x - 10).
3. The gap never changes: 2x = 4(x - 10) = 4x - 40, so 2x = 40 and x = **20**.
4. Check: now 60 and 20; ten years ago 50 and 10, and 50 is 5 × 10.

### A's age 3 years ago was one third of what it will be 9 years from now. How old is A now?
level: medium
options: 6 | 9 | 12 | 15
answer: b
check: (3 * 3 + 9) / (3 - 1)
1. Let A be x now. 3 years ago: x - 3. In 9 years: x + 9.
2. x - 3 = (x + 9) ÷ 3, so 3x - 9 = x + 9.
3. 2x = 18, so x = **9**.
4. Check: 3 years ago A was 6; in 9 years A will be 18, and 6 is one third of 18.

## Ages in a ratio
"The ages of A and B are in the ratio 4 : 3" means: cut both ages into parts of the same size; A has 4 parts and B has 3. So A = 4x and B = 3x, where x is the size of one part.

Here is why ratios change over time but the gap does not. Add 6 years to both ages: 4x + 6 and 3x + 6. The ratio is now different (the same 6 is a bigger share of the smaller age), but the gap is still 4x - 3x = x.

To solve "now 4 : 3, in 6 years 11 : 9": write (4x + 6) : (3x + 6) = 11 : 9 and cross-multiply: 9(4x + 6) = 11(3x + 6). That gives 36x + 54 = 33x + 66, so 3x = 12 and x = 4. In the drawing, move "one part" until the ratio after 6 years reads 11 : 9.

```sim q14-parts
p=4
q=3
x=4
n=6
```

### The ages of A and B are in the ratio 3 : 5, and they add up to 48. How old is B?
level: easy
options: 18 | 24 | 30 | 32
answer: c
check: 48 * 5 / (3 + 5)
sim: q14-parts p=3 q=5 x=6 n=0
1. 3 parts + 5 parts = 8 parts = 48 years, so 1 part = 6.
2. B = 5 × 6 = **30**.

### The ages of two brothers are in the ratio 5 : 3, and the elder is 12 years older. How old is the elder?
level: easy
options: 18 | 24 | 30 | 36
answer: c
check: 12 / (5 - 3) * 5
sim: q14-parts p=5 q=3 x=6 n=0
1. The gap is 5 - 3 = 2 parts, and that is 12 years. So 1 part = 6.
2. Elder = 5 × 6 = **30** (the younger is 18).

### The present ages of A and B are in the ratio 4 : 3. In 6 years the ratio will be 11 : 9. How old is A now?
level: medium
options: 12 | 16 | 20 | 24
answer: b
check: 4 * 6 * (11 - 9) / (9 * 4 - 11 * 3)
sim: q14-parts p=4 q=3 x=4 n=6
1. Let the ages be 4x and 3x. In 6 years: 4x + 6 and 3x + 6.
2. (4x + 6) : (3x + 6) = 11 : 9, so 9(4x + 6) = 11(3x + 6).
3. 36x + 54 = 33x + 66, so 3x = 12 and x = 4.
4. A = 4 × 4 = **16**. Check: in 6 years 22 and 18, and 22 : 18 = 11 : 9.

### The present ages of A and B are in the ratio 5 : 7. Eight years ago the ratio was 3 : 5. How old is A now?
level: medium
options: 15 | 20 | 25 | 28
answer: b
check: 5 * 8 * (5 - 3) / (5 * 5 - 3 * 7)
sim: q14-parts p=5 q=7 x=4 n=-8
1. Let the ages be 5x and 7x. Eight years ago: 5x - 8 and 7x - 8.
2. (5x - 8) : (7x - 8) = 3 : 5, so 5(5x - 8) = 3(7x - 8).
3. 25x - 40 = 21x - 24, so 4x = 16 and x = 4.
4. A = 5 × 4 = **20**. Check: eight years ago 12 and 20, and 12 : 20 = 3 : 5.

### The ratio of a father's age to his son's is 7 : 2. After 10 years it will be 9 : 4. How old will the father be then?
level: hard
options: 35 | 40 | 45 | 50
answer: c
check: 7 * 10 * (9 - 4) / (4 * 7 - 9 * 2) + 10
sim: q14-parts p=7 q=2 x=5 n=10
1. Let the ages be 7x and 2x. After 10 years: 7x + 10 and 2x + 10.
2. 4(7x + 10) = 9(2x + 10), so 28x + 40 = 18x + 90.
3. 10x = 50, so x = 5. The father is 35 now.
4. After 10 years he will be 35 + 10 = **45**.
trap: 35 is his age now. Read which moment the question asks about.

## Average ages
An average hides a sum: the sum of the ages = average × the number of people. Work with sums, not averages.

- Someone joins: new sum - old sum = the newcomer's age.
- Time passes: every person gets n years older, so the sum grows by n × (number of people) and the average grows by n.
- A baby is born: the baby was not there before, so do not add years for the baby.

### The average age of 4 friends is 20. When their teacher joins them, the average becomes 24. How old is the teacher?
level: easy
options: 24 | 28 | 36 | 40
answer: d
check: 5 * 24 - 4 * 20
1. Sum of the 4 friends: 4 × 20 = 80.
2. Sum of all 5: 5 × 24 = 120.
3. Teacher = 120 - 80 = **40**.
trap: 28 is 24 + 4, as if only the rise in the average counted.

### A class of 30 students has an average age of 15. When the teacher's age is included, the average goes up by 1. How old is the teacher?
level: medium
options: 16 | 31 | 45 | 46
answer: d
check: 31 * 16 - 30 * 15
1. Students' sum: 30 × 15 = 450.
2. With the teacher: 31 people, average 16, sum 31 × 16 = 496.
3. Teacher = 496 - 450 = **46**.
shortcut: The teacher brings the new average (16) and also lifts each of the 30 students by 1: 16 + 30 = 46.

### Five years ago, when a couple married, their average age was 23. Today the average age of the couple and their child is 20. How old is the child?
level: medium
options: 1 | 3 | 4 | 14
answer: c
check: 3 * 20 - 2 * (23 + 5)
1. Five years ago the couple's sum was 2 × 23 = 46. Each is 5 years older now: 46 + 10 = 56.
2. The family of three has a sum of 3 × 20 = 60.
3. Child = 60 - 56 = **4**.
trap: 14 is 60 - 46, forgetting that the couple got older too.

### Three years ago, the average age of a family of 5 was 17. A baby has been born since then, and today the average age of the family of 6 is still 17. How old is the baby?
level: hard
options: 1 | 2 | 3 | 5
answer: b
check: 6 * 17 - (5 * 17 + 5 * 3)
1. Three years ago the 5 people's sum was 5 × 17 = 85.
2. Each is 3 years older now: 85 + 5 × 3 = 100.
3. Today the 6 people's sum is 6 × 17 = 102.
4. Baby = 102 - 100 = **2**.

## Mixed and tricky
Some questions hide the equation in a sentence. Read slowly, write each moment in time as plus or minus from now, and check the answer at the end against every sentence of the question.

### The product of the ages of two brothers is 192, and one is 4 years older than the other. How old is the younger?
level: easy
options: 8 | 12 | 16 | 24
answer: b
check: [x for x in range(1, 100) if x * (x + 4) == 192][0]
1. Let the younger be x and the elder x + 4: x(x + 4) = 192.
2. Try numbers near the square root of 192 (about 14): 12 × 16 = 192, and 16 - 12 = 4.
3. The younger is **12**.

### Ravi's father was 38 years old when Ravi was born. Ravi's mother was 32 when Ravi's sister, who is 4 years younger than Ravi, was born. What is the difference between the parents' ages?
level: hard
options: 2 | 6 | 10 | 14
answer: c
check: 38 - (32 - 4)
1. The sister was born 4 years after Ravi, when the mother was 32.
2. So when Ravi was born, the mother was 32 - 4 = 28.
3. At that moment the father was 38, so the gap is 38 - 28 = **10** years, and it stays 10.
trap: 6 = 38 - 32 compares the two parents at different moments. A gap only means something at the same moment.

### A says to B: "I am twice as old as you were when I was as old as you are now." Their ages add up to 63. How old is A?
level: hard
options: 27 | 32 | 36 | 42
answer: c
check: 63 * 4 / (4 + 3)
sim: q14-years a=36 b=27 years=-9
1. Let A be a and B be b, with A older. "When I was as old as you are now" was a - b years ago.
2. Then B was b - (a - b) = 2b - a.
3. "I am twice as old as you were then": a = 2(2b - a), so 3a = 4b and a : b = 4 : 3.
4. 7 parts = 63, so 1 part = 9 and A = 4 × 9 = **36**.
5. Check: B is 27. Nine years ago A was 27 (B's age now) and B was 18. Twice 18 is 36. Right.
why: Fix each moment in time first ("now", "a - b years ago"), then write each person's age at that moment.
