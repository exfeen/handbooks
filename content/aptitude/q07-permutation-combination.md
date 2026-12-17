title: Permutation and Combination

Counting without listing: fill the places one at a time and multiply the choices. The only real question each time is whether the order matters (an arrangement) or not (a selection).

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| The "and" rule | multiply the counts | one step and then another step |
| The "or" rule | add the counts | one way or another way, never both |
| Factorial | n! = n × (n - 1) × ... × 2 × 1, and 0! = 1 | n different things in a row |
| Arrangements | nPr = n!/(n - r)! | order matters: posts, ranks, numbers, words |
| Selections | nCr = n!/(r! × (n - r)!) = nPr ÷ r! | order does not matter: teams, groups, handfuls |
| Taking or leaving | nCr = nC(n - r) | choosing r to take is choosing n - r to leave |
| Repeats allowed | n^r | every place can take any of the n things |
| Some things identical | n!/(p! × q! × ...) | letters that repeat, identical balls |
| Must be together | (units)! × (inside orders)! | tie the group into one block |
| No two together | place the others, then use the gaps | "no two girls sit together" |
| Round table | (n - 1)! | n people in a circle |
| Necklace or garland | (n - 1)!/2 | the circle can also be turned over |
| At least one of n things | 2^n - 1 | each thing is either taken or not |
| Handshakes, lines | nC2 = n(n - 1)/2 | every pair once |
| Diagonals | nC2 - n | the corners of a polygon |
| Triangles from points | nC3, minus the triples on one line | points, some of them in a line |

> remember Words first: An **arrangement** (a **permutation**) is an order: ABC and BCA are different arrangements. A **selection** (a **combination**) is a group, where order does not count: ABC and BCA are the same group. **n!** (said "n factorial") is all the whole numbers from n down to 1 multiplied. **nPr** is the number of arrangements of r things picked from n; **nCr** is the number of groups of r picked from n. **Distinct** means all different. **Collinear** points lie on one straight line. A **diagonal** joins two corners of a shape that are not next to each other.

## The counting principle: "and" multiplies, "or" adds
Say you have 3 shirts and 2 pairs of trousers. Pick a shirt: 3 ways. For each shirt, pick trousers: 2 ways. Every shirt goes with every pair of trousers, so there are 3 lots of 2 outfits: 3 × 2 = 6. That is the whole idea of counting: when you do one thing **and then** another, multiply.

If instead you wear a shirt **or** a T-shirt (one of 3 shirts or one of 4 T-shirts), you pick from one pile or the other, never both: 3 + 4 = 7 ways. When the choices are alternatives, add.

Below, each box is a place to fill. The orange number under it is how many choices that place has. Set "repeat" to let a thing be picked again (like the digits on a lock), and press play to fill the places one at a time.

```sim q07-slots
n=10
r=3
how=repeat
```

### A canteen offers 4 starters, 5 main dishes and 3 sweets. How many different meals of one starter, one main dish and one sweet are there?
level: easy
options: 12 | 20 | 60 | 120
answer: c
check: 4 * 5 * 3
1. A meal is a starter **and** a main dish **and** a sweet, so multiply.
2. 4 × 5 × 3 = **60**.
trap: 12 is what you get by adding. Adding counts the ways to pick just one dish, not a whole meal.

### Between two towns there are 3 buses and 4 trains a day. In how many ways can a man go from one town to the other?
level: easy
options: 7 | 12 | 14 | 24
answer: a
check: 3 + 4
1. He goes by one bus **or** one train, not by both.
2. So add: 3 + 4 = **7**.
why: Multiplying would count a bus and a train together, as if he took both.

### A suitcase lock has 3 rings, each with the digits 0 to 9. The owner has forgotten the code. How many wrong codes are there?
level: medium
options: 720 | 729 | 999 | 1000
answer: c
check: 10 ** 3 - 1
sim: q07-slots n=10 r=3 how=repeat
1. Each ring can show any of the 10 digits, whatever the other rings show. Digits can repeat.
2. Codes in all: 10 × 10 × 10 = 1000.
3. Exactly one of them is right, so the wrong ones number 1000 - 1 = **999**.
trap: 720 = 10 × 9 × 8 forbids repeated digits, but a lock can be set to 4-4-4.

## Factorials and arrangements in a row
Put 4 different books in a row on a shelf. The first place can take any of the 4. Once that is done, 3 books are left for the second place, then 2, then 1. So there are 4 × 3 × 2 × 1 = 24 rows. A product that counts down to 1 like this is written 4! and called "4 factorial".

If only some of the things are placed, stop early. Arranging r things picked from n is n × (n - 1) × ... with r numbers in the product. That is written nPr. For example 5P3 = 5 × 4 × 3 = 60. Another way to write it is n!/(n - r)!: the bottom cancels the numbers you did not use. By the same rule 0! = 1, so that nPn = n!/0! comes out as n!.

```sim q07-slots
n=5
r=3
how=arrange
```

### In how many ways can 5 people stand in a queue?
level: easy
options: 24 | 60 | 120 | 720
answer: c
check: factorial(5)
sim: q07-slots n=5 r=5 how=arrange
1. The first place in the queue has 5 choices, the second 4, then 3, 2 and 1.
2. 5 × 4 × 3 × 2 × 1 = 5! = **120**.

### A team of 11 must choose a captain and a vice-captain. In how many ways can this be done?
level: easy
options: 22 | 55 | 110 | 121
answer: c
check: perm(11, 2)
sim: q07-slots n=11 r=2 how=arrange
1. The two posts are different, so order matters: A as captain with B as vice is not the same as B as captain with A as vice.
2. Captain: 11 choices. Vice-captain: any of the other 10.
3. 11 × 10 = 11P2 = **110**.
trap: 121 = 11 × 11 lets the same player hold both posts.

## Selections: when the order does not matter
Now pick 3 of 5 friends, A to E, to go on a trip. As an arrangement there are 5 × 4 × 3 = 60 ways. But the trip does not care about order: A, B, C is the same group as C, A, B. Every group of 3 has 3! = 6 orders, so each group was counted 6 times. The number of groups is 60 ÷ 6 = 10.

That is all nCr is: nCr = nPr ÷ r!. Order matters, use P. Order does not matter, use C. A handy fact: choosing 3 of 5 to go is the same as choosing 2 of 5 to stay, so 5C3 = 5C2. In general nCr = nC(n - r).

Switch the simulation below between "arrange" and "choose" and watch the count drop by r!.

```sim q07-slots
n=5
r=3
how=choose
```

### Two players out of a squad of 11 are to carry the flag together. In how many ways can the two be picked?
level: easy
options: 22 | 55 | 110 | 121
answer: b
check: comb(11, 2)
sim: q07-slots n=11 r=2 how=choose
1. The two carry the flag together: there is no first and second, so order does not matter.
2. Arrangements: 11 × 10 = 110. Each pair was counted twice (AB and BA).
3. 110 ÷ 2 = 11C2 = **55**.
why: Compare it with the captain and vice-captain question: same players, but there the two posts were different.

### A shop sells 5 different fruits. A buyer takes at least one fruit and at most one of each kind. How many different choices can she make?
level: medium
options: 5 | 25 | 31 | 32
answer: c
check: 2 ** 5 - 1
1. Go fruit by fruit: each one is either taken or not, 2 ways.
2. For all 5 fruits: 2 × 2 × 2 × 2 × 2 = 32 ways.
3. One of those ways takes nothing, which is not allowed: 32 - 1 = **31**.
shortcut: The same as 5C1 + 5C2 + 5C3 + 5C4 + 5C5 = 5 + 10 + 10 + 5 + 1 = 31.

## Forming numbers from digits
Numbers are arrangements, because 123 and 321 are different numbers. Fill the places from the one with a rule. Two rules come up again and again:

- A number cannot start with 0, so the first place has one fewer choice when 0 is among the digits.
- An even number ends in 0, 2, 4, 6 or 8, and a number that divides by 5 ends in 0 or 5. Fill the last place first.

Then fill the other places with whatever is left.

### How many 4-digit numbers can be made from the digits 0, 1, 2, 3, 4 and 5 if no digit is used twice?
level: medium
options: 240 | 300 | 360 | 1296
answer: b
check: 5 * perm(5, 3)
1. First place: any digit but 0, so 5 choices.
2. The other three places take any of the 5 digits left, in order: 5 × 4 × 3 = 60.
3. Total = 5 × 60 = **300**.
trap: 360 = 6 × 5 × 4 × 3 counts numbers like 0123, which is only a 3-digit number.

### How many 3-digit even numbers can be made from the digits 1 to 6 if no digit repeats?
level: medium
options: 36 | 60 | 108 | 120
answer: b
check: 3 * perm(5, 2)
sim: q07-slots n=5 r=2 how=arrange
1. Fill the last place first: it must be 2, 4 or 6, so 3 choices.
2. The first two places take any of the 5 digits left, in order: 5 × 4 = 20.
3. Total = 3 × 20 = **60**.
why: The place with the rule goes first. Fill it last and you cannot know how many even digits are still free.

## Words from letters that repeat
How many ways can you arrange the letters of BOOK? If the two Os were different, say O₁ and O₂, there would be 4! = 24 arrangements. But swapping O₁ and O₂ gives the same-looking word: BO₁O₂K and BO₂O₁K both read BOOK. Every word was counted twice, once for each order of the two Os, so the answer is 24 ÷ 2 = 12.

In general, n letters where one letter repeats p times and another q times give n!/(p! × q!) words: each repeated letter divides by the number of ways its copies can swap among themselves. Set "copies" to "tagged" to see the copies as different letters, then back to "same" to see the copies merge.

```sim q07-letters
word=BOOK
copies=tagged
```

### In how many ways can the letters of the word BANANA be arranged?
level: easy
options: 60 | 120 | 360 | 720
answer: a
check: factorial(6) // (factorial(3) * factorial(2))
sim: q07-letters word=BANANA copies=same
1. BANANA has 6 letters: A three times, N twice, B once.
2. Words = 6!/(3! × 2!) = 720/(6 × 2) = **60**.
trap: 120 divides only by 3! for the As and forgets that the two Ns can swap as well.

### In how many ways can the letters of SUCCESS be arranged?
level: medium
options: 420 | 840 | 1260 | 5040
answer: a
check: factorial(7) // (factorial(3) * factorial(2))
sim: q07-letters word=SUCCESS copies=same
1. 7 letters: S three times, C twice, U and E once each.
2. Words = 7!/(3! × 2!) = 5040/12 = **420**.

## Together and never together
When some people must stay together, tie them up as one block. Count the block as one unit, arrange the units, then multiply by the ways the block can be ordered inside. Six people with three of them together: the block plus 3 others is 4 units, 4! = 24 orders, and inside the block 3! = 6 orders, so 24 × 6 = 144.

"Not all together" is the opposite, so it is everything minus together. But "no two together" is stricter: no pair may touch at all. For that, seat the others first and put each of the kept-apart people into a different gap between them.

```sim q07-block
n=6
k=3
```

### In how many ways can the letters of ORANGE be arranged so that the vowels are always together?
level: medium
options: 24 | 120 | 144 | 576
answer: c
check: factorial(4) * factorial(3)
sim: q07-block n=6 k=3
1. The vowels are O, A and E. Tie them into one block.
2. Units: the block, R, N and G, so 4 units in 4! = 24 orders.
3. Inside the block, O, A, E can be in 3! = 6 orders.
4. Total = 24 × 6 = **144**.
trap: 24 forgets that the block itself can be ordered in 6 ways (OAE, AEO, ...).

### In how many ways can 4 boys and 3 girls stand in a row so that no two girls stand next to each other?
level: hard
options: 144 | 720 | 1440 | 4320
answer: c
check: factorial(4) * perm(5, 3)
1. Line the boys up first: 4! = 24 ways. That leaves 5 gaps: _ B _ B _ B _ B _.
2. Each girl takes a different gap, so no two girls touch. The 3 girls are arranged in 5 gaps: 5 × 4 × 3 = 60 ways.
3. Total = 24 × 60 = **1440**.
trap: 4320 = 7! - 5! × 3! only stops all three girls standing together. Two of them could still be side by side.

## Round tables and necklaces
Seat 4 people A, B, C, D round a table. Move everyone one seat to the right and nobody has new neighbours: it is the same seating. Each seating can be turned to n positions, so the n! row orders count each seating n times. Round a table: n!/n = (n - 1)!.

An easy way to see it: sit one person down anywhere. Now the seats are no longer all alike, because they are "first on her left", "second on her left", and so on. The other n - 1 fill those in (n - 1)! ways.

A necklace or a garland can also be turned over, which makes clockwise and anticlockwise the same. That halves it again: (n - 1)!/2. Press play to turn the circle, and with "necklace", flip it too.

```sim q07-circle
n=5
kind=table
```

### In how many ways can 6 people sit round a circular table?
level: easy
options: 60 | 120 | 360 | 720
answer: b
check: factorial(5)
sim: q07-circle n=6 kind=table
1. Round a table, only the order relative to each other counts.
2. (6 - 1)! = 5! = **120**.
trap: 720 = 6! treats the table like a row. 60 halves it as if the table could be turned upside down.

### In how many ways can 8 different beads be put on a necklace?
level: medium
options: 2520 | 5040 | 20160 | 40320
answer: a
check: factorial(7) // 2
sim: q07-circle n=8 kind=necklace
1. In a circle: (8 - 1)! = 7! = 5040.
2. A necklace can be turned over, so each order and its mirror image are one necklace: 5040 ÷ 2 = **2520**.

### In how many ways can 5 men and 5 women sit round a table so that no two women sit side by side?
level: hard
options: 2880 | 5760 | 14400 | 28800
answer: a
check: factorial(4) * factorial(5)
sim: q07-circle n=5 kind=table
1. Seat the men first, round the table: (5 - 1)! = 4! = 24 ways.
2. Between 5 men in a circle there are exactly 5 gaps, and each woman takes one.
3. The gaps are now different places (each is between two named men), so the women go in 5! = 120 ways.
4. Total = 24 × 120 = **2880**.
why: Only the first group is "round the table". Once the men sit, the women fill fixed places, so they get the full 5!.

## At least and at most
"At least 2 women" means 2 or 3 or 4 women. Count each case on its own (choose the women **and** choose the men, so multiply) and then add the cases, because a team falls in one case **or** another.

When the allowed cases are many and the forbidden ones are few, count the other way: all teams minus the teams that break the rule. The bars below show every case; the green ones are allowed. Switch the rule to "at-most" to count the other way.

```sim q07-team
men=6
women=4
size=5
rule=at-least
k=2
```

### A committee of 5 is to be picked from 6 men and 4 women, with at least 2 women on it. In how many ways can it be done?
level: hard
options: 120 | 186 | 252 | 336
answer: b
check: comb(4, 2) * comb(6, 3) + comb(4, 3) * comb(6, 2) + comb(4, 4) * comb(6, 1)
sim: q07-team men=6 women=4 size=5 rule=at-least k=2
1. Allowed cases: 2 women and 3 men, 3 women and 2 men, 4 women and 1 man.
2. 2 women, 3 men: 4C2 × 6C3 = 6 × 20 = 120.
3. 3 women, 2 men: 4C3 × 6C2 = 4 × 15 = 60.
4. 4 women, 1 man: 4C4 × 6C1 = 1 × 6 = 6.
5. Total = 120 + 60 + 6 = **186**.
trap: 336 = 4C2 × 8C3 picks "2 women first, then any 3 of the rest". A team with 3 women is then counted 3 times, once for each pair of its women picked "first".

### A group of 4 is to be picked from 5 men and 3 women, with at most one woman. In how many ways can it be done?
level: medium
options: 30 | 35 | 40 | 70
answer: b
check: comb(5, 4) + comb(3, 1) * comb(5, 3)
sim: q07-team men=5 women=3 size=4 rule=at-most k=1
1. At most one woman means no woman, or exactly one.
2. No woman: 4 of the 5 men, 5C4 = 5.
3. One woman: 3C1 × 5C3 = 3 × 10 = 30.
4. Total = 5 + 30 = **35**.
why: In the simulation the allowed rows are the top two, 0 and 1 woman. 70 = 8C4 is every group with no rule at all.

## Handshakes, diagonals and triangles
At a party of 5, each person shakes hands with the 4 others. That is 5 × 4 = 20 handshakes counted, but each handshake has two people and was counted once from each side. So there are 20 ÷ 2 = 10 handshakes, which is 5C2. Anything made from a pair (a handshake, a line through two points, a match between two teams) is nC2.

A polygon with n corners has nC2 lines joining two corners. n of them are its sides, and the rest are diagonals: nC2 - n. A triangle needs 3 points not on one line, so from n points it is nC3, minus any triples that lie on a line.

```sim q07-shake
n=6
show=handshakes
```

### At a meeting, each of 10 people shakes hands once with every other person. How many handshakes are there?
level: easy
options: 45 | 50 | 90 | 100
answer: a
check: comb(10, 2)
sim: q07-shake n=10 show=handshakes
1. A handshake is a pair of people: 10C2.
2. 10 × 9 ÷ 2 = **45**.
trap: 90 counts each handshake twice, once for each of the two people.

### How many diagonals does a polygon with 12 sides have?
level: medium
options: 54 | 66 | 108 | 132
answer: a
check: comb(12, 2) - 12
sim: q07-shake n=12 show=diagonals
1. Lines joining any two of the 12 corners: 12C2 = 66.
2. 12 of those are the sides, not diagonals.
3. Diagonals = 66 - 12 = **54**.
shortcut: n(n - 3)/2 = 12 × 9 / 2 = 54.

### There are 12 points on a page, and 5 of them lie on one straight line. No other three are on a line. How many triangles can be drawn with corners at these points?
level: hard
options: 185 | 200 | 210 | 220
answer: c
check: comb(12, 3) - comb(5, 3)
1. Any 3 of the 12 points: 12C3 = 220.
2. But 3 points from the 5 on the line make no triangle, just a line: 5C3 = 10 such triples.
3. Triangles = 220 - 10 = **210**.
trap: 220 forgets that three points on one line cannot make a triangle.
