import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { getHywayPictureFiles } from "@/core/hyway/getHywayPictureFiles";
import { getPresent, type LibraryWorld } from "../world";
import { getSources } from "./world";

When("I write the picture {string}", function (this: LibraryWorld, name: string) {
  const path = `ui/svg/${name}.svg`;
  const file = getHywayPictureFiles(getSources(this.hyway)).find((each) => each.path === path);
  this.text = getPresent(file, `the picture ${path}`).text;
});

Then("the pictures written should be {string}", function (this: LibraryWorld, names: string) {
  const written = getHywayPictureFiles(getSources(this.hyway)).map(({ path }) => path);
  const expected = names === "" ? [] : names.split(",");
  assert.deepStrictEqual(
    written,
    expected.map((name) => `ui/svg/${name}.svg`),
  );
});

Then("writing the pictures should fail with:", function (this: LibraryWorld, message: string) {
  assert.throws(
    () => getHywayPictureFiles(getSources(this.hyway)),
    (error: unknown) => {
      assert.ok(error instanceof RangeError);
      assert.strictEqual(error.message, message);
      return true;
    },
  );
});
