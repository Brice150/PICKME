-- The pictures move from the database to the disk: a row now names its file. The former base64
-- column is kept so that the files can be rebuilt from it, and is no longer read by the application
-- once they exist.
ALTER TABLE pictures ADD COLUMN file_name VARCHAR(64);
