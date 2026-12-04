RESUME REBUILDER: PUBLIC (COPY-AND-PASTE) VERSION

What this is
A static website. It runs entirely in the visitor's browser. It has no server, no database and no API keys. Visitors copy each AI prompt into their own ChatGPT, Claude, Gemini or Copilot chat and paste the answer back. Free AI accounts work.

Files
index.html     the page
js/            the app's scripts (Resume Bank, resume versions, cover letters, AI prompts, saving)
core.js        builds the resume layouts and the Word file
preview.css    the on-screen template styles
protos.json    paragraph styles taken from the six AFWD templates
tpl/           the six Word templates (base64 text). Embedded Microsoft fonts (Aptos, Calibri, Cambria, Georgia, Arial) were removed for licensing; Word uses the copies installed on the visitor's computer. Free fonts (Roboto, Cantarell, EB Garamond, Arimo) are still embedded.

Publish on Netlify (drag and drop)
1. Unzip this folder.
2. Sign in at https://app.netlify.com
3. Go to Sites, then "Add new site", then "Deploy manually".
4. Drag the unzipped "resume-rebuilder" folder onto the upload area.
5. Netlify gives you a web address. Open it and test with a sample resume.
6. Optional: under "Domain management", add a custom address (for example resume.afwd.org) and follow Netlify's DNS steps.

To update later: open the site in Netlify, go to Deploys, and drag the updated folder onto the deploy area. Saved resumes in visitors' browsers are kept and convert automatically.

Things the page loads from the internet
cdnjs.cloudflare.com: JSZip (Word files) and pdf.js (reading PDFs)
fonts.googleapis.com: on-screen fonts
Nothing else. The visitor's resume never leaves their browser unless they paste it into an AI chat themselves.

Google Docs
Visitors who choose Google Docs on the first page get a file built for Google Docs (Google fonts, explicit tab stops). They upload it to Google Drive and open it with Google Docs.

Save as PDF
Uses the browser's print window ("Save as PDF"), which makes a text-based PDF that applicant tracking systems can read.

Saved resumes
Work saves automatically in the visitor's own browser (on that device only). From the start page they can open, rename, duplicate, archive or delete saved resumes, or turn saving off. Nothing is stored on a server.
"Save resume file (.html)" downloads the whole Resume Bank and every resume version (hidden and discarded duties, cover letters, references, settings, AI chats). Files and links from the first version of this site still open: they are converted automatically, and newer versions will keep opening older files. "Open a resume file" on the start page brings it back. "Copy link" makes a link with the resume packed inside it (after the # sign, which browsers never send to the server).

Before going live
Get approval from AFWD/NoRTEC leadership or IT, since the page names AFWD.
The public page shows the tagline "Free resume helper" and doesn't name AFWD. To change it, search index.html for "Free resume helper".
