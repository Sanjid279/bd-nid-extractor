
import express from "express";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("শুধু ছবির ফাইল আপলোড করুন"));
    }
    cb(null, true);
  }
});

app.use(express.static(path.join(__dirname, "../client")));

function clean(s = "") {
  return String(s).replace(/\s+/g, " ").trim();
}

function dateFormat(s = "") {
  const months = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12
  };

  const value = clean(s);
  const match = value.match(
    /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i
  );

  if (match && months[match[2].toLowerCase()]) {
    return `${Number(match[1])}/${months[match[2].toLowerCase()]}/${match[3]}`;
  }

  return value;
}

function findField(lines, patterns) {
  for (let i = 0; i < lines.length; i++) {
    for (const pattern of patterns) {
      if (pattern.test(lines[i])) {
        const value = clean(lines[i].replace(pattern, ""));
        if (value) return value;

        if (lines[i + 1]) return lines[i + 1];
      }
    }
  }
  return "";
}

app.post("/api/extract", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "NID-এর ছবি আপলোড করুন"
      });
    }

    const apiKey = process.env.GOOGLE_VISION_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Google Vision API Key সেট করা হয়নি"
      });
    }

    const imageBase64 = req.file.buffer.toString("base64");

    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          requests: [
            {
              image: {
                content: imageBase64
              },
              features: [
                {
                  type: "DOCUMENT_TEXT_DETECTION"
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok || data.responses?.[0]?.error) {
      console.error("Vision API error:", data.error || data.responses?.[0]?.error);

      return res.status(502).json({
        error: "Google Vision OCR কাজ করেনি। API Key, Billing ও API চালু আছে কি না পরীক্ষা করুন।"
      });
    }

    const result = data.responses?.[0];
    const text = result?.fullTextAnnotation?.text || "";

    if (!text) {
      return res.status(422).json({
        error: "ছবিতে কোনো লেখা পাওয়া যায়নি"
      });
    }

    const lines = text
      .split(/\r?\n/)
      .map(clean)
      .filter(Boolean);

    const name = findField(lines, [
      /^নাম\s*[:：-]?\s*/i,
      /^name\s*[:：-]?\s*/i
    ]);

    const father = findField(lines, [
      /^পিতার?\s*নাম\s*[:：-]?\s*/i,
      /^father'?s?\s*name\s*[:：-]?\s*/i
    ]);

    const mother = findField(lines, [
      /^মাতার?\s*নাম\s*[:：-]?\s*/i,
      /^mother'?s?\s*name\s*[:：-]?\s*/i
    ]);

    const nidMatch = text.match(
      /(?:\d[\d\s-]{8,19}\d)/
    );

    const dobMatch = text.match(
      /\b\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\b/
    );

    const nid = nidMatch
      ? nidMatch[0].replace(/[\s-]/g, "")
      : "";

    const dob = dateFormat(dobMatch ? dobMatch[0] : "");

    res.json({
      fields: {
        name,
        fatherBn: father,
        fatherEn: "",
        motherBn: mother,
        motherEn: "",
        nid,
        dob
      },
      rawText: text
    });

  } catch (error) {
    console.error("OCR processing error:", error.message);

    res.status(500).json({
      error: "ছবি প্রসেস করা যায়নি। আবার চেষ্টা করুন।"
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
