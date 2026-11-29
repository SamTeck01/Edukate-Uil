import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/**/*": ["./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"] }, // ingestion loads the pdf.js worker at runtime
};

export default nextConfig;
