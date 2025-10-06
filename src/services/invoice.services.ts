import fs from "fs";
import path from "path";
import { exec } from "child_process";
const pdfParse = require("pdf-parse");
import Tesseract from "tesseract.js";
import { promisify } from "util";

const execAsync = promisify(exec);

const pdfToImages = async (
  pdfPath: string,
  tempDir: string
): Promise<string[]> => {
  if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

  const outputPrefix = path.join(tempDir, "page");
  const cmd = `pdftoppm -png -rx 300 -ry 300 "${pdfPath}" "${outputPrefix}"`;
  await execAsync(cmd);

  const files = fs
    .readdirSync(tempDir)
    .filter((f) => f.startsWith("page") && f.endsWith(".png"))
    .map((f) => path.join(tempDir, f));

  if (!files.length) throw new Error("No images generated from PDF");

  return files;
};

const ocrImage = async (imgPath: string): Promise<string> => {
  try {
    const { data } = await Tesseract.recognize(imgPath, "eng", {
      logger: (m) =>
        console.log(
          `OCR ${path.basename(imgPath)}: ${m.status} ${(
            m.progress ?? 0
          ).toFixed(2)}`
        ),
    });
    return data.text.trim();
  } catch (err) {
    console.error(`OCR failed for image ${imgPath}:`, err);
    return "";
  } finally {
    fs.unlink(imgPath, () => {});
  }
};

export const getInvoiceTexts = async (pdfPath: string): Promise<string[]> => {
  const pdfBuffer = fs.readFileSync(pdfPath);

  try {
    const data = await pdfParse(pdfBuffer);
    if (data.text && data.text.trim()) {
      const pages = data.text
        .split("\f")
        .map((t: any) => t.trim())
        .filter(Boolean);
      console.log(`Digital PDF detected: ${pages.length} pages extracted`);
      return pages;
    }
  } catch {
    console.warn("Digital PDF extraction failed, fallback to scanned PDF OCR.");
  }

  console.log("Converting scanned PDF pages to images for OCR...");
  const tempDir = path.join(__dirname, "../../temp_images");
  const imagePaths = await pdfToImages(pdfPath, tempDir);

  const texts = await Promise.all(imagePaths.map((img) => ocrImage(img)));

  // Cleanup temp folder if empty
  try {
    if (fs.existsSync(tempDir) && fs.readdirSync(tempDir).length === 0) {
      fs.rmdirSync(tempDir);
    }
  } catch (err) {
    console.warn(`Failed to remove temp folder ${tempDir}`, err);
  }

  console.log(`OCR completed: ${texts.length} pages extracted`);
  return texts.filter(Boolean);
};
