/**
 * API Proxy Route
 * 
 * This route proxies all API requests to the backend server.
 * It properly forwards cookies and handles CORS issues.
 */

import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080/motapp/v1';

async function proxyRequest(request: NextRequest, path: string) {
  // Include query parameters in the URL
  const searchParams = request.nextUrl.searchParams.toString();
  const url = `${BACKEND_URL}/${path}${searchParams ? `?${searchParams}` : ''}`;

  // Get cookies from the request
  const cookies = request.cookies.getAll();
  const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');

  // Forward headers
  const headers: HeadersInit = {
    'Content-Type': request.headers.get('Content-Type') || 'application/json',
  };
  
  if (cookieHeader) {
    headers['Cookie'] = cookieHeader;
  }
  
  // Forward Authorization header if present
  const authHeader = request.headers.get('Authorization');
  if (authHeader) {
    headers['Authorization'] = authHeader;
  }
  
  // Get request body for non-GET requests
  let body: string | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    try {
      body = await request.text();
    } catch {
      // No body
    }
  }
  
  // Make the request to the backend
  const response = await fetch(url, {
    method: request.method,
    headers,
    body,
  });
  
  // Get response body
  const responseBody = await response.text();
  
  // Create response with proper headers
  const proxyResponse = new NextResponse(responseBody, {
    status: response.status,
    statusText: response.statusText,
  });
  
  // Copy response headers
  response.headers.forEach((value, key) => {
    // Skip certain headers that Next.js handles
    if (!['content-encoding', 'transfer-encoding', 'content-length'].includes(key.toLowerCase())) {
      proxyResponse.headers.set(key, value);
    }
  });
  
  // Forward Set-Cookie headers from backend to client
  // Remove domain and adjust path to work with the proxy
  const setCookieHeaders = response.headers.getSetCookie();
  if (setCookieHeaders && setCookieHeaders.length > 0) {
    setCookieHeaders.forEach(cookie => {
      // Remove Domain attribute so cookie is set for current domain
      let modifiedCookie = cookie.replace(/;\s*Domain=[^;]*/gi, '');
      // Ensure Path is set to / so it works for all routes
      if (!modifiedCookie.toLowerCase().includes('path=')) {
        modifiedCookie += '; Path=/';
      }
      proxyResponse.headers.append('Set-Cookie', modifiedCookie);
    });
  }

  return proxyResponse;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path.join('/'));
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path.join('/'));
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path.join('/'));
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path.join('/'));
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path.join('/'));
}

