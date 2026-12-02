import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@napi-rs/canvas"], // native binary used to render scanned PDF pages for OCR
  outputFileTracingIncludes: { "/**/*": ["./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"] }, // ingestion loads the pdf.js worker at runtime
};

export default nextConfig;
