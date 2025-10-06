import express from "express";
import fileUpload from "express-fileupload";
import invoiceRoutes from "./routes/invoice.route";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(fileUpload());
app.use("/invoice", invoiceRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
