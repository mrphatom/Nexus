import express, { type Express } from "express";
import { createHash } from "node:crypto";
import { sdk } from "../_core/sdk";
import { storagePut } from "../storage";
import { getOrganizationContext, registerDocument } from "./documents";
import { canManageOrganization } from "./tenantPolicy";

const allowedTypes = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function registerEnterpriseUploadRoutes(app: Express) {
  app.post(
    "/api/enterprise/documents/upload",
    express.raw({ type: Array.from(allowedTypes), limit: "20mb" }),
    async (req, res) => {
      try {
        const user = await sdk.authenticateRequest(req);
        const context = await getOrganizationContext(user);
        if (!canManageOrganization(context)) return res.status(403).json({ error: "Organization administrator access is required" });
        const contentType = (req.headers["content-type"] || "").split(";")[0];
        if (!allowedTypes.has(contentType) || !Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ error: "A supported PDF, DOCX, or text document is required" });
        const title = String(req.headers["x-document-title"] || "").trim().slice(0, 180);
        const version = String(req.headers["x-document-version"] || "1.0").trim().slice(0, 64);
        const fileName = String(req.headers["x-file-name"] || "document").replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 160);
        if (!title) return res.status(400).json({ error: "Document title is required" });
        const uploaded = await storagePut(`organizations/${context.organizationId}/documents/${fileName}`, req.body, contentType);
        await registerDocument(context, user.id, { title, description: null, storageKey: uploaded.key, storageUrl: uploaded.url, mimeType: contentType, checksum: createHash("sha256").update(req.body).digest("hex"), version, required: "yes" });
        res.status(201).json({ url: uploaded.url });
      } catch {
        res.status(500).json({ error: "Document upload could not be completed" });
      }
    }
  );
}
