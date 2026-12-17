title: Sentence Correction

A part of the sentence is marked, and you choose the version that makes the whole sentence right. Find the rule the marked part breaks, choose the option that fixes exactly that without breaking anything else, and choose "No improvement" only when the marked part is already right.

## Cheat sheet
| Look for | Wrong | Right |
| --- | --- | --- |
| Agreement: the verb matches its subject | Each of them have | Each of them has |
| No "will" after if, when, unless | If he will work | If he works |
| has or have + past form for "up to now" | I am knowing him for years | I have known him for years |
| had + past form for the earlier of two past events | the thief ran away by the time they came | the thief had run away |
| a or an by sound | an university | a university |
| prefer ... to | prefer tea than coffee | prefer tea to coffee |
| the reason ... is that | the reason was because | the reason was that |
| too ... to | too weak that he cannot walk | too weak to walk |
| consist of, comprise (no of) | consists from, comprises of | consists of, comprises |
| Words that repeat a meaning | return back, repeat again, each and every | return, repeat, every |
| A describing word goes next to what it describes | Walking home, the rain started | While I was walking home, the rain started |
| "only" goes next to the word it limits | I only lent him fifty | I lent him only fifty |
| No double comparison | more cleverer | cleverer |
| Compare like with like | the population of Mumbai is larger than Pune | than that of Pune |
| than any other, when the thing is in the group | taller than any boy in his class | taller than any other boy |
| one of the + plural | one of the best player | one of the best players |
| No improvement | the marked part breaks no rule | leave it |

> remember Words first: The **marked part** is the piece in bold that you may change. A **replacement** is an option you put in its place. **No improvement** means the marked part is already right. A **describing word or phrase** (also called a modifier) tells you more about a noun or a verb: "in a red dress", "only", "walking home". It is **misplaced** when it sits next to the wrong word, and **dangling** when the word it should describe is missing from the sentence. A **fixed expression** is a set of words that always go together, such as "prefer ... to".

## How to choose the best replacement
Sentence correction is spotting errors with one more step: once you find the error, you also pick the fix.

1. Read the whole sentence and find what the marked part breaks. Use the checks from Spotting Errors: agreement, tense, small words, comparisons, joining words.
2. Put each option into the sentence and read the whole sentence again. An option can fix one rule and break another.
3. Of the options that work, prefer the shortest and clearest.
4. Choose "No improvement" only if the marked part already breaks no rule.

Why read the whole sentence with each option, not just the option? Because the error often sits across the marked part and the words around it. "were present" is fine on its own; it is wrong only because the subject is "The manager". Pick each option below and read the sentence it makes.

```sim v05-swap
pre=The manager, along with his staff,
part=were present
post=at the meeting.
opts=was present|have been present|were presented|No improvement
ans=a
why='along with his staff' adds no one, so the subject is 'The manager', one person: was present|'have been' is still plural|'were presented' changes the meaning to being handed over, and is still plural|'were' does not agree with 'The manager'
```

## Grammar fixes: agreement, tense and small words
Most marked parts break one of the rules from Spotting Errors. The two most common are a verb that does not agree with its subject, and a tense that does not fit a time word in the sentence.

- "Each", "every", "either", "neither" take a singular verb.
- After "if", "when", "unless", a future event takes the present tense.
- "for" + a length of time with something still going on takes "has" or "have" + past form: I have known him for five years.
- The earlier of two past events takes "had".
- "a" or "an" goes by the sound that follows.

Why do tests mark these parts? Each one sounds right to many people in speech, so the test can see whether you know the rule or just go by ear.

### Choose the best replacement for the bold part: Each of the players **have been given** a new kit.
level: easy
options: has been given | have given | were given | No improvement
answer: a
sim: v05-swap pre=Each_of_the_players part=have_been_given post=a_new_kit. opts=has_been_given|have_given|were_given|No_improvement ans=a why='Each'_is_singular,_so_'has_been_given'|'have_given'_is_still_plural,_and_it_makes_the_players_do_the_giving|'were'_is_plural,_and_'Each'_is_singular|the_marked_part_is_wrong:_'Each'_needs_a_singular_verb
1. Cover "of the players": the subject is "Each", which is singular.
2. A singular subject takes "has": **has been given**.
3. The others: "have given" is still plural and makes the players the givers. "were given" is plural. "No improvement" keeps the plural "have".

### Choose the best replacement for the bold part: If he **will work** hard, he will pass.
level: easy
options: works | worked | would work | No improvement
answer: a
sim: v05-swap pre=If_he part=will_work post=hard,_he_will_pass. opts=works|worked|would_work|No_improvement ans=a why=after_'if',_the_present_tense_points_to_the_future:_If_he_works_hard|'worked'_would_need_'would_pass'_in_the_second_half|'would_work'_cannot_follow_'if'_here,_and_does_not_fit_'will_pass'|'will'_after_'if'_is_the_error
1. After "if", a future event takes the present tense.
2. So "If he works hard, he will pass": **works**.
3. The others: "worked" needs "would pass" to match. "would work" does not fit after "if" with "will pass". "No improvement" keeps "will" after "if".

### Choose the best replacement for the bold part: He is **an university** professor.
level: easy
options: a university | an universities | university | No improvement
answer: a
sim: v05-swap pre=He_is part=an_university post=professor. opts=a_university|an_universities|university|No_improvement ans=a why='university'_starts_with_a_'yoo'_sound,_a_consonant_sound,_so_'a'|one_professor_works_at_one_university,_and_'an'_is_still_wrong|one_professor_needs_an_article:_'He_is_university_professor'_is_not_English|'an'_goes_by_sound,_and_'university'_starts_with_a_consonant_sound
1. Say "university" aloud: it starts with "yoo", a consonant sound.
2. A consonant sound takes "a": **a university**.
3. The others: "an universities" is plural and keeps the wrong article. "university" alone leaves "professor" with no article. "No improvement" keeps "an".

### Choose the best replacement for the bold part: I **am knowing** him for five years.
level: medium
options: know | have known | had been knowing | No improvement
answer: b
sim: v05-swap pre=I part=am_knowing post=him_for_five_years. opts=know|have_known|had_been_knowing|No_improvement ans=b why='know'_is_present_only,_but_'for_five_years'_runs_from_the_past_up_to_now|something_that_began_in_the_past_and_still_goes_on_takes_have_+_past_form:_have_known|'know'_does_not_take_-ing,_and_'had'_puts_it_all_in_the_past|'know'_is_not_used_with_-ing
1. "for five years" runs from the past up to now: something that started in the past and still goes on.
2. That takes "have" + past form. "know" does not take -ing. So: **have known**.
3. The others: "know" is present only and does not reach back five years. "had been knowing" uses -ing with "know" and puts it all in the past. "No improvement" keeps "am knowing".
why: Verbs about the mind (know, believe, like, want, understand) describe a state, not an action in progress, so they rarely take -ing.

### Choose the best replacement for the bold part: By the time the police arrived, the thief **ran away**.
level: medium
options: had run away | has run away | have ran away | No improvement
answer: a
sim: v05-swap pre=By_the_time_the_police_arrived,_the_thief part=ran_away post=. opts=had_run_away|has_run_away|have_ran_away|No_improvement ans=a why=the_thief_left_before_the_police_came,_so_the_earlier_past_takes_'had':_had_run_away|'has'_is_present,_which_cannot_sit_with_'arrived'_in_the_past|'have'_does_not_agree_with_'the_thief',_and_'ran'_is_not_the_form_used_after_have|with_two_past_events,_the_earlier_one_needs_'had'
1. Two past events: the police arrived, and the thief ran away. The thief went first.
2. The earlier past event takes "had": **had run away**.
3. The others: "has run away" is present and clashes with "arrived". "have ran away" does not agree with "the thief", and the form after "have" is "run", not "ran". "No improvement" leaves the order of events unclear.

## Fixed expressions
Some words always come with the same partner. You cannot work these out from a rule; you learn the pair:

| Pattern | Example |
| --- | --- |
| prefer A to B | I prefer tea to coffee |
| the reason ... is that | The reason is that he was ill |
| too + describing word + to + verb | too weak to walk |
| so + describing word + that | so weak that he could not walk |
| consist of | The team consists of ten players |
| comprise (no of) | The team comprises ten players |
| no sooner ... than / hardly ... when | No sooner had I sat than it rang |
| lest ... should | Run lest you should miss the bus |
| as soon as, as long as, as well as | as soon as he came |

Why do "too" and "so" take different partners? "too weak to walk" says the weakness stops the walking, with "to" pointing at the action that cannot happen. "so weak that he could not walk" says how weak, then gives the result as a full clause after "that". Mixing them gives a sentence with half of each.

### Choose the best replacement for the bold part: I prefer tea **than** coffee.
level: easy
options: to | then | from | No improvement
answer: a
sim: v05-swap pre=I_prefer_tea part=than post=coffee. opts=to|then|from|No_improvement ans=a why='prefer'_takes_'to':_prefer_tea_to_coffee|'then'_is_about_time,_not_comparing|'from'_does_not_go_with_'prefer'|'than'_follows_-er_words_like_'better',_not_'prefer'
1. "prefer" always takes "to": prefer one thing to another.
2. So: I prefer tea **to** coffee.
3. The others: "then" is about time. "from" does not pair with "prefer". "than" belongs after -er words such as "better" ("I like tea better than coffee").

### Choose the best replacement for the bold part: The reason he was late **was because** the bus broke down.
level: medium
options: was that | is because | was due to | No improvement
answer: a
sim: v05-swap pre=The_reason_he_was_late part=was_because post=the_bus_broke_down. opts=was_that|is_because|was_due_to|No_improvement ans=a why='The_reason'_already_means_'because',_so_the_pattern_is_'the_reason_..._was_that'|'is'_breaks_the_past_tense,_and_'because'_still_repeats_'reason'|'due_to'_needs_a_noun_after_it,_not_a_whole_clause_like_'the_bus_broke_down'|'reason_..._because'_says_the_same_thing_twice
1. "The reason" already means "why", so "because" says it a second time.
2. The fixed pattern is "the reason ... is that" (here in the past, "was that"): **was that**.
3. The others: "is because" keeps the repeat and switches to the present. "was due to" needs a noun after it ("due to a breakdown"), not "the bus broke down". "No improvement" keeps the repeat.

### Choose the best replacement for the bold part: He is too weak **that he cannot walk**.
level: medium
options: to walk | so that he cannot walk | that he could not walk | No improvement
answer: a
sim: v05-swap pre=He_is_too_weak part=that_he_cannot_walk post=. opts=to_walk|so_that_he_cannot_walk|that_he_could_not_walk|No_improvement ans=a why='too'_is_followed_by_'to'_+_verb:_too_weak_to_walk|'too'_and_'so_that'_do_not_go_together|'too_..._that'_is_still_the_wrong_pair,_and_the_tense_changes|'too'_cannot_take_'that'
1. "too" pairs with "to" + verb: too weak to walk.
2. So: He is too weak **to walk**.
3. The others: "so that he cannot walk" puts "so" after "too". "that he could not walk" keeps the wrong pair "too ... that". "No improvement" keeps it too.
shortcut: "too ... to" already says "not": "too weak to walk" means he cannot walk. Adding "cannot" is a sign the pattern is wrong.

### Choose the best replacement for the bold part: The committee **consists from** ten members.
level: hard
options: consists of | comprises of | is consisted of | No improvement
answer: a
sim: v05-swap pre=The_committee part=consists_from post=ten_members. opts=consists_of|comprises_of|is_consisted_of|No_improvement ans=a why='consist'_takes_'of':_consists_of_ten_members|'comprise'_takes_no_preposition:_comprises_ten_members|'consist'_is_never_used_as_'is_consisted'|'consist_from'_is_not_a_pairing_English_uses
1. "consist" always takes "of": **consists of**.
2. The others: "comprises of" is a famous trap; "comprise" takes no preposition ("comprises ten members"). "is consisted of" turns "consist" into a passive, which it never is. "No improvement" keeps "from".
trap: "comprise" and "consist of" mean the same, so people mix their patterns. Remember: comprise, no of.

## Words that repeat a meaning
Some words already contain the idea that the next word adds. Saying both is called redundancy, and tests always mark it wrong:

- return back, revert back, repeat again (return, revert and repeat already mean "back" or "again");
- each and every (one is enough);
- cousin brother, cousin sister (a cousin is a cousin);
- the reason ... because (reason already means because);
- free gift, past history, final outcome, ascend up.

Why is it wrong if the meaning is clear? A test sentence is meant to be tight: every word should add something. The repeated word adds nothing, so the shorter option is the better one.

### Choose the best replacement for the bold part: Please **return back** the book by Monday.
level: easy
options: return | return it back | give back again | No improvement
answer: a
sim: v05-swap pre=Please part=return_back post=the_book_by_Monday. opts=return|return_it_back|give_back_again|No_improvement ans=a why='return'_already_means_'give_back'|'back'_still_repeats_'return',_and_'it'_and_'the_book'_now_name_the_thing_twice|'back_again'_repeats_the_idea|'return_back'_says_'back'_twice
1. "return" means "give back", so "back" repeats it.
2. Drop it: Please **return** the book by Monday.
3. The others: "return it back" keeps the repeat and names the book twice ("it" and "the book"). "give back again" repeats in a new way. "No improvement" keeps the repeat.

### Choose the best replacement for the bold part: **Each and every one of the students were** present.
level: hard
options: Every student was | Each and every students were | Every one of the students were | No improvement
answer: a
sim: v05-swap part=Each_and_every_one_of_the_students_were post=present. opts=Every_student_was|Each_and_every_students_were|Every_one_of_the_students_were|No_improvement ans=a why=one_word,_'Every',_is_enough,_and_'every_student'_takes_a_singular_verb|'every'_needs_a_singular_noun:_'every_students'_is_wrong,_and_so_is_'were'|'Every_one_of'_is_singular,_so_'were'_is_still_wrong|'each_and_every'_repeats_itself_and_'were'_does_not_agree
1. Two faults: "each and every" says the same thing twice, and the subject is singular (each one), so "were" is wrong.
2. Only one option fixes both: **Every student was**.
3. The others: "Each and every students were" makes "students" plural after "every" and keeps "were". "Every one of the students were" fixes the repeat but keeps "were". "No improvement" keeps both faults.
why: When the marked part is long, count the faults first. The right option must fix all of them.

## Describing words in the wrong place
A describing word or phrase describes whatever it sits next to. Put it next to the wrong word and the sentence says something you did not mean:

- "only" limits the word right after it. "I only lent him fifty rupees" limits "lent"; "I lent him only fifty rupees" limits the amount.
- A phrase like "with a broken bell" describes the noun just before it.
- A sentence that starts with "Walking down the road," must next name the person who was walking. "Walking down the road, a tree fell" says the tree was walking. This is a dangling describing phrase: the walker is missing.

Why does position decide this? English has no other way to mark what a describing word belongs to. The reader takes the nearest word. Tap a + below to move the word, and read what the sentence then means.

```sim v05-place
ex=only
pos=2
```

### Choose the best replacement for the bold part: **Walking down the road, a tree fell** in front of me.
level: medium
options: While I was walking down the road, a tree fell | Walking down the road, a tree was falling | A tree, walking down the road, fell | No improvement
answer: a
sim: v05-swap part=Walking_down_the_road,_a_tree_fell post=in_front_of_me. opts=While_I_was_walking_down_the_road,_a_tree_fell|Walking_down_the_road,_a_tree_was_falling|A_tree,_walking_down_the_road,_fell|No_improvement ans=a why=now_the_walker_is_'I',_and_the_tree_simply_fell|the_tree_is_still_the_one_walking|this_says_outright_that_the_tree_was_walking|as_written,_the_tree_is_walking_down_the_road
1. "Walking down the road," must describe the word right after the comma. As written, that is "a tree".
2. A tree cannot walk. The walker is "I", so name the walker: **While I was walking down the road, a tree fell**.
3. The others: "a tree was falling" still has the tree walking. "A tree, walking down the road, fell" says it outright. "No improvement" keeps the walking tree.

### Choose the best replacement for the bold part: I **only lent him** fifty rupees, not a hundred.
level: medium
options: lent him only | only lend him | lent only him | No improvement
answer: a
sim: v05-swap pre=I part=only_lent_him post=fifty_rupees,_not_a_hundred. opts=lent_him_only|only_lend_him|lent_only_him|No_improvement ans=a why='only'_now_sits_next_to_'fifty_rupees',_the_amount_being_limited|'lend'_is_the_wrong_tense,_and_'only'_is_still_in_the_wrong_place|'only_him'_means_no_one_else_got_money,_which_is_not_the_point|'only'_sits_by_'lent',_but_the_contrast_'not_a_hundred'_is_about_the_amount
1. "not a hundred" shows what is being limited: the amount.
2. "only" must sit next to the amount: I **lent him only** fifty rupees.
3. The others: "only lend him" changes the tense and keeps "only" by the verb. "lent only him" limits the person: he was the only one I lent to. "No improvement" limits "lent", as if lending were all I did.

### Choose the best replacement for the bold part: The boy **sold a bicycle to the old man with a broken bell**.
level: hard
options: sold the old man a bicycle with a broken bell | sold to the old man with a broken bell a bicycle | with a broken bell sold a bicycle to the old man | No improvement
answer: a
sim: v05-swap pre=The_boy part=sold_a_bicycle_to_the_old_man_with_a_broken_bell post=. opts=sold_the_old_man_a_bicycle_with_a_broken_bell|sold_to_the_old_man_with_a_broken_bell_a_bicycle|with_a_broken_bell_sold_a_bicycle_to_the_old_man|No_improvement ans=a why='with_a_broken_bell'_now_sits_next_to_'a_bicycle',_the_thing_that_has_the_bell|the_bell_is_still_next_to_the_old_man|now_the_boy_has_the_broken_bell|as_written,_the_old_man_has_the_broken_bell
1. A bell belongs to the bicycle, so "with a broken bell" must sit right after "a bicycle".
2. Put the person first and the thing second: sold the old man a bicycle with a broken bell. That is **sold the old man a bicycle with a broken bell**.
3. The others: the second option still has the old man with the bell. The third gives the bell to the boy. "No improvement" leaves it with the old man.

## Comparisons
Four rules cover the comparison questions:

- **No double comparison:** "cleverer" or "more clever", never "more cleverer".
- **Like with like:** a population is compared with a population: "larger than that of Pune".
- **"any other" when the thing is in the group:** Rohan is in his class, so he is "taller than any other boy in his class". Without "other", he would have to be taller than himself.
- **"one of the" + plural:** "one of the best players", because "one of" picks from a group.

Why "any other"? "taller than any boy in his class" includes Rohan in "any boy". Nothing can be taller than itself, so the sentence says something impossible. "other" takes him out of the group.

### Choose the best replacement for the bold part: She is **more cleverer** than her sister.
level: easy
options: cleverer | most clever | much more cleverer | No improvement
answer: a
sim: v05-swap pre=She_is part=more_cleverer post=than_her_sister. opts=cleverer|most_clever|much_more_cleverer|No_improvement ans=a why='cleverer'_already_means_'more_clever'|'most'_is_for_picking_one_out_of_three_or_more,_and_'than'_needs_the_-er_form|still_'more'_and_'-er'_together|'more_cleverer'_compares_twice
1. "cleverer" already means "more clever", so "more cleverer" compares twice.
2. Drop "more": **cleverer**.
3. The others: "most clever" is for one out of three or more, and does not fit "than". "much more cleverer" keeps the double comparison. "No improvement" keeps it too.

### Choose the best replacement for the bold part: The population of Mumbai is larger than **Pune**.
level: medium
options: that of Pune | those of Pune | the Pune | No improvement
answer: a
sim: v05-swap pre=The_population_of_Mumbai_is_larger_than part=Pune post=. opts=that_of_Pune|those_of_Pune|the_Pune|No_improvement ans=a why='that_of_Pune'_means_'the_population_of_Pune':_a_population_compared_with_a_population|'those'_is_plural,_but_'population'_is_singular|a_city_name_takes_no_'the',_and_it_is_still_a_city,_not_a_population|a_population_cannot_be_larger_than_a_city
1. The sentence compares a population with "Pune", a city. Compare a population with a population.
2. "that of Pune" means "the population of Pune": **that of Pune**.
3. The others: "those of Pune" is plural, but there is one population. "the Pune" is still a city, and a city name takes no "the". "No improvement" keeps the population-and-city mismatch.

### Choose the best replacement for the bold part: He is one of the **best player** in the team.
level: medium
options: best players | better players | good player | No improvement
answer: a
sim: v05-swap pre=He_is_one_of_the part=best_player post=in_the_team. opts=best_players|better_players|good_player|No_improvement ans=a why='one_of'_picks_from_a_group,_so_the_noun_is_plural:_one_of_the_best_players|'better'_compares_two_things,_not_a_whole_team|'one_of_the_good_player'_is_still_singular_after_'one_of'|'one_of_the'_needs_a_plural_noun
1. "one of" picks one from a group, so the noun after it is plural.
2. So: one of the **best players**.
3. The others: "better" compares two, not a whole team. "good player" is still singular. "No improvement" keeps "player" singular.

### Choose the best replacement for the bold part: Rohan is taller than **any boy** in his class.
level: hard
options: any other boy | all boys | any other boys | No improvement
answer: a
sim: v05-swap pre=Rohan_is_taller_than part=any_boy post=in_his_class. opts=any_other_boy|all_boys|any_other_boys|No_improvement ans=a why=Rohan_is_in_the_class_himself,_so_he_must_be_compared_with_the_other_boys:_any_other_boy|'all_boys'_still_includes_Rohan,_who_cannot_be_taller_than_himself|'any'_here_takes_a_singular_noun:_any_other_boy|as_written,_Rohan_is_taller_than_every_boy_in_the_class,_himself_included
1. Rohan is a boy in his class, so "any boy in his class" includes Rohan.
2. Nobody is taller than himself. Take him out of the group with "other": **any other boy**.
3. The others: "all boys" still includes Rohan. "any other boys" is plural after "any", where one boy at a time is meant. "No improvement" compares Rohan with himself.
trap: If Rohan were compared with another class, "any boy" would be right: "Rohan is taller than any boy in the other section".

## When nothing needs changing
Some marked parts are already right, and the answer is "No improvement". Tests use these to check that you do not change a sentence just because you were asked to.

Choose it only after putting every option into the sentence. If each option breaks a rule or changes the meaning, and the marked part breaks none, leave it. Why be this careful? It is as easy to change a right sentence as to miss a wrong one, and only testing every option tells the two apart.

### Choose the best replacement for the bold part: She has lived in Pune **since** 2015.
level: easy
options: for | from | in | No improvement
answer: d
sim: v05-swap pre=She_has_lived_in_Pune part=since post=2015. opts=for|from|in|No_improvement ans=d why='for'_needs_a_length_of_time,_like_'for_ten_years'|'from'_needs_an_end_point_too,_like_'from_2015_to_2020'|'in_2015'_would_need_'lived',_not_'has_lived'|'since'_+_a_point_in_time_with_'has_lived'_is_right
1. "has lived" is for something that began in the past and still goes on. 2015 is a point in time, and a point takes "since".
2. The marked part is right: **No improvement**.
3. The others: "for" needs a length of time (for ten years). "from" needs an end too (from 2015 to 2020). "in 2015" needs the simple past "lived".

### Choose the best replacement for the bold part: Neither the teacher nor the students **were** ready.
level: medium
options: was | is | has been | No improvement
answer: d
sim: v05-swap pre=Neither_the_teacher_nor_the_students part=were post=ready. opts=was|is|has_been|No_improvement ans=d why=the_nearer_subject,_'the_students',_is_plural,_so_'was'_does_not_agree|'is'_is_singular_and_also_changes_the_tense|'has_been'_is_singular|'were'_agrees_with_the_nearer_subject,_'the_students'
1. With neither ... nor, the verb agrees with the nearer subject: "the students", which is plural.
2. "were" is plural, so the marked part is right: **No improvement**.
3. The others: "was", "is" and "has been" are all singular, which would agree with "the teacher", the further subject.
trap: "Neither" often makes people reach for a singular verb. That is the rule for "neither" alone ("Neither of them was ready"), not for "neither ... nor".
