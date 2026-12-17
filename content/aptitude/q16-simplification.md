title: Simplification

Simplification questions test whether you do the steps of a sum in the right order and whether you can spot a short cut. Learn the order once (brackets, then powers and "of", then × and ÷, then + and -), and a few patterns turn long sums into mental arithmetic.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Order of operations | Brackets, Of, Division and Multiplication, Addition and Subtraction (BODMAS) | any sum with mixed signs |
| Same rank | work left to right | 20 - 12 ÷ 4 × 2 |
| "of" | means ×, done before ÷ and × | 48 ÷ 1/4 of 16 |
| Adding fractions | bring them to the same bottom (the LCM) | 3/4 + 5/6 |
| Dividing by a fraction | multiply by it turned upside down | ÷ 3/4 is × 4/3 |
| Decimals | count decimal places; multiply top and bottom by 10s to clear them | 0.25 × 0.04 ÷ 0.005 |
| Approximation | round every number to an easy one, then work | "approximately equal to" |
| Indices | aᵐ × aⁿ = aᵐ⁺ⁿ, aᵐ ÷ aⁿ = aᵐ⁻ⁿ, (aᵐ)ⁿ = aᵐⁿ | powers of the same base |
| Zero and negative powers | a⁰ = 1, a⁻ⁿ = 1/aⁿ | the same |
| Fractional powers | a^(1/n) is the n-th root, a^(m/n) = (n-th root of a)ᵐ | 27^(2/3) |
| Surds | √a × √b = √(ab); rationalise 1/(√a - √b) by multiplying by √a + √b | roots that do not come out whole |
| Perfect square root | last digit picks two choices; compare with the square of the number ending in 5 | √5329 |
| Near a base | (100 + x)(100 + y) = 100(100 + x + y) + xy | 97 × 96, 104 × 108 |
| Ending in 5 | n5² = n(n + 1) followed by 25 | 85² |

> remember Words first: An **operation** is something you do to numbers: add, subtract, multiply, divide. **Simplify** means work a long expression down to one number. A **power** or **index** (plural indices) says how many times a number is multiplied by itself: 2⁵ = 2 × 2 × 2 × 2 × 2, where 2 is the **base**. A **surd** is a root that is not a whole number, like √2. To **rationalise** is to get the root out of the bottom of a fraction. A power that is a fraction is written with ^: 27^(2/3) means 27 to the power 2/3.

## The order of operations, and why it matters
8 + 4 × 3 could be 36 (add first) or 20 (multiply first). A sum must have one answer, so everyone agrees on one order. The usual memory aid is **BODMAS**:

1. **B**rackets first, innermost first.
2. **O**f and powers ("of" means multiply, as in "half of 48").
3. **D**ivision and **M**ultiplication: these have the same rank, so take them from left to right as they come.
4. **A**ddition and **S**ubtraction: same rank, left to right.

Why does × come before +? Because multiplication is a short way of writing repeated adding. 4 × 3 is one quantity, 12, like a word you must read whole before you can use it in a sentence. So 8 + 4 × 3 is 8 + 12 = 20.

The trap is the "same rank" rule: in 20 - 12 ÷ 4 × 2, the ÷ comes first because it is further left: 12 ÷ 4 = 3, then 3 × 2 = 6, then 20 - 6 = 14. "D before M" in the name does not mean every division before every multiplication.

Tap the operation you think must be done next. A wrong tap tells you which rule you broke.

```sim q16-bodmas
e=1
```

### What is 8 + 4 × 3 - 6 ÷ 2?
level: easy
options: 15 | 17 | 18 | 33
answer: b
check: 8 + 4 * 3 - 6 / 2
sim: q16-bodmas e=1
1. No brackets. Do × and ÷ first, from the left: 4 × 3 = 12 and 6 ÷ 2 = 3.
2. Now 8 + 12 - 3. Work from the left: 20 - 3 = **17**.
trap: 15 is what you get working strictly left to right: 8 + 4 = 12, × 3 = 36, - 6 = 30, ÷ 2 = 15.

### What is 20 - 12 ÷ 4 × 2?
level: easy
options: 4 | 14 | 18.5 | 19
answer: b
check: 20 - 12 / 4 * 2
sim: q16-bodmas e=3
1. ÷ and × have the same rank, so go left to right: 12 ÷ 4 = 3 first, then 3 × 2 = 6.
2. 20 - 6 = **14**.
trap: 18.5 does the × first (4 × 2 = 8, 12 ÷ 8 = 1.5), as if "D before M" meant M waits for every D. It does not.

### What is 18 - (3 × (7 - 4) + 2)?
level: medium
options: 5 | 7 | 9 | 13
answer: b
check: 18 - (3 * (7 - 4) + 2)
sim: q16-bodmas e=5
1. Innermost bracket first: 7 - 4 = 3.
2. Inside the outer bracket: 3 × 3 + 2 = 9 + 2 = 11.
3. 18 - 11 = **7**.
trap: 9 forgets that the minus in front applies to the whole bracket: 18 - 9 + 2 is not 18 - (9 + 2).

### What is 48 ÷ 1/4 of 16?
level: medium
options: 3 | 12 | 192 | 3,072
answer: b
check: 48 / (1 / 4 * 16)
1. "Of" comes before division: 1/4 of 16 = 4.
2. 48 ÷ 4 = **12**.
trap: 3,072 reads "of" as an ordinary ×, done after the ÷: 48 ÷ 1/4 = 192, then × 16.

## Fractions and decimals
**Adding fractions**: you can only add pieces of the same size, so first rewrite them over a common bottom (the LCM of the bottoms). 3/4 + 5/6 = 9/12 + 10/12 = 19/12.

**Dividing by a fraction**: how many 3/4s fit into 6? Each whole holds 4/3 of them, so 6 ÷ 3/4 = 6 × 4/3 = 8. Dividing by a fraction is multiplying by it turned upside down.

**Decimals**: multiply the top and the bottom by the same power of 10 to clear the decimal points; the answer does not change. 0.01 ÷ 0.005 = 10 ÷ 5 = 2.

A long product of fractions often **telescopes**: the top of each fraction cancels the bottom of the one before, and only the ends survive.

### What is 3/4 + 5/6 - 7/12?
level: easy
options: 1/2 | 7/12 | 1 | 13/12
answer: c
check: Fraction(3, 4) + Fraction(5, 6) - Fraction(7, 12)
1. The LCM of 4, 6 and 12 is 12.
2. 3/4 = 9/12 and 5/6 = 10/12.
3. 9/12 + 10/12 - 7/12 = 12/12 = **1**.

### What is 0.25 × 0.04 ÷ 0.005?
level: medium
options: 0.02 | 0.2 | 2 | 20
answer: c
check: 0.25 * 0.04 / 0.005
1. 0.25 × 0.04: 25 × 4 = 100, and there are 2 + 2 = 4 decimal places, so 0.0100 = 0.01.
2. 0.01 ÷ 0.005: multiply both by 1000 to get 10 ÷ 5 = **2**.
trap: Losing track of decimal places gives 0.2 or 20. Count them.

### What is (1 - 1/2)(1 - 1/3)(1 - 1/4) ... (1 - 1/20)?
level: hard
options: 1/20 | 1/10 | 1/2 | 19/20
answer: a
check: math.prod([Fraction(k - 1, k) for k in range(2, 21)])
1. Work out each bracket: 1/2, 2/3, 3/4, ..., 19/20.
2. Write the product out: 1/2 × 2/3 × 3/4 × ... × 19/20. Each top cancels the bottom just before it.
3. Only the first top (1) and the last bottom (20) are left: **1/20**.

## Approximation
"Approximately equal to" questions do not want exact working. Round each number to something easy, keeping the size right, and the options are usually far enough apart that the rounding does not matter. Round one number up and another down when you can, so the errors cancel.

### What is 49.87 × 20.11 ÷ 9.94 approximately equal to?
level: medium
options: 50 | 100 | 150 | 200
answer: b
check: round(49.87 * 20.11 / 9.94, -1)
1. Round: 49.87 is about 50, 20.11 about 20, 9.94 about 10.
2. 50 × 20 ÷ 10 = **100**. (The exact value is about 100.9.)

## Laws of indices
A power counts equal factors: a⁵ = a × a × a × a × a. Every law is counting.

- **Multiply**: a⁵ × a³ is 5 factors and 3 more in one row, 8 factors: aᵐ × aⁿ = aᵐ⁺ⁿ.
- **Divide**: a⁵ ÷ a³ cancels 3 factors top and bottom, leaving 2: aᵐ ÷ aⁿ = aᵐ⁻ⁿ.
- **Power of a power**: (a⁵)³ is 3 groups of 5 factors: (aᵐ)ⁿ = aᵐⁿ.

The divide law explains the odd-looking ones. a³ ÷ a³ = 1, and the law says a³⁻³ = a⁰, so **a⁰ = 1**. a² ÷ a⁵ leaves 3 factors on the bottom, 1/a³, and the law says a⁻³, so **a⁻ⁿ = 1/aⁿ**. Finally (a^(1/2))² = a¹ = a, so a^(1/2) is the number whose square is a: **a^(1/2) = √a**, and a^(1/3) is the cube root.

```sim q16-indices
m=5
n=3
law=multiply
```

### What is 2⁵ × 2³ ÷ 2⁴?
level: easy
options: 8 | 16 | 32 | 64
answer: b
check: 2 ** 5 * 2 ** 3 / 2 ** 4
sim: q16-indices m=5 n=3 law=multiply
1. Same base, so add and subtract the powers: 5 + 3 - 4 = 4.
2. 2⁴ = **16**.

### What is 27^(2/3)?
level: medium
options: 3 | 6 | 9 | 18
answer: c
check: 27 ** (2 / 3)
1. The 3 on the bottom means the cube root: 27^(1/3) = 3, because 3 × 3 × 3 = 27.
2. The 2 on top means square it: 3² = **9**.
shortcut: Take the root first, then the power: the numbers stay small.

### What is 8^(1/3) + 16^(-1/2) + 7⁰?
level: medium
options: 2 | 3 | 13/4 | 7/2
answer: c
check: 8 ** (1 / 3) + 16 ** (-1 / 2) + 7 ** 0
1. 8^(1/3) is the cube root of 8: 2.
2. 16^(-1/2) = 1/16^(1/2) = 1/4.
3. 7⁰ = 1.
4. Total: 2 + 1/4 + 1 = **13/4**.
trap: 7⁰ is 1, not 0 and not 7.

## Surds
A surd is a root that does not come out whole, like √2 or √3. Two rules handle most questions:

- √a × √b = √(ab), so √12 = √(4 × 3) = 2√3.
- To get a root out of the bottom of a fraction, multiply top and bottom by the same thing with the sign in the middle flipped. Since (√a - √b)(√a + √b) = a - b (a difference of squares), the roots vanish from the bottom.

To compare roots of different orders, like √2 and ∛3, raise them all to a power that clears every root, then compare whole numbers.

### What is 1/(√3 - √2)?
level: hard
options: √3 + √2 | √3 - √2 | 1 | 1/5
answer: a
check: abs(1 / (sqrt(3) - sqrt(2)) - (sqrt(3) + sqrt(2))) < 1e-9
1. Multiply top and bottom by √3 + √2.
2. Bottom: (√3 - √2)(√3 + √2) = 3 - 2 = 1.
3. Top: √3 + √2. So the fraction is **√3 + √2**.

### What is √(12 + √(12 + √(12 + ...))), going on for ever?
level: hard
options: 3 | 4 | 6 | 12
answer: b
check: (1 + sqrt(1 + 4 * 12)) / 2
1. Call the whole thing x. Inside the first root is 12 plus the same endless root again: x = √(12 + x).
2. Square both sides: x² = 12 + x, so x² - x - 12 = 0, which is (x - 4)(x + 3) = 0.
3. A square root is not negative, so x = **4**.
why: When something repeats for ever, it contains a copy of itself. Name it and write that down.

### Which is the largest: √2, ∛3 or the fourth root of 5?
level: hard
options: √2 | ∛3 | the fourth root of 5 | they are equal
answer: c
check: max([(2 ** (1 / 2), "√2"), (3 ** (1 / 3), "∛3"), (5 ** (1 / 4), "the fourth root of 5")])[1]
1. The roots are of order 2, 3 and 4. Their LCM is 12, so raise each to the power 12.
2. (√2)¹² = 2⁶ = 64. (∛3)¹² = 3⁴ = 81. (fourth root of 5)¹² = 5³ = 125.
3. 125 is the largest, so **the fourth root of 5** is the largest.

## Square and cube roots by quick methods
For a perfect square like 5,329, you can find the root without long division:

1. **The last digit.** Squares end in 0, 1, 4, 5, 6 or 9. A square ending in 9 comes from a number ending in 3 or 7 (3² = 9, 7² = 49). So √5329 ends in 3 or 7.
2. **The front.** Cover the last two digits: 53. Since 7² = 49 ≤ 53 < 64 = 8², the root is in the 70s: 73 or 77.
3. **Choose.** 75² = 5,625 (any number ending in 5: 7 × 8 = 56, then 25). 5,329 is below that, so the root is the smaller one: 73.

For a perfect cube the last digit settles it alone, because each last digit of a cube comes from exactly one last digit of the root (2 and 8 swap, 3 and 7 swap, the rest stay). Cover the last three digits to find the tens digit.

```sim q16-root
r=73
kind=square
```

### What is √5329?
level: easy
options: 63 | 67 | 73 | 77
answer: c
check: sqrt(5329)
sim: q16-root r=73 kind=square
1. 5,329 ends in 9, so the root ends in 3 or 7.
2. 53 lies between 49 = 7² and 64 = 8², so the root is in the 70s: 73 or 77.
3. 75² = 5,625 is more than 5,329, so the root is below 75: **73**.

### What is the cube root of 74,088?
level: medium
options: 38 | 42 | 44 | 48
answer: b
check: round(74088 ** (1 / 3))
sim: q16-root r=42 kind=cube
1. The last digit is 8, and only cubes of numbers ending in 2 end in 8 (2³ = 8). So the root ends in 2.
2. Cover the last three digits: 74. 4³ = 64 ≤ 74 < 125 = 5³, so the tens digit is 4.
3. The cube root is **42**.

### What is √0.0016?
level: easy
options: 0.004 | 0.016 | 0.04 | 0.4
answer: c
check: sqrt(0.0016)
1. 0.0016 = 16/10,000.
2. √16 = 4 and √10,000 = 100, so the root is 4/100 = **0.04**.
3. Check: 0.04 × 0.04 = 0.0016.
trap: A square root halves the number of decimal places: 4 places become 2. 0.004 has 3.

## Multiplication shortcuts
**Numbers near 100.** Write 97 = 100 - 3 and 96 = 100 - 4. Multiply out: (100 - 3)(100 - 4) = 100 × 100 - 100 × 3 - 100 × 4 + 3 × 4 = 100 × (100 - 3 - 4) + 12. So "cross subtract" (97 - 4 = 93, or 96 - 3, the same), put two zeros after it, and add the product of the gaps: 9,300 + 12 = 9,312. In the picture the dashed square is 100 × 100; the strips and the corner are the corrections.

**Numbers either side of a round number.** 998 × 1002 = (1000 - 2)(1000 + 2) = 1000² - 2² = 999,996, by a² - b² = (a + b)(a - b).

**Squaring a number ending in 5.** 85² = (80 + 5)² = 6,400 + 800 + 25 = 8 × 9 hundreds + 25. In general, take the digits before the 5, multiply by the next number up, and write 25 after it: 8 × 9 = 72, so 85² = 7,225.

```sim q16-near
a=97
b=96
```

### What is 97 × 96?
level: easy
options: 9,212 | 9,312 | 9,321 | 9,412
answer: b
check: 97 * 96
sim: q16-near a=97 b=96
1. 97 is 3 below 100 and 96 is 4 below.
2. Cross subtract: 97 - 4 = 93, which gives 9,300.
3. Multiply the gaps: 3 × 4 = 12. Answer: 9,300 + 12 = **9,312**.

### What is 104 × 108?
level: easy
options: 11,132 | 11,212 | 11,232 | 11,312
answer: c
check: 104 * 108
sim: q16-near a=104 b=108
1. 104 is 4 above 100 and 108 is 8 above.
2. Cross add: 104 + 8 = 112, which gives 11,200.
3. Multiply the gaps: 4 × 8 = 32. Answer: 11,200 + 32 = **11,232**.

### What is 998 × 1002?
level: medium
options: 998,004 | 999,996 | 999,999 | 1,000,004
answer: b
check: 998 * 1002
1. 998 = 1000 - 2 and 1002 = 1000 + 2.
2. (1000 - 2)(1000 + 2) = 1000² - 2² = 1,000,000 - 4 = **999,996**.

### What is 85²?
level: easy
options: 6,425 | 7,025 | 7,225 | 7,245
answer: c
check: 85 ** 2
1. Take the digits before the 5: 8. Multiply by the next number: 8 × 9 = 72.
2. Write 25 after it: **7,225**.
why: (10n + 5)² = 100n² + 100n + 25 = 100 × n(n + 1) + 25.
