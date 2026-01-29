import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { db } from "./db";
import { users, receipts } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { processReceiptImage } from "./ocr";
import {
  ensureReceiptsFolderAndSheet,
  uploadReceiptImage,
  addReceiptToSheet,
} from "./google-drive";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/auth/google/url", async (req: Request, res: Response) => {
    try {
      const baseUrl =
        process.env.REPLIT_DEV_DOMAIN ||
        process.env.REPLIT_DOMAINS?.split(",")[0];
      const authUrl = `https://${baseUrl}/api/auth/callback`;
      res.json({ url: authUrl });
    } catch (error) {
      console.error("Error generating auth URL:", error);
      res.status(500).json({ error: "Failed to generate auth URL" });
    }
  });

  app.post("/api/auth/google/callback", async (req: Request, res: Response) => {
    try {
      const { code } = req.body;

      const mockUser = {
        id: "user-" + Date.now(),
        email: "user@example.com",
        name: "Demo User",
        avatarUrl: null,
        driveRootFolderId: null,
        driveSheetId: null,
      };

      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, mockUser.email));

      let user;
      if (existingUser) {
        user = existingUser;
      } else {
        const [newUser] = await db
          .insert(users)
          .values({
            email: mockUser.email,
            name: mockUser.name,
            avatarUrl: mockUser.avatarUrl,
          })
          .returning();
        user = newUser;
      }

      try {
        const { folderId, sheetId } = await ensureReceiptsFolderAndSheet();
        await db
          .update(users)
          .set({
            driveRootFolderId: folderId,
            driveSheetId: sheetId,
          })
          .where(eq(users.id, user.id));

        user = {
          ...user,
          driveRootFolderId: folderId,
          driveSheetId: sheetId,
        };
      } catch (driveError) {
        console.error("Failed to setup Google Drive:", driveError);
      }

      res.json({ user });
    } catch (error) {
      console.error("Auth callback error:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  app.get("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const [user] = await db.select().from(users).where(eq(users.id, id));

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/ocr/process", async (req: Request, res: Response) => {
    try {
      const { image } = req.body;

      if (!image) {
        return res.status(400).json({ error: "Image is required" });
      }

      const result = await processReceiptImage(image);
      res.json(result);
    } catch (error) {
      console.error("OCR processing error:", error);
      res.status(500).json({ error: "Failed to process receipt" });
    }
  });

  app.get("/api/receipts", async (req: Request, res: Response) => {
    try {
      const allReceipts = await db
        .select()
        .from(receipts)
        .orderBy(desc(receipts.createdAt));
      res.json(allReceipts);
    } catch (error) {
      console.error("Error fetching receipts:", error);
      res.status(500).json({ error: "Failed to fetch receipts" });
    }
  });

  app.post("/api/receipts", async (req: Request, res: Response) => {
    try {
      const { vendor, date, amount, comments, image, userId } = req.body;

      let imageUrl = null;
      let driveFileId = null;

      if (image && userId) {
        const [user] = await db.select().from(users).where(eq(users.id, userId));

        if (user?.driveRootFolderId) {
          try {
            const fileName = `receipt_${Date.now()}.jpg`;
            const uploadResult = await uploadReceiptImage(
              image,
              fileName,
              user.driveRootFolderId
            );
            imageUrl = uploadResult.webViewLink;
            driveFileId = uploadResult.fileId;

            if (user.driveSheetId) {
              await addReceiptToSheet(user.driveSheetId, {
                date: date || "",
                vendor: vendor || "",
                amount: amount || "",
                comments: comments || "",
                receiptLink: imageUrl,
              });
            }
          } catch (driveError) {
            console.error("Google Drive upload failed:", driveError);
          }
        }
      }

      const [newReceipt] = await db
        .insert(receipts)
        .values({
          userId: userId || "anonymous",
          vendor,
          date,
          amount,
          comments,
          imageUrl,
          driveFileId,
        })
        .returning();

      res.status(201).json(newReceipt);
    } catch (error) {
      console.error("Error creating receipt:", error);
      res.status(500).json({ error: "Failed to save receipt" });
    }
  });

  app.get("/api/receipts/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const [receipt] = await db
        .select()
        .from(receipts)
        .where(eq(receipts.id, id));

      if (!receipt) {
        return res.status(404).json({ error: "Receipt not found" });
      }

      res.json(receipt);
    } catch (error) {
      console.error("Error fetching receipt:", error);
      res.status(500).json({ error: "Failed to fetch receipt" });
    }
  });

  app.delete("/api/receipts/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await db.delete(receipts).where(eq(receipts.id, id));
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting receipt:", error);
      res.status(500).json({ error: "Failed to delete receipt" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
