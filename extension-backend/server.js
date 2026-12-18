import dotenv from 'dotenv';
dotenv.config()

import express from 'express';
import cors from 'cors';
import { PDFParse } from 'pdf-parse';
import OpenAI from "openai";

import { buildResumeAnalysisPrompt } from './prompt.js';

const app = express()

app.use(cors())
app.use(express.json({ limit: "10mb" }))

// i want resume and text(jd)
app.post("/get-ats", async (req, res) => {

    try {

        //convert base64 data into buffer that means pdf data into binary format
        const resumeInBase64 = req.body?.resumeInBase64

        if (
            typeof resumeInBase64 !== 'string' ||
            !resumeInBase64.startsWith('data:application/pdf;base64,')
        ) {
            return res.status(400).json({
                message: "Please provide a valid PDF resume."
            })
        }

        const base64 = resumeInBase64.split(",")[1] // resume only 
        const dataInBuffer = Buffer.from(base64, 'base64') //Decode Base64 into binary bytes

        if (!dataInBuffer.length) {
            return res.status(400).json({
                message: "Invalid PDF data."
            })
        }

        //convert buffer into text format using npm pdf-parse
        const parser = new PDFParse({ data: dataInBuffer })
        const pdfActualText = await parser.getText() //resume
        const jd = req.body.jd // jd

        if (typeof jd !== 'string' || !jd.trim()) {
            return res.status(400).json({
                message: "Job description is required."
            })
        }

        if (!pdfActualText.text?.trim()) {
            return res.status(400).json({
                message: "Could not extract text from this PDF."
            })
        }

        if (!process.env.GROQ_API_KEY) {
            throw new Error("GROQ_API_KEY is missing from .env")
        }

        const client = new OpenAI({
            apiKey: process.env.GROQ_API_KEY,
            baseURL: "https://api.groq.com/openai/v1",
        });

        const prompt = buildResumeAnalysisPrompt(pdfActualText.text, jd)

        const completion = await client.chat.completions.create({
            model: "openai/gpt-oss-120b",
            messages: [
                {
                    role: "user",
                    content: prompt,
                }
            ],
            response_format: { type: "json_object" }
        });

        const outputText = completion.choices[0]?.message?.content || "";

        if (!outputText) {
            throw new Error("No response received from AI.")
        }

        console.log(outputText, "WORKING API");

        res.status(200).json({ message: "ok", data: outputText })

    }
    catch (err) {
        console.log(err, 'post in server')
        res.status(500).json({ message: err.message || "Internal server error" })
    }
})

app.listen(4000, () => {
    console.log('server is running on 4000')
})