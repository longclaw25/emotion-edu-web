/* =========================================================
   國小高年級情緒教育學習網頁 — 共用互動腳本
   功能：自動暫存、統一批改與閱讀四層次詳解、步驟狀態、複製成果與列印
   ========================================================= */

(function () {
  const root = document.querySelector("[data-lesson-id]");
  if (!root) return;

  const lessonId = root.dataset.lessonId;
  const lessonTitle = root.dataset.lessonTitle || document.title;
  const storageKey = "emotion_edu_" + lessonId;

  const studentClass = document.getElementById("student-class");
  const studentNo = document.getElementById("student-no");
  const studentName = document.getElementById("student-name");
  const watchDone = document.getElementById("watch-done");
  const reflectionInput = document.getElementById("reflection-input");
  const charCount = document.getElementById("char-count");
  const saveIndicator = document.getElementById("save-indicator");
  const submitQuizBtn = document.getElementById("submit-quiz-btn");
  const resetQuizBtn = document.getElementById("reset-quiz-btn");
  const quizSummary = document.getElementById("quiz-summary");
  const copyResultBtn = document.getElementById("copy-result-btn");
  const printBtn = document.getElementById("print-btn");
  const clearAllBtn = document.getElementById("clear-all-btn");
  const exportToast = document.getElementById("export-toast");
  const localFileNotice = document.getElementById("local-file-notice");

  if (localFileNotice && window.location.protocol === "file:") {
    localFileNotice.hidden = false;
  }

  const questionItems = Array.from(document.querySelectorAll(".question-item"));
  let isGraded = false;

  // 讀取本機暫存
  function loadState() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const data = JSON.parse(raw);

      if (studentClass && data.studentClass) studentClass.value = data.studentClass;
      if (studentNo && data.studentNo) studentNo.value = data.studentNo;
      if (studentName && data.studentName) studentName.value = data.studentName;
      if (watchDone && typeof data.watchDone === "boolean") watchDone.checked = data.watchDone;
      if (reflectionInput && data.reflection) reflectionInput.value = data.reflection;

      if (data.answers) {
        Object.keys(data.answers).forEach((qName) => {
          const val = data.answers[qName];
          const radio = document.querySelector(
            'input[name="' + qName + '"][value="' + val + '"]'
          );
          if (radio) {
            radio.checked = true;
          }
        });
      }

      updateOptionHighlights();
      updateCharCount();

      if (data.isGraded) {
        gradeQuiz(false);
      }
      updateStepBar();
    } catch (err) {
      // 忽略瀏覽器隱私模式下的儲存錯誤
    }
  }

  // 儲存至本機
  function saveState() {
    const answers = {};
    questionItems.forEach((item) => {
      const qName = item.dataset.qName;
      const checked = item.querySelector('input[type="radio"]:checked');
      if (checked) {
        answers[qName] = checked.value;
      }
    });

    const payload = {
      studentClass: studentClass ? studentClass.value.trim() : "",
      studentNo: studentNo ? studentNo.value.trim() : "",
      studentName: studentName ? studentName.value.trim() : "",
      watchDone: watchDone ? watchDone.checked : false,
      answers,
      reflection: reflectionInput ? reflectionInput.value : "",
      isGraded,
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(payload));
      if (saveIndicator) {
        saveIndicator.textContent = "已自動暫存";
      }
    } catch (err) {
      // 略過
    }
  }

  // 更新選項選中外觀
  function updateOptionHighlights() {
    questionItems.forEach((item) => {
      const labels = item.querySelectorAll(".option-label");
      labels.forEach((label) => {
        const input = label.querySelector('input[type="radio"]');
        label.classList.toggle("is-selected", Boolean(input && input.checked));
        if (!isGraded) {
          label.classList.remove("is-correct", "is-review");
        }
      });
    });
  }

  // 更新字數統計
  function updateCharCount() {
    if (!reflectionInput || !charCount) return;
    const len = reflectionInput.value.trim().length;
    charCount.textContent = "目前字數：" + len + " 字";
  }

  // 更新風格 B 的三步驟狀態列（若頁面有此元件）
  function updateStepBar() {
    const step1 = document.getElementById("step-1");
    const step2 = document.getElementById("step-2");
    const step3 = document.getElementById("step-3");
    if (!step1 || !step2 || !step3) return;

    const watched = watchDone ? watchDone.checked : false;
    const answeredCount = questionItems.filter((item) =>
      item.querySelector('input[type="radio"]:checked')
    ).length;
    const quizDone = isGraded && answeredCount === questionItems.length;
    const reflectionDone =
      reflectionInput && reflectionInput.value.trim().length >= 10;

    [step1, step2, step3].forEach((el) => {
      el.classList.remove("is-active", "is-done");
    });

    if (watched) {
      step1.classList.add("is-done");
    } else {
      step1.classList.add("is-active");
    }

    if (quizDone) {
      step2.classList.add("is-done");
    } else if (watched || answeredCount > 0) {
      step2.classList.add("is-active");
    }

    if (reflectionDone) {
      step3.classList.add("is-done");
    } else if (quizDone) {
      step3.classList.add("is-active");
    }
  }

  // 統一批改 4 題選擇題並顯示溫和詳解
  function gradeQuiz(shouldScroll) {
    let unanswered = [];
    questionItems.forEach((item, idx) => {
      const checked = item.querySelector('input[type="radio"]:checked');
      if (!checked) {
        unanswered.push("第 " + (idx + 1) + " 題");
      }
    });

    if (unanswered.length > 0) {
      quizSummary.classList.add("is-visible");
      quizSummary.innerHTML =
        "還有 <strong>" +
        unanswered.join("、") +
        "</strong> 還沒選好答案喔！先全部想一想、選好後再送出。";
      if (shouldScroll) {
        quizSummary.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return;
    }

    isGraded = true;
    let correctCount = 0;

    questionItems.forEach((item) => {
      const correctAnswer = item.dataset.answer;
      const explanation = item.dataset.explanation;
      const checked = item.querySelector('input[type="radio"]:checked');
      const feedbackEl = item.querySelector(".q-feedback");
      const labels = item.querySelectorAll(".option-label");

      labels.forEach((label) => {
        const input = label.querySelector('input[type="radio"]');
        label.classList.remove("is-correct", "is-review");
        if (input.value === correctAnswer) {
          label.classList.add("is-correct");
        } else if (input.checked && input.value !== correctAnswer) {
          label.classList.add("is-review");
        }
      });

      const isRight = checked.value === correctAnswer;
      if (isRight) correctCount++;

      feedbackEl.classList.remove("is-correct", "is-review");
      feedbackEl.classList.add("is-visible", isRight ? "is-correct" : "is-review");
      feedbackEl.innerHTML =
        (isRight
          ? "<strong>答對了！</strong> "
          : "<strong>再想想看（建議答案為 " + correctAnswer + "）：</strong> ") +
        explanation;
    });

    let encourage = "";
    if (correctCount === questionItems.length) {
      encourage = "你非常專心看影片，四個層次的思考都很清楚！";
    } else if (correctCount >= 2) {
      encourage = "很棒的嘗試！可以看看上面的小解析，幫助自己更理解影片想傳達的意思。";
    } else {
      encourage = "沒關係，可以再回頭看一次影片片段，或閱讀每題解析，慢慢整理想法。";
    }

    quizSummary.classList.add("is-visible");
    quizSummary.innerHTML =
      "已完成 4 題選擇題，共答對 <strong>" +
      correctCount +
      " / " +
      questionItems.length +
      " 題</strong>。" +
      encourage;

    saveState();
    updateStepBar();

    if (shouldScroll) {
      quizSummary.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  // 重設選擇題批改狀態（讓學生可以修改重答）
  function resetQuiz() {
    isGraded = false;
    questionItems.forEach((item) => {
      item.querySelectorAll('input[type="radio"]').forEach((r) => {
        r.checked = false;
      });
      item.querySelectorAll(".option-label").forEach((l) => {
        l.classList.remove("is-selected", "is-correct", "is-review");
      });
      const fb = item.querySelector(".q-feedback");
      if (fb) {
        fb.classList.remove("is-visible", "is-correct", "is-review");
        fb.innerHTML = "";
      }
    });
    quizSummary.classList.remove("is-visible");
    quizSummary.innerHTML = "";
    saveState();
    updateStepBar();
  }

  // 組合純文字作答成果供複製繳交
  function buildSummaryText() {
    const cls = studentClass && studentClass.value.trim() ? studentClass.value.trim() : "未填寫";
    const no = studentNo && studentNo.value.trim() ? studentNo.value.trim() : "未填寫";
    const name = studentName && studentName.value.trim() ? studentName.value.trim() : "未填寫";

    const lines = [];
    lines.push("【情緒教育學習紀錄】" + lessonTitle);
    lines.push("班級：" + cls + " ｜ 座號：" + no + " ｜ 姓名：" + name);
    lines.push("----------------------------------------");

    let correctCount = 0;
    questionItems.forEach((item, idx) => {
      const level = item.dataset.level || "";
      const correctAns = item.dataset.answer;
      const checked = item.querySelector('input[type="radio"]:checked');
      const userAns = checked ? checked.value : "未作答";
      const mark = checked && userAns === correctAns ? "（正確）" : checked ? "（參考答案：" + correctAns + "）" : "";
      if (checked && userAns === correctAns) correctCount++;
      lines.push("第 " + (idx + 1) + " 題 [" + level + "]：選擇 " + userAns + " " + mark);
    });

    lines.push("選擇題答對題數：" + correctCount + " / " + questionItems.length + " 題");
    lines.push("----------------------------------------");
    lines.push("第 5 題｜我的想法與行動對應：");
    lines.push(
      reflectionInput && reflectionInput.value.trim()
        ? reflectionInput.value.trim()
        : "（尚未填寫心得）"
    );

    return lines.join("\n");
  }

  function showToast(msg) {
    if (!exportToast) return;
    exportToast.textContent = msg;
    setTimeout(() => {
      if (exportToast.textContent === msg) {
        exportToast.textContent = "";
      }
    }, 3500);
  }

  // 綁定事件
  [studentClass, studentNo, studentName].forEach((el) => {
    if (el) el.addEventListener("input", saveState);
  });

  if (watchDone) {
    watchDone.addEventListener("change", () => {
      saveState();
      updateStepBar();
    });
  }

  questionItems.forEach((item) => {
    item.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        updateOptionHighlights();
        saveState();
        updateStepBar();
      });
    });
  });

  if (reflectionInput) {
    reflectionInput.addEventListener("input", () => {
      updateCharCount();
      saveState();
      updateStepBar();
    });
  }

  if (submitQuizBtn) {
    submitQuizBtn.addEventListener("click", () => gradeQuiz(true));
  }

  if (resetQuizBtn) {
    resetQuizBtn.addEventListener("click", resetQuiz);
  }

  if (copyResultBtn) {
    copyResultBtn.addEventListener("click", async () => {
      const text = buildSummaryText();
      try {
        await navigator.clipboard.writeText(text);
        showToast("已複製完整作答成果，可直接貼上繳交給老師。");
      } catch (err) {
        // 備援方案（適用於 file:// 環境）
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
        showToast("已複製完整作答成果，可直接貼上繳交給老師。");
      }
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      if (!window.confirm("確定要清除這份學習單的所有作答內容嗎？")) return;
      if (studentClass) studentClass.value = "";
      if (studentNo) studentNo.value = "";
      if (studentName) studentName.value = "";
      if (watchDone) watchDone.checked = false;
      if (reflectionInput) reflectionInput.value = "";
      resetQuiz();
      updateCharCount();
      try {
        localStorage.removeItem(storageKey);
      } catch (err) {}
      showToast("已清除本頁所有內容。");
    });
  }

  loadState();
})();
