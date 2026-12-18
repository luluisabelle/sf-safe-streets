import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "video/mp4", "video/quicktime"],
        maximumSizeInBytes: 50 * 1024 * 1024, // 50MB -- generous for a photo/short clip, not unbounded
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => {
        // Nothing to do server-side here -- the client records the resulting
        // URL against the report when it submits the report form.
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 400 }
    );
  }
}
