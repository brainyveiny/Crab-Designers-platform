import { NextRequest, NextResponse } from "next/server";
import {
  verifyGithubWebhookSignature,
  processGithubWebhook,
} from "@/lib/server/engineering";

export const dynamic = "force-dynamic";

/**
 * Maximum permissible webhook payload size (5 MB).
 * Prevents memory exhaustion attacks while easily accommodating legitimate
 * large GitHub push events with numerous commits.
 */
const MAX_PAYLOAD_BYTES = 5 * 1024 * 1024;

/**
 * Reads the request body while enforcing a strict byte-level cap.
 * Checks Content-Length header upfront and actively meters incoming stream chunks.
 */
async function readBoundedRequestBody(
  req: NextRequest,
  maxBytes: number
): Promise<{ text: string } | { error: string; status: number }> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = parseInt(contentLengthHeader, 10);
    if (!isNaN(contentLength) && contentLength > maxBytes) {
      return { error: "Payload exceeds maximum allowed size (5MB).", status: 413 };
    }
  }

  if (req.body) {
    const reader = req.body.getReader();
    const chunks: Uint8Array[] = [];
    let bytesRead = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          bytesRead += value.length;
          if (bytesRead > maxBytes) {
            await reader.cancel();
            return { error: "Payload exceeds maximum allowed size (5MB).", status: 413 };
          }
          chunks.push(value);
        }
      }
    } catch {
      return { error: "Failed to read request body stream.", status: 400 };
    }

    return { text: Buffer.concat(chunks).toString("utf8") };
  }

  const rawText = await req.text();
  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return { error: "Payload exceeds maximum allowed size (5MB).", status: 413 };
  }

  return { text: rawText };
}

/**
 * GitHub Webhook Route Handler.
 * Authenticates delivery via HMAC-SHA256 signature verification over raw body.
 * Privileged database operations occur strictly after signature verification.
 */
export async function POST(req: NextRequest) {
  try {
    const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;

    // Fail closed immediately if webhook secret is not configured
    if (!webhookSecret || webhookSecret.trim().length === 0) {
      return NextResponse.json(
        {
          error: "GitHub webhook secret is not configured on this server.",
          status: "misconfigured",
        },
        { status: 503 }
      );
    }

    // Read bounded body before attempting parsing or processing
    const bodyResult = await readBoundedRequestBody(req, MAX_PAYLOAD_BYTES);
    if ("error" in bodyResult) {
      return NextResponse.json(
        { error: bodyResult.error },
        { status: bodyResult.status }
      );
    }

    const rawBody = bodyResult.text;
    if (!rawBody || rawBody.trim().length === 0) {
      return NextResponse.json(
        { error: "Request body cannot be empty." },
        { status: 400 }
      );
    }

    const signature = req.headers.get("x-hub-signature-256");
    const eventType = req.headers.get("x-github-event");
    const deliveryId = req.headers.get("x-github-delivery");

    // Cryptographic HMAC-SHA256 verification (MUST pass before any database operation)
    const isValid = verifyGithubWebhookSignature(rawBody, signature, webhookSecret);
    if (!isValid) {
      return NextResponse.json(
        {
          error: "Invalid or missing X-Hub-Signature-256 HMAC signature.",
        },
        { status: 401 }
      );
    }

    if (!eventType || !deliveryId) {
      return NextResponse.json(
        {
          error: "Missing required X-GitHub-Event or X-GitHub-Delivery headers.",
        },
        { status: 400 }
      );
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Malformed JSON payload." },
        { status: 400 }
      );
    }

    const result = await processGithubWebhook(deliveryId, eventType, payload);

    if (result.status === "unmapped_repository" || result.status === "unsupported_event") {
      return NextResponse.json(result, { status: 202 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    // Return sanitized error response without leaking internal database or system details
    return NextResponse.json(
      {
        error: "An internal error occurred while processing the webhook delivery.",
      },
      { status: 500 }
    );
  }
}
