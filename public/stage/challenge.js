// The 30-day "one good line a day" challenge. Each day: a plain prompt (round 1), then a twist
// that unlocks once the line is ready (round 2). Each week trains one of the Coach goals.

export const WEEKS = [
  { name: "Find your voice", goals: ["voice"], note: "This week the coach only observes." },
  { name: "Precise words", goals: ["precise"] },
  { name: "Show, don't tell", goals: ["show"] },
  { name: "No AI phrases, and keep your voice", goals: ["noai", "voice"] },
  { name: "The finish", goals: ["voice"] },
];

const d = (week, prompt, twist) => ({ week, prompt, twist });

export const DAYS = [
  d(0, "Write one sentence about the first five minutes after you woke up today: what you saw, heard or did first.", "Now without “I”."),
  d(0, "Picture the kitchen in the home you grew up in. Write one sentence about one smell, and when you'd notice it.", "Now without naming any feeling."),
  d(0, "Pick a saying your parents or grandparents used. Write it in English, and when they'd say it.", "Translate it word for word, then make it land in English."),
  d(0, "A colleague sends you a report full of mistakes, due tomorrow. Write the first line of your reply.", "Make it kinder without making it vaguer."),
  d(0, "Look out of your window after dark, or picture your street. Write one sentence about what's moving and what's still.", "Rewrite it as one 30-word sentence, then as 3 words."),
  d(0, "Think of something you finished this year that took real effort. Write one sentence about the moment you finished it.", "Say only what it cost you."),
  d(0, "Voice card: read your six lines. Copy the one that sounds most like you, and finish: “This sounds like me because…”", "Rewrite it, keeping everything that sounds like you."),

  d(1, "Think of a meal you still remember years later. Write one sentence about the first bite: what was on the plate, who was there.", "Banned: good, nice, delicious, amazing."),
  d(1, "Picture a colleague walking into the office on a Monday morning. Write one sentence about how they come through the door.", "Show their mood with the verb. No adverbs."),
  d(1, "A neighbour's child asks, “What do you do all day?” Write the answer you'd give them.", "No job titles, no words you'd use at work."),
  d(1, "Write one sentence about the last time you got caught in the rain: where you were going, and what you did.", "Exactly 12 words."),
  d(1, "Something you lost and never found: a key, a ring, a notebook. Write one sentence about when you realised it was gone.", "Cut 30% of the words, keep the meaning."),
  d(1, "Choose a word from your first language you wish English had. Write one sentence about a moment you needed it.", "Make the reader feel it without defining it."),
  d(1, "Edit day: pick a line from this week. Replace every word the coach marks as vague.", "Now cut one more word."),

  d(2, "Think of the minutes before an interview or exam you remember. Write one sentence about where you were sitting and what you were doing.", "Never say nervous, scared or anxious."),
  d(2, "Think of a friend you've drifted apart from. Write one sentence about the last time you sat at the same table.", "Only describe what's on the table between you."),
  d(2, "When do you miss home most: a time of day, a place, a sound? Write one sentence about that moment.", "One object, one action."),
  d(2, "Write one sentence about the moment you read a message with good news: where you were, and what you did next.", "Show it with your body, not your words."),
  d(2, "Think of the longest meeting you sat through this month. Write one sentence about what was on the screen and what everyone was doing.", "Make it funny without a joke."),
  d(2, "Write one sentence about the last message that made you angry: who sent it and what it said.", "Under 15 words, no exclamation mark."),
  d(2, "Edit day: find a line where you named a feeling outright, like “I was happy”. Rewrite it as a moment someone could film.", "Under 20 words."),

  d(3, "You're posting on LinkedIn about something you learned at work this month. Write the first line of the post.", "It can't sound like anyone else's."),
  d(3, "A friend asks over dinner why you keep doing your job. Write the answer you'd give.", "Banned: passion, journey, impact, game-changer."),
  d(3, "Write one sentence about the street you live on, for someone who's never been there.", "Ask ChatGPT for a line about it, then write the one only you could write."),
  d(3, "Remember a mistake you made in English that people noticed: a word, a phrase, a mix-up. Write one sentence about what happened.", "Keep the mistake's charm in the line."),
  d(3, "Think of someone who helped you when you'd just moved or started something new. Write them one sentence about what they did.", "Without “grateful”, “means a lot” or “thank you”."),
  d(3, "Pick something your first language describes differently from English: a colour, the weather, a feeling. Write one sentence that uses your language's way of seeing it.", "Don't explain it. Trust the reader."),
  d(3, "Edit day: find the line this month that sounds least like you, and rewrite it.", "Make it the shortest line of your month."),

  d(4, "Read all your lines from the month. Choose the 10 you want in your book, and paste them here.", "Put them in an order that tells a story."),
  d(4, "Finish this sentence: “When I write in English, I…”", "Make it the line you'd want on the first page of your book."),
];
