
const imageInput = document.getElementById("imageInput");
const extractBtn = document.getElementById("extractBtn");
const statusText = document.getElementById("status");
const results = document.getElementById("results");

imageInput.addEventListener("change", () => {
  extractBtn.disabled = !imageInput.files.length;
  statusText.textContent = imageInput.files.length
    ? "ছবি নির্বাচন করা হয়েছে।"
    : "";
});

extractBtn.addEventListener("click", async () => {
  const file = imageInput.files[0];

  if (!file) {
    statusText.textContent = "আগে একটি ছবি নির্বাচন করুন।";
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    statusText.textContent = "ছবির সাইজ ৮ MB-এর কম হতে হবে।";
    return;
  }

  const formData = new FormData();
  formData.append("image", file);

  extractBtn.disabled = true;
  statusText.textContent = "ছবি থেকে তথ্য বের করা হচ্ছে...";
  results.hidden = true;

  try {
    const response = await fetch("/api/extract", {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "তথ্য বের করা যায়নি।");
    }

    const fields = data.fields || {};

    document.getElementById("name").value =
      fields.name || "";

    document.getElementById("fatherBn").value =
      fields.fatherBn || "";

    document.getElementById("fatherEn").value =
      fields.fatherEn || "";

    document.getElementById("motherBn").value =
      fields.motherBn || "";

    document.getElementById("motherEn").value =
      fields.motherEn || "";

    document.getElementById("nid").value =
      (fields.nid || "").replace(/\s+/g, "");

    document.getElementById("dob").value =
      fields.dob || "";

    results.hidden = false;
    statusText.textContent =
      "তথ্য শনাক্ত হয়েছে। মূল NID-এর সঙ্গে মিলিয়ে নিন।";

  } catch (error) {
    statusText.textContent =
      "সমস্যা: " + error.message;

  } finally {
    extractBtn.disabled = false;
  }
});

async function copyField(id) {
  const value = document.getElementById(id).value;
  await copyText(value);
}

async function copyBoth(id1, id2) {
  const first = document.getElementById(id1).value;
  const second = document.getElementById(id2).value;

  await copyText(first + "\n" + second);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    statusText.textContent = "Copy সফল হয়েছে!";
  } catch {
    statusText.textContent =
      "Copy করা যায়নি। তথ্যটি হাতে নির্বাচন করুন।";
  }
}

document.getElementById("copyAll").addEventListener("click", async () => {
  const fields = [
    ["Name", "name"],
    ["Father (বাংলা)", "fatherBn"],
    ["Father (English)", "fatherEn"],
    ["Mother (বাংলা)", "motherBn"],
    ["Mother (English)", "motherEn"],
    ["NID Number", "nid"],
    ["Date of Birth", "dob"]
  ];

  const output = fields
    .map(([label, id]) => {
      return label + ": " +
        document.getElementById(id).value;
    })
    .join("\n");

  await copyText(output);
});
