/* SPDX-License-Identifier: AGPL-3.0-or-later */
/* Parity tests: docs/vcore.js audit must agree with src/detection/policy.py.
   Run with:  node tests/test_vcore_audit.js   (no browser, no model) */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = path.resolve(__dirname, "..");
const sandbox = { self: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "docs", "vcore.js"), "utf8"), sandbox);
const Core = sandbox.self.VestraCore;

const classes = JSON.parse(fs.readFileSync(path.join(root, "docs", "assets", "classes.json"), "utf8"));
const policy = JSON.parse(fs.readFileSync(path.join(root, "docs", "assets", "clean_desk_policy.json"), "utf8"));
const ID = {};
classes.forEach((name, i) => { ID[name] = i; });
const d = (name, score = 0.9, box = [0, 0, 100, 100]) => ({ cls: ID[name], score, box });

const tests = {
  clean_desk_passes() {
    const r = Core.auditDesk([d("Monitor"), d("Keyboard"), d("Computer mouse")], policy, ID);
    assert.strictEqual(r.status, "PASS");
  },
  phone_fails() {
    assert.strictEqual(Core.auditDesk([d("Smartphone", 0.8)], policy, ID).status, "FAIL");
  },
  mug_only_needs_review() {
    assert.strictEqual(Core.auditDesk([d("Mug", 0.8)], policy, ID).status, "REVIEW");
  },
  person_counted_once() {
    const r = Core.auditDesk([d("Person", 0.9, [0, 0, 100, 200]), d("Person", 0.6, [5, 5, 102, 198])], policy, ID);
    assert.strictEqual(r.status, "REVIEW");
    assert.strictEqual(r.people, 1);
  },
  low_confidence_ignored() {
    assert.strictEqual(Core.auditDesk([d("Smartphone", 0.1)], policy, ID).status, "PASS");
  },
  same_object_two_labels_most_severe_wins() {
    const r = Core.auditDesk([d("Book", 0.9, [10, 10, 200, 150]), d("Notebook", 0.5, [12, 12, 198, 152])], policy, ID);
    assert.strictEqual(r.findings.length, 1);
    assert.strictEqual(r.findings[0].name, "Notebook");
    assert.strictEqual(r.status, "FAIL");
  },
  separate_objects_not_merged() {
    const r = Core.auditDesk([d("Smartphone", 0.8, [0, 0, 50, 90]), d("Smartphone", 0.7, [300, 0, 350, 90])], policy, ID);
    assert.strictEqual(r.findings.length, 2);
  },
  per_class_threshold_is_a_floor() {
    const kept = Core.applyThresholds([d("Mug", 0.30), d("Mug", 0.40), d("Pen", 0.26)], 0.25, { [ID.Mug]: 0.35 });
    assert.deepStrictEqual(kept.map((k) => k.score), [0.40, 0.26]);
  },
  policy_classes_exist() {
    policy.rules.forEach((rule) => assert.ok(rule["class"] in ID, "unknown class " + rule["class"]));
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { fn(); console.log("PASS  " + name); } catch (error) { failed += 1; console.log("FAIL  " + name + ": " + error.message); }
}
console.log(`\n${Object.keys(tests).length - failed}/${Object.keys(tests).length} passed`);
process.exit(failed ? 1 : 0);
