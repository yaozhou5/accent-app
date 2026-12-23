-- Writing room, part 2: short notes as well as word suggestions, and notes on a whole post.
-- kind = 'word' (suggest a replacement for one word) or 'note' (say what you think).
-- word_index = -1 means the note is about the whole post.
ALTER TABLE room_suggestions ADD COLUMN kind text NOT NULL DEFAULT 'word';
ALTER TABLE room_suggestions DROP CONSTRAINT IF EXISTS room_suggestions_post_id_author_hash_word_index_key;
-- One word suggestion per word per person; notes can repeat.
CREATE UNIQUE INDEX room_suggestions_one_word ON room_suggestions(post_id, author_hash, word_index) WHERE kind = 'word';
CREATE INDEX idx_room_suggestions_author ON room_suggestions(author_hash);
CREATE INDEX idx_room_posts_author ON room_posts(environment, author_hash, day DESC);
