title: Averages

An average is the level everyone would be at if the total were shared out equally. Almost every question is solved by turning averages back into totals (total = average × count), adding or taking away, and dividing again.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Average | sum ÷ count | always |
| Total | sum = average × count | the question gives averages and you need to add or take away |
| Add k to every value | the average goes up by k | "each salary rises by ₹500" |
| Multiply every value by k | the average is multiplied by k | "each mark is doubled" |
| Someone joins | new average = (old total + new value) ÷ (count + 1) | a teacher joins a class |
| Someone leaves | new average = (old total - their value) ÷ (count - 1) | a player retires |
| Someone is replaced | average changes by (new - old) ÷ count | a new person takes someone's place |
| Change of average | the difference from the average is shared by everyone | quick working for the three above |
| Consecutive numbers | average = middle number = (first + last) ÷ 2 | 21, 22, 23, 24, 25 |
| First n numbers | average of 1 to n = (n + 1) ÷ 2 | "first 50 natural numbers" |
| Two groups | (n1 × a1 + n2 × a2) ÷ (n1 + n2) | two classes together |
| Overlapping groups | the shared value = sum of the parts - total | "first six and last six of 11 results" |

> remember Words first: The **average** (also called the **mean**) of some numbers is their sum divided by how many there are. **Consecutive** numbers follow one after another with the same gap: 7, 8, 9 or 10, 12, 14. **Natural numbers** are 1, 2, 3, and so on. An **innings** is one turn at batting in cricket; a batsman's average is his total runs divided by his innings.

## The average is a level
Five friends have ₹12, ₹15, ₹9, ₹20 and ₹14. Put all the money on the table: ₹70. Share it equally and each gets 70 ÷ 5 = ₹14. That ₹14 is the average.

Press play below. The bars above the line give their red tops to fill the bars below, and they all end at the same level. That shows two facts at once. First, the average always lies between the smallest and the largest value. Second, the amounts above the average and below it always cancel exactly.

```sim q19-level
data=12,15,9,20,14
```

Turned round, average = sum ÷ count gives **sum = average × count**. This one line solves most questions: whenever you are given an average and need to add or remove something, turn it into a total first.

### What is the average of 12, 15, 9, 20 and 14?
level: easy
options: 13 | 14 | 15 | 16
answer: b
check: (12 + 15 + 9 + 20 + 14) / 5
sim: q19-level data=12,15,9,20,14
1. Sum: 12 + 15 + 9 + 20 + 14 = 70.
2. Average = 70 ÷ 5 = **14**.

### The average of 5 numbers is 20. Four of them are 12, 15, 20 and 25. What is the fifth?
level: easy
options: 18 | 24 | 28 | 32
answer: c
check: 5 * 20 - (12 + 15 + 20 + 25)
1. Total of all five = average × count = 20 × 5 = 100.
2. The four known numbers add up to 12 + 15 + 20 + 25 = 72.
3. The fifth = 100 - 72 = **28**.

### The average of 6 numbers is 15. If 4 is added to each number, what is the new average?
level: easy
options: 15 | 19 | 21 | 39
answer: b
check: (6 * 15 + 6 * 4) / 6
1. The total grows by 4 for each of the 6 numbers: 6 × 4 = 24.
2. New average = (90 + 24) ÷ 6 = 114 ÷ 6 = **19**.
shortcut: Adding the same amount to every value adds that amount to the average. Multiplying every value by k multiplies the average by k.

## Someone joins, leaves or is replaced
A class of 10 has an average of 40 marks, so a total of 400. A new student with 62 joins. The total is 462 for 11 students, and the average is 462 ÷ 11 = 42.

There is a quicker way to see it. Picture all 10 students at the average, 40. The newcomer is 62, which is 22 above it. Those 22 extra marks get shared by all 11 students, so the average rises by 22/11 = 2. The same idea works for someone leaving (the gap they leave is shared by those who stay) and for a swap (the difference between the new and the old person is shared by everyone).

Pick join, leave or replace below and press play to watch the difference spread out.

```sim q19-share
mode=join
n=10
avg=40
x=62
```

### The average age of 30 students is 14 years. When the teacher's age is included, the average becomes 15 years. How old is the teacher?
level: medium
options: 31 | 40 | 45 | 46
answer: c
check: 31 * 15 - 30 * 14
sim: q19-share mode=join n=30 avg=14 x=45
1. Total age of the students: 30 × 14 = 420.
2. Total with the teacher: 31 × 15 = 465.
3. The teacher = 465 - 420 = **45**.
shortcut: The teacher lifts each of the 30 students by 1 year (30 in all) and also has the new average himself (15): 30 + 15 = 45.
trap: 46 = 15 + 31 counts the teacher as lifting himself as well.

### The average of 11 numbers is 36. If the number 56 is removed, what is the average of the rest?
level: medium
options: 32 | 34 | 35 | 36
answer: b
check: (11 * 36 - 56) / 10
sim: q19-share mode=leave n=11 avg=36 x=56
1. Total of all 11: 11 × 36 = 396.
2. Remove 56: 396 - 56 = 340, now 10 numbers.
3. Average = 340 ÷ 10 = **34**.
why: 56 was 20 above the average. Taking it away leaves the other 10 short by 20 in all, so 2 each: 36 - 2 = 34.

### The average weight of 8 people goes up by 2.5 kg when a new person takes the place of one who weighs 65 kg. What does the new person weigh?
level: medium
options: 75 kg | 82.5 kg | 85 kg | 87.5 kg
answer: c
check: 65 + 8 * 2.5
sim: q19-share mode=replace n=8 avg=60 x=85 old=65
1. The average of 8 people rose by 2.5, so the total rose by 8 × 2.5 = 20 kg.
2. The only change is the swap, so the new person is 20 kg heavier than the one who left.
3. New person = 65 + 20 = **85 kg**.
why: You never need the average itself. The simulation starts at an average of 60, but any starting average gives the same rise.

### The average of 40 marks was worked out as 65. Later it was found that one mark, 83, had been read as 38. What is the correct average?
level: medium
options: 64.875 | 66.125 | 66.5 | 67.25
answer: b
check: 65 + (83 - 38) / 40
1. The total was short by 83 - 38 = 45.
2. Shared over 40 marks, the average was short by 45 ÷ 40 = 1.125.
3. Correct average = 65 + 1.125 = **66.125**.
trap: 64.875 subtracts the error, but the wrong reading was too small, so the true average is higher.

## Consecutive numbers
In a list that goes up by the same step, the values sit evenly around the middle: 21, 22, 23, 24, 25 is 23 - 2, 23 - 1, 23, 23 + 1, 23 + 2. The ups and downs cancel, so the average is the middle number, which is also (first + last) ÷ 2. With an even count there are two middle numbers, and the average is halfway between them.

For the numbers 1 to n this gives (1 + n) ÷ 2. And knowing the average gives you every number: it is the middle, and the others step out from it.

```sim q19-level
data=21,22,23,24,25
```

### The average of 5 consecutive numbers is 23. What is the largest of them?
level: easy
options: 24 | 25 | 26 | 27
answer: b
check: 23 + 2
sim: q19-level data=21,22,23,24,25
1. For consecutive numbers, the average is the middle one: 23.
2. The numbers are 21, 22, 23, 24, 25. The largest is **25**.

### The average of 4 consecutive even numbers is 27. What is the largest of them?
level: medium
options: 28 | 29 | 30 | 32
answer: c
check: 27 + 3
1. 4 numbers: the average 27 is halfway between the two middle ones, 26 and 28.
2. The numbers are 24, 26, 28, 30. The largest is **30**.
trap: 27 is odd, so it cannot be one of the even numbers. That is the clue that it falls between two of them.

### What is the average of the first 50 natural numbers?
level: medium
options: 25 | 25.5 | 26 | 50.5
answer: b
check: sum(range(1, 51)) / 50
1. 1, 2, 3, ..., 50 go up by 1, so the average is (first + last) ÷ 2.
2. (1 + 50) ÷ 2 = **25.5**.
why: 50.5 forgets to halve. The sum is 50 × 25.5 = 1275.

### The average of 7 consecutive odd numbers is 33. What is the smallest of them?
level: medium
options: 25 | 27 | 29 | 31
answer: b
check: 33 - 3 * 2
1. 7 numbers: the 4th one, the middle, is the average, 33.
2. Odd numbers go up in 2s. The smallest is 3 steps below the middle: 33 - 3 × 2 = **27**.
3. Check: 27, 29, 31, 33, 35, 37, 39 add to 231, and 231 ÷ 7 = 33.

## Two groups: a weighted average
Class A has 30 students with an average of 60. Class B has 20 with an average of 70. The average of all 50 is not 65. Turn each into a total: 30 × 60 = 1800 and 20 × 70 = 1400, so 3200 marks for 50 students, an average of 64.

In the picture each class is a block: its width is the number of students and its height the average, so its area is the total. Press play to pour the two blocks to one level. The level lands nearer the wider block, because it has more students.

```sim q19-groups
n1=30
a1=60
n2=20
a2=70
```

### Class A has 30 students with an average of 60 marks, and class B has 20 students with an average of 70. What is the average of the two classes together?
level: easy
options: 63 | 64 | 65 | 66
answer: b
check: (30 * 60 + 20 * 70) / (30 + 20)
sim: q19-groups n1=30 a1=60 n2=20 a2=70
1. Totals: 30 × 60 = 1800 and 20 × 70 = 1400. Together 3200.
2. Students: 30 + 20 = 50.
3. Average = 3200 ÷ 50 = **64**.
trap: 65 is the plain average of 60 and 70. It ignores that class A is bigger.

### In a workshop the average salary of all the workers is ₹8000. The 7 technicians average ₹12000 and the rest average ₹6000. How many workers are there in all?
level: hard
options: 14 | 18 | 21 | 28
answer: c
check: 7 + 7 * (12000 - 8000) / (8000 - 6000)
sim: q19-groups n1=7 a1=12000 n2=14 a2=6000
1. Each technician is ₹4000 above the overall average: 7 × 4000 = ₹28000 above in all.
2. Each of the rest is ₹2000 below. The ups and downs must cancel, so the rest number 28000 ÷ 2000 = 14.
3. Workers in all = 7 + 14 = **21**.
trap: 14 is only the workers who are not technicians.

## Batsmen and their averages
A batsman's average is total runs ÷ innings. A new innings is just someone joining: the new score is one more value. If it is above his average, the average goes up, and the extra is shared over all the innings, the new one included.

```sim q19-share
mode=join
n=16
avg=36
x=87
```

### A batsman scores 87 runs in his 17th innings, and this raises his average by 3. What is his average after the 17th innings?
level: medium
options: 36 | 39 | 42 | 45
answer: b
check: 87 - 16 * 3
sim: q19-share mode=join n=16 avg=36 x=87
1. Let the new average be A. Then the old average was A - 3.
2. The 87 runs must bring himself up to A and also lift each of the 16 old innings by 3: 87 = A + 16 × 3.
3. A = 87 - 48 = **39**.
4. Check: old total 16 × 36 = 576, new total 576 + 87 = 663, and 663 ÷ 17 = 39.
trap: 36 is the average before the 17th innings.

### A cricketer has an average of 24 runs from 9 innings. How many must he score in his 10th innings to raise his average to 26?
level: easy
options: 26 | 42 | 44 | 46
answer: c
check: 10 * 26 - 9 * 24
sim: q19-share mode=join n=9 avg=24 x=44
1. Runs so far: 9 × 24 = 216.
2. Runs needed after 10 innings: 10 × 26 = 260.
3. He needs 260 - 216 = **44**.

## Overlapping groups and ages
When two groups share a member, adding the two group totals counts that member twice. The overall total does not. So the shared value = (sum of the group totals) - (overall total).

Ages move together: in 5 years every person is 5 years older, so a total of n people's ages grows by 5n.

### The average of 11 results is 50. The average of the first six is 49 and the average of the last six is 52. What is the sixth result?
level: hard
options: 48 | 52 | 56 | 60
answer: c
check: 6 * 49 + 6 * 52 - 11 * 50
1. First six: 6 × 49 = 294. Last six: 6 × 52 = 312.
2. The sixth result is in both groups, so 294 + 312 = 606 counts it twice.
3. All eleven: 11 × 50 = 550, counting it once.
4. Sixth result = 606 - 550 = **56**.

### Five years ago the average age of a husband and wife was 23. Today the average age of the husband, the wife and their child is 20. How old is the child?
level: hard
options: 2 | 4 | 6 | 14
answer: b
check: 3 * 20 - (2 * 23 + 2 * 5)
1. Five years ago the couple's total age was 2 × 23 = 46.
2. Each is 5 years older now: 46 + 10 = 56.
3. The family's total today: 3 × 20 = 60.
4. Child = 60 - 56 = **4**.
trap: 14 = 60 - 46 forgets that the couple aged 5 years each.

### The average of A, B and C is 45. The average of A and B is 40, and the average of B and C is 43. What is B?
level: hard
options: 29 | 31 | 33 | 35
answer: b
check: 2 * 40 + 2 * 43 - 3 * 45
1. Totals: A + B + C = 135, A + B = 80, B + C = 86.
2. (A + B) + (B + C) = 166 counts B twice; A + B + C = 135 counts it once.
3. B = 166 - 135 = **31**.
