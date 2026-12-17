// Assumptions, Conclusions and Courses of Action: tap I or II to test it against the statement.
// An assumption is tested by putting its opposite next to the statement; a conclusion by marking
// which of its words the statement gives and which it adds; a course of action by three questions.
(() => {
  const { esc } = APT;
  const GOOD = "var(--green)", BAD = "var(--accent)", GREY = "var(--ink-3)";
  const tint = (ok, s) => `<span style="color:${ok ? GOOD : BAD}">${s}</span>`;
  const OPTIONS = ["Neither I nor II", "Only I", "Only II", "Both I and II"];
  const answer = (c) => (c.either ? "Either I or II" : OPTIONS[(c.items[0].ok ? 1 : 0) + (c.items[1].ok ? 2 : 0)]);

  // ---------- the cases, numbered as the questions in the chapter
  const ASSUME = {
    1: { s: "A notice in a library: Please keep your phone on silent inside the reading room.", items: [
      { t: "People in the reading room may carry phones.", neg: "Nobody ever brings a phone into the reading room.", ok: true, why: "then the notice is pointless" },
      { t: "A ringing phone disturbs people who are reading.", neg: "A ringing phone disturbs nobody.", ok: true, why: "then there is no reason for the notice" },
    ] },
    2: { s: "A travel agent tells a friend: Book your train ticket at least a week early to get a seat.", items: [
      { t: "Seats on a train can run out close to the day of travel.", neg: "There are always seats left, even on the day.", ok: true, why: "then booking early gains nothing, and the advice falls apart" },
      { t: "Train fares never change.", neg: "Train fares change from time to time.", ok: false, why: "the advice is about getting a seat, and still makes sense" },
    ] },
    3: { s: "The city council has decided to plant 10,000 trees along the main roads to reduce dust.", items: [
      { t: "Trees can help reduce dust along roads.", neg: "Trees do nothing about dust.", ok: true, why: "then the reason for the decision is gone" },
      { t: "There is room along the main roads for the trees.", neg: "There is no room along the roads to plant them.", ok: true, why: "then the decision cannot be carried out, and no council would make it" },
    ] },
    4: { s: "An advertisement: Our new toothpaste fights tooth decay. Buy one, get one free!", items: [
      { t: "An offer of something free can bring in buyers.", neg: "A free offer brings in nobody.", ok: true, why: "then the offer in the advertisement is pointless" },
      { t: "Other toothpastes do not fight tooth decay.", neg: "Other toothpastes fight decay too.", ok: false, why: "the advertisement still makes sense: it never compares itself with anyone" },
    ] },
    5: { s: "Ravi to Meena: If you want to pass the exam, practise on the past papers.", items: [
      { t: "Meena wants to pass the exam.", neg: "Meena does not care about passing.", ok: false, why: "the advice starts with \"if\", so it still makes sense: Ravi has not taken her wish for granted" },
      { t: "Practising on past papers is the only way to pass.", neg: "There are other ways to pass as well.", ok: false, why: "Ravi says past papers help, not that nothing else does: the advice still stands" },
    ] },
    6: { s: "A hotel notice: Guests are requested to switch off the air conditioner when they leave the room.", items: [
      { t: "Guests will always forget to switch it off otherwise.", neg: "Some guests would remember on their own.", ok: false, why: "the request still makes sense: it only needs some guests to forget. \"Always\" is too strong" },
      { t: "Guests may do as the notice asks.", neg: "No guest will ever do what the notice asks.", ok: true, why: "then putting up the notice is pointless" },
    ] },
  };

  // a conclusion in pieces: [text, true when the statement gives it]
  const FOLLOW = {
    1: { s: "All the students in Class 10 passed the science test. Priya is a student in Class 10.", items: [
      { parts: [["Priya passed the science test.", true]], ok: true, why: "every Class 10 student passed, and Priya is one" },
      { parts: [["Priya", true], [" scored the highest marks", false], [" in the class.", true]], ok: false, why: "passing says nothing about whose marks were highest" },
    ] },
    2: { s: "The train to Pune leaves at 7 am every day. Today it left at 7:20 am.", items: [
      { parts: [["The train was late today.", true]], ok: true, why: "20 minutes after its usual time is late" },
      { parts: [["The train is late", true], [" every day.", false]], ok: false, why: "the statement is about today only" },
    ] },
    3: { s: "Sales of umbrellas in the town doubled in July compared with June.", items: [
      { parts: [["It rained more", false], [" in July than in June.", true]], ok: false, why: "a likely reason, but the statement gives no reason at all" },
      { parts: [["More umbrellas were sold in July than in June.", true]], ok: true, why: "doubled means more" },
    ] },
    4: { s: "The board will meet on Monday to decide whether to close the old branch.", either: true, items: [
      { parts: [["The old branch will be closed.", false]], ok: false, why: "the decision has not been made yet" },
      { parts: [["The old branch will not be closed.", false]], ok: false, why: "nor this: but one of the two must happen, so the answer is either" },
    ] },
    5: { s: "No animal in this zoo can swim. Some ducks live in this zoo.", items: [
      { parts: [["Some ducks cannot swim.", true]], ok: true, why: "the ducks in this zoo are animals in this zoo, and none of those can swim" },
      { parts: [["Ducks are good swimmers.", false]], ok: false, why: "true in real life, but it goes against the statement, and only the statement counts" },
    ] },
    6: { s: "Of the 120 people who applied for the job, only 12 were called for an interview.", items: [
      { parts: [["108 applicants were not called for an interview.", true]], ok: true, why: "120 - 12 = 108" },
      { parts: [["The 12 who were called", true], [" were the best applicants.", false]], ok: false, why: "the statement says nothing about how the 12 were chosen" },
    ] },
    7: { s: "Most of the shops on this street close on Sunday. Ravi's shop is on this street.", items: [
      { parts: [["Ravi's shop", true], [" closes on Sunday.", false]], ok: false, why: "\"most\" is not \"all\": Ravi's could be one of the few that stay open" },
      { parts: [["Ravi's shop may be open on Sunday.", true]], ok: true, why: "some shops stay open, so this is possible, and \"may\" claims no more than that" },
    ] },
  };

  // a course of action against the three tests: [question, passed, note]
  const ACT = {
    1: { s: "Every monsoon many children in a village fall ill because the well water gets dirty.", items: [
      { t: "The village should be given a way to clean its drinking water, such as filters.", tests: [["practical?", true, "filters cost little"], ["tackles the problem?", true, "clean water, fewer illnesses"], ["in proportion?", true, "a small step for a real harm"]] },
      { t: "Everyone in the village should be moved to the city.", tests: [["practical?", false, "a whole village cannot be moved for this"], ["tackles the problem?", true, "they would no longer drink the well water"], ["in proportion?", false, "far bigger than the problem"]] },
    ] },
    2: { s: "A busy crossing near a school has had three accidents this month.", items: [
      { t: "A traffic officer or a signal should be placed at the crossing in school hours.", tests: [["practical?", true, "easy to arrange"], ["tackles the problem?", true, "controls the traffic where the accidents happen"], ["in proportion?", true, "fits the danger"]] },
      { t: "The school should be shut down.", tests: [["practical?", false, "the children still need a school"], ["tackles the problem?", false, "the crossing stays as dangerous"], ["in proportion?", false, "far too extreme"]] },
    ] },
    3: { s: "Many passengers miss their flights because the security queue at the airport takes too long.", items: [
      { t: "More security counters should be opened at busy hours.", tests: [["practical?", true, "airports can do this"], ["tackles the problem?", true, "a shorter queue"], ["in proportion?", true, "a normal step"]] },
      { t: "Passengers should be told to come to the airport earlier.", tests: [["practical?", true, "a simple message"], ["tackles the problem?", true, "time enough for the queue"], ["in proportion?", true, "asks little of anyone"]] },
    ] },
    4: { s: "The price of onions has risen sharply because of a poor harvest.", items: [
      { t: "The government should release onions from its stores into the market.", tests: [["practical?", true, "the stores are kept for this"], ["tackles the problem?", true, "more supply, lower prices"], ["in proportion?", true, "a normal step"]] },
      { t: "People should be banned from eating onions.", tests: [["practical?", false, "no one could enforce it"], ["tackles the problem?", false, "the harvest is still poor"], ["in proportion?", false, "absurdly extreme"]] },
    ] },
    5: { s: "A factory worker hurt his hand on a machine because he did not wear gloves, which the rules require.", items: [
      { t: "The factory should be closed until an inquiry is complete.", tests: [["practical?", true, "it could be done"], ["tackles the problem?", false, "the cause is a broken rule, not the factory"], ["in proportion?", false, "one injury does not justify closing it"]] },
      { t: "All the machines in the factory should be replaced.", tests: [["practical?", false, "very costly"], ["tackles the problem?", false, "the machine was not at fault"], ["in proportion?", false, "far too extreme"]] },
    ] },
  };
  for (const c of Object.values(ACT)) for (const it of c.items) it.ok = it.tests.every((x) => x[1]);

  // one simulation for each kind, all built the same way: tap I or II to test it
  function judge(title, cases, show) {
    const keys = Object.keys(cases).map(Number);
    return {
      title,
      html: true,
      controls: { case: { label: "case", pick: keys, v: keys[0] } },
      init(v) { v.tested = {}; },
      draw(v) {
        const c = cases[v.case];
        let out = `<p><span style="color:${GREY}">statement:</span> ${esc(c.s)}</p>`;
        c.items.forEach((it, i) => {
          const n = i ? "II" : "I", key = v.case + ":" + n, done = v.tested[key];
          out += `<p><span class="tile${done ? (it.ok ? " on" : " bad") : ""}" data-hit="${key}" role="button" tabindex="0">${n}</span>${show.head(it)}</p>`;
          if (done) out += show.body(it);
        });
        return out;
      },
      work(v) {
        const c = cases[v.case], done = c.items.map((_, i) => v.tested[v.case + ":" + (i ? "II" : "I")]);
        if (!done[0] || !done[1]) return [`tap ${done[0] ? "II" : done[1] ? "I" : "I and II"} to test ${done[0] || done[1] ? "it" : "each one"} against the statement`];
        return [`I ${show.verb(c.items[0].ok)}, II ${show.verb(c.items[1].ok)}${c.either ? ", but one of the two must be true" : ""}: the answer is <b>${answer(c)}</b>`];
      },
      click(v, id) { v.tested[id] = !v.tested[id]; },
    };
  }

  APT.sim("l11-assume", judge("the negation test: tap I or II to put its opposite next to the statement", ASSUME, {
    head: (it) => esc(it.t),
    body: (it) => `<p style="color:${GREY}">suppose not: ${esc(it.neg)}</p>` +
      `<p>${tint(it.ok, it.ok ? "the statement falls apart, so it is implicit" : "the statement still stands, so it is not implicit")}: ${esc(it.why)}</p>`,
    verb: (ok) => (ok ? "is implicit" : "is not"),
  }));

  APT.sim("l11-follow", judge("tap I or II: green words come from the statement, red words are added", FOLLOW, {
    head: (it) => it.parts.map(([t]) => esc(t)).join(""),
    body: (it) => `<p>${it.parts.map(([t, ok]) => tint(ok, esc(t))).join("")}</p>` +
      `<p>${tint(it.ok, it.ok ? "follows" : "does not follow")}: ${esc(it.why)}</p>`,
    verb: (ok) => (ok ? "follows" : "does not"),
  }));

  APT.sim("l11-act", judge("tap I or II to put it through the three tests", ACT, {
    head: (it) => esc(it.t),
    body: (it) => it.tests.map(([q, ok, note]) => `<p>${tint(ok, (ok ? "✓ " : "✗ ") + q)} ${esc(note)}</p>`).join("") +
      `<p>${tint(it.ok, it.ok ? "passes all three: it follows" : "fails a test: it does not follow")}</p>`,
    verb: (ok) => (ok ? "follows" : "does not"),
  }));
})();
