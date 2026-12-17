title: Syllogism

A syllogism gives you statements about groups (All, Some, No) and asks which conclusions must be true. Draw every way the groups could sit, and a conclusion follows only if it is true in every single drawing.

## Cheat sheet
| Statement | It means | Use it when |
| --- | --- | --- |
| All A are B | every A is inside B; B may have more | drawing: the A circle sits inside B (or A and B are the same) |
| Some A are B | at least one A is a B; maybe all are | drawing: the circles share at least one member |
| No A is B | A and B share nothing | drawing: the circles are apart |
| Some A are not B | at least one A is outside B | drawing: part of A lies outside B |
| All A are B gives | Some A are B, and Some B are A | turning a statement round (conversion) |
| Some A are B gives | Some B are A | turning it round |
| No A is B gives | No B is A, and Some A are not B | turning it round |
| Some A are not B gives | nothing turned round | never turn this one round |
| All A are B + All B are C | All A are C | a chain of Alls |
| All A are B + No B is C | No A is C | an All then a No |
| Some A are B + All B are C | Some A are C | a Some then an All |
| Some A are B + No B is C | Some A are not C | a Some then a No |
| All + Some, Some + Some, No + No | nothing definite about A and C | check for an "either I or II" pair |
| Either I or II | neither follows alone, they are about the same two groups, and one of them must be true | the pair is Some / No, or All / Some not |
| "... is a possibility" | true if it is true in at least one drawing | possibility conclusions |

> remember Words first: A **statement** (also called a premise) is a sentence you must accept as true, even if it sounds silly, like "All cats are buses". A **conclusion** is a sentence you test. It **follows** only if the statements force it to be true; "it might be true" is not enough. **Some** means "at least one, possibly all". Every group named is taken to have at least one member.

## The four kinds of statement
Every statement in a syllogism is one of four kinds. Picture two circles, one for each group, and ask how they can sit.

- **All A are B**: A sits inside B. B can be bigger than A, or exactly the same.
- **Some A are B**: the circles share at least one member. They might overlap, one might sit inside the other, or they might be the same. "Some" never means "not all".
- **No A is B**: the circles are apart. Nothing is in both.
- **Some A are not B**: at least one A is outside B. They might overlap, be apart, or B might sit inside A.

So a statement does not give one drawing. It allows some drawings and rules out the others. Two circles can sit in only five ways: A inside B, B inside A, the same, overlapping, or apart. Pick a statement below and see which of the five it allows.

A conclusion follows only when it is true in every drawing the statement allows. That is the whole method, and the rest of this chapter is ways to do it quickly.

```sim l09-venn
kind=all
a=roses
b=flowers
c1=some-B-A
c2=all-B-A
```

### Statement: All roses are flowers. Conclusions: I. Some flowers are roses. II. All flowers are roses.
level: easy
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: a
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2)], [("I", 2, 1), ("A", 2, 1)], 2)
sim: l09-venn kind=all a=roses b=flowers c1=some-B-A c2=all-B-A
1. All roses are flowers: the roses circle sits inside the flowers circle (or they are the same).
2. I: the roses are some of the flowers, and there is at least one rose. So some flowers are roses in every drawing. I follows.
3. II: the flowers circle can be bigger, holding lilies too. Then not all flowers are roses. II does not follow.
4. The answer is **Only I follows**.
trap: All A are B never turns round into All B are A. It turns round into Some B are A.

### Statement: No cat is a dog. Conclusions: I. No dog is a cat. II. Some cats are not dogs.
level: easy
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: e
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("E", 1, 2)], [("E", 2, 1), ("O", 1, 2)], 2)
sim: l09-venn kind=no a=cats b=dogs c1=no-B-A c2=some-not-A-B
1. No cat is a dog: the two circles are apart.
2. I: if they share nothing, then no dog is a cat either. I follows.
3. II: there is at least one cat, and it is not a dog. So some cats are not dogs. II follows.
4. The answer is **Both I and II follow**.

### Statement: Some pens are blue. Conclusions: I. Some blue things are pens. II. Some pens are not blue.
level: easy
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: a
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("I", 1, 2)], [("I", 2, 1), ("O", 1, 2)], 2)
sim: l09-venn kind=some a=pens b=blue-things c1=some-B-A c2=some-not-A-B
1. Some pens are blue: at least one thing is both a pen and blue.
2. I: that same thing is a blue thing that is a pen. I follows.
3. II: "some" can mean all. If every pen is blue, II is false. So II does not follow.
4. The answer is **Only I follows**.
trap: In everyday talk "some pens are blue" hints that others are not. In a syllogism it does not: some means at least one, possibly all.

## Two statements: drawing three circles
Most questions give two statements that share a group, like "All pens are books" and "Some books are bags". Books is the shared group (the middle term). Draw three circles that overlap, so every combination has its own part: pens only, pens and books, all three, and so on. There are 7 parts.

A statement then says which parts must be empty and which must have someone in them:

- All pens are books: the parts of pens outside books are empty.
- Some books are bags: at least one of the parts where books and bags overlap has a member.

Any way of putting members in the parts that keeps both statements true is an allowed drawing. A conclusion follows only if it is true in all of them. To show that it does **not** follow, you need just one allowed drawing where it is false.

In the drawing below, tap a spot to put a member in that part (a dot) or take it out. A grey cross marks a part the statements force to be empty. "next drawing" walks through every allowed drawing, and "break I" finds one where conclusion I is false, if there is one.

```sim l09-test
a=pens
b=books
c=bags
p1=all-A-B
p2=some-B-C
c1=some-A-C
c2=some-C-B
```

### Statements: All cats are animals. All animals are living things. Conclusions: I. All cats are living things. II. Some living things are cats.
level: easy
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: e
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2), ("A", 2, 4)], [("A", 1, 4), ("I", 4, 1)], 3)
sim: l09-test a=cats b=animals c=living-things p1=all-A-B p2=all-B-C c1=all-A-C c2=some-C-A
1. Cats sit inside animals, and animals sit inside living things. So cats sit inside living things: I follows.
2. Turn I round: all cats are living things gives some living things are cats. II follows.
3. The answer is **Both I and II follow**.

### Statements: All tables are chairs. All chairs are sofas. Conclusions: I. All sofas are tables. II. Some sofas are tables.
level: easy
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: b
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2), ("A", 2, 4)], [("A", 4, 1), ("I", 4, 1)], 3)
sim: l09-test a=tables b=chairs c=sofas p1=all-A-B p2=all-B-C c1=all-C-A c2=some-C-A
1. The chain gives All tables are sofas.
2. I turns that round the wrong way: sofas can be a bigger group than tables. I does not follow.
3. II is the correct turn: some sofas are tables. II follows.
4. The answer is **Only II follows**.

### Statements: All pens are books. Some books are bags. Conclusions: I. Some pens are bags. II. Some bags are books.
level: medium
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: b
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2), ("I", 2, 4)], [("I", 1, 4), ("I", 4, 2)], 3)
sim: l09-test a=pens b=books c=bags p1=all-A-B p2=some-B-C c1=some-A-C c2=some-C-B
1. Draw pens inside books. The books that are bags may be books that are not pens.
2. So there is a drawing where no pen is a bag. I does not follow.
3. II is Some books are bags turned round. II follows.
4. The answer is **Only II follows**.
trap: All + Some gives nothing definite about the two outer groups. The bags can touch books only where there are no pens.

### Statements: Some boys are tall. All tall people are players. Conclusions: I. Some boys are players. II. All players are boys.
level: easy
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: a
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("I", 1, 2), ("A", 2, 4)], [("I", 1, 4), ("A", 4, 1)], 3)
sim: l09-test a=boys b=tall-people c=players p1=some-A-B p2=all-B-C c1=some-A-C c2=all-C-A
1. Some boys are tall, and every tall person is a player. So those tall boys are players. I follows.
2. Players can include girls, or people who are not tall. II does not follow.
3. The answer is **Only I follows**.

## What definitely follows
Drawing works every time, but some pairs of statements come up so often that it pays to know their result. Call the groups A, B and C, with B shared.

- All A are B, All B are C: **All A are C**. A sits inside B, which sits inside C.
- All A are B, No B is C: **No A is C**. A is inside B, and B is apart from C.
- Some A are B, All B are C: **Some A are C**. The A's that are B are also C.
- Some A are B, No B is C: **Some A are not C**. The A's that are B are kept out of C.
- All + Some, Some + Some, No + No: **nothing definite** about A and C.

Each result can also be turned round as in the cheat sheet. When a conclusion is about the shared group and one outer group, check it against one statement alone.

```sim l09-test
a=doors
b=windows
c=walls
p1=some-A-B
p2=no-B-C
c1=some-not-A-C
c2=some-C-A
```

### Statements: No fruit is a stone. All stones are hard. Conclusions: I. No fruit is hard. II. Some hard things are not fruits.
level: medium
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: b
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("E", 1, 2), ("A", 2, 4)], [("E", 1, 4), ("O", 4, 1)], 3)
sim: l09-test a=fruits b=stones c=hard-things p1=no-A-B p2=all-B-C c1=no-A-C c2=some-not-C-A
1. Stones sit inside hard things, and fruits are apart from stones.
2. But hard things can be a bigger circle that reaches the fruits (a hard nut, say). So I does not follow.
3. Every stone is a hard thing that is not a fruit. So some hard things are not fruits. II follows.
4. The answer is **Only II follows**.

### Statements: Some doors are windows. No window is a wall. Conclusions: I. Some doors are not walls. II. Some walls are doors.
level: medium
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: a
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("I", 1, 2), ("E", 2, 4)], [("O", 1, 4), ("I", 4, 1)], 3)
sim: l09-test a=doors b=windows c=walls p1=some-A-B p2=no-B-C c1=some-not-A-C c2=some-C-A
1. Some + No gives Some not: the doors that are windows cannot be walls. I follows.
2. Other doors may or may not be walls. There is a drawing with no door a wall, so II does not follow.
3. The answer is **Only I follows**.

### Statements: All pins are needles. No needle is a nail. Conclusions: I. All nails are pins. II. Some pins are nails.
level: medium
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: d
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2), ("E", 2, 4)], [("A", 4, 1), ("I", 1, 4)], 3)
sim: l09-test a=pins b=needles c=nails p1=all-A-B p2=no-B-C c1=all-C-A c2=some-A-C
1. All + No gives No pins are nails: pins sit inside needles, and needles are apart from nails.
2. So both I and II are false in every drawing.
3. The answer is **Neither I nor II follows**.
why: This is not an "either I or II" case. Either-or needs that one of the two is always true, and here both are always false.

### Statements: Some students are not athletes. All athletes are fit. Conclusions: I. Some students are not fit. II. Some fit people are athletes.
level: medium
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: b
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("O", 1, 2), ("A", 2, 4)], [("O", 1, 4), ("I", 4, 2)], 3)
sim: l09-test a=students b=athletes c=fit-people p1=some-not-A-B p2=all-B-C c1=some-not-A-C c2=some-C-B
1. The students who are not athletes can still be fit: the fit circle can cover all students. So I does not follow.
2. Athletes sit inside fit people, and there is at least one athlete. So some fit people are athletes. II follows.
3. The answer is **Only II follows**.

### Statements: All apples are bananas. Some bananas are cherries. No cherry is a date. Conclusions: I. Some bananas are not dates. II. Some apples are dates.
level: hard
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: a
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2), ("I", 2, 4), ("E", 4, 8)], [("O", 2, 8), ("I", 1, 8)], 4)
1. Take the last two statements: Some bananas are cherries, and No cherry is a date. Some + No gives Some bananas are not dates. I follows.
2. Apples and dates are linked only through bananas and cherries, by All + Some + No. Apples may be dates or may not. II does not follow.
3. The pair I and II is not about the same two groups, so it cannot be an either-or.
4. The answer is **Only I follows**.
shortcut: With three statements, pick the two that share a group and are about the conclusion's groups. You rarely need all three.

## Either I or II
Sometimes neither conclusion follows on its own, but one of the two must be true whatever the drawing. Then the answer is "Either I or II follows". This happens when:

1. Neither conclusion follows by itself.
2. Both are about the same two groups.
3. They are a pair that cannot both be false: **Some A are B** with **No A is B**, or **All A are B** with **Some A are not B**.

Why must one be true? Take the first pair. Either at least one A is a B (then Some is true) or none is (then No is true). There is no third choice. Test it below: every allowed drawing makes exactly one of the two true.

```sim l09-test
a=cars
b=buses
c=trains
p1=some-A-B
p2=some-B-C
c1=some-A-C
c2=no-A-C
```

### Statements: All birds are animals. Some animals are pets. Conclusions: I. Some birds are pets. II. No bird is a pet.
level: medium
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: c
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2), ("I", 2, 4)], [("I", 1, 4), ("E", 1, 4)], 3)
sim: l09-test a=birds b=animals c=pets p1=all-A-B p2=some-B-C c1=some-A-C c2=no-A-C
1. All + Some: nothing definite about birds and pets. Neither I nor II follows by itself.
2. Both are about birds and pets, and they are a Some / No pair: one of them must be true.
3. The answer is **Either I or II follows**.

### Statements: Some cars are buses. Some buses are trains. Conclusions: I. Some cars are trains. II. No car is a train.
level: hard
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: c
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("I", 1, 2), ("I", 2, 4)], [("I", 1, 4), ("E", 1, 4)], 3)
sim: l09-test a=cars b=buses c=trains p1=some-A-B p2=some-B-C c1=some-A-C c2=no-A-C
1. Some + Some gives nothing definite about cars and trains. Neither follows alone.
2. But I and II are a Some / No pair about cars and trains, so one of them is true in every drawing.
3. The answer is **Either I or II follows**.
trap: Many people answer "Neither", because neither follows alone. Always check for the either-or pair before choosing Neither.

### Statements: Some keys are locks. All locks are doors. Conclusions: I. All keys are doors. II. Some keys are not doors.
level: hard
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: c
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("I", 1, 2), ("A", 2, 4)], [("A", 1, 4), ("O", 1, 4)], 3)
sim: l09-test a=keys b=locks c=doors p1=some-A-B p2=all-B-C c1=all-A-C c2=some-not-A-C
1. Some + All gives Some keys are doors. That is neither I nor II.
2. I can be false (a key that is not a lock may be outside doors), and II can be false (all keys may be doors). Neither follows alone.
3. I and II are an All / Some not pair about keys and doors: one of them must be true.
4. The answer is **Either I or II follows**.

## Possibility conclusions
A conclusion like "All bats being bags is a possibility" asks something different: can it be true in **at least one** allowed drawing? If yes, it follows. It fails only if the statements rule it out, which means it is false in every drawing.

So for a possibility, look for one drawing that makes it true. Rule it out only when a statement directly forbids it: a "No" stops any "Some ... is a possibility" between the same groups, and an "All" or "Some" stops a "No ... is a possibility".

```sim l09-test
a=bats
b=balls
c=bags
p1=all-A-B
p2=some-B-C
c1=all-A-C-maybe
c2=all-B-A
```

### Statements: All bats are balls. Some balls are bags. Conclusions: I. All bats being bags is a possibility. II. All balls are bats.
level: medium
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: a
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("A", 1, 2), ("I", 2, 4)], [("a", 1, 4), ("A", 2, 1)], 3)
sim: l09-test a=bats b=balls c=bags p1=all-A-B p2=some-B-C c1=all-A-C-maybe c2=all-B-A
1. I: draw the bags circle large enough to hold every bat. Both statements stay true. So it is possible: I follows.
2. II turns All bats are balls round the wrong way: balls can be the bigger group. II does not follow.
3. The answer is **Only I follows**.

### Statements: No glass is a cup. Some cups are plates. Conclusions: I. Some plates being glasses is a possibility. II. All glasses being cups is a possibility.
level: hard
options: Only I follows | Only II follows | Either I or II follows | Neither I nor II follows | Both I and II follow
answer: a
check: (lambda P, C, N, R=range, Y=any, L=all: (lambda H: (lambda M: (lambda F: "Both I and II follow" if F(0) and F(1) else "Only I follows" if F(0) else "Only II follows" if F(1) else "Either I or II follows" if C[0][0].isupper() and C[1][0].isupper() and L(H(C[0], m) or H(C[1], m) for m in M) else "Neither I nor II follows")(lambda i: (Y if C[i][0].islower() else L)(H(C[i], m) for m in M)))([m for m in R(1 << (2 ** N - 1)) if L(H(("I", b, b), m) for b in (1, 2, 4, 8)[:N]) and L(H(p, m) for p in P)]))(lambda s, m: (s[0].upper() in "IO") == Y(m >> r - 1 & 1 and r & s[1] and (r & s[2] > 0) == (s[0].upper() in "IE") for r in R(1, 2 ** N))))([("E", 1, 2), ("I", 2, 4)], [("i", 4, 1), ("a", 1, 2)], 3)
sim: l09-test a=glasses b=cups c=plates p1=no-A-B p2=some-B-C c1=some-C-A-maybe c2=all-A-B-maybe
1. I: plates that are not cups can be glasses. Nothing forbids it, so it is possible. I follows.
2. II: No glass is a cup is given as true, so all glasses being cups can never happen. II does not follow.
3. The answer is **Only I follows**.
