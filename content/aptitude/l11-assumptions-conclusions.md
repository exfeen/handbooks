title: Assumptions, Conclusions and Courses of Action

Each question gives you a short statement and two lines, I and II, and asks which of them fits: is it taken for granted, does it follow, is it a sensible step? Judge each line against the statement alone, one at a time, and then pick from the same five answers every time.

## Cheat sheet
| Idea | The test | Use it when |
| --- | --- | --- |
| Assumption | put its opposite next to the statement: if the statement falls apart, it is implicit | "which assumption is implicit?" |
| Advice, request, notice | the speaker assumes it can be done and may be followed | someone tells others what to do |
| Decision or plan | the maker assumes it can be carried out and will help | a council, company or school decides something |
| Conclusion | it must be true from the statement alone, adding nothing | "which conclusion follows?" |
| "May", "can", "some" | a weak claim: it follows if it is possible | a conclusion makes a small claim |
| "All", "only", "always", "best" | a strong claim: it rarely follows or is assumed | a line makes a big claim |
| Either I or II | I and II are opposites, one of them must be true, and neither is certain | a decision is still to be made |
| Course of action | practical, tackles the problem, in proportion | "which course of action follows?" |
| The five answers | Only I, Only II, Either I or II, Neither I nor II, Both I and II | every question in this chapter |

> remember Words first: The **statement** is what you are given; take it as true, even if it sounds odd. An **assumption** is something the speaker takes for granted without saying it. **Implicit** means taken for granted, unspoken. A **conclusion** is something you can be sure of after reading the statement. A **course of action** is a step someone could take to deal with the problem in the statement. **In proportion** means the step is about as big as the problem, not far bigger.

## What an assumption is
When someone says something, they take other things for granted. "Take an umbrella" takes for granted that it may rain and that an umbrella would keep you dry. Neither of these is said, but without them nobody would give that advice. Those unsaid beliefs are the **assumptions** behind the statement.

To test a line, use the **negation test**: write down the opposite of the line and put it next to the statement.

- If the statement now sounds pointless or silly, the speaker must have believed the line. It is implicit.
- If the statement still makes sense, the speaker did not need the line. It is not implicit.

Why this works: an assumption is something the statement cannot do without. Taking it away is the quickest way to see whether the statement needs it.

For example, a shop says: "Open till midnight this week." Suppose nobody shops after 9 pm. Then staying open till midnight is pointless, so "some people will shop late" is implicit. Now suppose the shop also sells online. The late opening still makes sense, so "the shop sells online" is not implicit.

Two patterns come up again and again:

- Advice, requests and notices take for granted that the thing asked for is possible and that people may do it. They do not take for granted that everyone will.
- Lines with "all", "only", "always" or "never" are rarely implicit. The speaker usually needs a smaller claim, and the negation of a huge claim is a small one that does no damage.

Answer every question in this chapter with the same five options, always in this order: Only I, Only II, Either I or II, Neither I nor II, Both I and II.

Tap I or II below to see the negation test on each of the six questions that follow.

```sim l11-assume
case=1
```

### A notice in a library says: "Please keep your phone on silent inside the reading room." Assumption I: People in the reading room may carry phones. Assumption II: A ringing phone disturbs people who are reading. Which assumption is implicit?
level: easy
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: e
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * True]
sim: l11-assume case=1
1. Test I. Suppose nobody ever brings a phone into the reading room: then the notice is pointless. I is implicit.
2. Test II. Suppose a ringing phone disturbs nobody: then there is no reason to ask for silence. II is implicit.
3. Both pass the test: **Both I and II**.

### A travel agent tells a friend: "Book your train ticket at least a week early to get a seat." Assumption I: Seats on a train can run out close to the day of travel. Assumption II: Train fares never change. Which assumption is implicit?
level: easy
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-assume case=2
1. Test I. Suppose there are always seats left, even on the day: then booking early gains nothing. I is implicit.
2. Test II. Suppose fares change from time to time: the advice is about getting a seat, so it still makes sense. II is not implicit.
3. The answer is **Only I**.

### The city council has decided to plant 10,000 trees along the main roads to reduce dust. Assumption I: Trees can help reduce dust along roads. Assumption II: There is room along the main roads for the trees. Which assumption is implicit?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: e
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * True]
sim: l11-assume case=3
1. Test I. Suppose trees do nothing about dust: then the council's reason for the decision is gone. I is implicit.
2. Test II. Suppose there is no room to plant them: then the decision cannot be carried out, and no council would make it. II is implicit.
3. The answer is **Both I and II**.
why: Any decision takes for granted two things: that it will help, and that it can be done.

### An advertisement says: "Our new toothpaste fights tooth decay. Buy one, get one free!" Assumption I: An offer of something free can bring in buyers. Assumption II: Other toothpastes do not fight tooth decay. Which assumption is implicit?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-assume case=4
1. Test I. Suppose a free offer brings in nobody: then putting it in the advertisement is pointless. I is implicit.
2. Test II. Suppose other toothpastes fight decay too: the advertisement still makes sense, because it never compares itself with anyone. II is not implicit.
3. The answer is **Only I**.
trap: Advertisements boast, but they do not take for granted that rivals are bad. Only pick a comparison if the statement makes one.

### Ravi tells Meena: "If you want to pass the exam, practise on the past papers." Assumption I: Meena wants to pass the exam. Assumption II: Practising on past papers is the only way to pass. Which assumption is implicit?
level: hard
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: d
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * False + 2 * False]
sim: l11-assume case=5
1. Test I. Suppose Meena does not care about passing. The advice begins with "if", so Ravi has not taken her wish for granted: the statement still makes sense. I is not implicit.
2. Test II. Suppose there are other ways to pass as well. Ravi says past papers help, not that nothing else does. II is not implicit.
3. The answer is **Neither I nor II**.
trap: The "if" is the whole question. Without it ("You want to pass, so practise..."), I would be implicit.

### A hotel notice says: "Guests are requested to switch off the air conditioner when they leave the room." Assumption I: Guests will always forget to switch it off otherwise. Assumption II: Guests may do as the notice asks. Which assumption is implicit?
level: hard
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: b
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * False + 2 * True]
sim: l11-assume case=6
1. Test I. Suppose some guests would remember on their own. The request still makes sense: it only needs some guests to forget. I is not implicit.
2. Test II. Suppose no guest will ever do what the notice asks: then the notice is pointless. II is implicit.
3. The answer is **Only II**.
why: "Always" turns a sensible line into an extreme one. The hotel needs "some guests forget", not "every guest always forgets".

## When a conclusion follows
A conclusion follows only if you can be sure of it from the statement alone. Two rules decide almost every question:

- Take the statement as true, even when it clashes with what you know of the world. You are checking the reasoning, not the facts.
- Add nothing. No reasons the statement does not give, no "all" where it says "most", no guesses about the future, no outside knowledge.

A quick way to check: split the conclusion into its pieces and find each piece in the statement. If one piece is not there, it was added, and the conclusion does not follow.

Weak claims are easier to support than strong ones. If the statement says "most shops close on Sunday", then "this shop closes on Sunday" does not follow, but "this shop may be open on Sunday" does: it only says something is possible, and the statement shows it is.

**Either I or II** is for one special case: I and II are opposites about the same thing, so one of them must turn out true, but the statement does not tell you which. "The board will meet on Monday to decide whether to close the branch" gives "it will be closed" and "it will not be closed": one of them, but you cannot say which.

```sim l11-follow
case=1
```

### Statement: All the students in Class 10 passed the science test. Priya is a student in Class 10. Conclusion I: Priya passed the science test. Conclusion II: Priya scored the highest marks in the class. Which conclusion follows?
level: easy
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-follow case=1
1. I: every Class 10 student passed, and Priya is one of them, so she passed. I follows.
2. II: passing says nothing about whose marks were highest. That piece is added. II does not follow.
3. The answer is **Only I**.

### Statement: The train to Pune leaves at 7 am every day. Today it left at 7:20 am. Conclusion I: The train was late today. Conclusion II: The train is late every day. Which conclusion follows?
level: easy
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-follow case=2
1. I: leaving 20 minutes after its usual time is late. I follows.
2. II: the statement tells you about today only; "every day" is added. II does not follow.
3. The answer is **Only I**.

### Statement: Sales of umbrellas in the town doubled in July compared with June. Conclusion I: It rained more in July than in June. Conclusion II: More umbrellas were sold in July than in June. Which conclusion follows?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: b
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * False + 2 * True]
sim: l11-follow case=3
1. I gives a reason for the rise. It is a likely reason, but the statement gives no reason at all (perhaps the shops had a sale). I does not follow.
2. II only restates the statement: doubled means more. II follows.
3. The answer is **Only II**.
trap: A likely cause is still an added cause. "Probably true" is not "follows".

### Statement: The board will meet on Monday to decide whether to close the old branch. Conclusion I: The old branch will be closed. Conclusion II: The old branch will not be closed. Which conclusion follows?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: c
sim: l11-follow case=4
1. The decision has not been made yet, so neither I nor II is certain on its own.
2. But I and II are exact opposites about the same branch: after the meeting, one of them must be true.
3. That is the one case for **Either I or II**.
why: "Neither" would mean both could be false. Here they cannot both be false, so "Neither" is wrong.

### Statement: No animal in this zoo can swim. Some ducks live in this zoo. Conclusion I: Some ducks cannot swim. Conclusion II: Ducks are good swimmers. Which conclusion follows?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-follow case=5
1. Take the statement as true, odd as it sounds. The ducks in this zoo are animals in this zoo, and none of those can swim. So some ducks cannot swim: I follows.
2. II is true in real life, but it goes against the statement. Outside knowledge does not count. II does not follow.
3. The answer is **Only I**.

### Statement: Of the 120 people who applied for the job, only 12 were called for an interview. Conclusion I: 108 applicants were not called for an interview. Conclusion II: The 12 who were called were the best applicants. Which conclusion follows?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * (120 - 12 == 108) + 2 * False]
sim: l11-follow case=6
1. I: 120 - 12 = 108 were not called. I follows.
2. II: the statement never says how the 12 were chosen. "The best" is added. II does not follow.
3. The answer is **Only I**.

### Statement: Most of the shops on this street close on Sunday. Ravi's shop is on this street. Conclusion I: Ravi's shop closes on Sunday. Conclusion II: Ravi's shop may be open on Sunday. Which conclusion follows?
level: hard
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: b
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * False + 2 * True]
sim: l11-follow case=7
1. I: "most" is not "all". Ravi's shop could be one of the few that stay open, so I is not certain. I does not follow.
2. II: some shops on the street stay open, so it is possible that Ravi's does. "May" claims no more than that. II follows.
3. The answer is **Only II**.
trap: "Either I or II" looks tempting because I and II sound like opposites. They are not: "closes" and "may be open" can both be true of a shop.

## When a course of action follows
A course of action is a step someone could take to deal with the problem in the statement. Put each one through three tests:

1. **Practical**: could it really be done, at a sensible cost?
2. **Tackles the problem**: does it remove the cause, reduce the harm, or stop it happening again? A step aimed at the wrong cause fails.
3. **In proportion**: is it about as big as the problem? Closing a school because of one accident at a nearby crossing is far too big.

A course of action follows only if it passes all three. Most questions have one sensible step and one extreme one, but both can follow (two different sensible steps) and neither can (two extreme ones). Answer with the same five options as before.

```sim l11-act
case=1
```

### Statement: Every monsoon many children in a village fall ill because the well water gets dirty. Course of action I: The village should be given a way to clean its drinking water, such as filters. Course of action II: Everyone in the village should be moved to the city. Which course of action follows?
level: easy
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-act case=1
1. I: practical, it tackles the cause (dirty water), and it fits the size of the problem. I follows.
2. II: moving a whole village is not practical and is far bigger than the problem. II does not follow.
3. The answer is **Only I**.

### Statement: A busy crossing near a school has had three accidents this month. Course of action I: A traffic officer or a signal should be placed at the crossing in school hours. Course of action II: The school should be shut down. Which course of action follows?
level: easy
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-act case=2
1. I controls the traffic where the accidents happen. It passes all three tests. I follows.
2. II leaves the crossing as dangerous as before and takes away the children's school. II does not follow.
3. The answer is **Only I**.

### Statement: Many passengers miss their flights because the security queue at the airport takes too long. Course of action I: More security counters should be opened at busy hours. Course of action II: Passengers should be told to come to the airport earlier. Which course of action follows?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: e
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * True]
sim: l11-act case=3
1. I shortens the queue: practical, on target, in proportion. I follows.
2. II gives passengers time for the queue: also practical, on target and in proportion. II follows.
3. They do not clash; an airport can do both. The answer is **Both I and II**.
trap: "Either" is wrong here. Either is only for two steps that cannot both be taken.

### Statement: The price of onions has risen sharply because of a poor harvest. Course of action I: The government should release onions from its stores into the market. Course of action II: People should be banned from eating onions. Which course of action follows?
level: medium
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: a
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * True + 2 * False]
sim: l11-act case=4
1. I adds to the supply, which brings the price down. I follows.
2. II cannot be enforced, does nothing about the poor harvest, and is absurdly extreme. II does not follow.
3. The answer is **Only I**.

### Statement: A factory worker hurt his hand on a machine because he did not wear gloves, which the rules require. Course of action I: The factory should be closed until an inquiry is complete. Course of action II: All the machines in the factory should be replaced. Which course of action follows?
level: hard
options: Only I | Only II | Either I or II | Neither I nor II | Both I and II
answer: d
check: ["Neither I nor II", "Only I", "Only II", "Both I and II"][1 * False + 2 * False]
sim: l11-act case=5
1. Find the cause first: a rule about gloves was broken. The machine and the factory were not at fault.
2. I closes the whole factory over one injury with a known cause: out of proportion. I does not follow.
3. II replaces machines that did nothing wrong, at a huge cost. II does not follow.
4. The answer is **Neither I nor II**.
why: The step that would follow, making sure every worker wears gloves, is not offered. Do not pick the closest one out of pity.
