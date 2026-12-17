title: Seating Arrangement

A seating puzzle is a set of seats, a set of people and clues about who sits next to whom. Draw the seats, decide which way "left" goes for each person, put in the clue that fixes a place first, and try the few cases that are left.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Row facing north (away from you) | their left = your left | a row on paper with north at the top |
| Row facing south (towards you) | their left = your right | left and right swap |
| Circle facing the centre | their left = clockwise | the usual round table |
| Circle facing out | their left = anticlockwise | everyone faces away from the table |
| k-th to the left in a circle of n | = (n - k)-th to the right | the other way round is shorter |
| Opposite in a circle of n (n even) | n/2 seats away either way | "sits opposite", "faces" across a table |
| Between | next to both of them | "B sits between A and C" |
| Fix one person first | seat anyone in a circle at the top | every circle puzzle |
| Seatings in a row | n! | n different people, n seats |
| Seatings in a circle | (n - 1)! | turning the table gives nothing new |
| Necklace or garland | (n - 1)! / 2 | it can also be turned over |
| Two who must sit together | glue them: one block, then × 2 | "A and B always sit together" |

> remember Words first: **Immediate left** (or immediate right) means the very next seat, with nobody in between. **Second to the left** means two seats along to that person's left. **Clockwise** is the way a clock's hands turn: across the top from left to right. **Opposite** means straight across the table. **n!**, said "n factorial", is n × (n - 1) × ... × 2 × 1, so 4! = 24.

## Left and right in a row
"Left" in a seating puzzle always means the person's own left, as they sit. So first decide which way they face.

Draw the row on paper with north at the top. A person facing north faces up the page, the same way you face as you look at it. Their left is your left. A person facing south faces down the page, towards you, like someone sitting across a desk from you. Their left is your right: put your own left hand out and see which side of the page it points to when you turn to face the bottom of the page.

When everyone faces the same way, you can draw it either way round as long as you stick to it: the answers to "who sits second to the left of B" come out the same. The swap matters when people face different ways, and when a question asks about the page itself ("which seat from the left end of your drawing").

Pick a facing, pick a person and a number of seats. The blue seat is that many seats to their left, the red seat that many to their right. Press play to watch the counting.

```sim l14-sides
face=north
n=6
who=3
k=2
```

### Eight people sit in a row, all facing south. Raj is third from the left end of the row, counting by their own left. If you draw the row with north at the top of the page, which seat is Raj in, counting from the left edge of your page?
level: easy
options: 3rd | 5th | 6th | 7th
answer: c
check: 8 - 3 + 1
sim: l14-sides face=south n=8 who=6 k=2
1. The people face south, towards you, so their left end is the right edge of your page.
2. Raj is 3rd from the right edge of the page. In a row of 8 that is 8 - 3 + 1 = **6th** from the left edge.
trap: 3rd keeps your own left, as if they faced north.

### Three people sit in a row. X sits in the middle and faces north. Y sits to the immediate left of X and faces south. Z sits at the other end and faces north. Who sits to the immediate right of Y?
level: medium
options: X | Z | Nobody | Cannot be determined
answer: c
check: (lambda P=itertools.permutations, n=len: [w[0] for w in [[("Nobody" if p[1] - 1 < 0 else "XYZ"[p.index(p[1] - 1)]) for p in P((0, 1, 2)) if p[0] == 1 and p[1] == p[0] - 1]] if n(w) == 1][0])()
sim: l14-sides face=south n=3 who=1 k=1
1. Draw north at the top. X faces north, so X's left is the left of the page: Y sits at the left end.
2. Y faces south. A person facing south has their right on the left side of the page.
3. To the left of the page from Y there is no seat: the row ends. So it is **Nobody**.
trap: X is the answer if you forget that Y faces the other way. Turn round in your chair and your right hand points the other way.

## Solving a row puzzle
Every row puzzle is solved the same way:

1. Draw the seats as a row of boxes and write "facing north" above them.
2. Start with a clue that fixes a seat ("at an end") or ties two people together ("third to the left of"). A clue that ties two people allows only a few places: list them.
3. For each place, follow the other clues. Cross out a case the moment a clue fails.
4. Leave clues that say "not" for last: they are best at killing cases, not at building them.

The clues for the questions below: six friends A, B, C, D, E and F sit in a row, all facing north.

- Clue 1: C sits third to the left of F.
- Clue 2: A sits at one of the two ends.
- Clue 3: E sits to the immediate right of C.
- Clue 4: B does not sit next to F.
- Clue 5: F does not sit at either end.

Tap a name, then a seat. Each clue shows a tick once your seating makes it true, a cross if your seating breaks it, and a dot while it could still go either way.

```sim l14-seat
puzzle=row
```

### In the row of six friends, who sits at the extreme left end?
level: easy
options: A | B | C | D
answer: b
check: (lambda P=itertools.permutations, n=len, R=range, A=abs: [w[0] for w in [["ABCDEF"[p.index(0)] for p in P(R(6)) if p[2] == p[5] - 3 and p[0] in (0, 5) and p[4] == p[2] + 1 and A(p[1] - p[5]) != 1 and p[5] not in (0, 5)]] if n(w) == 1][0])()
sim: l14-seat puzzle=row
1. Number the seats 1 to 6 from the left. Facing north, "left" is towards seat 1.
2. F is not at an end, and C is three seats to F's left, so F is in seat 4 or 5 (C in 1 or 2).
3. F in 4: C is in 1, E in 2, and A takes the free end, seat 6. B and D get seats 3 and 5, both next to F. Clue 4 fails.
4. F in 5: C in 2, E in 3. If A takes seat 1, B and D get 4 and 6, both next to F: fails. So A is in seat 6, B in 1 (not next to F) and D in 4.
5. The row from the left: B, C, E, D, F, A. The left end is **B**.

### In the row of six friends, who sits second to the right of E?
level: medium
options: A | C | D | F
answer: d
check: (lambda P=itertools.permutations, n=len, R=range, A=abs: [w[0] for w in [["ABCDEF"[p.index(p[4] + 2)] for p in P(R(6)) if p[2] == p[5] - 3 and p[0] in (0, 5) and p[4] == p[2] + 1 and A(p[1] - p[5]) != 1 and p[5] not in (0, 5)]] if n(w) == 1][0])()
sim: l14-seat puzzle=row
1. The row from the left is B, C, E, D, F, A.
2. Facing north, right is towards seat 6. From E (seat 3), two seats along is seat 5: **F**.

### In the row of six friends, who sits exactly between E and F?
level: medium
options: A | B | C | D
answer: d
check: (lambda P=itertools.permutations, n=len, R=range, A=abs: [w[0] for w in [["ABCDEF"[p.index((p[4] + p[5]) // 2)] for p in P(R(6)) if p[2] == p[5] - 3 and p[0] in (0, 5) and p[4] == p[2] + 1 and A(p[1] - p[5]) != 1 and p[5] not in (0, 5)]] if n(w) == 1][0])()
sim: l14-seat puzzle=row
1. E is in seat 3 and F in seat 5.
2. The one seat between them is seat 4: **D**.

## A circle facing the centre
At a round table everyone faces the middle. Stand at the bottom of the circle facing up the page, towards the middle: your left hand points to the left of the page, and moving left along the edge of the circle takes you up the left side. That is clockwise. Every seat works the same way, so:

- Facing the centre, left is clockwise and right is anticlockwise.
- In a circle of n, k seats to the left is the same seat as n - k seats to the right. With 8 people, 6th to the left is 2nd to the right.
- With an even number of seats, the person opposite you is n/2 seats away, whichever way you count.

A circle has no first seat, which is a problem when you start drawing. The fix: put one person anywhere, usually at the top, and place everyone else from them. Turning the whole table round does not change who sits next to whom, so nothing is lost.

```sim l14-sides
face=centre
n=8
who=1
k=3
```

The clues for the questions below: eight friends P, Q, R, S, T, U, V and W sit round a circular table, all facing the centre.

- Clue 1: Q sits second to the left of P.
- Clue 2: R sits between P and W.
- Clue 3: U sits third to the left of Q.
- Clue 4: S sits to the immediate right of T.

```sim l14-seat
puzzle=ring
```

### At the table of eight friends, who sits opposite P?
level: easy
options: S | T | U | V
answer: b
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [["PQRSTUVW"[s.index(4)] for p in P(R(1, 8)) for s in [(0,) + p] if s[1] == 2 and (s[2] - s[0]) % 8 in (1, 7) and (s[2] - s[7]) % 8 in (1, 7) and s[5] == (s[1] + 3) % 8 and s[3] == (s[4] - 1) % 8]] if n(w) == 1][0])()
sim: l14-seat puzzle=ring
1. Put P at the top. Number the seats clockwise from P: P is seat 0, and left means +1.
2. Clue 1: Q is two seats to P's left, seat 2. Clue 3: U is three seats to Q's left, seat 5.
3. Clue 2: R is next to P, in seat 1 or seat 7. In seat 1, R's other neighbour is Q, so W would have nowhere to go. So R is in seat 7 and W in seat 6.
4. Seats 1, 3 and 4 are left for S, T and V. S is one seat to T's right (one seat anticlockwise), so T is in 4 and S in 3. V takes seat 1.
5. Going clockwise from P: P, V, Q, S, T, U, W, R. Opposite P is seat 4: **T**.

### At the table of eight friends, who sits second to the right of U?
level: medium
options: Q | R | S | W
answer: c
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [["PQRSTUVW"[s.index((s[5] - 2) % 8)] for p in P(R(1, 8)) for s in [(0,) + p] if s[1] == 2 and (s[2] - s[0]) % 8 in (1, 7) and (s[2] - s[7]) % 8 in (1, 7) and s[5] == (s[1] + 3) % 8 and s[3] == (s[4] - 1) % 8]] if n(w) == 1][0])()
sim: l14-seat puzzle=ring
1. Clockwise from P the order is P, V, Q, S, T, U, W, R, so U is in seat 5.
2. Facing the centre, right is anticlockwise: count back two seats from 5 to 3.
3. Seat 3 is **S**.
trap: W is two seats clockwise from U, which is U's left, not right.

### At the table of eight friends, who sits between V and S?
level: easy
options: P | Q | T | U
answer: b
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [["".join(["PQRSTUVW"[i] for i in R(8) if (s[i] - s[6]) % 8 in (1, 7) and (s[i] - s[3]) % 8 in (1, 7)]) for p in P(R(1, 8)) for s in [(0,) + p] if s[1] == 2 and (s[2] - s[0]) % 8 in (1, 7) and (s[2] - s[7]) % 8 in (1, 7) and s[5] == (s[1] + 3) % 8 and s[3] == (s[4] - 1) % 8]] if n(w) == 1][0])()
sim: l14-seat puzzle=ring
1. V is in seat 1 and S in seat 3.
2. The one person next to both of them sits in seat 2: **Q**.

### At the table of eight friends, how many people sit between W and Q, counting from W to its left?
level: hard
options: 2 | 3 | 4 | 5
answer: b
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [[(s[1] - s[7]) % 8 - 1 for p in P(R(1, 8)) for s in [(0,) + p] if s[1] == 2 and (s[2] - s[0]) % 8 in (1, 7) and (s[2] - s[7]) % 8 in (1, 7) and s[5] == (s[1] + 3) % 8 and s[3] == (s[4] - 1) % 8]] if n(w) == 1][0])()
sim: l14-seat puzzle=ring
1. W is in seat 6. Its left is clockwise: seat 7, seat 0, seat 1, then seat 2, which is Q.
2. The people passed on the way are R, P and V: **3**.
why: Counting the other way round, from W to its right, passes U, T and S: also 3. Either way 8 - 2 = 6 people are not W or Q, split 3 and 3 here.

### At the table of eight friends, where does V sit with respect to T?
level: hard
options: Second to the right | Third to the right | Third to the left | Immediate left
answer: b
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [[["Same seat", "Immediate right", "Second to the right", "Third to the right", "Opposite", "Third to the left", "Second to the left", "Immediate left"][(s[4] - s[6]) % 8] for p in P(R(1, 8)) for s in [(0,) + p] if s[1] == 2 and (s[2] - s[0]) % 8 in (1, 7) and (s[2] - s[7]) % 8 in (1, 7) and s[5] == (s[1] + 3) % 8 and s[3] == (s[4] - 1) % 8]] if n(w) == 1][0])()
sim: l14-seat puzzle=ring
1. "V with respect to T" means: stand at T and find V.
2. T is in seat 4 and V in seat 1. Going anticlockwise from T, which is T's right: seat 3, seat 2, seat 1. V is three seats along.
3. V sits **Third to the right** of T.
trap: Third to the left reads it from V's side. The person after "with respect to" is where you stand.

## A circle facing out
Turn everyone round so they face away from the table, and their left hands now point the other way along the circle. Facing out, left is anticlockwise and right is clockwise. Everything else (opposite seats, "between", fixing one person first) stays the same.

Some puzzles mix the two: a few people face the centre and the rest face out. Then work out left and right for each person on their own, from the way that person faces.

The clues for the questions below: six friends A, B, C, D, E and F sit round a circular table, all facing away from the centre.

- Clue 1: B sits second to the right of A.
- Clue 2: C sits opposite A.
- Clue 3: D does not sit next to C.
- Clue 4: E sits to the immediate left of B.

```sim l14-seat
puzzle=out
```

### At the table where everyone faces out, who sits to the immediate right of D?
level: medium
options: A | B | E | F
answer: a
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [["ABCDEF"[s.index((s[3] + 1) % 6)] for p in P(R(1, 6)) for s in [(0,) + p] if s[1] == 2 and s[2] == 3 and (s[3] - s[2]) % 6 not in (1, 5) and s[4] == (s[1] - 1) % 6]] if n(w) == 1][0])()
sim: l14-seat puzzle=out
1. Put A at the top, seat 0, and number the seats clockwise. Facing out, right is clockwise: +1.
2. Clue 1: B is in seat 2. Clue 2: C, opposite A, is in seat 3.
3. Clue 4: E is one seat to B's left, which is anticlockwise: seat 1.
4. Seats 4 and 5 are left. Seat 4 is next to C, so D is in seat 5 and F in seat 4.
5. D's right is clockwise, from seat 5 round to seat 0: **A**.
trap: F is the answer if you use the facing-in rule. Check which way the people face before you take a single step.

### At the table where everyone faces out, who sits second to the left of C?
level: medium
options: B | D | E | F
answer: c
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [["ABCDEF"[s.index((s[2] - 2) % 6)] for p in P(R(1, 6)) for s in [(0,) + p] if s[1] == 2 and s[2] == 3 and (s[3] - s[2]) % 6 not in (1, 5) and s[4] == (s[1] - 1) % 6]] if n(w) == 1][0])()
sim: l14-seat puzzle=out
1. Clockwise from A: A, E, B, C, F, D. C is in seat 3.
2. Facing out, left is anticlockwise: from seat 3 back two seats is seat 1.
3. Seat 1 is **E**.

## Counting the possible arrangements
Some questions do not ask who sits where, but in how many ways people can sit.

In a row of n seats, the first seat can take any of the n people, the second any of the n - 1 left, and so on down to 1. That is n × (n - 1) × ... × 1 = n!. Five people in a row: 5 × 4 × 3 × 2 × 1 = 120.

A circle is different, because turning the table round does not make a new seating: everyone keeps the same neighbours. Each circle seating shows up n times among the n! row orders, once for each turn. So a circle has n!/n = (n - 1)! seatings. The quick way to see it: seat one person first (any seat is as good as another), then fill the other n - 1 seats as in a row.

Two more tools:

- **Must sit together**: glue the two into one block. Count the seatings of the blocks, then multiply by 2, because inside the block they can sit either way round.
- **Must not sit together**: count all seatings, then take away the ones where they do sit together.
- **Necklace or garland**: it can be turned over as well as turned round, so a circle's count is halved: (n - 1)!/2.

```sim l14-count
n=5
shape=circle
```

### In how many ways can 5 people sit in a row of 5 chairs?
level: easy
options: 24 | 60 | 120 | 125
answer: c
check: len(list(itertools.permutations(range(5))))
sim: l14-count n=5 shape=row
1. The first chair has 5 people to choose from, the second 4, then 3, 2 and 1.
2. 5 × 4 × 3 × 2 × 1 = **120**.
trap: 125 = 5 × 5 × 5 lets the same person sit in two chairs.

### In how many ways can 6 people sit around a round table?
level: easy
options: 60 | 120 | 360 | 720
answer: b
check: (lambda P=itertools.permutations, R=range, M=min, n=len: n({M(p[i:] + p[:i] for i in R(6)) for p in P(R(6))}))()
sim: l14-count n=6 shape=circle
1. Seat one person anywhere: turning the table round gives nothing new, so that is 1 way.
2. The other 5 fill the remaining seats in 5! = 5 × 4 × 3 × 2 × 1 ways.
3. (6 - 1)! = **120**.
trap: 720 = 6! counts each seating six times, once for every turn of the table.

### In how many ways can 6 people sit around a round table if two of them, A and B, must sit next to each other?
level: medium
options: 24 | 48 | 120 | 240
answer: b
check: (lambda P=itertools.permutations, R=range, M=min, n=len: n({M(p[i:] + p[:i] for i in R(6)) for p in P(R(6)) if (p.index(0) - p.index(1)) % 6 in (1, 5)}))()
sim: l14-count n=5 shape=circle
1. Glue A and B into one block. Now there are 5 things to seat round the table: the block and 4 people.
2. 5 things in a circle: (5 - 1)! = 24 ways.
3. Inside the block, A and B can sit as AB or BA: 24 × 2 = **48**.

### In how many ways can 5 people sit in a row if two of them, A and B, must not sit next to each other?
level: medium
options: 48 | 60 | 72 | 96
answer: c
check: (lambda P=itertools.permutations, R=range, A=abs, n=len: n([p for p in P(R(5)) if A(p.index(0) - p.index(1)) != 1]))()
sim: l14-count n=5 shape=row
1. All seatings: 5! = 120.
2. Seatings with A and B together: glue them, 4 things in a row, 4! = 24, times 2 for AB or BA: 48.
3. Not together: 120 - 48 = **72**.
why: Counting the opposite and taking it away is often shorter than counting what you want directly.

### In how many ways can 6 different flowers be strung into a garland?
level: hard
options: 60 | 120 | 360 | 720
answer: a
check: (lambda P=itertools.permutations, R=range, M=min, n=len: n({M([q[i:] + q[:i] for q in (p, p[::-1]) for i in R(6)]) for p in P(R(6))}))()
sim: l14-count n=6 shape=circle
1. As a circle: (6 - 1)! = 120 ways.
2. A garland can be turned over, and turning it over turns clockwise into anticlockwise. Each garland has been counted twice, once from each side.
3. 120 ÷ 2 = **60**.
trap: People round a table cannot be turned over (they would face the floor), so do not halve for a table.

### In how many ways can 4 men and 4 women sit around a round table so that no two women sit next to each other?
level: hard
options: 144 | 576 | 1,152 | 5,040
answer: a
check: (lambda P=itertools.permutations, R=range, M=min, n=len, Al=all: n({M(p[i:] + p[:i] for i in R(8)) for p in P(R(8)) if Al((p[i] < 4) != (p[(i + 1) % 8] < 4) for i in R(8))}))()
sim: l14-count n=4 shape=circle
1. Seat the men first. 4 men round a table: (4 - 1)! = 3! = 6 ways.
2. Now there are 4 gaps, one between each pair of men. Each woman must take a different gap, or two women would be side by side.
3. The 4 seats are now fixed places (the men pin them down), so the women fill them like a row: 4! = 24 ways.
4. 6 × 24 = **144**.
trap: 576 = 4! × 4! treats the men's circle as a row. Only the first group seated gets the (n - 1)! rule.
