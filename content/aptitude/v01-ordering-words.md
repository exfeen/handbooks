title: Ordering of Words

An English sentence has a fixed skeleton: who does it, what they do, to what, and then how, where and when. Find the verb and its subject first, hang the other pieces on them in that order, and a jumble turns back into a sentence.

## Cheat sheet
| Rule | Example | Use it when |
| --- | --- | --- |
| Find the verb first | was caught, tells, will be opened | any jumble: the verb is the piece everything else hangs on |
| The subject comes just before the verb | The thief was caught | the sentence is a statement, not a question |
| Subject, verb, object | Riya wrote a letter | the verb does something to something |
| Two objects: person, then thing | She told us a story | give, tell, send, show, buy with two objects |
| Or thing, then "to" or "for" + person | She told a story to us | the person comes with to or for |
| After the verb and object: how, where, when | sang sweetly at the concert last night | pieces that say how, where and when |
| With go, come, reach: where first, then how | went to school by bus | a verb of moving |
| Article first, then describing words, then the noun | a big red ball | a, an, the with adjectives |
| Adjective order: opinion, size, age, shape, colour, origin, material, purpose | a lovely big old round brown Indian wooden dining table | two or more adjectives before one noun |
| Order number words: the, first or last, then the count | the first two chapters | the, first, last, next and a number |
| How-often words go before the main verb, after "is, am, are, was, were" | She always walks / She is always late | always, often, never, usually, sometimes |
| "enough" after a describing word, before a noun | warm enough / enough money | enough |
| A preposition sits in front of its noun group | on the old sofa | in, on, at, by, with, of, under |
| A question puts the helping verb before the subject | Where did you go? | the sentence asks something |
| A question inside a sentence keeps the normal order | Tell me where he lives | tell me, I wonder, do you know |
| "who" or "which" comes right after the noun it describes | The man who lives next door | a joining word that describes a noun |

> remember Words first: The **subject** is who or what does the action (Riya, the thief). The **verb** is the action or the "being" word (wrote, was caught, is). The **object** is what the action is done to (a letter). An **article** is a, an or the. An **adjective** is a describing word for a noun (big, red). An **adverb** tells how, when, where or how often (quietly, yesterday, always). A **preposition** is a small word that shows place or link (in, on, at, by, with). A **phrase** is a group of words with no subject and verb of its own (on the table). A **clause** is a group with its own subject and verb (who lives next door).

## How to solve a jumble
A question gives you pieces of a sentence labelled P, Q, R, S (sometimes more), and the options are orders such as RPSQ. Do not try all 24 orders. Build the sentence in this order:

1. Find the verb: the piece with was, is, has, will, or an action word.
2. Find its subject: who or what does that action. In a statement it goes just before the verb, so the pair is usually the start of the sentence.
3. Put the object right after the verb.
4. Add the pieces that say how, where and when, in that order.
5. Now look at the options. Most can be crossed out once you know the first two pieces.

Why this works: every English statement is built on a subject and a verb, and the other pieces each have a fixed slot around them. Once the pair is fixed, there are very few slots left. Tap the pieces below in the order you think is right.

```sim arrange
items=The thief|was caught|by the police|last night
```

### Arrange into a sentence: P: was caught / Q: last night / R: the thief / S: by the police
level: easy
options: RPSQ | PRSQ | RSPQ | QPRS
answer: a
sim: v01-build items=was_caught|last_night|the_thief|by_the_police order=RPSQ roles=verb|time_(when)|subject|doer_(by_whom)
1. The verb is P, "was caught". Who was caught? R, "the thief". So R P is the start.
2. "By the police" (S) says who did the catching. In a sentence like this it follows the verb straight away.
3. "Last night" (Q) says when, and "when" goes at the end: **RPSQ**, the thief was caught by the police last night.
4. The others: PRSQ starts with the verb, which only a question does. RSPQ puts "by the police" between the subject and its verb. QPRS gives "last night was caught the thief", with the subject after the verb.

### Arrange the words into a sentence: P: always / Q: tea / R: She / S: drinks
level: easy
options: RPSQ | RSPQ | PSRQ | SRPQ
answer: a
sim: arrange items=She|always|drinks|tea
1. The verb is S, "drinks", and its subject is R, "She". The object, what she drinks, is Q, "tea": She drinks tea.
2. "always" says how often. Words like always, never and usually go just before the main verb.
3. So: She always drinks tea, **RPSQ**.
trap: RSPQ, "She drinks always tea", puts "always" between the verb and its object. A how-often word never splits a verb from its object.

## Subject, verb and object
The core of a statement is subject, then verb, then object: Riya (subject) wrote (verb) a letter (object). Why this order? English shows who did what to whom by position alone. "The dog bit the man" and "The man bit the dog" use the same words; only the order tells you who bit whom.

Two more patterns come up often:

- **Two objects.** With give, tell, send, show and buy, the person comes first and the thing second: "She told us a story". If the thing comes first, the person needs "to" or "for": "She told a story to us".
- **Passive sentences.** In "The bridge will be opened by the minister", the thing that receives the action is the subject, the verb is "will be opened", and "by ..." names who does it. The "by" piece comes after the verb.

When the question fixes the first words, as in "The teacher ...", the next piece is almost always the verb. Tap the pieces below; each one shows its job once placed, and a wrong tap tells you which job is needed next.

```sim v01-build
items=the students|asked|to submit|their projects by Friday
order=QPRS
roles=object|verb|action (to do what)|what and by when
start=The teacher
end=.
```

### Arrange the parts that follow "My grandmother": P: stories / Q: us / R: tells / S: every night
level: easy
options: RQPS | RPQS | QRPS | RSQP
answer: a
sim: v01-build start=My_grandmother items=stories|us|tells|every_night order=RQPS roles=thing|person|verb|time_(when) end=.
1. "My grandmother" is the subject, so the verb comes next: R, "tells".
2. "tells" has two objects: the person (us) and the thing (stories). Without "to", the person comes first: tells us stories.
3. "every night" says when, so it goes last: **RQPS**.
4. The others: RPQS gives "tells stories us", which needs "to us". QRPS puts "us" before the verb. RSQP pushes "every night" between the verb and its objects.

### Arrange into a sentence: P: a letter / Q: to the editor / R: wrote / S: the angry reader
level: easy
options: SRPQ | SPRQ | RSPQ | PRSQ
answer: a
sim: v01-build items=a_letter|to_the_editor|wrote|the_angry_reader order=SRPQ roles=object|receiver_(to_whom)|verb|subject
1. The verb is R, "wrote". Who wrote? S, "the angry reader". What did the reader write? P, "a letter".
2. Subject, verb, object: the angry reader wrote a letter. Then "to the editor" (Q) says to whom: **SRPQ**.
3. The others: SPRQ puts the object before the verb. RSPQ starts with the verb. PRSQ makes "a letter" the subject, as if the letter did the writing.

### Arrange the parts that follow "The new bridge": P: by the chief minister / Q: will be / R: next month / S: opened
level: medium
options: QSPR | QPSR | SQPR | PQSR
answer: a
sim: v01-build start=The_new_bridge items=by_the_chief_minister|will_be|next_month|opened order=QSPR roles=doer_(by_whom)|helping_verb|time_(when)|main_verb end=.
1. The bridge does not open itself: someone opens it. So the verb is passive, "will be opened", and the helping verb Q comes before the main verb S.
2. "by the chief minister" (P) says who does it. It follows the verb.
3. "next month" (R) says when, so it goes last: **QSPR**.
4. The others: QPSR splits "will be" from "opened". SQPR puts "opened" before "will be". PQSR puts the "by" piece before the verb.
why: In a passive sentence the helping verb (is, was, will be, has been) always comes straight before the main verb, with nothing in between except words like "not" or "soon".

### Arrange the parts that follow "The teacher": P: the students / Q: asked / R: to submit / S: their projects by Friday
level: medium
options: QPRS | QRPS | PQRS | QRSP
answer: a
sim: v01-build start=The_teacher items=the_students|asked|to_submit|their_projects_by_Friday order=QPRS roles=object|verb|action_(to_do_what)|what_and_by_when end=.
1. "The teacher" is the subject, so the verb Q, "asked", comes next.
2. Asked whom? P, "the students". The person asked comes straight after "asked".
3. Asked them to do what? R, "to submit", and then what they submit, S: **QPRS**.
4. The others: QRPS gives "asked to submit the students", as if the students were being submitted. PQRS puts the object before the verb. QRSP leaves "the students" hanging at the end.

## How, where and when
After the verb and its object, pieces that say how (manner), where (place) and when (time) usually come in that order: "She sang the song beautifully at the concert last night". A simple way to remember it is "how, where, when".

Why? The closer a piece is to the verb, the more tightly it describes the action. How she sang is part of the singing itself, where it happened sets the scene, and when it happened is the widest frame of all, so it goes furthest out.

With verbs of moving (go, come, reach, travel), the place is so tied to the verb that it comes first, then how: "He goes to school by bus every day". The time still goes last.

```sim v01-build
items=at the concert|last night|beautifully|an old song
order=SRPQ
roles=place_(where)|time_(when)|manner_(how)|object
start=She sang
end=.
```

### Arrange the parts that follow "She sang": P: at the concert / Q: last night / R: beautifully / S: an old song
level: easy
options: SRPQ | RSPQ | SPQR | QSRP
answer: a
sim: v01-build start=She_sang items=at_the_concert|last_night|beautifully|an_old_song order=SRPQ roles=place_(where)|time_(when)|manner_(how)|object end=.
1. The object, what she sang, comes right after the verb: S, "an old song".
2. Then how, where, when: beautifully (R), at the concert (P), last night (Q).
3. The order is **SRPQ**.
4. The others: RSPQ puts "beautifully" between the verb and its object. SPQR leaves "beautifully" stranded at the end, far from "sang". QSRP puts "last night" between the verb and its object.

### Arrange the parts that follow "My father": P: to the office / Q: every morning / R: goes / S: by bus
level: easy
options: RPSQ | SRPQ | PRSQ | QSRP
answer: a
sim: v01-build start=My_father items=to_the_office|every_morning|goes|by_bus order=RPSQ roles=place_(where)|time_(when)|verb|manner_(how) end=.
1. After the subject "My father" comes the verb: R, "goes".
2. "goes" is a verb of moving, so where comes first: P, "to the office". Then how: S, "by bus". Then when: Q, "every morning".
3. The order is **RPSQ**.
4. The others: SRPQ puts "by bus" between the subject and its verb. PRSQ does the same with "to the office". QSRP gives "My father every morning by bus goes", with the verb pushed to the end.

### Arrange the parts that follow "The children": P: in the garden / Q: happily / R: were playing / S: all afternoon
level: medium
options: RQPS | PSQR | SQPR | QPSR
answer: a
sim: v01-build start=The_children items=in_the_garden|happily|were_playing|all_afternoon order=RQPS roles=place_(where)|manner_(how)|verb|time_(when) end=.
1. The verb comes straight after the subject: R, "were playing".
2. Then how (Q, happily), where (P, in the garden) and when (S, all afternoon).
3. The order is **RQPS**.
4. The others all push the verb to the end, after three other pieces: "The children all afternoon happily in the garden were playing" is not how a statement runs.

### Arrange the parts that follow "The old farmer": P: his crops / Q: to the market / R: on a bullock cart / S: carried / T: every Sunday
level: hard
options: SPQRT | SQPRT | PSQRT | QSPRT
answer: a
sim: v01-build start=The_old_farmer items=his_crops|to_the_market|on_a_bullock_cart|carried|every_Sunday order=SPQRT roles=object|place_(where_to)|manner_(how)|verb|time_(when) end=.
1. After the subject comes the verb, S, "carried". What did he carry? P, "his crops". Verb and object stay together: carried his crops.
2. Then where he carried them (Q, to the market), how (R, on a bullock cart) and when (T, every Sunday).
3. The order is **SPQRT**.
4. The others: SQPRT splits the verb from its object ("carried to the market his crops"). PSQRT and QSPRT put a piece between "The old farmer" and "carried".
why: Five pieces give 120 orders, but fixing just the verb and its object leaves only the how, where and when pieces, and their order is set.

## Articles and describing words
Inside a noun group the order is fixed: article (a, an, the) first, then any describing words, then the noun: "a big red ball". Never "big a red ball" or "a ball big red".

When several adjectives describe one noun, they follow a set order:

1. opinion (lovely, ugly)
2. size (big, small, long)
3. age (old, new)
4. shape (round, square)
5. colour (brown, white)
6. origin, where it is from (Indian, Italian)
7. material, what it is made of (wooden, glass, silk)
8. purpose, what it is for (dining, travel)

Why this order? The closer a word is to the noun, the more it is part of what the thing is. A dining table is a kind of table, so "dining" sits next to it. Whether the table is lovely is only someone's view, so "lovely" sits furthest away. Read the list as OSASCOMP to remember it.

Number words have an order too: the, then first, next or last, then the count: "the first two chapters", not "the two first chapters".

Tap the words below in any order. They always land in their own places, so you can see the rule work.

```sim v01-adj
words=wooden|old|lovely
```

### Choose the right order for the gap: "She has a ___ table." P: wooden / Q: big / R: beautiful / S: round
level: easy
options: RQSP | QRSP | RQPS | SPQR
answer: a
sim: arrange items=a|beautiful|big|round|wooden|table
1. Give each word its group: beautiful is opinion (1), big is size (2), round is shape (4), wooden is material (7).
2. Put them in that order: beautiful big round wooden, which is **RQSP**.
3. The others: QRSP puts size before opinion. RQPS puts material before shape. SPQR is the order backwards.

### Choose the right order for the gap: "My aunt wore a ___ saree." P: Indian / Q: silk / R: old / S: lovely
level: medium
options: SRPQ | RSPQ | SRQP | PSRQ
answer: a
sim: arrange items=a|lovely|old|Indian|silk|saree
1. Groups: lovely is opinion (1), old is age (3), Indian is origin (6), silk is material (7).
2. In order: lovely old Indian silk saree, **SRPQ**.
3. The others: RSPQ puts age before opinion. SRQP puts the material before the origin. PSRQ puts the origin first.
trap: "Indian silk" and "silk Indian" both sound possible at first. Ask which word says what the saree is made of: that one sits next to the noun.

### Choose the right order for the gap: "Read ___ of the book before the test." P: the / Q: two / R: first / S: chapters
level: medium
options: PRQS | PQRS | RPQS | QRPS
answer: a
sim: arrange items=the|first|two|chapters
1. The article "the" comes first in the noun group.
2. Words like first, next and last come before the number: the first two.
3. Then the noun: the first two chapters, **PRQS**.
4. The others: PQRS gives "the two first chapters", which puts the count before "first". RPQS and QRPS put a word before "the".
why: "the first two chapters" means chapters 1 and 2. "the two first chapters" would mean two chapters that are each first, which cannot be.

### Choose the right order for the gap: "He bought a ___ bag." P: leather / Q: brown / R: travel / S: small / T: smart
level: hard
options: TSQPR | STQPR | TSPQR | TSQRP
answer: a
sim: arrange items=a|smart|small|brown|leather|travel|bag
1. Groups: smart is opinion (1), small is size (2), brown is colour (5), leather is material (7), travel is purpose (8).
2. In order: smart small brown leather travel bag, **TSQPR**.
3. The others: STQPR puts size before opinion. TSPQR puts the material before the colour. TSQRP moves "travel" away from the noun: a travel bag is a kind of bag, so "travel" must sit next to "bag".

## Adverbs and prepositions
Adverbs of how often (always, usually, often, sometimes, never) have two fixed spots:

- before the main verb: "She always walks to work."
- after is, am, are, was or were: "She is always on time."

Why the difference? "is" is not an action, so the adverb follows it and describes the state that comes after: always on time.

"enough" goes after a describing word ("warm enough", "old enough") but before a noun ("enough money").

A preposition always sits in front of its noun group and the group stays together: "on the old sofa", never "the old on sofa". When the question has a piece like "of petrol" or "in the last", look for the noun it needs.

```sim arrange
items=She|is|always|on time
```

### Arrange into a sentence: P: late / Q: is / R: never / S: Ravi
level: easy
options: SQRP | RSQP | SQPR | PSQR
answer: a
sim: arrange items=Ravi|is|never|late
1. Subject S (Ravi), verb Q (is): Ravi is.
2. "never" says how often, and with "is" it comes after the verb: Ravi is never late, **SQRP**.
3. The others: RSQP, "Never Ravi is late", starts with "never" but keeps the normal order, which English does not allow. SQPR leaves "never" at the end. PSQR starts with "late".

### Arrange the parts that follow "The water": P: to swim in / Q: warm / R: is not / S: enough
level: medium
options: RQSP | RSQP | QSRP | RQPS
answer: a
sim: v01-build start=The_water items=to_swim_in|warm|is_not|enough order=RQSP roles=purpose_(what_for)|describing_word|verb|amount_word end=.
1. After the subject comes the verb: R, "is not".
2. Is not what? "warm", and "enough" follows a describing word: warm enough.
3. Enough for what? P, "to swim in": **RQSP**.
4. The others: RSQP gives "enough warm", but enough comes after a describing word. QSRP puts "warm enough" before the verb. RQPS leaves "enough" at the end, cut off from "warm".

### Arrange the parts that follow "The price": P: of petrol / Q: in the last / R: has gone up / S: two months
level: medium
options: PRQS | RPQS | PRSQ | QPRS
answer: a
sim: v01-build start=The_price items=of_petrol|in_the_last|has_gone_up|two_months order=PRQS roles=describing_phrase_(which_price)|preposition|verb|noun_after_the_preposition end=.
1. "of petrol" (P) says which price, so it stays next to "The price": The price of petrol.
2. The verb follows the whole subject: R, "has gone up".
3. "in the last" needs its noun right after it: S, "two months". So the end is Q S: **PRQS**.
4. The others: RPQS splits "The price" from "of petrol". PRSQ puts "two months" before "in the last", leaving the preposition without its noun. QPRS starts the sentence after "The price" with "in the last", which makes no sense.

## Questions and joining words
A question flips the subject and the helping verb: "You went" becomes "Where **did you** go?". The question word (where, when, why, what) comes first, then the helping verb (do, did, is, can), then the subject, then the main verb.

A question that sits inside another sentence does not flip: "Tell me where you went", not "Tell me where did you go". Why? It is no longer a question; it is the object of "tell me", so it takes the order of a statement.

Joining words start their own part of the sentence:

- "who", "which" and "that" come right after the noun they describe: "The man who lives next door".
- "because", "although", "when" and "if" start a clause with its own subject and verb: "although it was raining heavily".

```sim v01-build
items=the next train|leaves|for Delhi|when
order=SPRQ
roles=subject|verb|place (where to)|question word
start=Could you tell me
end=?
```

### Arrange into a question: P: did / Q: Where / R: you / S: go
level: easy
options: QPRS | QRPS | PRQS | QRSP
answer: a
sim: arrange items=Where|did|you|go
1. A question word comes first: Q, "Where".
2. Then the helping verb, then the subject, then the main verb: did you go.
3. The order is **QPRS**: Where did you go?
4. The others: QRPS ("Where you did go") forgets to flip the subject and helping verb. PRQS puts "Where" in the middle. QRSP leaves "did" at the end.

### Arrange the parts that follow "The match": P: went on / Q: although / R: it was raining / S: heavily
level: medium
options: PQRS | PSQR | QPRS | RQPS
answer: a
sim: v01-build start=The_match items=went_on|although|it_was_raining|heavily order=PQRS roles=verb|joining_word|clause_(subject_and_verb)|manner_(how) end=.
1. After the subject comes its verb: P, "went on". The match went on.
2. "although" starts a new clause, which needs its own subject and verb: although it was raining.
3. "heavily" says how it was raining, so it follows "raining": **PQRS**.
4. The others: PSQR says "the match went on heavily", which describes the match, not the rain. QPRS gives "although went on", a joining word with no subject. RQPS puts "it was raining" between the subject and its verb with no joining word.

### Arrange the parts that follow "Could you tell me": P: the next train / Q: leaves / R: for Delhi / S: when
level: hard
options: SPRQ | SQPR | PRSQ | QSPR
answer: a
sim: v01-build start=Could_you_tell_me items=the_next_train|leaves|for_Delhi|when order=SPRQ roles=subject|verb|place_(where_to)|question_word end=?
1. The question word starts the inside question: S, "when".
2. This question sits inside "Could you tell me", so it keeps statement order: subject, then verb. The subject is "the next train for Delhi" (P R) and the verb is Q, "leaves".
3. The order is **SPRQ**: Could you tell me when the next train for Delhi leaves?
4. The others: SQPR flips the verb before the subject ("when leaves the next train"), which only a direct question does. PRSQ and QSPR move "when" away from the start of its clause.
trap: "Could you tell me when does the next train leave?" sounds natural in speech, but a question inside a sentence never flips.

### Arrange the parts that follow "The man": P: is my uncle / Q: lives / R: who / S: next door
level: hard
options: RQSP | RSQP | SRQP | QRSP
answer: a
sim: v01-build start=The_man items=is_my_uncle|lives|who|next_door order=RQSP roles=main_verb|verb_of_the_who_part|joining_word|place_(where) end=.
1. "who" describes a noun, so it comes right after it: The man who.
2. The "who" part has its own verb and place: who lives next door.
3. Then the main sentence goes on with its own verb: is my uncle. The order is **RQSP**.
4. The others: RSQP gives "who next door lives", with the place before the verb. SRQP starts with "next door". QRSP gives "The man lives who next door", with "who" cut off from the verb it needs.
why: Cover the "who" part and the sentence still stands: "The man is my uncle". That shows where the main verb goes.
