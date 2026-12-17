title: Blood Relations

Every blood relation question is a chain of small steps: "my father's sister's son" is three steps from you. Draw each step as you read it, one person at a time, and the answer is simply where the chain ends up.

## Cheat sheet
| Words | Mean | Use it when |
| --- | --- | --- |
| Father's or mother's father, mother | grandfather, grandmother | two steps up |
| Son's or daughter's son, daughter | grandson, granddaughter | two steps down |
| Father's brother | paternal uncle | paternal means on the father's side |
| Mother's brother | maternal uncle | maternal means on the mother's side |
| Father's or mother's sister | paternal or maternal aunt | the same idea for a woman |
| Aunt's husband, uncle's wife | uncle, aunt (by marriage) | married into the family |
| Brother's or sister's son, daughter | nephew, niece | your sibling's children |
| Uncle's or aunt's child | cousin | a son or a daughter: the word is the same |
| Husband's or wife's father, mother | father-in-law, mother-in-law | your spouse's parents |
| Son's wife, daughter's husband | daughter-in-law, son-in-law | your child's spouse |
| Wife's or husband's brother, sister's husband | brother-in-law | the same for a sister-in-law |
| My father's only son | me, if I am a man | an "only son" or "only daughter" often points back at the speaker |

> remember Words first: **Siblings** are brothers and sisters: children of the same parents. A **spouse** is a husband or wife. **Paternal** means on the father's side and **maternal** on the mother's side. **In-law** means related through a marriage, not by birth. A **generation** is one step from parent to child: you, your parents and your grandparents are three generations.

## The family words
Every family word is a short chain from you to someone else. "Uncle" is "father's brother" or "mother's brother", "cousin" is "uncle's or aunt's child", and so on. When a sentence uses a long chain, cut it into pieces of one step each and replace them one at a time, starting from the person nearest the speaker.

For example, "my mother's brother's son": my mother's brother is my maternal uncle, and his son is my cousin.

The family below has three generations. A square is a man and a circle is a woman. Tap one person, then another: the working names the second person as the first person's relative, step by step.

```sim l03-tree
a=Dev
b=Neel
```

### What is your father's sister's son to you?
level: easy
options: Brother | Nephew | Cousin | Uncle
answer: c
sim: l03-tree a=Dev b=Neel
1. Your father's sister is your aunt (your paternal aunt).
2. An aunt's son is your **Cousin**.

### What is your mother's brother to you?
level: easy
options: Paternal uncle | Maternal uncle | Brother-in-law | Cousin
answer: b
sim: l03-tree a=Neel b=Arun
1. Your mother's brother is your uncle.
2. He is on your mother's side, so he is your **Maternal uncle**.
trap: Paternal means on the father's side. Your father's brother is the paternal uncle.

### How is Rahul's wife's brother's daughter related to Rahul?
level: easy
options: Daughter | Sister-in-law | Niece | Cousin
answer: c
sim: l03-tree a=Kiran b=Asha
1. Rahul's wife's brother is Rahul's brother-in-law.
2. A brother-in-law's daughter is the daughter of a sibling of your wife. Your spouse's sibling's child is your nephew or niece.
3. She is a girl: **Niece**.

### Seema is married. She speaks of "my husband's father's only daughter-in-law". Who is that?
level: medium
options: Seema's sister-in-law | Seema herself | Seema's mother-in-law | Seema's daughter
answer: b
1. Seema's husband's father is Seema's father-in-law.
2. His daughter-in-law is the wife of one of his sons. Seema is married to his son, so she is a daughter-in-law of his.
3. He has only one daughter-in-law, so it is **Seema herself**.
why: "Only son" and "only daughter-in-law" often turn the chain back to the speaker. Ask: could this be me?

## Drawing a family tree
Long questions give many facts about one family. Do not hold them in your head: draw them.

- A square for a man, a circle for a woman. If you do not know someone's gender yet, write the letter with a question mark and fill it in later.
- A double line between two people means they are married.
- A line down from a parent to a child, so each generation sits on its own row.
- A bar over brothers and sisters joins them as siblings.

Draw each fact as you read it. When a later fact tells you a gender (a "wife", a "son"), go back and fix the symbol. Then read the answer off the drawing.

### In a family of six, P and Q are a married couple. R is the father of P. S is the only son of P and Q. T is the sister of S. U is the wife of R. How is U related to T?
level: hard
options: Mother | Grandmother | Aunt | Sister-in-law
answer: b
1. Draw R and U married, with P below them: U is P's mother.
2. Draw P and Q married, with S and T below them: T is a child of P.
3. U is the mother of T's parent P, so U is T's **Grandmother**.
why: We cannot say paternal or maternal: P could be the father or the mother of T. The question only asks for the relation, so it does not matter.

### In a family of six, P and Q are a married couple. R is the father of P and U is the wife of R. S is the only son of P and Q, and T is the sister of S. How many men are in the family?
level: hard
options: 2 | 3 | 4 | It cannot be known
answer: b
check: 2 + 1
1. R is a father and S is a son: 2 men for sure. U is a wife and T is a sister: 2 women.
2. P and Q are a married couple, so one is a man and the other a woman, even though we do not know which is which.
3. Men: R, S and one of P and Q: **3**.
trap: "It cannot be known" is tempting because P's gender is not given. But you do not need to know who; you only need how many.

### A man and his wife have three sons. Each son is married and has two children. How many people are in the family?
level: easy
options: 11 | 12 | 14 | 16
answer: c
check: 2 + 3 * 2 + 3 * 2
1. First generation: the man and his wife, 2 people.
2. Second: 3 sons and their 3 wives, 6 people.
3. Third: 2 children for each son, 3 × 2 = 6 people.
4. In all: 2 + 6 + 6 = **14**.
trap: Forgetting the sons' wives gives 11.

## Pointing to a photo
These questions hide a chain in one sentence: "Pointing to a photo, X says: he is the son of my grandfather's only son." Two rules make them easy.

1. Start from the speaker ("my") and walk along the chain one step at a time. Replace each step with a simpler word as soon as you can: "my grandfather's only son" is "my father".
2. Note the speaker's gender ("he says", "she says", a name) because the last step often depends on it: my father's son is my brother if I am a girl, but could be me if I am a boy.

Press play to watch each piece of the sentence add one person to the drawing.

```sim l03-photo
case=Riya
```

### Pointing to a man, Riya says, "He is the son of my grandfather's only son." How is the man related to Riya?
level: easy
options: Father | Brother | Cousin | Uncle
answer: b
sim: l03-photo case=Riya
1. "My grandfather's only son": Riya's grandfather's only son must be Riya's father.
2. "The son of my father": a son of Riya's father.
3. Riya is a girl, so that son is not Riya herself. He is her **Brother**.
trap: Cousin would need the grandfather to have two sons. The word "only" rules that out.

### Pointing to a woman, Aman says, "Her mother is the only daughter of my mother." How is the woman related to Aman?
level: medium
options: Sister | Daughter | Niece | Cousin
answer: c
sim: l03-photo case=Aman
1. "The only daughter of my mother": Aman's sister.
2. That sister is the woman's mother, so the woman is the daughter of Aman's sister.
3. A sister's daughter is a **Niece**.
why: Aman is the woman's maternal uncle. The question asks it the other way round: what she is to him.

### Pointing to a man in a photo, Vikram says, "His mother's only daughter is my mother." How is the man related to Vikram?
level: medium
options: Maternal uncle | Father | Brother | Paternal uncle
answer: a
sim: l03-photo case=Vikram
1. Here the chain starts from the man. "His mother's only daughter" is the man's sister.
2. That sister is Vikram's mother.
3. So the man is the brother of Vikram's mother: Vikram's **Maternal uncle**.
trap: "Father" is a common slip: the man's sister is Vikram's mother, not his wife.

### Introducing a boy, Tara says, "He is the son of the daughter of the father of my uncle." How is the boy related to Tara?
level: hard
options: Brother | Cousin | Brother or cousin | Nephew
answer: c
sim: l03-photo case=Tara
1. "The father of my uncle" is Tara's grandfather.
2. "The daughter of my grandfather" is either Tara's mother or one of Tara's aunts. The sentence does not say which.
3. Her son is Tara's brother if she is Tara's mother, and Tara's cousin if she is an aunt.
4. Both are possible: **Brother or cousin**.
why: When the words allow two family trees, the right option is the one that covers both.

## Coded relations
Some questions replace the family words with symbols. In this section:

- **A + B** means A is the father of B.
- **A - B** means A is the wife of B.
- **A × B** means A is the brother of B.
- **A ÷ B** means A is the daughter of B.

Read the expression one symbol at a time: "P + Q × R" is two facts, "P + Q" and "Q × R". Draw each fact, note every gender the symbol gives away (a father and a brother are men, a wife and a daughter are women), and then read the answer off the drawing. Press play to add one fact at a time.

```sim l03-code
code=P+Q×R
```

> tip Who is related to whom: "How is P related to R" asks what P is to R. Read the drawing starting from R.

### If P + Q × R, how is P related to R?
level: easy
options: Father | Brother | Uncle | Son
answer: a
sim: l03-code code=P+Q×R
1. P + Q: P is the father of Q.
2. Q × R: Q is the brother of R, so R is another child of P.
3. P is R's **Father**.

### If P - Q + R, how is P related to R?
level: easy
options: Wife | Sister | Mother | Daughter
answer: c
sim: l03-code code=P-Q+R
1. P - Q: P is the wife of Q.
2. Q + R: Q is the father of R.
3. The wife of R's father is R's mother: P is R's **Mother**.

### If P ÷ Q - R, how is R related to P?
level: medium
options: Mother | Father | Brother | Husband
answer: b
sim: l03-code code=P÷Q-R
1. P ÷ Q: P is the daughter of Q.
2. Q - R: Q is the wife of R, so R is Q's husband.
3. The husband of P's mother is P's father: R is P's **Father**.
trap: "How is R related to P" asks what R is to P. Mother is what Q is to P.

### If P + Q ÷ R, how is R related to P?
level: medium
options: Wife | Daughter | Sister | Mother
answer: a
sim: l03-code code=P+Q÷R
1. P + Q: P is the father of Q.
2. Q ÷ R: Q is the daughter of R, so R is a parent of Q.
3. Q's father is P, so R must be Q's mother, and the mother of P's child is P's **Wife**.

### Which expression means that P is the grandfather of S?
level: medium
options: P + Q + S | P × Q + S | P + Q - S | P - Q + S
answer: a
sim: l03-code code=P+Q+S
1. Try P + Q + S: P is the father of Q, and Q is the father of S. The father of S's father is S's grandfather. This works.
2. Check the others. P × Q + S: P is the brother of S's father, an uncle.
3. P + Q - S: P is the father of S's wife, a father-in-law. P - Q + S: P is a woman, a wife, so not a grandfather.
4. The answer is **P + Q + S**.

### If P × Q ÷ R + S, how is P related to S?
level: hard
options: Brother | Son | Father | Cousin
answer: a
sim: l03-code code=P×Q÷R+S
1. P × Q: P is the brother of Q, so P is a man.
2. Q ÷ R: Q is the daughter of R. P is Q's brother, so P is also R's child.
3. R + S: R is the father of S, so S is another child of R.
4. P and S are children of the same father, and P is a man: P is S's **Brother**.

### If P - Q × R ÷ S, how is S related to P?
level: hard
options: Mother-in-law | Father-in-law | Mother-in-law or father-in-law | Mother
answer: c
sim: l03-code code=P-Q×R÷S
1. P - Q: P is the wife of Q.
2. Q × R: Q is the brother of R.
3. R ÷ S: R is the daughter of S, so S is a parent of R and of her brother Q.
4. S is the parent of P's husband, but no symbol tells us whether S is a man or a woman: **Mother-in-law or father-in-law**.
why: ÷ tells you that R is a daughter, but it says nothing about the parent S. Only a symbol with S on its left (+, - or × with S first) would give S's gender.

## Counting generations
Put each generation on its own row of the drawing. Going up one row is one step: parent. Two rows: grandparent. Three rows: great-grandparent. Going down works the same way: child, grandchild, great-grandchild. Spouses, brothers, sisters and cousins stay on the same row.

### A is the grandfather of B, and B is the father of C. How is A related to C?
level: medium
options: Grandfather | Great-grandfather | Great-uncle | Father
answer: b
1. Put C on the bottom row. B, C's father, is one row up.
2. A is B's grandfather: two more rows up from B.
3. A is three rows above C: **Great-grandfather**.

## When a gender cannot be known
Words like sibling, child, parent, spouse and cousin do not tell you whether the person is a man or a woman. Neither does a name in a coded question. Before you choose "son" or "daughter", check that the question actually tells you. If it does not, the answer is the option that allows both, such as "son or daughter".

### A is a sibling of B. B is the brother of C. C is the son of D. How is A related to D?
level: easy
options: Son | Daughter | Son or daughter | Nephew
answer: c
1. C is D's son, and B is C's brother, so B is also D's child.
2. A is a sibling of B, so A is a child of D too.
3. "Sibling" does not say brother or sister, so A is D's **Son or daughter**.
