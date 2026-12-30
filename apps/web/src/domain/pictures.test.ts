import assert from "node:assert/strict";
import { test } from "node:test";
import { pictureUri, readPicture } from "./pictures.ts";

test("a coin finds its picture from the address it was launched with", () => {
  assert.equal(readPicture("elf"), "elf");
  assert.equal(readPicture("tap-raid:elf"), "elf");
  assert.equal(readPicture(pictureUri("elf")), "elf");
  assert.equal(readPicture("https://example.com/metadata/elf"), null);
});
