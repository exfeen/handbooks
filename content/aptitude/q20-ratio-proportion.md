title: Ratio and Proportion

A ratio says how many equal parts each thing gets, not how big the parts are. Find what one part is worth and every ratio question, from sharing money to coins in a bag, comes down to one multiplication.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| A ratio | a : b = a parts to b parts | comparing two amounts of the same kind |
| Simplest form | divide both by their HCF | the answer is wanted "in lowest terms" |
| Same units first | 75 cm : 3 m = 75 : 300 | the two amounts are in different units |
| Sharing in a : b : c | one part = total ÷ (a + b + c) | an amount is divided in a ratio |
| Fractions as a ratio | 1/2 : 1/3 : 1/4 = 6 : 4 : 3 (times the LCM) | shares are given as fractions |
| Joining A : B and B : C | make both B's equal (their LCM) | three things compared two at a time |
| Compound ratio | a : b and c : d give ac : bd | multiplying ratios |
| Duplicate, triplicate | a² : b², a³ : b³ | "duplicate ratio of..." |
| Sub-duplicate | √a : √b | "sub-duplicate ratio of..." |
| Proportion | a : b = c : d means a × d = b × c | four numbers in proportion |
| Mean proportional of a, b | √(ab) | a : x = x : b |
| Third proportional to a, b | b² ÷ a | a : b = b : x |
| Fourth proportional to a, b, c | b × c ÷ a | a : b = c : x |
| Direct variation | y ÷ x stays the same | more of one means more of the other |
| Inverse variation | x × y stays the same | more of one means less of the other |

> remember Words first: A **ratio** compares two amounts of the same kind by division. In a : b, a is the **first term** (the antecedent) and b the **second term** (the consequent). The **HCF** (highest common factor) is the biggest number that divides both. Four numbers are **in proportion** when the first two have the same ratio as the last two. In a : b = c : d, a and d are the **extremes** and b and c the **means**.

## What a ratio means
"Boys and girls are in the ratio 3 : 5" does not say there are 3 boys. It says: split the class into groups of the same size, and for every 3 groups of boys there are 5 groups of girls. With 4 children in a group there are 12 boys and 20 girls; with 6 in a group, 18 and 30. The ratio is the same, 3 : 5, every time.

That is why a ratio can be cut down. 12 : 20 and 3 : 5 describe the same split, because dividing both terms by the same number (here 4, their HCF) only changes the size of a part, not how many parts each side has. The simplest form uses the smallest whole numbers.

Two rules before you simplify:

- Both amounts must be in the same unit. 75 cm : 3 m is 75 : 300, not 75 : 3.
- Multiplying or dividing both terms by the same number never changes a ratio. Adding the same number to both does change it.

### What is 48 : 60 in its simplest form?
level: easy
options: 4 : 5 | 5 : 4 | 8 : 10 | 12 : 15
answer: a
check: str(48 // gcd(48, 60)) + " : " + str(60 // gcd(48, 60))
1. The HCF of 48 and 60 is 12.
2. 48 ÷ 12 = 4 and 60 ÷ 12 = 5, so the ratio is **4 : 5**.
trap: 8 : 10 and 12 : 15 are the same ratio, but not in the simplest form.

### What is the ratio of 75 cm to 3 m?
level: easy
options: 1 : 4 | 4 : 1 | 1 : 40 | 25 : 1
answer: a
check: str(75 // gcd(75, 300)) + " : " + str(300 // gcd(75, 300))
1. Same units first: 3 m = 300 cm.
2. 75 : 300. Divide both by 75: **1 : 4**.
trap: 25 : 1 comes from 75 : 3, mixing centimetres with metres.

### If A : B = 2 : 3, what is (3A + 2B) : (4A - B)?
level: medium
options: 12 : 5 | 5 : 12 | 6 : 5 | 13 : 5
answer: a
check: str(3 * 2 + 2 * 3) + " : " + str(4 * 2 - 3)
1. A ratio only fixes the parts, so take A = 2 and B = 3 (any part size gives the same answer).
2. 3A + 2B = 6 + 6 = 12. 4A - B = 8 - 3 = 5.
3. The ratio is **12 : 5**.
why: With A = 2k and B = 3k you get 12k : 5k, and the k cancels. Picking k = 1 is safe.

## Sharing an amount in a ratio
To share ₹1,200 between A and B in the ratio 3 : 5, cut the money into 3 + 5 = 8 equal parts. One part is 1200 ÷ 8 = ₹150. A gets 3 parts, ₹450, and B gets 5 parts, ₹750. Press play to watch the parts being handed out.

When the shares are given as fractions, such as 1/2 : 1/3 : 1/4, turn them into whole numbers first: multiply every term by the LCM of the bottoms (here 12) to get 6 : 4 : 3. When they come as "A gets 2/3 of what B gets", that says A : B = 2 : 3.

```sim q20-split
total=1200
a=3
b=5
```

### Divide ₹1,200 between two people in the ratio 3 : 5. What is the larger share?
level: easy
options: ₹450 | ₹600 | ₹720 | ₹750
answer: d
check: 1200 * 5 / (3 + 5)
sim: q20-split total=1200 a=3 b=5
1. 3 + 5 = 8 parts, so one part = 1200 ÷ 8 = ₹150.
2. The larger share = 5 × 150 = **₹750**.
trap: ₹720 comes from 1200 × 3/5, as if 5 were the whole and not one share of 8 parts.

### ₹7,800 is divided among A, B and C in the ratio 1/2 : 1/3 : 1/4. How much does A get?
level: medium
options: ₹2,600 | ₹3,000 | ₹3,600 | ₹3,900
answer: c
check: 7800 * Fraction(1, 2) / (Fraction(1, 2) + Fraction(1, 3) + Fraction(1, 4))
sim: q20-split total=7800 a=6 b=4 c=3
1. Clear the fractions: multiply each by 12, the LCM of 2, 3 and 4. 1/2 : 1/3 : 1/4 = 6 : 4 : 3.
2. 6 + 4 + 3 = 13 parts, so one part = 7800 ÷ 13 = ₹600.
3. A gets 6 × 600 = **₹3,600**.
trap: ₹3,900 is half of 7800. The fractions do not add up to 1, so 1/2 is not A's share of the money.

### Two numbers are in the ratio 3 : 5. If 9 is taken away from each, the ratio becomes 12 : 23. What is the smaller number?
level: medium
options: 22 | 33 | 44 | 55
answer: b
check: 3 * 9 * (23 - 12) / (23 * 3 - 12 * 5)
1. Let the numbers be 3x and 5x. After taking 9 away: (3x - 9) : (5x - 9) = 12 : 23.
2. Cross-multiply: 23(3x - 9) = 12(5x - 9), so 69x - 207 = 60x - 108.
3. 9x = 99, so x = 11. The smaller number is 3 × 11 = **33**.
4. Check: 24 : 46 = 12 : 23. Right.

### ₹1,360 is shared among A, B and C so that A gets 2/3 of what B gets, and B gets 1/4 of what C gets. How much does C get?
level: medium
options: ₹240 | ₹360 | ₹720 | ₹960
answer: d
check: 1360 * 12 / (2 + 3 + 12)
sim: q20-split total=1360 a=2 b=3 c=12
1. A gets 2/3 of B: A : B = 2 : 3. B gets 1/4 of C: B : C = 1 : 4 = 3 : 12 (to make B equal to 3).
2. So A : B : C = 2 : 3 : 12, which is 17 parts.
3. One part = 1360 ÷ 17 = ₹80. C gets 12 × 80 = **₹960**.

## Joining two ratios
If A : B = 2 : 3 and B : C = 4 : 5, you cannot just write 2 : 3 : 5, because the B in the first ratio is 3 parts and in the second it is 4 parts: the parts are different sizes.

Make the two B's the same number. The LCM of 3 and 4 is 12. Multiply the first ratio by 4 (8 : 12) and the second by 3 (12 : 15). Now B is 12 in both, and A : B : C = 8 : 12 : 15. Press play to watch both ratios stretch until the B's match.

```sim q20-chain
a=2
b1=3
b2=4
c=5
```

### If A : B = 2 : 3 and B : C = 4 : 5, what is A : B : C?
level: easy
options: 2 : 3 : 5 | 8 : 12 : 15 | 8 : 12 : 5 | 6 : 12 : 15
answer: b
check: str(2 * 4) + " : " + str(3 * 4) + " : " + str(5 * 3)
sim: q20-chain a=2 b1=3 b2=4 c=5
1. B is 3 in one ratio and 4 in the other. Make both 12.
2. A : B = 2 : 3 = 8 : 12 (times 4). B : C = 4 : 5 = 12 : 15 (times 3).
3. A : B : C = **8 : 12 : 15**.
trap: 2 : 3 : 5 just glues the ratios together while the two B's are still different sizes.

### If A : B = 3 : 4 and B : C = 6 : 7, what is A : C?
level: medium
options: 1 : 2 | 3 : 7 | 9 : 14 | 14 : 9
answer: c
check: str(3 * 3) + " : " + str(7 * 2)
sim: q20-chain a=3 b1=4 b2=6 c=7
1. Make B the same: the LCM of 4 and 6 is 12.
2. A : B = 9 : 12 and B : C = 12 : 14.
3. So A : C = **9 : 14**.
trap: 3 : 7 skips the B and compares parts of different sizes.

### If A : B : C = 2 : 3 : 4, what is A/B : B/C : C/A?
level: hard
options: 2 : 3 : 4 | 6 : 9 : 8 | 8 : 9 : 12 | 8 : 9 : 24
answer: d
check: str(int(Fraction(2, 3) * 12)) + " : " + str(int(Fraction(3, 4) * 12)) + " : " + str(int(Fraction(4, 2) * 12))
1. Take A = 2, B = 3, C = 4: A/B = 2/3, B/C = 3/4, C/A = 4/2 = 2.
2. Clear the fractions: multiply each by 12 (the LCM of 3 and 4): 8, 9, 24.
3. So A/B : B/C : C/A = **8 : 9 : 24**.

## Compound and duplicate ratios
To **compound** ratios, multiply the first terms together and the second terms together: 2 : 3 and 4 : 5 compound to 8 : 15. It is what happens when two changes act one after the other.

Special names, for a ratio a : b:

- **Duplicate** ratio: a² : b². **Triplicate**: a³ : b³.
- **Sub-duplicate** ratio: √a : √b. **Sub-triplicate**: ∛a : ∛b (cube roots).

These come up when an area or a volume is compared: squares with sides in the ratio 3 : 4 have areas in the duplicate ratio, 9 : 16.

### What is the duplicate ratio of 3 : 4?
level: easy
options: 3 : 4 | 6 : 8 | 9 : 16 | 27 : 64
answer: c
check: str(3 ** 2) + " : " + str(4 ** 2)
1. Duplicate means square each term.
2. 3² : 4² = **9 : 16**.
trap: 6 : 8 doubles each term, which leaves the ratio unchanged. 27 : 64 is the triplicate ratio.

### What is the sub-duplicate ratio of 64 : 81?
level: easy
options: 4 : 9 | 8 : 9 | 32 : 81 | 64 : 81
answer: b
check: str(int(sqrt(64))) + " : " + str(int(sqrt(81)))
1. Sub-duplicate means take the square root of each term.
2. √64 : √81 = **8 : 9**.

### What is the compound ratio of 2 : 3, 6 : 11 and 11 : 2?
level: medium
options: 1 : 2 | 2 : 1 | 4 : 3 | 19 : 16
answer: b
check: str(2 * 6 * 11 // gcd(2 * 6 * 11, 3 * 11 * 2)) + " : " + str(3 * 11 * 2 // gcd(2 * 6 * 11, 3 * 11 * 2))
1. Multiply the first terms: 2 × 6 × 11 = 132. Multiply the second terms: 3 × 11 × 2 = 66.
2. 132 : 66 = **2 : 1**.
trap: 19 : 16 adds the terms. Compounding multiplies.

## Proportion
Four numbers a, b, c, d are **in proportion** when a : b = c : d. Write both ratios as fractions, a/b = c/d, and multiply both sides by b and d: a × d = b × c. In words: the product of the outer two (the extremes) equals the product of the middle two (the means). That one line gives every kind of "proportional":

- **Fourth proportional** to a, b, c: the x in a : b = c : x, so ax = bc and x = bc ÷ a.
- **Third proportional** to a and b: the x in a : b = b : x, so x = b² ÷ a.
- **Mean proportional** of a and b: the x in a : x = x : b, so x² = ab and x = √(ab).

### What is the fourth proportional to 4, 9 and 12?
level: easy
options: 16 | 24 | 27 | 36
answer: c
check: 9 * 12 / 4
1. 4 : 9 = 12 : x.
2. Extremes times extremes = means times means: 4x = 9 × 12 = 108.
3. x = 108 ÷ 4 = **27**.

### What is the mean proportional of 9 and 25?
level: medium
options: 15 | 17 | 34 | 225
answer: a
check: sqrt(9 * 25)
1. 9 : x = x : 25, so x² = 9 × 25 = 225.
2. x = √225 = **15**.
trap: 17 is the ordinary average of 9 and 25. The mean proportional is a square root.

### What is the third proportional to 16 and 24?
level: medium
options: 32 | 36 | 40 | 48
answer: b
check: 24 * 24 / 16
1. 16 : 24 = 24 : x.
2. 16x = 24 × 24 = 576, so x = 576 ÷ 16 = **36**.
why: Each term is 1.5 times the one before: 16, 24, 36.

### What number must be added to each of 6, 14, 18 and 38 so that they are in proportion?
level: hard
options: 1 | 2 | 3 | 4
answer: b
check: (14 * 18 - 6 * 38) / (6 + 38 - 14 - 18)
1. After adding x: (6 + x) : (14 + x) = (18 + x) : (38 + x).
2. Extremes = means: (6 + x)(38 + x) = (14 + x)(18 + x).
3. 228 + 44x + x² = 252 + 32x + x². The x² cancels: 12x = 24, so x = **2**.
4. Check: 8 : 16 = 20 : 40, both 1 : 2. Right.

## Coins in a bag
"A bag has ₹1, 50 p and 25 p coins in the ratio 2 : 3 : 4" is a ratio of **numbers of coins**, but the total given is a **value** in rupees. Bridge the two with a set: one set is 2 coins of ₹1, 3 of 50 p and 4 of 25 p, worth 2 + 1.50 + 1 = ₹4.50. The bag is a pile of identical sets, so the number of sets is the total value ÷ ₹4.50.

Read carefully which ratio you are given. If the **values** are in a ratio, share the money first, then divide each share by that coin's value.

```sim q20-coins
n1=2
n2=3
n3=4
total=54
```

### A bag has ₹1, 50 p and 25 p coins in the ratio 2 : 3 : 4. Altogether they are worth ₹54. How many 50 p coins are there?
level: medium
options: 12 | 24 | 36 | 48
answer: c
check: 54 / (2 * 1 + 3 * 0.5 + 4 * 0.25) * 3
sim: q20-coins n1=2 n2=3 n3=4 total=54
1. One set: 2 × ₹1 + 3 × ₹0.50 + 4 × ₹0.25 = 2 + 1.50 + 1 = ₹4.50.
2. Number of sets = 54 ÷ 4.50 = 12.
3. 50 p coins = 3 × 12 = **36**.
trap: 12 is the number of sets, not of coins.

### A bag has ₹1, 50 p and 25 p coins whose values are in the ratio 5 : 6 : 8. The total is ₹380. How many 50 p coins are there?
level: hard
options: 120 | 180 | 240 | 640
answer: c
check: 380 * 6 / (5 + 6 + 8) / 0.5
1. This time the values are in the ratio, so share the money: 5 + 6 + 8 = 19 parts, and one part = 380 ÷ 19 = ₹20.
2. The 50 p coins are worth 6 × 20 = ₹120.
3. Each is worth ₹0.50, so there are 120 ÷ 0.50 = **240** coins.
trap: 120 is the value of the 50 p coins in rupees, not how many there are.

## Direct and inverse variation
Two amounts **vary directly** when doubling one doubles the other: more pens cost more money. Then y ÷ x stays the same, and the graph is a straight line through zero.

Two amounts **vary inversely** when doubling one halves the other: more workers need fewer days, a faster car needs less time. Then x × y stays the same. In the drawing, the inverse case shows each pair as a box of width x and height y: the boxes change shape but keep the same area.

To decide which one you have, ask: "if one goes up, does the other go up or down?"

```sim q20-vary
mode=inversely
x1=5
y1=12
x=15
```

### 8 pens cost ₹96. What do 15 pens cost?
level: easy
options: ₹120 | ₹150 | ₹180 | ₹192
answer: c
check: 96 / 8 * 15
sim: q20-vary mode=directly x1=8 y1=96 x=15
1. More pens cost more: direct variation, so the cost of one pen stays the same.
2. One pen: 96 ÷ 8 = ₹12.
3. 15 pens: 15 × 12 = **₹180**.

### y varies inversely with x, and y = 12 when x = 5. What is y when x = 15?
level: medium
options: 4 | 6 | 15 | 36
answer: a
check: 12 * 5 / 15
sim: q20-vary mode=inversely x1=5 y1=12 x=15
1. Inversely: x × y stays the same, and 5 × 12 = 60.
2. When x = 15: y = 60 ÷ 15 = **4**.
trap: 36 treats it as direct variation (12 × 3).

### The price of a diamond varies as the square of its weight. A diamond worth ₹40,000 breaks into two pieces whose weights are in the ratio 1 : 3. How much value is lost?
level: hard
options: ₹10,000 | ₹15,000 | ₹20,000 | ₹25,000
answer: b
check: 40000 - 40000 * (1 ** 2 + 3 ** 2) / (1 + 3) ** 2
1. Let the weights be 1 and 3 parts: the whole stone was 4 parts.
2. Price goes as the square of the weight: the whole was worth 4² = 16 units, the pieces 1² = 1 and 3² = 9 units.
3. 16 units = ₹40,000, so 1 unit = ₹2,500. The pieces are worth 10 units = ₹25,000.
4. Loss = 40,000 - 25,000 = **₹15,000**.
trap: ₹25,000 is what the pieces are worth, not what was lost.
