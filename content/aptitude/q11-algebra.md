title: Algebra

Algebra is arithmetic with a box for the number you do not know yet. Write the question as an equation, keep both sides balanced while you peel things away from the unknown, and a handful of identities do the rest.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Balance | do the same to both sides | solving any equation |
| Two equations | add or subtract them so one letter cancels | two unknowns, two facts |
| Quadratic by factors | x² + bx + c = (x + p)(x + q) with p + q = b, pq = c | the numbers are small and whole |
| Quadratic formula | x = (-b ± √(b² - 4ac)) / 2a | any quadratic ax² + bx + c = 0 |
| Sum and product of roots | sum = -b/a, product = c/a | questions about the roots, not the roots themselves |
| Nature of roots | b² - 4ac: positive two roots, zero one repeated root, negative no real roots | "equal roots", "real roots" |
| Square of a sum | (a + b)² = a² + 2ab + b² | a² + b² from a + b and ab |
| Square of a difference | (a - b)² = a² - 2ab + b² | the same with a - b |
| Difference of squares | a² - b² = (a + b)(a - b) | 87² - 13², factorising |
| Cubes | a³ + b³ = (a + b)³ - 3ab(a + b), a³ - b³ = (a - b)³ + 3ab(a - b) | cubes from a + b and ab |
| x + 1/x | x² + 1/x² = (x + 1/x)² - 2, x³ + 1/x³ = (x + 1/x)³ - 3(x + 1/x) | "if x + 1/x = 4, find ..." |
| Inequalities | multiplying or dividing by a negative number flips the sign | solving with < or > |

> remember Words first: A **variable** is a letter that stands for an unknown number. An **expression** is a mix of numbers and letters, like 3x + 5. An **equation** says two expressions are equal: 3x + 5 = 20. To **solve** it is to find the value that makes it true. The **coefficient** of x is the number in front of it (3 in 3x). A **quadratic** has x² as its highest power. Its **roots** are the values of x that make it 0.

## From words to an equation
Most algebra questions arrive in words. Turn them into an equation in three moves:

1. Name the unknown: "let the number be x". Pick the thing the question asks for, or the smallest thing.
2. Write every other quantity in terms of x. "Three consecutive numbers" are x, x + 1, x + 2. "A father 30 years older than his son" is s + 30.
3. Find the sentence that says two things are equal, and write it with "=".

Useful translations: "more than" is +, "less than" is -, "times" or "of" is ×, "is" is =. Careful with order: "5 less than x" is x - 5, not 5 - x.

### A number is doubled and then 7 is added. The result is 31. What is the number?
level: easy
options: 9 | 12 | 19 | 24
answer: b
check: (31 - 7) / 2
sim: q11-balance a=2 b=7 c=31 step=divide
1. Let the number be x. Doubled and 7 added: 2x + 7 = 31.
2. Take 7 from both sides: 2x = 24.
3. Divide both sides by 2: x = **12**.
4. Check: 2 × 12 + 7 = 31.

### The sum of three consecutive numbers is 72. What is the largest of them?
level: easy
options: 23 | 24 | 25 | 26
answer: c
check: (72 - 3) // 3 + 2
1. Let the numbers be x, x + 1 and x + 2.
2. x + (x + 1) + (x + 2) = 72, so 3x + 3 = 72, 3x = 69 and x = 23.
3. The numbers are 23, 24, 25. The largest is **25**.
shortcut: Three consecutive numbers average to the middle one: 72 ÷ 3 = 24 is the middle, so the largest is 25.

### A father is 30 years older than his son. In 5 years he will be three times as old as his son. How old is the son now?
level: medium
options: 5 | 10 | 15 | 20
answer: b
check: [s for s in range(1, 60) if s + 30 + 5 == 3 * (s + 5)][0]
1. Let the son be s now. The father is s + 30.
2. In 5 years: son s + 5, father s + 35.
3. Father = 3 × son: s + 35 = 3(s + 5) = 3s + 15.
4. 35 - 15 = 3s - s, so 20 = 2s and s = **10**.
5. Check: now 10 and 40; in 5 years 15 and 45, and 45 = 3 × 15.
trap: Add the 5 years to both people. Adding it only to the son gives the wrong equation.

## Linear equations in one variable
A **linear** equation has x only to the first power: no x², no 1/x. Picture it as a balance. Both sides weigh the same, and stay level as long as you do the same thing to both sides. So undo what was done to x, in reverse order: if x was multiplied by 3 and then 5 was added, first take 5 away, then divide by 3.

"Moving a term to the other side and changing its sign" is the same thing, said quickly: from 3x + 5 = 20, taking 5 from both sides gives 3x = 20 - 5.

```sim q11-balance
a=3
b=5
c=20
step=start
```

### Solve 5x - 7 = 3x + 9.
level: easy
options: x = 1 | x = 4 | x = 8 | x = 16
answer: c
check: (9 + 7) / (5 - 3)
1. Get the x terms on one side: take 3x from both sides: 2x - 7 = 9.
2. Add 7 to both sides: 2x = 16.
3. Divide by 2: **x = 8**. Check: 5 × 8 - 7 = 33 and 3 × 8 + 9 = 33.

### Solve x/3 + x/4 = 14.
level: medium
options: x = 12 | x = 21 | x = 24 | x = 28
answer: c
check: 14 / (1/3 + 1/4)
1. Clear the fractions: multiply both sides by 12, the LCM of 3 and 4: 4x + 3x = 168.
2. 7x = 168, so **x = 24**.
3. Check: 24/3 + 24/4 = 8 + 6 = 14.

## Two equations, two unknowns
With two unknowns you need two facts. The trick is to add or subtract the equations so one letter disappears. With x + y = 20 and x - y = 6, adding them cancels y: 2x = 26, so x = 13, and then y = 7.

Each equation is a straight line of all the (x, y) pairs that make it true. The pair that makes both true is where the two lines cross.

```sim q11-pair
s=20
d=6
```

> tip Look before you solve: If a question asks for x + y, not x and y, see whether adding the equations gives it straight away.

### If x + y = 20 and x - y = 6, what is x?
level: easy
options: 7 | 12 | 13 | 14
answer: c
check: (20 + 6) / 2
sim: q11-pair s=20 d=6
1. Add the equations: (x + y) + (x - y) = 20 + 6, so 2x = 26.
2. x = **13** (and y = 20 - 13 = 7).

### If 2x + 3y = 13 and 3x + 2y = 12, what is x + y?
level: medium
options: 4 | 5 | 6 | 25
answer: b
check: (13 + 12) / 5
1. Add the two equations: 5x + 5y = 25.
2. Divide by 5: x + y = **5**.
3. (If you want them: subtracting gives x - y = -1, so x = 2 and y = 3.)
trap: 25 is 5(x + y), not x + y.

### 5 pens and 3 notebooks cost 81 rupees. 3 pens and 5 notebooks cost 87 rupees. What does one pen cost?
level: medium
options: 9 rupees | 10 rupees | 12 rupees | 21 rupees
answer: a
check: ((81 + 87) / 8 + (81 - 87) / 2) / 2
1. Let a pen cost p and a notebook n: 5p + 3n = 81 and 3p + 5n = 87.
2. Add them: 8p + 8n = 168, so p + n = 21.
3. Take the second from the first: 2p - 2n = -6, so p - n = -3.
4. Add these two: 2p = 18, so p = **9 rupees** (and a notebook costs 12).
trap: 12 rupees is the notebook. Check which letter the question asks for.

## Quadratic equations
A quadratic has an x² term: ax² + bx + c = 0. There are three ways to solve it.

**By factors.** If x² - 5x + 6 = (x - 2)(x - 3), then the product is 0 only when one bracket is 0: x = 2 or x = 3. To factorise x² + bx + c, find two numbers that multiply to c and add to b. Here -2 and -3 multiply to 6 and add to -5.

**By the formula.** For any quadratic, x = (-b ± √(b² - 4ac)) / 2a. The ± gives the two roots. It comes from completing the square, and it always works, even when the factors are not whole numbers.

**Sum and product of roots.** If the roots are p and q, then ax² + bx + c = a(x - p)(x - q). Multiply out and compare: p + q = -b/a and pq = c/a. Many questions ask for something like p² + q², which you can get from the sum and product without ever finding p and q.

**Nature of the roots.** The part under the square root, b² - 4ac, is the **discriminant**. If it is positive there are two different roots, if zero the two roots are equal, and if negative there are no real roots (you cannot take the square root of a negative number). In the picture, the roots are where the curve crosses the axis.

```sim q11-curve
a=1
b=-5
c=6
```

### What are the roots of x² - 5x + 6 = 0?
level: easy
options: 1 and 6 | 2 and 3 | -2 and -3 | -1 and 6
answer: b
check: sorted([x for x in range(-10, 11) if x * x - 5 * x + 6 == 0]) == [2, 3]
sim: q11-curve a=1 b=-5 c=6
1. Find two numbers that multiply to 6 and add to -5: -2 and -3.
2. So x² - 5x + 6 = (x - 2)(x - 3) = 0.
3. A product is 0 only if a factor is 0: x = 2 or x = 3. The roots are **2 and 3**.
trap: -2 and -3 are the numbers in the brackets, not the roots. x - 2 = 0 gives x = 2.

### Solve 2x² + 5x - 3 = 0.
level: medium
options: 1/2 and -3 | -1/2 and 3 | 3/2 and -1 | 1 and -3/2
answer: a
check: sorted([x for x in (0.5, -3, -0.5, 3, 1.5, -1, 1, -1.5) if 2 * x * x + 5 * x - 3 == 0]) == [-3, 0.5]
sim: q11-curve a=2 b=5 c=-3
1. Use the formula with a = 2, b = 5, c = -3.
2. b² - 4ac = 25 + 24 = 49, and √49 = 7.
3. x = (-5 ± 7) / 4, which gives 2/4 = 1/2 or -12/4 = -3. The roots are **1/2 and -3**.
4. Check: 2 × (1/4) + 5 × (1/2) - 3 = 1/2 + 5/2 - 3 = 0.

### If p and q are the roots of x² - 7x + 10 = 0, what is p² + q²?
level: medium
options: 29 | 39 | 49 | 69
answer: a
check: 7 ** 2 - 2 * 10
sim: q11-curve a=1 b=-7 c=10
1. Sum p + q = -b/a = 7. Product pq = c/a = 10.
2. (p + q)² = p² + 2pq + q², so p² + q² = (p + q)² - 2pq.
3. p² + q² = 49 - 20 = **29**. (The roots are 2 and 5: 4 + 25 = 29.)

### For what positive value of k does x² + kx + 9 = 0 have two equal roots?
level: medium
options: 3 | 6 | 9 | 18
answer: b
check: sqrt(4 * 1 * 9)
sim: q11-curve a=1 b=6 c=9
1. Equal roots means the discriminant is 0: k² - 4 × 1 × 9 = 0.
2. k² = 36, so k = 6 or -6. The positive value is **6**.
3. Check: x² + 6x + 9 = (x + 3)², with the single root -3.

### One root of x² - 9x + k = 0 is twice the other. What is k?
level: hard
options: 9 | 14 | 18 | 20
answer: c
check: (9 / 3) * (2 * 9 / 3)
sim: q11-curve a=1 b=-9 c=18
1. Let the roots be r and 2r.
2. Sum of roots = -b/a = 9, so r + 2r = 9 and r = 3. The roots are 3 and 6.
3. k is the product of the roots: 3 × 6 = **18**.

## Identities: squares and cubes
An identity is true for every value of the letters. The three below are pictures of areas.

- A square of side a + b splits into a square a², a square b² and two a × b strips: **(a + b)² = a² + 2ab + b²**.
- A square of side a - b is a² with two a × b strips taken off. Those strips overlap in a b² corner, which got taken off twice, so add it back once: **(a - b)² = a² - 2ab + b²**.
- Cut a b² corner out of a², slide one piece round, and the rest becomes a rectangle (a + b) by (a - b): **a² - b² = (a + b)(a - b)**.

For cubes: (a + b)³ = a³ + b³ + 3ab(a + b), so a³ + b³ = (a + b)³ - 3ab(a + b). Likewise a³ - b³ = (a - b)³ + 3ab(a - b).

```sim q11-square
a=5
b=3
kind=(a+b)²
```

### If a + b = 10 and ab = 21, what is a² + b²?
level: easy
options: 58 | 79 | 100 | 121
answer: a
check: 10 ** 2 - 2 * 21
sim: q11-square a=7 b=3 kind=(a+b)²
1. (a + b)² = a² + 2ab + b², so a² + b² = (a + b)² - 2ab.
2. a² + b² = 100 - 42 = **58**. (Here a and b are 7 and 3: 49 + 9 = 58.)
trap: 100 forgets the two ab strips.

### What is 87² - 13²?
level: easy
options: 5,700 | 7,400 | 7,569 | 7,600
answer: b
check: 87 ** 2 - 13 ** 2
sim: q11-square a=87 b=13 kind=a²-b²
1. a² - b² = (a + b)(a - b).
2. (87 + 13)(87 - 13) = 100 × 74 = **7,400**.
shortcut: Look for a difference of squares whenever two squares are subtracted: it turns big squaring into an easy product.

### If a + b = 5 and ab = 6, what is a³ + b³?
level: hard
options: 35 | 65 | 90 | 125
answer: a
check: 5 ** 3 - 3 * 6 * 5
1. a³ + b³ = (a + b)³ - 3ab(a + b).
2. = 125 - 3 × 6 × 5 = 125 - 90 = **35**.
3. Check: a and b are 2 and 3, and 8 + 27 = 35.

## x + 1/x questions
A favourite: you are given x + 1/x and asked for x² + 1/x² or x³ + 1/x³. Square or cube the given sum and use the identities, because x × 1/x = 1 makes the middle terms simple.

- (x + 1/x)² = x² + 2 × x × 1/x + 1/x² = x² + 2 + 1/x². So **x² + 1/x² = (x + 1/x)² - 2**.
- (x + 1/x)³ = x³ + 1/x³ + 3 × x × 1/x × (x + 1/x). So **x³ + 1/x³ = (x + 1/x)³ - 3(x + 1/x)**.
- With a minus: x² + 1/x² = (x - 1/x)² + 2.

### If x + 1/x = 4, what is x² + 1/x²?
level: medium
options: 12 | 14 | 16 | 18
answer: b
check: 4 ** 2 - 2
1. Square both sides: x² + 2 + 1/x² = 16.
2. x² + 1/x² = 16 - 2 = **14**.
trap: 16 is (x + 1/x)², which still holds the 2.

### If x + 1/x = 3, what is x³ + 1/x³?
level: hard
options: 18 | 24 | 27 | 36
answer: a
check: 3 ** 3 - 3 * 3
1. Use x³ + 1/x³ = (x + 1/x)³ - 3(x + 1/x).
2. = 27 - 3 × 3 = 27 - 9 = **18**.

## Inequalities
An inequality uses < (less than), > (greater than), ≤ (less than or equal to) or ≥ (greater than or equal to). Solve it like an equation, with one difference: **multiplying or dividing both sides by a negative number flips the sign**. Why: 2 < 5, but -2 > -5. Multiplying by -1 turns the number line round.

The answer is not one number but a range: x > 4 means every number bigger than 4.

### Solve 5 - 2x ≥ 11.
level: easy
options: x ≤ -3 | x ≥ -3 | x ≤ 3 | x ≥ 3
answer: a
check: all([5 - 2 * x >= 11 for x in (-3, -4, -10)]) and not any([5 - 2 * x >= 11 for x in (-2.9, 0, 3)])
1. Take 5 from both sides: -2x ≥ 6.
2. Divide both sides by -2. Dividing by a negative flips the sign: **x ≤ -3**.
3. Check: x = -4 gives 5 + 8 = 13, which is at least 11. x = 0 gives 5, which is not.
trap: x ≥ -3 forgets to flip the sign.

### How many integers x satisfy -2 ≤ 3x + 4 < 13?
level: hard
options: 3 | 4 | 5 | 6
answer: c
check: len([x for x in range(-20, 20) if -2 <= 3 * x + 4 < 13])
1. Take 4 from all three parts: -6 ≤ 3x < 9.
2. Divide all three by 3 (positive, so no flip): -2 ≤ x < 3.
3. The integers are -2, -1, 0, 1, 2: **5** of them.
trap: 6 counts 3, but x < 3 leaves 3 out.
