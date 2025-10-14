import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://infinity.nla-fidelity.org/api';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const template_id = searchParams.get('template_id');
    const date = searchParams.get('date');

    // Validate required parameters
    if (!template_id) {
      return NextResponse.json(
        { detail: 'template_id is required' },
        { status: 422 }
      );
    }

    if (!date) {
      return NextResponse.json(
        { detail: 'date is required' },
        { status: 422 }
      );
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return NextResponse.json(
        { detail: 'date must be in YYYY-MM-DD format' },
        { status: 422 }
      );
    }

    const response = await axios.get(`${API_BASE_URL}/public/result`, {
      params: {
        template_id: parseInt(template_id),
        date,
      },
    });

    return NextResponse.json(response.data, { status: 200 });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        { detail: error.response?.data?.detail || 'Failed to fetch winning numbers' },
        { status: error.response?.status || 500 }
      );
    }
    return NextResponse.json(
      { detail: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
