title: Data Sufficiency

A data sufficiency question asks something and gives two facts, I and II, but it does not want the answer. It wants to know which facts are enough to find the answer, so the whole skill is asking "could this still have more than one answer?" without working the answer out.

## Cheat sheet
| Answer | When to pick it | Use it when |
| --- | --- | --- |
| (a) I alone is enough | I settles the question; II alone does not | check I alone first, then II alone |
| (b) II alone is enough | II settles the question; I alone does not | the same, the other way round |
| (c) Either alone is enough | I settles it, and II settles it too, each one by itself | both single checks say yes |
| (d) Both together are needed | neither settles it alone, but the two together do | both single checks say no |
| (e) Not enough even together | even with both facts, more than one answer is still possible | both single checks say no, and together still no |
| One unknown | one fact that fixes it is enough | "What is x?" |
| Two unknowns | two different facts (two equations) are usually needed | ages of two people, prices of two things |
| Same fact twice | an equation that is another one times a number adds nothing | x + 2y = 10 and 2x + 4y = 20 |
| Yes or no question | a sure "yes" or a sure "no" is enough | "Is n even?", "Is x > y?" |
| x² = number | gives two answers, + and - | the question asks for x, not x² |
| Order facts | "older than", "taller than" say nothing about two people not compared | ranks and comparisons |

> remember Words first: **Sufficient** means enough. A statement is enough when it leaves only **one** possible answer to the question. You never need to work out that answer, only to know that there is exactly one. A **yes or no question** is answered when the facts give a sure yes or a sure no. An **equation** is a statement that two things are equal, like 3x + 5 = 20.

## The five answers
Every data sufficiency question has the same five answers, always in the same order. To choose one, ask at most three questions:

1. Is I alone enough? (Cover II with your hand.)
2. Is II alone enough? (Cover I, and forget what I said.)
3. Only if both answers were no: are I and II together enough?

The pair of answers to questions 1 and 2 picks the letter: yes and no gives (a), no and yes gives (b), yes and yes gives (c). If both were no, question 3 decides between (d) and (e). Try each path below.

> trap Forget I when you test II: The most common mistake is to test II while still remembering what I said. Test each statement on its own, as if the other one did not exist.

```sim l10-flow
one=yes
two=no
both=no
```

### What is the value of x? I: 3x + 5 = 20. II: x² = 25.
level: easy
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: a
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))(list(range(-50, 51)), lambda x: x, lambda x: 3 * x + 5 == 20, lambda x: x * x == 25)
sim: l10-flow one=yes two=no both=no
1. I alone: 3x + 5 = 20 has one answer (x = 5). Enough.
2. II alone: x² = 25 has two answers, x = 5 and x = -5. Not enough.
3. So the answer is **I alone is enough**.
trap: Squares hide a sign. x² = 25 does not fix x.

### What is the value of x + y? I: x - y = 4. II: 2x + 2y = 18.
level: easy
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: b
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(x, y) for x in range(-20, 21) for y in range(-20, 21)], lambda p: p[0] + p[1], lambda p: p[0] - p[1] == 4, lambda p: 2 * p[0] + 2 * p[1] == 18)
sim: l10-flow one=no two=yes both=no
1. I alone: x - y = 4 says nothing about x + y (x = 5, y = 1 gives 6; x = 6, y = 2 gives 8). Not enough.
2. II alone: 2x + 2y = 18 is 2 × (x + y) = 18, so x + y = 9. Enough.
3. So the answer is **II alone is enough**.
why: The question asks for x + y, not for x and y. II gives exactly what is asked, even though x and y stay unknown.

## Ask only: is it enough?
The point of the question type is speed: you do not solve, you only judge. A few habits make the judging quick.

- **Count unknowns and facts.** One unknown needs one fact that fixes it. Two unknowns usually need two different equations. One equation with two unknowns has many answers.
- **A repeated fact adds nothing.** x + 2y = 10 and 2x + 4y = 20 look like two equations, but the second is the first doubled. Together they still leave many answers.
- **When in doubt, find two answers.** To show a statement is not enough, find two cases that fit it but give different answers. One such pair settles it.

Below, every two-digit number is listed. Pick which statements to use and watch which numbers stay. A statement is enough when only one possible answer is left.

```sim l10-candidates
case=digits
use=I
```

### What is the two-digit number? I: Its digits add up to 9. II: Its tens digit is twice its units digit.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: d
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))(list(range(10, 100)), lambda n: n, lambda n: n // 10 + n % 10 == 9, lambda n: n // 10 == 2 * (n % 10))
sim: l10-candidates case=digits use=both
1. I alone: 18, 27, 36 and more all have digits adding up to 9. Not enough.
2. II alone: 21, 42, 63, 84 all fit. Not enough.
3. Together: of 21, 42, 63, 84, only 63 has digits adding up to 9. One number: enough.
4. So the answer is **Both together are needed**.

### What is the two-digit number? I: It is a square and also a cube. II: It is even, and its digits add up to 10.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: a
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))(list(range(10, 100)), lambda n: n, lambda n, S=[k * k for k in range(1, 11)], C=[k ** 3 for k in range(1, 5)]: n in S and n in C, lambda n: n % 2 == 0 and n // 10 + n % 10 == 10)
sim: l10-candidates case=square use=I
1. I alone: the two-digit cubes are 27 and 64. Only 64 is also a square (8 × 8). One number: enough.
2. II alone: 28, 46, 64 and 82 are even with digits adding up to 10. Not enough.
3. So the answer is **I alone is enough**.

### What is the price of one pen? I: 3 pens and 2 pencils cost 40 rupees. II: 2 pens and 3 pencils cost 35 rupees.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: d
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(p, q) for p in range(1, 41) for q in range(1, 41)], lambda c: c[0], lambda c: 3 * c[0] + 2 * c[1] == 40, lambda c: 2 * c[0] + 3 * c[1] == 35)
sim: l10-flow one=no two=no both=yes
1. Two unknowns: the price of a pen and of a pencil.
2. I alone is one equation with two unknowns: a pen at 10 and a pencil at 5 fits, and so does a pen at 12 and a pencil at 2. Not enough.
3. II alone is the same kind of thing. Not enough.
4. Together they are two different equations in two unknowns, which fix both prices. You can stop here without solving. The answer is **Both together are needed**.
why: For the curious: the prices are 10 and 5. But the question never needed them.

### What is the value of x? I: 2x + 4y = 20. II: x + 2y = 10.
level: hard
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: e
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(x, y) for x in range(-20, 21) for y in range(-20, 21)], lambda p: p[0], lambda p: 2 * p[0] + 4 * p[1] == 20, lambda p: p[0] + 2 * p[1] == 10)
sim: l10-flow one=no two=no both=no
1. I alone: one equation, two unknowns. Not enough.
2. II alone: the same. Not enough.
3. Together: I is just II doubled. It adds no new fact, so x = 0, y = 5 and x = 2, y = 4 both still fit.
4. The answer is **Not enough even together**.
trap: "Two equations, two unknowns, so both together" is the trap. The two equations must say different things.

### What is the length of a train? I: It passes a pole in 10 seconds. II: It runs at 72 km/h and passes a pole in 10 seconds.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: b
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(L, v) for L in range(10, 501, 10) for v in range(1, 41)], lambda c: c[0], lambda c: c[0] == 10 * c[1], lambda c: c[1] == 20 and c[0] == 10 * c[1])
1. Passing a pole, the train covers its own length: length = speed × time.
2. I alone gives the time but not the speed. Not enough.
3. II alone gives both: 72 km/h = 20 m/s, and 20 × 10 = 200 m. Enough.
4. So the answer is **II alone is enough**.
trap: "Both together" is wrong here: II already holds everything that I says, so II alone is enough.

## Yes or no questions
When the question is "Is ...?", a statement is enough if it gives a sure answer, **either a sure yes or a sure no**. It is not enough only when some cases give yes and others give no.

This is where people slip: a statement that proves the answer is "no" is just as enough as one that proves "yes". For example, "Is n odd? I: n is a multiple of 4." I proves n is not odd. That is a sure answer, so I is enough.

```sim l10-candidates
case=even
use=II
```

### Is n even? (n is a whole number.) I: n + 1 is odd. II: 3n is even.
level: easy
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: c
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))(list(range(0, 200)), lambda n: n % 2 == 0, lambda n: (n + 1) % 2 == 1, lambda n: (3 * n) % 2 == 0)
sim: l10-candidates case=even use=I
1. I alone: if n + 1 is odd, then n is even. Sure yes: enough.
2. II alone: 3 is odd, so 3n is even only when n is even. Sure yes: enough.
3. Each one works by itself, so the answer is **Either alone is enough**.

### Is x positive? I: x² = 16. II: x³ = 64.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: b
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))(list(range(-30, 31)), lambda x: x > 0, lambda x: x * x == 16, lambda x: x * x * x == 64)
1. I alone: x can be 4 or -4. One says yes, the other no. Not enough.
2. II alone: a cube keeps the sign, so only x = 4 works. Sure yes: enough.
3. So the answer is **II alone is enough**.
why: An even power (square) hides the sign; an odd power (cube) keeps it.

### Is x greater than y? (x and y are whole numbers.) I: x² > y². II: x > 0.
level: hard
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: d
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(x, y) for x in range(-10, 11) for y in range(-10, 11)], lambda p: p[0] > p[1], lambda p: p[0] * p[0] > p[1] * p[1], lambda p: p[0] > 0)
1. I alone: x = 3, y = 1 gives yes; x = -3, y = 1 gives no. Not enough.
2. II alone: x = 1, y = 5 gives no; x = 5, y = 1 gives yes. Not enough.
3. Together: x is positive and further from 0 than y is, so x is bigger than y whether y is positive or negative. Sure yes.
4. The answer is **Both together are needed**.

### Is n divisible by 24? I: n is divisible by 4. II: n is divisible by 6.
level: hard
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: e
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))(list(range(1, 500)), lambda n: n % 24 == 0, lambda n: n % 4 == 0, lambda n: n % 6 == 0)
sim: l10-candidates case=by-24 use=both
1. I alone: 4 is not divisible by 24, 24 is. Not enough.
2. II alone: 6 no, 24 yes. Not enough.
3. Together: n is divisible by both 4 and 6, so by their LCM (lowest common multiple), 12. But 12 is not divisible by 24 and 24 is. Still not enough.
4. The answer is **Not enough even together**.
trap: 4 × 6 = 24 makes "both together" look right. Divisible by 4 and by 6 means divisible by the LCM, 12, not by the product.

## Ages
Age questions usually have two unknowns, the ages of two people, so one fact is rarely enough. Turn each fact into an equation in your head and count: two different equations fix two ages.

Watch for facts that only compare (A is older than B) without a number: they never fix an age.

```sim l10-candidates
case=ages
use=I
```

### What is A's age? I: The sum of A's and B's ages is 20. II: A is 4 years older than B.
level: easy
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: d
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(a, b) for a in range(1, 61) for b in range(1, 61)], lambda p: p[0], lambda p: p[0] + p[1] == 20, lambda p: p[0] - p[1] == 4)
sim: l10-candidates case=ages use=both
1. I alone: A + B = 20 fits A = 10, B = 10 and A = 15, B = 5. Not enough.
2. II alone: A - B = 4 fits A = 10, B = 6 and A = 20, B = 16. Not enough.
3. Together: two different equations fix both ages (A = 12, B = 8). Enough.
4. The answer is **Both together are needed**.

### How old is Ravi? I: Ravi is twice as old as his son. II: Five years ago, Ravi was three times as old as his son.
level: hard
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: d
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(r, s) for r in range(1, 101) for s in range(1, 61)], lambda p: p[0], lambda p: p[0] == 2 * p[1], lambda p: p[0] - 5 == 3 * (p[1] - 5))
sim: l10-flow one=no two=no both=yes
1. Two unknowns: Ravi's age R and his son's age S.
2. I alone: R = 2S. Many pairs fit (40 and 20, 60 and 30). Not enough.
3. II alone: R - 5 = 3(S - 5). Many pairs fit. Not enough.
4. Together: two different equations, so one answer. You can stop; the answer is **Both together are needed**.
why: Solving shows it: 2S - 5 = 3S - 15 gives S = 10 and R = 20. In a test, do not spend the time.

## Geometry
Shapes follow fixed rules, and those rules count as known: the angles of a triangle add up to 180°, the circumference of a circle is 2πr, the area of a rectangle is length × width. A fact is enough if, with these rules, it fixes the one thing asked.

- A circle is fixed by any one of: its radius, diameter, circumference or area.
- A rectangle needs two facts: two sides, or a side and the area, and so on.
- "Isosceles" (two equal sides) or "longer than" alone fixes no number.

### What is the area of a circle? I: Its radius is 7 cm. II: Its circumference is 44 cm.
level: easy
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: c
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([Fraction(k, 2) for k in range(1, 60)], lambda r: r * r, lambda r: r == 7, lambda r, F=Fraction: 2 * F(22, 7) * r == 44)
sim: l10-flow one=yes two=yes both=no
1. I alone: the radius fixes the area (πr²). Enough.
2. II alone: the circumference 2πr = 44 fixes the radius (7 cm), and so the area. Enough.
3. Each works alone, so the answer is **Either alone is enough**.

### In triangle ABC, is angle C a right angle? I: Angle A + angle B = 90°. II: Angle A = angle B.
level: easy
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: a
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(a, b) for a in range(1, 179) for b in range(1, 179) if a + b < 180], lambda p: 180 - p[0] - p[1] == 90, lambda p: p[0] + p[1] == 90, lambda p: p[0] == p[1])
1. I alone: the three angles add up to 180°, so C = 180 - 90 = 90°. Sure yes: enough.
2. II alone: A = B = 45° makes C = 90°, but A = B = 30° makes C = 120°. Not enough.
3. So the answer is **I alone is enough**.

### What is the area of a rectangle? I: Its perimeter is 20 cm. II: Its length is more than its width.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: e
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(l, w) for l in range(1, 31) for w in range(1, 31)], lambda p: p[0] * p[1], lambda p: 2 * (p[0] + p[1]) == 20, lambda p: p[0] > p[1])
sim: l10-flow one=no two=no both=no
1. I alone: length + width = 10. A 6 by 4 rectangle (area 24) and a 7 by 3 one (area 21) both fit. Not enough.
2. II alone: says no number at all. Not enough.
3. Together: 6 by 4 and 7 by 3 both still fit. Not enough.
4. The answer is **Not enough even together**.

## Ranks, order and directions
Rank and direction facts are counting rules in disguise.

- In a row, a person's place from the left plus their place from the right is the total plus 1: total = left + right - 1.
- In a class of n, rank from the top = n - rank from the bottom + 1.
- Turning right is a quarter turn clockwise; two left turns face the opposite way.
- A comparison ("A is older than C") tells you nothing about two people who were never compared with each other.

### How many students are there in a row? I: Ravi is 8th from the left. II: Ravi is 12th from the right.
level: easy
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: d
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(p, n) for n in range(1, 61) for p in range(1, n + 1)], lambda c: c[1], lambda c: c[0] == 8, lambda c: c[1] - c[0] + 1 == 12)
sim: l10-flow one=no two=no both=yes
1. I alone tells you how many are to Ravi's left, but nothing about the right. Not enough.
2. II alone is the same the other way. Not enough.
3. Together: total = 8 + 12 - 1 = 19. Enough.
4. The answer is **Both together are needed**.

### In a class of 40 students, what is Meena's rank from the top? I: She is 11th from the bottom. II: Asha is 5 ranks above Meena.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: a
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(m, a) for m in range(1, 41) for a in range(1, 41) if m != a], lambda c: c[0], lambda c: 40 - c[0] + 1 == 11, lambda c: c[1] == c[0] - 5)
1. I alone: rank from the top = 40 - 11 + 1 = 30. Enough.
2. II alone: Asha's rank is unknown, so Meena's is too. Not enough.
3. So the answer is **I alone is enough**.
trap: The class size, 40, is given in the question, so it may be used with each statement.

### Which way was Pooja facing at the start? I: After turning right once, she faces north. II: After turning left twice, she faces east.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: c
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))(list(range(4)), lambda d: d, lambda d: (d + 1) % 4 == 0, lambda d: (d - 2) % 4 == 1)
1. I alone: a right turn took her to north, so before it she faced west. Enough.
2. II alone: two left turns face the opposite way. She ends facing east, so she started facing west. Enough.
3. Each works alone, so the answer is **Either alone is enough**.

### Is A older than B? I: A is older than C. II: B is older than C.
level: medium
options: I alone is enough | II alone is enough | Either alone is enough | Both together are needed | Not enough even together
answer: e
check: (lambda D, q, s1, s2, L=len: (lambda e: "Either alone is enough" if e(s1) and e(s2) else "I alone is enough" if e(s1) else "II alone is enough" if e(s2) else "Both together are needed" if e(lambda x: s1(x) and s2(x)) else "Not enough even together")(lambda f: L({q(x) for x in D if f(x)}) == 1))([(a, b, c) for a in range(1, 11) for b in range(1, 11) for c in range(1, 11)], lambda p: p[0] > p[1], lambda p: p[0] > p[2], lambda p: p[1] > p[2])
sim: l10-flow one=no two=no both=no
1. I alone says nothing about B. Not enough.
2. II alone says nothing about A. Not enough.
3. Together: A and B are both older than C, but either could be the older of the two (ages 30, 20, 10 or 20, 30, 10). Not enough.
4. The answer is **Not enough even together**.
trap: Had II said "C is older than B", the two facts would chain (A > C > B) and both together would be enough. Read the direction of each comparison.
