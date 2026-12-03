
const input = document.getElementById("imageInput");
const button = document.getElementById("extractBtn");
const statusBox = document.getElementById("status");
const results = document.getElementById("results");

async function loadOCR() {
  if (window.Tesseract) return;

  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function normalizeDigits(text) {
  return text.replace(/[০-৯]/g, d =>
    "০১২৩৪৫৬৭৮৯".indexOf(d)
  );
}

function findValue(text, labels) {
  const lines = text.split(/\r?\n/).map(x => x.trim());

  for (let i = 0; i < lines.length; i++) {
    for (const label of labels) {
      const re = new RegExp("^" + label + "\\s*[:：-]?\\s*(.*)$", "i");
      const match = lines[i].match(re);

      if (match) {
        return match[1].trim() || lines[i + 1] || "";
      }
    }
  }
  return "";
}

input.addEventListener("change", () => {
  button.disabled = !input.files.length;
});

button.addEventListener("click", async () => {
  const file = input.files[0];
  if (!file) return;

  button.disabled = true;
  statusBox.textContent = "OCR চালু হচ্ছে... অপেক্ষা করুন";
  results.hidden = true;

  let worker;

  try {
    await loadOCR();

    worker = await Tesseract.createWorker("ben+eng", 1, {
      logger: message => {
        if (message.status === "recognizing text") {
          statusBox.textContent =
            "তথ্য পড়া হচ্ছে: " +
            Math.round(message.progress * 100) + "%";
        }
      }
    });

    const output = await worker.recognize(file);
    const raw = output.data.text;
    const text = normalizeDigits(raw);

    const name = findValue(text, ["নাম", "Name"]);
    const father = findValue(text, ["পিতা", "Father"]);
    const mother = findValue(text, ["মাতা", "Mother"]);
    const dob = findValue(text, [
      "জন্ম তারিখ", "Date of Birth", "DOB"
    ]);

    const nidMatch = text.match(/\b\d{10,17}\b/);

    document.getElementById("name").value = name;
    document.getElementById("fatherBn").value = father;
    document.getElementById("fatherEn").value = "";
    document.getElementById("motherBn").value = mother;
    document.getElementById("motherEn").value = "";
    document.getElementById("nid").value =
      nidMatch ? nidMatch[0] : "";
    document.getElementById("dob").value = dob;

    results.hidden = false;
    statusBox.textContent =
      "OCR সম্পন্ন হয়েছে। তথ্যগুলো যাচাই করে নিন।";

  } catch (error) {
    statusBox.textContent =
      "OCR Error: " + error.message;
  } finally {
    if (worker) await worker.terminate();
    button.disabled = false;
  }
});

window.copyField = function(id) {
  const field = document.getElementById(id);
  navigator.clipboard.writeText(field.value);
};

window.copyAll = function() {
  const ids = [
    "name", "fatherBn", "fatherEn",
    "motherBn", "motherEn", "nid", "dob"
  ];

  const text = ids.map(id =>
    id + ": " + document.getElementById(id).value
  ).join("\n");

  navigator.clipboard.writeText(text);
};
