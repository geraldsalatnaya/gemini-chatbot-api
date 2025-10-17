import 'dotenv/config';
import express from 'express';   
import fs from 'fs/promises';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import { error } from 'console';
// SESSION 5 - import path/url package
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();

const ai = new GoogleGenAI({apiKey: process.env.API_KEY});

// SESSION 5 - penambahan path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GEMINI_MODEL = "gemini-2.5-flash";
app.use(cors());
app.use(express.json());

// SESSION 5 - inisialisasi static directory
app.use(
  // express.static(rootDirectory, options)
  express.static(
    path.join(__dirname, "public"), // rootDirectory
    // akan set route `/` sebagai static directory, dengan
    // folder "static" (atau nama yang kita set di atas) sebagai
    // direktori tujuan; tapi ketika ada route handler
    // yang di-set di bawahnya, route handler tersebut akan diutamakan
  ),
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log(`http://localhost:${PORT}`));


function extractText(resp){
    try{
        const text = 
            resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.response?.candidates?.[0]?.content?.text;

        return text ?? JSON.stringify(resp, null, 2);

    }catch (err){
        console.error("Error extracting: ", err);
        return JSON.stringify(resp, null, 2);
    }
}

// TEXT
app.post('/generate-text', async (req, res ) => {
    try {
        const {prompt} = req.body;
        const resp = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: prompt
        });
        res.json({ result: extractText(resp)});

    } catch (err){
        res.status(500).json({ error: err.message});
    }
});


app.post("/api/chat", async (req, res) => {
  const { conversation } = req.body;

  try {
    // satpam #1: Cek conversation apakah berupa array atau tidak
    //            dengan Array.isArray().
    if (!Array.isArray(conversation)) {
      throw new Error("Conversation harus berupa array!");
    }

    // satpam #2: Cek setiap pesan dalam conversation, apakah valid atau tidak
    let messageIsValid = true;

    if (conversation.length === 0) {
      throw new Error("Conversation tidak boleh kosong!");
    }

    conversation.forEach((message) => {
      // bisa tambah satu kondisi lagi untuk cek variable messageIsValid
      // di sini

      // Kondisi #1 -- message harus berupa object dan bukan `null`
      if (!message || typeof message !== "object") {
        messageIsValid = false;
        return;
      }

      const keys = Object.keys(message);
      const objectHasValidKeys = keys.every((key) =>
        ["text", "role"].includes(key),
      );

      // looping kondisi di dalam array
      // .every() --> &&-nya si if --> 1 false, semuanya false
      // .some()  --> ||-nya si if --> 1 true, semuanya menjadi true

      // Kondisi #2 -- message harus punya struktur yang valid
      if (keys.length !== 2 || !objectHasValidKeys) {
        messageIsValid = false;
        return;
      }

      const { text, role } = message;

      // Kondisi 3A -- role harus valid
      if (!["model", "user"].includes(role)) {
        messageIsValid = false;
        return;
      }

      // Kondisi 3B -- text harus valid
      if (!text || typeof text !== "string") {
        messageIsValid = false;
        return;
      }
    });

    if (!messageIsValid) {
      throw new Error("Message harus valid!");
    }

    // proses dagingnya

    const contents = conversation.map(({ role, text }) => ({
      role,
      parts: [{ text }],
    }));

    const aiResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction: "Harus membalas dengan bahasa Manado, dan menjadi teman bernama Tole",
      },
    });

    res.status(200).json({
      success: true,
      message: "Berhasil dibalas oleh Google Gemini!",
      data: aiResponse.text,
    });
  } catch (e) {
    res.status(500).json({
      success: false,
      message: e.message,
      data: null,
    });
  }
});