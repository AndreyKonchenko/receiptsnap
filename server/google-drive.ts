import { google } from "googleapis";

let connectionSettings: any;

async function getAccessToken() {
  if (
    connectionSettings &&
    connectionSettings.settings.expires_at &&
    new Date(connectionSettings.settings.expires_at).getTime() > Date.now()
  ) {
    return connectionSettings.settings.access_token;
  }

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!xReplitToken) {
    throw new Error("X_REPLIT_TOKEN not found for repl/depl");
  }

  connectionSettings = await fetch(
    "https://" +
      hostname +
      "/api/v2/connection?include_secrets=true&connector_names=google-drive",
    {
      headers: {
        Accept: "application/json",
        X_REPLIT_TOKEN: xReplitToken,
      },
    }
  )
    .then((res) => res.json())
    .then((data) => data.items?.[0]);

  const accessToken =
    connectionSettings?.settings?.access_token ||
    connectionSettings?.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error("Google Drive not connected");
  }
  return accessToken;
}

export async function getUncachableGoogleDriveClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken,
  });

  return google.drive({ version: "v3", auth: oauth2Client });
}

export async function getUncachableGoogleSheetsClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken,
  });

  return google.sheets({ version: "v4", auth: oauth2Client });
}

export async function ensureReceiptsFolderAndSheet() {
  const drive = await getUncachableGoogleDriveClient();
  const sheets = await getUncachableGoogleSheetsClient();

  let folderId: string | null = null;
  let sheetId: string | null = null;

  const folderSearch = await drive.files.list({
    q: "name='Receipts' and mimeType='application/vnd.google-apps.folder' and trashed=false",
    fields: "files(id, name)",
  });

  if (folderSearch.data.files && folderSearch.data.files.length > 0) {
    folderId = folderSearch.data.files[0].id!;
  } else {
    const folderResult = await drive.files.create({
      requestBody: {
        name: "Receipts",
        mimeType: "application/vnd.google-apps.folder",
      },
      fields: "id",
    });
    folderId = folderResult.data.id!;
  }

  const sheetSearch = await drive.files.list({
    q: "name='Receipts' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
    fields: "files(id, name)",
  });

  if (sheetSearch.data.files && sheetSearch.data.files.length > 0) {
    sheetId = sheetSearch.data.files[0].id!;
  } else {
    const spreadsheet = await sheets.spreadsheets.create({
      requestBody: {
        properties: {
          title: "Receipts",
        },
        sheets: [
          {
            properties: {
              title: "Expenses",
            },
          },
        ],
      },
    });
    sheetId = spreadsheet.data.spreadsheetId!;

    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: "Expenses!A1:F1",
      valueInputOption: "RAW",
      requestBody: {
        values: [["Date", "Vendor", "Amount", "Comments", "Receipt Link", "Created"]],
      },
    });

    await drive.files.update({
      fileId: sheetId,
      addParents: folderId,
      fields: "id, parents",
    });
  }

  return { folderId, sheetId };
}

export async function uploadReceiptImage(
  base64Image: string,
  fileName: string,
  folderId: string
): Promise<{ fileId: string; webViewLink: string }> {
  const drive = await getUncachableGoogleDriveClient();

  const buffer = Buffer.from(base64Image, "base64");

  const fileMetadata = {
    name: fileName,
    parents: [folderId],
  };

  const media = {
    mimeType: "image/jpeg",
    body: require("stream").Readable.from(buffer),
  };

  const file = await drive.files.create({
    requestBody: fileMetadata,
    media: media,
    fields: "id, webViewLink",
  });

  await drive.permissions.create({
    fileId: file.data.id!,
    requestBody: {
      role: "reader",
      type: "anyone",
    },
  });

  return {
    fileId: file.data.id!,
    webViewLink: file.data.webViewLink!,
  };
}

export async function addReceiptToSheet(
  sheetId: string,
  data: {
    date: string;
    vendor: string;
    amount: string;
    comments: string;
    receiptLink: string;
  }
) {
  const sheets = await getUncachableGoogleSheetsClient();

  await sheets.spreadsheets.values.append({
    spreadsheetId: sheetId,
    range: "Expenses!A:F",
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [
        [
          data.date,
          data.vendor,
          data.amount,
          data.comments,
          data.receiptLink,
          new Date().toISOString(),
        ],
      ],
    },
  });
}
