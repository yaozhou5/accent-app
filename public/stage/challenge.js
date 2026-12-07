// The 30-day "one good line a day" challenge. Each day: a plain prompt (round 1), then a twist
// that unlocks once the line is ready (round 2). Each week trains one of the Coach goals.

export const WEEKS = [
  { name: "Find your voice", goals: ["voice"], note: "This week the coach only observes." },
  { name: "Precise words", goals: ["precise"] },
  { name: "Show, don't tell", goals: ["show"] },
  { name: "Keep your voice", goals: ["voice"] },
  { name: "The finish", goals: ["voice"] },
];

const d = (week, prompt, twist, model) => ({ week, prompt, twist, model });
// About one day in three is an "in the style of" day: a short public-domain passage, and the
// writer tells their own story the same way. No analysis, no right answer: just borrow the move.
// from: where the line sits in the book and what is happening. move: what the writer does, in one line, so you can borrow it.
const m = (author, work, year, text, from, move) => ({ author, work, year, text, from, move });

export const DAYS = [
  d(0, "In the style of Woolf: begin your morning with one small thing you did or decided, in one sentence.", "Now like Woolf, about yourself in the third person: “[Your name] said…”",
    m("Virginia Woolf", "Mrs Dalloway", 1925, "Mrs. Dalloway said she would buy the flowers herself.", "The very first line of the novel. Clarissa Dalloway is giving a party tonight, and the whole book follows this one June day in London.", "Start in the middle. No setup, no explanation: one small decision, and the reader leans in to find out why.")),
  d(0, "In the style of Wilde: fill the kitchen you grew up in with the exact smells, in one sentence.", "Now three smells, like Wilde: one strong, one heavy, one delicate.",
    m("Oscar Wilde", "The Picture of Dorian Gray", 1890, "The studio was filled with the rich odour of roses, and when the light summer wind stirred amidst the trees of the garden, there came through the open door the heavy scent of the lilac, or the more delicate perfume of the pink-flowering thorn.", "The first line of the novel. We are in the studio of the painter Basil, who is finishing a portrait of a beautiful young man, Dorian Gray.", "Set the scene with smell before sight. Name each scent exactly, and let the long sentence drift like the summer wind.")),
  d(0, "Pick a saying your parents or grandparents used. Write it in English, and when they'd say it.", "Translate it word for word, then make it land in English."),
  d(0, "A colleague sends you a report full of mistakes, due tomorrow. Write the first line of your reply.", "Make it kinder without making it vaguer."),
  d(0, "In the style of Joyce: look out of your window after dark, or picture your street, and write one sentence with a verb nobody else would choose.", "Now keep your verb, and cut every other word that isn’t needed.",
    m("James Joyce", "Dubliners, “Eveline”", 1914, "She sat at the window watching the evening invade the avenue.", "The first line of the story. Eveline, a young woman in Dublin, is deciding whether to leave home for good with a sailor.", "Give an everyday thing a surprising verb. The evening \"invades\": you feel her unease without being told.")),
  d(0, "Think of something you finished this year that took real effort. Write one sentence about the moment you finished it.", "Say only what it cost you."),
  d(0, "Voice card: read your six lines. Copy the one that sounds most like you, and finish: “This sounds like me because…”", "Rewrite it, keeping everything that sounds like you."),

  d(1, "In the style of Fitzgerald: write the first bite of a meal you still remember with things, not adjectives.", "Now join your things with “and”, like Fitzgerald: “among the … and the … and the …”",
    m("F. Scott Fitzgerald", "The Great Gatsby", 1925, "In his blue gardens men and girls came and went like moths among the whisperings and the champagne and the stars.", "From chapter 3. The narrator, Nick, describes the huge summer parties at his neighbour Gatsby's mansion.", "Join a list with \"and\" instead of commas. The rhythm runs on and on, like the party itself.")),
  d(1, "Picture a colleague walking into the office on a Monday morning. Write one sentence about how they come through the door.", "Show their mood with the verb. No adverbs."),
  d(1, "A neighbour's child asks, “What do you do all day?” Write the answer you'd give them.", "No job titles, no words you'd use at work."),
  d(1, "In the style of Brontë: write the last time you got caught in the rain through what it stopped you doing.", "Now in 12 words or fewer, still without the word “rain”.",
    m("Charlotte Brontë", "Jane Eyre", 1847, "There was no possibility of taking a walk that day.", "The first line of the novel. Ten-year-old Jane lives with a cruel aunt and cousins, and the rain keeps everyone inside, where the trouble starts.", "Open with what didn't happen. A cancelled plan makes the reader ask: so what happened instead?")),
  d(1, "Something you lost and never found: a key, a ring, a notebook. Write one sentence about when you realised it was gone.", "Cut 30% of the words, keep the meaning."),
  d(1, "Choose a word from your first language you wish English had. Write one sentence about a moment you needed it.", "Make the reader feel it without defining it."),
  d(1, "Edit day: pick a line from this week. Replace every word the coach marks as vague.", "Now cut one more word."),

  d(2, "Think of the minutes before an interview or exam you remember. Write one sentence about where you were sitting and what you were doing.", "Never say nervous, scared or anxious."),
  d(2, "In the style of Mansfield: think of a friend you've drifted apart from, and tell the last time you sat at the same table through one object.", "Now open with the weather, like Mansfield, before you reach the object.",
    m("Katherine Mansfield", "Miss Brill", 1920, "Although it was so brilliantly fine—the blue sky powdered with gold and great spots of light like white wine splashed over the Jardins Publiques—Miss Brill was glad that she had decided on her fur.", "The first line of the story. Miss Brill, a lonely Englishwoman living in France, goes to the park for her Sunday walk.", "Fill the middle with bright detail, then land on one small, slightly odd choice. The fur tells you who she is.")),
  d(2, "In the style of Joyce: write one sentence about when you miss home most, and let one sound and its rhythm carry it.", "Now repeat two words, turned around, like Joyce’s “falling faintly … faintly falling”.",
    m("James Joyce", "Dubliners, “The Dead”", 1914, "His soul swooned slowly as he heard the snow falling faintly through the universe and faintly falling, like the descent of their last end, upon all the living and the dead.", "The very last line of the story, and of the whole book. After a party, Gabriel watches the snow falling across Ireland and thinks about life and death.", "Repeat words and flip them: \"falling faintly… faintly falling\". The echo slows the reader down, like snow.")),
  d(2, "Write one sentence about the moment you read a message with good news: where you were, and what you did next.", "Show it with your body, not your words."),
  d(2, "Think of the longest meeting you sat through this month. Write one sentence about what was on the screen and what everyone was doing.", "Make it funny without a joke."),
  d(2, "Write one sentence about the last message that made you angry: who sent it and what it said.", "Under 15 words, no exclamation mark."),
  d(2, "Edit day: find a line where you named a feeling outright, like “I was happy”. Rewrite it as a moment someone could film.", "Under 20 words."),

  d(3, "In the style of Fitzgerald: open a LinkedIn post about something you learned at work this month with something you're still turning over.", "Now start with “In my”, like Fitzgerald, and keep it under 25 words.",
    m("F. Scott Fitzgerald", "The Great Gatsby", 1925, "In my younger and more vulnerable years my father gave me some advice that I've been turning over in my mind ever since.", "The first line of the novel. Nick looks back on the summer he met Gatsby. The advice, in the next line, is not to judge people.", "Begin by looking back. \"Ever since\" tells the reader this story changed the narrator, before they know how.")),
  d(3, "A friend asks over dinner why you keep doing your job. Write the answer you'd give.", "Banned: passion, journey, impact, game-changer."),
  d(3, "In the style of Joyce: write one sentence about your street, with the one hour or detail only someone who lives there would know.", "Now give your street one human trait, like Joyce’s “blind” street.",
    m("James Joyce", "Dubliners, “Araby”", 1914, "North Richmond Street, being blind, was a quiet street except at the hour when the Christian Brothers' School set the boys free.", "The first line of the story. A boy on a quiet Dublin street falls for his friend's older sister.", "Describe a place like a person. The street is \"blind\" (a dead end) and quiet until the boys are \"set free\".")),
  d(3, "In the style of Twain: remember a mistake you made in English that people noticed, and tell it in a voice that keeps the mistake.", "Now speak straight to the reader, like Huck: start with “You”.",
    m("Mark Twain", "Adventures of Huckleberry Finn", 1884, "You don't know about me without you have read a book by the name of The Adventures of Tom Sawyer; but that ain't no matter.", "The first line of the novel. Huck, a runaway boy from Missouri, tells the whole story himself, in his own spoken English.", "Write the way you talk. Huck's grammar is \"wrong\" on purpose, and that is exactly why he sounds alive.")),
  d(3, "Think of someone who helped you when you'd just moved or started something new. Write them one sentence about what they did.", "Without “grateful”, “means a lot” or “thank you”."),
  d(3, "Pick something your first language describes differently from English: a colour, the weather, a feeling. Write one sentence that uses your language's way of seeing it.", "Don't explain it. Trust the reader."),
  d(3, "Edit day: find the line this month that sounds least like you, and rewrite it.", "Make it the shortest line of your month."),

  d(4, "Read all your lines from the month. Choose the 10 you want in your book, and paste them here.", "Put them in an order that tells a story."),
  d(4, "Finish this sentence: “When I write in English, I…”", "Make it the line you'd want on the first page of your book."),
];
