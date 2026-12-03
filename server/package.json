
import express from "express";
import multer from "multer";
import vision from "@google-cloud/vision";
import { TranslationServiceClient } from "@google-cloud/translate";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

const visionClient = new vision.ImageAnnotatorClient();
const translationClient = new TranslationServiceClient();

app.use(express.static(path.join(__dirname, "../client")));

function clean(s = "") {
  return String(s).replace(/\s+/g, " ").trim();
}

function dateFormat(s = "") {
  const months = {
    jan:1, january:1, feb:2, february:2,
    mar:3, march:3, apr:4, april:4,
    may:5, jun:6, july:7, jul:7,
    aug:8, august:8, sep:9, september:9,
    oct:10, october:10, nov:11, november:11,
    dec:12, december:12
  };

  const m = clean(s).match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i);

  if (m && months[m[2].toLowerCase()]) {
    return `${Number(m[1])}/${months[m[2].toLowerCase()]}/${m[3]}`;
  }
  return clean(s);
}

async function translate(text) {
  if (!text || !/[\u0980-\u09FF]/.test(text)) return text;

  const project = process.env.GOOGLE_CLOUD_PROJECT;
  if (!project) return "";

  const [result] = await translationClient.translateText({
    parent: `projects/${project}/locations/global`,
    contents: [text],
    mimeType: "text/plain",
    sourceLanguageCode: "bn",
    targetLanguageCode: "en"
  });

  return clean(result.translations[0].translatedText);
}

app.post("/api/extract", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "ছবি আপলোড করুন" });
    }

    const [result] = await visionClient.documentTextDetection({
      image: { content: req.file.buffer }
    });

    const text = result.fullTextAnnotation?.text || "";

    if (!text) {
      return res.status(422).json({ error: "লেখা পাওয়া যায়নি" });
    }

    const lines = text.split(/\r?\n/).map(clean).filter(Boolean);

    function find(label) {
      const i = lines.findIndex(x => label.test(x));
      if (i < 0) return "";
      return clean(lines[i].replace(label, "")) || lines[i + 1] || "";
    }

    const name = find(/^name\s*[:：-]?/i);
    const father = find(/^(father'?s?\s*name|পিতার?\s*নাম)\s*[:：-]?/i);
    const mother = find(/^(mother'?s?\s*name|মাতার?\s*নাম)\s*[:：-]?/i);

    const nidLine = text.match(/\b\d[\d\s-]{8,19}\d\b/);
    const dobLine = text.match(/\b\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\b/);

    const nid = nidLine ? nidLine[0].replace(/[\s-]/g, "") : "";
    const dob = dateFormat(dobLine ? dobLine[0] : "");

    const [fatherEn, motherEn] = await Promise.all([
      translate(father),
      translate(mother)
    ]);

    res.json({
      fields: {
        name,
        fatherBn: father,
        fatherEn,
        motherBn: mother,
        motherEn,
        nid,
        dob
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "ছবি প্রসেস করা যায়নি" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

