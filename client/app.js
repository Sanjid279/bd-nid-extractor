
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

let latestData = null;

// Clear button: Format button-এর পাশে থাকবে
const actionRow = document.createElement("div");
actionRow.style.cssText =
  "display:flex;gap:10px;width:100%;margin-top:16px;";

formatBtn.parentNode.insertBefore(actionRow, formatBtn);
actionRow.appendChild(formatBtn);

formatBtn.style.cssText =
  "flex:1;width:50%;margin-top:0;";

const clearBtn = document.createElement("button");
clearBtn.id = "clearBtn";
clearBtn.type = "button";
clearBtn.textContent = "✕ Clear All";
clearBtn.style.cssText = `
  flex:1;
  width:50%;
  padding:13px;
  border:1px solid #e3caca;
  border-radius:11px;
  background:#fff5f5;
  color:#b42318;
  font-family:inherit;
  font-size:15px;
  font-weight:700;
  cursor:pointer;
`;

actionRow.appendChild(clearBtn);

// Bengali to English known spellings
const knownWords = {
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
  "আহমদ": "AHMAD",
  "আব্দুল": "ABDUL",
  "আবদুল": "ABDUL",
  "মোস্তফা": "MOSTOFA",
  "নূর": "NOOR",
  "নুর": "NUR",
  "লিপি": "LIPI",
  "আক্কাছ": "AKKAS",
  "আক্কাস": "AKKAS",
  "রাবেয়া": "RABEYA",
  "রাবেয়া": "RABEYA"
  "মোছা.": "MST",
  "মোছাঃ": "MST",
  "মোছা": "MST",
  "মোসা": "MST"
};

const consonants = {
  "ক":"K", "খ":"KH", "গ":"G", "ঘ":"GH", "ঙ":"NG",
  "চ":"CH", "ছ":"CHH", "জ":"J", "ঝ":"JH", "ঞ":"N",
  "ট":"T", "ঠ":"TH", "ড":"D", "ঢ":"DH", "ণ":"N",
  "ত":"T", "থ":"TH", "দ":"D", "ধ":"DH", "ন":"N",
  "প":"P", "ফ":"PH", "ব":"B", "ভ":"BH", "ম":"M",
  "য":"J", "র":"R", "ল":"L", "শ":"SH", "ষ":"SH",
  "স":"S", "হ":"H", "ড়":"R", "ঢ়":"RH", "য়":"Y"
};

const vowels = {
  "অ":"O", "আ":"A", "ই":"I", "ঈ":"I",
  "উ":"U", "ঊ":"U", "ঋ":"RI",
  "এ":"E", "ঐ":"OI", "ও":"O", "ঔ":"OU"
};

const vowelSigns = {
  "া":"A", "ি":"I", "ী":"I",
  "ু":"U", "ূ":"U", "ৃ":"RI",
  "ে":"E", "ৈ":"OI", "ো":"O", "ৌ":"OU"
};

function transliterateWord(word) {
  if (knownWords[word]) return knownWords[word];

  const chars = [...word];
  let result = "";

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
      } else if (next && consonants[next]) {
        result += "O";
      }
    } else if (vowels[ch]) {
      result += vowels[ch];
    } else if (ch === "ং") {
      result += "NG";
    } else if (ch === "ঃ") {
      result += "H";
    } else if (ch === "ঁ") {
      result += "N";
    }
  }

  return result;
}

function transliterate(value) {
  return value.trim()
    .split(/\s+/)
    .map(transliterateWord)
    .join(" ")
    .toUpperCase();
}

function normalizeName(value) {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function namesMatch(english, bangla) {
  if (!english || !bangla) return false;

  const expected = normalizeName(transliterate(bangla));
  const actual = normalizeName(english);

  return expected !== "" && actual === expected;
}

function detectScript(value) {
  return /[\u0980-\u09FF]/.test(value) ? "bn" : "en";
}

function englishDigits(value) {
  const bn = "০১২৩৪৫৬৭৮৯";
  return value.replace(/[০-৯]/g, digit => bn.indexOf(digit));
}

function formatDate(value) {
  const text = englishDigits(value.trim());

  const months = {
    jan:"01", january:"01",
    feb:"02", february:"02",
    mar:"03", march:"03",
    apr:"04", april:"04",
    may:"05",
    jun:"06", june:"06",
    jul:"07", july:"07",
    aug:"08", august:"08",
    sep:"09", sept:"09", september:"09",
    oct:"10", october:"10",
    nov:"11", november:"11",
    dec:"12", december:"12"
  };

  let match = text.match(
    /^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/i
  );

  if (match && months[match[2].toLowerCase()]) {
    return `${match[1].padStart(2,"0")}/${months[match[2].toLowerCase()]}/${match[3]}`;
  }

  match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);

  if (match) {
    return `${match[3].padStart(2,"0")}/${match[2].padStart(2,"0")}/${match[1]}`;
  }

  match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);

  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);

    if (day <= 31 && month <= 12 && day > 0 && month > 0) {
      return `${match[1].padStart(2,"0")}/${match[2].padStart(2,"0")}/${match[3]}`;
    }
  }

  return "";
}

function looksLikeDate(line) {
  const text = englishDigits(line.trim());

  return (
    /^\d{1,2}[-/.]\d{1,2}[-/.]\d{4}$/.test(text) ||
    /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(text) ||
    /^\d{1,2}\s+[a-zA-Z]+\s+\d{4}$/i.test(text)
  );
}

function findNid(line) {
  const digits = englishDigits(line).replace(/\D/g, "");

  return [10, 13, 17].includes(digits.length) ? digits : "";
}

function emptyData() {
  return {
    dob: "",
    nid: "",
    nameEn: "",
    nameBn: "",
    motherEn: "",
    motherBn: "",
    fatherEn: "",
    fatherBn: ""
  };
}

const labelList = [
  { key:"dob", names:["Date of Birth", "জন্ম তারিখ", "জন্মতারিখ", "DOB"] },
  { key:"nid", names:["NID Number", "NID No", "ID Number", "ID No", "জাতীয় পরিচয়পত্র নম্বর", "জাতীয় পরিচয়পত্র নম্বর"] },

  { key:"nameEn", names:["Name EN", "English Name"] },
  { key:"nameBn", names:["Name BN", "বাংলা নাম"] },

  { key:"fatherEn", names:["Father EN", "Father English"] },
  { key:"fatherBn", names:["Father BN", "পিতার বাংলা নাম"] },

  { key:"motherEn", names:["Mother EN", "Mother English"] },
  { key:"motherBn", names:["Mother BN", "মাতার বাংলা নাম"] },

  { key:"father", names:["পিতার নাম", "পিতা", "বাবার নাম", "বাবা", "Father's Name", "Father Name", "Father"] },
  { key:"mother", names:["মাতার নাম", "মাতা", "মায়ের নাম", "মায়ের নাম", "মা", "Mother's Name", "Mother Name", "Mother"] },
  { key:"name", names:["নাম", "Name"] }
];

const allLabels = labelList
  .flatMap(item => item.names.map(name => ({
    key: item.key,
    name
  })))
  .sort((a, b) => b.name.length - a.name.length);

function formatInformation(rawText) {
  const data = emptyData();
  const banglaNames = [];
  const englishNames = [];

  const lines = rawText
    .replace(/\r/g, "")
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);

  let pendingKey = "";

  function saveValue(key, value) {
    value = value.trim().replace(/^[：:–—-]\s*/, "");

    if (!value || value === "-") return;

    if (key === "dob") {
      data.dob = formatDate(value) || value;
      return;
    }

    if (key === "nid") {
      const nid = findNid(value);
      if (nid) data.nid = nid;
      return;
    }

    if (key === "name" || key === "father" || key === "mother") {
      const script = detectScript(value);

      const target = key === "name"
        ? (script === "bn" ? "nameBn" : "nameEn")
        : key === "father"
          ? (script === "bn" ? "fatherBn" : "fatherEn")
          : (script === "bn" ? "motherBn" : "motherEn");

      data[target] = value;
      return;
    }

    data[key] = value;
  }

  for (const line of lines) {
    if (line === "-") continue;

    if (pendingKey) {
      if (looksLikeDate(line) || findNid(line)) {
        saveValue(pendingKey, line);
        pendingKey = "";
        continue;
      }

      saveValue(pendingKey, line);
      pendingKey = "";
      continue;
    }

    let matched = false;

    for (const item of allLabels) {
      const escaped = item.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(
        "^" + escaped + "(?:\\s*[:：–—-]\\s*|\\s+|$)(.*)$",
        "i"
      );

      const match = line.match(regex);

      if (match) {
        const value = match[1].trim();

        if (value) {
          saveValue(item.key, value);
        } else {
          pendingKey = item.key;
        }

        matched = true;
        break;
      }
    }

    if (matched) continue;

    if (!data.dob && looksLikeDate(line)) {
      data.dob = formatDate(line);
      continue;
    }

    if (!data.nid) {
      const nid = findNid(line);
      if (nid) {
        data.nid = nid;
        continue;
      }
    }

    if (!/\d/.test(line)) {
      if (detectScript(line) === "bn") {
        banglaNames.push(line);
      } else if (/[A-Za-z]/.test(line)) {
        englishNames.push(line);
      }
    }
  }

  // Unlabeled Bangla names: person, father, mother
  const bnTargets = ["nameBn", "fatherBn", "motherBn"];

  for (const key of bnTargets) {
    if (!data[key] && banglaNames.length) {
      data[key] = banglaNames.shift();
    }
  }

  // Unlabeled English names: accept only matching names
  const namePairs = [
    ["nameEn", "nameBn"],
    ["fatherEn", "fatherBn"],
    ["motherEn", "motherBn"]
  ];

  for (const [enKey, bnKey] of namePairs) {
    if (data[enKey] || !data[bnKey]) continue;

    const matchIndex = englishNames.findIndex(candidate =>
      namesMatch(candidate, data[bnKey])
    );

    if (matchIndex !== -1) {
      data[enKey] = englishNames.splice(matchIndex, 1)[0].toUpperCase();
    }
  }

  // Generate English names when no matching English name exists
  if (!data.nameEn && data.nameBn) {
    data.nameEn = transliterate(data.nameBn);
  }

  if (!data.fatherEn && data.fatherBn) {
    data.fatherEn = transliterate(data.fatherBn);
  }

  if (!data.motherEn && data.motherBn) {
    data.motherEn = transliterate(data.motherBn);
  }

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
  copyBtn.type = "button";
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
  const rawText = inputText.value.trim();

  if (!rawText) {
    statusText.textContent = "আগে তথ্য লিখুন অথবা Paste করুন";
    return;
  }

  latestData = formatInformation(rawText);
  showResults(latestData);

  statusText.textContent =
    "তথ্য সাজানো হয়েছে। অনুগ্রহ করে ফলাফল যাচাই করুন।";
});

copyAllBtn.addEventListener("click", async () => {
  if (!latestData) {
    statusText.textContent = "আগে Format Information চাপুন";
    return;
  }

  const output = fields.map(field =>
    `${field.label} : ${latestData[field.key] || ""}`
  ).join("\n");

  try {
    await navigator.clipboard.writeText(output);
    copyAllBtn.textContent = "Copied!";

    setTimeout(() => {
      copyAllBtn.textContent = "সব তথ্য Copy করুন";
    }, 1200);
  } catch {
    statusText.textContent = "Copy করা যায়নি। আবার চেষ্টা করুন।";
  }
});

// Clear input and result
clearBtn.addEventListener("click", () => {
  inputText.value = "";
  resultList.innerHTML = "";
  resultCard.hidden = true;
  latestData = null;

  statusText.textContent = "সব তথ্য পরিষ্কার করা হয়েছে";
  copyAllBtn.textContent = "সব তথ্য Copy করুন";
});
