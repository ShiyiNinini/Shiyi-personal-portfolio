'use strict';

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.WamCalculator = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const COURSE_PATTERN = /^([A-Z]{3})([1-9][0-9]{3})$/;

  const text = {
    en: {
      courseRequired: "Enter a course code.",
      courseInvalid: "Use 3 letters and 4 digits, like FIT2102.",
      levelInvalid: "Only level 1, 2, and 3 courses are supported.",
      markRequired: "Enter a mark.",
      markInvalid: "Mark must be a number between 0 and 100.",
      ready: "Add courses to calculate your WAM.",
      fixRows: "Fix the highlighted rows before calculating.",
      noRows: "Add at least one valid course.",
      weightedCredits: "weighted credits",
      level: "Level",
      fullWeight: "full weight",
      halfWeight: "half weight",
    },
    zh: {
      courseRequired: "请输入课程代码。",
      courseInvalid: "课程代码需为 3 个字母 + 4 个数字，例如 FIT2102。",
      levelInvalid: "目前只支持 level 1、2、3 的课程。",
      markRequired: "请输入分数。",
      markInvalid: "分数必须是 0 到 100 之间的数字。",
      ready: "添加课程后即可计算 WAM。",
      fixRows: "请先修正高亮行再计算。",
      noRows: "请至少添加一门有效课程。",
      weightedCredits: "加权 credits",
      level: "Level",
      fullWeight: "完整权重",
      halfWeight: "一半权重",
    },
  };

  function languageMessages(language) {
    return text[language] || text.en;
  }

  function parseCourse(courseCode, language = "en") {
    const messages = languageMessages(language);
    const normalisedCode = String(courseCode || "").trim().toUpperCase();

    if (!normalisedCode) {
      return { courseCode: "", level: null, weightedCredits: null, error: messages.courseRequired };
    }

    const match = normalisedCode.match(COURSE_PATTERN);

    if (!match) {
      return { courseCode: normalisedCode, level: null, weightedCredits: null, error: messages.courseInvalid };
    }

    const level = Number(match[2][0]);

    if (![1, 2, 3].includes(level)) {
      return { courseCode: normalisedCode, level, weightedCredits: null, error: messages.levelInvalid };
    }

    return {
      courseCode: normalisedCode,
      level,
      weightedCredits: level === 1 ? 3 : 6,
      error: "",
    };
  }

  function parseMark(mark, language = "en") {
    const messages = languageMessages(language);
    const stringMark = String(mark ?? "").trim();
    const numericMark = Number(stringMark);

    if (!stringMark) {
      return { mark: null, error: messages.markRequired };
    }

    if (!Number.isFinite(numericMark) || numericMark < 0 || numericMark > 100) {
      return { mark: null, error: messages.markInvalid };
    }

    return { mark: numericMark, error: "" };
  }

  function calculateWam(entries, language = "en") {
    let weightedMarkTotal = 0;
    let totalWeightedCredits = 0;

    const rows = entries.map((entry) => {
      const course = parseCourse(entry.courseCode, language);
      const mark = parseMark(entry.mark, language);
      const error = [course.error, mark.error].filter(Boolean).join(" ");

      if (!error) {
        weightedMarkTotal += mark.mark * course.weightedCredits;
        totalWeightedCredits += course.weightedCredits;
      }

      return {
        courseCode: course.courseCode,
        mark: mark.mark,
        level: course.level,
        weightedCredits: course.weightedCredits,
        error,
      };
    });

    const hasErrors = rows.some((row) => row.error);
    const wam = hasErrors || totalWeightedCredits === 0
      ? null
      : Number((weightedMarkTotal / totalWeightedCredits).toFixed(2));

    return {
      rows,
      hasErrors,
      wam,
      totalWeightedCredits: hasErrors ? null : totalWeightedCredits,
    };
  }

  function initWamCalculator() {
    const app = document.querySelector("[data-wam-calculator]");
    if (!app) return;

    const language = app.dataset.language || "en";
    const messages = languageMessages(language);
    const tableBody = app.querySelector("[data-wam-rows]");
    const addButton = app.querySelector("[data-wam-add-row]");
    const clearButton = app.querySelector("[data-wam-clear]");
    const calculateButton = app.querySelector("[data-wam-calculate]");
    const wamValue = app.querySelector("[data-wam-value]");
    const creditValue = app.querySelector("[data-wam-credits]");
    const status = app.querySelector("[data-wam-status]");
    const template = app.querySelector("[data-wam-row-template]");

    const rowLabels = {
      coursePlaceholder: app.dataset.coursePlaceholder || "FIT2102",
      markPlaceholder: app.dataset.markPlaceholder || "75",
      removeLabel: app.dataset.removeLabel || "Remove row",
    };

    function entriesFromDom() {
      return Array.from(tableBody.querySelectorAll("[data-wam-row]")).map((row) => ({
        courseCode: row.querySelector("[data-wam-course]").value,
        mark: row.querySelector("[data-wam-mark]").value,
      }));
    }

    function updateRow(row, data) {
      row.querySelector("[data-wam-course]").value = data.courseCode || row.querySelector("[data-wam-course]").value.trim().toUpperCase();
      row.querySelector("[data-wam-level]").textContent = data.level ? `${messages.level} ${data.level}` : "-";
      row.querySelector("[data-wam-weight]").textContent = data.weightedCredits
        ? `${data.weightedCredits} ${messages.weightedCredits}`
        : "-";
      row.querySelector("[data-wam-error]").textContent = data.error;
      row.classList.toggle("has-error", Boolean(data.error));
    }

    function renderResult() {
      const rows = Array.from(tableBody.querySelectorAll("[data-wam-row]"));
      const result = calculateWam(entriesFromDom(), language);

      result.rows.forEach((rowData, index) => updateRow(rows[index], rowData));

      if (result.hasErrors) {
        wamValue.textContent = "--";
        creditValue.textContent = "--";
        status.textContent = messages.fixRows;
        status.classList.add("is-error");
        return result;
      }

      if (result.rows.length === 0) {
        wamValue.textContent = "--";
        creditValue.textContent = "0";
        status.textContent = messages.noRows;
        status.classList.add("is-error");
        return result;
      }

      wamValue.textContent = result.wam.toFixed(2);
      creditValue.textContent = String(result.totalWeightedCredits);
      status.textContent = messages.ready;
      status.classList.remove("is-error");
      return result;
    }

    function addRow(courseCode = "", mark = "") {
      const fragment = template.content.cloneNode(true);
      const row = fragment.querySelector("[data-wam-row]");
      const courseInput = row.querySelector("[data-wam-course]");
      const markInput = row.querySelector("[data-wam-mark]");
      const removeButton = row.querySelector("[data-wam-remove]");

      courseInput.placeholder = rowLabels.coursePlaceholder;
      markInput.placeholder = rowLabels.markPlaceholder;
      removeButton.setAttribute("aria-label", rowLabels.removeLabel);
      courseInput.value = courseCode;
      markInput.value = mark;

      row.addEventListener("input", renderResult);
      removeButton.addEventListener("click", function () {
        row.remove();
        renderResult();
      });

      tableBody.append(row);
      renderResult();
    }

    addButton.addEventListener("click", function () { addRow(); });
    clearButton.addEventListener("click", function () {
      tableBody.innerHTML = "";
      addRow();
      addRow();
    });
    calculateButton.addEventListener("click", renderResult);

    addRow("AMU1005", "80");
    addRow("FIT2102", "70");
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initWamCalculator);
  }

  return { calculateWam, parseCourse, parseMark, initWamCalculator };
});
