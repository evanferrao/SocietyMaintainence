import { NextResponse } from 'next/server';
import { getAuthUserFromRequest } from '@/lib/auth';
import { uploadPhoto } from '@/lib/cloudinary';

export async function POST(request: Request) {
  try {
    const session = await getAuthUserFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('photo') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No photo file provided' }, { status: 400 });
    }

    const photoUrl = await uploadPhoto(file);
    return NextResponse.json({ photoUrl });
  } catch (error: any) {
    console.error('Photo upload error:', error);
    return NextResponse.json({ error: error.message || 'Failed to upload photo' }, { status: 500 });
  }
}
