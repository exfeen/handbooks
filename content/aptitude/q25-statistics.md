title: Statistics

Statistics sums up a list of numbers in a few figures: where its middle is (mean, median, mode) and how spread out it is (range, standard deviation). Each one is a short rule; the questions test whether you pick the right one and know how it reacts when the numbers change.

## Cheat sheet
| Measure | How to find it | Use it when |
| --- | --- | --- |
| Mean | sum ÷ count | the usual "average" |
| Median | the middle value once sorted; with an even count, the average of the two middle ones | a few very big or very small values would pull the mean |
| Mode | the value that comes up most often | the most common size, score or choice |
| Range | largest - smallest | a quick measure of spread |
| Mean from a table | Σfx ÷ Σf | values with frequencies |
| Median from a table | find the middle position with a running total | values with frequencies |
| Variance | the average of the squared gaps from the mean | spread, using every value |
| Standard deviation (SD) | √variance | spread, in the same units as the data |
| Add c to every value | mean, median, mode + c; range, SD unchanged | everyone gets a bonus of 5 marks |
| Multiply every value by k | mean, median, mode, range, SD all × k (variance × k²) | marks are doubled, units changed |
| Rough rule for a table | mean - mode = 3 × (mean - median) | two of the three are given |

> remember Words first: **Data** are the numbers you are looking at; each one is an **observation** or **value**. **Frequency** (f) is how many times a value comes up. **Σ** (the Greek letter sigma) means "add them all up": Σf is the total of the frequencies, and Σfx adds up each value times its frequency. A **deviation** is how far a value is from the mean. **Spread** (or **dispersion**) is how scattered the values are.

## Mean, median, mode and range
Take the marks 2, 4, 4, 5, 7, 9, 11.

- The **mean** shares the total out equally: 42 ÷ 7 = 6.
- The **median** is the middle one when they are in order: there are 7, so the 4th, which is 5. With an even number of values there are two in the middle, and the median is halfway between them.
- The **mode** is the most common value: 4 comes up twice, more than any other.
- The **range** is how wide the list is: 11 - 2 = 9.

In the picture, each dot is a value, the red triangle is the mean, the blue line the median, and the green dots the mode. Always sort the numbers before you look for the median; it is the most common slip.

```sim q25-dots
data=2,4,4,5,7,9,11
```

### What is the mean of 4, 7, 9, 10 and 15?
level: easy
options: 8 | 9 | 10 | 11
answer: b
check: (4 + 7 + 9 + 10 + 15) / 5
sim: q25-dots data=4,7,9,10,15
1. Sum: 4 + 7 + 9 + 10 + 15 = 45.
2. Mean = 45 ÷ 5 = **9**.

### What is the median of 7, 3, 9, 1, 5 and 8?
level: easy
options: 5 | 5.5 | 6 | 7
answer: c
check: (5 + 7) / 2
sim: q25-dots data=7,3,9,1,5,8
1. Sort them: 1, 3, 5, 7, 8, 9.
2. Six values, so two are in the middle: the 3rd and 4th, which are 5 and 7.
3. Median = (5 + 7) ÷ 2 = **6**.
trap: The middle pair of the list as written is 9 and 1, which gives 5. Sort first. 5.5 is the mean.

### What is the mode of 3, 5, 5, 6, 8, 5, 9, 6?
level: easy
options: 5 | 5.5 | 6 | 8
answer: a
check: max([3, 5, 5, 6, 8, 5, 9, 6], key=[3, 5, 5, 6, 8, 5, 9, 6].count)
sim: q25-dots data=3,5,5,6,8,5,9,6
1. Count each value: 5 comes up 3 times, 6 twice, the rest once.
2. Mode = **5**.

### What is the range of 12, 7, 25, 18 and 9?
level: easy
options: 13 | 16 | 18 | 25
answer: c
check: max(12, 7, 25, 18, 9) - min(12, 7, 25, 18, 9)
sim: q25-dots data=12,7,25,18,9
1. Largest 25, smallest 7.
2. Range = 25 - 7 = **18**.
trap: 13 = 25 - 12 uses the first number, not the smallest.

### What is the median of the first ten prime numbers?
level: medium
options: 11 | 12 | 12.9 | 13
answer: b
check: (11 + 13) / 2
1. The first ten primes in order: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29.
2. Ten values: the 5th and 6th are in the middle, 11 and 13.
3. Median = (11 + 13) ÷ 2 = **12**.
trap: 12.9 is the mean (129 ÷ 10), not the median.

## When the mean and the median disagree
The mean uses every value, so one very large value drags it along. The median only cares about the middle, so it stays put. Five salaries of ₹20, 22, 24, 25 and 109 thousand have a mean of ₹40 thousand, more than four of the five people earn. The median, ₹24 thousand, describes a typical person far better. That is why house prices and incomes are usually given as medians.

```sim q25-dots
data=20,22,24,25,109
```

### Five people earn ₹20, ₹22, ₹24, ₹25 and ₹109 thousand a month. By how much does the mean salary exceed the median salary?
level: medium
options: ₹14 thousand | ₹16 thousand | ₹18 thousand | ₹20 thousand
answer: b
check: (20 + 22 + 24 + 25 + 109) / 5 - 24
sim: q25-dots data=20,22,24,25,109
1. Mean = (20 + 22 + 24 + 25 + 109) ÷ 5 = 200 ÷ 5 = 40.
2. The values are already in order, so the median is the 3rd: 24.
3. Mean - median = 40 - 24 = **₹16 thousand**.
why: The one large salary lifts the mean a long way but does not move the median at all.

## Reading a frequency table
A frequency table is a short way to write a long list. "Value 3, frequency 8" means the number 3 appears 8 times.

- **Mean**: multiply each value by its frequency, add them all (Σfx), and divide by how many values there are (Σf).
- **Median**: line all the values up. Add the frequencies as you go (a **running total**, or cumulative frequency) until you pass the middle position.
- **Mode**: the value with the biggest frequency. Not the frequency itself.

Move the sliders to change the table and watch all three.

```sim q25-table
f1=3
f2=5
f3=8
f4=3
f5=1
```

### A survey counts the children in 20 families: 3 families have 1 child, 5 have 2, 8 have 3, 3 have 4 and 1 has 5. What is the mean number of children?
level: medium
options: 2.5 | 2.7 | 3 | 3.2
answer: b
check: (1 * 3 + 2 * 5 + 3 * 8 + 4 * 3 + 5 * 1) / (3 + 5 + 8 + 3 + 1)
sim: q25-table f1=3 f2=5 f3=8 f4=3 f5=1
1. Σfx = 1×3 + 2×5 + 3×8 + 4×3 + 5×1 = 3 + 10 + 24 + 12 + 5 = 54.
2. Σf = 3 + 5 + 8 + 3 + 1 = 20 families.
3. Mean = 54 ÷ 20 = **2.7**.
trap: 3 is the mean of the values 1 to 5. It ignores how often each value comes up.

### For the same 20 families, what is the median number of children?
level: medium
options: 2 | 2.5 | 3 | 3.5
answer: c
check: (sorted([1] * 3 + [2] * 5 + [3] * 8 + [4] * 3 + [5])[9] + sorted([1] * 3 + [2] * 5 + [3] * 8 + [4] * 3 + [5])[10]) / 2
sim: q25-table f1=3 f2=5 f3=8 f4=3 f5=1
1. 20 values, so the median is halfway between the 10th and the 11th.
2. Running totals: up to 1 child, 3 families; up to 2, 8 families; up to 3, 16 families.
3. The 9th to 16th values are all 3, so the 10th and 11th are both 3. Median = **3**.

### For the same 20 families, what is the mode?
level: easy
options: 2 | 3 | 5 | 8
answer: b
check: [1, 2, 3, 4, 5][[3, 5, 8, 3, 1].index(max(3, 5, 8, 3, 1))]
sim: q25-table f1=3 f2=5 f3=8 f4=3 f5=1
1. The biggest frequency is 8, for families with 3 children.
2. Mode = **3**.
trap: 8 is how often the mode comes up, not the mode itself.

### In a frequency table the values 1, 2, 3 and 4 have frequencies 4, k, 6 and 2. The mean is 2.4. What is k?
level: hard
options: 2 | 3 | 4 | 5
answer: b
check: (1 * 4 + 3 * 6 + 4 * 2 - 2.4 * (4 + 6 + 2)) / (2.4 - 2)
sim: q25-table f1=4 f2=3 f3=6 f4=2 f5=0
1. Σfx = 1×4 + 2×k + 3×6 + 4×2 = 30 + 2k. Σf = 4 + k + 6 + 2 = 12 + k.
2. Mean: (30 + 2k) ÷ (12 + k) = 2.4, so 30 + 2k = 28.8 + 2.4k.
3. 1.2 = 0.4k, so k = **3**.
4. Check: Σfx = 36, Σf = 15, and 36 ÷ 15 = 2.4.

## Adding or multiplying every value
Give every student 5 extra marks. Every value moves up by 5, so the whole picture slides along: the mean, the median and the mode all go up by 5. But the gaps between the values do not change, so the range and the standard deviation stay the same.

Now double every mark. The picture stretches: every centre doubles, and so does every gap, so the range and the standard deviation double too. Do both, multiply then add, and each centre follows: new = k × old + c, while the spread is just × k (the adding does nothing to it).

Try the two controls below: watch which numbers move and which stay.

```sim q25-dots
data=20,26,28,34,42
k=2
c=-4
```

### The mean of a set of numbers is 30 and its median is 28. Every number is doubled and then 4 is taken away. What is the new median?
level: medium
options: 24 | 52 | 56 | 60
answer: b
check: 2 * 28 - 4
sim: q25-dots data=20,26,28,34,42 k=2 c=-4
1. Doubling and taking away 4 does not change the order of the numbers, so the middle one stays the middle one.
2. New median = 2 × 28 - 4 = **52**.
trap: 56 = 2 × 30 - 4 is the new mean, not the median.

### The standard deviation of a set of marks is 4. If 10 marks are added to every mark, what is the new standard deviation?
level: medium
options: 4 | 14 | 40 | 0.4
answer: a
check: 4
1. Adding 10 to every mark slides them all along; the gaps between them do not change.
2. Standard deviation measures those gaps, so it stays **4**.

### 10 values have a mean of 20 and a standard deviation of 2. Each value is multiplied by 3 and then 5 is taken away. What are the new mean and standard deviation?
level: hard
options: 55 and 6 | 60 and 6 | 55 and 1 | 55 and 9
answer: a
check: "55 and 6" if (3 * 20 - 5, 3 * 2) == (55, 6) else "no"
1. The mean follows every step: 3 × 20 - 5 = 55.
2. The standard deviation is multiplied by 3 but ignores the taking away: 3 × 2 = 6.
3. So **55 and 6**.
trap: 55 and 1 applies the "- 5" to the standard deviation as well.

## Variance and standard deviation
The range uses only two values. To measure spread with all of them, look at how far each value is from the mean.

Take 2, 4, 6, 8, 10, with mean 6. The gaps from the mean are -4, -2, 0, 2, 4. Their average is useless: the minus and plus gaps always cancel to 0. So square them first: 16, 4, 0, 4, 16. Squares are never negative, and big gaps count extra.

- **Variance** = the average of the squared gaps = (16 + 4 + 0 + 4 + 16) ÷ 5 = 40 ÷ 5 = 8.
- **Standard deviation** = √variance = √8 ≈ 2.83. Taking the square root brings it back to the units of the data (marks, not marks squared).

A standard deviation of 0 means every value is the same. The bigger it is, the more scattered the values. Stretch the values below and watch the squares grow. (Some books divide by n - 1 instead of n for a sample. Aptitude tests use n, as here.)

```sim q25-spread
data=2,4,6,8,10
s=1
```

### What is the variance of 2, 4, 6, 8 and 10?
level: medium
options: 4 | 6 | 8 | 10
answer: c
check: sum((x - 6) ** 2 for x in [2, 4, 6, 8, 10]) / 5
sim: q25-spread data=2,4,6,8,10 s=1
1. Mean = 30 ÷ 5 = 6.
2. Gaps from the mean: -4, -2, 0, 2, 4. Squares: 16, 4, 0, 4, 16.
3. Variance = (16 + 4 + 0 + 4 + 16) ÷ 5 = 40 ÷ 5 = **8**.

### What is the standard deviation of 2, 4, 4, 4, 5, 5, 7 and 9?
level: hard
options: 1.5 | 2 | 2.5 | 4
answer: b
check: math.sqrt(sum((x - 5) ** 2 for x in [2, 4, 4, 4, 5, 5, 7, 9]) / 8)
sim: q25-spread data=2,4,4,4,5,5,7,9 s=1
1. Mean = 40 ÷ 8 = 5.
2. Gaps: -3, -1, -1, -1, 0, 0, 2, 4. Squares: 9, 1, 1, 1, 0, 0, 4, 16.
3. Variance = 32 ÷ 8 = 4.
4. Standard deviation = √4 = **2**.
trap: 4 is the variance. The standard deviation is its square root.

### What is the standard deviation of 7, 7, 7 and 7?
level: easy
options: 0 | 1 | 7 | 49
answer: a
check: math.sqrt(sum((x - 7) ** 2 for x in [7, 7, 7, 7]) / 4)
sim: q25-spread data=7,7,7,7 s=1
1. The mean is 7, and every value is exactly 7.
2. Every gap is 0, so the variance and the standard deviation are **0**.
why: No spread at all. Standard deviation is 0 only when all the values are equal.

## Mean, median and mode together: a rough rule
For a table of values that rises to one peak and leans a little to one side, the three centres sit in a set order, and the mode is about twice as far from the median as the median is from the mean. Written as a rule:

mean - mode = 3 × (mean - median), or the same thing turned round, mode = 3 × median - 2 × mean.

It is only an approximation in real data, but tests use it as if it were exact whenever two of the three are given and the third is asked.

### For a set of data, the mean is 40 and the median is 37. Using the usual rule, what is the mode?
level: medium
options: 31 | 34 | 37 | 43
answer: a
check: 3 * 37 - 2 * 40
1. Mode = 3 × median - 2 × mean.
2. 3 × 37 - 2 × 40 = 111 - 80 = **31**.
trap: 43 swaps the median and the mean in the rule.

### For a set of data, the mode is 18 and the mean is 24. Using the usual rule, what is the median?
level: hard
options: 20 | 21 | 22 | 23
answer: c
check: (2 * 24 + 18) / 3
1. Mean - mode = 3 × (mean - median): 24 - 18 = 3 × (24 - median).
2. 6 = 3 × (24 - median), so 24 - median = 2.
3. Median = **22**.
shortcut: Median = (2 × mean + mode) ÷ 3 = (48 + 18) ÷ 3 = 22.
