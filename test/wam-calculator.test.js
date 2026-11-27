const assert = require("node:assert/strict");

const { calculateWam, parseCourse } = require("../assets/js/wam-calculator.js");

const cases = [
  {
    name: "weights level 1 courses at half credit and level 2 courses at full credit",
    run() {
      const result = calculateWam([
        { courseCode: "AMU1005", mark: 80 },
        { courseCode: "FIT2102", mark: 70 },
      ]);

      assert.equal(result.hasErrors, false);
      assert.equal(result.totalWeightedCredits, 9);
      assert.equal(result.wam, 73.33);
      assert.deepEqual(
        result.rows.map((row) => ({
          courseCode: row.courseCode,
          level: row.level,
          weightedCredits: row.weightedCredits,
        })),
        [
          { courseCode: "AMU1005", level: 1, weightedCredits: 3 },
          { courseCode: "FIT2102", level: 2, weightedCredits: 6 },
        ],
      );
    },
  },
  {
    name: "normalises lower-case course codes",
    run() {
      const course = parseCourse("fit2102");

      assert.deepEqual(course, {
        courseCode: "FIT2102",
        level: 2,
        weightedCredits: 6,
        error: "",
      });
    },
  },
  {
    name: "rejects unsupported course levels",
    run() {
      const result = calculateWam([{ courseCode: "FIT4101", mark: 88 }]);

      assert.equal(result.hasErrors, true);
      assert.equal(result.wam, null);
      assert.match(result.rows[0].error, /Only level 1, 2, and 3/);
    },
  },
  {
    name: "rejects invalid marks",
    run() {
      const result = calculateWam([{ courseCode: "FIT2102", mark: 101 }]);

      assert.equal(result.hasErrors, true);
      assert.equal(result.wam, null);
      assert.match(result.rows[0].error, /between 0 and 100/);
    },
  },
];

let failures = 0;

for (const testCase of cases) {
  try {
    testCase.run();
    console.log(`ok - ${testCase.name}`);
  } catch (error) {
    failures += 1;
    console.error(`not ok - ${testCase.name}`);
    console.error(error);
  }
}

if (failures > 0) {
  process.exitCode = 1;
}
