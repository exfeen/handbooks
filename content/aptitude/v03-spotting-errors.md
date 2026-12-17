title: Spotting Errors

Each question hides at most one broken rule in one part of a sentence. Read the whole sentence, find its subject and verb, and test each part against a short list of rules: agreement, tense, the small words (articles, prepositions, pronouns), comparisons and joining words.

## Cheat sheet
| Rule | Right | Use it when |
| --- | --- | --- |
| The verb agrees with its subject, not with a nearby noun | The quality of these apples **is** poor | words sit between the subject and the verb |
| each, every, either, neither, everyone, nobody are singular | Each of the boys **has** a pen | the subject starts with one of these |
| and joins two subjects into a plural | Ram and Sita **are** here | two subjects joined by and |
| with or and nor, the nearer subject decides | Neither the teacher nor the students **were** late | either ... or, neither ... nor |
| along with, as well as, with, besides add no one | The captain, along with his men, **was** saved | a subject followed by one of these |
| "a number of" is plural, "the number of" is singular | A number of books **are** missing | number of |
| After if, when, unless, as soon as: no "will" | If it **rains**, we will stay in | a condition or a time about the future |
| since + a point in time, for + a length of time | since 2019, for ten years | has been, have lived |
| had + past form for the earlier of two past events | the show **had** started when we arrived | two things happened in the past |
| a before a consonant sound, an before a vowel sound | an hour, a university | a or an |
| Fixed prepositions | afraid **of**, good **at**, discuss (no about) | a preposition looks odd |
| After a preposition or "let": me, him, her, us, them | between you and **me**, let us | a pronoun after a small word |
| No double comparison | wider, not more wider | more or most with -er or -est |
| Compare like with like | the climate of Shimla is cooler than **that of** Delhi | than or as compares two things |
| good describes a thing, well describes an action | She sings **well** | after an action verb |
| Fixed pairs of joining words | no sooner ... **than**, hardly ... **when**, although ... (no but) | a sentence starts with one of these |
| Lists keep one pattern | swimming, reading and **dancing** | a list or two joined parts |
| "No error" is a real answer | test every part first | nothing looks wrong |

> remember Words first: The **subject** is who or what the sentence is about, and the **verb** is the action or "being" word that goes with it. A subject is **singular** when it means one, and **plural** when it means more than one. **Agreement** means the verb matches the subject: one boy runs, two boys run. **Tense** is the time a verb shows: past, present or future. An **article** is a, an or the. A **preposition** is a small word like in, on, at, of. A **pronoun** stands in for a noun: I, me, he, him, they, them. The **object form** of a pronoun (me, him, her, us, them) is the one used after a verb or a preposition. **Parallel** parts of a sentence are parts joined by and, or, but, that should be built the same way.

## How to attack an error question
The sentence is cut into parts (a), (b), (c), and the last option is (d) "No error". Exactly one part is wrong, or none is.

1. Read the whole sentence once. Many errors only show across parts: a subject in (a) and its verb in (b).
2. Find the subject and its verb, and check that they agree. This one rule catches more errors than any other.
3. Check the tense against any time word (yesterday, since, by the time, if).
4. Check the small words: a or an, the preposition, the pronoun form.
5. Choose "No error" only after every part has passed.

Why work in this order? The checks run from the most common error to the least. Agreement and tense together cover about half of all these questions.

Try it: tap the part you think is wrong. A part that is fine is crossed out with the reason it passes.

```sim v03-parts
parts=My brother, as well as his friends,|are coming|to the party.
ans=b
notes='as well as his friends' is extra information between commas, so the subject is still 'My brother'|'as well as' adds no one: the subject is 'My brother', one person, so 'is coming'|'coming to the party' is right|not this: one part breaks a rule
fix=My brother, as well as his friends, is coming to the party.
```

### Spot the error: "The sun rise in the east."
level: easy
options: The sun | rise in | the east | No error
answer: b
sim: v03-parts parts=The_sun|rise_in|the_east. ans=b notes='The_sun'_takes_'the'_because_there_is_only_one_sun|'The_sun'_is_one_thing,_so_the_verb_needs_an_-s:_rises|directions_take_'the':_the_east|not_this:_one_part_breaks_a_rule fix=The_sun_rises_in_the_east.
1. The subject is "The sun", one thing. The verb is "rise".
2. One thing takes a verb with -s in the present: the sun rises. So (b) is wrong: **rise in**.
3. The others: "The sun" rightly takes "the", as there is only one. "the east" is right: directions take "the".

### Spot the error: "She has been working here since 2019."
level: easy
options: She has been | working here | since 2019 | No error
answer: d
sim: v03-parts parts=She_has_been|working_here|since_2019. ans=d notes='She'_is_one_person,_so_'has_been'_agrees|'has_been_working'_is_right_for_something_that_started_in_the_past_and_still_goes_on|'since'_goes_with_a_point_in_time,_and_2019_is_a_point_in_time|every_part_passes,_so_the_answer_is_No_error fix=She_has_been_working_here_since_2019.
1. Subject "She", verb "has been working": one person, "has". Agreement passes.
2. "has been working" is for something that began in the past and still goes on, and "since 2019" says when it began. Tense passes.
3. "since" goes with a point in time, and 2019 is one. Every part passes: **No error**.
why: Tests put a correct sentence in now and then. If you hunt for an error that is not there, you will find one, so trust the checks.

## Subject and verb agree
The verb must match its subject: one boy plays, two boys play. The hard part is finding the real subject, because other words often sit between it and the verb.

The trick is to **cover the extra words**. In "One of my friends is a pilot", cover "of my friends": "One is a pilot". The phrase only says which one, so the verb agrees with "One".

The rules for the tricky subjects:

- each, every, either, neither, everyone, somebody, nobody: singular.
- two subjects joined by "and": plural. But a pair seen as one thing, like "bread and butter" as one dish, is singular.
- along with, as well as, together with, with, besides: these add no one. Cover them.
- or, nor, either ... or, neither ... nor: the subject nearer the verb decides.
- "the number of" is one number: singular. "a number of" means many: plural.
- furniture, advice, news, luggage, information cannot be counted: singular.

Why does "along with" not make a plural when "and" does? "and" builds one subject out of two. "along with his men" is only extra information about the captain, usually set off by commas. Move the slider to step through the examples, and change the verb.

```sim v03-agree
ex=3
verb=be
```

### Spot the error: "Each of the students have submitted the assignment."
level: easy
options: Each of the students | have submitted | the assignment | No error
answer: b
sim: v03-parts parts=Each_of_the_students|have_submitted|the_assignment. ans=b notes='Each_of_the_students'_is_a_correct_subject:_each,_taken_one_at_a_time|'Each'_is_singular,_so_the_verb_is_'has_submitted'|'the_assignment'_is_right:_one_piece_of_work_that_everyone_knows_about|not_this:_one_part_breaks_a_rule fix=Each_of_the_students_has_submitted_the_assignment.
1. Cover "of the students". The subject is "Each".
2. "Each" means every one taken singly, so it is singular: "Each has submitted". The error is in **have submitted**.
3. The others: (a) is a correct way to start, and (c) "the assignment" is a known piece of work, so "the" fits.

### Spot the error: "The quality of these apples are not very good."
level: easy
options: The quality of these apples | are not | very good | No error
answer: b
sim: v03-parts parts=The_quality_of_these_apples|are_not|very_good. ans=b notes=fine:_the_subject_is_'The_quality',_and_'of_these_apples'_only_says_which_quality|cover_'of_these_apples':_'The_quality_are'_is_wrong._It_should_be_'is_not'|'very_good'_is_right_after_is_or_are|not_this:_one_part_breaks_a_rule fix=The_quality_of_these_apples_is_not_very_good.
1. Cover "of these apples". The subject is "The quality", which is one thing.
2. "The quality are" does not agree. It should be "is not": **are not** is the error.
3. The others: (a) is a correct subject, and "very good" correctly follows is or are.
trap: "apples are" sounds right because "apples" sits next to the verb. The verb never agrees with the nearest noun, only with the subject.

### Spot the error: "The captain, along with his players, were invited to the ceremony."
level: medium
options: The captain, along with his players, | were invited | to the ceremony | No error
answer: b
sim: v03-parts parts=The_captain,_along_with_his_players,|were_invited|to_the_ceremony. ans=b notes=fine_as_a_subject:_'along_with_his_players'_is_extra_information_between_commas|'along_with'_adds_no_one,_so_the_subject_is_'The_captain',_one_person:_'was_invited'|'invited_to'_is_the_right_preposition|not_this:_one_part_breaks_a_rule fix=The_captain,_along_with_his_players,_was_invited_to_the_ceremony.
1. Cover "along with his players": it sits between commas and adds no one to the subject.
2. The subject is "The captain", one person, so the verb is "was invited". The error is **were invited**.
3. The others: (a) is a correct subject, and "invited to" is the right preposition.
why: Swap "along with" for "and" and the verb would be "were": "The captain and his players were invited".

### Spot the error: "Neither the manager nor his assistants was present at the meeting."
level: medium
options: Neither the manager nor his assistants | was present | at the meeting | No error
answer: b
sim: v03-parts parts=Neither_the_manager_nor_his_assistants|was_present|at_the_meeting. ans=b notes='Neither_..._nor'_is_a_correct_pair|with_nor,_the_nearer_subject_decides:_'his_assistants'_is_plural,_so_'were_present'|'at_the_meeting'_is_right:_at_for_an_event|not_this:_one_part_breaks_a_rule fix=Neither_the_manager_nor_his_assistants_were_present_at_the_meeting.
1. With neither ... nor, the verb agrees with the subject nearer to it.
2. The nearer subject is "his assistants", which is plural, so the verb is "were present". The error is **was present**.
3. The others: "Neither ... nor" is a correct pair, and "at the meeting" uses "at" rightly for an event.
trap: "Neither" makes people think of "neither of them is". That rule is for "neither" alone. With "neither ... nor", look at the nearer subject.

### Spot the error: "A number of books is missing from the library."
level: hard
options: A number of books | is missing | from the library | No error
answer: b
sim: v03-parts parts=A_number_of_books|is_missing|from_the_library. ans=b notes=fine:_'A_number_of_books'_means_many_books|'A_number_of'_means_many,_so_the_verb_is_plural:_'are_missing'|'missing_from'_is_right|not_this:_one_part_breaks_a_rule fix=A_number_of_books_are_missing_from_the_library.
1. "A number of books" means "many books". Many is plural.
2. So the verb is "are missing", and the error is **is missing**.
3. The others: (a) is correct, and "missing from the library" is right.
trap: Covering "of books" leaves "A number is", which looks singular. "a number of" is the one phrase where that trick fails: it works like "many". Compare "The number of books is large", where "the number" really is one number.

## Tenses
A verb's tense must fit the time the sentence talks about. Three rules catch most tense errors:

- **No "will" after if, when, unless, as soon as, before.** "If it rains tomorrow, we will stay in." The present "rains" already points to the future because "tomorrow" says so.
- **since and for.** Both go with "has been" or "have lived" for something that started in the past and still goes on. "since" takes a point in time (since 2019, since Monday); "for" takes a length of time (for ten years).
- **Two past events.** The earlier one takes "had": "When we reached the hall, the show had already started." The show started first.

Why "had"? With two things in the past, "had" marks which one came first, the way "before" would. Without it, "the show already started" reads as if it started as we arrived.

### Spot the error: "If it will rain tomorrow, we will cancel the trip."
level: medium
options: If it will rain tomorrow, | we will cancel | the trip | No error
answer: a
sim: v03-parts parts=If_it_will_rain_tomorrow,|we_will_cancel|the_trip. ans=a notes=after_'if'_the_present_tense_already_points_to_the_future:_'If_it_rains_tomorrow'|'will_cancel'_is_right:_the_result_is_in_the_future|'the_trip'_is_right:_a_trip_both_people_know_about|not_this:_one_part_breaks_a_rule fix=If_it_rains_tomorrow,_we_will_cancel_the_trip.
1. After "if", a future event takes the present tense: "If it rains tomorrow".
2. So **If it will rain tomorrow,** is the error.
3. The others: "we will cancel" is right, because the result is in the future. "the trip" is a trip both people know about.

### Spot the error: "He has been living in this town since ten years."
level: medium
options: He has been living | in this town | since ten years | No error
answer: c
sim: v03-parts parts=He_has_been_living|in_this_town|since_ten_years. ans=c notes='has_been_living'_is_right_for_something_that_began_in_the_past_and_still_goes_on|'in_this_town'_is_right|ten_years_is_a_length_of_time,_so_it_takes_'for':_for_ten_years|not_this:_one_part_breaks_a_rule fix=He_has_been_living_in_this_town_for_ten_years.
1. "ten years" is a length of time, not a point in time.
2. A length of time takes "for": for ten years. The error is **since ten years**.
3. The others: "has been living" fits something that began in the past and goes on, and "in this town" is right.
why: Test it with a question. "Since when?" is answered with a point (since 2015). "For how long?" is answered with a length (for ten years).

### Spot the error: "By the time we reached the hall, the show already started."
level: hard
options: By the time we reached the hall, | the show | already started | No error
answer: c
sim: v03-parts parts=By_the_time_we_reached_the_hall,|the_show|already_started. ans=c notes='reached'_is_right:_the_simple_past_for_the_later_of_two_past_events|'the_show'_is_right|the_show_started_before_we_reached,_so_the_earlier_event_needs_'had':_had_already_started|not_this:_one_part_breaks_a_rule fix=By_the_time_we_reached_the_hall,_the_show_had_already_started.
1. Two past events: we reached the hall, and the show started. The show started first.
2. The earlier of two past events takes "had": the show had already started. The error is **already started**.
3. The others: "we reached" is right for the later event, and "the show" is right.

## Articles
"a" and "an" go by the **sound** that follows, not the letter:

- "an" before a vowel sound: an apple, an hour (the h is silent), an honest man, an MLA (said "em").
- "a" before a consonant sound: a book, a university and a useful tip (both start with a "yoo" sound), a one-day match ("wun").

"the" points to one known thing: the sun, the east, the best, a thing already mentioned, and the names of rivers, seas and mountain ranges.

Why go by sound? "an" exists only to stop two vowel sounds bumping into each other: "a apple" is hard to say. The spelling does not matter to the mouth.

### Spot the error: "She waited for a hour at the bus stop."
level: easy
options: She waited for | a hour | at the bus stop | No error
answer: b
sim: v03-parts parts=She_waited_for|a_hour|at_the_bus_stop. ans=b notes='waited_for'_is_right|'hour'_begins_with_a_vowel_sound_because_the_h_is_silent,_so_'an_hour'|'at_the_bus_stop'_is_right:_at_for_a_point|not_this:_one_part_breaks_a_rule fix=She_waited_for_an_hour_at_the_bus_stop.
1. Say "hour" aloud: the h is silent, so it begins with a vowel sound.
2. A vowel sound takes "an": an hour. The error is **a hour**.
3. The others: "waited for" and "at the bus stop" are both right.

### Spot the error: "He is an honest man and a useful friend."
level: medium
options: He is | an honest man | and a useful friend | No error
answer: d
sim: v03-parts parts=He_is|an_honest_man|and_a_useful_friend. ans=d notes='He_is'_agrees|'honest'_begins_with_a_vowel_sound_because_the_h_is_silent,_so_'an'_is_right|'useful'_begins_with_a_'yoo'_sound,_which_is_a_consonant_sound,_so_'a'_is_right|every_part_passes,_so_the_answer_is_No_error fix=He_is_an_honest_man_and_a_useful_friend.
1. "honest" is said "onest": a vowel sound, so "an honest" is right.
2. "useful" is said "yoosful": a consonant sound, so "a useful" is right.
3. "He is" agrees. Every part passes: **No error**.
trap: Going by the letters, you would want "a honest" and "an useful". Both are wrong: only the sound counts.

## Prepositions
Many words take one fixed preposition, and you have to know the pair:

| Word | Takes | Example |
| --- | --- | --- |
| afraid, fond, proud, aware | of | afraid of dogs |
| good, bad, clever | at | good at maths |
| interested, rich | in | interested in music |
| depend, rely, insist | on | depend on rain |
| married, similar, senior, junior, prefer | to | senior to me |
| discuss, describe, reach, enter, attend | nothing | discuss the plan |

The last row matters most: "discuss" already means "talk about", so "discuss about" says "about" twice.

### Spot the error: "The child is afraid from the dark and will not sleep alone."
level: easy
options: The child is afraid | from the dark | and will not sleep alone | No error
answer: b
sim: v03-parts parts=The_child_is_afraid|from_the_dark|and_will_not_sleep_alone. ans=b notes='The_child_is_afraid'_agrees_and_is_right|'afraid'_always_takes_'of':_afraid_of_the_dark|'will_not_sleep_alone'_is_right|not_this:_one_part_breaks_a_rule fix=The_child_is_afraid_of_the_dark_and_will_not_sleep_alone.
1. "afraid" always takes "of": afraid of the dark.
2. So **from the dark** is the error.
3. The others: "The child is afraid" agrees, and "will not sleep alone" is right.

### Spot the error: "We discussed about the problem for an hour."
level: medium
options: We discussed about | the problem | for an hour | No error
answer: a
sim: v03-parts parts=We_discussed_about|the_problem|for_an_hour. ans=a notes='discuss'_takes_its_object_straight,_with_no_'about':_discussed_the_problem|'the_problem'_is_right|'for_an_hour'_is_right:_for_a_length_of_time|not_this:_one_part_breaks_a_rule fix=We_discussed_the_problem_for_an_hour.
1. "discuss" means "talk about", so it takes its object straight: we discussed the problem.
2. "discussed about" says "about" twice, so **We discussed about** is the error.
3. The others: "the problem" and "for an hour" are right.

## Pronouns
A pronoun takes the **object form** (me, him, her, us, them) after a preposition or after a verb such as "let":

- between you and **me**, for him and **her**, with **us**;
- let **us** go, let you and **me** decide.

The test: drop the other person. "Between I" and "Let I go" are clearly wrong, so "between you and I" is wrong too. Adding "you and" does not change the form the pronoun needs.

### Spot the error: "Between you and I, this plan will not work."
level: easy
options: Between you and I, | this plan | will not work | No error
answer: a
sim: v03-parts parts=Between_you_and_I,|this_plan|will_not_work. ans=a notes=after_a_preposition_such_as_'between',_use_the_object_form:_between_you_and_me|'this_plan'_is_right|'will_not_work'_is_right|not_this:_one_part_breaks_a_rule fix=Between_you_and_me,_this_plan_will_not_work.
1. "between" is a preposition, so the pronoun after it takes the object form.
2. The object form of "I" is "me": between you and me. The error is **Between you and I,**.
3. The others: "this plan" and "will not work" are right.

## Describing words and comparisons
Three rules cover most errors here:

- **No double comparison.** "wider" already means "more wide", so "more wider" says "more" twice. The same goes for "most best".
- **Compare like with like.** "The climate of Shimla is cooler than Delhi" compares a climate with a city. Say "than that of Delhi" (that of = the climate of).
- **good and well.** "good" describes a thing (a good song); "well" describes how something is done (she sang well).

Why must the two sides of a comparison match? "than" sets two things side by side. If one is a climate and the other a city, the sentence says the climate is cooler than the city itself, which means nothing.

### Spot the error: "This road is more wider than that one."
level: easy
options: This road is | more wider than | that one | No error
answer: b
sim: v03-parts parts=This_road_is|more_wider_than|that_one. ans=b notes='This_road_is'_is_right|'wider'_already_means_more_wide,_so_'more_wider'_says_it_twice:_wider_than|'that_one'_is_right:_it_means_that_road|not_this:_one_part_breaks_a_rule fix=This_road_is_wider_than_that_one.
1. "wider" is already the comparing form of "wide".
2. "more wider" compares twice. It should be "wider than": **more wider than** is the error.
3. The others: "This road is" and "that one" (that road) are right.

### Spot the error: "She sang very good at the function."
level: easy
options: She sang | very good | at the function | No error
answer: b
sim: v03-parts parts=She_sang|very_good|at_the_function. ans=b notes='She_sang'_is_right|'good'_describes_a_thing,_and_'well'_describes_how_something_is_done:_she_sang_very_well|'at_the_function'_is_right|not_this:_one_part_breaks_a_rule fix=She_sang_very_well_at_the_function.
1. The word here says how she sang, so it describes an action.
2. An action takes "well", not "good": she sang very well. The error is **very good**.
3. The others: "She sang" and "at the function" are right.
why: After is, looks, seems or feels, "good" is right: "The song is good", "She looks good". Those verbs describe a state, not an action.

### Spot the error: "The climate of Shimla is cooler than Delhi."
level: medium
options: The climate of Shimla | is cooler than | Delhi | No error
answer: c
sim: v03-parts parts=The_climate_of_Shimla|is_cooler_than|Delhi. ans=c notes='The_climate_of_Shimla'_is_right|'is_cooler_than'_is_right|compare_a_climate_with_a_climate,_not_with_a_city:_than_that_of_Delhi|not_this:_one_part_breaks_a_rule fix=The_climate_of_Shimla_is_cooler_than_that_of_Delhi.
1. The two things compared are "the climate of Shimla" and "Delhi": a climate and a city.
2. Compare like with like: than that of Delhi, where "that of" means "the climate of". The error is **Delhi**.
3. The others: (a) is the subject, and "is cooler than" is right.

## Joining words and parallel parts
Some joining words come in fixed pairs:

- no sooner ... **than**: No sooner had he left than it rained.
- hardly or scarcely ... **when**: Hardly had he left when it rained.
- although or though ... (no "but"): Although it rained, we played. You may use "yet", never "but".
- not only ... but also, both ... and, either ... or: each half goes before the same kind of word.

**Parallel parts.** Parts joined by and, or, but must be built the same way: "swimming, reading and dancing", not "swimming, reading and to dance".

Why "no but" after "although"? Each joining word links two parts. "Although" already links them, so "but" adds a second link where only one is needed, like a bridge built twice over the same river.

### Spot the error: "No sooner did he reach the station when the train left."
level: medium
options: No sooner did he reach the station | when | the train left | No error
answer: b
sim: v03-parts parts=No_sooner_did_he_reach_the_station|when|the_train_left. ans=b notes='No_sooner_did_he_reach'_is_right:_after_'No_sooner'_the_helping_verb_comes_before_the_subject|'No_sooner'_is_always_followed_by_'than':_no_sooner_..._than|'the_train_left'_is_right|not_this:_one_part_breaks_a_rule fix=No_sooner_did_he_reach_the_station_than_the_train_left.
1. "No sooner" is a comparing word (sooner), and comparing words take "than".
2. So it should be "than", and **when** is the error.
3. The others: "No sooner did he reach" correctly puts "did" before "he", and "the train left" is right.
trap: "Hardly ... when" is the pair that takes "when". People mix the two up.

### Spot the error: "Although he worked hard, but he could not pass."
level: hard
options: Although he worked hard, | but he | could not pass | No error
answer: b
sim: v03-parts parts=Although_he_worked_hard,|but_he|could_not_pass. ans=b notes='Although_he_worked_hard'_is_right|'Although'_already_joins_the_two_parts,_so_'but'_is_one_joining_word_too_many:_drop_it,_or_use_'yet'|'could_not_pass'_is_right|not_this:_one_part_breaks_a_rule fix=Although_he_worked_hard,_he_could_not_pass.
1. "Although" already joins the two halves of the sentence.
2. "but" joins them a second time. Drop it (or use "yet"): **but he** is the error.
3. The others: "Although he worked hard" and "could not pass" are right.

### Spot the error: "She likes swimming, reading and to dance."
level: hard
options: She likes | swimming, reading | and to dance | No error
answer: c
sim: v03-parts parts=She_likes|swimming,_reading|and_to_dance. ans=c notes='She_likes'_agrees_and_is_right|'swimming,_reading'_sets_the_pattern:_-ing_words|a_list_keeps_one_pattern:_swimming,_reading_and_dancing|not_this:_one_part_breaks_a_rule fix=She_likes_swimming,_reading_and_dancing.
1. The list starts with two -ing words: swimming, reading.
2. The third item must match: dancing. "to dance" breaks the pattern, so **and to dance** is the error.
3. The others: "She likes" agrees, and "swimming, reading" sets the pattern.
why: "She likes to swim, to read and to dance" is also right. Either pattern works, as long as all three items follow it.

## The most common slips
These come up again and again. Learn the right form and you will spot the wrong one at once.

| Wrong | Right | Why |
| --- | --- | --- |
| one of my friend | one of my friends | "one of" picks from a group, so the noun is plural |
| I have seen him yesterday | I saw him yesterday | a finished past time takes the simple past |
| He did not went | He did not go | after do, does, did: the plain verb |
| return back, repeat again | return, repeat | the second word repeats the first |
| I am knowing him | I know him | know, like, want, believe rarely take -ing |
| advices, furnitures, informations | advice, furniture, information | these cannot be counted |
| He is senior than me | He is senior to me | senior, junior, prefer take "to" |
| cousin brother | cousin | "cousin" already says it |
| the most cleverest | the cleverest | no double comparison |
| Hardly had he left than | Hardly had he left when | hardly takes when |
| Each of them have | Each of them has | each is singular |
| lest he will fail | lest he should fail | lest takes should |

### Spot the error: "She gave me many useful advices before the exam."
level: medium
options: She gave me | many useful advices | before the exam | No error
answer: b
sim: v03-parts parts=She_gave_me|many_useful_advices|before_the_exam. ans=b notes='She_gave_me'_is_right|'advice'_cannot_be_counted:_no_'advices'_and_no_'many'._Say_'a_lot_of_useful_advice'|'before_the_exam'_is_right|not_this:_one_part_breaks_a_rule fix=She_gave_me_a_lot_of_useful_advice_before_the_exam.
1. "advice" is a word that cannot be counted, like water or furniture. It has no plural.
2. So "advices" is wrong, and "many" (which counts) is wrong with it: **many useful advices** is the error. Say "a lot of useful advice" or "many useful pieces of advice".
3. The others: "She gave me" and "before the exam" are right.
