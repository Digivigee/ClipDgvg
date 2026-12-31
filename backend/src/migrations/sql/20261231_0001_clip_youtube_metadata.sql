-- Add AI-generated YouTube metadata pack (title, description, hashtags, tags, thumbnail_prompt) per clip.
ALTER TABLE generated_clips ADD COLUMN IF NOT EXISTS youtube_metadata JSONB;
