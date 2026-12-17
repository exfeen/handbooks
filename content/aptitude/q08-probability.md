title: Probability

A probability is a share: the number of outcomes you want divided by the number of outcomes that can happen, when every outcome is equally likely. Write the outcomes down (or count them), and most questions are one division.

## Cheat sheet
| Rule | Write it as | Use it when |
| --- | --- | --- |
| The basic rule | P = favourable ÷ total | every outcome is equally likely |
| Range | 0 ≤ P ≤ 1 | 0 is impossible, 1 is certain |
| Complement | P(not A) = 1 - P(A) | "at least one", or the opposite is easier to count |
| Or, cannot both happen | P(A or B) = P(A) + P(B) | a die shows 1 or 2 |
| Or, can both happen | P(A or B) = P(A) + P(B) - P(A and B) | a king or a heart |
| And, independent | P(A and B) = P(A) × P(B) | a coin and a die; draws put back |
| And, one after another | P(A) × P(B after A) | draws not put back |
| Conditional | P(A given B) = outcomes in both ÷ outcomes in B | you are told something already happened |
| Odds in favour a : b | P = a/(a + b) | the question gives odds |
| Coins | n coins: 2^n outcomes | tossing coins |
| Two dice | 6 × 6 = 36 outcomes | throwing two dice |
| A pack of cards | 52 cards: 4 suits × 13 | drawing cards |

> remember Words first: An **experiment** is something with a chance result, like a toss. An **outcome** is one possible result. The **sample space** is the list of all outcomes. An **event** is the outcomes you are asking about ("an even number" is the event 2, 4, 6). **Favourable** outcomes are the ones in the event. Two events are **independent** when one tells you nothing about the other. **With replacement** means the ball or card goes back before the next draw.

## Favourable over total
Throw a die. Six faces can come up: 1, 2, 3, 4, 5, 6. That list is the sample space. "An even number" happens on 2, 4 or 6: three favourable outcomes. So P(even) = 3/6 = 1/2.

This works only because the six faces are equally likely. "I either win the lottery or I do not" is two outcomes, but not equally likely, so the chance is not 1/2.

What does 1/6 really mean? Not that one throw in every six is a 6. It means that over many throws, the share of 6s gets closer and closer to 1/6. Press play below and watch the share settle on the red line. Press "new run" for a different set of throws: the start wanders, the end does not.

```sim q08-trials
event=six
n=600
```

### A die is thrown once. What is the probability that it shows a number greater than 4?
level: easy
options: 1/6 | 1/3 | 1/2 | 2/3
answer: b
check: Fraction(2, 6)
1. Total outcomes: 1, 2, 3, 4, 5, 6, so 6.
2. Greater than 4: only 5 and 6, so 2 favourable.
3. P = 2/6 = **1/3**.
trap: "Greater than 4" does not include 4. With 4 it would be 3/6.

## Coins
One coin: H or T, 2 outcomes. Two coins: each outcome of the first goes with each of the second, so 2 × 2 = 4: HH, HT, TH, TT. Three coins: 2 × 2 × 2 = 8. Write them out in order when you are unsure; it takes seconds and stops mistakes.

HT and TH are different outcomes: the first coin is heads in one and tails in the other. People who merge them get 3 outcomes (two heads, one of each, two tails), but those three are not equally likely: "one of each" happens two ways.

### Two coins are tossed. What is the probability of getting at least one head?
level: easy
options: 1/4 | 1/2 | 2/3 | 3/4
answer: d
check: Fraction(3, 4)
1. Outcomes: HH, HT, TH, TT, so 4.
2. At least one head: HH, HT, TH, so 3.
3. P = **3/4**.
trap: 2/3 comes from counting only 3 outcomes (two heads, one head, no head), which are not equally likely.

### Three coins are tossed. What is the probability of exactly two heads?
level: medium
options: 1/4 | 3/8 | 1/2 | 2/3
answer: b
check: Fraction(comb(3, 2), 2 ** 3)
1. Total: 2 × 2 × 2 = 8 outcomes.
2. Exactly two heads: HHT, HTH, THH, so 3 (the tail can be any one of the 3 coins).
3. P = **3/8**.

## Two dice: the 36 outcomes
Throw two dice, say a blue one and a red one. Each of the 6 blue faces goes with each of the 6 red faces: 36 outcomes, all equally likely. (2, 5) and (5, 2) are different outcomes, just as HT and TH were.

Sums are not equally likely. A sum of 7 comes from (1,6), (2,5), (3,4), (4,3), (5,2), (6,1): six ways. A sum of 2 comes only from (1,1). Pick an event below and count the shaded squares.

```sim q08-dice
event=sum
s=7
```

### Two dice are thrown. What is the probability that the sum is 7?
level: easy
options: 1/12 | 1/9 | 1/6 | 7/36
answer: c
check: Fraction(6, 36)
sim: q08-dice event=sum s=7
1. Total: 6 × 6 = 36 outcomes.
2. Sum 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1), so 6.
3. P = 6/36 = **1/6**.

### Two dice are thrown. What is the probability that the sum is 9 or more?
level: medium
options: 1/6 | 2/9 | 5/18 | 1/3
answer: c
check: Fraction(4 + 3 + 2 + 1, 36)
sim: q08-dice event=sum-or-more s=9
1. Sum 9: (3,6), (4,5), (5,4), (6,3), so 4 ways.
2. Sum 10: (4,6), (5,5), (6,4), so 3. Sum 11: (5,6), (6,5), so 2. Sum 12: (6,6), so 1.
3. Favourable: 4 + 3 + 2 + 1 = 10. P = 10/36 = **5/18**.

## The complement: 1 minus the opposite
Every outcome is either in the event or not, so P(A) + P(not A) = 1. When the event is messy and its opposite is simple, count the opposite and take it from 1.

"At least one" questions are the classic case. "At least one six in two throws" means one six or two sixes; its opposite is "no six at all", which is easy: 5/6 for each die, so 25/36 for both.

### Two dice are thrown. What is the probability that the product of the two numbers is even?
level: medium
options: 1/4 | 1/2 | 3/4 | 5/6
answer: c
check: 1 - Fraction(3 * 3, 36)
sim: q08-dice event=both-odd s=7
1. A product is odd only when both numbers are odd. Count that instead.
2. Both odd: 3 odd faces × 3 odd faces = 9 of the 36 outcomes.
3. P(even product) = 1 - 9/36 = 27/36 = **3/4**.
why: The shaded squares are the opposite event. Everything else is the answer.

### A die is thrown twice. What is the probability of getting at least one six?
level: medium
options: 1/6 | 1/3 | 11/36 | 25/36
answer: c
check: 1 - Fraction(5, 6) ** 2
sim: q08-dice event=has-a-6 s=7
1. Opposite: no six in either throw. Each throw misses the six with probability 5/6.
2. P(no six) = 5/6 × 5/6 = 25/36.
3. P(at least one six) = 1 - 25/36 = **11/36**.
trap: 1/6 + 1/6 = 1/3 counts the double six (6, 6) twice.

## A pack of 52 cards
Many questions use a standard pack of playing cards, so here is what is in it.

- 52 cards in 4 **suits** of 13 cards each: spades ♠, clubs ♣, hearts ♥ and diamonds ♦.
- Spades and clubs are black (26 cards). Hearts and diamonds are red (26 cards).
- Each suit has the same 13 ranks: ace (A), 2, 3, 4, 5, 6, 7, 8, 9, 10, jack (J), queen (Q) and king (K).
- So there are 4 of each rank: 4 aces, 4 kings, and so on.
- **Face cards** (also called court cards) are the jack, queen and king: 3 per suit, 12 in all. An ace is not a face card.

Pick an event below to see its cards shaded.

```sim q08-cards
event=face
```

### One card is drawn from a well-shuffled pack of 52. What is the probability that it is a king?
level: easy
options: 1/52 | 1/13 | 1/4 | 4/13
answer: b
check: Fraction(4, 52)
sim: q08-cards event=king
1. There are 4 kings, one in each suit.
2. P = 4/52 = **1/13**.

### One card is drawn from a pack of 52. What is the probability that it is a face card?
level: medium
options: 1/13 | 3/13 | 4/13 | 3/52
answer: b
check: Fraction(3 * 4, 52)
sim: q08-cards event=face
1. Face cards are J, Q and K: 3 in each of the 4 suits, so 12.
2. P = 12/52 = **3/13**.
trap: 4/13 counts the aces too. An ace is not a face card.

## "Or": add, then take away the overlap
If two events cannot happen together (a die shows 1, or it shows 2), the favourable outcomes simply add: P(1 or 2) = 1/6 + 1/6 = 1/3.

If they can happen together, adding counts the shared outcomes twice. Take them away once: P(A or B) = P(A) + P(B) - P(A and B). The cards make it easy to see: 13 hearts and 4 kings are 17 cards, but the king of hearts is in both lists, so there are only 16 different cards.

```sim q08-cards
event=king-or-heart
```

### One card is drawn from a pack of 52. What is the probability that it is a king or a heart?
level: medium
options: 1/4 | 4/13 | 17/52 | 5/13
answer: b
check: Fraction(13 + 4 - 1, 52)
sim: q08-cards event=king-or-heart
1. Hearts: 13. Kings: 4.
2. The king of hearts is in both, so it was counted twice: 13 + 4 - 1 = 16 cards.
3. P = 16/52 = **4/13**.
trap: 17/52 counts the king of hearts twice.

### A number is picked at random from 1 to 20. What is the probability that it divides by 3 or by 5?
level: medium
options: 2/5 | 9/20 | 1/2 | 11/20
answer: b
check: Fraction(20 // 3 + 20 // 5 - 20 // 15, 20)
1. Divide by 3: 3, 6, 9, 12, 15, 18, so 6 numbers.
2. Divide by 5: 5, 10, 15, 20, so 4 numbers.
3. Both (divide by 15): just 15, counted in each list.
4. Favourable: 6 + 4 - 1 = 9. P = **9/20**.

## "And": multiply
Toss a coin and throw a die. The coin does not care what the die does: the two are independent. There are 2 × 6 = 12 outcomes, and "a head and a six" is one of them: 1/12, which is exactly 1/2 × 1/6. For independent events, P(A and B) = P(A) × P(B).

### A coin is tossed and a die is thrown. What is the probability of getting a head and a six?
level: easy
options: 1/12 | 1/8 | 1/6 | 2/3
answer: a
check: Fraction(1, 2) * Fraction(1, 6)
1. The coin and the die are independent, so multiply.
2. P(head) × P(six) = 1/2 × 1/6 = **1/12**.
trap: 2/3 = 1/2 + 1/6 adds, which is the rule for "or", not "and".

### A can hit a target with probability 1/3 and B with probability 1/4. Both shoot once, independently. What is the probability that the target is hit?
level: hard
options: 1/12 | 1/2 | 7/12 | 2/3
answer: b
check: 1 - (1 - Fraction(1, 3)) * (1 - Fraction(1, 4))
1. "Hit" means hit by A, or B, or both. Its opposite is simpler: both miss.
2. A misses with 1 - 1/3 = 2/3, B misses with 1 - 1/4 = 3/4.
3. Both miss: 2/3 × 3/4 = 1/2.
4. P(hit) = 1 - 1/2 = **1/2**.
trap: 7/12 = 1/3 + 1/4 counts the times both hit twice.

## Balls from a bag, with and without putting back
A bag has 3 red and 5 blue balls. Draw one: P(red) = 3/8.

Now draw two, one after the other. If the first ball is **put back**, the bag is the same for the second draw, and P(both red) = 3/8 × 3/8 = 9/64. If it is **kept out**, the second draw sees a smaller bag: after a red, 2 red are left out of 7. Then P(both red) = 3/8 × 2/7 = 6/56 = 3/28.

A tree shows it: multiply along a branch for "this and then that", and add the ends of the branches you want for "or". Drawing two balls "together" (at once) is the same as drawing them one after the other without putting back.

```sim q08-bag
red=3
blue=5
how=keep-out
```

### A bag has 3 red and 5 blue balls. One ball is taken at random. What is the probability that it is red?
level: easy
options: 3/5 | 3/8 | 5/8 | 1/3
answer: b
check: Fraction(3, 3 + 5)
sim: q08-trials event=red-ball n=600
1. Total: 3 + 5 = 8 balls.
2. Favourable: 3 red. P = **3/8**.
trap: 3/5 divides by the blue balls only. The total is all the balls.

### A bag has 3 red and 5 blue balls. A ball is drawn, put back, and a second ball is drawn. What is the probability that both are red?
level: medium
options: 3/28 | 9/64 | 3/16 | 6/8
answer: b
check: Fraction(3, 8) * Fraction(3, 8)
sim: q08-bag red=3 blue=5 how=put-back
1. First red: 3/8.
2. The ball goes back, so the second draw is the same bag: 3/8 again.
3. Both red: 3/8 × 3/8 = **9/64**.

### A bag has 3 red and 5 blue balls. Two balls are drawn one after the other without putting back. What is the probability that both are red?
level: medium
options: 3/28 | 9/64 | 3/32 | 1/4
answer: a
check: Fraction(3, 8) * Fraction(2, 7)
sim: q08-bag red=3 blue=5 how=keep-out
1. First red: 3/8.
2. Now 7 balls are left, and only 2 of them are red: 2/7.
3. Both red: 3/8 × 2/7 = 6/56 = **3/28**.
shortcut: Counting groups gives the same: 3C2 / 8C2 = 3/28.

### A bag has 4 red and 6 blue balls. Two balls are drawn together. What is the probability that one is red and one is blue?
level: hard
options: 4/15 | 6/25 | 12/25 | 8/15
answer: d
check: Fraction(comb(4, 1) * comb(6, 1), comb(10, 2))
sim: q08-bag red=4 blue=6 how=keep-out
1. Pairs in all: 10C2 = 45.
2. One red and one blue: 4 × 6 = 24 pairs.
3. P = 24/45 = **8/15**.
why: On the tree it is red then blue plus blue then red: 4/10 × 6/9 + 6/10 × 4/9 = 24/90 + 24/90 = 8/15. 4/15 is only one of the two branches.

### Two cards are drawn one after the other from a pack of 52, without putting the first back. What is the probability that both are aces?
level: hard
options: 1/169 | 1/221 | 1/663 | 1/13
answer: b
check: "1/221" if Fraction(4, 52) * Fraction(3, 51) == Fraction(1, 221) else "no"
sim: q08-cards event=ace
1. First card an ace: 4/52.
2. One ace is gone, 51 cards are left with 3 aces: 3/51.
3. Both: 4/52 × 3/51 = 12/2652 = **1/221**.
trap: 1/169 = 1/13 × 1/13 is the answer only if the first card is put back.

## Conditional probability: when you already know something
Sometimes the question tells you part of the result. Then the outcomes that do not fit are gone. Count only among the outcomes that are still possible.

Two dice show a total of 8. There are now only 5 outcomes: (2,6), (3,5), (4,4), (5,3), (6,2). The chance that a 3 is showing is 2 of these 5, so 2/5, not 11/36. Written as a rule: P(A given B) = outcomes in both A and B ÷ outcomes in B.

```sim q08-dice
event=sum
s=8
```

### Two dice are thrown and the sum is 8. What is the probability that one of the dice shows 3?
level: hard
options: 1/18 | 2/11 | 1/3 | 2/5
answer: d
check: Fraction(2, 5)
sim: q08-dice event=sum s=8
1. You know the sum is 8, so only these outcomes are left: (2,6), (3,5), (4,4), (5,3), (6,2). That is 5.
2. A 3 shows in (3,5) and (5,3): 2 of them.
3. P = **2/5**.
trap: 2/36 = 1/18 forgets that the sum is already known to be 8.

### A family has two children, and at least one of them is a boy. What is the probability that both are boys?
level: hard
options: 1/4 | 1/3 | 1/2 | 2/3
answer: b
check: Fraction(1, 3)
1. Two children, in birth order: BB, BG, GB, GG, all equally likely.
2. At least one boy rules out GG. Left: BB, BG, GB.
3. Both boys is 1 of these 3: **1/3**.
trap: 1/2 treats "the other child" as one known child, but you were not told which child is the boy.

## Odds
Odds compare the ways to win with the ways to lose, not with the total. Odds in favour of 3 : 5 means 3 winning outcomes for every 5 losing ones, so 8 outcomes in all and P(win) = 3/8. Odds against 3 : 5 is the other way round: P(win) = 5/8.

### The odds in favour of an event are 3 : 5. What is the probability that it happens?
level: easy
options: 3/5 | 3/8 | 5/8 | 2/5
answer: b
check: Fraction(3, 3 + 5)
1. Odds in favour 3 : 5 means 3 ways for, 5 ways against.
2. Total: 3 + 5 = 8. P = **3/8**.
trap: 3/5 divides by the ways against instead of the total.
