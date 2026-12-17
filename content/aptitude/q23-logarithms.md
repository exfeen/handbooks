title: Logarithms

A logarithm answers one question: how many times must I multiply by the base to reach this number? Since 2 × 2 × 2 = 8, the log of 8 to base 2 is 3. Every law of logs is a law of powers said the other way round.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Meaning | log_b x = y means bʸ = x | turning a log question into a power question |
| Log of 1 | log_b 1 = 0 | always: b⁰ = 1 |
| Log of the base | log_b b = 1 | always: b¹ = b |
| Product | log (xy) = log x + log y | a log of a product |
| Quotient | log (x/y) = log x - log y | a log of a fraction |
| Power | log (xⁿ) = n log x | a log of a power, or a power to bring down |
| Change of base | log_b x = log x / log b (any one base on top and bottom) | different bases, or a chain like log₂ 3 × log₃ 4 |
| Flip | log_b a = 1 / log_a b | the base and the number swap |
| Common logs | log x with no base means base 10: log 10 = 1, log 100 = 2 | given values like log 2 = 0.3010 |
| Useful values | log 2 = 0.3010, log 3 = 0.4771, log 5 = 1 - log 2 = 0.6990, log 7 = 0.8451 | working with common logs |
| Digits | a number N ≥ 1 has (whole part of log N) + 1 digits | "how many digits does 2¹⁰⁰ have" |
| Allowed values | only positive numbers have logs, and the base is positive and not 1 | checking answers of log equations |

> remember Words first: In bʸ = x, b is the **base**, y is the **exponent** (or power) and x is the result. The **logarithm** (log for short) of x to the base b, written log_b x and read "log of x to the base b", is that exponent y. With a number for the base it is written small and low: log₂ 8 = 3. A **common log** has base 10 and is written just log x. The **whole part** of a number is what is left after you drop everything after the decimal point: the whole part of 30.10 is 30.

## What a logarithm means
Start at 1 and keep multiplying by 2: 2, 4, 8, 16, 32. Reaching 32 took 5 multiplications, so log₂ 32 = 5. That is all a log is: a count of multiplications by the base.

log_b x = y and bʸ = x say the same thing. To find a log, turn it into a power question. log₃ 81: 3 to what power is 81? 3⁴ = 81, so the answer is 4.

Two values follow straight away:

- **log_b 1 = 0**: you reach 1 after no multiplications at all, because b⁰ = 1.
- **log_b b = 1**: one multiplication reaches b.

Numbers below 1 need negative counts: log₂ (1/8) = -3, because 2⁻³ = 1/8. And numbers that are not exact powers have logs between whole numbers: 20 lies between 16 = 2⁴ and 32 = 2⁵, so log₂ 20 is between 4 and 5. Press play to watch the hops.

```sim q23-hops
b=2
x=32
```

> trap No log of 0 or a negative: No power of a positive base is 0 or negative, so log 0 and log (-5) do not exist. Any answer of a log equation that would need one must be thrown away.

### What is log₂ 32?
level: easy
options: 4 | 5 | 6 | 16
answer: b
check: log(32, 2)
sim: q23-hops b=2 x=32
1. log₂ 32 asks: 2 to what power is 32?
2. 2 × 2 × 2 × 2 × 2 = 32, five 2s. So log₂ 32 = **5**.
trap: 16 is 32 ÷ 2: a log counts multiplications, it does not divide.

### What is log₃ (1/81)?
level: easy
options: -4 | -3 | 1/4 | 4
answer: a
check: log(1 / 81, 3)
1. 81 = 3⁴, so 1/81 = 3⁻⁴.
2. So log₃ (1/81) = **-4**.

### If logₓ 64 = 3, what is x?
level: easy
options: 2 | 4 | 8 | 16
answer: b
check: 64 ** (1 / 3)
1. Turn it into a power: x³ = 64.
2. 4 × 4 × 4 = 64, so x = **4**.
trap: 8 solves x² = 64, not x³ = 64.

### What is log₅ 1 + log₇ 7?
level: easy
options: 0 | 1 | 2 | 12
answer: b
check: log(1, 5) + log(7, 7)
1. log₅ 1 = 0, because 5⁰ = 1.
2. log₇ 7 = 1, because 7¹ = 7.
3. 0 + 1 = **1**.

## The laws of logs, and why they work
Each law is a law of powers. Let log x = p and log y = r (base 10, but any base works the same), so x = 10ᵖ and y = 10ʳ.

- **Product**: xy = 10ᵖ × 10ʳ = 10^(p + r). So log (xy) = p + r = log x + log y. Multiplying numbers adds their logs.
- **Quotient**: x/y = 10^(p - r), so log (x/y) = log x - log y.
- **Power**: xⁿ = (10ᵖ)ⁿ = 10^(np), so log (xⁿ) = n log x. The power comes down in front.

On a ruler marked by logs (the picture below), 1, 10, 100 and 1000 are equally spaced, because each is one more multiplication by 10. Put the length for 4 and the length for 25 end to end and you land on 100: lengths add when numbers multiply. That is how slide rules multiplied before calculators.

```sim q23-ruler
x=4
y=25
n=3
law=product
```

> trap Laws that do not exist: log (x + y) is not log x + log y, and log x × log y is not log (xy). The laws only turn products, quotients and powers inside the log into sums, differences and multiples outside.

### What is log 25 + log 4?
level: easy
options: 1 | 2 | 29 | 100
answer: b
check: log10(25) + log10(4)
sim: q23-ruler x=25 y=4 n=2 law=product
1. A sum of logs is the log of the product: log 25 + log 4 = log (25 × 4) = log 100.
2. log 100 = 2, because 10² = 100. The answer is **2**.
trap: 100 is the product, not its log.

### Given log 2 = 0.3010, what is log 5?
level: easy
options: 0.3010 | 0.6020 | 0.6990 | 1.5050
answer: c
check: 1 - 0.3010
sim: q23-ruler x=10 y=2 n=2 law=quotient
1. 5 = 10/2, so log 5 = log 10 - log 2.
2. log 10 = 1, so log 5 = 1 - 0.3010 = **0.6990**.
trap: 1.5050 is 5 × log 2, which would be log 2⁵ = log 32. And 0.6020 is 2 log 2 = log 4.

### Given log 2 = 0.3010, what is log 8?
level: medium
options: 0.0903 | 0.6020 | 0.9030 | 2.4080
answer: c
check: 3 * 0.3010
sim: q23-ruler x=2 y=4 n=3 law=power
1. 8 = 2³, so log 8 = 3 log 2.
2. 3 × 0.3010 = **0.9030**.

### Given log 2 = 0.3010 and log 3 = 0.4771, what is log 12?
level: medium
options: 0.7781 | 0.9030 | 1.0791 | 1.2041
answer: c
check: 2 * 0.3010 + 0.4771
sim: q23-ruler x=4 y=3 n=2 law=product
1. 12 = 2² × 3, so log 12 = 2 log 2 + log 3.
2. = 0.6020 + 0.4771 = **1.0791**.
trap: 0.7781 is log 2 + log 3 = log 6.

### What is log (75/16) - 2 log (5/9) + log (32/243)?
level: hard
options: 0 | log 2 | log 3 | 2 log 2
answer: b
check: Fraction(75, 16) / Fraction(5, 9) ** 2 * Fraction(32, 243) == 2
1. Bring the 2 inside as a power: 2 log (5/9) = log (25/81).
2. Plus logs multiply and minus logs divide: the whole thing is log (75/16 × 81/25 × 32/243).
3. Break into primes: 75 = 3 × 25, 81 = 3⁴, 32 = 2⁵, 243 = 3⁵, 16 = 2⁴.
4. (3 × 25 × 3⁴ × 2⁵)/(2⁴ × 25 × 3⁵) = 3⁵ × 2⁵ /(2⁴ × 3⁵) = 2. The answer is **log 2**.

## Changing the base
Most calculators and tables give only common logs, so you need to move between bases. Say log_b x = y, so bʸ = x. Take the common log of both sides: y log b = log x, so

**log_b x = log x / log b**.

Any base works on the top and the bottom, as long as it is the same one. Two results drop out: log_b a = 1/log_a b, and a chain like log₂ 3 × log₃ 4 collapses, because each top cancels the next bottom.

### What is log₂ 3 × log₃ 4 × log₄ 8?
level: medium
options: 1 | 2 | 3 | 8
answer: c
check: log(3, 2) * log(4, 3) * log(8, 4)
1. Write each in common logs: (log 3/log 2) × (log 4/log 3) × (log 8/log 4).
2. log 3 and log 4 cancel, leaving log 8/log 2 = log₂ 8.
3. 2³ = 8, so the answer is **3**.

### What is log₉ 27?
level: medium
options: 1/3 | 2/3 | 3/2 | 3
answer: c
check: log(27, 9)
1. Write both as powers of 3: 9 = 3², 27 = 3³.
2. log₉ 27 = log 27/log 9 = 3 log 3/(2 log 3) = **3/2**.
3. Check: 9^(3/2) = (√9)³ = 3³ = 27.
trap: 2/3 is log₂₇ 9, the flip.

## Solving log equations
Two moves solve nearly all of them:

1. Use the laws to collect everything into one log on each side, or one log equal to a number.
2. Turn the log into a power: log_b (something) = k means something = bᵏ.

Then **check every answer**: anything that makes the inside of a log zero or negative must be dropped.

To solve an equation with an unknown power, like 2ˣ = 25, do the opposite: take logs of both sides so the power comes down: x log 2 = log 25.

```sim q23-hops
b=2
x=16
```

### Solve log₂ (x + 3) = 4.
level: medium
options: x = 5 | x = 11 | x = 13 | x = 16
answer: c
check: 2 ** 4 - 3
sim: q23-hops b=2 x=16
1. Turn the log into a power: x + 3 = 2⁴ = 16.
2. x = 16 - 3 = **13**.
trap: 5 is 8 - 3, using 2³. Count the power carefully: 2⁴ = 16.

### Solve log x + log (x - 3) = 1.
level: medium
options: x = -2 | x = 2 | x = 5 | x = 10
answer: c
check: [x for x in range(-10, 20) if x > 3 and x * (x - 3) == 10][0]
1. Product law: log (x(x - 3)) = 1, so x(x - 3) = 10¹ = 10.
2. x² - 3x - 10 = 0, which is (x - 5)(x + 2) = 0, so x = 5 or x = -2.
3. x = -2 would need log (-2), which does not exist. So **x = 5**.
trap: -2 solves the quadratic but not the log equation. Always check.

### Solve 2 log x = log 4 + log 9.
level: medium
options: x = 6 | x = 13 | x = 18 | x = 36
answer: a
check: sqrt(4 * 9)
1. Left side: 2 log x = log x². Right side: log (4 × 9) = log 36.
2. So x² = 36, and x = 6 or -6.
3. log (-6) does not exist, so **x = 6**.
trap: 36 is x², not x.

### Given log 2 = 0.3010, solve 2ˣ = 25 to two decimal places.
level: hard
options: x = 4.25 | x = 4.64 | x = 5.15 | x = 12.5
answer: b
check: 2 * (1 - 0.3010) / 0.3010
1. Take logs of both sides: x log 2 = log 25.
2. log 25 = 2 log 5 = 2 × (1 - 0.3010) = 1.3980.
3. x = 1.3980/0.3010 = **4.64** (to two places). Check: 2⁴ = 16 and 2⁵ = 32, and 25 is between them.

## How many digits a big power has
A number with 1 digit is from 1 up to 9.99..., so its log is from 0 up to just below 1. A number with 2 digits (10 to 99.9...) has a log from 1 up to just below 2. In general, a number with d digits has a log whose whole part is d - 1. So:

**digits of N = (whole part of log N) + 1**.

For 2¹⁰⁰: log 2¹⁰⁰ = 100 × 0.3010 = 30.10. The whole part is 30, so 2¹⁰⁰ has 31 digits: it sits between 10³⁰ (the smallest number with 31 digits) and 10³¹.

The same idea counts zeros after the decimal point. If log N = -15.05, then N = 10^(-15.05) lies between 10⁻¹⁶ and 10⁻¹⁵, so it starts 0.000000000000000..., with 15 zeros after the point before the first digit that is not zero.

```sim q23-digits
b=2
n=100
```

### Given log 2 = 0.3010, how many digits does 2¹⁰⁰ have?
level: medium
options: 30 | 31 | 32 | 100
answer: b
check: len(str(2 ** 100))
sim: q23-digits b=2 n=100
1. log 2¹⁰⁰ = 100 × 0.3010 = 30.10.
2. The whole part is 30, so the number of digits is 30 + 1 = **31**.
trap: 30 forgets the + 1: 10³⁰ itself already has 31 digits (a 1 and thirty zeros).

### Given log 3 = 0.4771, how many digits does 3⁵⁰ have?
level: hard
options: 23 | 24 | 25 | 50
answer: b
check: len(str(3 ** 50))
sim: q23-digits b=3 n=50
1. log 3⁵⁰ = 50 × 0.4771 = 23.855.
2. Whole part 23, so the number of digits is **24**.

### Given log 2 = 0.3010, how many zeros come straight after the decimal point in (1/2)⁵⁰, before the first digit that is not zero?
level: hard
options: 14 | 15 | 16 | 50
answer: b
check: -math.floor(math.log10(2 ** -50)) - 1
1. log (1/2)⁵⁰ = -50 log 2 = -15.05.
2. So the number is 10^(-15.05), between 10⁻¹⁶ and 10⁻¹⁵.
3. 10⁻¹⁵ is 0.000000000000001, with 14 zeros after the point. Our number is smaller, so it has one more: **15** zeros.
4. Check: (1/2)⁵⁰ is about 0.000000000000000888.
