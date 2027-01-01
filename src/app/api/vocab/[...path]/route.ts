import { NextRequest, NextResponse } from 'next/server';

const UPSTREAM_ORIGIN = 'https://rootionary.com';
const ALLOWED_BUCKETS = new Set(['words', 'audio', 'drill']);
const SAFE_FILE_RE = /^[a-zA-Z0-9_-]+\.(json|mp3)$/;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  if (!Array.isArray(path) || path.length !== 2) {
    return NextResponse.json({ error: 'Invalid resource path' }, { status: 400 });
  }

  const [bucket, file] = path;
  if (!ALLOWED_BUCKETS.has(bucket) || !SAFE_FILE_RE.test(file)) {
    return NextResponse.json({ error: 'Unsupported resource' }, { status: 400 });
  }

  try {
    const upstreamRes = await fetch(`${UPSTREAM_ORIGIN}/${bucket}/${file}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      next: { revalidate: 86400 },
    });

    if (!upstreamRes.ok) {
      // Return 204 for audio so client smoothly falls back to Web Speech API without console 403 noise.
      if (bucket === 'audio') {
        return new NextResponse(null, { status: 204 });
      }
      return NextResponse.json(
        { error: `Upstream HTTP ${upstreamRes.status}` },
        { status: upstreamRes.status }
      );
    }

    if (file.endsWith('.mp3')) {
      const buf = await upstreamRes.arrayBuffer();
      return new NextResponse(buf, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        },
      });
    }

    const rawText = await upstreamRes.text();
    // Ensure zero third-party site branding leaks into ShadowFlow responses.
    const sanitized = rawText.replace(/rootionary/gi, 'ShadowFlow');

    return new NextResponse(sanitized, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, s-maxage=604800',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load vocabulary chunk' },
      { status: 502 }
    );
  }
}
