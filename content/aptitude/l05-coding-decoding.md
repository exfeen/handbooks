title: Coding and Decoding

A code is a rule that turns a word into something else: move every letter on by two, write the word backwards, swap each letter for a number. Find the rule from the example you are given, check it on every letter, then use it on the new word.

## Cheat sheet
| Rule | How it works | Use it when |
| --- | --- | --- |
| Letter positions | A = 1, B = 2, up to Z = 26 | almost every code is built on them |
| EJOTY | E = 5, J = 10, O = 15, T = 20, Y = 25 | finding any position fast: K is one after J, so 11 |
| Position from the end | 27 - position | "the 8th letter from Z" is letter 19, S |
| Opposite letters | A and Z, B and Y, M and N: positions add to 27 | the code letter is as far from Z as the word letter is from A |
| Moving letters | add or take away the same number each time, going round from Z to A | CAT to DBU is +1 |
| Growing moves | +1, +2, +3... on the letters in turn | the gaps grow by one letter at a time |
| Writing backwards | read the word from its last letter | PENCIL to LICNEP |
| Letters as numbers | the code is the positions, their sum, or their squares | a word turns into digits |
| Substitution | each letter or word stands for another | "sky is called sea" questions |
| Sentence codes | a word's code is the code common to every sentence that has the word | three or four coded sentences |

> remember Words first: The **position** of a letter is its place in the alphabet, from A = 1 to Z = 26. To **code** a word is to turn it into its code; to **decode** is to go back from the code to the word. The **opposite** letter of A is Z, of B is Y, and so on: the alphabet folded in half.

## Letter positions and EJOTY
Most codes move letters by their positions, so you need to know the position of any letter quickly. Counting from A every time is slow. Learn five landmarks instead: **E J O T Y** are 5, 10, 15, 20 and 25. Then any letter is a step or two from a landmark: K is one after J, so K = 11. R is three after O, so R = 18.

The opposite of a letter is the letter as far from Z as it is from A. Write A to M on one line and Z back to N below it: every column is a pair. Since A (1) sits over Z (26), B (2) over Y (25), and so on, every pair adds to 27. So the opposite of a letter at position n is at 27 - n, and the position of a letter counted from Z is also 27 - n.

Tap any letter: the drawing shows its position, its nearest EJOTY landmark and its opposite.

```sim l05-strip
n=11
```

### What is the 18th letter of the English alphabet?
level: easy
options: Q | R | S | P
answer: b
check: "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[18 - 1]
sim: l05-strip n=18
1. The landmark below 18 is O = 15.
2. 18 is 3 after 15: P (16), Q (17), **R** (18).

### Which letter is 7th to the left of the 20th letter from the left?
level: medium
options: L | M | N | S
answer: b
check: "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[20 - 7 - 1]
sim: l05-strip n=13
1. The 20th letter from the left is T (a landmark).
2. 7th to the left means 7 places back: 20 - 7 = 13.
3. Letter 13 is **M**.
trap: N is what you get by counting T itself as the first of the 7 places.

### If the alphabet is written backwards, starting with Z, which letter is 8th?
level: easy
options: R | S | T | H
answer: b
check: "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[27 - 8 - 1]
sim: l05-strip n=19
1. Counting from Z, the 8th letter is at position 27 - 8 = 19 from the front.
2. Letter 19 is one before T (20): **S**.
trap: H is the 8th letter from A, the wrong end.

## Moving letters forward and back
The most common code moves every letter by the same number of places. To find the number, compare the first letter of the word with the first letter of its code, then check it on two more letters. CAT becomes DBU: C to D is +1, A to B is +1, T to U is +1.

Going past Z, start again at A: Y + 3 is B (Z, A, B). Going back before A, continue from Z: B - 3 is Y. Some codes change the move from letter to letter, most often +1, +2, +3 and so on.

Press play to watch each letter walk along the alphabet. Change the move and the kind of code with the buttons.

```sim l05-shift
word=CAT
k=1
```

### If CAT is written as DBU in a code, how is DOG written in that code?
level: easy
options: EPH | CNF | EPG | DPH
answer: a
check: "".join(["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[("ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) + 1) % 26] for c in "DOG"])
sim: l05-shift word=DOG k=1 mode=move
1. C to D, A to B, T to U: each letter moves 1 place forward.
2. D + 1 = E, O + 1 = P, G + 1 = H: **EPH**.

### In a code, MANGO is written as OCPIQ. How is APPLE written in that code?
level: easy
options: CRRNG | BQQMF | CRRMG | CQQNG
answer: a
check: "".join(["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[("ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) + 2) % 26] for c in "APPLE"])
sim: l05-shift word=APPLE k=2 mode=move
1. M to O is +2. Check: A to C is +2, N to P is +2. Every letter moves 2 places forward.
2. A + 2 = C, P + 2 = R, P + 2 = R, L + 2 = N, E + 2 = G: **CRRNG**.

### In a code, TABLE is written as QXYIB. How is CHAIR written in that code?
level: medium
options: ZEXFO | FKDLU | ZEYFO | AFXGO
answer: a
check: "".join(["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[("ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) - 3) % 26] for c in "CHAIR"])
sim: l05-shift word=CHAIR k=-3 mode=move
1. T to Q is 3 back. Check: A to X is 3 back going round (Z, Y, X), B to Y is 3 back.
2. C - 3 goes round: B, A, Z. So C becomes Z.
3. H - 3 = E, A - 3 = X, I - 3 = F, R - 3 = O.
4. The code is **ZEXFO**.
trap: FKDLU moves 3 forward. Always check the direction on a letter that does not wrap round.

### In a code, FIRE is written as GKUI. How is WATER written in that code?
level: hard
options: XCWIW | XBUFS | XCWHV | YCWIW
answer: a
check: "".join(["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[("ABCDEFGHIJKLMNOPQRSTUVWXYZ".index("WATER"[i]) + i + 1) % 26] for i in range(5)])
sim: l05-shift word=WATER k=1 mode=growing
1. F to G is +1, I to K is +2, R to U is +3, E to I is +4. The move grows by one each letter.
2. WATER has five letters, so the moves are +1, +2, +3, +4, +5.
3. W + 1 = X, A + 2 = C, T + 3 = W, E + 4 = I, R + 5 = W: **XCWIW**.
trap: XBUFS uses +1 on every letter, the rule from the first letter only.

## The opposite letter
Another common code swaps each letter for its opposite: A for Z, B for Y, C for X. The pair always adds to 27, so the code for the letter at position n is the letter at 27 - n. You can spot this code because coding twice gives back the word, and the first letters of the alphabet turn into the last ones.

In the drawing, pick "opposite" to see every letter jump to its partner.

### In a code, each letter is replaced by its opposite letter (A by Z, B by Y, and so on). How is LIGHT written?
level: easy
options: ORTSG | OSTSG | MJHIU | ORTHG
answer: a
check: "".join(["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[25 - "ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c)] for c in "LIGHT"])
sim: l05-shift word=LIGHT mode=opposite
1. L is 12, and 27 - 12 = 15: O.
2. I is 9: 27 - 9 = 18, R. G is 7: 20, T. H is 8: 19, S. T is 20: 7, G.
3. The code is **ORTSG**.

### In a code, GOLD is written as TLOW. How is SILVER written in that code?
level: medium
options: HROEVI | HRPEVI | TJMWFS | HROVEI
answer: a
check: "".join(["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[25 - "ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c)] for c in "SILVER"])
sim: l05-shift word=SILVER mode=opposite
1. Find the rule: G (7) and T (20) add to 27, O (15) and L (12) add to 27. It is the opposite-letter code.
2. S (19) to 8, H. I (9) to 18, R. L (12) to 15, O. V (22) to 5, E. E (5) to 22, V. R (18) to 9, I.
3. The code is **HROEVI**.
why: A move of a fixed number cannot explain GOLD to TLOW: G moves 13 forward but O moves 3 back.

## Words written backwards
Some codes only change the order of the letters. The plainest writes the whole word backwards. Others split the word into halves and write each half backwards, or write it backwards and then move each letter. Look at the first and last letters of the code: if they are the word's last and first letters, the word has been turned round.

### If PENCIL is written as LICNEP in a code, how is ERASER written in that code?
level: easy
options: RESARE | RESAER | ERASER | RESRAE
answer: a
check: "ERASER"[::-1]
sim: l05-shift word=ERASER k=0 mode=backwards
1. LICNEP is PENCIL read from the last letter to the first.
2. ERASER read from the end: R, E, S, A, R, E: **RESARE**.

### In a code, DOCUMENT is written as UCODTNEM. How is TRIANGLE written in that code?
level: medium
options: AIRTELGN | ELGNAIRT | AIRTNGLE | TRIAELGN
answer: a
check: "TRIANGLE"[:4][::-1] + "TRIANGLE"[4:][::-1]
1. Split DOCUMENT into halves: DOCU and MENT.
2. DOCU backwards is UCOD, MENT backwards is TNEM. Together: UCODTNEM. Each half is written backwards.
3. TRIANGLE: TRIA becomes AIRT, NGLE becomes ELGN: **AIRTELGN**.

### In a code, SMILE is written as FMJNT. How is BREAD written in that code?
level: hard
options: EBFSC | CSFBE | DAERB | EBFSD
answer: a
check: "".join(["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[("ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) + 1) % 26] for c in "BREAD"[::-1]])
sim: l05-shift word=BREAD k=1 mode=backwards
1. The code ends in T, which is S + 1, and starts with F, which is E + 1. So the word was turned round and every letter moved on by 1.
2. Check: SMILE backwards is ELIMS, and ELIMS + 1 is FMJNT. Right.
3. BREAD backwards is DAERB. Move each letter on by 1: **EBFSC**.
trap: CSFBE moves the letters but forgets to turn the word round.

## Letters as numbers
A word can become a number in several ways. Look at the example and test the plainest ideas first:

- each letter written as its position (BAG = 2, 1, 7, written 217),
- the positions added up (CAB = 3 + 1 + 2 = 6),
- the positions squared (ACE = 1, 9, 25, written 1925).

### If CAB is coded as 6, what is the code for DEAF?
level: easy
options: 14 | 15 | 16 | 17
answer: c
check: sum(["ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) + 1 for c in "DEAF"])
1. C = 3, A = 1, B = 2, and 3 + 1 + 2 = 6. The code is the sum of the positions.
2. DEAF: 4 + 5 + 1 + 6 = **16**.

### If BAG is coded as 217, what is the code for HIDE?
level: easy
options: 8945 | 8954 | 9845 | 8935
answer: a
check: "".join([str("ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) + 1) for c in "HIDE"])
1. B = 2, A = 1, G = 7: each letter is written as its position.
2. H = 8, I = 9, D = 4, E = 5: **8945**.

### If ACE is coded as 1925, what is the code for BID?
level: hard
options: 48116 | 294 | 41681 | 4816
answer: a
check: "".join([str(("ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) + 1) ** 2) for c in "BID"])
1. A = 1, C = 3, E = 5. The code 1925 is 1, 9, 25: the squares of the positions.
2. B = 2, I = 9, D = 4. Their squares are 4, 81 and 16.
3. Written side by side: **48116**.
trap: 294 is the positions without squaring them. Check the rule on every letter of the example: 1 alone could be 1 or 1², but 9 and 25 can only be squares.

### If A = 1 and FAT = 27, what is FAITH?
level: medium
options: 40 | 42 | 44 | 46
answer: c
check: sum(["ABCDEFGHIJKLMNOPQRSTUVWXYZ".index(c) + 1 for c in "FAITH"])
1. F = 6, A = 1, T = 20, and 6 + 1 + 20 = 27. The code is the sum of the positions.
2. FAITH: 6 + 1 + 9 + 20 + 8 = **44**.

## Substitution
In a substitution code each letter, or each word, simply stands for another. There is no counting: build a table from the example and look things up in it.

When whole words are swapped ("sky is called sea"), answer with the code word. If fish live in water, and water is called air, the answer is "air".

### If ROSE is coded as 6821 and CHAIR as 73456, what is the code for SEARCH?
level: medium
options: 214673 | 241673 | 214763 | 215673
answer: a
check: "SEARCH".translate("".maketrans("ROSECHAI", "68217345"))
1. From ROSE = 6821: R = 6, O = 8, S = 2, E = 1.
2. From CHAIR = 73456: C = 7, H = 3, A = 4, I = 5, R = 6 (R = 6 again, so the table agrees).
3. SEARCH: S = 2, E = 1, A = 4, R = 6, C = 7, H = 3: **214673**.

### If sky is called sea, sea is called water, water is called air and air is called cloud, where do fish live?
level: easy
options: Sea | Water | Air | Cloud
answer: c
check: ["sea", "water", "air", "cloud"][["sky", "sea", "water", "air"].index("water")]
1. Fish live in water.
2. In this code, water is called air. So the answer is **Air**.
trap: Water is the real answer, but the question wants the code word for it.

## Sentence codes
Here several short sentences are coded word by word, and the codes are jumbled, not in the same order as the words. The key idea: a word that appears in two sentences must have a code that appears in both codes. So:

1. For a word, find every sentence that has it.
2. Keep only the codes common to all of those sentences.
3. Cross out codes you already know belong to other words. What is left is the code.

Tap a word in the sentences below to see the codes it could have.

```sim l05-words
set=A
```

### In a code, "green tea is hot" is "pa ki ro mu", "tea was hot" is "ki ne mu" and "hot green leaf" is "mu pa so". What is the code for "tea"?
level: medium
options: ki | mu | pa | ne
answer: a
check: ((set("pa ki ro mu".split()) & set("ki ne mu".split())) - (set("pa ki ro mu".split()) & set("ki ne mu".split()) & set("mu pa so".split()))).pop()
sim: l05-words set=A word=tea
1. "tea" is in the first two sentences. The codes in both are ki and mu.
2. "hot" is in all three sentences, and the only code in all three is mu. So hot = mu.
3. That leaves **ki** for tea.

### In the same code ("green tea is hot" is "pa ki ro mu", "tea was hot" is "ki ne mu", "hot green leaf" is "mu pa so"), which word is coded as "so"?
level: hard
options: green | hot | leaf | was
answer: c
check: (set("hot green leaf".split()) - set("green tea is hot".split()) - set("tea was hot".split())).pop()
sim: l05-words set=A word=leaf
1. "so" appears only in the third sentence, "hot green leaf".
2. hot = mu (the code in all three sentences) and green = pa (the code shared by the first and third).
3. The only word of the third sentence that is in no other sentence is the one left for so: **leaf**.
