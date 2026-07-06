/**
 * Funny Survey 💜 - A playful Express survey app.
 *
 * Routes:
 *     GET  /          -> serves the survey form (index.html)
 *     POST /submit    -> saves the submitted answer to answers.txt,
 *                        redirects to /thank-you
 *     GET  /thank-you -> serves a simple thank-you page
 *     GET  /admin     -> returns all responses as JSON
 */

import path from "path";
import fs from "fs";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "url";

const app = express();

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ES Module replacement for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// Path to the file where survey responses are stored.
const ANSWERS_FILE = path.join(__dirname, "answers.txt");

// Delimiter used to separate fields within a single response line.
const FIELD_SEPARATOR = " | ";


/**
 * Create answers.txt if it doesn't already exist.
 */
function ensureAnswersFileExists() {
    if (!fs.existsSync(ANSWERS_FILE)) {
        fs.writeFileSync(
            ANSWERS_FILE,
            "Name | Nickname | Date of Birth | Answer | Timestamp\n",
            "utf8"
        );
    }
}


/**
 * Read answers.txt and parse each response line into an object.
 */
function parseAnswersFile() {

    const responses = [];

    if (!fs.existsSync(ANSWERS_FILE)) {
        return responses;
    }

    const lines = fs.readFileSync(ANSWERS_FILE, "utf8").split("\n");

    for (let line of lines) {

        line = line.trim();

        // Skip empty lines or the header.
        if (
            line === "" ||
            line.startsWith("Name | Nickname")
        ) {
            continue;
        }

        const parts = line.split(FIELD_SEPARATOR);

        if (parts.length === 5) {

            responses.push({
                name: parts[0],
                nickname: parts[1],
                dob: parts[2],
                answer: parts[3],
                timestamp: parts[4]
            });

        }

    }

    return responses;

}


/**
 * Serve the main survey page.
 */
app.get("/", (req, res) => {

    res.sendFile(path.join(__dirname, "public", "index.html"));

});


/**
 * Handle survey submission.
 * Grabs form fields, appends a formatted line to answers.txt,
 * then redirects the user to the thank-you page.
 */
app.post("/submit", (req, res) => {

    // Grab form data safely.
    const name = (req.body.name || "").trim();
    const nickname = (req.body.nickname || "").trim();
    const dob = (req.body.dob || "").trim();
    const answer = (req.body.answer || "").trim();

    // Timestamp of submission.
    const timestamp = new Date()
        .toISOString()
        .replace("T", " ")
        .substring(0, 19);

    // Make sure the answers file exists.
    ensureAnswersFileExists();

    // Append (not overwrite!) the response.
    const line = [
        name,
        nickname,
        dob,
        answer,
        timestamp
    ].join(FIELD_SEPARATOR);

    fs.appendFileSync(
        ANSWERS_FILE,
        line + "\n",
        "utf8"
    );

    res.redirect("/thank-you");

});


/**
 * Simple thank-you confirmation page.
 */
app.get("/thank-you", (req, res) => {

    res.sendFile(path.join(__dirname, "public", "thank_you.html"));

});


/**
 * Admin dashboard.
 * Returns every response stored in answers.txt as JSON.
 */
app.get("/admin", (req, res) => {

    const responses = parseAnswersFile();

    // Show most recent responses first.
    responses.reverse();

    res.json(responses);

});


/**
 * Application entry point.
 */
const PORT = process.env.PORT || 3000;

// Make sure answers.txt exists when the app starts.
ensureAnswersFileExists();

app.listen(PORT, () => {

    console.log(`Server running on http://localhost:${PORT}`);

});