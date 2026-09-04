import { NextResponse } from 'next/server';
import { isContentAppropriate } from '@/lib/moderateText';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body?.text === 'string' ? body.text : '';

    if (!text.trim()) {
      return NextResponse.json({ flag: false });
    }

    if (text.length > 2000) {
      return NextResponse.json(
        { flag: true, reason: 'Text exceeds maximum allowable length (2,000 characters).' },
        { status: 400 }
      );
    }

    // Server-side call using environment variable OPENAI_API_KEY
    const result = await isContentAppropriate(text, process.env.OPENAI_API_KEY);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in /api/moderate:', error);
    return NextResponse.json({ flag: false, error: 'Internal moderation check error' }, { status: 500 });
  }
}
