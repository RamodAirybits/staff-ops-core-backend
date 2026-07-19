import fs from "fs";
import path from "path";

function walkDir(dir: string, callback: (filePath: string) => void) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (file !== "node_modules" && file !== ".git" && file !== "dist") {
        walkDir(filePath, callback);
      }
    } else {
      callback(filePath);
    }
  }
}

function searchFiles() {
  const frontendPath = path.resolve(__dirname, "../frontend/src");
  console.log("Searching in:", frontendPath);
  
  walkDir(frontendPath, (filePath) => {
    const content = fs.readFileSync(filePath, "utf-8");
    if (content.toLowerCase().includes("holidays")) {
      console.log(`Found reference in file: ${filePath}`);
      // Print lines matching "holidays"
      const lines = content.split("\n");
      lines.forEach((line, idx) => {
        if (line.toLowerCase().includes("holidays")) {
          console.log(`  Line ${idx + 1}: ${line.trim()}`);
        }
      });
    }
  });
}

searchFiles();
