import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // Lazy initialize Gemini Client to avoid crashing when the key is not configured.
  let aiInstance: GoogleGenAI | null = null;
  function getGeminiClient() {
    if (!aiInstance) {
      const key = process.env.GEMINI_API_KEY;
      if (!key) {
        throw new Error("GEMINI_API_KEY is not set. Please set it in the Secrets panel.");
      }
      aiInstance = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return aiInstance;
  }

  // API Routes
  app.post("/api/generate-seo", async (req, res) => {
    try {
      const { topic, focus } = req.body;
      const ai = getGeminiClient();
      const prompt = `Anda adalah ahli SEO & Copywriter untuk Lamonte (distributor baju anak). 
Buatlah rancangan artikel SEO yang sangat menarik, berfokus pada optimasi Google Search.
Topic: "${topic}"
Focus: "${focus}"

Berikan response berupa JSON dengan format persis seperti ini:
{
  "title": "Judul Artikel yang Menarik (Optimasi SEO)",
  "meta_description": "Meta deskripsi artikel (maksimal 160 karakter)",
  "h1": "Judul Utama H1",
  "headings": [
    {
      "heading": "Sub-judul H2 ke-1",
      "content_outline": "Penjelasan singkat isi pembahasan di bawah sub-judul ini"
    },
    {
      "heading": "Sub-judul H2 ke-2",
      "content_outline": "Penjelasan singkat isi pembahasan di bawah sub-judul ini"
    },
    {
      "heading": "Sub-judul H2 ke-3",
      "content_outline": "Penjelasan singkat isi pembahasan di bawah sub-judul ini"
    }
  ],
  "keywords": ["kata kunci 1", "kata kunci 2", "kata kunci 3"],
  "internal_links": [
    {
      "anchor_text": "Teks tautan internal",
      "target_url": "URL tujuan (misal: /reseller, /distributor)"
    }
  ],
  "cta_text": "Teks Call-to-Action yang membujuk pembaca bergabung"
}

Pastikan response valid JSON, tidak ada markdown block \`\`\`json \`\`\`.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message || "Gagal membuat konten SEO." });
    }
  });

  app.post("/api/generate-faq", async (req, res) => {
    try {
      const { raw_question } = req.body;
      const ai = getGeminiClient();
      const prompt = `Anda adalah Customer Service & Web Optimizer untuk Lamonte. 
Dari pertanyaan WhatsApp berikut, rancanglah sebuah item FAQ yang formal, ramah, meyakinkan, dan siap ditampilkan di Landing Page untuk meningkatkan konversi.
Pertanyaan WhatsApp: "${raw_question}"

Berikan response berupa JSON dengan format persis seperti ini:
{
  "question": "Pertanyaan yang dipoles agar rapi dan profesional",
  "answer": "Jawaban terperinci yang membujuk pembaca agar tertarik mendaftar (sebutkan keunggulan Lamonte)",
  "json_ld": "Kode Schema JSON-LD FAQPage lengkap untuk item ini (format stringified script tag atau pure JSON)",
  "cro_tip": "Tips optimasi konversi (CRO) untuk FAQ ini di landing page"
}

Pastikan response valid JSON, tidak ada markdown block \`\`\`json \`\`\`.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message || "Gagal membuat konten FAQ." });
    }
  });

  app.post("/api/generate-campaign", async (req, res) => {
    try {
      const { product, channel } = req.body;
      const ai = getGeminiClient();
      const prompt = `Anda adalah Growth Marketer untuk Lamonte.
Rancang sebuah ide kampanye pemasaran digital untuk produk: "${product}" di saluran media: "${channel}".
Berikan response berupa JSON dengan format persis seperti ini:
{
  "campaign_title": "Nama Kampanye",
  "hook": "Kalimat Hook Pembuka yang Menarik Perhatian",
  "body_copy": "Teks pesan atau copywriting lengkap",
  "call_to_action": "Teks tombol CTA",
  "target_ctr": "Ekspektasi CTR (%)",
  "recommended_image_prompt": "Prompt gambar visual yang cocok untuk dibuat"
}

Pastikan response valid JSON, tidak ada markdown block \`\`\`json \`\`\`.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message || "Gagal membuat ide kampanye." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
