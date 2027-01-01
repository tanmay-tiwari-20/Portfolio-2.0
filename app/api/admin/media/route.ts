import { allowedAdminOrigin } from "@/lib/auth/origin";
import { isSafeCloudinaryPublicId, readBoundedJson } from "@/lib/auth/request";
import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { currentAdmin } from "@/lib/auth/session";
import { isImageReferenced } from "@/lib/cloudinary/cleanup";

export async function GET() {
  if (!(await currentAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    return NextResponse.json({ assets: [], configured: false });
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  try {
    const result = await cloudinary.api.resources({
      type: "upload",
      prefix: "portfolio/",
      max_results: 100,
    });
    const resources = result.resources as Array<{
      public_id: string;
      secure_url: string;
      width: number;
      height: number;
      format: string;
    }>;
    return NextResponse.json({
      assets: resources.map((x) => ({
        publicId: x.public_id,
        url: x.secure_url,
        width: x.width,
        height: x.height,
        format: x.format,
      })),
      configured: true,
    });
  } catch {
    return NextResponse.json({ error: "Unable to list media" }, { status: 502 });
  }
}

export async function DELETE(req: Request) {
  if (!allowedAdminOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  if (!(await currentAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsedBody = await readBoundedJson(req, 16 * 1024);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { error: parsedBody.error },
      { status: parsedBody.status },
    );
  }
  const publicId =
    parsedBody.data &&
    typeof parsedBody.data === "object" &&
    !Array.isArray(parsedBody.data)
      ? (parsedBody.data as { publicId?: unknown }).publicId
      : undefined;
  if (!isSafeCloudinaryPublicId(publicId)) {
    return NextResponse.json({ error: "Invalid asset" }, { status: 400 });
  }
  if (await isImageReferenced(publicId)) {
    return NextResponse.json(
      { error: "This image is still used by portfolio content." },
      { status: 409 },
    );
  }
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    return NextResponse.json(
      { error: "Cloudinary is not configured" },
      { status: 503 },
    );
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  const result = await cloudinary.uploader.destroy(publicId);
  return NextResponse.json({ result: result.result });
}
