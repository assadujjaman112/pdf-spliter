import { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { getInvoiceTexts } from "../services/invoice.services";
import { UploadedFile } from "express-fileupload";

export const extractInvoiceText = async (req: Request, res: Response) => {
  try {
    // ✅ Validate uploaded file
    if (!req.files || (!req.files.pdf && !req.files.file)) {
      return res
        .status(400)
        .json({
          success: false,
          error: "PDF file is required. Use 'file' or 'pdf' as key.",
        });
    }

    // ✅ Support both 'file' and 'pdf' field names
    const pdfFile = (req.files.pdf || req.files.file) as UploadedFile;

    // ✅ Create a temporary directory
    const uploadDir = path.join(__dirname, "../../temp_uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }

    // ✅ Temporary file path
    const tempPath = path.join(uploadDir, pdfFile.name);

    // ✅ Save uploaded file
    await pdfFile.mv(tempPath);

    // ✅ Process PDF (extract text)
    const pages = await getInvoiceTexts(tempPath);

    // ✅ Clean up temp file
    fs.unlinkSync(tempPath);

    // ✅ Send success response
    return res.status(200).json({ success: true, pages });
  } catch (err: any) {
    console.error("Error extracting invoice text:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
