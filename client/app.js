const imageInput = document.getElementById("imageInput");
const fileName = document.getElementById("fileName");
const extractBtn = document.getElementById("extractBtn");
const statusText = document.getElementById("status");
const results = document.getElementById("results");

let selectedFile = null;

function loadOCR() {
  return new Promise((resolve, reject) => {
    if (window.Tesseract) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Tesseract load failed"));
    document.head.appendChild(script);
  });
}

imageInput.addEventListener("change", () => {
  selectedFile = imageInput.files[0];

  if (selectedFile) {
    fileName.textContent = selectedFile.name;
    extractBtn.disabled = false;
    statusText.textContent = "ছবি প্রস্তুত। এখন তথ্য বের করুন।";
  } else {
    fileName.textContent = "JPG, PNG অথবা JPEG";
    extractBtn.disabled = true;
  }
});

function normalizeDigits(text) {
  const bn = "০১২৩৪৫৬৭৮৯";
  return text.replace(/[০-৯]/g, digit => bn.indexOf(digit));
}

function findValue(text, labels) {
  const lines = text.split("\n").map(line => line.trim()).filter(Boolean);

  for (let i = 0; i < lines.length; i++) {
    for (const label of labels) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const match = lines[i].match(new RegExp(escaped + "\\s*[:：-]?\\s*(.*)", "i"));

      if (match && match[1].trim()) {
        return match[1].trim();
      }

      if (match && lines[i + 1]) {
        return lines[i + 1].trim();
      }
    }
  }

  return "";
}

extractBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  extractBtn.disabled = true;
  statusText.textContent = "OCR চালু হচ্ছে... একটু অপেক্ষা করুন।";

  try {
    await loadOCR();

    const worker = await Tesseract.createWorker("ben+eng", 1, {
      logger: message => {
        if (message.status === "recognizing text") {
          statusText.textContent =
            "তথ্য পড়া হচ্ছে... " +
            Math.round(message.progress * 100) + "%";
        } else if (message.status === "loading language traineddata") {
          statusText.textContent = "ভাষার ডেটা লোড হচ্ছে...";
        }
      }
    });

    const output = await worker.recognize(selectedFile);
    await worker.terminate();

    const text = normalizeDigits(output.data.text);

    document.getElementById("name").value =
      findValue(text, ["নাম", "Name"]);

    document.getElementById("fatherBn").value =
      findValue(text, ["পিতা", "পিতার নাম"]);

    document.getElementById("fatherEn").value =
      findValue(text, ["Father", "Father's Name"]);

    document.getElementById("motherBn").value =
      findValue(text, ["মাতা", "মাতার নাম"]);

    document.getElementById("motherEn").value =
      findValue(text, ["Mother", "Mother's Name"]);

    const nidMatch = text.match(/\b\d{10,17}\b/);
    document.getElementById("nid").value =
      nidMatch ? nidMatch[0] : "";

    document.getElementById("dob").value =
      findValue(text, ["জন্ম তারিখ", "Date of Birth", "DOB"]);

    results.hidden = false;
    statusText.textContent =
      "OCR সম্পন্ন হয়েছে। তথ্যগুলো ভালোভাবে যাচাই করে নিন।";

  } catch (error) {
    console.error(error);
    statusText.textContent =
      "OCR চালু করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।";
  } finally {
    extractBtn.disabled = false;
  }
});

window.copyAll = function () {
  const fields = [
    ["নাম", "name"],
    ["পিতার নাম (বাংলা)", "fatherBn"],
    ["পিতার নাম (English)", "fatherEn"],
    ["মাতার নাম (বাংলা)", "motherBn"],
    ["মাতার নাম (English)", "motherEn"],
    ["NID Number", "nid"],
    ["জন্ম তারিখ", "dob"]
  ];

  const output = fields.map(([label, id]) => {
    return label + ": " + document.getElementById(id).value;
  }).join("\n");

  navigator.clipboard.writeText(output)
    .then(() => alert("সব তথ্য Copy হয়েছে!"))
    .catch(() => alert("Copy করা যায়নি।"));
};
