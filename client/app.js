
const fields = [
  { key: "dob", label: "Date of Birth" },
  { key: "nid", label: "NID No" },
  { key: "nameEn", label: "Name EN" },
  { key: "nameBn", label: "Name BN" },
  { key: "motherEn", label: "Mother EN" },
  { key: "motherBn", label: "Mother BN" },
  { key: "fatherEn", label: "Father EN" },
  { key: "fatherBn", label: "Father BN" }
];

const groups = [
  {
    title: "Personal Information",
    keys: ["dob", "nid", "nameEn", "nameBn"]
  },
  {
    title: "Parents Information",
    keys: ["motherEn", "motherBn", "fatherEn", "fatherBn"]
  }
];

const inputText = document.getElementById("inputText");
const formatBtn = document.getElementById("formatBtn");
const resultCard = document.getElementById("resultCard");
const resultList = document.getElementById("resultList");
const statusText = document.getElementById("status");
const copyAllBtn = document.getElementById("copyAllBtn");

// Common name spellings
const knownNames = {
  "করম": "KOROM",
  "রহিম": "ROHIM",
  "রহিমা": "ROHIMA",
  "ইব্রাহীম": "IBRAHIM",
  "ইব্রাহিম": "IBRAHIM",
  "রিনা": "RINA",
  "রীনা": "RINA",
  "পারভীন": "PARVIN",
  "পারভিন": "PARVIN",
  "ঝর্না": "JHORNA",
  "ঝর্ণা": "JHORNA",
  "বেগম": "BEGUM",
  "সুলতানা": "SULTANA",
  "আলী": "ALI",
  "মতবর": "MOTOBOR",
  "হালিমা": "HALIMA",
  "আক্তার": "AKTER",
  "আখতার": "AKHTAR",
  "খাতুন": "KHATUN",
  "আনোয়ার": "ANWAR",
  "আনোয়ার": "ANWAR",
  "মোহাম্মদ": "MOHAMMAD",
  "মোঃ": "MD",
  "মো.": "MD",
  "নাজমা": "NAZMA",
  "আয়েশা": "AYESHA",
  "আয়েশা": "AYESHA",
  "খান": "KHAN",
  "ইসলাম": "ISLAM",
  "হোসেন": "HOSSAIN",
  "হোসাইন": "HOSSAIN",
  "উদ্দিন": "UDDIN",
  "মিয়া": "MIA",
  "মিয়া": "MIA",
  "আহমেদ": "AHMED",
  "আহমদ": "AHMAD"
};

// Bengali to Roman transliteration
const consonants = {
  "ক": "K", "খ": "KH", "গ": "G", "ঘ": "GH", "ঙ": "NG",
  "চ": "CH", "ছ": "CHH", "জ": "J", "ঝ": "JH", "ঞ": "N",
  "ট": "T", "ঠ": "TH", "ড": "D", "ঢ": "DH", "ণ": "N",
  "ত": "T", "থ": "TH", "দ": "D", "ধ": "DH", "ন": "N",
  "প": "P", "ফ": "PH", "ব": "B", "ভ": "BH", "ম": "M",
  "য": "J", "র": "R", "ল": "L", "শ": "SH", "ষ": "SH",
  "স": "S", "হ": "H", "ড়": "R", "ঢ়": "RH", "য়": "Y",
  "ৎ": "T"
};

const independentVowels = {
  "অ": "O", "আ": "A", "ই": "I", "ঈ": "I",
  "উ": "U", "ঊ": "U", "ঋ": "RI",
  "এ": "E", "ঐ": "OI", "ও": "O", "ঔ": "OU"
};

const vowelSigns = {
  "া": "A",
  "ি": "I",
  "ী": "I",
  "ু": "U",
  "ূ": "U",
  "ৃ": "RI",
  "ে": "E",
  "ৈ": "OI",
  "ো": "O",
  "ৌ": "OU"
};

function transliterateWord(word) {
  if (knownNames[word]) return knownNames[word];

  let result = "";
  const chars = [...word];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (consonants[ch]) {
      result += consonants[ch];

      if (next && vowelSigns[next]) {
        result += vowelSigns[next];
        i++;
      } else if (next === "্") {
        i++;
      } else {
        // Default inherent vowel: use O for a more natural
        // Bangla name spelling instead of dropping the vowel.
        result += "O";
      }
    } else if (independentVowels[ch]) {
      result += independentVowels[ch];
    } else if (ch === "ং") {
      result += "NG";
    } else if (ch === "ঃ") {
      result += "H";
    } else if (ch === "ঁ") {
      result += "N";
    } else if (ch === "।") {
      result += "";
    }
  }

  return result;
}

function transliterate(value) {
  return value
    .trim()
    .split(/\s+/)
    .map(transliterateWord)
    .join(" ")
    .replace(/O+/g, "O")
    .toUpperCase();
}

function detectScript(value) {
  return /[\u0980-\u09FF]/.test(value) ? "bn" : "en";
}

function englishDigits(value) {
  const bn = "০১২৩৪৫৬৭৮৯";
  return value.replace(/[০-৯]/g, d => bn.indexOf(d));
}

function formatDate(value) {
  value = englishDigits(value.trim());

  const months = {
    jan: "01", january: "01",
    feb: "02", february: "02",
    mar: "03", march: "03",
    apr: "04", april: "04",
    may: "05",
    jun: "06", june: "06",
    jul: "07", july: "07",
    aug: "08", august: "08",
    sep: "09", september: "09",
    oct: "10", october: "10",
    nov: "11", november: "11",
    dec: "12", december: "12"
  };

  let match = value.match(/^(\d{1,2})[\s/-]+([a-zA-Z]+)[\s/-]+(\d{4})$/);

  if (match && months[match[2].toLowerCase()]) {
    return `${match[1].padStart(2, "0")}/${months[match[2].toLowerCase()]}/${match[3]}`;
  }

  match = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

  if (match) {
    return `${match[3].padStart(2, "0")}/${match[2].padStart(2, "0")}/${match[1]}`;
  }

  match = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

  if (match) {
    return `${match[1].padStart(2, "0")}/${match[2].padStart(2, "0")}/${match[3]}`;
  }

  return value;
}

function formatInformation(text) {
  const data = {
    dob: "",
    nid: "",
    nameEn: "",
    nameBn: "",
    motherEn: "",
    motherBn: "",
    fatherEn: "",
    fatherBn: ""
  };

  const labels = [
    { key: "dob", names: ["Date of Birth", "জন্ম তারিখ", "DOB"] },
    { key: "nid", names: ["NID Number", "NID No", "ID NO", "জাতীয় পরিচয়পত্র নম্বর", "জাতীয় পরিচয়পত্র নম্বর"] },
    { key: "nameEn", names: ["Name EN"] },
    { key: "nameBn", names: ["Name BN"] },
    { key: "fatherEn", names: ["Father EN"] },
    { key: "fatherBn", names: ["Father BN"] },
    { key: "motherEn", names: ["Mother EN"] },
    { key: "motherBn", names: ["Mother BN"] },
    { key: "name", names: ["নামের নাম", "নাম", "Name"] },
    { key: "father", names: ["পিতার নাম", "পিতা", "Father's Name", "Father Name", "Father"] },
    { key: "mother", names: ["মাতার নাম", "মাতা", "Mother's Name", "Mother Name", "Mother"] }
  ];

  const allLabels = labels
    .flatMap(item => item.names.map(name => ({ key: item.key, name })))
    .sort((a, b) => b.name.length - a.name.length);

  const lines = text.replace(/\r/g, "")
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);

  const plainNames = [];
  let pendingKey = "";

  function saveValue(key, value) {
    value = value.trim().replace(/^[：:–—-]\s*/, "");
    if (!value) return;

    if (key === "dob") {
      data.dob = formatDate(value);
    } else if (key === "nid") {
      const digits = englishDigits(value).replace(/\D/g, "");
      if (digits.length >= 10) data.nid = digits;
    } else if (key === "name") {
      data[detectScript(value) === "bn" ? "nameBn" : "nameEn"] = value;
    } else if (key === "father") {
      data[detectScript(value) === "bn" ? "fatherBn" : "fatherEn"] = value;
    } else if (key === "mother") {
      data[detectScript(value) === "bn" ? "motherBn" : "motherEn"] = value;
    } else {
      data[key] = value;
    }
  }

  for (const line of lines) {
    if (pendingKey) {
      saveValue(pendingKey, line);
      pendingKey = "";
      continue;
    }

    let found = false;

    for (const item of allLabels) {
      const escaped = item.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp("^" + escaped + "(?:\\s*[:：–—-]\\s*|\\s+|$)(.*)$", "i");
      const match = line.match(regex);

      if (match) {
        const value = match[1].trim();
        if (value) saveValue(item.key, value);
        else pendingKey = item.key;
        found = true;
        break;
      }
    }

    if (!found) {
      const digits = englishDigits(line).replace(/\D/g, "");

      if (/^\d[\d\s০-৯]{8,}$/.test(line) && digits.length >= 10) {
        if (!data.nid) data.nid = digits;
      } else if (!/\d/.test(line) && !/[A-Za-z]/.test(line)) {
        plainNames.push(line);
      }
    }
  }

  // Fill missing names by order, without overwriting explicit labels.
  if (!data.nameBn && !data.nameEn && plainNames.length) {
    data.nameBn = plainNames.shift();
  }

  if (!data.fatherBn && !data.fatherEn && plainNames.length) {
    data.fatherBn = plainNames.shift();
  }

  if (!data.motherBn && !data.motherEn && plainNames.length) {
    data.motherBn = plainNames.shift();
  }

  // Generate approximate English spelling when missing.
  if (!data.nameEn && data.nameBn) data.nameEn = transliterate(data.nameBn);
  if (!data.fatherEn && data.fatherBn) data.fatherEn = transliterate(data.fatherBn);
  if (!data.motherEn && data.motherBn) data.motherEn = transliterate(data.motherBn);

  return data;
}

function createResultRow(field, value) {
  const row = document.createElement("div");
  row.className = "result-row";

  const info = document.createElement("div");
  info.className = "result-info";

  const label = document.createElement("span");
  label.className = "result-label";
  label.textContent = field.label;

  const output = document.createElement("strong");
  output.className = "result-value";
  output.textContent = value || "—";

  info.append(label, output);

  const copyBtn = document.createElement("button");
  copyBtn.className = "copy-btn";
  copyBtn.textContent = "Copy";
  copyBtn.disabled = !value;

  copyBtn.addEventListener("click", async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      copyBtn.textContent = "Copied!";
      setTimeout(() => copyBtn.textContent = "Copy", 1200);
    } catch {
      copyBtn.textContent = "Failed";
    }
  });

  row.append(info, copyBtn);
  return row;
}

function showResults(data) {
  resultList.innerHTML = "";

  groups.forEach(group => {
    const section = document.createElement("div");
    section.className = "result-group";

    const heading = document.createElement("h3");
    heading.className = "result-group-title";
    heading.textContent = group.title;

    section.appendChild(heading);

    group.keys.forEach(key => {
      const field = fields.find(item => item.key === key);
      section.appendChild(createResultRow(field, data[key]));
    });

    resultList.appendChild(section);
  });

  resultCard.hidden = false;
}

formatBtn.addEventListener("click", () => {
  const text = inputText.value.trim();

  if (!text) {
    statusText.textContent = "আগে তথ্য লিখুন অথবা Paste করুন";
    return;
  }

  const data = formatInformation(text);
  showResults(data);
  statusText.textContent = "তথ্য সাজানো হয়েছে। English বানান যাচাই করে নিন।";
});

copyAllBtn.addEventListener("click", async () => {
  const data = formatInformation(inputText.value);

  const output = fields.map(field =>
    `${field.label} : ${data[field.key] || ""}`
  ).join("\n");

  try {
    await navigator.clipboard.writeText(output);
    copyAllBtn.textContent = "Copied!";
    setTimeout(() => copyAllBtn.textContent = "সব তথ্য Copy করুন", 1200);
  } catch {
    copyAllBtn.textContent = "Copy করা যায়নি";
  }
});
