title: Number System

Most number questions are about what a number is made of: its digits, its prime factors and what is left over when you divide it. Learn to look at a number as "groups plus a leftover", and remainders, divisibility and unit digits all become the same idea.

## Cheat sheet
| Rule or fact | Write it as | Use it when |
| --- | --- | --- |
| Division | number = divisor × quotient + remainder | any remainder question |
| Divisible by 2, 5 | last digit is divisible | the number is long and you only need yes or no |
| Divisible by 4, 8 | last two digits (for 4), last three (for 8) are divisible | the same |
| Divisible by 3, 9 | digit sum is divisible | the same, or a digit is missing |
| Divisible by 6 | passes the tests for 2 and for 3 | the same |
| Divisible by 11 | (sum of digits in odd places) - (sum in even places) is 0 or a multiple of 11 | the same |
| Remainder of a sum | add the remainders, then take the remainder again | a sum of big numbers is divided |
| Remainder of a product | multiply the remainders, then take the remainder again | a product or a power is divided |
| Negative remainder | 99 leaves -1 on division by 100, so 99 to an odd power leaves -1, which is 99 | the number is just below a multiple of the divisor |
| Unit digit of a power | unit digits repeat in a cycle of 1, 2 or 4 | "find the last digit of 7 to the power 95" |
| Number of factors | n = pᵃ × qᵇ × ...: (a + 1)(b + 1)... | "how many factors (divisors) does n have" |
| Sum of factors | (1 + p + ... + pᵃ)(1 + q + ... + qᵇ)... | "the sum of all factors of n" |
| Zeros at the end of n! | n÷5 + n÷25 + n÷125 + ... (whole parts only) | "how many zeros does 100! end in" |
| 1 + 2 + ... + n | n(n + 1)/2 | adding counting numbers |
| 1 + 3 + 5 + ... (n odd numbers) | n² | adding odd numbers |
| 1² + 2² + ... + n² | n(n + 1)(2n + 1)/6 | adding squares |
| 1³ + 2³ + ... + n³ | (n(n + 1)/2)² | adding cubes |

> remember Words first: A **digit** is one of 0 to 9; a number is written with digits. A **factor** (or divisor) of a number divides it with nothing left over: 3 is a factor of 12. A **multiple** is the other way round: 12 is a multiple of 3. The **remainder** is what is left after taking out as many whole groups of the divisor as possible. **n!** (n factorial) means 1 × 2 × 3 × ... × n. The **unit digit** is the last digit, the ones place.

## Kinds of numbers
Every kind of number has a short definition. Learn them exactly, because questions test the edges.

- **Natural numbers**: 1, 2, 3, ... (the counting numbers).
- **Whole numbers**: 0, 1, 2, 3, ... (the natural numbers and 0).
- **Integers**: ..., -2, -1, 0, 1, 2, ... (whole numbers and their negatives).
- **Rational numbers**: any number that can be written as p/q, with p and q integers and q not 0. 3, -1/2 and 0.75 (= 3/4) are rational. A decimal that stops, or one that repeats for ever (0.333... = 1/3), is rational.
- **Irrational numbers**: numbers that cannot be written as p/q. Their decimals go on for ever without repeating: √2, √5, π.
- **Even numbers** divide by 2 exactly; **odd numbers** leave 1.
- A **prime number** has exactly two factors: 1 and itself. 2, 3, 5, 7, 11, 13 ... 2 is the only even prime.
- A **composite number** has more than two factors: 4, 6, 8, 9 ... **1 is neither prime nor composite**: it has only one factor.
- Two numbers are **co-prime** when their only common factor is 1, like 8 and 15. Neither has to be prime.

To test whether a number is prime, try dividing it by the primes up to its square root. If none divides it, it is prime. Why only up to the square root? If n = a × b, the two factors cannot both be bigger than √n, because then a × b would be bigger than n. So any factor pair has one member at most √n.

### How many prime numbers are there from 1 to 50?
level: easy
options: 14 | 15 | 16 | 25
answer: b
check: len([n for n in range(2, 51) if all(n % k for k in range(2, n))])
1. Write them out by tens. 1 to 10: 2, 3, 5, 7 (4 primes).
2. 11 to 20: 11, 13, 17, 19 (4). 21 to 30: 23, 29 (2).
3. 31 to 40: 31, 37 (2). 41 to 50: 41, 43, 47 (3).
4. Total: 4 + 4 + 2 + 2 + 3 = **15**.
trap: 1 is not prime, and 2 is. 25 is the count of primes up to 100, worth knowing too.

### Which pair of numbers is co-prime?
level: easy
options: 14 and 21 | 15 and 25 | 16 and 27 | 18 and 33
answer: c
check: [p for p in ((14, 21), (15, 25), (16, 27), (18, 33)) if gcd(*p) == 1] == [(16, 27)]
1. Co-prime means the only common factor is 1.
2. 14 and 21 share 7. 15 and 25 share 5. 18 and 33 share 3.
3. 16 = 2 × 2 × 2 × 2 and 27 = 3 × 3 × 3 share nothing, so **16 and 27** are co-prime.
why: Neither 16 nor 27 is prime, yet they are co-prime. Co-prime is about the pair, not each number.

## Place value and face value
The **face value** of a digit is the digit itself. Its **place value** is the digit times the value of its place: ones, tens, hundreds, thousands and so on. In 586,439 the digit 8 sits in the ten thousands place, so its face value is 8 and its place value is 8 × 10,000 = 80,000.

Writing a number by its places is what makes every rule in this chapter work: 5,346 = 5 × 1000 + 3 × 100 + 4 × 10 + 6.

### In the number 586,439, what is the difference between the place value and the face value of 8?
level: easy
options: 0 | 7,992 | 79,992 | 80,008
answer: c
check: 8 * 10000 - 8
1. 8 is in the ten thousands place: place value 8 × 10,000 = 80,000.
2. The face value is just 8.
3. Difference: 80,000 - 8 = **79,992**.

## Divisibility rules, and why they work
A divisibility rule lets you see whether a number divides exactly without doing the division. Each rule comes from writing the number by its places and asking what each place leaves on division.

- **2 and 5**: 10 is a multiple of 2 and of 5, so 10, 100, 1000 ... all are. Everything except the last digit is already a multiple, so only the last digit decides.
- **4**: 100 = 4 × 25, so everything from the hundreds up is a multiple of 4. Only the last two digits decide.
- **8**: 1000 = 8 × 125, so only the last three digits decide.
- **3 and 9**: 10 = 9 + 1, 100 = 99 + 1, 1000 = 999 + 1. Each place value is a multiple of 9 plus 1. So 5,346 = (5 × 999 + 3 × 99 + 4 × 9) + (5 + 3 + 4 + 6): a multiple of 9 plus the digit sum. The number leaves the same remainder as its digit sum, on division by 9 and by 3.
- **6**: 6 = 2 × 3, and 2 and 3 are co-prime, so a number divides by 6 exactly when it passes both tests.
- **11**: 10 = 11 - 1, 100 = 99 + 1, 1000 = 1001 - 1. The place values are alternately one below and one above a multiple of 11. So add the digits in the odd places from the right (1st, 3rd, ...), subtract the digits in the even places, and if the result is 0 or a multiple of 11, so is the number.

Pick a divisor below. The coloured boxes are the digits the rule looks at; the working checks the rule against a real division.

```sim q02-divide
n=5346
d=9
```

> tip Combine co-prime tests: To test for 12, test for 3 and 4 (co-prime). To test for 72, test for 8 and 9. Do not test for 2 and 6 to get 12: they share the factor 2, and 18 passes both but is not a multiple of 12.

### Which of these numbers is divisible by 11?
level: easy
options: 4,516 | 5,192 | 6,382 | 7,391
answer: b
check: [n for n in (4516, 5192, 6382, 7391) if n % 11 == 0][0]
sim: q02-divide n=5192 d=11
1. For each, take (1st + 3rd digit from the right) - (2nd + 4th).
2. 4,516: (6 + 5) - (1 + 4) = 6. 6,382: (2 + 3) - (8 + 6) = -9. 7,391: (1 + 3) - (9 + 7) = -12. None is a multiple of 11.
3. 5,192: (2 + 1) - (9 + 5) = -11, a multiple of 11, so **5,192** is divisible by 11 (it is 11 × 472).

### Which digit must replace * so that 53*6 is divisible by 9?
level: easy
options: 2 | 4 | 6 | 8
answer: b
check: [x for x in range(10) if (5 + 3 + x + 6) % 9 == 0][0]
sim: q02-divide n=5346 d=9
1. The digit sum must be a multiple of 9: 5 + 3 + * + 6 = 14 + *.
2. The next multiple of 9 after 14 is 18, so * = **4**.
3. Check: 5,346 = 9 × 594.

### What is the smallest digit that can replace * in 4,7*2 so that the number is divisible by 8?
level: medium
options: 1 | 3 | 5 | 9
answer: a
check: min(x for x in range(10) if (4702 + 10 * x) % 8 == 0)
sim: q02-divide n=4712 d=8
1. For 8, only the last three digits matter: 7*2.
2. Try the digits from 0 up: 702 ÷ 8 leaves 6. 712 = 8 × 89, which divides.
3. So the smallest digit is **1**. (Others that work: 5 and 9, giving 752 and 792.)
trap: The 4 in front does not matter at all: 1000 is a multiple of 8.

### What digit must replace x in 9x63 so that the number is divisible by 11?
level: medium
options: 1 | 3 | 5 | 7
answer: a
check: [x for x in range(10) if (9063 + 100 * x) % 11 == 0][0]
sim: q02-divide n=9163 d=11
1. From the right, the odd places hold 3 and x; the even places hold 6 and 9.
2. Difference: (3 + x) - (6 + 9) = x - 12.
3. This must be 0 or a multiple of 11. x is a digit, so x - 12 = -11, which gives x = **1**.
4. Check: 9,163 = 11 × 833.

### The four-digit number A43B is divisible by 72. What is A + B?
level: hard
options: 9 | 10 | 11 | 12
answer: c
check: [A + B for A in range(1, 10) for B in range(10) if (1000 * A + 430 + B) % 72 == 0][0]
sim: q02-divide n=9432 d=8
1. 72 = 8 × 9, and 8 and 9 are co-prime, so the number must pass both tests.
2. For 8, the last three digits 43B must divide by 8. From 430 to 439 only 432 = 8 × 54 works, so B = 2.
3. For 9, the digit sum A + 4 + 3 + 2 = A + 9 must be a multiple of 9, so A is 0 or 9.
4. A four-digit number cannot start with 0, so A = 9. The number is 9,432 = 72 × 131.
5. A + B = 9 + 2 = **11**.
why: Always break a big divisor into co-prime parts that have simple tests.

## Remainders
Dividing 23 by 5 means taking out as many whole groups of 5 as you can: four groups (20) and 3 left over. Write it as 23 = 5 × 4 + 3. The remainder is always smaller than the divisor.

Now the useful part. When you add or multiply numbers, the full groups stay full groups, so **only the remainders matter**:

- **Sum**: 23 + 17 leaves the same remainder on division by 5 as 3 + 2 = 5, which is 0. So 40 divides by 5.
- **Product**: write 23 × 17 as (20 + 3) × (15 + 2). Multiply it out: 20 × 15, 20 × 2 and 3 × 15 each contain a multiple of 5. Only 3 × 2 = 6 does not, and 6 leaves 1. So 23 × 17 = 391 leaves 1.

In the product picture below, the rectangle is a × b. Every part except the red corner has a side that is a whole number of groups, so only the corner decides the remainder.

```sim q02-remainder
a=23
b=17
d=5
op=product
```

A **negative remainder** is a shortcut. 15 is 1 short of 16, so think of it as "-1" on division by 16. Then 15 × 15 leaves (-1) × (-1) = 1, and 15 to any odd power leaves -1, which means 16 - 1 = 15. This is how to handle large powers: find a power that leaves 1 or -1, then everything repeats.

### A number leaves remainder 7 when divided by 12. What remainder does it leave when divided by 4?
level: easy
options: 1 | 2 | 3 | 7
answer: c
check: (12 * 5 + 7) % 4
1. The number is 12k + 7 for some whole number k.
2. 12k is a multiple of 4 (12 = 4 × 3), so it leaves nothing.
3. 7 = 4 + 3 leaves **3**.
trap: 7 cannot be a remainder on division by 4: a remainder is always smaller than the divisor.
why: This works only because 4 is a factor of 12. A remainder on division by 12 tells you nothing about division by 5.

### A number leaves remainder 3 when divided by 5. What remainder does its square leave when divided by 5?
level: easy
options: 1 | 3 | 4 | 9
answer: c
check: (5 * 7 + 3) ** 2 % 5
sim: q02-remainder a=8 b=8 d=5 op=product
1. Square means the number times itself, so multiply the remainders: 3 × 3 = 9.
2. 9 on division by 5 leaves **4**.
3. Check with a real number: 8 leaves 3, and 64 = 5 × 12 + 4.
trap: 9 is not a remainder on division by 5: always take the remainder again.

### What is the remainder when 1,234 × 1,235 × 1,236 is divided by 7?
level: medium
options: 1 | 3 | 5 | 6
answer: b
check: (1234 * 1235 * 1236) % 7
sim: q02-remainder a=1234 b=1235 d=7 op=product
1. 7 × 176 = 1,232, so 1,234 leaves 2, 1,235 leaves 3 and 1,236 leaves 4.
2. Multiply the remainders: 2 × 3 × 4 = 24.
3. 24 = 7 × 3 + 3, so the remainder is **3**.
shortcut: Never multiply the big numbers out. Reduce each one first.

### What is the remainder when 1! + 2! + 3! + ... + 100! is divided by 5?
level: medium
options: 0 | 1 | 3 | 4
answer: c
check: sum([factorial(k) for k in range(1, 101)]) % 5
1. From 5! on, every factorial contains the factor 5, so 5!, 6!, ... 100! all leave 0.
2. Only 1! + 2! + 3! + 4! = 1 + 2 + 6 + 24 = 33 matters.
3. 33 = 5 × 6 + 3, so the remainder is **3**.

### What is the remainder when 15²³ is divided by 16?
level: hard
options: 1 | 7 | 14 | 15
answer: d
check: pow(15, 23, 16)
1. 15 = 16 - 1, so 15 leaves a remainder of -1 on division by 16.
2. 15²³ then leaves (-1)²³ = -1, because an odd number of -1s multiply to -1.
3. A remainder of -1 means 1 short of a multiple of 16, which is a remainder of 16 - 1 = **15**.
trap: 1 is the answer for an even power, like 15²².

### What is the remainder when 2¹⁰⁰ is divided by 7?
level: hard
options: 1 | 2 | 4 | 6
answer: b
check: pow(2, 100, 7)
1. Look for a power of 2 that leaves 1: 2³ = 8 = 7 + 1. So 2³ leaves 1.
2. 2⁹⁹ = (2³)³³ leaves 1³³ = 1.
3. 2¹⁰⁰ = 2⁹⁹ × 2 leaves 1 × 2 = **2**.
why: Once one power leaves 1, the remainders repeat in a cycle: 2, 4, 1, 2, 4, 1, ...

## The unit digit of a power
The unit digit of a product depends only on the unit digits of the numbers you multiply: 27 × 13 ends in 1 because 7 × 3 = 21 ends in 1. So the unit digit of 27⁹⁵ is the unit digit of 7⁹⁵.

Now multiply 7 by itself and watch only the last digit: 7, 49, 343, 2401, 16807 ... The last digits go 7, 9, 3, 1, and then 7 again, because 1 × 7 = 7 starts the same chain over. A cycle of 4. To find the unit digit of 7⁹⁵, divide the power by the cycle length: 95 = 4 × 23 + 3, so 7⁹⁵ ends like 7³, in **3**. A remainder of 0 means the last place of the cycle.

- 2, 3, 7, 8 have a cycle of 4.
- 4 and 9 have a cycle of 2 (odd power: 4 or 9; even power: 6 or 1).
- 0, 1, 5, 6 have a cycle of 1: every power ends in the same digit.

```sim q02-cycle
u=7
n=95
```

### What is the unit digit of 7⁹⁵?
level: easy
options: 1 | 3 | 7 | 9
answer: b
check: pow(7, 95, 10)
sim: q02-cycle u=7 n=95
1. The unit digits of powers of 7 cycle: 7, 9, 3, 1 (length 4).
2. 95 = 4 × 23 + 3, so take the 3rd place in the cycle.
3. The unit digit is **3**.

### What is the unit digit of 2⁴³ × 3²²?
level: medium
options: 2 | 4 | 6 | 8
answer: a
check: pow(2, 43, 10) * pow(3, 22, 10) % 10
sim: q02-cycle u=2 n=43
1. Powers of 2 end in 2, 4, 8, 6. 43 = 4 × 10 + 3, so 2⁴³ ends in 8.
2. Powers of 3 end in 3, 9, 7, 1. 22 = 4 × 5 + 2, so 3²² ends in 9.
3. 8 × 9 = 72, which ends in **2**.

### What is the unit digit of 4¹¹¹ + 6¹¹¹?
level: medium
options: 0 | 2 | 4 | 6
answer: a
check: (pow(4, 111, 10) + pow(6, 111, 10)) % 10
sim: q02-cycle u=4 n=111
1. Powers of 4 end in 4, 6, 4, 6 ... An odd power ends in 4.
2. Every power of 6 ends in 6.
3. 4 + 6 = 10, which ends in **0**.

## How many factors a number has
Break the number into primes: 72 = 2 × 2 × 2 × 3 × 3 = 2³ × 3². Every factor of 72 is built from the same primes, using no more of each than 72 has. So a factor uses 2 to the power 0, 1, 2 or 3 (4 choices) and 3 to the power 0, 1 or 2 (3 choices). Every pair of choices gives a different factor, so 72 has 4 × 3 = **12** factors.

In general, if n = pᵃ × qᵇ × rᶜ, the number of factors is (a + 1)(b + 1)(c + 1). The "+ 1" is the choice of using none of that prime.

The same choices give the sum of the factors. Multiply out (1 + 2 + 4 + 8) × (1 + 3 + 9): each term of the result is one choice from each bracket, which is one factor. So the sum of the factors of 72 is 15 × 13 = 195.

```sim q02-factors
n=72
```

> tip Odd factors and even factors: An odd factor uses no 2 at all, so drop the 2 from the count. The even factors are all the rest.

### How many factors does 360 have?
level: easy
options: 18 | 20 | 24 | 30
answer: c
check: len([k for k in range(1, 361) if 360 % k == 0])
sim: q02-factors n=360
1. 360 = 8 × 45 = 2³ × 3² × 5¹.
2. Number of factors = (3 + 1)(2 + 1)(1 + 1) = 4 × 3 × 2 = **24**.

### What is the sum of all the factors of 72?
level: medium
options: 180 | 195 | 196 | 210
answer: b
check: sum(k for k in range(1, 73) if 72 % k == 0)
sim: q02-factors n=72
1. 72 = 2³ × 3².
2. Sum of factors = (1 + 2 + 4 + 8)(1 + 3 + 9) = 15 × 13 = **195**.
3. Check by listing: 1 + 2 + 3 + 4 + 6 + 8 + 9 + 12 + 18 + 24 + 36 + 72 = 195.

### How many of the factors of 720 are odd?
level: hard
options: 6 | 10 | 24 | 30
answer: a
check: len([k for k in range(1, 721) if 720 % k == 0 and k % 2])
sim: q02-factors n=720
1. 720 = 2⁴ × 3² × 5.
2. An odd factor takes no 2 at all, so it is built only from 3² × 5 = 45.
3. Odd factors = (2 + 1)(1 + 1) = **6**: 1, 3, 5, 9, 15, 45.
trap: 30 is the count of all factors, and 24 the count of even ones.

## Zeros at the end of n!
A zero at the end of a number comes from a factor of 10, and 10 = 2 × 5. In 1 × 2 × 3 × ... × 100 there are far more 2s (every even number gives one) than 5s, so the number of zeros is the number of 5s.

Every multiple of 5 gives one 5: 100 ÷ 5 = 20 of them. But 25, 50, 75 and 100 are 5 × 5 × something, so each gives a second 5: 100 ÷ 25 = 4 more. 100! ends in 20 + 4 = 24 zeros. For bigger n, also add n ÷ 125, n ÷ 625 and so on, keeping only whole parts.

```sim q02-zeros
n=100
```

### How many zeros are there at the end of 100!?
level: easy
options: 20 | 22 | 24 | 25
answer: c
check: 100 // 5 + 100 // 25
sim: q02-zeros n=100
1. Multiples of 5 up to 100: 100 ÷ 5 = 20, each giving one 5.
2. Multiples of 25: 100 ÷ 25 = 4, each giving a second 5.
3. Total 5s = 20 + 4 = **24**, so 24 zeros.
trap: 20 forgets that 25, 50, 75 and 100 each hold two 5s.

### How many zeros are there at the end of 250!?
level: medium
options: 50 | 60 | 62 | 64
answer: c
check: sum(250 // 5 ** k for k in range(1, 5))
sim: q02-zeros n=250
1. 250 ÷ 5 = 50.
2. 250 ÷ 25 = 10.
3. 250 ÷ 125 = 2 (125 and 250 hold three 5s each).
4. 250 ÷ 625 is less than 1, so stop. Total = 50 + 10 + 2 = **62**.

## Adding up counting numbers, squares and cubes
To add 1 + 2 + ... + n, draw it as a staircase of columns 1, 2, ..., n tall. Put a second, upside-down copy on top: together they make a rectangle n wide and n + 1 tall. So two copies hold n(n + 1) squares, and one copy holds **n(n + 1)/2**. 1 + 2 + ... + 100 = 100 × 101 / 2 = 5,050.

The odd numbers 1, 3, 5, ... are L shapes that each turn a square into the next bigger square, so the first n odd numbers add to **n²**. Switch the picture below to "odd" and press play.

```sim q02-sums
n=6
kind=counting
```

Two more to know: 1² + 2² + ... + n² = n(n + 1)(2n + 1)/6, and 1³ + 2³ + ... + n³ = (n(n + 1)/2)², the square of the counting sum.

### What is the sum of all the two-digit numbers?
level: medium
options: 4,850 | 4,905 | 4,950 | 5,050
answer: b
check: sum(range(10, 100))
sim: q02-sums n=12 kind=counting
1. Two-digit numbers run from 10 to 99.
2. 1 + 2 + ... + 99 = 99 × 100 / 2 = 4,950.
3. Take away 1 + 2 + ... + 9 = 45: 4,950 - 45 = **4,905**.
trap: 4,950 forgets to take off the one-digit numbers.

### What is 1² + 2² + 3² + ... + 10²?
level: medium
options: 330 | 385 | 400 | 505
answer: b
check: sum(k * k for k in range(1, 11))
1. Use n(n + 1)(2n + 1)/6 with n = 10.
2. 10 × 11 × 21 / 6 = 2,310 / 6 = **385**.

### What is the sum of the first 20 odd numbers?
level: easy
options: 200 | 380 | 400 | 420
answer: c
check: sum(2 * k - 1 for k in range(1, 21))
sim: q02-sums n=12 kind=odd
1. The first n odd numbers add to n².
2. 20² = **400**. (The 20th odd number is 39, and 1 + 3 + ... + 39 = 400.)
