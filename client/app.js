
const inputText = document.getElementById("inputText");
const formatBtn = document.getElementById("formatBtn");
const resultCard = document.getElementById("resultCard");
const resultList = document.getElementById("resultList");
const statusText = document.getElementById("status");

const fields = [
  ["Name BN", "nameBn"],
  ["Name EN", "nameEn"],
  ["Father BN", "fatherBn"],
  ["Father EN", "fatherEn"],
  ["Mother BN", "motherBn"],
  ["Mother EN", "motherEn"],
  ["Date of Birth", "dob"],
  ["NID No", "nid"]
];

let currentData = {};

// Bengali to English transliteration
function transliterate(text) {
  const map = {
    "অ":"o","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u",
    "ঋ":"ri","এ":"e","ঐ":"oi","ও":"o","ঔ":"ou",
    "া":"a","ি":"i","ী":"i","ু":"u","ূ":"u",
    "ৃ":"ri","ে":"e","ৈ":"oi","ো":"o","ৌ":"ou",
    "ক":"k","খ":"kh","গ":"g","ঘ":"gh","ঙ":"ng",
    "চ":"ch","ছ":"chh","জ":"j","ঝ":"jh","ঞ":"n",
    "ট":"t","ঠ":"th","ড":"d","ঢ":"dh","ণ":"n",
    "ত":"t","থ":"th","দ":"d","ধ":"dh","ন":"n",
    "প":"p","ফ":"ph","ব":"b","ভ":"bh","ম":"m",
    "য":"j","র":"r","ল":"l","শ":"sh","ষ":"sh",
    "স":"s","হ":"h","ড়":"r","ঢ়":"rh","য়":"y",
    "ং":"ng","ঃ":"h","ঁ":"n","্":""
  };

  let words = text.trim().split(/\s+/);

  return words.map(word => {
    let output = "";
    const chars = Array.from(word);

    chars.forEach((ch, i) => {
      if (map[ch] !== undefined) {
        output += map[ch];

        if (
          "কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহড়ঢ়য়"
            .includes(ch) &&
          (i === chars.length - 1 || chars[i + 1] !== "্") &&
          (i === chars.length - 1 || !map[chars[i + 1]] ||
            !"ািীুূৃেৈোৌ".includes(chars[i + 1]))
        ) {
          output += "o";
        }
      } else {
        output += ch;
      }
    });

    return output.replace(/o$/i, "");
  }).join(" ").toUpperCase();
}

// Bengali digits to English digits
function englishDigits(text) {
  const bn = "০১২৩৪৫৬৭৮৯";
  return text.replace(/[০-৯]/g, d => bn.indexOf(d));
}

// Date format: DD/MM/YYYY
function formatDate(text) {
  text = englishDigits(text.trim());

  const months = {
    jan:"01", january:"01",
    feb:"02", february:"02",
    mar:"03", march:"03",
    apr:"04", april:"04",
    may:"05",
    jun:"06", june:"06",
    jul:"07", july:"07",
    aug:"08", august:"08",
    sep:"09", september:"09",
    oct:"10", october:"10",
    nov:"11", november:"11",
    dec:"12", december:"12"
  };

  let match = text.match(/(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/);

  if (match && months[match[2].toLowerCase()]) {
    return match[1].padStart(2, "0") + "/" +
      months[match[2].toLowerCase()] + "/" + match[3];
  }

  match = text.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);

  if (match) {
    return match[1].padStart(2, "0") + "/" +
      match[2].padStart(2, "0") + "/" + match[3];
  }

  return text;
}

function cleanLine(line) {
  return line
    .replace(/^(name|father|mother|পিতা|পিতার নাম|মাতা|মাতার নাম|নাম)\s*(bn|en)?\s*[:：-]\s*/i, "")
    .trim();
}

function formatInformation() {
  const text = inputText.value.trim();

  if (!text) {
    statusText.textContent = "আগে তথ্য লিখুন!";
    return;
  }

  let lines = text.split(/\n/)
    .map(cleanLine)
    .filter(Boolean);

  let nameBn = "";
  let fatherBn = "";
  let motherBn = "";
  let dob = "";
  let nid = "";

  // Find labeled information
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/date of birth|জন্ম তারিখ|dob/i.test(line)) {
      dob = line.replace(/.*?(date of birth|জন্ম তারিখ|dob)\s*[:：-]?\s*/i, "");
      if (!dob && lines[i + 1]) dob = lines[i + 1];
    }

    if (/nid no|nid number|জাতীয় পরিচয়পত্র/i.test(line)) {
      nid = line.replace(/.*?(nid no|nid number|জাতীয় পরিচয়পত্র)\s*[:：-]?\s*/i, "");
      if (!nid && lines[i + 1]) nid = lines[i + 1];
    }

    if (/name\s*bn|নাম\s*:/i.test(line)) {
      nameBn = line.replace(/.*?(name\s*bn|নাম)\s*[:：-]?\s*/i, "");
    }

    if (/father\s*bn|পিতার নাম/i.test(line)) {
      fatherBn = line.replace(/.*?(father\s*bn|পিতার নাম)\s*[:：-]?\s*/i, "");
    }

    if (/mother\s*bn|মাতার নাম/i.test(line)) {
      motherBn = line.replace(/.*?(mother\s*bn|মাতার নাম)\s*[:：-]?\s*/i, "");
    }
  }

  // If no labels, use the first three name lines
  if (!nameBn && !fatherBn && !motherBn) {
    const names = lines.filter(line =>
      !/date of birth|dob|nid no|nid number/i.test(line) &&
      !/\d{6,}/.test(englishDigits(line))
    );

    nameBn = names[0] || "";
    fatherBn = names[1] || "";
    motherBn = names[2] || "";
  }

  // Find date and NID from entire input
  if (!dob) {
    const dateMatch = text.match(
      /\d{1,2}\s+[A-Za-z]+\s+\d{4}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}/
    );
    dob = dateMatch ? dateMatch[0] : "";
  }

  if (!nid) {
    const digits = englishDigits(text).replace(/\D/g, "");
    const nidMatch = text.match(/(?:\d[\s-]*){10,17}/);
    if (nidMatch) nid = englishDigits(nidMatch[0]).replace(/\D/g, "");
  }

  currentData = {
    nameBn,
    nameEn: transliterate(nameBn),
    fatherBn,
    fatherEn: transliterate(fatherBn),
    motherBn,
    motherEn: transliterate(motherBn),
    dob: formatDate(dob),
    nid: englishDigits(nid).replace(/\D/g, "")
  };

  showResults();
}

function showResults() {
  resultList.innerHTML = "";

  fields.forEach(([label, key]) => {
    const value = currentData[key] || "";

    const row = document.createElement("div");
    row.className = "result-row";

    const labelElement = document.createElement("div");
    labelElement.className = "result-label";
    labelElement.textContent = label + " :";

    const valueElement = document.createElement("div");
    valueElement.className = "result-value";
    valueElement.textContent = value || "—";

    const copyButton = document.createElement("button");
    copyButton.className = "copy-btn";
    copyButton.textContent = "Copy";
    copyButton.disabled = !value;

    copyButton.addEventListener("click", async () => {
      await copyText(value);
      copyButton.textContent = "Copied!";
      setTimeout(() => copyButton.textContent = "Copy", 1200);
    });

    row.append(labelElement, valueElement, copyButton);
    resultList.appendChild(row);
  });

  resultCard.hidden = false;
  statusText.textContent = "তথ্য সাজানো হয়েছে। একবার যাচাই করে নিন।";
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

formatBtn.addEventListener("click", formatInformation);

document.getElementById("copyAllBtn").addEventListener("click", async () => {
  const allText = fields.map(([label, key]) =>
    label + " : " + (currentData[key] || "")
  ).join("\n");

  await copyText(allText);
  document.getElementById("copyAllBtn").textContent = "Copied!";
  setTimeout(() => {
    document.getElementById("copyAllBtn").textContent = "সব তথ্য Copy করুন";
  }, 1500);
});
