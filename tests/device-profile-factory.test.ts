import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DeviceProfileFactory } from "../src/services/lighthouse/devices/DeviceProfileFactory";

describe("DeviceProfileFactory", () => {
  const factory = new DeviceProfileFactory();

  it("defaults to mobile when no devices are provided", () => {
    assert.deepEqual(factory.parse(undefined, ["mobile"]), ["mobile"]);
  });

  it("parses a comma-separated device list and drops duplicates", () => {
    assert.deepEqual(factory.parse("mobile, desktop, mobile, tablet", ["mobile"]), [
      "mobile",
      "desktop",
      "tablet",
    ]);
  });

  it("rejects unknown devices", () => {
    assert.throws(
      () => factory.parse("watch", ["mobile"]),
      /Invalid device "watch"/
    );
  });

  it("returns Lighthouse settings for each profile", () => {
    const mobile = factory.create("mobile").getSettings();
    const desktop = factory.create("desktop").getSettings();
    const tablet = factory.create("tablet").getSettings();

    assert.equal(mobile.formFactor, "mobile");
    assert.equal(mobile.screenEmulation.width, 412);
    assert.equal(desktop.formFactor, "desktop");
    assert.equal(desktop.screenEmulation.width, 1350);
    assert.equal(desktop.screenEmulation.mobile, false);
    assert.equal(tablet.formFactor, "mobile");
    assert.equal(tablet.screenEmulation.width, 768);
    assert.equal(tablet.screenEmulation.mobile, true);
  });
});
