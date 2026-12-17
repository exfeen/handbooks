title: Puzzles

A puzzle gives you a handful of clues about a few people and asks you to find who goes where. Draw the places first, write in what is certain, cross out what is impossible, and try the few cases that are left: the answer is whatever survives every clue.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| Draw before you think | a table, a ladder or a row of boxes | every puzzle, before the first clue |
| Fixed clues first | "A is the doctor": write it in | a clue says "is" about one person |
| Negative clues | "B is not red": cross that box | a clue says "not" or "neither" |
| One tick per row and column | when a row has one box left, tick it | a matching table |
| Rank from the other end | n - rank + 1 | you know a place from one end only |
| Total in a row | left rank + right rank - 1 | one person's place is known from both ends |
| People between two places | bigger place - smaller place - 1 | both places are counted from the same end |
| Taller and shorter | write one chain: T > S > R | a ranking puzzle with "taller", "heavier", "older" |
| Try the cases | split on the clue with fewest choices | a clue says "either ... or ..." |
| Cannot be determined | two cases survive and they disagree | the clues leave more than one answer |

> remember Words first: A **clue** is one fact the puzzle gives you. A **case** is one guess you try out to see whether every clue can still hold. A **rank** is a place in an order: 1st, 2nd, 3rd. **Just after** and **just before** mean next to, with nobody in between; **after** alone means any time later.

## Matching puzzles: draw a table
In a matching puzzle each person gets exactly one thing (a job, a colour, a city) and no two people get the same one. That gives a simple picture: a table with the things down the side and the people across the top. Every box asks one question, "does this person have this thing?", and you answer it with a tick or a cross.

Two facts do most of the work:

- A row can hold only one tick, because only one person has each thing. A column can hold only one tick of each kind, because each person has only one job and one city.
- So when a tick goes in, everything else in its row and its column becomes a cross. And when a row has crosses in every box but one, the last box must be the tick.

Work in this order: put in the clues that say "is", cross out what the "not" clues forbid, then hunt for a row or column with one box left. Clues that link two kinds ("the pilot lives in Kochi") wait until one side is known.

Try it on four friends below. Tap a box once for a tick, twice for a cross. Under the table, each clue shows a tick when your marks make it true, a cross when your marks break it, and a dot while it could still go either way. The working counts how many ways of filling the table still fit.

```sim l06-match
puzzle=colours
```

### Asha, Bala, Chitra and Dev each like a different colour: red, blue, green or yellow. Bala likes neither red nor green. Chitra likes blue. Dev does not like red. Asha does not like yellow. Who likes green?
level: easy
options: Asha | Bala | Chitra | Dev
answer: d
check: (lambda P=itertools.permutations, n=len: [w[0] for w in [["Asha Bala Chitra Dev".split()[c.index("green")] for c in P(["red", "blue", "green", "yellow"]) if c[1] not in ("red", "green") and c[2] == "blue" and c[3] != "red" and c[0] != "yellow"]] if n(w) == 1][0])()
sim: l06-match puzzle=colours
1. Chitra likes blue: tick it, and cross blue for everyone else.
2. Bala: not red, not green, not blue (Chitra has it), so Bala likes yellow.
3. Dev: not red, and blue and yellow are taken, so Dev likes green.
4. Asha gets the one colour left, red, which agrees with "Asha does not like yellow". Green belongs to **Dev**.
why: Step 2 is the "one box left" rule: three crosses in Bala's column leave one place for the tick.

### Five friends, Arun, Bina, Chetan, Deepa and Esha, are a doctor, an engineer, a lawyer, a pilot and a teacher in some order, and live in Delhi, Jaipur, Kochi, Pune and Surat in some order. The pilot lives in Kochi. Bina lives in Pune, but she is not the doctor. Chetan is the teacher and lives in neither Delhi nor Surat. Arun lives in Delhi and is neither the pilot nor the lawyer. The doctor lives in Surat. Deepa does not live in Kochi. Who is the pilot?
level: medium
options: Arun | Chetan | Deepa | Esha
answer: d
check: (lambda P=itertools.permutations, n=len: [w[0] for w in [["Arun Bina Chetan Deepa Esha".split()[a.index("pilot")] for a in P(["doctor", "engineer", "lawyer", "pilot", "teacher"]) for c in P(["Delhi", "Jaipur", "Kochi", "Pune", "Surat"]) if c[a.index("pilot")] == "Kochi" and c[1] == "Pune" and a[1] != "doctor" and a[2] == "teacher" and c[2] not in ("Delhi", "Surat") and c[0] == "Delhi" and a[0] not in ("pilot", "lawyer") and c[a.index("doctor")] == "Surat" and c[3] != "Kochi"]] if n(w) == 1][0])()
sim: l06-match puzzle=jobs
1. Fill in the "is" clues: Arun lives in Delhi, Bina in Pune, Chetan is the teacher.
2. Chetan's city: not Delhi, not Surat (his clue), not Pune (Bina's). Kochi belongs to the pilot, and Chetan is the teacher, so Chetan lives in Jaipur.
3. Kochi and Surat are left for Deepa and Esha. Deepa does not live in Kochi, so Deepa lives in Surat and Esha in Kochi.
4. The pilot lives in Kochi, so the pilot is **Esha**.
trap: Arun is the easy wrong pick if you read "neither the pilot nor the lawyer" too fast. Cross both boxes the moment you read a "neither".

### In the same puzzle of the five friends, where does the lawyer live?
level: medium
options: Delhi | Jaipur | Pune | Surat
answer: c
check: (lambda P=itertools.permutations, n=len: [w[0] for w in [[c[a.index("lawyer")] for a in P(["doctor", "engineer", "lawyer", "pilot", "teacher"]) for c in P(["Delhi", "Jaipur", "Kochi", "Pune", "Surat"]) if c[a.index("pilot")] == "Kochi" and c[1] == "Pune" and a[1] != "doctor" and a[2] == "teacher" and c[2] not in ("Delhi", "Surat") and c[0] == "Delhi" and a[0] not in ("pilot", "lawyer") and c[a.index("doctor")] == "Surat" and c[3] != "Kochi"]] if n(w) == 1][0])()
sim: l06-match puzzle=jobs
1. From the last question: Esha lives in Kochi and is the pilot; Deepa lives in Surat, so Deepa is the doctor.
2. Arun is not the pilot, the lawyer, the teacher (Chetan) or the doctor (Deepa), so Arun is the engineer.
3. Only the lawyer is left, and only Bina is left: Bina is the lawyer, and she lives in **Pune**.
why: The doctor clue ("lives in Surat") names no person. It only becomes useful once you know who lives in Surat.

### In the same puzzle, which of these is fully correct?
level: hard
options: Chetan, teacher, Kochi | Deepa, doctor, Surat | Bina, lawyer, Jaipur | Arun, pilot, Delhi
answer: b
check: (lambda P=itertools.permutations, n=len: [w[0] for w in [["Deepa, doctor, Surat" if (a[3], c[3]) == ("doctor", "Surat") else "no" for a in P(["doctor", "engineer", "lawyer", "pilot", "teacher"]) for c in P(["Delhi", "Jaipur", "Kochi", "Pune", "Surat"]) if c[a.index("pilot")] == "Kochi" and c[1] == "Pune" and a[1] != "doctor" and a[2] == "teacher" and c[2] not in ("Delhi", "Surat") and c[0] == "Delhi" and a[0] not in ("pilot", "lawyer") and c[a.index("doctor")] == "Surat" and c[3] != "Kochi"]] if n(w) == 1][0])()
sim: l06-match puzzle=jobs
1. The full answer: Arun, engineer, Delhi. Bina, lawyer, Pune. Chetan, teacher, Jaipur. Deepa, doctor, Surat. Esha, pilot, Kochi.
2. Check each option against it. Chetan lives in Jaipur, not Kochi. Bina lives in Pune, not Jaipur. Arun is the engineer.
3. Only **Deepa, doctor, Surat** matches in all three parts.
trap: Each wrong option has two parts right. Check every part of an option, not just the first.

## Ranks from both ends
Stand 20 people in a row and number them from the left: 1st, 2nd, up to 20th. Now number them again from the right. The person 1st from the left is 20th from the right; the person 2nd from the left is 19th from the right. Each step one way is a step back the other way, and the two numbers always add up to 21, one more than the number of people. That gives the two rules:

- Place from the other end = n - place + 1.
- If one person is a-th from the left and b-th from the right, the row has a + b - 1 people. The -1 is there because that person was counted twice, once from each end.

To count the people between two places, turn both places into counts from the same end first. Between the 6th and the 13th from the left stand 13 - 6 - 1 = 6 people (the 7th to the 12th). Press play to watch the counting from each end.

```sim l06-rank
n=20
a=6
b=8
```

### In a class of 40 students ranked by marks, Ravi is 12th from the top. What is his rank from the bottom?
level: easy
options: 27th | 28th | 29th | 30th
answer: c
check: 40 - 12 + 1
sim: l06-rank n=40 a=12 b=29
1. Rank from the other end = n - rank + 1.
2. 40 - 12 + 1 = **29th**.
trap: 28th comes from 40 - 12. Count it on a small class to see why: in a class of 3, the 1st from the top is 3rd from the bottom, and 3 - 1 = 2 is wrong.

### Meena is 9th from the left end and 14th from the right end of a row of children. How many children are in the row?
level: easy
options: 21 | 22 | 23 | 24
answer: b
check: 9 + 14 - 1
sim: l06-rank n=22 a=9 b=14
1. From the left there are 8 children, then Meena. From the right there are 13 children, then Meena.
2. Total = 8 + 13 + Meena = 9 + 14 - 1 = **22**.
trap: 23 counts Meena twice.

### In a row of 40 people, A is 10th from the left and B is 15th from the right. How many people stand between A and B?
level: medium
options: 14 | 15 | 16 | 17
answer: b
check: (40 - 15 + 1) - 10 - 1
sim: l06-rank n=40 a=10 b=15
1. Turn B's place into a count from the left: 40 - 15 + 1 = 26th from the left.
2. A is 10th, B is 26th. The people between are the 11th to the 25th.
3. 26 - 10 - 1 = **15**.

### In a row of 30 people, A is 18th from the left and B is 16th from the right. How many people stand between A and B?
level: hard
options: 1 | 2 | 3 | 4
answer: b
check: 18 - (30 - 16 + 1) - 1
sim: l06-rank n=30 a=18 b=16
1. B from the left: 30 - 16 + 1 = 15th.
2. So B is 15th and A is 18th from the left: B is to the left of A. The two places have passed each other.
3. Between them stand the 16th and the 17th: 18 - 15 - 1 = **2**.
trap: 30 - 18 - 16 = -4 is what you get if you assume A is to the left of B. A negative count is the sign that they have crossed.

### In a queue, Ravi is 7th from the front and Sam is 11th from the back. There are exactly 4 people between them. What is the smallest number of people the queue can have?
level: hard
options: 12 | 18 | 20 | 22
answer: a
check: min(7 + 4 + 11, 7 + 11 - 4 - 2)
sim: l06-rank n=12 a=7 b=11
1. Case 1, Ravi in front of Sam: 6 people ahead of Ravi, Ravi, 4 between, Sam, 10 behind Sam: 6 + 1 + 4 + 1 + 10 = 22.
2. Case 2, Sam in front of Ravi: then Sam is 7 - 4 - 1 = 2nd from the front. He is also 11th from the back, so the queue has 2 + 11 - 1 = 12 people.
3. Both cases fit the clues, and the smaller is **12**.
why: "Between" does not say who is in front. Whenever a puzzle gives two places from opposite ends and a gap, try both orders.

### P is 8th from the left and Q is 12th from the right in a row. They swap places, and P is now 17th from the left. How many people are in the row?
level: medium
options: 26 | 27 | 28 | 29
answer: c
check: 17 + 12 - 1
sim: l06-rank n=28 a=17 b=12
1. After the swap P stands where Q stood, and Q's old place was 12th from the right.
2. So that one place is 17th from the left and 12th from the right.
3. Total = 17 + 12 - 1 = **28**.
why: P's old place (8th) is a distraction. Only the place that is known from both ends matters.

## Taller and shorter
A ranking puzzle with "taller", "older" or "heavier" is an order puzzle in disguise. Write every clue as a piece of one chain, with the tallest on the left: "R is taller than P" becomes R > P. Then join the pieces where they share a person. "R > P" and "P > Q" join into R > P > Q.

When the chain has a gap (someone who could go in more than one place), use the remaining clues to fix them. If nothing fixes them, the honest answer is that the question **cannot be determined**, and puzzle tests do offer that option.

Draw it as a ladder: the tallest at the top. Tap a name, then a rung. The clues under the ladder turn green when your ladder makes them true.

```sim l06-order
puzzle=heights
```

### P is taller than Q. R is taller than P but shorter than S. S is not the tallest of the five friends P, Q, R, S and T. Who is the third tallest?
level: easy
options: P | R | S | T
answer: b
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [["PQRST"[s.index(3)] for s in P(R(1, 6)) if s[0] < s[1] and s[3] < s[2] < s[0] and s[3] != 1]] if n(w) == 1][0])()
sim: l06-order puzzle=heights
1. Join the clues into a chain: S > R > P (second clue), and P > Q (first clue), so S > R > P > Q.
2. T is not in the chain yet. S is not the tallest, and only T can be above S, so T > S > R > P > Q.
3. Count from the top: T, S, then **R** is third.

### In the same five friends, who is the shortest?
level: easy
options: P | Q | R | T
answer: b
check: (lambda P=itertools.permutations, n=len, R=range: [w[0] for w in [["PQRST"[s.index(5)] for s in P(R(1, 6)) if s[0] < s[1] and s[3] < s[2] < s[0] and s[3] != 1]] if n(w) == 1][0])()
sim: l06-order puzzle=heights
1. The chain is T > S > R > P > Q.
2. The last in the chain is **Q**.

### Among five boys, P is taller than Q and R. S is taller than P. T is shorter than S. Who is the tallest?
level: medium
options: P | S | T | Cannot be determined
answer: b
check: (lambda P=itertools.permutations, n=len, S=set, R=range: [(x.pop() if n(x) == 1 else "Cannot be determined") for x in [S(["PQRST"[s.index(1)] for s in P(R(1, 6)) if s[0] < s[1] and s[0] < s[2] and s[3] < s[0] and s[4] > s[3]])]][0])()
sim: l06-order puzzle=unsure
1. S > P, and P > Q and P > R, so S is above P, Q and R.
2. T is shorter than S, so S is above T too.
3. S is taller than all four others: **S** is the tallest.
why: The puzzle never says where T stands against P, but that does not matter for this question.

### With the same five boys, who is the shortest?
level: medium
options: Q | R | T | Cannot be determined
answer: d
check: (lambda P=itertools.permutations, n=len, S=set, R=range: [(x.pop() if n(x) == 1 else "Cannot be determined") for x in [S(["PQRST"[s.index(5)] for s in P(R(1, 6)) if s[0] < s[1] and s[0] < s[2] and s[3] < s[0] and s[4] > s[3]])]][0])()
sim: l06-order puzzle=unsure
1. Q and R are below P, but nothing says which of them is shorter.
2. T is below S, but nothing compares T with P, Q or R.
3. Q, R and T could each be the last one, so the answer is **Cannot be determined**.
trap: Picking Q because it was named first. Before you choose a name, make sure no other order fits the clues.

## Days of the week
A schedule puzzle puts people or events on days in order: Monday, Tuesday, and so on. Draw the days as a row of boxes and number them: Monday is 1, Tuesday 2, and so on. Now "just after" means +1, "two days before" means -2, and "between" is a count you can see.

Most schedule puzzles have one clue with only two or three choices ("on Wednesday or Friday"). Split on it: draw one row for each choice and follow the other clues in each row. A row that breaks a clue is crossed out; the row that survives is the answer.

The clues for the questions below: five friends J, K, L, M and N each visit a museum on a different day from Monday to Friday.

- Clue 1: K goes on the day just after J.
- Clue 2: L goes on Wednesday or Friday.
- Clue 3: M goes later than N, but not on the day just after N.
- Clue 4: L does not go on a day next to K's.

```sim l06-order
puzzle=days
```

### In the museum puzzle, who goes on Thursday?
level: easy
options: J | K | M | N
answer: c
check: (lambda P=itertools.permutations, n=len, A=abs, R=range: [w[0] for w in [["JKLMN"[d.index(4)] for d in P(R(1, 6)) if d[1] == d[0] + 1 and d[2] in (3, 5) and d[3] > d[4] + 1 and A(d[2] - d[1]) != 1]] if n(w) == 1][0])()
sim: l06-order puzzle=days
1. Split on clue 2. Case Wednesday: J and K need two days in a row from Mon, Tue, Thu, Fri, so they take Mon and Tue (K on Tue, next to L: clue 4 fails) or Thu and Fri (then N and M are on Mon and Tue, side by side: clue 3 fails). Cross out this case.
2. Case Friday: Monday to Thursday are left for J, K, M and N. J and K together on Mon-Tue leaves Wed-Thu for N and M, side by side; on Wed-Thu leaves Mon-Tue, also side by side. Both fail clue 3.
3. Only J on Tuesday, K on Wednesday works. N and M take Monday and Thursday, and M must be the later one.
4. The week: N, J, K, M, L. Thursday is **M**.

### In the museum puzzle, on which day does J go?
level: medium
options: Monday | Tuesday | Wednesday | Thursday
answer: b
check: (lambda P=itertools.permutations, n=len, A=abs, R=range: [w[0] for w in [["Monday Tuesday Wednesday Thursday Friday".split()[d[0] - 1] for d in P(R(1, 6)) if d[1] == d[0] + 1 and d[2] in (3, 5) and d[3] > d[4] + 1 and A(d[2] - d[1]) != 1]] if n(w) == 1][0])()
sim: l06-order puzzle=days
1. From the last question, the only order that keeps every clue is N, J, K, M, L, Monday to Friday.
2. J is second: **Tuesday**.

### In the museum puzzle, one clue could be left out and the answer would still be the same. Which one?
level: hard
options: Clue 1 | Clue 2 | Clue 3 | Clue 4
answer: d
check: (lambda P=itertools.permutations, n=len, A=abs, R=range, Al=all: ["Clue " + "1234"[i] for i in R(4) if n([d for d in P(R(1, 6)) if Al(k == i or ok for k, ok in [(0, d[1] == d[0] + 1), (1, d[2] in (3, 5)), (2, d[3] > d[4] + 1), (3, A(d[2] - d[1]) != 1)])]) == 1][0])()
sim: l06-order puzzle=days
1. Look back at how the puzzle was solved. Clue 4 was used only once: to rule out J and K on Monday and Tuesday when L is on Wednesday.
2. But that same case fails clue 3 as well: N and M would be on Thursday and Friday, side by side. So clue 3 alone rules it out.
3. Without clue 4 every case still ends the same way, so **Clue 4** can go. Leave out any of the others and more than one week fits.
why: Real puzzles often carry a clue you never need. Do not worry if one clue is left unused at the end; worry if a clue is broken.

## Floors of a building
A floor puzzle is an order puzzle standing up. Draw the floors as a ladder with floor 1, the lowest, at the bottom. Then "above" means a bigger floor number, "just above" means one more, and "between" counts the floors in the middle.

The clues for the questions below: five people U, V, W, X and Y live on the five floors of a building, one on each floor, numbered 1 (the lowest) to 5 (the top).

- W lives on an odd-numbered floor, somewhere above V.
- X lives on the floor just below Y.
- U and W live on floors next to each other.
- V does not live on floor 1, the lowest.

```sim l06-order
puzzle=floors
```

### In the floor puzzle, who lives on floor 3?
level: medium
options: U | V | X | Y
answer: b
check: (lambda P=itertools.permutations, n=len, A=abs, R=range: [w[0] for w in [["UVWXY"[f.index(3)] for f in P(R(1, 6)) if f[2] % 2 == 1 and f[2] > f[1] and f[3] == f[4] - 1 and A(f[0] - f[2]) == 1 and f[1] != 1]] if n(w) == 1][0])()
sim: l06-order puzzle=floors
1. W is on an odd floor (1, 3 or 5) above V, so not on floor 1: W is on 3 or 5.
2. Case W on 3: V is below W and not on 1, so V is on 2. U is next to W, so U is on 4. X and Y get floors 1 and 5, which are not next to each other. Cross this case out.
3. Case W on 5: U is on 4. V, X and Y share floors 1 to 3, with V not on 1. X and Y need two floors in a row, so V is on 3, X on 1 and Y on 2.
4. Floor 3 is **V**.

### In the floor puzzle, how many people live between U and X?
level: easy
options: 1 | 2 | 3 | 4
answer: b
check: (lambda P=itertools.permutations, n=len, A=abs, R=range: [w[0] for w in [[A(f[0] - f[3]) - 1 for f in P(R(1, 6)) if f[2] % 2 == 1 and f[2] > f[1] and f[3] == f[4] - 1 and A(f[0] - f[2]) == 1 and f[1] != 1]] if n(w) == 1][0])()
sim: l06-order puzzle=floors
1. From the solved ladder: X on 1, Y on 2, V on 3, U on 4, W on 5.
2. Between floor 1 and floor 4 are floors 2 and 3: 4 - 1 - 1 = **2** people (Y and V).

### In the floor puzzle, if the last clue (V does not live on floor 1) were left out, how many different ways could the five live?
level: hard
options: 1 | 2 | 3 | 4
answer: c
check: (lambda P=itertools.permutations, n=len, A=abs, R=range: n([f for f in P(R(1, 6)) if f[2] % 2 == 1 and f[2] > f[1] and f[3] == f[4] - 1 and A(f[0] - f[2]) == 1]))()
sim: l06-order puzzle=floors
1. Case W on 3, U on 2: V is below W, so V is on 1. X and Y take 4 and 5. That works.
2. Case W on 3, U on 4: V is on 1 or 2. X and Y need two floors in a row from what is left: V on 1 leaves 2 and 5, no; V on 2 leaves 1 and 5, no.
3. Case W on 5, U on 4: V, X and Y share 1, 2, 3. V on 1 gives X 2, Y 3; V on 3 gives X 1, Y 2; V on 2 leaves 1 and 3, no.
4. That is 1 + 0 + 2 = **3** ways. The clue about V is what cuts them down to one.
why: A puzzle is built so that every clue it needs is there. If you finish with more than one way, look for a clue you have not used yet.
