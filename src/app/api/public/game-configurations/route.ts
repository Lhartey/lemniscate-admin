import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://infinity.nla-fidelity.org/api';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const skip = searchParams.get('skip') || '0';
    const limit = searchParams.get('limit') || '100';

    const response = await axios.get(`${API_BASE_URL}/public/game-configurations`, {
      params: {
        skip: parseInt(skip),
        limit: parseInt(limit),
      },
    });

    return NextResponse.json(response.data, { status: 200 });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        { detail: error.response?.data?.detail || 'Failed to fetch game configurations' },
        { status: error.response?.status || 500 }
      );
    }
    return NextResponse.json(
      { detail: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
