-- Writing room, part 3: free writing, no daily prompt. People can post more than one piece a day.
ALTER TABLE room_posts DROP CONSTRAINT IF EXISTS room_posts_environment_day_author_hash_key;
