import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in AI Studio Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // 1. School Search Proxy Endpoint
  app.get("/api/school/search", async (req, res) => {
    try {
      const { keyword } = req.query;
      if (!keyword || typeof keyword !== "string") {
        return res.status(400).json({ error: "검색어를 입력해주세요." });
      }

      const url = `https://open.neis.go.kr/hub/schoolInfo?Type=json&pIndex=1&pSize=30&SCHUL_NM=${encodeURIComponent(
        keyword
      )}`;
      
      const response = await fetch(url);
      const data = await response.json();

      if (!data.schoolInfo) {
        return res.json({ schools: [] });
      }

      const rows = data.schoolInfo[1].row;
      const schools = rows.map((row: any) => ({
        officeCode: row.ATPT_OFCDC_SC_CODE,
        officeName: row.ATPT_OFCDC_SC_NM,
        schoolCode: row.SD_SCHUL_CODE,
        schoolName: row.SCHUL_NM,
        address: row.ORG_RDNMA || row.ORG_CONC, // Road address
        schoolKind: row.SCHUL_KND_SC_NM, // School kind (e.g., Elementary, High)
      }));

      res.json({ schools });
    } catch (error: any) {
      console.error("School search error:", error);
      res.status(500).json({ error: "학교 검색 중 오류가 발생했습니다." });
    }
  });

  // 2. Meal Fetch Proxy Endpoint
  app.get("/api/meal", async (req, res) => {
    try {
      const { officeCode, schoolCode, date } = req.query;
      if (!officeCode || !schoolCode || !date) {
        return res.status(400).json({ error: "필수 파라미터가 누락되었습니다." });
      }

      const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_YMD=${date}`;
      const response = await fetch(url);
      const data = await response.json();

      if (!data.mealServiceDietInfo) {
        return res.json({ meals: [] });
      }

      const rows = data.mealServiceDietInfo[1].row;
      const meals = rows.map((row: any) => {
        const rawDish = row.DDISH_NM || "";
        
        // Clean up food items by splitting on <br/>, removing allergen codes inside parentheses, and filtering out empty lines
        const items = rawDish
          .split(/<br\s*\/?>/i)
          .map((item: string) => {
            // Remove allergen numbers like (1.2.5.6.10...)
            let cleaned = item.replace(/\([^)]*\)/g, "").trim();
            // Remove remaining asterisks or leading dots/dashes
            cleaned = cleaned.replace(/[*\s\.\-]/g, " ").trim();
            // Shrink spaces
            cleaned = cleaned.replace(/\s+/g, " ");
            return cleaned;
          })
          .filter(Boolean);

        return {
          mealCode: row.MMEAL_SC_CODE, // 1: Breakfast, 2: Lunch, 3: Dinner
          mealName: row.MMEAL_SC_NM,
          date: row.MLSV_YMD,
          menuRaw: rawDish,
          menuItems: items,
          calories: row.CAL_INFO,
          nutrition: row.NTR_INFO
            ? row.NTR_INFO.split(/<br\s*\/?>/i)
                .map((s: string) => s.trim())
                .filter(Boolean)
            : [],
        };
      });

      res.json({ meals });
    } catch (error: any) {
      console.error("Meal fetch error:", error);
      res.status(500).json({ error: "급식 정보 조회 중 오류가 발생했습니다." });
    }
  });

  // 3. Gemini Review Generation Endpoint
  app.post("/api/meal/review", async (req, res) => {
    try {
      const { schoolName, mealType, menuItems } = req.body;
      if (!menuItems || !Array.isArray(menuItems) || menuItems.length === 0) {
        return res.status(400).json({ error: "메뉴 목록이 올바르지 않습니다." });
      }

      const ai = getGeminiClient();
      const prompt = `너는 학교 학생들의 입맛을 기가 막히게 꿰뚫고 있는 아주 유쾌하고 재치 있는 급식 맛평가 리뷰어야.
다음 학교의 급식 메뉴 리스트를 보고, 학생들이 격하게 공감하거나 빵 터질 만한 '재치 있고 유머러스한 한줄평'을 35자 내외의 한국어로 작성해줘.

학교명: ${schoolName || "학교"}
급식종류: ${mealType || "중식"}
메뉴들: ${menuItems.join(", ")}

[작성 지침]
- 딱딱한 어조는 절대 사절! 친근한 반말(구어체)이나 최신 유행어, 센스 있는 드립을 한껏 섞어서 써줘. (예: "~~는 못참지!", "~~ 조합은 국룰", "식판 구멍 뚫릴 각")
- 다른 사족(예: "알겠습니다", "리뷰입니다" 같은 앞뒤 설명)이나 큰따옴표, 작은따옴표는 절대 쓰지 말고 오직 '한줄평 내용만' 단 한 줄로 깔끔하게 출력해줘.
- 맛에 대해 비난하거나 혐오하기보다는 귀엽고 애정 넘치는 개그 톤으로 놀려주거나 찬양해줘.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          temperature: 0.9,
        },
      });

      const review = response.text ? response.text.trim() : "오늘 급식도 힘차고 맛있게 냠냠! 😊";
      res.json({ review });
    } catch (error: any) {
      console.error("Gemini review error:", error);
      res.status(500).json({ error: "AI 한줄평 생성 중 오류가 발생했습니다." });
    }
  });

  // Serve static assets or use Vite in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
