import { expect, test } from "bun:test";
import { audioKey, similarSongs, songKey } from "./duplicates";

test("a YouTube audio URL is known by its video id, any other by its URL", () => {
  expect(audioKey("https://music.youtube.com/watch?v=matchedaaaa")).toBe("matchedaaaa");
  expect(audioKey("https://youtu.be/matchedaaaa")).toBe("matchedaaaa");
  expect(audioKey("https://soundcloud.com/ida/hallo")).toBe("https://soundcloud.com/ida/hallo");
});

const key = (artist: string, title: string) => songKey({ artist, title });

test("case, spacing, punctuation and featured artists are ignored", () => {
  const plain = key("Ida im Liederkasten", "Hallo du!");
  expect(key("ida  im LIEDERKASTEN", "hallo du")).toBe(plain);
  expect(key("Ida im Liederkasten", "Hallo, du (feat. Paul)")).toBe(plain);
  expect(key("Ida im Liederkasten feat. Paul", "Hallo du")).toBe(plain);
  expect(key("Ida im Liederkasten ft. Paul", "Hallo du")).toBe(plain);
});

test("a different version or another artist is not the same song", () => {
  const plain = key("Ida", "Hallo du");
  expect(key("Ida", "Hallo du (Live)")).not.toBe(plain);
  expect(key("Ida", "Hallo du (Remix)")).not.toBe(plain);
  expect(key("Ida", "Hallo du Teil 2")).not.toBe(plain);
  expect(key("Paul", "Hallo du")).not.toBe(plain);
  // A second main artist makes it another recording, as far as a cautious check can tell.
  expect(key("Ida, Paul", "Hallo du")).not.toBe(plain);
});

test("a song whose artist or title is empty after cleaning has no key", () => {
  expect(key("", "Hallo")).toBeNull();
  expect(key("Ida", "!!!")).toBeNull();
});

const song = (videoId: string, artist: string, title: string) => ({ videoId, artist, title });

test("songs with the same key point at each other, the rest at nothing", () => {
  const similar = similarSongs([
    song("aaaaaaaaaaa", "Ida", "Hallo du!"),
    song("bbbbbbbbbbb", "Paul", "Im Advent"),
    song("ccccccccccc", "IDA", "hallo du"),
    song("ddddddddddd", "", "!!!"),
    song("eeeeeeeeeee", "", "???"),
  ]);
  expect(similar.get("aaaaaaaaaaa")).toEqual(["ccccccccccc"]);
  expect(similar.get("ccccccccccc")).toEqual(["aaaaaaaaaaa"]);
  expect(similar.get("bbbbbbbbbbb")).toEqual([]);
  expect(similar.get("ddddddddddd")).toEqual([]);
});
